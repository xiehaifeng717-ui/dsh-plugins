# Settings window for whale-pet. Dot-sourced by whale-pet-window.ps1 so the
# helpers share its script scope, WPF types, brushes, and window geometry.

$script:PetSettingsWindow = $null
$script:PetSettingsNavItems = @()
$script:PetSettingsPages = @()
$script:PetSettingsCurrentPage = -1
$script:PetSettingsIdleTrack = $null
$script:PetSettingsIdleKnob = $null
$script:PetSettingsLockTrack = $null
$script:PetSettingsLockKnob = $null
$script:PetSettingsTurnTrack = $null
$script:PetSettingsTurnKnob = $null
$script:PetSettingsChatterTrack = $null
$script:PetSettingsChatterKnob = $null
$script:PetSettingsTrayTrack = $null
$script:PetSettingsTrayKnob = $null
$script:PetSettingsDshStatusTrack = $null
$script:PetSettingsDshStatusKnob = $null
$script:PetSettingsDshNotifyTrack = $null
$script:PetSettingsDshNotifyKnob = $null
$script:PetSettingsDshSoundTrack = $null
$script:PetSettingsDshSoundKnob = $null
$script:PetSettingsFullscreenTrack = $null
$script:PetSettingsFullscreenKnob = $null
$script:PetSettingsWalkTrack = $null
$script:PetSettingsWalkKnob = $null
$script:PetSettingsQuietTrack = $null
$script:PetSettingsQuietKnob = $null
$script:PetSettingsPomodoroTrack = $null
$script:PetSettingsPomodoroKnob = $null
$script:PetSettingsWaterTrack = $null
$script:PetSettingsWaterKnob = $null
$script:PetSettingsHourlyTrack = $null
$script:PetSettingsHourlyKnob = $null
$script:PetSettingsScaleButtons = @()
$script:PetSettingsTextInputs = @{}

$script:PetSettingsPanelBrush = New-PetBrush 250 25 31 47
$script:PetSettingsCardBrush = New-PetBrush 168 16 22 36
$script:PetSettingsCardBorderBrush = New-PetBrush 26 255 255 255
$script:PetSettingsTextSecondaryBrush = New-PetBrush 255 176 182 202
$script:PetSettingsMutedBrush = New-PetBrush 255 132 141 162
$script:PetSettingsNavHoverBrush = New-PetBrush 22 255 255 255
$script:PetSettingsNavSelectedBrush = New-PetBrush 255 61 112 134
$script:PetSettingsAccentBrush = New-PetBrush 255 79 146 168
$script:PetSettingsToggleOffBrush = New-PetBrush 255 73 81 101
$script:PetSettingsButtonBrush = New-PetBrush 255 45 53 73
$script:PetSettingsButtonHoverBrush = New-PetBrush 255 59 69 94
$script:PetSettingsButtonBorderBrush = New-PetBrush 46 255 255 255
$script:PetSettingsBadgeBrush = New-PetBrush 255 53 62 84
$script:PetSettingsBadgeTextBrush = New-PetBrush 255 189 196 214
$script:PetSettingsOverlayBrush = New-PetBrush 112 7 11 21
$script:PetSettingsInputBrush = New-PetBrush 255 58 68 91

function Set-PetToggleVisual {
  param($Track, $Knob, [bool]$On)
  if ($null -eq $Track -or $null -eq $Knob) { return }
  if ($On) {
    $Track.Background = $script:PetSettingsAccentBrush
    $Knob.HorizontalAlignment = [System.Windows.HorizontalAlignment]::Right
    $Knob.Margin = [System.Windows.Thickness]::new(0, 0, 3, 0)
  } else {
    $Track.Background = $script:PetSettingsToggleOffBrush
    $Knob.HorizontalAlignment = [System.Windows.HorizontalAlignment]::Left
    $Knob.Margin = [System.Windows.Thickness]::new(3, 0, 0, 0)
  }
}

function Update-PetSettingsControls {
  Set-PetToggleVisual -Track $script:PetSettingsIdleTrack -Knob $script:PetSettingsIdleKnob -On ([bool]$script:PetIdleEnabled)
  Set-PetToggleVisual -Track $script:PetSettingsLockTrack -Knob $script:PetSettingsLockKnob -On ([bool]$script:PetLocked)
  Set-PetToggleVisual -Track $script:PetSettingsTurnTrack -Knob $script:PetSettingsTurnKnob -On ([bool]$script:PetTurnOnDrag)
  Set-PetToggleVisual -Track $script:PetSettingsChatterTrack -Knob $script:PetSettingsChatterKnob -On ([bool]$script:PetChatterEnabled)
  Set-PetToggleVisual -Track $script:PetSettingsTrayTrack -Knob $script:PetSettingsTrayKnob -On ([bool]$script:PetTrayEnabled)
  Set-PetToggleVisual -Track $script:PetSettingsDshStatusTrack -Knob $script:PetSettingsDshStatusKnob -On ([bool]$script:PetDshStatusEnabled)
  Set-PetToggleVisual -Track $script:PetSettingsDshNotifyTrack -Knob $script:PetSettingsDshNotifyKnob -On ([bool]$script:PetDshNotifyEnabled)
  Set-PetToggleVisual -Track $script:PetSettingsDshSoundTrack -Knob $script:PetSettingsDshSoundKnob -On ([bool]$script:PetDshSoundEnabled)
  Set-PetToggleVisual -Track $script:PetSettingsFullscreenTrack -Knob $script:PetSettingsFullscreenKnob -On ([bool]$script:PetAutoHideFullscreen)
  Set-PetToggleVisual -Track $script:PetSettingsWalkTrack -Knob $script:PetSettingsWalkKnob -On ([bool]$script:PetWalkEnabled)
  Set-PetToggleVisual -Track $script:PetSettingsQuietTrack -Knob $script:PetSettingsQuietKnob -On ([bool]$script:PetQuietHoursEnabled)
  Set-PetToggleVisual -Track $script:PetSettingsPomodoroTrack -Knob $script:PetSettingsPomodoroKnob -On ([bool]$script:PetPomodoroEnabled)
  Set-PetToggleVisual -Track $script:PetSettingsWaterTrack -Knob $script:PetSettingsWaterKnob -On ([bool]$script:PetWaterEnabled)
  Set-PetToggleVisual -Track $script:PetSettingsHourlyTrack -Knob $script:PetSettingsHourlyKnob -On ([bool]$script:PetHourlyEnabled)
  foreach ($entry in $script:PetSettingsScaleButtons) {
    if ($null -eq $entry) { continue }
    if ([math]::Abs([double]$entry.Scale - [double]$script:PetScaleFactor) -lt 0.0001) {
      $entry.Border.Background = $script:PetSettingsAccentBrush
      $entry.Border.BorderBrush = $script:PetSettingsAccentBrush
      $entry.Label.Foreground = [System.Windows.Media.Brushes]::White
    } else {
      $entry.Border.Background = $script:PetSettingsButtonBrush
      $entry.Border.BorderBrush = $script:PetSettingsButtonBorderBrush
      $entry.Label.Foreground = $script:PetPrimaryBrush
    }
  }
  foreach ($kind in @($script:PetSettingsTextInputs.Keys)) {
    $box = $script:PetSettingsTextInputs[$kind]
    if ($null -eq $box -or $box.IsKeyboardFocusWithin) { continue }
    $value = switch ($kind) {
      'quietStart' { $script:PetQuietStart }
      'quietEnd' { $script:PetQuietEnd }
      'birthday' { $script:PetBirthday }
      'pomodoroFocusMinutes' { [string]$script:PetPomodoroFocusMinutes }
      'pomodoroBreakMinutes' { [string]$script:PetPomodoroBreakMinutes }
      'waterIntervalMinutes' { [string]$script:PetWaterIntervalMinutes }
      default { $null }
    }
    if ($null -ne $value) { $box.Text = [string]$value }
  }
  try { Update-PetTrayVisibility } catch { }
  try { Update-PetQuietState } catch { }
  try { Update-PetDshPresentation } catch { }
  try { Sync-PetFullscreenState } catch { }
}

