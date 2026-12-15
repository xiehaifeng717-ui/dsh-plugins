window.__ModuleLoader__.load({
  id: '@xiehaifeng717-ui/whale-pet',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'whale-pet'

    const zh = {
      'section.title': '大肥鱼桌宠',
      'section.subtitle': '管理桌宠的基础行为和后续功能入口。',
      'group.general': '桌宠设置',
      'group.upcoming': '接下来的功能',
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
      'upcoming.badge': '即将推出',
      'upcoming.appearance.title': '外观',
      'upcoming.appearance.desc': '尺寸档位 · 三视图切换 · 自动散步',
      'upcoming.interaction.title': '互动',
      'upcoming.interaction.desc': '本地台词扩充 · 番茄钟与提醒 · 勿扰 / 安静时段',
      'upcoming.dsh.title': 'DSH 联动',
      'upcoming.dsh.desc': '工作状态气泡 · 任务完成提醒 · 多会话状态',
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
      'about.statement.title': '声明',
      'about.statement.desc': '非官方同人作品，与 DeepSeek 无关联；不商用、不牟利。',
      'about.note': '完整来源、作者与许可原文见插件目录 assets/character/ATTRIBUTION.md 与 LICENSE-dafeiyu-pet.txt。',
      'nav.label': '大肥鱼桌宠',
    }

    const en = {
      'section.title': 'Whale pet',
      'section.subtitle': 'Manage the pet’s basic behavior and open the door to upcoming features.',
      'group.general': 'Pet settings',
      'group.upcoming': 'Coming next',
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
      'upcoming.badge': 'Coming soon',
      'upcoming.appearance.title': 'Appearance',
      'upcoming.appearance.desc': 'Size presets · three-view turns · automatic walking',
      'upcoming.interaction.title': 'Interaction',
      'upcoming.interaction.desc': 'More local lines · focus timer and reminders · quiet hours',
      'upcoming.dsh.title': 'DSH integration',
      'upcoming.dsh.desc': 'Work-status bubbles · task reminders · multi-session awareness',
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
      'about.statement.title': 'Statement',
      'about.statement.desc': 'Unofficial fan work, not affiliated with DeepSeek; non-commercial only.',
      'about.note': 'Full source, credits and license text: assets/character/ATTRIBUTION.md and LICENSE-dafeiyu-pet.txt in the plugin package.',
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

    function WhalePetSettings(props) {
      const t = typeof props.t === 'function' ? props.t : key => key
      const [state, setState] = React.useState(null)
      const [error, setError] = React.useState('')
      const [busy, setBusy] = React.useState('')
      const alive = React.useRef(true)

      const load = React.useCallback(async () => {
        try {
          const response = await fetch('/whale-pet/settings', { headers: { accept: 'application/json' } })
          if (!response.ok) throw new Error('HTTP ' + response.status)
          const next = await response.json()
          if (alive.current) {
            setState(next)
            setError('')
          }
        } catch (err) {
          if (alive.current) setError(t('load.failed'))
        }
      }, [t])

      React.useEffect(() => {
        alive.current = true
        load()
        const timer = window.setInterval(load, 1500)
        return () => {
          alive.current = false
          window.clearInterval(timer)
        }
      }, [load])

      const update = async (patch, name) => {
        setBusy(name)
        setError('')
        try {
          const response = await fetch('/whale-pet/settings', {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify(patch),
          })
          if (!response.ok) throw new Error('HTTP ' + response.status)
          const next = await response.json()
          if (alive.current) setState(next)
        } catch (err) {
          if (alive.current) setError(t('save.failed'))
        } finally {
          if (alive.current) setBusy('')
        }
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

      const upcoming = [
        { key: 'appearance' },
        { key: 'interaction' },
        { key: 'dsh' },
      ]
      const aboutRows = [
        ['role', null],
        ['design', null],
        ['asset', null],
        ['license', null],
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
              disabled: busy === 'idleEnabled',
              label: t('idle.title'),
              onChange: value => { update({ idleEnabled: value }, 'idleEnabled') },
            }),
          }),
          h(SettingRow, {
            title: t('lock.title'),
            desc: t('lock.desc'),
            control: h(Toggle, {
              checked: !!state.locked,
              disabled: busy === 'locked',
              label: t('lock.title'),
              onChange: value => { update({ locked: value }, 'locked') },
            }),
          }),
          h(SettingRow, {
            title: t('reset.title'),
            desc: t('reset.desc'),
            last: true,
            control: h('button', {
              type: 'button',
              className: 'dwp-button',
              disabled: busy === 'reset',
              onClick: () => { update({ resetPosition: true }, 'reset') },
            }, t('reset.action')),
          })),
        h('div', { className: 'dwp-group-label' }, t('group.upcoming')),
        h('div', { className: 'dwp-card' },
          ...upcoming.map((item, index) => h(SettingRow, {
            key: item.key,
            title: t(`upcoming.${item.key}.title`),
            desc: t(`upcoming.${item.key}.desc`),
            last: index === upcoming.length - 1,
            control: h('span', { className: 'dwp-badge' }, t('upcoming.badge')),
          }))),
        h('div', { className: 'dwp-group-label' }, t('group.about')),
        h('div', { className: 'dwp-card' },
          ...aboutRows.map(([key], index) => h(SettingRow, {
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
        h('p', { className: 'dwp-note' }, t('about.note')))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'whale-pet: dictionaries')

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
