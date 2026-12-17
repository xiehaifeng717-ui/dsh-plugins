param(
  [Parameter(Mandatory = $true)][string]$ImagePath,
  [Parameter(Mandatory = $true)][int]$ParentPid,
  [Parameter(Mandatory = $false)][string]$StatePath = '',
  [Parameter(Mandatory = $false)][string]$StatusPath = ''
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework
Add-Type -AssemblyName PresentationCore
Add-Type -AssemblyName WindowsBase

Add-Type @'
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class WhalePetNative {
  [StructLayout(LayoutKind.Sequential)]
  public struct RECT { public int Left, Top, Right, Bottom; }
  [StructLayout(LayoutKind.Sequential)]
  public struct MONITORINFO {
    public int cbSize;
    public RECT rcMonitor;
    public RECT rcWork;
    public uint dwFlags;
  }
  [DllImport("user32.dll", EntryPoint = "GetWindowLongPtrW")]
  public static extern IntPtr GetWindowLongPtr(IntPtr hWnd, int nIndex);
  [DllImport("user32.dll", EntryPoint = "SetWindowLongPtrW")]
  public static extern IntPtr SetWindowLongPtr(IntPtr hWnd, int nIndex, IntPtr dwNewLong);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassName(IntPtr hWnd, StringBuilder buffer, int size);
  [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr hWnd, uint flags);
  [DllImport("user32.dll")] public static extern IntPtr MonitorFromWindow(IntPtr hWnd, uint flags);
  [DllImport("user32.dll")] public static extern bool GetMonitorInfo(IntPtr monitor, ref MONITORINFO info);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int command);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool DestroyIcon(IntPtr hIcon);
  public static void MakeClickThrough(IntPtr hwnd) {
    long ex = GetWindowLongPtr(hwnd, -20).ToInt64();
    ex |= 0x20 | 0x80 | 0x08000000; // WS_EX_TRANSPARENT | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE
    SetWindowLongPtr(hwnd, -20, new IntPtr(ex));
  }
  public static void SetBubbleInteractive(IntPtr hwnd, bool interactive) {
    long ex = GetWindowLongPtr(hwnd, -20).ToInt64();
    ex |= 0x80; // tool window
    if (interactive) {
      ex &= ~(0x20L | 0x08000000L); // receive clicks and activation
    } else {
      ex |= 0x20L | 0x08000000L; // transparent and never activate
    }
    SetWindowLongPtr(hwnd, -20, new IntPtr(ex));
  }
  public static bool IsForegroundFullscreen(int selfPid) {
    IntPtr foreground = GetForegroundWindow();
    if (foreground == IntPtr.Zero) return false;
    uint pid;
    GetWindowThreadProcessId(foreground, out pid);
    if (pid == (uint)selfPid) return false;
    var cls = new StringBuilder(128);
    GetClassName(foreground, cls, cls.Capacity);
    string name = cls.ToString();
    if (name == "Progman" || name == "WorkerW" || name == "Shell_TrayWnd" || name == "Shell_SecondaryTrayWnd") return false;
    IntPtr root = GetAncestor(foreground, 2); // GA_ROOT
    if (root != IntPtr.Zero) foreground = root;
    RECT rect;
    if (!GetWindowRect(foreground, out rect)) return false;
    IntPtr monitor = MonitorFromWindow(foreground, 2); // MONITOR_DEFAULTTONEAREST
    var info = new MONITORINFO();
    info.cbSize = Marshal.SizeOf(typeof(MONITORINFO));
    if (!GetMonitorInfo(monitor, ref info)) return false;
    return rect.Left <= info.rcMonitor.Left && rect.Top <= info.rcMonitor.Top
      && rect.Right >= info.rcMonitor.Right && rect.Bottom >= info.rcMonitor.Bottom;
  }
}
'@

$script:PetParentPid = $ParentPid
$script:PetStatePath = $StatePath
$script:PetLocked = $false
$script:PetIdleEnabled = $true
$script:PetSavedLeft = $null
$script:PetSavedTop = $null
$script:PetClock = [System.Diagnostics.Stopwatch]::StartNew()
$script:PetClickAt = -100.0
$script:PetLastPhrase = ''
$script:PetPressed = $false
$script:PetDragging = $false
$script:PetDragMoved = $false
$script:PetDragOffsetX = 0.0
$script:PetDragOffsetY = 0.0
$script:PetMenuWindow = $null
$script:PetBubbleUntil = 0.0
$script:PetLastStateText = ''
$script:PetLastResetRequest = 0.0
$script:PetScaleFactor = 1.0
$script:PetTurnOnDrag = $true
$script:PetChatterEnabled = $true
$script:PetTrayEnabled = $true
$script:PetOrientation = 'front'
$script:PetFacingLeft = $false
$script:PetPreDragOrientation = 'front'
$script:PetPreDragFacingLeft = $false
$script:PetSecondClickPending = $false
$script:PetSingleClickTimer = $null
$script:PetClickStreak = 0
$script:PetIdleChatterAfter = 180.0
$script:PetNextChatterAt = 180.0
$script:PetDragStartLeft = 0.0
$script:PetDragStartTop = 0.0
$script:PetDragSpoken = $false
$script:PetActuallyMoved = $false
$script:PetDragLastLeft = 0.0
$script:PetDragLastTop = 0.0
$script:PetDragLastMoveTime = 0.0
$script:PetDragVelX = 0.0
$script:PetDragVelY = 0.0
$script:PetDragShakeDir = 0
$script:PetDragShakeCount = 0
$script:PetDragShakeLastAt = 0.0
$script:PetDragShakeDizzy = $false
$script:PetGlideActive = $false
$script:PetGlideVX = 0.0
$script:PetGlideVY = 0.0
$script:PetGlideSince = 0.0
$script:PetGlidePreOrientation = 'front'
$script:PetGlidePreFacingLeft = $false
$script:PetLandAt = -100.0
$script:PetDizzyUntil = 0.0
$script:PetStatusPath = $StatusPath
$script:PetDshStatusEnabled = $true
$script:PetDshNotifyEnabled = $true
$script:PetDshSoundEnabled = $true
$script:PetDshLastAlertSoundId = ''
$script:PetActiveSoundPlayer = $null
$script:PetSoundsDir = Join-Path (Split-Path -Parent $PSScriptRoot) 'assets\sounds'
$script:PetAutoHideFullscreen = $true
$script:PetDshStatusRevision = -1.0
$script:PetDshStatusSnapshot = $null
$script:PetLastStatusText = ''
$script:PetDshShownKey = ''
$script:PetBubbleSource = 'pet'
$script:PetBubbleTone = 'info'
$script:PetBubbleClickable = $false
$script:PetBubbleSessionId = ''
$script:PetFocusRequestPath = ''
if (-not [string]::IsNullOrWhiteSpace($StatePath)) {
  $script:PetFocusRequestPath = Join-Path (Split-Path -Parent $StatePath) 'focus-request.json'
}
$script:PetUserHidden = $false
$script:PetFullscreenHidden = $false
$script:PetInSaveState = $false

# ---- Local lifestyle features (walk / quiet hours / focus reminders) ----
$script:PetWalkEnabled = $true
$script:PetWalkActive = $false
$script:PetWalkDir = 1
$script:PetWalkSpeed = 38.0
$script:PetWalkRemaining = 0.0
$script:PetWalkPhase = 0.0
$script:PetWalkNextAt = 20.0
$script:PetWalkPreOrientation = 'front'
$script:PetWalkPreFacingLeft = $false
$script:PetQuietHoursEnabled = $false
$script:PetQuietStart = '22:00'
$script:PetQuietEnd = '08:00'
$script:PetQuietNow = $false
$script:PetPomodoroEnabled = $false
$script:PetPomodoroFocusMinutes = 25
$script:PetPomodoroBreakMinutes = 5
$script:PetPomodoroPhase = 'focus'
$script:PetPomodoroRemaining = 0.0
$script:PetPomodoroPaused = $false
$script:PetPomodoroActive = $false
$script:PetPomodoroLastTick = 0.0
$script:PetWaterEnabled = $false
$script:PetWaterIntervalMinutes = 45
$script:PetWaterScheduledMinutes = 0
$script:PetNextWaterAt = 0.0
$script:PetHourlyEnabled = $false
$script:PetLastHourChimed = ''
$script:PetBirthday = ''
$script:PetLastDailyGreetingDay = ''
$script:PetCelebrateUntil = 0.0
$script:PetDailyMarkerPath = ''
if (-not [string]::IsNullOrWhiteSpace($StatePath)) {
  $script:PetDailyMarkerPath = Join-Path (Split-Path -Parent $StatePath) 'daily-greeting.txt'
  if (Test-Path -LiteralPath $script:PetDailyMarkerPath) {
    try { $script:PetLastDailyGreetingDay = ([System.IO.File]::ReadAllText($script:PetDailyMarkerPath, [System.Text.Encoding]::UTF8)).Trim() } catch { }
  }
}

# ---- Procedural idle actions: blink, tilt, nap, sit, head pat, edge peek ----
$script:PetNextBlinkAt = 3.0
$script:PetBlinkUntil = 0.0
$script:PetNextTiltAt = 8.0
$script:PetTiltUntil = 0.0
$script:PetTiltAngle = 0.0
$script:PetSitUntil = 0.0
$script:PetNapActive = $false
$script:PetNapUntil = 0.0
$script:PetNextNapAt = 110.0
$script:PetPatAt = -100.0
$script:PetClickOnHead = $false
$script:PetPeekActive = $false
$script:PetPeekBaseLeft = 0.0
$script:PetPeekDir = 1
$script:PetPeekStart = 0.0
$script:PetPeekDuration = 2.4
$script:PetPrePeekOrientation = 'front'
$script:PetPrePeekFacingLeft = $false
$script:PetLastFrameTime = 0.0

function New-PetBrush {
  param([byte]$A, [byte]$R, [byte]$G, [byte]$B)
  return [System.Windows.Media.SolidColorBrush]::new([System.Windows.Media.Color]::FromArgb($A, $R, $G, $B))
}

function Test-PetClockText {
  param([string]$Text)
  return ($Text -match '^([01]\d|2[0-3]):[0-5]\d$')
}

function Test-PetBirthdayText {
  param([string]$Text)
  if ([string]::IsNullOrEmpty($Text)) { return $true }
  if ($Text -notmatch '^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$') { return $false }
  $parsed = [datetime]::MinValue
  return [datetime]::TryParseExact("2024-$Text", 'yyyy-MM-dd', [System.Globalization.CultureInfo]::InvariantCulture, [System.Globalization.DateTimeStyles]::None, [ref]$parsed)
}

function ConvertTo-PetClockMinutes {
  param([string]$Text)
  if (-not (Test-PetClockText -Text $Text)) { return -1 }
  $parts = $Text.Split(':')
  return ([int]$parts[0] * 60) + [int]$parts[1]
}

$script:PetFontFamily = [System.Windows.Media.FontFamily]::new('Microsoft YaHei UI, Segoe UI')
$script:PetPrimaryBrush = New-PetBrush 255 244 245 250
$script:PetMenuMutedBrush = New-PetBrush 255 160 164 184
$script:PetMenuBgBrush = New-PetBrush 244 28 30 44
$script:PetMenuBorderBrush = New-PetBrush 30 255 255 255
$script:PetMenuHoverBrush = New-PetBrush 30 255 255 255
$script:PetMenuIconBrush = New-PetBrush 235 235 238 248
$script:PetDividerBrush = New-PetBrush 24 255 255 255
$script:PetBubbleBgBrush = New-PetBrush 246 31 33 48
$script:PetBubbleBorderBrush = New-PetBrush 34 255 255 255
$script:PetBubbleTextBrush = New-PetBrush 255 246 247 252
$script:PetBubbleMutedBrush = New-PetBrush 255 184 188 208
$script:PetBubbleToneBrushes = @{
  info = @{ Bg = $script:PetBubbleBgBrush; Border = $script:PetBubbleBorderBrush }
  working = @{ Bg = (New-PetBrush 246 24 43 64); Border = (New-PetBrush 105 89 170 214) }
  waiting = @{ Bg = (New-PetBrush 248 54 40 16); Border = (New-PetBrush 140 232 174 96) }
  done = @{ Bg = (New-PetBrush 246 18 47 37); Border = (New-PetBrush 115 94 196 142) }
  error = @{ Bg = (New-PetBrush 248 57 24 28); Border = (New-PetBrush 145 238 112 122) }
  warning = @{ Bg = (New-PetBrush 246 52 41 20); Border = (New-PetBrush 125 232 178 90) }
}

. (Join-Path $PSScriptRoot 'whale-pet-settings.ps1')
. (Join-Path $PSScriptRoot 'whale-pet-tray.ps1')

function New-PetCharacterBitmap {
  param([string]$Path)
  $bmp = New-Object System.Windows.Media.Imaging.BitmapImage
  $bmp.BeginInit()
  $bmp.CacheOption = [System.Windows.Media.Imaging.BitmapCacheOption]::OnLoad
  $bmp.UriSource = [Uri]::new(([System.IO.Path]::GetFullPath($Path)))
  $bmp.EndInit()
  $bmp.Freeze()
  return $bmp
}

