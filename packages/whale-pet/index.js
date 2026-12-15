/**
 * Host half of whale-pet 0.1.0.
 *
 * Starts one small Windows presentation window for the display-only preview.
 * It renders the character illustration, stays always-on-top, and lets the
 * user drag the window. All cleanup lives in the effect that owns the child.
 */
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const POWERSHELL = join(
  process.env.SystemRoot ?? 'C:\\Windows',
  'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe',
)
const WINDOW_SCRIPT = fileURLToPath(new URL('./runtime/whale-pet-window.ps1', import.meta.url))
const FRONT_IMAGE = fileURLToPath(new URL('./assets/character/sprites/正面.png', import.meta.url))
const STATE_PATH = join(
  process.env.DSH_HOME ?? join(homedir(), '.dsh'),
  'whale-pet', 'window-state.json',
)

export function apply(ctx) {
  // The desktop window helper is a Windows PowerShell/WPF script.
  if (process.platform !== 'win32') return

  ctx.effect(() => {
    if (!existsSync(POWERSHELL) || !existsSync(WINDOW_SCRIPT) || !existsSync(FRONT_IMAGE)) {
      return () => {}
    }

    const child = spawn(POWERSHELL, [
      '-NoProfile',
      '-NonInteractive',
      '-STA',
      '-WindowStyle', 'Hidden',
      '-ExecutionPolicy', 'Bypass',
      '-File', WINDOW_SCRIPT,
      '-ImagePath', FRONT_IMAGE,
      '-StatePath', STATE_PATH,
      '-ParentPid', String(process.pid),
    ], { stdio: 'ignore', windowsHide: true })

    // A spawn failure is reported by the child's "error" event. Consume it so
    // it cannot take down the DSH Host; the next enable retries the launch.
    child.on('error', () => {})

    return () => {
      if (child.exitCode === null && child.signalCode === null) {
        child.kill()
      }
    }
  }, 'whale-pet: desktop window')
}