function New-PetLinkButton {
  param([string]$Text, [string]$Url)
  $button = New-PetPillButton -Text $Text
  $button.Tag = $Url
  $button.Padding = [System.Windows.Thickness]::new(8, 4, 8, 4)
  $button.Margin = [System.Windows.Thickness]::new(8, 0, 0, 0)
  $button.Add_MouseLeftButtonUp({
    param($sender, $eventArgs)
    if ($null -ne $sender -and -not [string]::IsNullOrEmpty([string]$sender.Tag)) {
      try { Start-Process -FilePath ([string]$sender.Tag) | Out-Null } catch { }
    }
    if ($null -ne $eventArgs) { $eventArgs.Handled = $true }
  })
  return $button
}

function New-PetScaleSelector {
  $wrap = New-Object System.Windows.Controls.StackPanel
  $wrap.Orientation = [System.Windows.Controls.Orientation]::Horizontal
  $wrap.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
  $options = @(
    @{ Scale = 0.75; Label = '小' },
    @{ Scale = 1.0; Label = '中' },
    @{ Scale = 1.4; Label = '大' }
  )
  foreach ($option in $options) {
    $border = New-Object System.Windows.Controls.Border
    $border.CornerRadius = [System.Windows.CornerRadius]::new(8)
    $border.Background = $script:PetSettingsButtonBrush
    $border.BorderBrush = $script:PetSettingsButtonBorderBrush
    $border.BorderThickness = [System.Windows.Thickness]::new(1)
    $border.Padding = [System.Windows.Thickness]::new(11, 4, 11, 4)
    $border.Margin = [System.Windows.Thickness]::new(4, 0, 0, 0)
    $border.Cursor = [System.Windows.Input.Cursors]::Hand
    $border.Tag = [double]$option.Scale
    $label = New-Object System.Windows.Controls.TextBlock
    $label.Text = $option.Label
    $label.FontFamily = $script:PetFontFamily
    $label.FontSize = 12.5
    $label.Foreground = $script:PetPrimaryBrush
    $label.IsHitTestVisible = $false
    $border.Child = $label
    $border.Add_MouseLeftButtonUp({
      param($sender, $eventArgs)
      if ($null -ne $sender) {
        Set-PetScale -Factor ([double]$sender.Tag)
        Update-PetSettingsControls
      }
      if ($null -ne $eventArgs) { $eventArgs.Handled = $true }
    })
    $wrap.Children.Add($border) | Out-Null
    $script:PetSettingsScaleButtons += [pscustomobject]@{ Scale = [double]$option.Scale; Border = $border; Label = $label }
  }
  return $wrap
}

function New-PetLinkValue {
  param([string]$Value, [string]$LinkText, [string]$Url)
  $stack = New-Object System.Windows.Controls.StackPanel
  $stack.Orientation = [System.Windows.Controls.Orientation]::Horizontal
  $stack.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
  $stack.Children.Add((New-PetValueText $Value)) | Out-Null
  $stack.Children.Add((New-PetLinkButton -Text $LinkText -Url $Url)) | Out-Null
  return $stack
}

function New-PetToggleControl {
  $track = New-Object System.Windows.Controls.Border
  $track.Width = 38
  $track.Height = 22
  $track.CornerRadius = [System.Windows.CornerRadius]::new(11)
  $track.Background = $script:PetSettingsToggleOffBrush
  $track.Cursor = [System.Windows.Input.Cursors]::Hand
  $track.Focusable = $false
  $knob = New-Object System.Windows.Shapes.Ellipse
  $knob.Width = 16
  $knob.Height = 16
  $knob.Fill = [System.Windows.Media.Brushes]::White
  $knob.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
  $knob.HorizontalAlignment = [System.Windows.HorizontalAlignment]::Left
  $knob.Margin = [System.Windows.Thickness]::new(3, 0, 0, 0)
  $knob.IsHitTestVisible = $false
  $track.Child = $knob
  return [pscustomobject]@{ Track = $track; Knob = $knob }
}

function New-PetPillButton {
  param([string]$Text)
  $button = New-Object System.Windows.Controls.Border
  $button.CornerRadius = [System.Windows.CornerRadius]::new(8)
  $button.Background = $script:PetSettingsButtonBrush
  $button.BorderBrush = $script:PetSettingsButtonBorderBrush
  $button.BorderThickness = [System.Windows.Thickness]::new(1)
  $button.Padding = [System.Windows.Thickness]::new(12, 5, 12, 5)
  $button.Cursor = [System.Windows.Input.Cursors]::Hand
  $button.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
  $label = New-Object System.Windows.Controls.TextBlock
  $label.Text = $Text
  $label.FontFamily = $script:PetFontFamily
  $label.FontSize = 12.5
  $label.Foreground = $script:PetPrimaryBrush
  $label.IsHitTestVisible = $false
  $button.Child = $label
  # Resolve brushes from script scope at event time. The old local-variable
  # handlers lost $normal/$hover after this function returned, so leaving a
  # hovered button could never restore its original background.
  $button.Add_MouseEnter({ param($s, $e) if ($null -ne $s) { $s.Background = $script:PetSettingsButtonHoverBrush } })
  $button.Add_MouseLeave({ param($s, $e) if ($null -ne $s) { $s.Background = $script:PetSettingsButtonBrush } })
  return $button
}

function New-PetBadge {
  param([string]$Text = '即将推出')
  $badge = New-Object System.Windows.Controls.Border
  $badge.CornerRadius = [System.Windows.CornerRadius]::new(6)
  $badge.Background = $script:PetSettingsBadgeBrush
  $badge.Padding = [System.Windows.Thickness]::new(8, 3, 8, 3)
  $badge.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
  $label = New-Object System.Windows.Controls.TextBlock
  $label.Text = $Text
  $label.FontFamily = $script:PetFontFamily
  $label.FontSize = 11.5
  $label.Foreground = $script:PetSettingsBadgeTextBrush
  $badge.Child = $label
  return $badge
}

function New-PetValueText {
  param([string]$Text)
  $label = New-Object System.Windows.Controls.TextBlock
  $label.Text = $Text
  $label.FontFamily = $script:PetFontFamily
  $label.FontSize = 12.5
  $label.Foreground = $script:PetPrimaryBrush
  $label.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
  $label.HorizontalAlignment = [System.Windows.HorizontalAlignment]::Right
  $label.TextAlignment = [System.Windows.TextAlignment]::Right
  return $label
}

function Apply-PetSettingsTextInput {
  param($Box)
  if ($null -eq $Box) { return }
  $kind = [string]$Box.Tag
  $text = ([string]$Box.Text).Trim()
  $changed = $false
  switch ($kind) {
    'quietStart' {
      if ((Test-PetClockText -Text $text) -and $text -ne $script:PetQuietStart) { $script:PetQuietStart = $text; $changed = $true }
      $Box.Text = $script:PetQuietStart
    }
    'quietEnd' {
      if ((Test-PetClockText -Text $text) -and $text -ne $script:PetQuietEnd) { $script:PetQuietEnd = $text; $changed = $true }
      $Box.Text = $script:PetQuietEnd
    }
    'birthday' {
      if ((Test-PetBirthdayText -Text $text) -and $text -ne $script:PetBirthday) { $script:PetBirthday = $text; $changed = $true }
      $Box.Text = $script:PetBirthday
    }
    'pomodoroFocusMinutes' {
      $value = 0
      if ([int]::TryParse($text, [ref]$value) -and $value -ge 1 -and $value -le 180 -and $value -ne $script:PetPomodoroFocusMinutes) {
        $script:PetPomodoroFocusMinutes = $value
        $changed = $true
      }
      $Box.Text = [string]$script:PetPomodoroFocusMinutes
    }
    'pomodoroBreakMinutes' {
      $value = 0
      if ([int]::TryParse($text, [ref]$value) -and $value -ge 1 -and $value -le 60 -and $value -ne $script:PetPomodoroBreakMinutes) {
        $script:PetPomodoroBreakMinutes = $value
        $changed = $true
      }
      $Box.Text = [string]$script:PetPomodoroBreakMinutes
    }
    'waterIntervalMinutes' {
      $value = 0
      if ([int]::TryParse($text, [ref]$value) -and $value -ge 5 -and $value -le 240 -and $value -ne $script:PetWaterIntervalMinutes) {
        $script:PetWaterIntervalMinutes = $value
        $changed = $true
      }
      $Box.Text = [string]$script:PetWaterIntervalMinutes
    }
  }
  if ($changed) {
    Save-PetState
    Update-PetSettingsControls
  }
}