$bitmap = New-PetCharacterBitmap -Path $ImagePath
$script:PetFrontBitmap = $bitmap
$spriteDir = Split-Path -Parent ([System.IO.Path]::GetFullPath($ImagePath))
$sidePath = Join-Path $spriteDir '侧面.png'
$backPath = Join-Path $spriteDir '背面.png'
if (Test-Path -LiteralPath $sidePath) { $script:PetSideBitmap = New-PetCharacterBitmap -Path $sidePath } else { $script:PetSideBitmap = $bitmap }
if (Test-Path -LiteralPath $backPath) { $script:PetBackBitmap = New-PetCharacterBitmap -Path $backPath } else { $script:PetBackBitmap = $bitmap }

# Visible illustration size: half the previous 204 x 272 preview.
$petImageWidth = 102.0
$petImageHeight = 136.0
# Transparent padding gives the subtle idle/reaction transforms room, so the
# illustration never clips at the window edge while sitting still or moving.
$petWindowPad = 6.0
$petWindowWidth = $petImageWidth + ($petWindowPad * 2)
$petWindowHeight = $petImageHeight + ($petWindowPad * 2)
$script:PetBaseImageWidth = 102.0
$script:PetBaseImageHeight = 136.0
$script:PetBaseWindowPad = 6.0
$script:PetWidth = $petWindowWidth
$script:PetHeight = $petWindowHeight
$script:PetImageWidth = $petImageWidth
$script:PetImageHeight = $petImageHeight
$script:PetWindowPad = $petWindowPad

$image = New-Object System.Windows.Controls.Image
$image.Source = $bitmap
$image.Width = $petImageWidth
$image.Height = $petImageHeight
$image.Stretch = [System.Windows.Media.Stretch]::Uniform
$image.HorizontalAlignment = [System.Windows.HorizontalAlignment]::Center
$image.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
$image.RenderTransformOrigin = [System.Windows.Point]::new(0.5, 0.94)

$flipTransform = New-Object System.Windows.Media.ScaleTransform
$scaleTransform = New-Object System.Windows.Media.ScaleTransform
$rotateTransform = New-Object System.Windows.Media.RotateTransform
$translateTransform = New-Object System.Windows.Media.TranslateTransform
$transformGroup = New-Object System.Windows.Media.TransformGroup
$transformGroup.Children.Add($flipTransform) | Out-Null
$transformGroup.Children.Add($scaleTransform) | Out-Null
$transformGroup.Children.Add($rotateTransform) | Out-Null
$transformGroup.Children.Add($translateTransform) | Out-Null
$image.RenderTransform = $transformGroup
$script:PetFlipTransform = $flipTransform
$script:PetScaleTransform = $scaleTransform
$script:PetRotateTransform = $rotateTransform
$script:PetTranslateTransform = $translateTransform

$rootGrid = New-Object System.Windows.Controls.Grid
$rootGrid.Background = [System.Windows.Media.Brushes]::Transparent
$rootGrid.Children.Add($image) | Out-Null

$window = New-Object System.Windows.Window
$window.Title = 'Whale Pet'
$window.WindowStyle = [System.Windows.WindowStyle]::None
$window.AllowsTransparency = $true
$window.Background = [System.Windows.Media.Brushes]::Transparent
$window.Topmost = $true
$window.ShowInTaskbar = $false
$window.ShowActivated = $false
$window.ResizeMode = [System.Windows.ResizeMode]::NoResize
$window.WindowStartupLocation = [System.Windows.WindowStartupLocation]::Manual
$window.Width = $petWindowWidth
$window.Height = $petWindowHeight
$window.UseLayoutRounding = $true
$window.Content = $rootGrid
$script:PetWindow = $window
$script:PetImage = $image

# Bounds are WPF device-independent pixels, matching Window.Left/Top. They are
# refreshed on demand (and once per fullscreen heartbeat) so monitor removal,
# resolution changes, taskbar changes, or DPI moves cannot leave a saved
# position unreachable off-screen.
$script:PetWorkAreaLeft = 0.0
$script:PetWorkAreaTop = 0.0
$script:PetWorkAreaWidth = 0.0
$script:PetWorkAreaHeight = 0.0
$script:PetBoundLeft = 0.0
$script:PetBoundTop = 0.0
$script:PetBoundRight = 0.0
$script:PetBoundBottom = 0.0

function Update-PetBounds {
  $work = [System.Windows.SystemParameters]::WorkArea
  $virtualLeft = [double][System.Windows.SystemParameters]::VirtualScreenLeft
  $virtualTop = [double][System.Windows.SystemParameters]::VirtualScreenTop
  $virtualWidth = [double][System.Windows.SystemParameters]::VirtualScreenWidth
  $virtualHeight = [double][System.Windows.SystemParameters]::VirtualScreenHeight
  $primaryWidth = [double][System.Windows.SystemParameters]::PrimaryScreenWidth
  $primaryHeight = [double][System.Windows.SystemParameters]::PrimaryScreenHeight
  $script:PetWorkAreaLeft = [double]$work.Left
  $script:PetWorkAreaTop = [double]$work.Top
  $script:PetWorkAreaWidth = [double]$work.Width
  $script:PetWorkAreaHeight = [double]$work.Height
  if ($virtualWidth -ne $primaryWidth -or $virtualHeight -ne $primaryHeight) {
    $script:PetBoundLeft = $virtualLeft
    $script:PetBoundTop = $virtualTop
    $script:PetBoundRight = $virtualLeft + $virtualWidth
    $script:PetBoundBottom = $virtualTop + $virtualHeight
  } else {
    $script:PetBoundLeft = [double]$work.Left
    $script:PetBoundTop = [double]$work.Top
    $script:PetBoundRight = [double]$work.Right
    $script:PetBoundBottom = [double]$work.Bottom
  }
}
Update-PetBounds

function Set-PetWindowPosition {
  param([double]$Left, [double]$Top)
  Update-PetBounds

  # Leave a couple of DIPs of headroom at the right/bottom edge so DPI
  # rounding of the physical window rectangle can never leave a 1px sliver
  # outside the screen.
  $edgeInset = 2.0
  $maxLeft = $script:PetBoundRight - $script:PetWidth - $edgeInset
  $maxTop = $script:PetBoundBottom - $script:PetHeight - $edgeInset
  if ($Left -lt $script:PetBoundLeft) { $Left = $script:PetBoundLeft }
  elseif ($Left -gt $maxLeft) { $Left = $maxLeft }
  if ($Top -lt $script:PetBoundTop) { $Top = $script:PetBoundTop }
  elseif ($Top -gt $maxTop) { $Top = $maxTop }

  $script:PetWindow.Left = $Left
  $script:PetWindow.Top = $Top
}

function Reset-PetWindowPosition {
  # A reset wins over any running motion; otherwise the next frame of a walk,
  # glide, or edge peek drags the window away from the position just restored.
  if ($script:PetWalkActive) { try { Stop-PetWalk -SavePosition $false } catch { } }
  if ($script:PetGlideActive) { try { Stop-PetGlide -SavePosition $false } catch { } }
  if ($script:PetPeekActive) { try { Stop-PetEdgePeek } catch { } }
  # Let a still-pending DSH reminder return after this local interaction.
  $script:PetDshShownKey = ''
  # Keep the visible illustration at the same visual margin as the old window.
  Update-PetBounds
  $workRight = $script:PetWorkAreaLeft + $script:PetWorkAreaWidth
  $workBottom = $script:PetWorkAreaTop + $script:PetWorkAreaHeight
  $defaultLeft = $workRight - $script:PetImageWidth - 24 - $script:PetWindowPad
  $defaultTop = $workBottom - $script:PetImageHeight - 96 - $script:PetWindowPad
  Set-PetWindowPosition -Left $defaultLeft -Top $defaultTop
}

function Apply-PetScaleGeometry {
  param([double]$Factor)
  $script:PetScaleFactor = $Factor
  $pad = $script:PetBaseWindowPad * $Factor
  $imageW = $script:PetBaseImageWidth * $Factor
  $imageH = $script:PetBaseImageHeight * $Factor
  $script:PetWindowPad = $pad
  $script:PetImageWidth = $imageW
  $script:PetImageHeight = $imageH
  $script:PetWidth = $imageW + ($pad * 2)
  $script:PetHeight = $imageH + ($pad * 2)
  if ($null -ne $script:PetWindow) {
    $script:PetWindow.Width = $script:PetWidth
    $script:PetWindow.Height = $script:PetHeight
  }
  if ($null -ne $script:PetImage) {
    $script:PetImage.Width = $imageW
    $script:PetImage.Height = $imageH
  }
}

function Set-PetScale {
  param([double]$Factor, [bool]$SaveState = $true)
  if (-not ($Factor -eq 0.75 -or $Factor -eq 1 -or $Factor -eq 1.4)) { return }
  if ([math]::Abs($Factor - $script:PetScaleFactor) -lt 0.0001) { return }
  if ($script:PetWalkActive) { try { Stop-PetWalk -SavePosition $false } catch { } }
  if ($script:PetGlideActive) { try { Stop-PetGlide -SavePosition $false } catch { } }
  if ($script:PetPeekActive) { try { Stop-PetEdgePeek } catch { } }
  $oldLeft = $script:PetWindow.Left
  $oldTop = $script:PetWindow.Top
  $oldWidth = $script:PetWidth
  $oldHeight = $script:PetHeight
  Apply-PetScaleGeometry -Factor $Factor
  # Keep the bottom-center anchor fixed, then clamp to screen bounds.
  $newLeft = $oldLeft + (($oldWidth - $script:PetWidth) / 2.0)
  $newTop = $oldTop + ($oldHeight - $script:PetHeight)
  Set-PetWindowPosition -Left $newLeft -Top $newTop
  if ($SaveState) { Save-PetState }
  Update-PetSettingsControls
}

function Load-PetState {
  if ([string]::IsNullOrWhiteSpace($script:PetStatePath)) { return }
  try {
    if (-not (Test-Path -LiteralPath $script:PetStatePath)) { return }
    $raw = [System.IO.File]::ReadAllText($script:PetStatePath, [System.Text.Encoding]::UTF8)
    if ([string]::IsNullOrWhiteSpace($raw)) { return }
    $state = $raw | ConvertFrom-Json
    if ($null -eq $state) { return }
    $names = $state.PSObject.Properties.Name
    $script:PetLastStateText = $raw
    if ($names -contains 'resetRequest') {
      try { $script:PetLastResetRequest = [double]$state.resetRequest } catch { }
    }
    if ($names -contains 'locked') { $script:PetLocked = [bool]$state.locked }
    if ($names -contains 'idleEnabled') { $script:PetIdleEnabled = [bool]$state.idleEnabled }
    if ($names -contains 'scale') {
      try {
        $sc = [double]$state.scale
        if ($sc -eq 0.75 -or $sc -eq 1 -or $sc -eq 1.4) { $script:PetScaleFactor = $sc }
      } catch { }
    }
    if ($names -contains 'turnOnDrag') { $script:PetTurnOnDrag = [bool]$state.turnOnDrag }
    if ($names -contains 'chatterEnabled') { $script:PetChatterEnabled = [bool]$state.chatterEnabled }
    if ($names -contains 'trayEnabled') { $script:PetTrayEnabled = [bool]$state.trayEnabled }
    if ($names -contains 'dshStatusEnabled') { $script:PetDshStatusEnabled = [bool]$state.dshStatusEnabled }
    if ($names -contains 'dshNotifyEnabled') { $script:PetDshNotifyEnabled = [bool]$state.dshNotifyEnabled }
    if ($names -contains 'dshSoundEnabled') { $script:PetDshSoundEnabled = [bool]$state.dshSoundEnabled }
    if ($names -contains 'autoHideFullscreen') { $script:PetAutoHideFullscreen = [bool]$state.autoHideFullscreen }
    if ($names -contains 'walkEnabled') { $script:PetWalkEnabled = [bool]$state.walkEnabled }
    if ($names -contains 'quietHoursEnabled') { $script:PetQuietHoursEnabled = [bool]$state.quietHoursEnabled }
    if (($names -contains 'quietStart') -and (Test-PetClockText -Text ([string]$state.quietStart))) { $script:PetQuietStart = [string]$state.quietStart }
    if (($names -contains 'quietEnd') -and (Test-PetClockText -Text ([string]$state.quietEnd))) { $script:PetQuietEnd = [string]$state.quietEnd }
    if ($names -contains 'pomodoroEnabled') { $script:PetPomodoroEnabled = [bool]$state.pomodoroEnabled }
    if ($names -contains 'pomodoroFocusMinutes') {
      try { $v = [int]$state.pomodoroFocusMinutes; if ($v -ge 1 -and $v -le 180) { $script:PetPomodoroFocusMinutes = $v } } catch { }
    }
    if ($names -contains 'pomodoroBreakMinutes') {
      try { $v = [int]$state.pomodoroBreakMinutes; if ($v -ge 1 -and $v -le 60) { $script:PetPomodoroBreakMinutes = $v } } catch { }
    }
    if ($names -contains 'waterEnabled') { $script:PetWaterEnabled = [bool]$state.waterEnabled }
    if ($names -contains 'waterIntervalMinutes') {
      try { $v = [int]$state.waterIntervalMinutes; if ($v -ge 5 -and $v -le 240) { $script:PetWaterIntervalMinutes = $v } } catch { }
    }
    if ($names -contains 'hourlyEnabled') { $script:PetHourlyEnabled = [bool]$state.hourlyEnabled }
    if (($names -contains 'birthday') -and (Test-PetBirthdayText -Text ([string]$state.birthday))) { $script:PetBirthday = [string]$state.birthday }
    if (($names -contains 'left') -and ($names -contains 'top')) {
      try {
        $l = [double]$state.left
        $t = [double]$state.top
        if (-not [double]::IsNaN($l) -and -not [double]::IsInfinity($l) -and -not [double]::IsNaN($t) -and -not [double]::IsInfinity($t)) {
          $script:PetSavedLeft = $l
          $script:PetSavedTop = $t
        }
      } catch { }
    }
  } catch { }
}

