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
$script:PetStatusPath = $StatusPath
$script:PetDshStatusEnabled = $true
$script:PetDshNotifyEnabled = $true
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

function New-PetBrush {
  param([byte]$A, [byte]$R, [byte]$G, [byte]$B)
  return [System.Windows.Media.SolidColorBrush]::new([System.Windows.Media.Color]::FromArgb($A, $R, $G, $B))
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
    if ($names -contains 'autoHideFullscreen') { $script:PetAutoHideFullscreen = [bool]$state.autoHideFullscreen }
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
      version = 4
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
      autoHideFullscreen = [bool]$script:PetAutoHideFullscreen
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
    $script:PetBubbleUntil = $script:PetClock.Elapsed.TotalSeconds + 3600.0
  } else {
    $script:PetBubbleUntil = $script:PetClock.Elapsed.TotalSeconds + $TtlSeconds
  }
  Set-PetBubbleTone -Tone $Tone
  if (-not $script:PetBubbleWindow.IsVisible) { $script:PetBubbleWindow.Show() }
  Update-PetBubbleInteractivity
  Position-PetSpeech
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
    if ($script:PetDshNotifyEnabled -and $null -ne $snapshot.alert) {
      $item = $snapshot.alert
    } elseif ($script:PetDshStatusEnabled -and $null -ne $snapshot.stateBubble) {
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
    if (-not $script:PetPressed) {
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

function Reset-PetChatterTimer {
  $script:PetNextChatterAt = $script:PetClock.Elapsed.TotalSeconds + $script:PetIdleChatterAfter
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
      Show-PetSpeech -Category 'reset'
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
  $point = $_.GetPosition($script:PetWindow)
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
      Show-PetSpeech -Category 'dragEnd'
    }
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
})

# ---------- Per-frame transforms: idle breathing/sway + click bounce ----------

$script:PetFrameTimer = New-Object System.Windows.Threading.DispatcherTimer
$script:PetFrameTimer.Interval = [TimeSpan]::FromMilliseconds(33)
$script:PetFrameTimer.Add_Tick({
  $t = $script:PetClock.Elapsed.TotalSeconds
  $scaleX = 1.0
  $scaleY = 1.0
  $angle = 0.0
  $lift = 0.0

  if ($script:PetIdleEnabled -and -not $script:PetPressed) {
    $breathe = [math]::Sin($t * 2.0 * [math]::PI / 3.6)
    $scaleX = 1.0 - (0.006 * $breathe)
    $scaleY = 1.0 + (0.014 * $breathe)
    $angle = 0.8 * [math]::Sin($t * 2.0 * [math]::PI / 5.8)
    $lift = -0.7 * (0.5 + 0.5 * $breathe)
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

  if ($script:PetChatterEnabled -and $t -gt $script:PetNextChatterAt -and $script:PetWindow.IsVisible -and -not $script:PetPressed -and $null -eq $script:PetMenuWindow -and $null -eq $script:PetSettingsWindow -and -not $script:PetBubbleWindow.IsVisible) {
    Show-PetSpeech -Category 'idleChatter'
    $script:PetNextChatterAt = $t + $script:PetIdleChatterAfter
  }
})

$window.Add_Loaded({
  $script:PetFrameTimer.Start()
  $script:PetStateSyncTimer.Start()
  $script:PetDshStatusTimer.Start()
  $script:PetFullscreenTimer.Start()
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
