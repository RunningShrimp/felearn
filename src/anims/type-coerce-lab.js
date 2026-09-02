/** type-coerce-lab：== 隐式类型转换，逐步展示 ToNumber/ToPrimitive 转换步骤。 */
import { h, cfg, selectBox, btn, escapeHtml, warnBox } from './engine.js'

const DEFAULT_EXPR = [
  { code: '[] == false', steps: ['[] 是对象 → ToPrimitive([]) 得到空字符串 \'\'', 'false 是布尔 → ToNumber(false) = 0', '\'\' 是字符串 → ToNumber(\'\') = 0', '0 == 0 → true'], result: true },
  { code: "'' == 0", steps: ['空字符串 vs 数字 → 字符串转数字', "ToNumber('') = 0", '0 == 0 → true'], result: true },
  { code: "'1' == true", steps: ['布尔值优先转数字：ToNumber(true) = 1', "ToNumber('1') = 1", '1 == 1 → true'], result: true },
  { code: 'null == undefined', steps: ['特殊规则：null 与 undefined 用 == 比较直接相等，不做任何转换'], result: true },
  { code: 'NaN == NaN', steps: ['NaN 与任何值比较都是 false，包括它自己', '所以结果是 false —— 这也是判断 NaN 要用 Number.isNaN 的原因'], result: false },
  { code: '[] == ![]', steps: ['先算右边：![] → 空数组是真值 → 取反得 false', '[] → ToPrimitive → \'\' → ToNumber = 0', 'false → ToNumber = 0', '0 == 0 → true'], result: true },
]

export default function typeCoerceLab(el, config) {
  const c = cfg(config, { expressions: DEFAULT_EXPR })
  const exprs = (Array.isArray(c.expressions) && c.expressions.length ? c.expressions : DEFAULT_EXPR).filter(
    (x) => x && x.code
  )
  if (!exprs.length) {
    el.append(warnBox('type-coerce-lab 需要 expressions 数组'))
    return
  }

  let current = 0
  let revealed = 0

  const picker = selectBox({
    label: '选择表达式',
    value: exprs[0].code,
    options: exprs.map((x, i) => ({ value: String(i), label: x.code })),
    onChange: (v) => { current = Number(v); revealed = 0; draw() },
  })
  const codeLine = h('div', { class: 'tc-code' })
  const stepList = h('div', { class: 'tc-steps' })
  const resultChip = h('div', { class: 'tc-result', hidden: true })
  const nextBtn = btn('▶ 下一步转换', () => {
    revealed++
    draw()
  }, 'primary')
  const replayBtn = btn('↺ 重来', () => { revealed = 0; draw() })

  function draw() {
    const x = exprs[current]
    const steps = Array.isArray(x.steps) ? x.steps : []
    if (revealed > steps.length) revealed = steps.length
    codeLine.innerHTML = `<code>${escapeHtml(x.code)}</code>`
    stepList.innerHTML = steps
      .map((s, i) => `<div class="tc-step ${i < revealed ? 'on' : ''}"><b>${i + 1}</b> ${escapeHtml(s)}</div>`)
      .join('')
    const doneAll = revealed >= steps.length
    nextBtn.disabled = doneAll
    if (doneAll) {
      const res = Boolean(x.result)
      resultChip.hidden = false
      resultChip.className = `tc-result ${res ? 'true' : 'false'}`
      resultChip.innerHTML = `结果：<b>${escapeHtml(String(res))}</b>${res ? '（== 只比"长得像不像"，所以才有这些反直觉结果；工作中请用 === ）' : ''}`
    } else {
      resultChip.hidden = true
    }
  }

  el.append(
    h('div', { class: 'anim' },
      h('div', { class: 'lab-controls' }, picker.el, h('div', { class: 'a-row' }, nextBtn, replayBtn)),
      h('div', { class: 'lab-stage' }, codeLine, stepList, resultChip)
    )
  )
  draw()
}