function Save-PetState {
  if ([string]::IsNullOrWhiteSpace($script:PetStatePath)) { return }
  if ($script:PetInSaveState) { return }
  $script:PetInSaveState = $true
  try {
    # Pick up a pending Host-side change (for example resetRequest or scale)
    # before replacing the shared state file with our in-memory snapshot.
    # Without this read-before-write, a drag/toggle that lands inside the
    # 400ms sync window could silently erase a setting written by DSH.
    try { [void](Sync-ExternalPetState -FromSave) } catch { }
    $dir = Split-Path -Parent $script:PetStatePath
    if (-not [string]::IsNullOrEmpty($dir) -and -not (Test-Path -LiteralPath $dir)) {
      New-Item -ItemType Directory -Path $dir -Force | Out-Null
    }
    $payload = [ordered]@{
      version = 6
      left = [math]::Round($script:PetWindow.Left, 2)
      top = [math]::Round($script:PetWindow.Top, 2)
      locked = [bool]$script:PetLocked
      idleEnabled = [bool]$script:PetIdleEnabled
      scale = [double]$script:PetScaleFactor
      turnOnDrag = [bool]$script:PetTurnOnDrag
      chatterEnabled = [bool]$script:PetChatterEnabled
      trayEnabled = [bool]$script:PetTrayEnabled
      dshStatusEnabled = [bool]$script:PetDshStatusEnabled
      dshNotifyEnabled = [bool]$script:PetDshNotifyEnabled
      dshSoundEnabled = [bool]$script:PetDshSoundEnabled
      autoHideFullscreen = [bool]$script:PetAutoHideFullscreen
      walkEnabled = [bool]$script:PetWalkEnabled
      quietHoursEnabled = [bool]$script:PetQuietHoursEnabled
      quietStart = [string]$script:PetQuietStart
      quietEnd = [string]$script:PetQuietEnd
      pomodoroEnabled = [bool]$script:PetPomodoroEnabled
      pomodoroFocusMinutes = [int]$script:PetPomodoroFocusMinutes
      pomodoroBreakMinutes = [int]$script:PetPomodoroBreakMinutes
      waterEnabled = [bool]$script:PetWaterEnabled
      waterIntervalMinutes = [int]$script:PetWaterIntervalMinutes
      hourlyEnabled = [bool]$script:PetHourlyEnabled
      birthday = [string]$script:PetBirthday
    }
    $json = $payload | ConvertTo-Json -Compress
    $tmp = "$($script:PetStatePath).tmp"
    [System.IO.File]::WriteAllText($tmp, $json, (New-Object System.Text.UTF8Encoding($false)))
    Move-Item -LiteralPath $tmp -Destination $script:PetStatePath -Force
    $script:PetLastStateText = $json
  } catch { }
  finally { $script:PetInSaveState = $false }
}

Load-PetState
Apply-PetScaleGeometry -Factor $script:PetScaleFactor
if ($null -ne $script:PetSavedLeft -and $null -ne $script:PetSavedTop) {
  Set-PetWindowPosition -Left $script:PetSavedLeft -Top $script:PetSavedTop
} else {
  Reset-PetWindowPosition
}

# ---------- Local speech bubble ----------

$script:PetSpeechPhrases = @(
  '干嘛呀？',
  '再摸要收费了。',
  '我在摸鱼，别吵。',
  '今天也要好好干活哦。',
  '哼，才不是大肥鱼。',
  '你叫我了？',
  '别戳啦，会扁的！',
  '摸鱼中，请勿打扰。',
  '嗯？有事就说。',
  '本鱼在呢。',
  '我听见了，但不想动。',
  '加油，我在看着你。',
  '戳一下，精神一整天。',
  '鱼鱼我啊，最喜欢偷懒了。',
  '吃白饭去咯～'
)
$script:PetPhrases = @{
  'click' = $script:PetSpeechPhrases
  'clickRepeat' = @(
    '还戳？',
    '再戳要收费了。',
    '别戳啦，会扁的！',
    '你手不累吗？',
    '哼，再戳我就不理你了。'
  )
  'pat' = @(
    '嘿嘿，摸头会变矮的。',
    '唔…再摸一下。',
    '发型要乱了啦。',
    '摸头也没用，我还是要摸鱼。'
  )
  'dizzy' = @(
    '别、别晃了，眼花了…',
    '再晃就要吐鱼刺了…',
    '停下停下，世界在转…'
  )
  'dragStart' = @(
    '放我下来！',
    '欸欸欸，别拎我！',
    '要去哪儿呀？'
  )
  'dragEnd' = @(
    '呼，站稳了。',
    '下次轻点放。',
    '这里风景不错。'
  )
  'reset' = @(
    '回到老位置啦。',
    '还是这里舒服。'
  )
  'idleChatter' = @(
    '好无聊，陪我玩一会儿嘛。',
    '摸鱼中……勿扰。',
    '也不知道晚饭吃什么。',
    '你还在忙吗？',
    '我就在这里看着你。',
    '偶尔也看看远处，休息一下眼睛吧。',
    '坐久了，起来伸个懒腰吧。'
  )
  'greetMorning' = @(
    '早上好，今天也要好好干活。',
    '早啊，吃早饭了吗？'
  )
  'greetNoon' = @(
    '中午好，记得吃饭。',
    '午饭时间到，吃白饭去咯～'
  )
  'greetAfternoon' = @(
    '下午好，别摸鱼……啊不对，我就是鱼。',
    '下午了，再来一杯水吧。'
  )
  'greetEvening' = @(
    '晚上好，今天辛苦啦。',
    '晚上好，摸鱼时间开始。'
  )
  'greetNight' = @(
    '这么晚还不睡？',
    '夜深了，早点休息哦。'
  )
}

$bubbleText = New-Object System.Windows.Controls.TextBlock
$bubbleText.FontFamily = $script:PetFontFamily
$bubbleText.FontSize = 13
$bubbleText.Foreground = $script:PetBubbleTextBrush
$bubbleText.TextWrapping = [System.Windows.TextWrapping]::Wrap
$bubbleText.MaxWidth = 220
$bubbleText.LineHeight = 19

$bubbleCard = New-Object System.Windows.Controls.Border
$bubbleCard.CornerRadius = [System.Windows.CornerRadius]::new(12)
$bubbleCard.Background = $script:PetBubbleBgBrush
$bubbleCard.BorderBrush = $script:PetBubbleBorderBrush
$bubbleCard.BorderThickness = [System.Windows.Thickness]::new(1)
$bubbleCard.Padding = [System.Windows.Thickness]::new(12, 7, 12, 7)
$bubbleCard.Child = $bubbleText
$script:PetBubbleCard = $bubbleCard
$bubbleShadow = New-Object System.Windows.Media.Effects.DropShadowEffect
$bubbleShadow.BlurRadius = 16
$bubbleShadow.ShadowDepth = 4
$bubbleShadow.Direction = 270
$bubbleShadow.Opacity = 0.42
$bubbleShadow.Color = [System.Windows.Media.Color]::FromRgb(0, 0, 0)
$bubbleCard.Effect = $bubbleShadow

$bubbleOuter = New-Object System.Windows.Controls.Border
$bubbleOuter.Padding = [System.Windows.Thickness]::new(10)
$bubbleOuter.Background = [System.Windows.Media.Brushes]::Transparent
$bubbleOuter.Child = $bubbleCard

$bubbleWindow = New-Object System.Windows.Window
$bubbleWindow.Title = 'Whale Pet Bubble'
$bubbleWindow.WindowStyle = [System.Windows.WindowStyle]::None
$bubbleWindow.AllowsTransparency = $true
$bubbleWindow.Background = [System.Windows.Media.Brushes]::Transparent
$bubbleWindow.Topmost = $true
$bubbleWindow.ShowInTaskbar = $false
$bubbleWindow.ShowActivated = $false
$bubbleWindow.Focusable = $false
$bubbleWindow.ResizeMode = [System.Windows.ResizeMode]::NoResize
$bubbleWindow.WindowStartupLocation = [System.Windows.WindowStartupLocation]::Manual
$bubbleWindow.SizeToContent = [System.Windows.SizeToContent]::WidthAndHeight
$bubbleWindow.Content = $bubbleOuter
$bubbleWindow.UseLayoutRounding = $true
$script:PetBubbleWindow = $bubbleWindow
$script:PetBubbleText = $bubbleText

$bubbleWindow.Add_SourceInitialized({
  try {
    $helper = New-Object System.Windows.Interop.WindowInteropHelper($script:PetBubbleWindow)
    if ($script:PetBubbleClickable) {
      [WhalePetNative]::SetBubbleInteractive($helper.Handle, $true)
    } else {
      [WhalePetNative]::MakeClickThrough($helper.Handle)
    }
  } catch { }
})

$bubbleWindow.Add_MouseLeftButtonUp({
  if (-not $script:PetBubbleClickable) { return }
  $sessionId = $script:PetBubbleSessionId
  if ([string]::IsNullOrWhiteSpace($sessionId) -or [string]::IsNullOrWhiteSpace($script:PetFocusRequestPath)) { return }
  try {
    $dir = Split-Path -Parent $script:PetFocusRequestPath
    if (-not [string]::IsNullOrEmpty($dir) -and -not (Test-Path -LiteralPath $dir)) {
      New-Item -ItemType Directory -Path $dir -Force | Out-Null
    }
    $request = [ordered]@{
      requestId = [guid]::NewGuid().ToString('N')
      sessionId = $sessionId
      at = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
    }
    $json = $request | ConvertTo-Json -Compress
    $tmp = "$($script:PetFocusRequestPath).$PID.tmp"
    [System.IO.File]::WriteAllText($tmp, $json, (New-Object System.Text.UTF8Encoding($false)))
    Move-Item -LiteralPath $tmp -Destination $script:PetFocusRequestPath -Force
  } catch { }
  try {
    # The plugin Host runs in DSH's Node process, which has no window handle.
    # Prefer that process when it has one, otherwise find the Electron window.
    $dshWindow = [IntPtr]::Zero
    $parent = Get-Process -Id $script:PetParentPid -ErrorAction SilentlyContinue
    if ($null -ne $parent -and $parent.MainWindowHandle -ne [IntPtr]::Zero) {
      $dshWindow = $parent.MainWindowHandle
    } else {
      $candidate = Get-Process -ErrorAction SilentlyContinue |
        Where-Object { $_.ProcessName -like '*DeepSeek Harness*' -and $_.MainWindowHandle -ne [IntPtr]::Zero } |
        Sort-Object Id | Select-Object -First 1
      if ($null -ne $candidate) { $dshWindow = $candidate.MainWindowHandle }
    }
    if ($dshWindow -ne [IntPtr]::Zero) {
      # SW_RESTORE also un-maximizes a normal maximized window. Only restore
      # when minimized; otherwise preserve the existing maximized state.
      if ([WhalePetNative]::IsIconic($dshWindow)) {
        [void][WhalePetNative]::ShowWindow($dshWindow, 9)
      } elseif ([WhalePetNative]::IsZoomed($dshWindow)) {
        [void][WhalePetNative]::ShowWindow($dshWindow, 3)
      } else {
        [void][WhalePetNative]::ShowWindow($dshWindow, 5)
      }
      [void][WhalePetNative]::SetForegroundWindow($dshWindow)
    }
  } catch { }
  Hide-PetSpeech
  $_.Handled = $true
})

function Update-PetBubbleInteractivity {
  try {
    $script:PetBubbleWindow.Cursor = if ($script:PetBubbleClickable) {
      [System.Windows.Input.Cursors]::Hand
    } else {
      [System.Windows.Input.Cursors]::Arrow
    }
    $helper = New-Object System.Windows.Interop.WindowInteropHelper($script:PetBubbleWindow)
    if ($helper.Handle -ne [IntPtr]::Zero) {
      [WhalePetNative]::SetBubbleInteractive($helper.Handle, [bool]$script:PetBubbleClickable)
    }
  } catch { }
}

