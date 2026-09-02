/** proto-chain-viz：原型链查找。沿 __proto__ 逐级向上找属性，命中高亮。 */
import { h, cfg, btn, warnBox, escapeHtml } from './engine.js'

const DEFAULT_CHAIN = [
  { name: 'obj（实例）', props: ['name: "小球"'] },
  { name: 'Object.prototype', props: ['toString', 'hasOwnProperty'] },
  { name: 'null（链的终点）', props: [] },
]

export default function protoChainViz(el, config) {
  const c = cfg(config, { chain: DEFAULT_CHAIN, lookup: 'toString' })
  const chain = (Array.isArray(c.chain) && c.chain.length ? c.chain : DEFAULT_CHAIN).map((n, i) => ({
    name: (n && n.name) || `第 ${i + 1} 环`,
    props: (n && Array.isArray(n.props) ? n.props : []).map(String),
  }))
  if (!chain.length) {
    el.append(warnBox('proto-chain-viz 需要 config.chain 数组'))
    return
  }
  const allProps = [...new Set(chain.flatMap((n) => n.props))]
  if (!allProps.length) allProps.push('toString')
  let lookup = allProps.includes(c.lookup) ? c.lookup : allProps[0]
  let timers = []

  const stackEl = h('div', { class: 'pc-stack' })
  const result = h('div', { class: 'bm-formula' })
  const picker = h('select', { class: 'a-select', 'aria-label': '要查找的属性' },
    allProps.map((p) => h('option', { value: p, ...(p === lookup ? { selected: true } : {}) }, p)))

  function draw(hitIdx = -1, activeIdx = -1) {
    stackEl.innerHTML = ''
    chain.forEach((node, i) => {
      stackEl.append(
        h('div', { class: `pc-node ${i === hitIdx ? 'hit' : ''} ${i === activeIdx ? 'active' : ''}` },
          h('div', { class: 'pc-name' }, node.name),
          node.props.length
            ? h('div', { class: 'pc-props' }, node.props.map((p) => `<span class="pc-prop ${i === hitIdx && p === lookup ? 'hit' : ''}">${escapeHtml(p)}</span>`).join(''))
            : h('div', { class: 'pc-props dim' }, '（没有自有属性）')),
        i < chain.length - 1
          ? h('div', { class: 'pc-arrow', html: '▼ <span class="dim">__proto__</span>' })
          : ''
      )
    })
  }

  function find() {
    clearTimers()
    let delay = 0
    let hit = -1
    for (let i = 0; i < chain.length; i++) {
      const idx = i
      timers.push(setTimeout(() => draw(-1, idx), delay))
      delay += 700
      if (chain[i].props.includes(lookup)) {
        hit = i
        break
      }
    }
    timers.push(
      setTimeout(() => {
        draw(hit, hit)
        result.innerHTML =
          hit === -1
            ? `找 <code>${escapeHtml(lookup)}</code>：整条原型链走到 <b>null</b> 都没有 → 得到 <b>undefined</b>`
            : `找 <code>${escapeHtml(lookup)}</code>：在第 ${hit + 1} 环「${escapeHtml(chain[hit].name)}」上<b>找到</b>并停止向上查找`
      }, delay + 80)
    )
  }
  function clearTimers() {
    timers.forEach(clearTimeout)
    timers = []
  }
  picker.addEventListener('change', () => { lookup = picker.value; clearTimers(); draw(); result.innerHTML = '' })

  el.append(
    h('div', { class: 'anim' },
      h('div', { class: 'lab-controls a-row' },
        h('span', { class: 'sl-label' }, '读取属性'), picker,
        btn('🔍 沿 __proto__ 查找', find, 'primary'),
        btn('↺ 复位', () => { clearTimers(); draw(); result.innerHTML = '' })),
      h('p', { class: 'lab-hint' }, '访问 obj.x 时：先看自己有没有 → 没有就沿 __proto__ 向上 → 直到 null。这就是"继承"的全部秘密。'),
      stackEl, result
    )
  )
  draw()
}