function New-PetTextInput {
  param([string]$Value, [string]$Kind, [double]$Width = 64.0)
  $box = New-Object System.Windows.Controls.TextBox
  $box.Text = $Value
  $box.Tag = $Kind
  $box.Width = $Width
  $box.Height = 27
  $box.FontFamily = $script:PetFontFamily
  $box.FontSize = 12.5
  $box.Foreground = $script:PetPrimaryBrush
  $box.Background = $script:PetSettingsInputBrush
  $box.BorderBrush = $script:PetSettingsButtonBorderBrush
  $box.BorderThickness = [System.Windows.Thickness]::new(1)
  $box.Padding = [System.Windows.Thickness]::new(5, 2, 5, 2)
  $box.HorizontalContentAlignment = [System.Windows.HorizontalAlignment]::Center
  $box.VerticalContentAlignment = [System.Windows.VerticalAlignment]::Center
  $box.CaretBrush = $script:PetPrimaryBrush
  $box.SelectionBrush = $script:PetSettingsAccentBrush
  $box.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
  $box.Add_LostFocus({
    param($sender, $eventArgs)
    if ($null -ne $sender) { try { Apply-PetSettingsTextInput -Box $sender } catch { } }
  })
  $box.Add_KeyDown({
    param($sender, $eventArgs)
    if ($null -ne $eventArgs -and $eventArgs.Key -eq [System.Windows.Input.Key]::Enter) {
      try { Apply-PetSettingsTextInput -Box $sender } catch { }
      $eventArgs.Handled = $true
    }
  })
  $script:PetSettingsTextInputs[$Kind] = $box
  return $box
}

function New-PetTimeRangeInput {
  $stack = New-Object System.Windows.Controls.StackPanel
  $stack.Orientation = [System.Windows.Controls.Orientation]::Horizontal
  $stack.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
  $startLabel = New-Object System.Windows.Controls.TextBlock
  $startLabel.Text = '开始'
  $startLabel.FontFamily = $script:PetFontFamily
  $startLabel.FontSize = 12
  $startLabel.Foreground = $script:PetSettingsTextSecondaryBrush
  $startLabel.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
  $stack.Children.Add($startLabel) | Out-Null
  $startBox = New-PetTextInput -Value $script:PetQuietStart -Kind 'quietStart' -Width 58
  $startBox.Margin = [System.Windows.Thickness]::new(6, 0, 12, 0)
  $stack.Children.Add($startBox) | Out-Null
  $endLabel = New-Object System.Windows.Controls.TextBlock
  $endLabel.Text = '结束'
  $endLabel.FontFamily = $script:PetFontFamily
  $endLabel.FontSize = 12
  $endLabel.Foreground = $script:PetSettingsTextSecondaryBrush
  $endLabel.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
  $stack.Children.Add($endLabel) | Out-Null
  $endBox = New-PetTextInput -Value $script:PetQuietEnd -Kind 'quietEnd' -Width 58
  $endBox.Margin = [System.Windows.Thickness]::new(6, 0, 0, 0)
  $stack.Children.Add($endBox) | Out-Null
  return $stack
}

function New-PetSettingsRow {
  param(
    [string]$Title,
    [string]$Description,
    [System.Windows.FrameworkElement]$Control = $null,
    [bool]$Last = $false
  )
  $row = New-Object System.Windows.Controls.Border
  $row.Padding = [System.Windows.Thickness]::new(18, 12, 18, 12)
  if (-not $Last) {
    $row.BorderBrush = $script:PetSettingsCardBorderBrush
    $row.BorderThickness = [System.Windows.Thickness]::new(0, 0, 0, 1)
  }

  $grid = New-Object System.Windows.Controls.Grid
  $textColumn = New-Object System.Windows.Controls.ColumnDefinition
  $textColumn.Width = [System.Windows.GridLength]::new(1, [System.Windows.GridUnitType]::Star)
  $controlColumn = New-Object System.Windows.Controls.ColumnDefinition
  $controlColumn.Width = [System.Windows.GridLength]::Auto
  $grid.ColumnDefinitions.Add($textColumn)
  $grid.ColumnDefinitions.Add($controlColumn)

  $textStack = New-Object System.Windows.Controls.StackPanel
  $textStack.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
  $titleBlock = New-Object System.Windows.Controls.TextBlock
  $titleBlock.Text = $Title
  $titleBlock.FontFamily = $script:PetFontFamily
  $titleBlock.FontSize = 14
  $titleBlock.FontWeight = [System.Windows.FontWeights]::SemiBold
  $titleBlock.Foreground = $script:PetPrimaryBrush
  $textStack.Children.Add($titleBlock) | Out-Null

  if (-not [string]::IsNullOrEmpty($Description)) {
    $descBlock = New-Object System.Windows.Controls.TextBlock
    $descBlock.Text = $Description
    $descBlock.FontFamily = $script:PetFontFamily
    $descBlock.FontSize = 12
    $descBlock.Foreground = $script:PetSettingsTextSecondaryBrush
    $descBlock.TextWrapping = [System.Windows.TextWrapping]::Wrap
    $descBlock.LineHeight = 18
    $descBlock.Margin = [System.Windows.Thickness]::new(0, 3, 0, 0)
    $textStack.Children.Add($descBlock) | Out-Null
  }

  [System.Windows.Controls.Grid]::SetColumn($textStack, 0)
  $grid.Children.Add($textStack) | Out-Null

  if ($null -ne $Control) {
    $Control.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
    $Control.Margin = [System.Windows.Thickness]::new(18, 0, 0, 0)
    [System.Windows.Controls.Grid]::SetColumn($Control, 1)
    $grid.Children.Add($Control) | Out-Null
  }

  $row.Child = $grid
  return $row
}

function New-PetSettingsPage {
  param([string]$Title)
  $page = New-Object System.Windows.Controls.StackPanel
  $heading = New-Object System.Windows.Controls.TextBlock
  $heading.Text = $Title
  $heading.FontFamily = $script:PetFontFamily
  $heading.FontSize = 20
  $heading.FontWeight = [System.Windows.FontWeights]::SemiBold
  $heading.Foreground = $script:PetPrimaryBrush
  $heading.Margin = [System.Windows.Thickness]::new(0, 0, 0, 14)
  $page.Children.Add($heading) | Out-Null
  return $page
}

function Add-PetSettingsGroup {
  param([System.Windows.Controls.StackPanel]$Page, [string]$Label)
  $groupLabel = New-Object System.Windows.Controls.TextBlock
  $groupLabel.Text = $Label
  $groupLabel.FontFamily = $script:PetFontFamily
  $groupLabel.FontSize = 12.5
  $groupLabel.Foreground = $script:PetSettingsTextSecondaryBrush
  $groupLabel.Margin = [System.Windows.Thickness]::new(2, 9, 0, 8)
  $Page.Children.Add($groupLabel) | Out-Null

  $card = New-Object System.Windows.Controls.Border
  $card.CornerRadius = [System.Windows.CornerRadius]::new(14)
  $card.Background = $script:PetSettingsCardBrush
  $card.BorderBrush = $script:PetSettingsCardBorderBrush
  $card.BorderThickness = [System.Windows.Thickness]::new(1)
  $card.ClipToBounds = $true
  $rows = New-Object System.Windows.Controls.StackPanel
  $card.Child = $rows
  $Page.Children.Add($card) | Out-Null
  return $rows
}

function Add-PetSettingsNote {
  param([System.Windows.Controls.StackPanel]$Page, [string]$Text)
  $note = New-Object System.Windows.Controls.TextBlock
  $note.Text = $Text
  $note.FontFamily = $script:PetFontFamily
  $note.FontSize = 11.5
  $note.Foreground = $script:PetSettingsMutedBrush
  $note.TextWrapping = [System.Windows.TextWrapping]::Wrap
  $note.LineHeight = 17
  $note.Margin = [System.Windows.Thickness]::new(2, 12, 2, 0)
  $Page.Children.Add($note) | Out-Null
}