function Set-PetBubbleTone {
  param([string]$Tone = 'info')
  if (-not $script:PetBubbleToneBrushes.ContainsKey($Tone)) { $Tone = 'info' }
  $palette = $script:PetBubbleToneBrushes[$Tone]
  $script:PetBubbleCard.Background = $palette.Bg
  $script:PetBubbleCard.BorderBrush = $palette.Border
}

function Hide-PetSpeech {
  try {
    if ($script:PetBubbleWindow.IsVisible) { $script:PetBubbleWindow.Hide() }
  } catch { }
  $script:PetBubbleSource = 'pet'
  $script:PetBubbleTone = 'info'
  $script:PetBubbleClickable = $false
  $script:PetBubbleSessionId = ''
  Set-PetBubbleTone -Tone 'info'
  Update-PetBubbleInteractivity
}

function Position-PetSpeech {
  Update-PetBounds
  $bubbleWindow = $script:PetBubbleWindow
  $bubbleWindow.UpdateLayout()
  $bw = $bubbleWindow.ActualWidth
  $bh = $bubbleWindow.ActualHeight
  if ($bw -le 0 -or $bh -le 0) { return }

  $left = $script:PetWindow.Left + (($script:PetWindow.Width - $bw) / 2)
  $top = $script:PetWindow.Top - $bh + 16
  if ($left -lt $script:PetBoundLeft) { $left = $script:PetBoundLeft }
  if (($left + $bw) -gt $script:PetBoundRight) { $left = $script:PetBoundRight - $bw }
  if ($top -lt $script:PetBoundTop) {
    $top = $script:PetWindow.Top + $script:PetWindow.Height - 24
  }
  if (($top + $bh) -gt $script:PetBoundBottom) { $top = $script:PetBoundBottom - $bh }
  if ($top -lt $script:PetBoundTop) { $top = $script:PetBoundTop }
  $bubbleWindow.Left = $left
  $bubbleWindow.Top = $top
}

function Show-PetSpeech {
  param(
    [string]$Text = '',
    [string]$Category = 'click',
    [string]$Source = 'pet',
    [string]$Tone = 'info',
    [double]$TtlSeconds = -1.0,
    [bool]$Clickable = $false,
    [string]$SessionId = ''
  )
  if ([string]::IsNullOrEmpty($Text)) {
    $pool = $script:PetSpeechPhrases
    if (-not [string]::IsNullOrEmpty($Category) -and $script:PetPhrases.ContainsKey($Category)) {
      $pool = $script:PetPhrases[$Category]
    }
    $phrase = $pool[(Get-Random -Minimum 0 -Maximum $pool.Count)]
    if ($phrase -eq $script:PetLastPhrase -and $pool.Count -gt 1) {
      $phrase = $pool[(Get-Random -Minimum 0 -Maximum $pool.Count)]
    }
    $script:PetLastPhrase = $phrase
    $Text = $phrase
  }
  if ($TtlSeconds -lt 0) {
    if ($Source -eq 'dsh') { $TtlSeconds = 0.0 } else { $TtlSeconds = 2.4 }
  }
  $script:PetBubbleSource = $Source
  $script:PetBubbleTone = $Tone
  $script:PetBubbleClickable = [bool]$Clickable
  $script:PetBubbleSessionId = $SessionId
  $script:PetBubbleText.Text = $Text
  if ($TtlSeconds -le 0) {
    # DSH waiting alerts are persistent until the Host sends a newer snapshot.
    $script:PetBubbleUntil = [double]::PositiveInfinity
  } else {
    $script:PetBubbleUntil = $script:PetClock.Elapsed.TotalSeconds + $TtlSeconds
  }
  Set-PetBubbleTone -Tone $Tone
  if (-not $script:PetBubbleWindow.IsVisible) { $script:PetBubbleWindow.Show() }
  Update-PetBubbleInteractivity
  Position-PetSpeech
}

function Play-PetSound {
  param([ValidateSet('done', 'alert', 'error')][string]$Kind = 'done')
  try {
    $file = Join-Path $script:PetSoundsDir "$Kind.wav"
    if (-not (Test-Path -LiteralPath $file)) { return }
    if ($null -ne $script:PetActiveSoundPlayer) {
      try { $script:PetActiveSoundPlayer.Stop() } catch { }
    }
    $player = New-Object System.Media.SoundPlayer -ArgumentList $file
    $script:PetActiveSoundPlayer = $player
    $player.Play()
  } catch { }
}

function Update-PetDshPresentation {
  # Never show a DSH bubble while the pet itself is deliberately hidden:
  # fullscreen apps must not be covered by a reminder, and tray-hidden means
  # the whole pet (including its bubbles) stays quiet.
  if ($script:PetUserHidden -or $script:PetFullscreenHidden -or -not $script:PetWindow.IsVisible) {
    if ($script:PetBubbleSource -eq 'dsh') { Hide-PetSpeech }
    return
  }
  # A local click/drag/chat bubble has priority until it expires; Host
  # snapshots are retained and re-evaluated by Update-PetDshAfterLocalBubble.
  if ($script:PetBubbleSource -eq 'pet' -and $script:PetBubbleWindow.IsVisible) { return }
  $item = $null
  $snapshot = $script:PetDshStatusSnapshot
  if ($null -ne $snapshot) {
    $quiet = $script:PetQuietNow
    if ($script:PetDshNotifyEnabled -and $null -ne $snapshot.alert) {
      $alertKind = [string]$snapshot.alert.kind
      $isWaiting = ($alertKind -eq 'waiting-approval' -or $alertKind -eq 'waiting-question')
      if ((-not $quiet) -or $isWaiting) {
        $item = $snapshot.alert
      }
    }
    if ($null -eq $item -and (-not $quiet) -and $script:PetDshStatusEnabled -and $null -ne $snapshot.stateBubble) {
      $item = $snapshot.stateBubble
    }
  }
  if ($null -eq $item) {
    $script:PetDshShownKey = ''
    if ($script:PetBubbleSource -eq 'dsh') { Hide-PetSpeech }
    return
  }
  $key = [string]$item.key
  if ($key -eq $script:PetDshShownKey) { return }
  $ttlMs = 0.0
  try { $ttlMs = [double]$item.ttlMs } catch { $ttlMs = 0.0 }
  $script:PetDshShownKey = $key
  if ($null -ne $item.kind) {
    $alertId = $key
    $parts = $alertId.Split(':')
    if ($parts.Length -gt 1) { $alertId = $parts[1] }
    if ($alertId -ne $script:PetDshLastAlertSoundId) {
      $script:PetDshLastAlertSoundId = $alertId
      if ($script:PetDshSoundEnabled -and -not $script:PetQuietNow -and -not $script:PetUserHidden -and -not $script:PetFullscreenHidden) {
        $kind = [string]$item.kind
        $sound = if ($kind -eq 'done') { 'done' } elseif ($kind -eq 'waiting-approval' -or $kind -eq 'waiting-question') { 'alert' } else { 'error' }
        Play-PetSound -Kind $sound
      }
    }
  }
  Show-PetSpeech -Text ([string]$item.text) -Source 'dsh' -Tone ([string]$item.tone) -TtlSeconds ($ttlMs / 1000.0) -Clickable ([bool]$item.clickable) -SessionId ([string]$item.sessionId)
}

function Update-PetDshAfterLocalBubble {
  if ($script:PetPressed -or $null -ne $script:PetMenuWindow -or $null -ne $script:PetSettingsWindow) { return }
  if ($script:PetUserHidden -or $script:PetFullscreenHidden -or -not $script:PetWindow.IsVisible) { return }
  if ($script:PetBubbleWindow.IsVisible -and $script:PetBubbleSource -ne 'dsh') { return }
  Update-PetDshPresentation
}

function Sync-PetDshStatus {
  if ([string]::IsNullOrWhiteSpace($script:PetStatusPath)) { return }
  try {
    if (-not (Test-Path -LiteralPath $script:PetStatusPath)) { return }
    $raw = [System.IO.File]::ReadAllText($script:PetStatusPath, [System.Text.Encoding]::UTF8)
    if ([string]::IsNullOrWhiteSpace($raw)) { return }
    if ($raw -eq $script:PetLastStatusText) { return }
    $status = $raw | ConvertFrom-Json
    if ($null -eq $status) { return }
    $revision = 0.0
    try { $revision = [double]$status.revision } catch { $revision = 0.0 }
    if ($revision -le $script:PetDshStatusRevision) { return }
    $script:PetLastStatusText = $raw
    $script:PetDshStatusRevision = $revision
    $script:PetDshStatusSnapshot = $status
    Update-PetDshPresentation
  } catch { }
}

function Sync-PetFullscreenState {
  try {
    Update-PetBounds
    if (-not $script:PetPressed -and -not $script:PetPeekActive) {
      Set-PetWindowPosition -Left $script:PetWindow.Left -Top $script:PetWindow.Top
    }
  } catch { }
  $fullscreen = $false
  if ($script:PetAutoHideFullscreen) {
    try { $fullscreen = [WhalePetNative]::IsForegroundFullscreen($PID) } catch { $fullscreen = $false }
  }
  if ($fullscreen -eq $script:PetFullscreenHidden) { return }
  $script:PetFullscreenHidden = $fullscreen
  try { Update-PetVisibility } catch { }
  if (-not $fullscreen -and -not $script:PetUserHidden -and $script:PetWindow.IsVisible) {
    Reset-PetChatterTimer
  }
}

# ---------- Right-click menu styled after the DSH context menu ----------

function Test-PetQuietNow {
  if (-not $script:PetQuietHoursEnabled) { return $false }
  $start = ConvertTo-PetClockMinutes -Text $script:PetQuietStart
  $end = ConvertTo-PetClockMinutes -Text $script:PetQuietEnd
  if ($start -lt 0 -or $end -lt 0 -or $start -eq $end) { return $false }
  $now = Get-Date
  $minutes = ($now.Hour * 60) + $now.Minute
  if ($start -lt $end) { return ($minutes -ge $start -and $minutes -lt $end) }
  return ($minutes -ge $start -or $minutes -lt $end)
}

function Update-PetQuietState {
  $quiet = Test-PetQuietNow
  if ($quiet -eq $script:PetQuietNow) { return }
  $script:PetQuietNow = $quiet
  if ($quiet -and $script:PetWalkActive) {
    try { Stop-PetWalk -SavePosition $true } catch { }
  }
  if (-not $quiet) { Reset-PetChatterTimer }
  try { Update-PetDshPresentation } catch { }
}

function Test-PetCanAnnounce {
  return (-not $script:PetQuietNow) -and (-not $script:PetUserHidden) -and (-not $script:PetFullscreenHidden) `
    -and $script:PetWindow.IsVisible -and (-not $script:PetPressed) `
    -and ($null -eq $script:PetMenuWindow) -and ($null -eq $script:PetSettingsWindow)
}

function Show-PetLocalReminder {
  param(
    [string]$Text,
    [string]$Tone = 'info',
    [double]$TtlSeconds = 4.5,
    [bool]$Bounce = $true
  )
  if ([string]::IsNullOrWhiteSpace($Text)) { return $false }
  if (-not (Test-PetCanAnnounce)) { return $false }
  $script:PetDshShownKey = ''
  Show-PetSpeech -Text $Text -Source 'pet' -Tone $Tone -TtlSeconds $TtlSeconds
  if ($Bounce) { $script:PetClickAt = $script:PetClock.Elapsed.TotalSeconds }
  return $true
}

function Get-PetDailyGreeting {
  $now = Get-Date
  $monthDay = $now.ToString('MM-dd')
  if (-not [string]::IsNullOrEmpty($script:PetBirthday) -and $script:PetBirthday -eq $monthDay) {
    return [pscustomobject]@{ Text = '生日快乐！今天你是主角，许个愿吧～'; Tone = 'done' }
  }
  switch ($monthDay) {
    '01-01' { return [pscustomobject]@{ Text = '新年快乐！新的一年也要一起摸鱼呀～'; Tone = 'done' } }
    '02-14' { return [pscustomobject]@{ Text = '今天是情人节，记得给自己也留一点甜～'; Tone = 'done' } }
    '03-08' { return [pscustomobject]@{ Text = '今天是妇女节，愿每一种样子都被好好看见～'; Tone = 'done' } }
    '05-01' { return [pscustomobject]@{ Text = '劳动节快乐！今天可以心安理得地休息啦。'; Tone = 'done' } }
    '06-01' { return [pscustomobject]@{ Text = '儿童节快乐！今天可以多摸一会儿鱼。'; Tone = 'done' } }
    '10-01' { return [pscustomobject]@{ Text = '国庆节快乐！出去走走，或者在家好好躺平～'; Tone = 'done' } }
    '12-25' { return [pscustomobject]@{ Text = '圣诞快乐！今天也要开开心心的。'; Tone = 'done' } }
    '12-31' { return [pscustomobject]@{ Text = '跨年夜快乐！新的一年也请多多关照～'; Tone = 'done' } }
    default { return $null }
  }
}

