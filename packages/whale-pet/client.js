window.__ModuleLoader__.load({
  id: '@xiehaifeng717-ui/whale-pet',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'whale-pet'

    const zh = {
      'section.title': '大肥鱼桌宠',
      'section.subtitle': '管理桌宠的行为、外观与 DSH 联动。',
      'group.general': '桌宠设置',
      'group.about': '关于与署名',
      'loading': '正在读取桌宠设置…',
      'load.failed': '读取设置失败，稍后会重试。',
      'save.failed': '保存设置失败，请重试。',
      'idle.title': '待机微动效',
      'idle.desc': '呼吸起伏和轻微摇摆；关闭后桌宠保持静止，单击仍会回应。',
      'lock.title': '锁定位置',
      'lock.desc': '锁定后拖动不会移动桌宠，但仍可单击和打开右键菜单。',
      'reset.title': '回到右下角',
      'reset.desc': '把桌宠移回主显示器工作区的右下角。',
      'reset.action': '回到右下角',
      'group.appearance': '外观设置',
      'group.interaction': '互动设置',
      'group.dsh': 'DSH 联动',
      'group.quiet': '勿扰 / 安静时段',
      'group.timers': '专注与提醒',
      'scale.title': '尺寸档位',
      'scale.desc': '小 / 中 / 大三档，也可按住 Ctrl 在桌宠上滚动滚轮切换。',
      'scale.small': '小',
      'scale.medium': '中',
      'scale.large': '大',
      'turn.title': '拖动时转向',
      'turn.desc': '拖动时按左右方向显示侧面，松手恢复原来的朝向；关闭后拖动不换图。',
      'tray.title': '系统托盘图标',
      'tray.desc': '在任务栏通知区域显示大肥鱼图标；左键显示或隐藏，右键可打开设置或退出。',
      'chatter.title': '主动碎碎念',
      'chatter.desc': '长时间无操作时偶尔主动冒一句，带冷却时间；关闭后只在你点击、拖动时说话。',
      'interaction.note': '本地台词已扩充：按时段问候、连点回应、拖动、复位都有不同台词；全部内容在本地，不联网、不调用模型。',
      'walk.title': '自动散步',
      'walk.desc': '空闲一段时间后，用侧面朝散步方向走几步、停一停；拖动、全屏、锁定或安静时段会暂停。',
      'birthday.title': '生日',
      'birthday.desc': '可选，填 MM-DD（如 08-16）；当天第一次显示桌宠时会有生日彩蛋。',
      'quiet.title': '安静时段',
      'quiet.desc': '时段内不主动说话、不散步，也不显示普通工作提醒；等待批准或回答的提醒仍会保留。',
      'quiet.time.title': '起止时间',
      'quiet.time.desc': '24 小时制 HH:mm；开始与结束相同视为不启用。',
      'quiet.start': '开始',
      'quiet.end': '结束',
      'pomodoro.title': '番茄钟',
      'pomodoro.desc': '开启后自动循环专注与休息；可在桌宠右键菜单暂停、继续或跳过当前阶段。',
      'pomodoro.focus.title': '专注时长',
      'pomodoro.focus.desc': '每轮专注的分钟数（1–180）。',
      'pomodoro.break.title': '休息时长',
      'pomodoro.break.desc': '每轮休息的分钟数（1–60）。',
      'water.title': '喝水提醒',
      'water.desc': '到时间用气泡和 Q 弹提醒你起来喝口水。',
      'water.interval.title': '喝水间隔',
      'water.interval.desc': '两次喝水提醒之间的分钟数（5–240）。',
      'hourly.title': '整点报时',
      'hourly.desc': '每个整点用气泡报一次时间。',
      'timer.note': '番茄钟、喝水、整点报时与节日问候都在本机运行，不联网、不调用模型。',
      'unit.minutes': '分钟',
      'dshStatus.title': '工作状态提示',
      'dshStatus.desc': '在桌宠上显示思考、调用工具、等待批准等实时状态。',
      'dshNotify.title': '任务提醒',
      'dshNotify.desc': '任务完成、出错或需要你确认时提醒；点击提醒气泡可回到对应会话。',
      'dshSound.title': '任务提示音',
      'dshSound.desc': 'DSH 任务完成、出错或等待批准/回答时播放一个本机短音效；安静时段自动静音，本地提醒不发声。',
      'fullscreen.title': '全屏时自动隐藏',
      'fullscreen.desc': '看视频、玩游戏或全屏演示时暂时隐藏桌宠，退出全屏后自动恢复。',
      'dsh.note': '状态来自本机 DSH 会话事件，不上传、不调用模型。多会话同时运行时气泡会提示会话数量，并优先显示最近有活动的会话。',
      'about.role.title': '角色原作',
      'about.role.desc': '「溟月」/ 鲸鱼娘',
      'about.role.value': '上善无形',
      'about.design.title': 'DeepSeek 女仆鲸鱼娘二次设计',
      'about.design.desc': '社区二创形象',
      'about.design.value': 'ZipZipPipe',
      'about.asset.title': '三视图素材来源',
      'about.asset.desc': '1190fasheqi/dafeiyu-pet',
      'about.asset.value': '1190fasheqi',
      'about.license.title': '形象许可',
      'about.license.desc': '署名 · 非商业 · 相同方式共享',
      'about.license.value': 'CC BY-NC-SA 4.0',
      'about.code.title': '代码许可',
      'about.code.desc': '插件代码',
      'about.code.value': 'MIT',
      'about.statement.title': '声明',
      'about.statement.desc': '非官方同人作品，与 DeepSeek 无关联；不商用、不牟利。',
      'about.note': '完整来源、作者与许可原文见插件目录 assets/character/ATTRIBUTION.md 与 LICENSE-dafeiyu-pet.txt。',
      'about.copy': '复制署名',
      'about.copied': '已复制署名',
      'nav.label': '大肥鱼桌宠',
    }

    const en = {
      'section.title': 'Whale pet',
      'section.subtitle': 'Manage the pet’s behavior, appearance, and DSH integration.',
      'group.general': 'Pet settings',
      'group.about': 'About and credits',
      'loading': 'Reading pet settings…',
      'load.failed': 'Could not read settings. Retrying shortly.',
      'save.failed': 'Could not save the setting. Please try again.',
      'idle.title': 'Idle motion',
      'idle.desc': 'Gentle breathing and sway; when off the pet stays still but still reacts to a click.',
      'lock.title': 'Lock position',
      'lock.desc': 'Prevents dragging while the pet is locked. Clicking and the context menu still work.',
      'reset.title': 'Return to bottom-right',
      'reset.desc': 'Moves the pet back to the bottom-right corner of the primary monitor work area.',
      'reset.action': 'Move there',
      'group.appearance': 'Appearance settings',
      'group.interaction': 'Interaction settings',
      'group.dsh': 'DSH integration',
      'group.quiet': 'Quiet hours',
      'group.timers': 'Focus and reminders',
      'scale.title': 'Size preset',
      'scale.desc': 'Small, medium, or large; alternatively hold Ctrl and scroll the mouse wheel over the pet.',
      'scale.small': 'Small',
      'scale.medium': 'Medium',
      'scale.large': 'Large',
      'turn.title': 'Turn while dragging',
      'turn.desc': 'Shows the side view for horizontal drags and restores the previous view on release. When off, dragging keeps the current view.',
      'tray.title': 'System tray icon',
      'tray.desc': 'Shows a whale icon in the notification area. Left-click toggles visibility; right-click opens settings or exits.',
      'chatter.title': 'Idle chatter',
      'chatter.desc': 'Occasionally says a line when you have been away for a while, with a cooldown. When off, the pet only reacts to your clicks and drags.',
      'interaction.note': 'Local lines are expanded: time-of-day greetings, repeated-click replies, drag and reset reactions all draw from the local library. No network or model calls.',
      'walk.title': 'Automatic walking',
      'walk.desc': 'After some idle time, walks a few steps in the facing direction using the side view, then rests. Dragging, fullscreen, lock, and quiet hours pause it.',
      'birthday.title': 'Birthday',
      'birthday.desc': 'Optional, MM-DD (for example 08-16). The pet greets you with a birthday surprise the first time it appears that day.',
      'quiet.title': 'Quiet hours',
      'quiet.desc': 'During this window the pet stays silent, does not walk, and hides ordinary work notifications. Waiting-for-approval or answer reminders are kept.',
      'quiet.time.title': 'Start and end',
      'quiet.time.desc': '24-hour HH:mm. Equal start and end means quiet hours are off.',
      'quiet.start': 'Start',
      'quiet.end': 'End',
      'pomodoro.title': 'Pomodoro',
      'pomodoro.desc': 'Automatically cycles focus and break sessions. Pause, resume, or skip the current phase from the pet’s context menu.',
      'pomodoro.focus.title': 'Focus length',
      'pomodoro.focus.desc': 'Minutes for each focus phase (1–180).',
      'pomodoro.break.title': 'Break length',
      'pomodoro.break.desc': 'Minutes for each break phase (1–60).',
      'water.title': 'Water reminder',
      'water.desc': 'Reminds you to get up and drink some water with a bubble and a bounce.',
      'water.interval.title': 'Water interval',
      'water.interval.desc': 'Minutes between water reminders (5–240).',
      'hourly.title': 'Hourly chime',
      'hourly.desc': 'Announces the time with a bubble at the top of every hour.',
      'timer.note': 'Pomodoro, water reminders, hourly chimes, and holiday greetings run locally. Nothing is uploaded and no model is called.',
      'unit.minutes': 'min',
      'dshStatus.title': 'Work status bubbles',
      'dshStatus.desc': 'Shows real-time thinking, tool use, waiting for approval, and other live states on the pet.',
      'dshNotify.title': 'Task notifications',
      'dshNotify.desc': 'Notifies you when a task finishes, errors, or needs your confirmation; click a reminder bubble to return to that session.',
      'dshSound.title': 'Task sounds',
      'dshSound.desc': 'Plays a short local chime when a DSH task finishes, errors, or waits for approval or an answer. Muted during quiet hours; local reminders stay silent.',
      'fullscreen.title': 'Hide in fullscreen',
      'fullscreen.desc': 'Temporarily hides the pet while watching video, playing games, or presenting fullscreen, then restores it afterwards.',
      'dsh.note': 'States come from local DSH session events. Nothing is uploaded and no model is called. With several sessions running, bubbles show how many there are and prioritize the most recently active session.',
      'about.role.title': 'Original character',
      'about.role.desc': '“Mingyue” / whale girl',
      'about.role.value': '上善无形',
      'about.design.title': 'DeepSeek maid whale-girl redesign',
      'about.design.desc': 'Community fan design',
      'about.design.value': 'ZipZipPipe',
      'about.asset.title': 'Three-view sprite source',
      'about.asset.desc': '1190fasheqi/dafeiyu-pet',
      'about.asset.value': '1190fasheqi',
      'about.license.title': 'Artwork license',
      'about.license.desc': 'Attribution · non-commercial · share-alike',
      'about.license.value': 'CC BY-NC-SA 4.0',
      'about.code.title': 'Code license',
      'about.code.desc': 'Plugin code',
      'about.code.value': 'MIT',
      'about.statement.title': 'Statement',
      'about.statement.desc': 'Unofficial fan work, not affiliated with DeepSeek; non-commercial only.',
      'about.note': 'Full source, credits and license text: assets/character/ATTRIBUTION.md and LICENSE-dafeiyu-pet.txt in the plugin package.',
      'about.copy': 'Copy credits',
      'about.copied': 'Credits copied',
      'nav.label': 'Whale pet',
    }

    const CSS = `
.dwp-page{display:flex;flex-direction:column;min-width:0;color:var(--dsw-alias-label-primary,#f4f5fa);font-family:inherit}
.dwp-title{margin:0;font-size:20px;line-height:28px;font-weight:600;color:var(--dsw-alias-label-primary,#f4f5fa)}
.dwp-subtitle{margin:4px 0 0;font-size:12.5px;line-height:20px;color:var(--dsw-alias-label-secondary,#aab1c4)}
.dwp-group-label{margin:20px 0 8px 2px;font-size:12.5px;line-height:18px;color:var(--dsw-alias-label-secondary,#aab1c4)}
.dwp-card{background:var(--dsw-alias-bg-layer-1,rgba(17,22,34,.58));border:1px solid var(--dsw-alias-border-l1,rgba(255,255,255,.10));border-radius:14px;overflow:hidden}
.dwp-row{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:13px 18px;border-bottom:1px solid var(--dsw-alias-border-l1,rgba(255,255,255,.10))}
.dwp-row-last{border-bottom:0}
.dwp-row-text{min-width:0;flex:1}
.dwp-row-title{font-size:14px;line-height:21px;font-weight:600;color:var(--dsw-alias-label-primary,#f4f5fa)}
.dwp-row-desc{margin-top:3px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary,#aab1c4);overflow-wrap:anywhere}
.dwp-row-control{display:flex;align-items:center;flex-shrink:0;gap:8px}
.dwp-row-value{font-size:12.5px;line-height:18px;color:var(--dsw-alias-label-primary,#f4f5fa);text-align:right;white-space:nowrap}
.dwp-segments{display:inline-flex;align-items:center;gap:4px}
.dwp-input{appearance:none;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2,rgba(255,255,255,.18));background:var(--dsw-alias-bg-layer-2,rgba(48,56,76,.88));color:var(--dsw-alias-label-primary,#f4f5fa);border-radius:8px;padding:5px 7px;font-family:inherit;font-size:12.5px;line-height:18px;height:30px;color-scheme:dark}
.dwp-input[type="time"]{width:104px}
.dwp-input[type="number"]{width:64px}
.dwp-input[type="text"]{width:78px}
.dwp-input::placeholder{color:var(--dsw-alias-label-secondary,#aab1c4);opacity:.7}
.dwp-input:focus{outline:2px solid var(--dsw-alias-brand-primary,#79c4ff);outline-offset:1px}
.dwp-input:disabled{opacity:.55;cursor:default}
.dwp-time-range{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.dwp-unit{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary,#aab1c4)}
.dwp-segment{appearance:none;border:1px solid var(--dsw-alias-border-l2,rgba(255,255,255,.18));background:var(--dsw-alias-bg-layer-2,rgba(48,56,76,.88));color:var(--dsw-alias-label-primary,#f4f5fa);border-radius:8px;padding:5px 11px;font-family:inherit;font-size:12.5px;line-height:18px;cursor:pointer;white-space:nowrap}
.dwp-segment:hover:not(:disabled){filter:brightness(1.14)}
.dwp-segment.is-active{background:var(--dsw-alias-brand-primary,#4f93a8);border-color:transparent;color:#fff}
.dwp-segment:disabled{opacity:.55;cursor:default}
.dwp-segment:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#79c4ff);outline-offset:2px}
.dwp-actions{display:flex;align-items:center;gap:8px;margin-top:12px}
.dwp-switch{position:relative;display:inline-flex;flex:0 0 auto;width:38px;height:22px;padding:0;border:0;border-radius:11px;background:var(--dsw-alias-state-idle-primary,#59617a);cursor:pointer;transition:background .15s ease}
.dwp-switch.is-on{background:var(--dsw-alias-brand-primary,#4f93a8)}
.dwp-switch:disabled{opacity:.55;cursor:default}
.dwp-switch:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#79c4ff);outline-offset:2px}
.dwp-switch-knob{position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25);transition:transform .15s ease}
.dwp-switch.is-on .dwp-switch-knob{transform:translateX(16px)}
.dwp-button{appearance:none;border:1px solid var(--dsw-alias-border-l2,rgba(255,255,255,.18));background:var(--dsw-alias-bg-layer-2,rgba(48,56,76,.88));color:var(--dsw-alias-label-primary,#f4f5fa);border-radius:8px;padding:6px 12px;font-family:inherit;font-size:12.5px;line-height:18px;cursor:pointer;white-space:nowrap}
.dwp-button:hover:not(:disabled){filter:brightness(1.14)}
.dwp-button:disabled{opacity:.55;cursor:default}
.dwp-button:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#79c4ff);outline-offset:2px}
.dwp-badge{display:inline-flex;align-items:center;border:1px solid var(--dsw-alias-border-l1,rgba(255,255,255,.10));border-radius:6px;background:var(--dsw-alias-bg-layer-2,rgba(48,56,76,.62));color:var(--dsw-alias-label-secondary,#aab1c4);font-size:11.5px;line-height:16px;padding:3px 8px;white-space:nowrap}
.dwp-note{margin:12px 2px 0;font-size:11.5px;line-height:17px;color:var(--dsw-alias-label-secondary,#aab1c4);overflow-wrap:anywhere}
.dwp-alert{margin-top:12px;border:1px solid var(--dsw-alias-state-error-primary,#ff7676);border-radius:10px;padding:8px 12px;font-size:12.5px;line-height:18px;color:var(--dsw-alias-state-error-primary,#ff7676);background:var(--dsw-alias-bg-layer-1,rgba(17,22,34,.5))}
.dwp-loading{padding:14px 18px;font-size:13px;color:var(--dsw-alias-label-secondary,#aab1c4)}
`

    function WhalePetIcon(props) {
      const size = props && Number.isFinite(props.size) ? props.size : 16
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        'aria-hidden': 'true',
        style: { display: 'block', color: 'currentColor' },
      },
      h('path', {
        d: 'M1.5 8.4c0-2.4 2.1-4.2 5.3-4.2 2.5 0 4.2 1 5.3 2.6l1.2-1.6c.3-.4.9-.2.9.3v2.3l1.1.8c.3.2.2.7-.2.7l-1.5-.1c-.8 2.8-3 4.5-6.1 4.5-3.4 0-6-2.2-6-5.3Z',
        stroke: 'currentColor',
        strokeWidth: 1.4,
        strokeLinejoin: 'round',
        strokeLinecap: 'round',
      }),
      h('circle', { cx: 5.4, cy: 7.5, r: 0.8, fill: 'currentColor' }))
    }

    function Toggle(props) {
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': props.checked ? 'true' : 'false',
        'aria-label': props.label,
        disabled: props.disabled,
        className: 'dwp-switch' + (props.checked ? ' is-on' : ''),
        onClick: () => { if (!props.disabled) props.onChange(!props.checked) },
      }, h('span', { className: 'dwp-switch-knob', 'aria-hidden': 'true' }))
    }

    function SettingRow(props) {
      return h('div', { className: 'dwp-row' + (props.last ? ' dwp-row-last' : '') },
        h('div', { className: 'dwp-row-text' },
          h('div', { className: 'dwp-row-title' }, props.title),
          props.desc ? h('div', { className: 'dwp-row-desc' }, props.desc) : null),
        props.control ? h('div', { className: 'dwp-row-control' }, props.control) : null)
    }

    function Segmented(props) {
      return h('div', { className: 'dwp-segments', role: 'group', 'aria-label': props.label },
        ...props.options.map(option => {
          const active = Math.abs(Number(props.value) - option.value) < 0.0001
          return h('button', {
            key: String(option.value),
            type: 'button',
            className: 'dwp-segment' + (active ? ' is-active' : ''),
            'aria-pressed': active ? 'true' : 'false',
            'aria-label': option.label,
            disabled: props.disabled,
            onClick: () => { if (!props.disabled && !active) props.onChange(option.value) },
          }, option.label)
        }))
    }

    function TextCommitInput(props) {
      return h('input', {
        key: String(props.value),
        type: props.type || 'text',
        defaultValue: props.value,
        placeholder: props.placeholder,
        min: props.min,
        max: props.max,
        step: props.step,
        disabled: props.disabled,
        className: 'dwp-input',
        'aria-label': props.label,
        onKeyDown: event => { if (event.key === 'Enter') event.currentTarget.blur() },
        onBlur: event => {
          const input = event.currentTarget
          const accepted = props.onCommit(input.value)
          if (!accepted) input.value = String(props.value)
        },
      })
    }

    function WhalePetSettings(props) {
      const t = typeof props.t === 'function' ? props.t : key => key
      const [state, setState] = React.useState(null)
      const [error, setError] = React.useState('')
      const [busy, setBusy] = React.useState('')
      const [copied, setCopied] = React.useState(false)
      const alive = React.useRef(true)
      const busyRef = React.useRef(false)
      const loadAbort = React.useRef(null)

      const load = React.useCallback(async () => {
        if (busyRef.current) return
        const controller = new AbortController()
        loadAbort.current = controller
        const timeout = window.setTimeout(() => controller.abort(), 8000)
        try {
          const response = await fetch('/whale-pet/settings', {
            headers: { accept: 'application/json' },
            signal: controller.signal,
          })
          if (!response.ok) throw new Error('HTTP ' + response.status)
          const next = await response.json()
          if (alive.current && !busyRef.current && loadAbort.current === controller) {
            setState(next)
            setError('')
          }
        } catch (err) {
          if (alive.current && !busyRef.current && loadAbort.current === controller) setError(t('load.failed'))
        } finally {
          window.clearTimeout(timeout)
          if (loadAbort.current === controller) loadAbort.current = null
        }
      }, [t])

      React.useEffect(() => {
        let stopped = false
        let timer = 0
        alive.current = true
        const tick = async () => {
          if (stopped) return
          await load()
          if (!stopped) timer = window.setTimeout(tick, 1500)
        }
        tick()
        return () => {
          stopped = true
          alive.current = false
          window.clearTimeout(timer)
          const controller = loadAbort.current
          loadAbort.current = null
          if (controller) {
            try { controller.abort() } catch (err) { /* already aborted */ }
          }
        }
      }, [load])

      const update = async (patch, name) => {
        if (busyRef.current) return
        busyRef.current = true
        if (loadAbort.current) {
          try { loadAbort.current.abort() } catch (err) { /* already aborted */ }
          loadAbort.current = null
        }
        setBusy(name)
        setError('')
        const controller = new AbortController()
        const timeout = window.setTimeout(() => controller.abort(), 15000)
        try {
          const response = await fetch('/whale-pet/settings', {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify(patch),
            signal: controller.signal,
          })
          if (!response.ok) throw new Error('HTTP ' + response.status)
          const next = await response.json()
          if (alive.current) setState(next)
        } catch (err) {
          if (alive.current) setError(t('save.failed'))
        } finally {
          window.clearTimeout(timeout)
          busyRef.current = false
          if (alive.current) setBusy('')
        }
      }

      const copyCredits = async () => {
        const text = [
          '角色原作：上善无形（「溟月」/ 鲸鱼娘）',
          'DeepSeek 女仆鲸鱼娘二次设计：ZipZipPipe',
          '三视图素材来源：1190fasheqi/dafeiyu-pet（MIT）',
          '形象许可：CC BY-NC-SA 4.0（署名、非商业、相同方式共享）',
          '非官方同人作品，与 DeepSeek 无关联。',
        ].join('\n')
        try {
          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            await navigator.clipboard.writeText(text)
          } else {
            const area = document.createElement('textarea')
            area.value = text
            area.style.position = 'fixed'
            area.style.opacity = '0'
            document.body.appendChild(area)
            area.select()
            const ok = document.execCommand('copy')
            area.remove()
            if (!ok) throw new Error('copy failed')
          }
          setCopied(true)
        } catch (err) {
          setError(t('save.failed'))
        }
      }

      const commitTime = (key, raw) => {
        const value = String(raw || '').trim()
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return false
        if (value !== state[key]) update({ [key]: value }, key)
        return true
      }

      const commitInteger = (key, raw, min, max) => {
        const value = Number(raw)
        if (!Number.isInteger(value) || value < min || value > max) return false
        if (value !== state[key]) update({ [key]: value }, key)
        return true
      }

      const commitBirthday = raw => {
        const value = String(raw || '').trim()
        if (value !== '') {
          if (!/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value)) return false
          const [month, day] = value.split('-').map(Number)
          const date = new Date(Date.UTC(2024, month - 1, day))
          if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return false
        }
        if (value !== (state.birthday || '')) update({ birthday: value }, 'birthday')
        return true
      }

      const title = h('h2', { className: 'dwp-title' }, t('section.title'))
      const subtitle = h('p', { className: 'dwp-subtitle' }, t('section.subtitle'))

      if (state === null) {
        return h('div', { className: 'dwp-page', style: { display: 'contents' } },
          h('style', null, CSS),
          title,
          subtitle,
          error ? h('div', { className: 'dwp-alert', role: 'alert' }, error) : null,
          h('div', { className: 'dwp-group-label' }, t('group.general')),
          h('div', { className: 'dwp-card' }, h('div', { className: 'dwp-loading' }, t('loading'))))
      }

      const aboutRows = ['role', 'design', 'asset', 'license', 'code']
      const scaleOptions = [
        { value: 0.75, label: t('scale.small') },
        { value: 1, label: t('scale.medium') },
        { value: 1.4, label: t('scale.large') },
      ]

      return h('div', { className: 'dwp-page' },
        h('style', null, CSS),
        title,
        subtitle,
        error ? h('div', { className: 'dwp-alert', role: 'alert' }, error) : null,
        h('div', { className: 'dwp-group-label' }, t('group.general')),
        h('div', { className: 'dwp-card' },
          h(SettingRow, {
            title: t('idle.title'),
            desc: t('idle.desc'),
            control: h(Toggle, {
              checked: !!state.idleEnabled,
              disabled: !!busy,
              label: t('idle.title'),
              onChange: value => { update({ idleEnabled: value }, 'idleEnabled') },
            }),
          }),
          h(SettingRow, {
            title: t('lock.title'),
            desc: t('lock.desc'),
            control: h(Toggle, {
              checked: !!state.locked,
              disabled: !!busy,
              label: t('lock.title'),
              onChange: value => { update({ locked: value }, 'locked') },
            }),
          }),
          h(SettingRow, {
            title: t('tray.title'),
            desc: t('tray.desc'),
            control: h(Toggle, {
              checked: state.trayEnabled !== false,
              disabled: !!busy,
              label: t('tray.title'),
              onChange: value => { update({ trayEnabled: value }, 'trayEnabled') },
            }),
          }),
          h(SettingRow, {
            title: t('reset.title'),
            desc: t('reset.desc'),
            last: true,
            control: h('button', {
              type: 'button',
              className: 'dwp-button',
              disabled: !!busy,
              onClick: () => { update({ resetPosition: true }, 'reset') },
            }, t('reset.action')),
          })),
        h('div', { className: 'dwp-group-label' }, t('group.appearance')),
        h('div', { className: 'dwp-card' },
          h(SettingRow, {
            title: t('scale.title'),
            desc: t('scale.desc'),
            control: h(Segmented, {
              label: t('scale.title'),
              options: scaleOptions,
              value: Number(state.scale) || 1,
              disabled: !!busy,
              onChange: value => { update({ scale: value }, 'scale') },
            }),
          }),
          h(SettingRow, {
            title: t('turn.title'),
            desc: t('turn.desc'),
            last: false,
            control: h(Toggle, {
              checked: state.turnOnDrag !== false,
              disabled: !!busy,
              label: t('turn.title'),
              onChange: value => { update({ turnOnDrag: value }, 'turnOnDrag') },
            }),
          }),
          h(SettingRow, {
            title: t('walk.title'),
            desc: t('walk.desc'),
            last: true,
            control: h(Toggle, {
              checked: state.walkEnabled !== false,
              disabled: !!busy,
              label: t('walk.title'),
              onChange: value => { update({ walkEnabled: value }, 'walkEnabled') },
            }),
          })),
        h('div', { className: 'dwp-group-label' }, t('group.interaction')),
        h('div', { className: 'dwp-card' },
          h(SettingRow, {
            title: t('chatter.title'),
            desc: t('chatter.desc'),
            last: false,
            control: h(Toggle, {
              checked: state.chatterEnabled !== false,
              disabled: !!busy,
              label: t('chatter.title'),
              onChange: value => { update({ chatterEnabled: value }, 'chatterEnabled') },
            }),
          }),
          h(SettingRow, {
            title: t('birthday.title'),
            desc: t('birthday.desc'),
            last: true,
            control: h(TextCommitInput, {
              type: 'text',
              value: state.birthday || '',
              placeholder: 'MM-DD',
              label: t('birthday.title'),
              disabled: !!busy,
              onCommit: commitBirthday,
            }),
          })),
        h('p', { className: 'dwp-note' }, t('interaction.note')),
        h('div', { className: 'dwp-group-label' }, t('group.quiet')),
        h('div', { className: 'dwp-card' },
          h(SettingRow, {
            title: t('quiet.title'),
            desc: t('quiet.desc'),
            last: false,
            control: h(Toggle, {
              checked: state.quietHoursEnabled === true,
              disabled: !!busy,
              label: t('quiet.title'),
              onChange: value => { update({ quietHoursEnabled: value }, 'quietHoursEnabled') },
            }),
          }),
          h(SettingRow, {
            title: t('quiet.time.title'),
            desc: t('quiet.time.desc'),
            last: true,
            control: h('div', { className: 'dwp-time-range' },
              h('span', { className: 'dwp-unit' }, t('quiet.start')),
              h(TextCommitInput, {
                type: 'time',
                value: state.quietStart || '22:00',
                label: t('quiet.start'),
                disabled: !!busy,
                onCommit: raw => commitTime('quietStart', raw),
              }),
              h('span', { className: 'dwp-unit' }, t('quiet.end')),
              h(TextCommitInput, {
                type: 'time',
                value: state.quietEnd || '08:00',
                label: t('quiet.end'),
                disabled: !!busy,
                onCommit: raw => commitTime('quietEnd', raw),
              })),
          })),
        h('div', { className: 'dwp-group-label' }, t('group.timers')),
        h('div', { className: 'dwp-card' },
          h(SettingRow, {
            title: t('pomodoro.title'),
            desc: t('pomodoro.desc'),
            last: false,
            control: h(Toggle, {
              checked: state.pomodoroEnabled === true,
              disabled: !!busy,
              label: t('pomodoro.title'),
              onChange: value => { update({ pomodoroEnabled: value }, 'pomodoroEnabled') },
            }),
          }),
          h(SettingRow, {
            title: t('pomodoro.focus.title'),
            desc: t('pomodoro.focus.desc'),
            last: false,
            control: h('div', { className: 'dwp-time-range' },
              h(TextCommitInput, {
                type: 'number',
                value: String(state.pomodoroFocusMinutes ?? 25),
                min: 1,
                max: 180,
                step: 1,
                label: t('pomodoro.focus.title'),
                disabled: !!busy,
                onCommit: raw => commitInteger('pomodoroFocusMinutes', raw, 1, 180),
              }),
              h('span', { className: 'dwp-unit' }, t('unit.minutes'))),
          }),
          h(SettingRow, {
            title: t('pomodoro.break.title'),
            desc: t('pomodoro.break.desc'),
            last: false,
            control: h('div', { className: 'dwp-time-range' },
              h(TextCommitInput, {
                type: 'number',
                value: String(state.pomodoroBreakMinutes ?? 5),
                min: 1,
                max: 60,
                step: 1,
                label: t('pomodoro.break.title'),
                disabled: !!busy,
                onCommit: raw => commitInteger('pomodoroBreakMinutes', raw, 1, 60),
              }),
              h('span', { className: 'dwp-unit' }, t('unit.minutes'))),
          }),
          h(SettingRow, {
            title: t('water.title'),
            desc: t('water.desc'),
            last: false,
            control: h(Toggle, {
              checked: state.waterEnabled === true,
              disabled: !!busy,
              label: t('water.title'),
              onChange: value => { update({ waterEnabled: value }, 'waterEnabled') },
            }),
          }),
          h(SettingRow, {
            title: t('water.interval.title'),
            desc: t('water.interval.desc'),
            last: false,
            control: h('div', { className: 'dwp-time-range' },
              h(TextCommitInput, {
                type: 'number',
                value: String(state.waterIntervalMinutes ?? 45),
                min: 5,
                max: 240,
                step: 1,
                label: t('water.interval.title'),
                disabled: !!busy,
                onCommit: raw => commitInteger('waterIntervalMinutes', raw, 5, 240),
              }),
              h('span', { className: 'dwp-unit' }, t('unit.minutes'))),
          }),
          h(SettingRow, {
            title: t('hourly.title'),
            desc: t('hourly.desc'),
            last: true,
            control: h(Toggle, {
              checked: state.hourlyEnabled === true,
              disabled: !!busy,
              label: t('hourly.title'),
              onChange: value => { update({ hourlyEnabled: value }, 'hourlyEnabled') },
            }),
          })),
        h('p', { className: 'dwp-note' }, t('timer.note')),
        h('div', { className: 'dwp-group-label' }, t('group.dsh')),
        h('div', { className: 'dwp-card' },
          h(SettingRow, {
            title: t('dshStatus.title'),
            desc: t('dshStatus.desc'),
            control: h(Toggle, {
              checked: state.dshStatusEnabled !== false,
              disabled: !!busy,
              label: t('dshStatus.title'),
              onChange: value => { update({ dshStatusEnabled: value }, 'dshStatusEnabled') },
            }),
          }),
          h(SettingRow, {
            title: t('dshNotify.title'),
            desc: t('dshNotify.desc'),
            control: h(Toggle, {
              checked: state.dshNotifyEnabled !== false,
              disabled: !!busy,
              label: t('dshNotify.title'),
              onChange: value => { update({ dshNotifyEnabled: value }, 'dshNotifyEnabled') },
            }),
          }),
          h(SettingRow, {
            title: t('dshSound.title'),
            desc: t('dshSound.desc'),
            control: h(Toggle, {
              checked: state.dshSoundEnabled !== false,
              disabled: !!busy,
              label: t('dshSound.title'),
              onChange: value => { update({ dshSoundEnabled: value }, 'dshSoundEnabled') },
            }),
          }),
          h(SettingRow, {
            title: t('fullscreen.title'),
            desc: t('fullscreen.desc'),
            last: true,
            control: h(Toggle, {
              checked: state.autoHideFullscreen !== false,
              disabled: !!busy,
              label: t('fullscreen.title'),
              onChange: value => { update({ autoHideFullscreen: value }, 'autoHideFullscreen') },
            }),
          })),
        h('p', { className: 'dwp-note' }, t('dsh.note')),
        h('div', { className: 'dwp-group-label' }, t('group.about')),
        h('div', { className: 'dwp-card' },
          ...aboutRows.map(key => h(SettingRow, {
            key,
            title: t(`about.${key}.title`),
            desc: t(`about.${key}.desc`),
            last: false,
            control: h('span', { className: 'dwp-row-value' }, t(`about.${key}.value`)),
          })),
          h(SettingRow, {
            title: t('about.statement.title'),
            desc: t('about.statement.desc'),
            last: true,
          })),
        h('div', { className: 'dwp-actions' },
          h('button', {
            type: 'button',
            className: 'dwp-button',
            onClick: copyCredits,
          }, copied ? t('about.copied') : t('about.copy'))),
        h('p', { className: 'dwp-note' }, t('about.note')))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'whale-pet: dictionaries')

        // A click on a DSH reminder bubble writes a short-lived focus request
        // handled by the Host. Polling stays single-flight and is disposed with
        // the plugin; the actual session navigation uses the public client
        // service, never private DOM.
        ctx.effect(() => {
          let stopped = false
          let timer = 0
          let activeController = null
          let lastCommandId = ''
          const poll = async () => {
            if (stopped) return
            const controller = new AbortController()
            activeController = controller
            const timeout = window.setTimeout(() => controller.abort(), 8000)
            try {
              const response = await fetch('/whale-pet/commands', {
                headers: { accept: 'application/json' },
                cache: 'no-store',
                signal: controller.signal,
              })
              if (response.ok && !stopped) {
                const payload = await response.json()
                const focus = payload && payload.focus
                const age = focus ? Date.now() - Number(focus.at) : -1
                if (focus && typeof focus.id === 'string' && typeof focus.sessionId === 'string'
                  && focus.id !== lastCommandId && Number.isFinite(age) && age >= 0 && age < 15000) {
                  const ui = ctx.get('uiWorkspace')
                  if (ui && typeof ui.openSession === 'function') {
                    lastCommandId = focus.id
                    ui.openSession(focus.sessionId)
                  }
                }
              }
            } catch {
              // The Host may be recomposing the plugin; retry on the next tick.
            } finally {
              window.clearTimeout(timeout)
              if (activeController === controller) activeController = null
              if (!stopped) timer = window.setTimeout(poll, 1500)
            }
          }
          poll()
          return () => {
            stopped = true
            window.clearTimeout(timer)
            if (activeController) {
              try { activeController.abort() } catch (err) { /* already aborted */ }
              activeController = null
            }
          }
        }, 'whale-pet: focus commands')

        const navLabel = () => {
          try {
            const active = ctx.locale.getLocale().active
            return typeof active === 'string' && active.toLowerCase().startsWith('zh') ? zh['nav.label'] : en['nav.label']
          } catch {
            return zh['nav.label']
          }
        }

        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'whale-pet',
          order: 600,
          label: navLabel,
          locale: NS,
        }, WhalePetSettings))

        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: 'whale-pet',
          order: 600,
        }, WhalePetIcon))
      },
    }
  },
})