function New-PetSettingsNavItem {
  param([int]$Index, [string]$Label, [string]$IconData)
  $item = New-Object System.Windows.Controls.Border
  $item.Height = 38
  $item.CornerRadius = [System.Windows.CornerRadius]::new(8)
  $item.Padding = [System.Windows.Thickness]::new(10, 0, 10, 0)
  $item.Margin = [System.Windows.Thickness]::new(0, 2, 0, 2)
  $item.Background = [System.Windows.Media.Brushes]::Transparent
  $item.Cursor = [System.Windows.Input.Cursors]::Hand
  $item.Tag = $Index

  $grid = New-Object System.Windows.Controls.Grid
  $iconCol = New-Object System.Windows.Controls.ColumnDefinition
  $iconCol.Width = [System.Windows.GridLength]::new(24)
  $textCol = New-Object System.Windows.Controls.ColumnDefinition
  $textCol.Width = [System.Windows.GridLength]::new(1, [System.Windows.GridUnitType]::Star)
  $grid.ColumnDefinitions.Add($iconCol)
  $grid.ColumnDefinitions.Add($textCol)

  $icon = New-Object System.Windows.Shapes.Path
  $icon.Data = [System.Windows.Media.Geometry]::Parse($IconData)
  $icon.Stroke = $script:PetMenuIconBrush
  $icon.StrokeThickness = 1.4
  $icon.StrokeStartLineCap = [System.Windows.Media.PenLineCap]::Round
  $icon.StrokeEndLineCap = [System.Windows.Media.PenLineCap]::Round
  $icon.StrokeLineJoin = [System.Windows.Media.PenLineJoin]::Round
  $icon.Width = 16
  $icon.Height = 16
  $icon.HorizontalAlignment = [System.Windows.HorizontalAlignment]::Left
  $icon.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
  $icon.IsHitTestVisible = $false
  [System.Windows.Controls.Grid]::SetColumn($icon, 0)
  $grid.Children.Add($icon) | Out-Null

  $text = New-Object System.Windows.Controls.TextBlock
  $text.Text = $Label
  $text.FontFamily = $script:PetFontFamily
  $text.FontSize = 14
  $text.Foreground = $script:PetPrimaryBrush
  $text.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
  $text.IsHitTestVisible = $false
  [System.Windows.Controls.Grid]::SetColumn($text, 1)
  $grid.Children.Add($text) | Out-Null

  $item.Child = $grid
  $item.Add_MouseEnter({
    param($sender, $eventArgs)
    if ($null -ne $sender -and ([int]$sender.Tag -ne [int]$script:PetSettingsCurrentPage)) {
      $sender.Background = $script:PetSettingsNavHoverBrush
    }
  })
  $item.Add_MouseLeave({
    param($sender, $eventArgs)
    if ($null -ne $sender -and ([int]$sender.Tag -ne [int]$script:PetSettingsCurrentPage)) {
      $sender.Background = [System.Windows.Media.Brushes]::Transparent
    }
  })
  $item.Add_MouseLeftButtonUp({
    param($sender, $eventArgs)
    if ($null -ne $sender) { Show-PetSettingsPage -Index ([int]$sender.Tag) }
    $eventArgs.Handled = $true
  })
  return $item
}

function Show-PetSettingsPage {
  param([int]$Index)
  if ($Index -lt 0 -or $Index -ge $script:PetSettingsPages.Count) { return }
  $script:PetSettingsCurrentPage = $Index
  for ($i = 0; $i -lt $script:PetSettingsNavItems.Count; $i++) {
    $nav = $script:PetSettingsNavItems[$i]
    if ($i -eq $Index) {
      $nav.Background = $script:PetSettingsNavSelectedBrush
    } else {
      $nav.Background = [System.Windows.Media.Brushes]::Transparent
    }
  }
  for ($i = 0; $i -lt $script:PetSettingsPages.Count; $i++) {
    $page = $script:PetSettingsPages[$i]
    if ($i -eq $Index) {
      $page.Visibility = [System.Windows.Visibility]::Visible
    } else {
      $page.Visibility = [System.Windows.Visibility]::Collapsed
    }
  }
}

function Close-PetSettingsWindow {
  $settings = $script:PetSettingsWindow
  $script:PetSettingsWindow = $null
  if ($null -ne $settings) {
    try { $settings.Close() } catch { }
  }
}