function Update-PetDailyGreeting {
  $now = Get-Date
  $today = $now.ToString('yyyy-MM-dd')
  if ($script:PetLastDailyGreetingDay -eq $today) { return }
  $greeting = Get-PetDailyGreeting
  if ($null -eq $greeting) { return }
  if (Show-PetLocalReminder -Text $greeting.Text -Tone $greeting.Tone -TtlSeconds 5.0) {
    $script:PetLastDailyGreetingDay = $today
    $script:PetCelebrateUntil = $script:PetClock.Elapsed.TotalSeconds + 2.4
    try {
      if (-not [string]::IsNullOrWhiteSpace($script:PetDailyMarkerPath)) {
        [System.IO.File]::WriteAllText($script:PetDailyMarkerPath, $today, (New-Object System.Text.UTF8Encoding($false)))
      }
    } catch { }
  }
}

function Update-PetPomodoroTimer {
  param([double]$Now)
  if (-not $script:PetPomodoroEnabled) {
    $script:PetPomodoroActive = $false
    $script:PetPomodoroPaused = $false
    $script:PetPomodoroRemaining = 0.0
    $script:PetPomodoroLastTick = $Now
    return
  }
  if (-not $script:PetPomodoroActive) {
    $script:PetPomodoroActive = $true
    $script:PetPomodoroPhase = 'focus'
    $script:PetPomodoroRemaining = [double]$script:PetPomodoroFocusMinutes * 60.0
    $script:PetPomodoroPaused = $false
    $script:PetPomodoroLastTick = $Now
    return
  }
  if ($script:PetPomodoroPaused) {
    $script:PetPomodoroLastTick = $Now
    return
  }
  $dt = $Now - $script:PetPomodoroLastTick
  $script:PetPomodoroLastTick = $Now
  if ($dt -lt 0) { $dt = 0.0 }
  if ($dt -gt 5.0) { $dt = 5.0 }
  $script:PetPomodoroRemaining -= $dt
  if ($script:PetPomodoroRemaining -le 0) {
    if ($script:PetPomodoroPhase -eq 'focus') {
      $script:PetPomodoroPhase = 'break'
      $script:PetPomodoroRemaining = [double]$script:PetPomodoroBreakMinutes * 60.0
      $message = "专注完成啦，起来休息 $($script:PetPomodoroBreakMinutes) 分钟吧～"
      $tone = 'done'
    } else {
      $script:PetPomodoroPhase = 'focus'
      $script:PetPomodoroRemaining = [double]$script:PetPomodoroFocusMinutes * 60.0
      $message = '休息结束，开始下一轮专注吧～'
      $tone = 'working'
    }
    $null = Show-PetLocalReminder -Text $message -Tone $tone -TtlSeconds 4.5
  }
}

function Skip-PetPomodoroPhase {
  if (-not $script:PetPomodoroEnabled -or -not $script:PetPomodoroActive) { return }
  $script:PetPomodoroPaused = $false
  if ($script:PetPomodoroPhase -eq 'focus') {
    $script:PetPomodoroPhase = 'break'
    $script:PetPomodoroRemaining = [double]$script:PetPomodoroBreakMinutes * 60.0
    $message = "跳过专注，先休息 $($script:PetPomodoroBreakMinutes) 分钟吧～"
    $tone = 'info'
  } else {
    $script:PetPomodoroPhase = 'focus'
    $script:PetPomodoroRemaining = [double]$script:PetPomodoroFocusMinutes * 60.0
    $message = '休息结束，开始下一轮专注吧～'
    $tone = 'working'
  }
  $script:PetPomodoroLastTick = $script:PetClock.Elapsed.TotalSeconds
  $null = Show-PetLocalReminder -Text $message -Tone $tone -TtlSeconds 3.2
}

function Update-PetWaterTimer {
  param([double]$Now)
  if (-not $script:PetWaterEnabled) {
    $script:PetNextWaterAt = 0.0
    $script:PetWaterScheduledMinutes = 0
    return
  }
  if ($script:PetNextWaterAt -le 0 -or $script:PetWaterScheduledMinutes -ne $script:PetWaterIntervalMinutes) {
    $script:PetNextWaterAt = $Now + ([double]$script:PetWaterIntervalMinutes * 60.0)
    $script:PetWaterScheduledMinutes = $script:PetWaterIntervalMinutes
    return
  }
  if ($Now -lt $script:PetNextWaterAt) { return }
  if (Show-PetLocalReminder -Text '该喝水啦，起来喝一口水吧～' -Tone 'done' -TtlSeconds 4.5) {
    $script:PetNextWaterAt = $Now + ([double]$script:PetWaterIntervalMinutes * 60.0)
    $script:PetWaterScheduledMinutes = $script:PetWaterIntervalMinutes
  } else {
    $script:PetNextWaterAt = $Now + 60.0
  }
}

function Update-PetHourlyChime {
  if (-not $script:PetHourlyEnabled) { return }
  $now = Get-Date
  if ($now.Minute -ne 0) { return }
  $key = $now.ToString('yyyy-MM-dd HH')
  if ($script:PetLastHourChimed -eq $key) { return }
  $script:PetLastHourChimed = $key
  $null = Show-PetLocalReminder -Text ("现在是 " + $now.ToString('HH') + " 点啦～") -Tone 'info' -TtlSeconds 4.0
}

function Update-PetLocalTimers {
  $now = $script:PetClock.Elapsed.TotalSeconds
  try { Update-PetQuietState } catch { }
  try { Update-PetPomodoroTimer -Now $now } catch { }
  try { Update-PetWaterTimer -Now $now } catch { }
  try { Update-PetHourlyChime } catch { }
  try { Update-PetDailyGreeting } catch { }
}

function Test-PetWalkAllowed {
  return $script:PetWalkEnabled -and $script:PetIdleEnabled -and (-not $script:PetLocked) `
    -and (-not $script:PetQuietNow) -and (-not $script:PetPressed) `
    -and ($null -eq $script:PetMenuWindow) -and ($null -eq $script:PetSettingsWindow) `
    -and (-not $script:PetUserHidden) -and (-not $script:PetFullscreenHidden) `
    -and $script:PetWindow.IsVisible -and (-not $script:PetNapActive) -and (-not $script:PetPeekActive) -and (-not $script:PetGlideActive)
}

function Start-PetWalk {
  if (-not (Test-PetWalkAllowed)) { return $false }
  $script:PetWalkPreOrientation = $script:PetOrientation
  $script:PetWalkPreFacingLeft = $script:PetFacingLeft
  $script:PetWalkDir = if ((Get-Random -Minimum 0 -Maximum 2) -eq 0) { -1 } else { 1 }
  $script:PetWalkRemaining = [double](Get-Random -Minimum 28 -Maximum 72)
  $script:PetWalkPhase = 0.0
  $script:PetWalkActive = $true
  Set-PetOrientation -Orientation 'side' -FacingLeft ($script:PetWalkDir -lt 0)
  return $true
}

function Stop-PetWalk {
  param([bool]$SavePosition = $true)
  if (-not $script:PetWalkActive) { return }
  $script:PetWalkActive = $false
  $script:PetWalkRemaining = 0.0
  Set-PetOrientation -Orientation $script:PetWalkPreOrientation -FacingLeft $script:PetWalkPreFacingLeft
  $now = $script:PetClock.Elapsed.TotalSeconds
  $script:PetWalkNextAt = $now + (Get-Random -Minimum 22 -Maximum 46)
  if ($SavePosition) {
    try { Save-PetState } catch { }
    if ((Get-Random -Minimum 0 -Maximum 2) -eq 0) {
      $script:PetSitUntil = $now + ((Get-Random -Minimum 220 -Maximum 420) / 100.0)
    }
  }
}

function Start-PetEdgePeekIfNear {
  if ($script:PetLocked -or $script:PetPeekActive -or $script:PetWalkActive -or $script:PetGlideActive) { return }
  if (-not $script:PetWindow.IsVisible) { return }
  $leftGap = $script:PetWindow.Left - $script:PetBoundLeft
  $rightGap = $script:PetBoundRight - ($script:PetWindow.Left + $script:PetWidth)
  if ($leftGap -lt 32 -and $leftGap -le $rightGap) {
    try { Start-PetEdgePeek -AtLeftEdge $true } catch { }
  } elseif ($rightGap -lt 32) {
    try { Start-PetEdgePeek -AtLeftEdge $false } catch { }
  }
}

function Start-PetGlide {
  param([double]$VX, [double]$VY)
  if ($script:PetLocked -or $script:PetGlideActive -or $script:PetPeekActive) { return $false }
  $speed = [math]::Sqrt(($VX * $VX) + ($VY * $VY))
  if ($speed -lt 80.0) { return $false }
  if ($speed -gt 380.0) {
    $scale = 380.0 / $speed
    $VX = $VX * $scale
    $VY = $VY * $scale
  }
  $script:PetGlidePreOrientation = $script:PetOrientation
  $script:PetGlidePreFacingLeft = $script:PetFacingLeft
  if ([math]::Abs($VX) -gt 40.0) {
    Set-PetOrientation -Orientation 'side' -FacingLeft ($VX -lt 0)
  }
  $script:PetGlideVX = $VX
  $script:PetGlideVY = $VY
  $script:PetGlideSince = $script:PetClock.Elapsed.TotalSeconds
  $script:PetGlideActive = $true
  return $true
}

function Stop-PetGlide {
  param([bool]$SavePosition = $true)
  if (-not $script:PetGlideActive) { return }
  $script:PetGlideActive = $false
  $script:PetGlideVX = 0.0
  $script:PetGlideVY = 0.0
  Set-PetOrientation -Orientation $script:PetGlidePreOrientation -FacingLeft $script:PetGlidePreFacingLeft
  $script:PetLandAt = $script:PetClock.Elapsed.TotalSeconds
  if ($SavePosition) { try { Save-PetState } catch { } }
  if (-not $script:PetLocked -and -not $script:PetPressed) {
    try { Start-PetEdgePeekIfNear } catch { }
  }
}

function Start-PetEdgePeek {
  param([bool]$AtLeftEdge)
  if (-not $script:PetWindow.IsVisible -or $script:PetPressed -or $script:PetLocked -or $script:PetPeekActive -or $script:PetWalkActive) { return }
  $script:PetPrePeekOrientation = $script:PetOrientation
  $script:PetPrePeekFacingLeft = $script:PetFacingLeft
  $script:PetPeekBaseLeft = $script:PetWindow.Left
  $script:PetPeekDir = if ($AtLeftEdge) { -1 } else { 1 }
  $script:PetPeekStart = $script:PetClock.Elapsed.TotalSeconds
  $script:PetPeekActive = $true
  if ($AtLeftEdge) {
    Set-PetOrientation -Orientation 'side' -FacingLeft $false
  } else {
    Set-PetOrientation -Orientation 'side' -FacingLeft $true
  }
}

function Stop-PetEdgePeek {
  if (-not $script:PetPeekActive) { return }
  $script:PetPeekActive = $false
  try { $script:PetWindow.Left = $script:PetPeekBaseLeft } catch { }
  Set-PetOrientation -Orientation $script:PetPrePeekOrientation -FacingLeft $script:PetPrePeekFacingLeft
}

function Reset-PetChatterTimer {
  $now = $script:PetClock.Elapsed.TotalSeconds
  $script:PetNextChatterAt = $now + $script:PetIdleChatterAfter
  $script:PetWalkNextAt = $now + (Get-Random -Minimum 20 -Maximum 40)
  $script:PetNextNapAt = $now + (Get-Random -Minimum 100 -Maximum 180)
  $script:PetNextBlinkAt = $now + ((Get-Random -Minimum 250 -Maximum 600) / 100.0)
  $script:PetNextTiltAt = $now + ((Get-Random -Minimum 700 -Maximum 1300) / 100.0)
  $script:PetNapActive = $false
  $script:PetNapUntil = 0.0
  $script:PetSitUntil = 0.0
  $script:PetTiltUntil = 0.0
  $script:PetBlinkUntil = 0.0
}

function Get-PetGreetingCategory {
  $hour = (Get-Date).Hour
  if ($hour -ge 5 -and $hour -lt 11) { return 'greetMorning' }
  if ($hour -ge 11 -and $hour -lt 14) { return 'greetNoon' }
  if ($hour -ge 14 -and $hour -lt 18) { return 'greetAfternoon' }
  if ($hour -ge 18 -and $hour -lt 23) { return 'greetEvening' }
  return 'greetNight'
}

function Invoke-PetClick {
  $now = $script:PetClock.Elapsed.TotalSeconds
  if ($script:PetClickOnHead) {
    $script:PetPatAt = $now
    Show-PetSpeech -Category 'pat'
    $script:PetClickAt = $now
    Reset-PetChatterTimer
    return
  }
  $since = $now - $script:PetClickAt
  if ($script:PetClickAt -lt -50 -or $since -gt 600) {
    Show-PetSpeech -Category (Get-PetGreetingCategory)
    $script:PetClickStreak = 1
  } else {
    if ($since -le 1.35) { $script:PetClickStreak++ } else { $script:PetClickStreak = 1 }
    if ($script:PetClickStreak -ge 2) {
      Show-PetSpeech -Category 'clickRepeat'
    } else {
      Show-PetSpeech -Category 'click'
    }
  }
  $script:PetClickAt = $now
  Reset-PetChatterTimer
}

