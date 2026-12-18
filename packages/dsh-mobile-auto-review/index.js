/**
 * DSH Host half of the phone's Auto review switch.
 *
 * It registers two host actions for its own mobile extension and calls the
 * public permissionPresets API. It adds no routes, reads no user files, and
 * makes no model calls of its own.
 */

import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'

import {
  EXTENSION_SLUG,
  HOST_ACTIONS,
  createAutoReviewSwitch,
} from './lib/auto-review-switch.js'

export const name = '@xiehaifeng717-ui/dsh-mobile-auto-review'
export const inject = ['permissionPresets', 'sessions']

/** The documented host-action bridge service. */
function officialHostActions(ctx) {
  try {
    return typeof ctx.get === 'function' ? ctx.get('dshMobileHostActions') : undefined
  } catch {
    return undefined
  }
}

/**
 * Fallback for the bridge's own service being absent after this profile was
 * hot-recomposed: dsh-mobile-plugin 0.5.189 keeps its action table in
 * process-global shared state, so the very same table can still be reached
 * through the bridge factory exported by its (already installed) runtime
 * module. The DSH plugin manager only hot-reloads bundles; it cannot restart a
 * running conversation just to re-provide the bridge.
 *
 * This is deliberately narrow: it does not read or change the mobile plugin's
 * files, and every registration still goes through its own action whitelist
 * (which reads package.json `dshMobileHostActions`).
 */
function internalHostActions(ctx) {
  try {
    const runtime = typeof ctx.get === 'function' ? ctx.get('dshMobilePluginRuntime') : undefined
    const status = runtime && typeof runtime.status === 'function' ? runtime.status() : undefined
    let modules = typeof status?.profileNodeModules === 'string' ? status.profileNodeModules : ''
    if (!modules) {
      const profileDir = typeof process.env.DSH_PROFILE_DIR === 'string' ? process.env.DSH_PROFILE_DIR : ''
      if (profileDir) modules = path.join(profileDir, 'node_modules')
    }
    if (!modules) return undefined

    const mobileDir = path.join(modules, 'dsh-mobile-plugin')
    const extensionsModule = path.join(mobileDir, 'lib', 'mobile', 'extensions.js')
    if (!existsSync(extensionsModule)) return undefined

    const localRequire = createRequire(path.join(mobileDir, 'package.json'))
    const loaded = localRequire(extensionsModule)
    return loaded && typeof loaded.hostActionBridge === 'function'
      ? loaded.hostActionBridge()
      : undefined
  } catch {
    return undefined
  }
}

export function apply(ctx) {
  const api = createAutoReviewSwitch({
    permissionPresets: ctx.permissionPresets,
    sessions: ctx.sessions,
    getSessionTitle: (session) => {
      try {
        const titles = typeof ctx.get === 'function' ? ctx.get('sessionTitle') : undefined
        return typeof titles?.get === 'function' ? titles.get(session)?.title ?? null : null
      } catch {
        return null
      }
    },
  })

  let attachedBridge = null
  const attachedActions = []

  function attach(bridge) {
    if (attachedBridge) return true
    if (!bridge || typeof bridge.register !== 'function') return false
    const registered = []
    for (const action of HOST_ACTIONS) {
      const handler = action === 'listSessions' ? api.listSessions : api.setAutoReview
      try {
        if (bridge.register(EXTENSION_SLUG, action, handler)) {
          registered.push(action)
        } else {
          ctx.logger?.warn?.(`dsh-mobile-auto-review: host action not declared or rejected: ${action}`)
        }
      } catch (error) {
        ctx.logger?.warn?.(`dsh-mobile-auto-review: failed to register ${action}: ${error instanceof Error ? error.message : String(error)}`)
      }
    }
    if (registered.length !== HOST_ACTIONS.length) {
      // Do not hold a partial registration. Retry both actions together when
      // the mobile plugin's shared context becomes ready.
      for (const action of registered) {
        try { bridge.unregister?.(EXTENSION_SLUG, action) } catch { /* ignore */ }
      }
      return false
    }
    attachedActions.push(...registered)
    attachedBridge = bridge
    ctx.logger?.info?.(`dsh-mobile-auto-review: registered ${attachedActions.length}/${HOST_ACTIONS.length} host actions for ${EXTENSION_SLUG}`)
    return true
  }

  function detach() {
    if (!attachedBridge) return
    const bridge = attachedBridge
    attachedBridge = null
    attachedActions.splice(0)
    for (const action of HOST_ACTIONS) {
      try {
        bridge.unregister?.(EXTENSION_SLUG, action)
      } catch { /* The bridge may already be gone with its plugin generation. */ }
    }
  }

  function registrationIsLive(bridge) {
    try {
      if (bridge && typeof bridge.actions === 'function') {
        const actions = bridge.actions(EXTENSION_SLUG)
        return Array.isArray(actions) && HOST_ACTIONS.every(action => actions.includes(action))
      }
    } catch { /* Fall through: no way to inspect means keep the current registration. */ }
    return true
  }

  /**
   * The mobile plugin and this plugin start concurrently. On a cold boot the
   * bridge can therefore be absent when our `apply` runs: its runtime service
   * or shared context is not ready for a few moments. A one-shot injection
   * callback is not enough here, so try idempotently for as long as this
   * plugin is loaded (fast at first, then a slow health check).
   */
  function ensureAttached() {
    if (attachedBridge) {
      if (registrationIsLive(attachedBridge)) return true
      attachedBridge = null
      attachedActions.splice(0)
      ctx.logger?.info?.('dsh-mobile-auto-review: host action registration disappeared; reattaching')
    }
    const official = officialHostActions(ctx)
    if (attach(official)) return true
    const internal = internalHostActions(ctx)
    if (attach(internal)) return true
    return false
  }

  ctx.effect(() => {
    let stopped = false
    let timer = null
    let attempts = 0
    let waitingLogged = false

    const tick = () => {
      if (stopped) return
      const attached = ensureAttached()
      if (attached) {
        attempts = 0
        waitingLogged = false
      } else {
        attempts += 1
        if (!waitingLogged) {
          ctx.logger?.info?.('dsh-mobile-auto-review: waiting for the mobile plugin bridge; will retry automatically')
          waitingLogged = true
        }
      }
      const delay = attached ? 15000 : (attempts < 40 ? 1500 : 15000)
      timer = setTimeout(tick, delay)
      timer.unref?.()
    }

    tick()
    return () => {
      stopped = true
      if (timer) clearTimeout(timer)
      detach()
    }
  }, 'dsh-mobile-auto-review: host actions')
}