function Show-PetSettingsWindow {
  param([int]$PageIndex = 0)
  Update-PetBounds
  if ($null -ne $script:PetSettingsWindow) {
    try {
      $script:PetSettingsWindow.Left = $script:PetWorkAreaLeft
      $script:PetSettingsWindow.Top = $script:PetWorkAreaTop
      $script:PetSettingsWindow.Width = $script:PetWorkAreaWidth
      $script:PetSettingsWindow.Height = $script:PetWorkAreaHeight
    } catch { }
    try { $script:PetSettingsWindow.Activate() } catch { }
    try { Show-PetSettingsPage -Index $PageIndex } catch { }
    return
  }

  $settingsWindow = New-Object System.Windows.Window
  $settingsWindow.Title = 'Whale Pet Settings'
  $settingsWindow.WindowStyle = [System.Windows.WindowStyle]::None
  $settingsWindow.AllowsTransparency = $true
  $settingsWindow.Background = $script:PetSettingsOverlayBrush
  $settingsWindow.Topmost = $true
  $settingsWindow.ShowInTaskbar = $false
  $settingsWindow.ResizeMode = [System.Windows.ResizeMode]::NoResize
  $settingsWindow.WindowStartupLocation = [System.Windows.WindowStartupLocation]::Manual
  $settingsWindow.Left = $script:PetWorkAreaLeft
  $settingsWindow.Top = $script:PetWorkAreaTop
  $settingsWindow.Width = $script:PetWorkAreaWidth
  $settingsWindow.Height = $script:PetWorkAreaHeight
  $settingsWindow.UseLayoutRounding = $true
  $script:PetSettingsWindow = $settingsWindow

  $panel = New-Object System.Windows.Controls.Border
  # Fit the modal into small/high-DPI work areas instead of letting fixed
  # 820x640 dimensions push the header and close button off-screen.
  $panel.Width = [math]::Min(820.0, [math]::Max(360.0, ($script:PetWorkAreaWidth - 24.0)))
  $panel.Height = [math]::Min(640.0, [math]::Max(240.0, ($script:PetWorkAreaHeight - 24.0)))
  $panel.CornerRadius = [System.Windows.CornerRadius]::new(24)
  $panel.Background = $script:PetSettingsPanelBrush
  $panel.BorderBrush = $script:PetSettingsCardBorderBrush
  $panel.BorderThickness = [System.Windows.Thickness]::new(1)
  $panel.HorizontalAlignment = [System.Windows.HorizontalAlignment]::Center
  $panel.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
  $panelShadow = New-Object System.Windows.Media.Effects.DropShadowEffect
  $panelShadow.BlurRadius = 36
  $panelShadow.ShadowDepth = 12
  $panelShadow.Direction = 270
  $panelShadow.Opacity = 0.55
  $panelShadow.Color = [System.Windows.Media.Color]::FromRgb(0, 0, 0)
  $panel.Effect = $panelShadow

  $panelGrid = New-Object System.Windows.Controls.Grid
  $headerRow = New-Object System.Windows.Controls.RowDefinition
  $headerRow.Height = [System.Windows.GridLength]::new(64)
  $bodyRow = New-Object System.Windows.Controls.RowDefinition
  $panelGrid.RowDefinitions.Add($headerRow)
  $panelGrid.RowDefinitions.Add($bodyRow)
  $panel.Child = $panelGrid

  $header = New-Object System.Windows.Controls.Grid
  $headerTitle = New-Object System.Windows.Controls.TextBlock
  $headerTitle.Text = '设置'
  $headerTitle.FontFamily = $script:PetFontFamily
  $headerTitle.FontSize = 18
  $headerTitle.FontWeight = [System.Windows.FontWeights]::SemiBold
  $headerTitle.Foreground = $script:PetPrimaryBrush
  $headerTitle.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
  $headerTitle.Margin = [System.Windows.Thickness]::new(28, 2, 0, 0)
  $header.Children.Add($headerTitle) | Out-Null

  $closeButton = New-Object System.Windows.Controls.Border
  $closeButton.Width = 32
  $closeButton.Height = 30
  $closeButton.CornerRadius = [System.Windows.CornerRadius]::new(8)
  $closeButton.Background = [System.Windows.Media.Brushes]::Transparent
  $closeButton.Cursor = [System.Windows.Input.Cursors]::Hand
  $closeButton.HorizontalAlignment = [System.Windows.HorizontalAlignment]::Right
  $closeButton.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
  $closeButton.Margin = [System.Windows.Thickness]::new(0, 0, 20, 0)
  $closeGlyph = New-Object System.Windows.Controls.TextBlock
  $closeGlyph.Text = '✕'
  $closeGlyph.FontFamily = $script:PetFontFamily
  $closeGlyph.FontSize = 13
  $closeGlyph.Foreground = $script:PetSettingsTextSecondaryBrush
  $closeGlyph.HorizontalAlignment = [System.Windows.HorizontalAlignment]::Center
  $closeGlyph.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
  $closeGlyph.IsHitTestVisible = $false
  $closeButton.Child = $closeGlyph
  $closeButton.Add_MouseEnter({ param($s, $e) if ($null -ne $s) { $s.Background = $script:PetSettingsNavHoverBrush } })
  $closeButton.Add_MouseLeave({ param($s, $e) if ($null -ne $s) { $s.Background = [System.Windows.Media.Brushes]::Transparent } })
  $closeButton.Add_MouseLeftButtonUp({ param($s, $e) Close-PetSettingsWindow; if ($null -ne $e) { $e.Handled = $true } })
  $header.Children.Add($closeButton) | Out-Null

  [System.Windows.Controls.Grid]::SetRow($header, 0)
  $panelGrid.Children.Add($header) | Out-Null

  $body = New-Object System.Windows.Controls.Grid
  $body.Margin = [System.Windows.Thickness]::new(24, 0, 28, 24)
  $navColumn = New-Object System.Windows.Controls.ColumnDefinition
  $navColumn.Width = [System.Windows.GridLength]::new(188)
  $contentColumn = New-Object System.Windows.Controls.ColumnDefinition
  $contentColumn.Width = [System.Windows.GridLength]::new(1, [System.Windows.GridUnitType]::Star)
  $body.ColumnDefinitions.Add($navColumn)
  $body.ColumnDefinitions.Add($contentColumn)

  $navStack = New-Object System.Windows.Controls.StackPanel
  $contentHost = New-Object System.Windows.Controls.StackPanel
  $contentScroll = New-Object System.Windows.Controls.ScrollViewer
  $contentScroll.VerticalScrollBarVisibility = [System.Windows.Controls.ScrollBarVisibility]::Auto
  $contentScroll.HorizontalScrollBarVisibility = [System.Windows.Controls.ScrollBarVisibility]::Disabled
  $contentScroll.Margin = [System.Windows.Thickness]::new(26, 0, 0, 0)
  $contentScroll.Content = $contentHost
  [System.Windows.Controls.Grid]::SetColumn($navStack, 0)
  [System.Windows.Controls.Grid]::SetColumn($contentScroll, 1)
  $body.Children.Add($navStack) | Out-Null
  $body.Children.Add($contentScroll) | Out-Null
  [System.Windows.Controls.Grid]::SetRow($body, 1)
  $panelGrid.Children.Add($body) | Out-Null

  $script:PetSettingsNavItems = @()
  $script:PetSettingsPages = @()
  $navDefinitions = @(
    @{ Label = '通用'; Icon = 'M 2,5 H 14 M 2,11 H 14 M 5.5,3 V 7 M 10.5,9 V 13' },
    @{ Label = '外观'; Icon = 'M 8,1.8 L 9.8,6.2 L 14.2,8 L 9.8,9.8 L 8,14.2 L 6.2,9.8 L 1.8,8 L 6.2,6.2 Z' },
    @{ Label = '互动'; Icon = 'M 3,4 L 13,4 L 13,11 L 7.5,11 L 4.5,13 L 4.5,11 L 3,11 Z' },
    @{ Label = 'DSH 联动'; Icon = 'M 9,1.5 L 3.5,9 H 8 L 7,14.5 L 12.5,7 H 8 Z' },
    @{ Label = '关于与署名'; Icon = 'M 8,2 A 6,6 0 1 0 8,14 A 6,6 0 1 0 8,2 M 8,7.2 L 8,11 M 8,4.6 L 8,4.9' }
  )
  for ($i = 0; $i -lt $navDefinitions.Count; $i++) {
    $def = $navDefinitions[$i]
    $navItem = New-PetSettingsNavItem -Index $i -Label $def.Label -IconData $def.Icon
    $navStack.Children.Add($navItem) | Out-Null
    $script:PetSettingsNavItems += $navItem
  }

  # ----- General -----
  $pageGeneral = New-PetSettingsPage -Title '通用'
  $rows = Add-PetSettingsGroup -Page $pageGeneral -Label '桌宠设置'

  $idleToggle = New-PetToggleControl
  $script:PetSettingsIdleTrack = $idleToggle.Track
  $script:PetSettingsIdleKnob = $idleToggle.Knob
  $idleToggle.Track.Add_MouseLeftButtonUp({
    param($sender, $eventArgs)
    $script:PetIdleEnabled = -not $script:PetIdleEnabled
    Save-PetState
    Update-PetSettingsControls
    if ($null -ne $eventArgs) { $eventArgs.Handled = $true }
  })
  $rows.Children.Add((New-PetSettingsRow -Title '待机微动效' -Description '呼吸起伏和轻微摇摆；关闭后桌宠保持静止，单击仍会回应。' -Control $idleToggle.Track -Last $false)) | Out-Null

  $lockToggle = New-PetToggleControl
  $script:PetSettingsLockTrack = $lockToggle.Track
  $script:PetSettingsLockKnob = $lockToggle.Knob
  $lockToggle.Track.Add_MouseLeftButtonUp({
    param($sender, $eventArgs)
    $script:PetLocked = -not $script:PetLocked
    Hide-PetSpeech
    Save-PetState
    Update-PetSettingsControls
    if ($null -ne $eventArgs) { $eventArgs.Handled = $true }
  })
  $rows.Children.Add((New-PetSettingsRow -Title '锁定位置' -Description '锁定后拖动不会移动桌宠，但仍可单击和打开右键菜单。' -Control $lockToggle.Track -Last $false)) | Out-Null

  $resetButton = New-PetPillButton -Text '回到右下角'
  $resetButton.Add_MouseLeftButtonUp({
    param($sender, $eventArgs)
    Hide-PetSpeech
    Reset-PetWindowPosition
    Save-PetState
    if ($null -ne $eventArgs) { $eventArgs.Handled = $true }
  })
  $trayToggle = New-PetToggleControl
  $script:PetSettingsTrayTrack = $trayToggle.Track
  $script:PetSettingsTrayKnob = $trayToggle.Knob
  $trayToggle.Track.Add_MouseLeftButtonUp({
    param($sender, $eventArgs)
    $script:PetTrayEnabled = -not $script:PetTrayEnabled
    Save-PetState
    Update-PetSettingsControls
    if ($null -ne $eventArgs) { $eventArgs.Handled = $true }
  })
  $rows.Children.Add((New-PetSettingsRow -Title '系统托盘图标' -Description '在任务栏通知区域显示大肥鱼图标；左键显示或隐藏，右键可打开设置或退出。' -Control $trayToggle.Track -Last $false)) | Out-Null
  $rows.Children.Add((New-PetSettingsRow -Title '回到右下角' -Description '把桌宠移回主显示器工作区的右下角。' -Control $resetButton -Last $true)) | Out-Null
  $contentHost.Children.Add($pageGeneral) | Out-Null
  $script:PetSettingsPages += $pageGeneral

  # ----- Appearance -----
  $pageAppearance = New-PetSettingsPage -Title '外观'
  $rows = Add-PetSettingsGroup -Page $pageAppearance -Label '外观设置'
  $rows.Children.Add((New-PetSettingsRow -Title '尺寸档位' -Description '小 / 中 / 大三档，也可按住 Ctrl 在桌宠上滚动滚轮切换。' -Control (New-PetScaleSelector) -Last $false)) | Out-Null
  $turnToggle = New-PetToggleControl
  $script:PetSettingsTurnTrack = $turnToggle.Track
  $script:PetSettingsTurnKnob = $turnToggle.Knob
  $turnToggle.Track.Add_MouseLeftButtonUp({
    param($sender, $eventArgs)
    $script:PetTurnOnDrag = -not $script:PetTurnOnDrag
    Save-PetState
    Update-PetSettingsControls
    if ($null -ne $eventArgs) { $eventArgs.Handled = $true }
  })
  $rows.Children.Add((New-PetSettingsRow -Title '拖动时转向' -Description '拖动时按左右方向显示侧面，松手恢复原来的朝向；关闭后拖动不换图。' -Control $turnToggle.Track -Last $false)) | Out-Null
  $walkToggle = New-PetToggleControl
  $script:PetSettingsWalkTrack = $walkToggle.Track
  $script:PetSettingsWalkKnob = $walkToggle.Knob
  $walkToggle.Track.Add_MouseLeftButtonUp({
    param($sender, $eventArgs)
    $script:PetWalkEnabled = -not $script:PetWalkEnabled
    Save-PetState
    Update-PetSettingsControls
    if ($null -ne $eventArgs) { $eventArgs.Handled = $true }
  })
  $rows.Children.Add((New-PetSettingsRow -Title '自动散步' -Description '空闲一段时间后，用侧面朝散步方向走几步、停一停；拖动、全屏、锁定或安静时段会暂停。' -Control $walkToggle.Track -Last $true)) | Out-Null
  $contentHost.Children.Add($pageAppearance) | Out-Null
  $script:PetSettingsPages += $pageAppearance

  # ----- Interaction -----
  $pageInteraction = New-PetSettingsPage -Title '互动'
  $rows = Add-PetSettingsGroup -Page $pageInteraction -Label '互动设置'
  $chatterToggle = New-PetToggleControl
  $script:PetSettingsChatterTrack = $chatterToggle.Track
  $script:PetSettingsChatterKnob = $chatterToggle.Knob
  $chatterToggle.Track.Add_MouseLeftButtonUp({
    param($sender, $eventArgs)
    $script:PetChatterEnabled = -not $script:PetChatterEnabled
    Save-PetState
    Update-PetSettingsControls
    if ($null -ne $eventArgs) { $eventArgs.Handled = $true }
  })
  $rows.Children.Add((New-PetSettingsRow -Title '主动碎碎念' -Description '长时间无操作时偶尔主动冒一句，带冷却时间；关闭后只在你点击、拖动时说话。' -Control $chatterToggle.Track -Last $false)) | Out-Null
  $birthdayBox = New-PetTextInput -Value $script:PetBirthday -Kind 'birthday' -Width 64
  $birthdayBox.ToolTip = 'MM-DD（留空则不设置）'
  $rows.Children.Add((New-PetSettingsRow -Title '生日' -Description '可选，填 MM-DD（如 08-16）；当天第一次显示桌宠时会有生日彩蛋。' -Control $birthdayBox -Last $true)) | Out-Null
  Add-PetSettingsNote -Page $pageInteraction -Text '本地台词已扩充：按时段问候、连点回应、拖动、复位都有不同台词；全部内容在本地，不联网、不调用模型。'

  $rows = Add-PetSettingsGroup -Page $pageInteraction -Label '勿扰 / 安静时段'
  $quietToggle = New-PetToggleControl
  $script:PetSettingsQuietTrack = $quietToggle.Track
  $script:PetSettingsQuietKnob = $quietToggle.Knob
  $quietToggle.Track.Add_MouseLeftButtonUp({
    param($sender, $eventArgs)
    $script:PetQuietHoursEnabled = -not $script:PetQuietHoursEnabled
    Save-PetState
    Update-PetSettingsControls
    if ($null -ne $eventArgs) { $eventArgs.Handled = $true }
  })
  $rows.Children.Add((New-PetSettingsRow -Title '安静时段' -Description '时段内不主动说话、不散步，也不显示普通工作提醒；等待批准或回答的提醒仍会保留。' -Control $quietToggle.Track -Last $false)) | Out-Null
  $rows.Children.Add((New-PetSettingsRow -Title '起止时间' -Description '24 小时制 HH:mm；开始与结束相同视为不启用。输入后按回车或移开焦点生效。' -Control (New-PetTimeRangeInput) -Last $true)) | Out-Null

  $rows = Add-PetSettingsGroup -Page $pageInteraction -Label '专注与提醒'
  $pomodoroToggle = New-PetToggleControl
  $script:PetSettingsPomodoroTrack = $pomodoroToggle.Track
  $script:PetSettingsPomodoroKnob = $pomodoroToggle.Knob
  $pomodoroToggle.Track.Add_MouseLeftButtonUp({
    param($sender, $eventArgs)
    $script:PetPomodoroEnabled = -not $script:PetPomodoroEnabled
    Save-PetState
    Update-PetSettingsControls
    if ($null -ne $eventArgs) { $eventArgs.Handled = $true }
  })
  $rows.Children.Add((New-PetSettingsRow -Title '番茄钟' -Description '开启后自动循环专注与休息；可在桌宠右键菜单暂停、继续或跳过当前阶段。' -Control $pomodoroToggle.Track -Last $false)) | Out-Null
  $focusBox = New-PetTextInput -Value ([string]$script:PetPomodoroFocusMinutes) -Kind 'pomodoroFocusMinutes' -Width 56
  $rows.Children.Add((New-PetSettingsRow -Title '专注时长' -Description '每轮专注的分钟数（1–180），按回车或移开焦点生效。' -Control $focusBox -Last $false)) | Out-Null
  $breakBox = New-PetTextInput -Value ([string]$script:PetPomodoroBreakMinutes) -Kind 'pomodoroBreakMinutes' -Width 56
  $rows.Children.Add((New-PetSettingsRow -Title '休息时长' -Description '每轮休息的分钟数（1–60），按回车或移开焦点生效。' -Control $breakBox -Last $false)) | Out-Null
  $waterToggle = New-PetToggleControl
  $script:PetSettingsWaterTrack = $waterToggle.Track
  $script:PetSettingsWaterKnob = $waterToggle.Knob
  $waterToggle.Track.Add_MouseLeftButtonUp({
    param($sender, $eventArgs)
    $script:PetWaterEnabled = -not $script:PetWaterEnabled
    Save-PetState
    Update-PetSettingsControls
    if ($null -ne $eventArgs) { $eventArgs.Handled = $true }
  })
  $rows.Children.Add((New-PetSettingsRow -Title '喝水提醒' -Description '到时间用气泡和 Q 弹提醒你起来喝口水。' -Control $waterToggle.Track -Last $false)) | Out-Null
  $waterBox = New-PetTextInput -Value ([string]$script:PetWaterIntervalMinutes) -Kind 'waterIntervalMinutes' -Width 56
  $rows.Children.Add((New-PetSettingsRow -Title '喝水间隔' -Description '两次喝水提醒之间的分钟数（5–240），按回车或移开焦点生效。' -Control $waterBox -Last $false)) | Out-Null
  $hourlyToggle = New-PetToggleControl
  $script:PetSettingsHourlyTrack = $hourlyToggle.Track
  $script:PetSettingsHourlyKnob = $hourlyToggle.Knob
  $hourlyToggle.Track.Add_MouseLeftButtonUp({
    param($sender, $eventArgs)
    $script:PetHourlyEnabled = -not $script:PetHourlyEnabled
    Save-PetState
    Update-PetSettingsControls
    if ($null -ne $eventArgs) { $eventArgs.Handled = $true }
  })
  $rows.Children.Add((New-PetSettingsRow -Title '整点报时' -Description '每个整点用气泡报一次时间。' -Control $hourlyToggle.Track -Last $true)) | Out-Null
  Add-PetSettingsNote -Page $pageInteraction -Text '番茄钟、喝水、整点报时与节日问候都在本机运行，不联网、不调用模型。'
  $contentHost.Children.Add($pageInteraction) | Out-Null
  $script:PetSettingsPages += $pageInteraction

  # ----- DSH integration -----
  $pageDsh = New-PetSettingsPage -Title 'DSH 联动'
  $rows = Add-PetSettingsGroup -Page $pageDsh -Label 'DSH 状态提示'
  $dshStatusToggle = New-PetToggleControl
  $script:PetSettingsDshStatusTrack = $dshStatusToggle.Track
  $script:PetSettingsDshStatusKnob = $dshStatusToggle.Knob
  $dshStatusToggle.Track.Add_MouseLeftButtonUp({
    param($sender, $eventArgs)
    $script:PetDshStatusEnabled = -not $script:PetDshStatusEnabled
    Save-PetState
    Update-PetSettingsControls
    if ($null -ne $eventArgs) { $eventArgs.Handled = $true }
  })
  $rows.Children.Add((New-PetSettingsRow -Title '工作状态提示' -Description '在桌宠上显示思考、调用工具、等待批准等实时状态。' -Control $dshStatusToggle.Track -Last $false)) | Out-Null
  $dshNotifyToggle = New-PetToggleControl
  $script:PetSettingsDshNotifyTrack = $dshNotifyToggle.Track
  $script:PetSettingsDshNotifyKnob = $dshNotifyToggle.Knob
  $dshNotifyToggle.Track.Add_MouseLeftButtonUp({
    param($sender, $eventArgs)
    $script:PetDshNotifyEnabled = -not $script:PetDshNotifyEnabled
    Save-PetState
    Update-PetSettingsControls
    if ($null -ne $eventArgs) { $eventArgs.Handled = $true }
  })
  $rows.Children.Add((New-PetSettingsRow -Title '任务提醒' -Description '任务完成、出错或需要你确认时提醒；点击提醒气泡可回到对应会话。' -Control $dshNotifyToggle.Track -Last $false)) | Out-Null
  $dshSoundToggle = New-PetToggleControl
  $script:PetSettingsDshSoundTrack = $dshSoundToggle.Track
  $script:PetSettingsDshSoundKnob = $dshSoundToggle.Knob
  $dshSoundToggle.Track.Add_MouseLeftButtonUp({
    param($sender, $eventArgs)
    $script:PetDshSoundEnabled = -not $script:PetDshSoundEnabled
    Save-PetState
    Update-PetSettingsControls
    if ($null -ne $eventArgs) { $eventArgs.Handled = $true }
  })
  $rows.Children.Add((New-PetSettingsRow -Title '任务提示音' -Description 'DSH 任务完成、出错或等待批准/回答时播放一个本机短音效；整点、喝水等本地提醒不发声。' -Control $dshSoundToggle.Track -Last $true)) | Out-Null
  $rows = Add-PetSettingsGroup -Page $pageDsh -Label '桌面行为'
  $fullscreenToggle = New-PetToggleControl
  $script:PetSettingsFullscreenTrack = $fullscreenToggle.Track
  $script:PetSettingsFullscreenKnob = $fullscreenToggle.Knob
  $fullscreenToggle.Track.Add_MouseLeftButtonUp({
    param($sender, $eventArgs)
    $script:PetAutoHideFullscreen = -not $script:PetAutoHideFullscreen
    Save-PetState
    Update-PetSettingsControls
    if ($null -ne $eventArgs) { $eventArgs.Handled = $true }
  })
  $rows.Children.Add((New-PetSettingsRow -Title '全屏时自动隐藏' -Description '看视频、玩游戏或全屏演示时暂时隐藏桌宠，退出全屏后自动恢复。' -Control $fullscreenToggle.Track -Last $true)) | Out-Null
  Add-PetSettingsNote -Page $pageDsh -Text '状态来自本机 DSH 会话事件，不上传、不调用模型。多会话同时运行时气泡会提示会话数量，并优先显示最近有活动的会话。'
  $contentHost.Children.Add($pageDsh) | Out-Null
  $script:PetSettingsPages += $pageDsh

  # ----- About and attribution -----
  $pageAbout = New-PetSettingsPage -Title '关于与署名'
  $rows = Add-PetSettingsGroup -Page $pageAbout -Label '大肥鱼桌宠 · whale-pet 0.7.0'
  $rows.Children.Add((New-PetSettingsRow -Title '角色原作' -Description '「溟月」/ 鲸鱼娘' -Control (New-PetLinkValue -Value '上善无形' -LinkText 'B 站主页' -Url 'https://space.bilibili.com/4456176') -Last $false)) | Out-Null
  $rows.Children.Add((New-PetSettingsRow -Title 'DeepSeek 女仆鲸鱼娘二次设计' -Description '社区二创形象' -Control (New-PetLinkValue -Value 'ZipZipPipe' -LinkText 'B 站主页' -Url 'https://space.bilibili.com/4168597') -Last $false)) | Out-Null
  $rows.Children.Add((New-PetSettingsRow -Title '三视图素材来源' -Description '1190fasheqi/dafeiyu-pet · MIT' -Control (New-PetLinkValue -Value '1190fasheqi' -LinkText 'GitHub' -Url 'https://github.com/1190fasheqi/dafeiyu-pet') -Last $false)) | Out-Null
  $rows.Children.Add((New-PetSettingsRow -Title '形象许可' -Description '署名 · 非商业 · 相同方式共享' -Control (New-PetLinkValue -Value 'CC BY-NC-SA 4.0' -LinkText '查看许可' -Url 'https://creativecommons.org/licenses/by-nc-sa/4.0/') -Last $false)) | Out-Null
  $rows.Children.Add((New-PetSettingsRow -Title '代码许可' -Description '插件代码' -Control (New-PetValueText 'MIT') -Last $false)) | Out-Null
  $rows.Children.Add((New-PetSettingsRow -Title '声明' -Description '非官方同人作品，与 DeepSeek 无关联；不商用、不牟利。' -Last $true)) | Out-Null
  $copyButton = New-PetPillButton -Text '复制署名'
  $copyButton.Add_MouseLeftButtonUp({
    param($sender, $eventArgs)
    $creditText = @(
      '角色原作：上善无形（「溟月」/ 鲸鱼娘）',
      'DeepSeek 女仆鲸鱼娘二次设计：ZipZipPipe',
      '三视图素材来源：1190fasheqi/dafeiyu-pet（MIT）',
      '形象许可：CC BY-NC-SA 4.0（署名、非商业、相同方式共享）',
      '非官方同人作品，与 DeepSeek 无关联。'
    ) -join "`r`n"
    $copied = $false
    try { [System.Windows.Clipboard]::SetText($creditText); $copied = $true } catch { }
    if ($copied -and $null -ne $sender -and $null -ne $sender.Child) { $sender.Child.Text = '已复制署名' }
    if ($null -ne $eventArgs) { $eventArgs.Handled = $true }
  })
  $aboutActions = New-Object System.Windows.Controls.StackPanel
  $aboutActions.Orientation = [System.Windows.Controls.Orientation]::Horizontal
  $aboutActions.Margin = [System.Windows.Thickness]::new(2, 12, 0, 0)
  $aboutActions.Children.Add($copyButton) | Out-Null
  $pageAbout.Children.Add($aboutActions) | Out-Null
  Add-PetSettingsNote -Page $pageAbout -Text '完整来源、作者与许可原文见插件目录 assets/character/ATTRIBUTION.md 与 LICENSE-dafeiyu-pet.txt。'
  $contentHost.Children.Add($pageAbout) | Out-Null
  $script:PetSettingsPages += $pageAbout

  $settingsWindow.Content = $panel
  $settingsWindow.Add_PreviewKeyDown({
    param($sender, $eventArgs)
    if ($eventArgs.Key -eq [System.Windows.Input.Key]::Escape) {
      Close-PetSettingsWindow
      $eventArgs.Handled = $true
    }
  })
  $settingsWindow.Add_Closed({
    $script:PetSettingsWindow = $null
    $script:PetSettingsIdleTrack = $null
    $script:PetSettingsIdleKnob = $null
    $script:PetSettingsLockTrack = $null
    $script:PetSettingsLockKnob = $null
    $script:PetSettingsTurnTrack = $null
    $script:PetSettingsTurnKnob = $null
    $script:PetSettingsChatterTrack = $null
    $script:PetSettingsChatterKnob = $null
    $script:PetSettingsTrayTrack = $null
    $script:PetSettingsTrayKnob = $null
    $script:PetSettingsDshStatusTrack = $null
    $script:PetSettingsDshStatusKnob = $null
    $script:PetSettingsDshNotifyTrack = $null
    $script:PetSettingsDshNotifyKnob = $null
    $script:PetSettingsDshSoundTrack = $null
    $script:PetSettingsDshSoundKnob = $null
    $script:PetSettingsFullscreenTrack = $null
    $script:PetSettingsFullscreenKnob = $null
    $script:PetSettingsWalkTrack = $null
    $script:PetSettingsWalkKnob = $null
    $script:PetSettingsQuietTrack = $null
    $script:PetSettingsQuietKnob = $null
    $script:PetSettingsPomodoroTrack = $null
    $script:PetSettingsPomodoroKnob = $null
    $script:PetSettingsWaterTrack = $null
    $script:PetSettingsWaterKnob = $null
    $script:PetSettingsHourlyTrack = $null
    $script:PetSettingsHourlyKnob = $null
    $script:PetSettingsScaleButtons = @()
    $script:PetSettingsTextInputs = @{}
    $script:PetSettingsNavItems = @()
    $script:PetSettingsPages = @()
    $script:PetSettingsCurrentPage = -1
    try { Reset-PetChatterTimer } catch { }
    try { Update-PetDshAfterLocalBubble } catch { }
  })

  if ($PageIndex -lt 0 -or $PageIndex -ge $script:PetSettingsPages.Count) { $PageIndex = 0 }
  Show-PetSettingsPage -Index $PageIndex
  Update-PetSettingsControls
  $settingsWindow.Show()
  $null = $settingsWindow.Activate()
  $null = $settingsWindow.Focus()
}