function Update-PetOrientationVisual {
  if ($script:PetOrientation -eq 'side') {
    $script:PetImage.Source = $script:PetSideBitmap
    # The supplied side sprite natively faces left; mirror it for right-facing.
    if ($script:PetFacingLeft) { $script:PetFlipTransform.ScaleX = 1 } else { $script:PetFlipTransform.ScaleX = -1 }
  } elseif ($script:PetOrientation -eq 'back') {
    $script:PetImage.Source = $script:PetBackBitmap
    $script:PetFlipTransform.ScaleX = 1
  } else {
    $script:PetImage.Source = $script:PetFrontBitmap
    $script:PetFlipTransform.ScaleX = 1
  }
}

function Set-PetOrientation {
  param([string]$Orientation = 'front', [bool]$FacingLeft = $false)
  if (-not ($Orientation -eq 'front' -or $Orientation -eq 'side' -or $Orientation -eq 'back')) { return }
  $script:PetOrientation = $Orientation
  $script:PetFacingLeft = [bool]$FacingLeft
  Update-PetOrientationVisual
}

function Invoke-PetDoubleClick {
  $next = 'front'
  if ($script:PetOrientation -eq 'front') { $next = 'side' }
  elseif ($script:PetOrientation -eq 'side') { $next = 'back' }
  $facingLeft = ($next -eq 'side')
  Set-PetOrientation -Orientation $next -FacingLeft $facingLeft
  Reset-PetChatterTimer
}

function Close-PetMenu {
  $menu = $script:PetMenuWindow
  $script:PetMenuWindow = $null
  if ($null -ne $menu) {
    try { $menu.Close() } catch { }
  }
}

function Invoke-PetMenuCommand {
  param([string]$Command)
  Close-PetMenu
  switch ($Command) {
    'reset' {
      Hide-PetSpeech
      Reset-PetWindowPosition
      Save-PetState
      if ($script:PetWindow.IsVisible) { Show-PetSpeech -Category 'reset' }
    }
    'lock' {
      $script:PetLocked = -not $script:PetLocked
      Hide-PetSpeech
      Save-PetState
      Update-PetSettingsControls
    }
    'idle' {
      $script:PetIdleEnabled = -not $script:PetIdleEnabled
      Save-PetState
      Update-PetSettingsControls
    }
    'say' {
      Show-PetSpeech
    }
    'pomodoroToggle' {
      if ($script:PetPomodoroEnabled) {
        $script:PetPomodoroPaused = -not $script:PetPomodoroPaused
        if ($script:PetPomodoroPaused) {
          $null = Show-PetLocalReminder -Text '专注先暂停一下，等会儿再继续～' -Tone 'info' -TtlSeconds 3.0
        } else {
          $null = Show-PetLocalReminder -Text '好，继续专注～' -Tone 'working' -TtlSeconds 3.0
        }
      }
    }
    'pomodoroSkip' {
      if ($script:PetPomodoroEnabled) { Skip-PetPomodoroPhase }
    }
    'settings' {
      Hide-PetSpeech
      Show-PetSettingsWindow -PageIndex 0
    }
    'about' {
      Hide-PetSpeech
      Show-PetSettingsWindow -PageIndex 4
    }
    'exit' {
      $script:PetWindow.Close()
    }
  }
}

function Add-PetMenuItem {
  param(
    [System.Windows.Controls.StackPanel]$Stack,
    [string]$Label,
    [string]$IconData,
    [string]$Command,
    [string]$Hint = ''
  )

  $row = New-Object System.Windows.Controls.Border
  $row.CornerRadius = [System.Windows.CornerRadius]::new(8)
  $row.Background = [System.Windows.Media.Brushes]::Transparent
  $row.Height = 34
  $row.Padding = [System.Windows.Thickness]::new(8, 0, 8, 0)
  $row.Margin = [System.Windows.Thickness]::new(0, 1, 0, 1)

  $grid = New-Object System.Windows.Controls.Grid
  $colIcon = New-Object System.Windows.Controls.ColumnDefinition
  $colIcon.Width = [System.Windows.GridLength]::new(24)
  $colText = New-Object System.Windows.Controls.ColumnDefinition
  $colText.Width = [System.Windows.GridLength]::new(1, [System.Windows.GridUnitType]::Star)
  $colHint = New-Object System.Windows.Controls.ColumnDefinition
  $colHint.Width = [System.Windows.GridLength]::Auto
  $grid.ColumnDefinitions.Add($colIcon)
  $grid.ColumnDefinitions.Add($colText)
  $grid.ColumnDefinitions.Add($colHint)

  $icon = New-Object System.Windows.Shapes.Path
  $icon.Data = [System.Windows.Media.Geometry]::Parse($IconData)
  $icon.Stroke = $script:PetMenuIconBrush
  $icon.StrokeThickness = 1.5
  $icon.StrokeStartLineCap = [System.Windows.Media.PenLineCap]::Round
  $icon.StrokeEndLineCap = [System.Windows.Media.PenLineCap]::Round
  $icon.StrokeLineJoin = [System.Windows.Media.PenLineJoin]::Round
  $icon.Width = 16
  $icon.Height = 16
  $icon.HorizontalAlignment = [System.Windows.HorizontalAlignment]::Left
  $icon.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
  $icon.SnapsToDevicePixels = $true
  $icon.IsHitTestVisible = $false
  [System.Windows.Controls.Grid]::SetColumn($icon, 0)
  $grid.Children.Add($icon) | Out-Null

  $labelBlock = New-Object System.Windows.Controls.TextBlock
  $labelBlock.Text = $Label
  $labelBlock.FontFamily = $script:PetFontFamily
  $labelBlock.FontSize = 13
  $labelBlock.Foreground = $script:PetPrimaryBrush
  $labelBlock.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
  $labelBlock.TextTrimming = [System.Windows.TextTrimming]::CharacterEllipsis
  $labelBlock.IsHitTestVisible = $false
  [System.Windows.Controls.Grid]::SetColumn($labelBlock, 1)
  $grid.Children.Add($labelBlock) | Out-Null

  if (-not [string]::IsNullOrEmpty($Hint)) {
    $hintBlock = New-Object System.Windows.Controls.TextBlock
    $hintBlock.Text = $Hint
    $hintBlock.FontFamily = $script:PetFontFamily
    $hintBlock.FontSize = 11.5
    $hintBlock.Foreground = $script:PetMenuMutedBrush
    $hintBlock.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
    $hintBlock.Margin = [System.Windows.Thickness]::new(12, 0, 2, 0)
    $hintBlock.IsHitTestVisible = $false
    [System.Windows.Controls.Grid]::SetColumn($hintBlock, 2)
    $grid.Children.Add($hintBlock) | Out-Null
  }

  $row.Child = $grid
  $Stack.Children.Add($row) | Out-Null

  $row.Tag = $Command
  $row.Add_MouseEnter({
    param($sender, $eventArgs)
    if ($null -ne $sender) { $sender.Background = $script:PetMenuHoverBrush }
  })
  $row.Add_MouseLeave({
    param($sender, $eventArgs)
    if ($null -ne $sender) { $sender.Background = [System.Windows.Media.Brushes]::Transparent }
  })
  $row.Add_MouseLeftButtonUp({
    param($sender, $eventArgs)
    if ($null -ne $sender) { Invoke-PetMenuCommand -Command ([string]$sender.Tag) }
    $eventArgs.Handled = $true
  })
}

function Add-PetMenuDivider {
  param([System.Windows.Controls.StackPanel]$Stack)
  $line = New-Object System.Windows.Controls.Border
  $line.Height = 1
  $line.Margin = [System.Windows.Thickness]::new(8, 5, 8, 5)
  $line.Background = $script:PetDividerBrush
  $Stack.Children.Add($line) | Out-Null
}

function New-PetMenuWindow {
  $menuWindow = New-Object System.Windows.Window
  $menuWindow.Title = 'Whale Pet Menu'
  $menuWindow.WindowStyle = [System.Windows.WindowStyle]::None
  $menuWindow.AllowsTransparency = $true
  $menuWindow.Background = [System.Windows.Media.Brushes]::Transparent
  $menuWindow.Topmost = $true
  $menuWindow.ShowInTaskbar = $false
  $menuWindow.ShowActivated = $false
  $menuWindow.ResizeMode = [System.Windows.ResizeMode]::NoResize
  $menuWindow.WindowStartupLocation = [System.Windows.WindowStartupLocation]::Manual
  $menuWindow.SizeToContent = [System.Windows.SizeToContent]::WidthAndHeight
  $menuWindow.UseLayoutRounding = $true

  $outer = New-Object System.Windows.Controls.Border
  $outer.Padding = [System.Windows.Thickness]::new(18)
  $outer.Background = [System.Windows.Media.Brushes]::Transparent

  $card = New-Object System.Windows.Controls.Border
  $card.Width = 212
  $card.CornerRadius = [System.Windows.CornerRadius]::new(12)
  $card.Background = $script:PetMenuBgBrush
  $card.BorderBrush = $script:PetMenuBorderBrush
  $card.BorderThickness = [System.Windows.Thickness]::new(1)
  $card.Padding = [System.Windows.Thickness]::new(4)
  $shadow = New-Object System.Windows.Media.Effects.DropShadowEffect
  $shadow.BlurRadius = 22
  $shadow.ShadowDepth = 6
  $shadow.Direction = 270
  $shadow.Opacity = 0.48
  $shadow.Color = [System.Windows.Media.Color]::FromRgb(0, 0, 0)
  $card.Effect = $shadow

  $stack = New-Object System.Windows.Controls.StackPanel
  $card.Child = $stack
  $outer.Child = $card
  $menuWindow.Content = $outer

  Add-PetMenuItem -Stack $stack -Label '回到右下角' -Command 'reset' -IconData 'M 4,4 L 12,12 M 12,5.5 L 12,12 L 5.5,12'
  if ($script:PetLocked) {
    Add-PetMenuItem -Stack $stack -Label '解锁位置' -Command 'lock' -IconData 'M 5,7 L 11,7 L 11,13 L 5,13 Z M 7,7 L 7,5.2 A 1.8,1.8 0 0 1 11,5.2 L 11,7'
  } else {
    Add-PetMenuItem -Stack $stack -Label '锁定位置' -Command 'lock' -IconData 'M 5,7 L 11,7 L 11,13 L 5,13 Z M 7,7 L 7,5.2 A 1.8,1.8 0 0 1 11,5.2 L 11,7'
  }
  $idleHint = '已关闭'
  if ($script:PetIdleEnabled) { $idleHint = '已开启' }
  Add-PetMenuItem -Stack $stack -Label '待机微动效' -Hint $idleHint -Command 'idle' -IconData 'M 1.5,8 L 4.5,8 L 6,4 L 8.5,12 L 10,8 L 14.5,8'
  Add-PetMenuItem -Stack $stack -Label '再说一句' -Command 'say' -IconData 'M 3,4 L 13,4 L 13,11 L 7.5,11 L 4.5,13 L 4.5,11 L 3,11 Z'
  if ($script:PetPomodoroEnabled) {
    if ($script:PetPomodoroPaused) {
      Add-PetMenuItem -Stack $stack -Label '继续专注' -Command 'pomodoroToggle' -IconData 'M 5,3 L 13,8 L 5,13 Z'
    } else {
      Add-PetMenuItem -Stack $stack -Label '暂停专注' -Command 'pomodoroToggle' -IconData 'M 5,3 L 5,13 M 11,3 L 11,13'
    }
    Add-PetMenuItem -Stack $stack -Label '跳过当前阶段' -Command 'pomodoroSkip' -IconData 'M 4,3 L 8,8 L 4,13 M 12,3 L 12,13'
  }
  Add-PetMenuDivider -Stack $stack
  Add-PetMenuItem -Stack $stack -Label '设置…' -Command 'settings' -IconData 'M 2,5 H 14 M 2,11 H 14 M 5.5,3 V 7 M 10.5,9 V 13'
  Add-PetMenuItem -Stack $stack -Label '关于大肥鱼…' -Command 'about' -IconData 'M 8,2 A 6,6 0 1 0 8,14 A 6,6 0 1 0 8,2 M 8,7.2 L 8,11 M 8,4.6 L 8,4.9'
  Add-PetMenuDivider -Stack $stack
  Add-PetMenuItem -Stack $stack -Label '退出桌宠' -Command 'exit' -IconData 'M 4,4 L 12,12 M 12,4 L 4,12'
  return $menuWindow
}

