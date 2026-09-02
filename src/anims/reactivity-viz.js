/** reactivity-viz：响应式依赖收集。读取属性→收集依赖，修改属性→触发更新（Vue 风格）。 */
import { h, cfg, escapeHtml } from './engine.js'

export default function reactivityViz(el, config) {
  const c = cfg(config, { state: { count: 0, message: 'hello' } })
  const initState = c.state && typeof c.state === 'object' && !Array.isArray(c.state) ? c.state : { count: 0 }
  const deps = new Map() // prop -> Set(depName)
  let timers = []

  const table = h('div', { class: 'rv-table' })
  const depPanel = h('div', { class: 'rv-deps' })
  const log = h('div', { class: 'el-console' }, '<div class="el-log dim">（先点「读取」，再点「修改」看会怎样）</div>')

  function renderDeps(flashProp) {
    depPanel.innerHTML = '<b>依赖仓库（谁用到了谁）</b>'
    if (!deps.size) {
      depPanel.append(h('div', { class: 'dim' }, '（空：还没人读取过属性）'))
      return
    }
    for (const [prop, set] of deps) {
      depPanel.append(
        h('div', { class: `rv-dep ${prop === flashProp ? 'flash' : ''}` },
          `<code>${escapeHtml(prop)}</code> ⟶ { ${[...set].map(escapeHtml).join(', ')} }`)
      )
    }
  }

  function renderTable() {
    table.innerHTML = ''
    for (const prop of Object.keys(initState)) {
      const val = h('code', { class: 'rv-val' }, String(initState[prop]))
      table.append(
        h('div', { class: 'rv-row' },
          h('span', { class: 'rv-prop' }, prop), val,
          h('button', {
            type: 'button', class: 'a-btn', onclick: () => {
              if (!deps.has(prop)) deps.set(prop, new Set())
              deps.get(prop).add('renderView()')
              log.innerHTML += `<div class="el-log">📖 读取 <code>${escapeHtml(prop)}</code> → 收集依赖：renderView() 记入依赖仓库</div>`
              renderDeps(prop)
            },
          }, '📖 读取'),
          h('button', {
            type: 'button', class: 'a-btn primary', onclick: () => {
              initState[prop] = typeof initState[prop] === 'number' ? initState[prop] + 1 : initState[prop] + '!'
              log.innerHTML += `<div class="el-log update">✏️ 修改 <code>${escapeHtml(prop)}</code> → 通知依赖仓库里的 renderView() → <b>视图自动更新！</b></div>`
              renderTable()
              const badge = h('span', { class: 'rv-badge' }, '⚡ 触发更新')
              table.append(badge)
              timers.push(setTimeout(() => badge.remove(), 1400))
            },
          }, '✏️ 修改'))
      )
    }
  }

  el.append(
    h('div', { class: 'anim' },
      h('p', { class: 'lab-hint' }, '这就是 Vue 响应式的核心循环：<b>读取时收集依赖 → 修改时触发更新</b>。先读后改，顺序试一次。'),
      h('div', { class: 'rv-grid' }, h('div', {}, h('b', {}, '状态 data'), table), depPanel),
      log
    )
  )
  renderTable()
  renderDeps()
  void timers
}
