param(
  [Parameter(Mandatory = $true)][string]$ImagePath,
  [Parameter(Mandatory = $true)][int]$ParentPid,
  [Parameter(Mandatory = $false)][string]$StatePath = ''
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework
Add-Type -AssemblyName PresentationCore
Add-Type -AssemblyName WindowsBase

Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class WhalePetNative {
  [DllImport("user32.dll", EntryPoint = "GetWindowLongPtrW")]
  public static extern IntPtr GetWindowLongPtr(IntPtr hWnd, int nIndex);
  [DllImport("user32.dll", EntryPoint = "SetWindowLongPtrW")]
  public static extern IntPtr SetWindowLongPtr(IntPtr hWnd, int nIndex, IntPtr dwNewLong);
  public static void MakeClickThrough(IntPtr hwnd) {
    long ex = GetWindowLongPtr(hwnd, -20).ToInt64();
    ex |= 0x20 | 0x80 | 0x08000000; // WS_EX_TRANSPARENT | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE
    SetWindowLongPtr(hwnd, -20, new IntPtr(ex));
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

. (Join-Path $PSScriptRoot 'whale-pet-settings.ps1')

$bitmap = New-Object System.Windows.Media.Imaging.BitmapImage
$bitmap.BeginInit()
$bitmap.CacheOption = [System.Windows.Media.Imaging.BitmapCacheOption]::OnLoad
$bitmap.UriSource = [Uri]::new(([System.IO.Path]::GetFullPath($ImagePath)))
$bitmap.EndInit()
$bitmap.Freeze()

# Visible illustration size: half the previous 204 x 272 preview.
$petImageWidth = 102.0
$petImageHeight = 136.0
# Transparent padding gives the subtle idle/reaction transforms room, so the
# illustration never clips at the window edge while sitting still or moving.
$petWindowPad = 6.0
$petWindowWidth = $petImageWidth + ($petWindowPad * 2)
$petWindowHeight = $petImageHeight + ($petWindowPad * 2)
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

$scaleTransform = New-Object System.Windows.Media.ScaleTransform
$rotateTransform = New-Object System.Windows.Media.RotateTransform
$translateTransform = New-Object System.Windows.Media.TranslateTransform
$transformGroup = New-Object System.Windows.Media.TransformGroup
$transformGroup.Children.Add($scaleTransform) | Out-Null
$transformGroup.Children.Add($rotateTransform) | Out-Null
$transformGroup.Children.Add($translateTransform) | Out-Null
$image.RenderTransform = $transformGroup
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

# Bounds are kept in WPF device-independent pixels, the same unit as Window.Left/Top.
# Single monitor: stay inside the working area so the taskbar cannot cover any part.
# Multiple monitors: the whole virtual desktop is the boundary.
$workArea = [System.Windows.SystemParameters]::WorkArea
$virtualLeft = [System.Windows.SystemParameters]::VirtualScreenLeft
$virtualTop = [System.Windows.SystemParameters]::VirtualScreenTop
$virtualWidth = [System.Windows.SystemParameters]::VirtualScreenWidth
$virtualHeight = [System.Windows.SystemParameters]::VirtualScreenHeight
$primaryWidth = [System.Windows.SystemParameters]::PrimaryScreenWidth
$primaryHeight = [System.Windows.SystemParameters]::PrimaryScreenHeight

$script:PetBoundLeft = [double]$workArea.Left
$script:PetBoundTop = [double]$workArea.Top
$script:PetBoundRight = [double]$workArea.Right
$script:PetBoundBottom = [double]$workArea.Bottom
if ($virtualWidth -ne $primaryWidth -or $virtualHeight -ne $primaryHeight) {
  $script:PetBoundLeft = [double]$virtualLeft
  $script:PetBoundTop = [double]$virtualTop
  $script:PetBoundRight = [double]($virtualLeft + $virtualWidth)
  $script:PetBoundBottom = [double]($virtualTop + $virtualHeight)
}

function Set-PetWindowPosition {
  param([double]$Left, [double]$Top)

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
  $defaultLeft = [double]$workArea.Right - $petImageWidth - 24 - $petWindowPad
  $defaultTop = [double]$workArea.Bottom - $petImageHeight - 96 - $petWindowPad
  Set-PetWindowPosition -Left $defaultLeft -Top $defaultTop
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
  try {
    $dir = Split-Path -Parent $script:PetStatePath
    if (-not [string]::IsNullOrEmpty($dir) -and -not (Test-Path -LiteralPath $dir)) {
      New-Item -ItemType Directory -Path $dir -Force | Out-Null
    }
    $payload = [ordered]@{
      version = 2
      left = [math]::Round($script:PetWindow.Left, 2)
      top = [math]::Round($script:PetWindow.Top, 2)
      locked = [bool]$script:PetLocked
      idleEnabled = [bool]$script:PetIdleEnabled
    }
    $json = $payload | ConvertTo-Json -Compress
    $tmp = "$($script:PetStatePath).tmp"
    [System.IO.File]::WriteAllText($tmp, $json, (New-Object System.Text.UTF8Encoding($false)))
    Move-Item -LiteralPath $tmp -Destination $script:PetStatePath -Force
    $script:PetLastStateText = $json
  } catch { }
}

Load-PetState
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
    [WhalePetNative]::MakeClickThrough($helper.Handle)
  } catch { }
})