function Show-PetMenu {
  param([double]$CursorX, [double]$CursorY)
  Update-PetBounds
  Close-PetMenu
  # Opening the menu hides any bubble. Clear the DSH presentation key so the
  # latest reminder/state can come back when the menu is dismissed.
  $script:PetDshShownKey = ''
  Hide-PetSpeech

  $menuWindow = New-PetMenuWindow
  $script:PetMenuWindow = $menuWindow
  $menuWindow.Opacity = 0
  $menuWindow.Show()
  $menuWindow.UpdateLayout()

  $mw = $menuWindow.ActualWidth
  $mh = $menuWindow.ActualHeight
  $inset = 18.0
  $left = $CursorX - $inset
  $top = $CursorY - $inset
  if (($left + $mw) -gt $script:PetBoundRight) { $left = $CursorX - ($mw - $inset) }
  if (($top + $mh) -gt $script:PetBoundBottom) { $top = $CursorY - ($mh - $inset) }
  if ($left -lt $script:PetBoundLeft) { $left = $script:PetBoundLeft }
  if ($top -lt $script:PetBoundTop) { $top = $script:PetBoundTop }
  if (($left + $mw) -gt $script:PetBoundRight) { $left = $script:PetBoundRight - $mw }
  if (($top + $mh) -gt $script:PetBoundBottom) { $top = $script:PetBoundBottom - $mh }
  $menuWindow.Left = $left
  $menuWindow.Top = $top
  $menuWindow.Opacity = 1

  $menuWindow.Add_Deactivated({
    Close-PetMenu
    Update-PetDshAfterLocalBubble
  })
  $menuWindow.Add_PreviewKeyDown({
    param($sender, $eventArgs)
    if ($eventArgs.Key -eq [System.Windows.Input.Key]::Escape) {
      Close-PetMenu
      Update-PetDshAfterLocalBubble
      $eventArgs.Handled = $true
    }
  })
  $null = $menuWindow.Activate()
  $null = $menuWindow.Focus()
}

$window.Add_MouseRightButtonUp({
  if ($script:PetSingleClickTimer.IsEnabled) {
    $script:PetSingleClickTimer.Stop()
    $script:PetSecondClickPending = $false
  }
  if ($script:PetWalkActive) { try { Stop-PetWalk -SavePosition $true } catch { } }
  if ($script:PetGlideActive) { try { Stop-PetGlide -SavePosition $true } catch { } }
  if ($script:PetPeekActive) { try { Stop-PetEdgePeek } catch { } }
  Reset-PetChatterTimer
  $point = $_.GetPosition($script:PetWindow)
  $cursorLeft = $script:PetWindow.Left + $point.X
  $cursorTop = $script:PetWindow.Top + $point.Y
  Show-PetMenu -CursorX $cursorLeft -CursorY $cursorTop
  $_.Handled = $true
})

# ---------- Pointer handling: click vs drag, clamping, state persistence ----------

$script:PetSingleClickTimer = New-Object System.Windows.Threading.DispatcherTimer
$script:PetSingleClickTimer.Interval = [TimeSpan]::FromMilliseconds(260)
$script:PetSingleClickTimer.Add_Tick({
  $script:PetSingleClickTimer.Stop()
  Invoke-PetClick
})

$window.Add_MouseWheel({
  if (([System.Windows.Input.Keyboard]::Modifiers -band [System.Windows.Input.ModifierKeys]::Control) -ne 0) {
    if ($script:PetWalkActive) { try { Stop-PetWalk -SavePosition $true } catch { } }
    if ($script:PetGlideActive) { try { Stop-PetGlide -SavePosition $true } catch { } }
    if ($script:PetPeekActive) { try { Stop-PetEdgePeek } catch { } }
    $levels = @(0.75, 1.0, 1.4)
    $index = 1
    for ($i = 0; $i -lt $levels.Count; $i++) {
      if ([math]::Abs($levels[$i] - $script:PetScaleFactor) -lt 0.0001) { $index = $i }
    }
    if ($_.Delta -gt 0) { $index++ } else { $index-- }
    if ($index -lt 0) { $index = 0 }
    if ($index -ge $levels.Count) { $index = $levels.Count - 1 }
    if ([math]::Abs($levels[$index] - $script:PetScaleFactor) -gt 0.0001) {
      Set-PetScale -Factor $levels[$index]
    }
    Reset-PetChatterTimer
    $_.Handled = $true
  }
})

$image.Add_MouseLeftButtonDown({
  if ($_.ChangedButton -ne [System.Windows.Input.MouseButton]::Left) { return }
  if ($script:PetWalkActive) { try { Stop-PetWalk -SavePosition $true } catch { } }
  if ($script:PetGlideActive) { try { Stop-PetGlide -SavePosition $true } catch { } }
  if ($script:PetPeekActive) { try { Stop-PetEdgePeek } catch { } }
  $script:PetDizzyUntil = 0.0
  $point = $_.GetPosition($script:PetWindow)
  $script:PetClickOnHead = ($point.Y -lt ($script:PetHeight * 0.50))
  $script:PetDragOffsetX = $point.X
  $script:PetDragOffsetY = $point.Y
  $script:PetPressed = $true
  $script:PetDragMoved = $false
  $script:PetActuallyMoved = $false
  $script:PetDragSpoken = $false
  $script:PetDragStartLeft = $script:PetWindow.Left
  $script:PetDragStartTop = $script:PetWindow.Top
  $script:PetPreDragOrientation = $script:PetOrientation
  $script:PetPreDragFacingLeft = $script:PetFacingLeft
  $script:PetDragLastLeft = $script:PetWindow.Left
  $script:PetDragLastTop = $script:PetWindow.Top
  $script:PetDragLastMoveTime = $script:PetClock.Elapsed.TotalSeconds
  $script:PetDragVelX = 0.0
  $script:PetDragVelY = 0.0
  $script:PetDragShakeDir = 0
  $script:PetDragShakeCount = 0
  $script:PetDragShakeLastAt = 0.0
  $script:PetDragShakeDizzy = $false
  if ($script:PetSingleClickTimer.IsEnabled) {
    $script:PetSingleClickTimer.Stop()
    $script:PetSecondClickPending = $true
  } else {
    $script:PetSecondClickPending = $false
  }
  $script:PetDragging = (-not $script:PetLocked)
  $script:PetDshShownKey = ''
  Hide-PetSpeech
  Reset-PetChatterTimer
  $null = $script:PetWindow.CaptureMouse()
  $_.Handled = $true
})

$window.Add_MouseMove({
  if (-not $script:PetPressed) { return }
  $point = $_.GetPosition($script:PetWindow)
  $dx = $point.X - $script:PetDragOffsetX
  $dy = $point.Y - $script:PetDragOffsetY
  if (-not $script:PetDragMoved) {
    if (([math]::Abs($dx) + [math]::Abs($dy)) -gt 3.0) { $script:PetDragMoved = $true }
  }
  if ($script:PetDragging -and $script:PetDragMoved) {
    if (-not $script:PetDragSpoken) {
      $script:PetDragSpoken = $true
      Show-PetSpeech -Category 'dragStart'
    }
    Set-PetWindowPosition -Left ($script:PetWindow.Left + $dx) -Top ($script:PetWindow.Top + $dy)
    $script:PetActuallyMoved = $true
    $nowMove = $script:PetClock.Elapsed.TotalSeconds
    $moveDt = $nowMove - $script:PetDragLastMoveTime
    if ($moveDt -gt 0.001 -and $moveDt -lt 0.4) {
      $instVX = ($script:PetWindow.Left - $script:PetDragLastLeft) / $moveDt
      $instVY = ($script:PetWindow.Top - $script:PetDragLastTop) / $moveDt
      if ($instVX -gt 600.0) { $instVX = 600.0 } elseif ($instVX -lt -600.0) { $instVX = -600.0 }
      if ($instVY -gt 600.0) { $instVY = 600.0 } elseif ($instVY -lt -600.0) { $instVY = -600.0 }
      $script:PetDragVelX = ($script:PetDragVelX * 0.35) + ($instVX * 0.65)
      $script:PetDragVelY = ($script:PetDragVelY * 0.35) + ($instVY * 0.65)
      if ([math]::Abs($instVX) -gt 260.0) {
        $dir = if ($instVX -gt 0.0) { 1 } else { -1 }
        if ($script:PetDragShakeDir -ne 0 -and $dir -ne $script:PetDragShakeDir -and ($nowMove - $script:PetDragShakeLastAt) -lt 0.45) {
          $script:PetDragShakeCount += 1
        } elseif (($nowMove - $script:PetDragShakeLastAt) -gt 0.6) {
          $script:PetDragShakeCount = 0
        }
        if ($dir -ne $script:PetDragShakeDir) {
          $script:PetDragShakeDir = $dir
          $script:PetDragShakeLastAt = $nowMove
        }
        if ($script:PetDragShakeCount -ge 3) { $script:PetDragShakeDizzy = $true }
      }
    }
    $script:PetDragLastLeft = $script:PetWindow.Left
    $script:PetDragLastTop = $script:PetWindow.Top
    $script:PetDragLastMoveTime = $nowMove
    if ($script:PetTurnOnDrag) {
      $movedX = $script:PetWindow.Left - $script:PetDragStartLeft
      $movedY = $script:PetWindow.Top - $script:PetDragStartTop
      if ([math]::Abs($movedX) -gt 2.5 -and [math]::Abs($movedX) -ge ([math]::Abs($movedY) * 0.9)) {
        Set-PetOrientation -Orientation 'side' -FacingLeft ($movedX -lt 0)
      } else {
        Set-PetOrientation -Orientation 'front' -FacingLeft $false
      }
    }
    if ($script:PetBubbleWindow.IsVisible) { Position-PetSpeech }
  }
})

$window.Add_MouseLeftButtonUp({
  if (-not $script:PetPressed) { return }
  $wasDrag = $script:PetDragMoved
  $wasMoved = $script:PetActuallyMoved
  $script:PetPressed = $false
  $script:PetDragging = $false
  $script:PetDragMoved = $false
  $script:PetActuallyMoved = $false
  $null = $script:PetWindow.ReleaseMouseCapture()
  $_.Handled = $true
  if ($wasDrag) {
    Set-PetOrientation -Orientation $script:PetPreDragOrientation -FacingLeft $script:PetPreDragFacingLeft
    $script:PetSecondClickPending = $false
    if ($wasMoved) {
      Save-PetState
      $nowRelease = $script:PetClock.Elapsed.TotalSeconds
      if ($script:PetDragShakeDizzy) {
        Show-PetSpeech -Category 'dizzy'
        $script:PetDizzyUntil = $nowRelease + 1.8
      } else {
        Show-PetSpeech -Category 'dragEnd'
      }
      $startedGlide = $false
      if (-not $script:PetLocked) {
        $glideVX = 0.0
        $glideVY = 0.0
        if (($nowRelease - $script:PetDragLastMoveTime) -lt 0.16) {
          $glideVX = $script:PetDragVelX
          $glideVY = $script:PetDragVelY
        }
        $startedGlide = Start-PetGlide -VX $glideVX -VY $glideVY
      }
      if (-not $startedGlide) {
        $script:PetLandAt = $nowRelease
        try { Start-PetEdgePeekIfNear } catch { }
      }
    }
    $script:PetDragShakeDizzy = $false
    Reset-PetChatterTimer
  } elseif ($script:PetSecondClickPending) {
    $script:PetSecondClickPending = $false
    Invoke-PetDoubleClick
  } else {
    $script:PetSingleClickTimer.Stop()
    $script:PetSingleClickTimer.Start()
  }
})

$window.Add_LostMouseCapture({
  if ($script:PetPressed) {
    $wasDrag = $script:PetDragMoved
    $wasMoved = $script:PetActuallyMoved
    $script:PetPressed = $false
    $script:PetDragging = $false
    $script:PetDragMoved = $false
    $script:PetActuallyMoved = $false
    if ($wasDrag) {
      Set-PetOrientation -Orientation $script:PetPreDragOrientation -FacingLeft $script:PetPreDragFacingLeft
      if ($wasMoved) { Save-PetState }
    }
  }
})

$window.Add_Deactivated({
  $script:PetWindow.Topmost = $true
})

$window.Add_Closing({
  try { Save-PetState } catch { }
  Close-PetMenu
  Hide-PetSpeech
  try { Close-PetSettingsWindow } catch { }
  try { Close-PetTray } catch { }
  try { $script:PetFrameTimer.Stop() } catch { }
  try { $script:PetStateSyncTimer.Stop() } catch { }
  try { $script:PetSingleClickTimer.Stop() } catch { }
  try { $script:PetFullscreenTimer.Stop() } catch { }
  try { $script:PetDshStatusTimer.Stop() } catch { }
  try { $script:PetReminderTimer.Stop() } catch { }
})

# ---------- Per-frame transforms: idle breathing/sway + click bounce ----------