function Test-PetStateFieldChanged {
  param($Baseline, $Current, [string]$Name)
  if ($null -eq $Current) { return $false }
  $currentNames = $Current.PSObject.Properties.Name
  if ($currentNames -notcontains $Name) { return $false }
  if ($null -eq $Baseline) { return $true }
  $baselineNames = $Baseline.PSObject.Properties.Name
  if ($baselineNames -notcontains $Name) { return $true }
  $before = $Baseline.$Name
  $after = $Current.$Name
  try {
    return [math]::Abs([double]$before - [double]$after) -gt 0.00001
  } catch {
    return ([string]$before -ne [string]$after)
  }
}

function Sync-ExternalPetState {
  param([switch]$FromSave)
  if ([string]::IsNullOrWhiteSpace($script:PetStatePath)) { return $false }
  $needsSave = $false
  try {
    if (-not (Test-Path -LiteralPath $script:PetStatePath)) { return $false }
    $raw = [System.IO.File]::ReadAllText($script:PetStatePath, [System.Text.Encoding]::UTF8)
    if ([string]::IsNullOrWhiteSpace($raw)) { return $false }
    if ($raw -eq $script:PetLastStateText) { return $false }
    $state = $raw | ConvertFrom-Json
    if ($null -eq $state) { return $false }
    $baseline = $null
    if (-not [string]::IsNullOrWhiteSpace($script:PetLastStateText)) {
      try { $baseline = $script:PetLastStateText | ConvertFrom-Json } catch { $baseline = $null }
    }
    $names = $state.PSObject.Properties.Name
    $script:PetLastStateText = $raw
    # Only apply fields whose disk value changed since our last read. This is
    # a tiny three-way merge: a local helper change that has not been saved
    # yet must survive an unrelated Host-side change (and vice versa).
    if (Test-PetStateFieldChanged -Baseline $baseline -Current $state -Name 'locked') { $script:PetLocked = [bool]$state.locked }
    if (Test-PetStateFieldChanged -Baseline $baseline -Current $state -Name 'idleEnabled') { $script:PetIdleEnabled = [bool]$state.idleEnabled }
    if (Test-PetStateFieldChanged -Baseline $baseline -Current $state -Name 'turnOnDrag') { $script:PetTurnOnDrag = [bool]$state.turnOnDrag }
    if (Test-PetStateFieldChanged -Baseline $baseline -Current $state -Name 'chatterEnabled') { $script:PetChatterEnabled = [bool]$state.chatterEnabled }
    if (Test-PetStateFieldChanged -Baseline $baseline -Current $state -Name 'trayEnabled') { $script:PetTrayEnabled = [bool]$state.trayEnabled }
    if (Test-PetStateFieldChanged -Baseline $baseline -Current $state -Name 'dshStatusEnabled') { $script:PetDshStatusEnabled = [bool]$state.dshStatusEnabled }
    if (Test-PetStateFieldChanged -Baseline $baseline -Current $state -Name 'dshNotifyEnabled') { $script:PetDshNotifyEnabled = [bool]$state.dshNotifyEnabled }
    if (Test-PetStateFieldChanged -Baseline $baseline -Current $state -Name 'dshSoundEnabled') { $script:PetDshSoundEnabled = [bool]$state.dshSoundEnabled }
    if (Test-PetStateFieldChanged -Baseline $baseline -Current $state -Name 'autoHideFullscreen') { $script:PetAutoHideFullscreen = [bool]$state.autoHideFullscreen }
    if (Test-PetStateFieldChanged -Baseline $baseline -Current $state -Name 'walkEnabled') { $script:PetWalkEnabled = [bool]$state.walkEnabled }
    if (Test-PetStateFieldChanged -Baseline $baseline -Current $state -Name 'quietHoursEnabled') { $script:PetQuietHoursEnabled = [bool]$state.quietHoursEnabled }
    if ((Test-PetStateFieldChanged -Baseline $baseline -Current $state -Name 'quietStart') -and (Test-PetClockText -Text ([string]$state.quietStart))) { $script:PetQuietStart = [string]$state.quietStart }
    if ((Test-PetStateFieldChanged -Baseline $baseline -Current $state -Name 'quietEnd') -and (Test-PetClockText -Text ([string]$state.quietEnd))) { $script:PetQuietEnd = [string]$state.quietEnd }
    if (Test-PetStateFieldChanged -Baseline $baseline -Current $state -Name 'pomodoroEnabled') { $script:PetPomodoroEnabled = [bool]$state.pomodoroEnabled }
    if (Test-PetStateFieldChanged -Baseline $baseline -Current $state -Name 'pomodoroFocusMinutes') {
      try { $v = [int]$state.pomodoroFocusMinutes; if ($v -ge 1 -and $v -le 180) { $script:PetPomodoroFocusMinutes = $v } } catch { }
    }
    if (Test-PetStateFieldChanged -Baseline $baseline -Current $state -Name 'pomodoroBreakMinutes') {
      try { $v = [int]$state.pomodoroBreakMinutes; if ($v -ge 1 -and $v -le 60) { $script:PetPomodoroBreakMinutes = $v } } catch { }
    }
    if (Test-PetStateFieldChanged -Baseline $baseline -Current $state -Name 'waterEnabled') { $script:PetWaterEnabled = [bool]$state.waterEnabled }
    if (Test-PetStateFieldChanged -Baseline $baseline -Current $state -Name 'waterIntervalMinutes') {
      try { $v = [int]$state.waterIntervalMinutes; if ($v -ge 5 -and $v -le 240) { $script:PetWaterIntervalMinutes = $v } } catch { }
    }
    if (Test-PetStateFieldChanged -Baseline $baseline -Current $state -Name 'hourlyEnabled') { $script:PetHourlyEnabled = [bool]$state.hourlyEnabled }
    if ((Test-PetStateFieldChanged -Baseline $baseline -Current $state -Name 'birthday') -and (Test-PetBirthdayText -Text ([string]$state.birthday))) { $script:PetBirthday = [string]$state.birthday }
    if ((Test-PetStateFieldChanged -Baseline $baseline -Current $state -Name 'scale') -and ($names -contains 'scale')) {
      try {
        $sc = [double]$state.scale
        if ($sc -eq 0.75 -or $sc -eq 1 -or $sc -eq 1.4) {
          if ([math]::Abs($sc - $script:PetScaleFactor) -gt 0.0001) {
            # The geometry change moves the window; persist the resulting
            # clamped position so a later helper reload restores the same spot.
            Set-PetScale -Factor $sc -SaveState $false
            $needsSave = $true
          }
        }
      } catch { }
    }
    Update-PetSettingsControls
    if ($names -contains 'resetRequest') {
      $request = 0.0
      try { $request = [double]$state.resetRequest } catch { $request = 0.0 }
      if ($request -gt 0 -and $request -ne $script:PetLastResetRequest) {
        $script:PetLastResetRequest = $request
        Hide-PetSpeech
        Reset-PetWindowPosition
        if (-not $script:PetUserHidden -and -not $script:PetFullscreenHidden -and $script:PetWindow.IsVisible) {
          Show-PetSpeech -Category 'reset'
        }
        $needsSave = $true
      }
    }
  } catch { }
  if ($needsSave -and -not $FromSave) {
    # Persist the new geometry after a Host-requested scale/reset. When this
    # function is already called by Save-PetState, that outer save does it.
    Save-PetState
  }
  return $needsSave
}

$script:PetStateSyncTimer = New-Object System.Windows.Threading.DispatcherTimer
$script:PetStateSyncTimer.Interval = [TimeSpan]::FromMilliseconds(400)
$script:PetStateSyncTimer.Add_Tick({ Sync-ExternalPetState })