function Hide-PetSpeech {
  try {
    if ($script:PetBubbleWindow.IsVisible) { $script:PetBubbleWindow.Hide() }
  } catch { }
}

function Position-PetSpeech {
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
  param([string]$Text = '')
  if ([string]::IsNullOrEmpty($Text)) {
    $phrase = $script:PetSpeechPhrases[(Get-Random -Minimum 0 -Maximum $script:PetSpeechPhrases.Count)]
    if ($phrase -eq $script:PetLastPhrase -and $script:PetSpeechPhrases.Count -gt 1) {
      $phrase = $script:PetSpeechPhrases[(Get-Random -Minimum 0 -Maximum $script:PetSpeechPhrases.Count)]
    }
    $script:PetLastPhrase = $phrase
    $Text = $phrase
  }
  $script:PetBubbleText.Text = $Text
  $script:PetBubbleUntil = $script:PetClock.Elapsed.TotalSeconds + 2.4
  if (-not $script:PetBubbleWindow.IsVisible) { $script:PetBubbleWindow.Show() }
  Position-PetSpeech
}

# ---------- Right-click menu styled after the DSH context menu ----------

function Invoke-PetClick {
  $script:PetClickAt = $script:PetClock.Elapsed.TotalSeconds
  Show-PetSpeech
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
      Show-PetSettingsWindow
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
  Add-PetMenuItem -Stack $stack -Label '退出桌宠' -Command 'exit' -IconData 'M 4,4 L 12,12 M 12,4 L 4,12'
  return $menuWindow
}

function Show-PetMenu {
  param([double]$CursorX, [double]$CursorY)
  Close-PetMenu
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

  $menuWindow.Add_Deactivated({ Close-PetMenu })
  $menuWindow.Add_PreviewKeyDown({
    param($sender, $eventArgs)
    if ($eventArgs.Key -eq [System.Windows.Input.Key]::Escape) {
      Close-PetMenu
      $eventArgs.Handled = $true
    }
  })
  $null = $menuWindow.Activate()
  $null = $menuWindow.Focus()
}

$window.Add_MouseRightButtonUp({
  $point = $_.GetPosition($script:PetWindow)
  $cursorLeft = $script:PetWindow.Left + $point.X
  $cursorTop = $script:PetWindow.Top + $point.Y
  Show-PetMenu -CursorX $cursorLeft -CursorY $cursorTop
  $_.Handled = $true
})

# ---------- Pointer handling: click vs drag, clamping, state persistence ----------

$image.Add_MouseLeftButtonDown({
  if ($_.ChangedButton -ne [System.Windows.Input.MouseButton]::Left) { return }
  $point = $_.GetPosition($script:PetWindow)
  $script:PetDragOffsetX = $point.X
  $script:PetDragOffsetY = $point.Y
  $script:PetPressed = $true
  $script:PetDragMoved = $false
  $script:PetDragging = (-not $script:PetLocked)
  Hide-PetSpeech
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
    Set-PetWindowPosition -Left ($script:PetWindow.Left + $dx) -Top ($script:PetWindow.Top + $dy)
  }
})

$window.Add_MouseLeftButtonUp({
  if (-not $script:PetPressed) { return }
  $wasDrag = $script:PetDragMoved
  $script:PetPressed = $false
  $script:PetDragging = $false
  $script:PetDragMoved = $false
  $null = $script:PetWindow.ReleaseMouseCapture()
  $_.Handled = $true
  if ($wasDrag) {
    Save-PetState
  } else {
    Invoke-PetClick
  }
})

$window.Add_LostMouseCapture({
  if ($script:PetPressed) {
    $wasDrag = $script:PetDragMoved
    $script:PetPressed = $false
    $script:PetDragging = $false
    $script:PetDragMoved = $false
    if ($wasDrag) { Save-PetState }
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
  try { $script:PetFrameTimer.Stop() } catch { }
  try { $script:PetStateSyncTimer.Stop() } catch { }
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
    Hide-PetSpeech
  }
})

$window.Add_Loaded({
  $script:PetFrameTimer.Start()
  $script:PetStateSyncTimer.Start()
  $script:PetWindow.Topmost = $true
})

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