$script:PetFrameTimer = New-Object System.Windows.Threading.DispatcherTimer
$script:PetFrameTimer.Interval = [TimeSpan]::FromMilliseconds(33)
$script:PetFrameTimer.Add_Tick({
  $t = $script:PetClock.Elapsed.TotalSeconds
  $dt = $t - $script:PetLastFrameTime
  if ($dt -lt 0 -or $dt -gt 0.25) { $dt = 0.033 }
  $script:PetLastFrameTime = $t
  $scaleX = 1.0
  $scaleY = 1.0
  $angle = 0.0
  $lift = 0.0

  if (-not $script:PetIdleEnabled) {
    if ($script:PetWalkActive) { try { Stop-PetWalk -SavePosition $true } catch { } }
    $script:PetNapActive = $false
    $script:PetNapUntil = 0.0
    $script:PetSitUntil = 0.0
  }

  if ($script:PetWalkActive) {
    if (-not (Test-PetWalkAllowed)) {
      try { Stop-PetWalk -SavePosition $true } catch { }
    } else {
      $step = $script:PetWalkSpeed * $dt
      if ($step -gt $script:PetWalkRemaining) { $step = $script:PetWalkRemaining }
      $oldLeft = $script:PetWindow.Left
      Set-PetWindowPosition -Left ($oldLeft + ($script:PetWalkDir * $step)) -Top $script:PetWindow.Top
      $newLeft = $script:PetWindow.Left
      $moved = [math]::Abs($newLeft - $oldLeft)
      $script:PetWalkRemaining -= $moved
      $script:PetWalkPhase += $dt * 9.0
      if ($script:PetBubbleWindow.IsVisible) { try { Position-PetSpeech } catch { } }
      $atBound = if ($script:PetWalkDir -lt 0) {
        $newLeft -le ($script:PetBoundLeft + 0.05)
      } else {
        $newLeft -ge ($script:PetBoundRight - $script:PetWidth - 2.05)
      }
      if ($script:PetWalkRemaining -le 0.1 -or $atBound) {
        try { Stop-PetWalk -SavePosition $true } catch { }
      }
    }
  }

  if ($script:PetGlideActive) {
    if ($script:PetPressed -or $script:PetLocked -or $null -ne $script:PetMenuWindow -or $null -ne $script:PetSettingsWindow `
        -or $script:PetUserHidden -or $script:PetFullscreenHidden -or -not $script:PetWindow.IsVisible) {
      try { Stop-PetGlide -SavePosition $true } catch { }
    } else {
      $oldGlideLeft = $script:PetWindow.Left
      $oldGlideTop = $script:PetWindow.Top
      Set-PetWindowPosition -Left ($oldGlideLeft + ($script:PetGlideVX * $dt)) -Top ($oldGlideTop + ($script:PetGlideVY * $dt))
      $actualGlideX = $script:PetWindow.Left - $oldGlideLeft
      $actualGlideY = $script:PetWindow.Top - $oldGlideTop
      $glideDecay = [math]::Exp(-5.5 * $dt)
      $script:PetGlideVX = $script:PetGlideVX * $glideDecay
      $script:PetGlideVY = $script:PetGlideVY * $glideDecay
      if ([math]::Abs($script:PetGlideVX) -gt 1.0 -and [math]::Abs($actualGlideX) -lt 0.001) { $script:PetGlideVX = 0.0 }
      if ([math]::Abs($script:PetGlideVY) -gt 1.0 -and [math]::Abs($actualGlideY) -lt 0.001) { $script:PetGlideVY = 0.0 }
      if ($script:PetBubbleWindow.IsVisible) { try { Position-PetSpeech } catch { } }
      $glideSpeed = [math]::Sqrt(($script:PetGlideVX * $script:PetGlideVX) + ($script:PetGlideVY * $script:PetGlideVY))
      if ($glideSpeed -lt 16.0 -or ($t - $script:PetGlideSince) -gt 1.2) {
        try { Stop-PetGlide -SavePosition $true } catch { }
      }
    }
  }

  if ($script:PetPeekActive) {
    if ($script:PetPressed -or $null -ne $script:PetMenuWindow -or $null -ne $script:PetSettingsWindow -or $script:PetWalkActive -or -not $script:PetWindow.IsVisible) {
      try { Stop-PetEdgePeek } catch { }
    } else {
      $peekAge = $t - $script:PetPeekStart
      if ($peekAge -ge $script:PetPeekDuration) {
        try { Stop-PetEdgePeek } catch { }
      } else {
        $slide = 0.32
        $peekP = 1.0
        if ($peekAge -lt $slide) { $peekP = $peekAge / $slide }
        elseif ($peekAge -gt ($script:PetPeekDuration - $slide)) { $peekP = ($script:PetPeekDuration - $peekAge) / $slide }
        if ($peekP -lt 0) { $peekP = 0.0 }
        if ($peekP -gt 1) { $peekP = 1.0 }
        $script:PetWindow.Left = $script:PetPeekBaseLeft + ($script:PetPeekDir * 23.0 * $peekP)
        if ($script:PetBubbleWindow.IsVisible) { try { Position-PetSpeech } catch { } }
      }
    }
  }

  if ($script:PetNapActive -and $t -ge $script:PetNapUntil) {
    # A nap is only a short idle phase, not a terminal state: wake up on its
    # own so later automatic walks/chatter can still happen without a click.
    $script:PetNapActive = $false
    $script:PetNapUntil = 0.0
    $script:PetNextNapAt = $t + (Get-Random -Minimum 120 -Maximum 240)
  }

  if ($script:PetIdleEnabled -and -not $script:PetWalkActive -and -not $script:PetPeekActive -and -not $script:PetNapActive -and -not $script:PetGlideActive `
      -and $t -ge $script:PetNextNapAt -and $script:PetWindow.IsVisible -and -not $script:PetPressed `
      -and $null -eq $script:PetMenuWindow -and $null -eq $script:PetSettingsWindow) {
    $script:PetNapActive = $true
    $script:PetNapUntil = $t + (Get-Random -Minimum 30 -Maximum 60)
    $script:PetSitUntil = 0.0
    if (Test-PetCanAnnounce) {
      $null = Show-PetLocalReminder -Text 'Zzz…' -Tone 'info' -TtlSeconds 2.6 -Bounce $false
    }
  }

  if ($script:PetIdleEnabled -and -not $script:PetWalkActive -and -not $script:PetNapActive -and -not $script:PetPeekActive -and -not $script:PetGlideActive `
      -and $t -ge $script:PetWalkNextAt) {
    if (Test-PetWalkAllowed) { $null = Start-PetWalk }
  }

  if ($script:PetIdleEnabled -and -not $script:PetPressed) {
    $breathe = [math]::Sin($t * 2.0 * [math]::PI / 3.6)
    $scaleX = 1.0 - (0.006 * $breathe)
    $scaleY = 1.0 + (0.014 * $breathe)
    $angle = 0.8 * [math]::Sin($t * 2.0 * [math]::PI / 5.8)
    $lift = -0.7 * (0.5 + 0.5 * $breathe)
  }

  if ($script:PetIdleEnabled -and -not $script:PetPressed -and -not $script:PetWalkActive -and -not $script:PetPeekActive -and -not $script:PetGlideActive) {
    if ($t -ge $script:PetNextBlinkAt) {
      $script:PetBlinkUntil = $t + 0.12
      $script:PetNextBlinkAt = $t + ((Get-Random -Minimum 260 -Maximum 620) / 100.0)
    }
    if ($t -lt $script:PetBlinkUntil) {
      $scaleY = $scaleY * 0.962
      $scaleX = $scaleX * 1.012
    }
    if (-not $script:PetNapActive -and $t -ge $script:PetNextTiltAt) {
      $script:PetTiltAngle = if ((Get-Random -Minimum 0 -Maximum 2) -eq 0) { 6.5 } else { -6.5 }
      $script:PetTiltUntil = $t + ((Get-Random -Minimum 140 -Maximum 260) / 100.0)
      $script:PetNextTiltAt = $t + ((Get-Random -Minimum 700 -Maximum 1300) / 100.0)
    }
    if (-not $script:PetNapActive -and $t -lt $script:PetTiltUntil) {
      $angle = $angle + $script:PetTiltAngle
    }
  }

  if ($script:PetNapActive) {
    $scaleX = $scaleX * 1.012
    $scaleY = $scaleY * 0.945
    $angle = $angle - 2.2
    $lift = $lift + 2.0
  }

  if ($t -lt $script:PetSitUntil -and -not $script:PetWalkActive -and -not $script:PetPressed) {
    $scaleX = $scaleX * 1.025
    $scaleY = $scaleY * 0.925
    $lift = $lift + 2.2
  }

  if ($script:PetWalkActive) {
    $bob = [math]::Abs([math]::Sin($script:PetWalkPhase))
    $scaleY = $scaleY * (1.0 + (0.024 * $bob))
    $scaleX = $scaleX * (1.0 - (0.010 * $bob))
    $angle = $angle + ($script:PetWalkDir * 1.8 * [math]::Sin($script:PetWalkPhase))
    $lift = $lift - (1.5 * $bob)
  }

  $patAge = $t - $script:PetPatAt
  if ($patAge -ge 0 -and $patAge -lt 0.36) {
    $patP = $patAge / 0.36
    $patS = [math]::Sin($patP * [math]::PI)
    $scaleY = $scaleY * (1.0 - (0.065 * $patS))
    $scaleX = $scaleX * (1.0 + (0.020 * $patS))
    $lift = $lift + (1.8 * $patS)
  }

  $landAge = $t - $script:PetLandAt
  if ($landAge -ge 0 -and $landAge -lt 0.42) {
    $landP = $landAge / 0.42
    $landS = [math]::Sin($landP * [math]::PI)
    $scaleY = $scaleY * (1.0 - (0.065 * $landS))
    $scaleX = $scaleX * (1.0 + (0.045 * $landS))
    $lift = $lift + (2.0 * $landS)
  }

  if ($t -lt $script:PetDizzyUntil) {
    $dizzyAmp = [math]::Min(1.0, ($script:PetDizzyUntil - $t) / 0.45)
    $angle = $angle + (8.0 * $dizzyAmp * [math]::Sin($t * 24.0))
    $lift = $lift - (0.6 * $dizzyAmp * [math]::Abs([math]::Sin($t * 12.0)))
  }

  if ($t -lt $script:PetCelebrateUntil) {
    $lift = $lift - (2.6 * [math]::Abs([math]::Sin(($t - $script:PetCelebrateUntil) * 2.0 * [math]::PI * 1.6)))
  }

  $clickAge = $t - $script:PetClickAt
  if ($clickAge -ge 0 -and $clickAge -lt 0.55) {
    $p = $clickAge / 0.55
    $bounce = [math]::Sin($p * 2.0 * [math]::PI) * [math]::Exp(-3.0 * $p)
    $scaleX = $scaleX * (1.0 + (0.08 * $bounce))
    $scaleY = $scaleY * (1.0 + (0.10 * $bounce))
    $lift = $lift - (5.0 * [math]::Sin($p * [math]::PI))
  }

  $script:PetScaleTransform.ScaleX = $scaleX
  $script:PetScaleTransform.ScaleY = $scaleY
  $script:PetRotateTransform.Angle = $angle
  $script:PetTranslateTransform.Y = $lift

  if ($script:PetBubbleWindow.IsVisible -and $t -gt $script:PetBubbleUntil) {
    $wasSource = $script:PetBubbleSource
    Hide-PetSpeech
    if ($wasSource -eq 'pet') {
      try { Update-PetDshAfterLocalBubble } catch { }
    }
  }

  if ($script:PetChatterEnabled -and -not $script:PetQuietNow -and -not $script:PetWalkActive -and -not $script:PetNapActive -and -not $script:PetPeekActive -and $t -gt $script:PetNextChatterAt -and $script:PetWindow.IsVisible -and -not $script:PetPressed -and $null -eq $script:PetMenuWindow -and $null -eq $script:PetSettingsWindow -and -not $script:PetBubbleWindow.IsVisible) {
    Show-PetSpeech -Category 'idleChatter'
    $script:PetNextChatterAt = $t + $script:PetIdleChatterAfter
  }
})

$window.Add_Loaded({
  try { Update-PetQuietState } catch { }
  $script:PetFrameTimer.Start()
  $script:PetStateSyncTimer.Start()
  $script:PetDshStatusTimer.Start()
  $script:PetFullscreenTimer.Start()
  $script:PetReminderTimer.Start()
  try { Initialize-PetTray } catch { }
  try { Update-PetTrayVisibility } catch { }
  Reset-PetChatterTimer
  $script:PetWindow.Topmost = $true
})

$script:PetDshStatusTimer = New-Object System.Windows.Threading.DispatcherTimer
$script:PetDshStatusTimer.Interval = [TimeSpan]::FromMilliseconds(280)
$script:PetDshStatusTimer.Add_Tick({ Sync-PetDshStatus })

$script:PetFullscreenTimer = New-Object System.Windows.Threading.DispatcherTimer
$script:PetFullscreenTimer.Interval = [TimeSpan]::FromMilliseconds(1200)
$script:PetFullscreenTimer.Add_Tick({ Sync-PetFullscreenState })

$script:PetReminderTimer = New-Object System.Windows.Threading.DispatcherTimer
$script:PetReminderTimer.Interval = [TimeSpan]::FromSeconds(1)
$script:PetReminderTimer.Add_Tick({ Update-PetLocalTimers })

$parentTimer = New-Object System.Windows.Threading.DispatcherTimer
$parentTimer.Interval = [TimeSpan]::FromSeconds(2)
$script:PetParentTimer = $parentTimer
$parentTimer.Add_Tick({
  $alive = $false
  try {
    $null = [System.Diagnostics.Process]::GetProcessById($script:PetParentPid)
    $alive = $true
  } catch { }
  if (-not $alive) {
    try { $script:PetWindow.Close() } catch { }
  }
})
$parentTimer.Start()

$app = New-Object System.Windows.Application
$app.ShutdownMode = [System.Windows.ShutdownMode]::OnMainWindowClose
$app.Run($window) | Out-Null
