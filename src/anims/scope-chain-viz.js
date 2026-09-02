/** scope-chain-viz：作用域链查找。嵌套作用域气球图，点"查找变量"逐层向外找，命中高亮。 */
import { h, cfg, btn, warnBox, escapeHtml } from './engine.js'

const DEFAULT_CHAIN = [
  { name: 'inner() 函数作用域', vars: ['let a = 1'] },
  { name: 'outer() 函数作用域', vars: ['let b = 2'] },
  { name: '全局作用域', vars: ['var x = 10', 'let y = 20'] },
]

function varName(v) {
  const m = /(?:var|let|const|function)\s+([A-Za-z_$][\w$]*)/.exec(v)
  return m ? m[1] : v.split('=')[0].trim()
}

export default function scopeChainViz(el, config) {
  const c = cfg(config, { chain: DEFAULT_CHAIN, lookup: 'x' })
  const chain = (Array.isArray(c.chain) && c.chain.length ? c.chain : DEFAULT_CHAIN).map((layer, i) => ({
    name: (layer && layer.name) || `第 ${i + 1} 层作用域`,
    vars: (layer && Array.isArray(layer.vars) ? layer.vars : []).map(String),
  }))
  if (!chain.length) {
    el.append(warnBox('scope-chain-viz 需要 config.chain 数组'))
    return
  }
  const allVars = [...new Set(chain.flatMap((l) => l.vars.map(varName)))]
  if (!allVars.length) allVars.push('x')
  let lookup = allVars.includes(c.lookup) ? c.lookup : allVars[allVars.length - 1]
  let timers = []

  const nest = h('div', { class: 'sc-nest' })
  const result = h('div', { class: 'bm-formula' })
  const picker = h('select', { class: 'a-select', 'aria-label': '要查找的变量' },
    allVars.map((v) => h('option', { value: v, ...(v === lookup ? { selected: true } : {}) }, v)))

  function drawNest(hitLayer = -1, activeLayer = -1) {
    nest.innerHTML = ''
    let cur = nest
    chain.forEach((layer, i) => {
      const box = h('div', { class: `sc-layer ${i === hitLayer ? 'hit' : ''} ${i === activeLayer ? 'active' : ''}` },
        h('div', { class: 'sc-layer-name' }, `${layer.name}`),
        h('div', { class: 'sc-vars' },
          layer.vars.length
            ? layer.vars.map((v) => `<span class="sc-var ${i === hitLayer && varName(v) === lookup ? 'hit' : ''}">${escapeHtml(v)}</span>`).join('')
            : '<span class="sc-var empty">（这里没有变量）</span>'))
      cur.append(box)
      cur = box
    })
    cur.append(h('div', { class: 'sc-out' }, '再往外没有作用域了 → ReferenceError'))
  }

  function find() {
    clearTimers()
    let delay = 0
    let hit = -1
    for (let i = 0; i < chain.length; i++) {
      const idx = i
      timers.push(setTimeout(() => drawNest(-1, idx), delay))
      delay += 650
      if (chain[i].vars.some((v) => varName(v) === lookup)) {
        hit = i
        timers.push(setTimeout(() => drawNest(idx, idx), delay))
        delay += 100
        break
      }
    }
    timers.push(
      setTimeout(() => {
        drawNest(hit, hit)
        result.innerHTML =
          hit === -1
            ? `查找 <code>${escapeHtml(lookup)}</code>：从最内层一路找到全局都没找到 → <b>ReferenceError</b>`
            : `查找 <code>${escapeHtml(lookup)}</code>：第 1 次查找就在「${escapeHtml(chain[hit].name)}」<b>命中</b>（共走了 ${hit + 1} 层）`
      }, delay)
    )
  }

  function clearTimers() {
    timers.forEach(clearTimeout)
    timers = []
  }

  picker.addEventListener('change', () => { lookup = picker.value; clearTimers(); drawNest(); result.innerHTML = '' })

  el.append(
    h('div', { class: 'anim' },
      h('div', { class: 'lab-controls a-row' },
        h('span', { class: 'sl-label' }, '查找变量'), picker,
        btn('🔍 查找（由内向外）', find, 'primary'),
        btn('↺ 复位', () => { clearTimers(); drawNest(); result.innerHTML = '' })),
      h('p', { class: 'lab-hint' }, '作用域链在函数定义时就确定了：先查自己 → 再查外层 → 最后到全局，命中即停。'),
      nest, result
    )
  )
  drawNest()
}
