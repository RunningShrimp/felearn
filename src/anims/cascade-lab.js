/** cascade-lab：选择器权重实验。调整 id/class/标签/内联 数量，实时比较两条规则谁生效。 */
import { h, cfg } from './engine.js'

const COLUMNS = [
  { key: 'inline', label: '内联', hint: 'style=""' },
  { key: 'id', label: 'id', hint: '#a' },
  { key: 'cls', label: 'class', hint: '.a' },
  { key: 'tag', label: '标签', hint: 'p' },
]

function specificity(rule) {
  return [rule.inline || 0, rule.id || 0, rule.cls || 0, rule.tag || 0]
}

export default function cascadeLab(el, config) {
  const c = cfg(config, {
    rules: [
      { name: '规则 A（先写的）', inline: 0, id: 0, cls: 1, tag: 1 },
      { name: '规则 B（后写的）', inline: 0, id: 0, cls: 0, tag: 2 },
    ],
  })
  const rules = (Array.isArray(c.rules) && c.rules.length >= 2 ? c.rules.slice(0, 2) : [{}, {}]).map(
    (r, i) => ({
      name: (r && r.name) || `规则 ${i === 0 ? 'A' : 'B'}`,
      inline: Number(r.inline) || 0,
      id: Number(r.id) || 0,
      cls: Number(r.cls) || 0,
      tag: Number(r.tag) || 0,
    })
  )
  const COLORS = ['#ef4444', '#3b82f6']

  const rowsBox = h('div', { class: 'cs-rules' })
  const result = h('div', { class: 'cs-result' })
  const demo = h('div', { class: 'cs-demo' }, '这段文字是谁的颜色？')

  function draw() {
    rowsBox.innerHTML = ''
    rules.forEach((rule, ri) => {
      const row = h('div', { class: 'cs-rule' })
      row.append(h('b', {}, rule.name))
      for (const col of COLUMNS) {
        const stepper = h('div', { class: 'cs-step', title: col.hint })
        const minus = h('button', { type: 'button', class: 'cs-btn', onclick: () => { rule[col.key] = Math.max(0, rule[col.key] - 1); draw() } }, '−')
        const plus = h('button', { type: 'button', class: 'cs-btn', onclick: () => { rule[col.key] = Math.min(3, rule[col.key] + 1); draw() } }, '+')
        stepper.append(minus, h('span', { class: 'cs-n' }, String(rule[col.key])), plus, h('i', { class: 'cs-col' }, col.label))
        row.append(stepper)
      }
      row.style.setProperty('--c', COLORS[ri])
      rowsBox.append(row)
    })
    const sa = specificity(rules[0])
    const sb = specificity(rules[1])
    let winner = -1 // -1 平 → 后者胜（源顺序）
    for (let k = 0; k < 4; k++) {
      if (sa[k] !== sb[k]) { winner = sa[k] > sb[k] ? 0 : 1; break }
    }
    const wi = winner === -1 ? 1 : winner
    const fmt = (s) => `内联${s[0]} / id:${s[1]} / class:${s[2]} / 标签:${s[3]}`
    result.innerHTML =
      `<div class="cs-line">规则 A：${fmt(sa)}</div>` +
      `<div class="cs-line">规则 B：${fmt(sb)}</div>` +
      `<div class="cs-winner" style="--c:${COLORS[wi]}">🏆 生效的是 ${wi === 0 ? '规则 A' : '规则 B'}${winner === -1 ? '（权重相同，后写的覆盖先写的）' : `（${COLUMNS.find((_, k) => sa[k] !== sb[k])?.label || ''} 更强）`}</div>`
    demo.style.color = COLORS[wi]
    demo.style.borderColor = COLORS[wi]
  }

  el.append(
    h('div', { class: 'anim' },
      h('div', { class: 'lab-hint' }, '点 +/− 给两条规则加或减选择器，观察权重（内联 > id > class > 标签）如何决出胜负。'),
      rowsBox, result, demo
    )
  )
  draw()
}
