# System-tray integration for whale-pet. Dot-sourced by whale-pet-window.ps1.

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$script:PetTrayIcon = $null
$script:PetTrayMenu = $null
$script:PetTrayBitmap = $null
$script:PetTrayHicon = [IntPtr]::Zero
$script:PetTraySmallIcon = $null

function Initialize-PetTray {
  if ($null -ne $script:PetTrayIcon) { return }
  try {
    $iconPath = Join-Path (Split-Path -Parent ([System.IO.Path]::GetFullPath($ImagePath))) 'icon.png'
    if (Test-Path -LiteralPath $iconPath) {
      $bmp = New-Object System.Drawing.Bitmap $iconPath
      $hicon = $bmp.GetHicon()
      $icon = [System.Drawing.Icon]::FromHandle($hicon)
      $script:PetTrayBitmap = $bmp
      $script:PetTrayHicon = $hicon
    } else {
      $icon = [System.Drawing.SystemIcons]::Application
    }

    $notify = New-Object System.Windows.Forms.NotifyIcon
    $notify.Icon = $icon
    $script:PetTraySmallIcon = $icon
    $notify.Text = '大肥鱼桌宠'
    $notify.Visible = $false

    $menu = New-Object System.Windows.Forms.ContextMenuStrip
    $toggleItem = $menu.Items.Add('显示 / 隐藏大肥鱼')
    $toggleItem.Add_Click({ Toggle-PetVisibility })
    $resetItem = $menu.Items.Add('回到右下角')
    $resetItem.Add_Click({
      Hide-PetSpeech
      Reset-PetWindowPosition
      Save-PetState
      Update-PetDshAfterLocalBubble
    })
    $settingsItem = $menu.Items.Add('打开设置')
    $settingsItem.Add_Click({ Show-PetSettingsWindow -PageIndex 0 })
    $sep = New-Object System.Windows.Forms.ToolStripSeparator
    $menu.Items.Add($sep) | Out-Null
    $exitItem = $menu.Items.Add('退出桌宠')
    $exitItem.Add_Click({ $script:PetWindow.Close() })

    $notify.ContextMenuStrip = $menu
    $notify.Add_MouseClick({
      param($sender, $eventArgs)
      if ($eventArgs.Button -eq [System.Windows.Forms.MouseButtons]::Left) {
        Toggle-PetVisibility
      }
    })

    $script:PetTrayIcon = $notify
    $script:PetTrayMenu = $menu
  } catch {
    $script:PetTrayIcon = $null
  }
}

function Update-PetTrayVisibility {
  if ($null -eq $script:PetTrayIcon) {
    if ($script:PetTrayEnabled) { Initialize-PetTray }
  }
  if ($null -ne $script:PetTrayIcon) {
    try { $script:PetTrayIcon.Visible = [bool]$script:PetTrayEnabled } catch { }
  }
}

function Toggle-PetVisibility {
  if ($null -eq $script:PetWindow) { return }
  if ($script:PetWindow.IsVisible) {
    $script:PetUserHidden = $true
  } elseif ($script:PetUserHidden) {
    $script:PetUserHidden = $false
  } elseif ($script:PetFullscreenHidden) {
    $script:PetUserHidden = $false
    $script:PetFullscreenHidden = $false
  } else {
    $script:PetUserHidden = $false
  }
  Update-PetVisibility
}

function Update-PetVisibility {
  if ($null -eq $script:PetWindow) { return }
  $shouldShow = (-not $script:PetUserHidden) -and (-not $script:PetFullscreenHidden)
  if ($shouldShow) {
    if ($script:PetWindow.IsVisible) { return }
    $script:PetWindow.Show()
    $script:PetWindow.Topmost = $true
    try { $script:PetFrameTimer.Start() } catch { }
    Reset-PetChatterTimer
    try { Update-PetDshPresentation } catch { }
  } else {
    if (-not $script:PetWindow.IsVisible) { return }
    if ($script:PetWalkActive) { try { Stop-PetWalk -SavePosition $true } catch { } }
    if ($script:PetGlideActive) { try { Stop-PetGlide -SavePosition $true } catch { } }
    if ($script:PetPeekActive) { try { Stop-PetEdgePeek } catch { } }
    $script:PetDshShownKey = ''
    Hide-PetSpeech
    try { $script:PetFrameTimer.Stop() } catch { }
    $script:PetWindow.Hide()
  }
}

function Close-PetTray {
  if ($null -ne $script:PetTrayIcon) {
    try {
      $script:PetTrayIcon.Visible = $false
      $script:PetTrayIcon.Dispose()
    } catch { }
    $script:PetTrayIcon = $null
  }
  if ($null -ne $script:PetTrayMenu) {
    try { $script:PetTrayMenu.Dispose() } catch { }
    $script:PetTrayMenu = $null
  }
  if ($null -ne $script:PetTrayBitmap) {
    try { $script:PetTrayBitmap.Dispose() } catch { }
    $script:PetTrayBitmap = $null
  }
  if ($null -ne $script:PetTraySmallIcon) {
    try { $script:PetTraySmallIcon.Dispose() } catch { }
    $script:PetTraySmallIcon = $null
  }
  if ($script:PetTrayHicon -ne [IntPtr]::Zero) {
    try { [void][WhalePetNative]::DestroyIcon($script:PetTrayHicon) } catch { }
    $script:PetTrayHicon = [IntPtr]::Zero
  }
}
