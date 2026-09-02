/** this-binding-viz：this 指向演示。默认/隐式/显式/new 四种调用方式切换。 */
import { h, cfg, btn, warnBox, escapeHtml } from './engine.js'

const DEFAULT_CASES = [
  {
    name: '默认绑定',
    code: 'function show() {\n  console.log(this) // ?\n}\nshow()  // 直接调用',
    pointsTo: 'window（严格模式下是 undefined）',
    note: '函数被"光杆"调用，没有任何前缀 —— 非严格模式 this 指向 window。',
  },
  {
    name: '隐式绑定',
    code: 'const obj = {\n  name: "我是 obj",\n  show() { console.log(this.name) }\n}\nobj.show()  // 谁点出来的？',
    pointsTo: 'obj（点号左边那个对象）',
    note: '口诀：谁调用指向谁。看"调用那一刻"点号左边是谁。',
  },
  {
    name: '显式绑定',
    code: 'function show() {\n  console.log(this)\n}\nshow.call({ name: "call 传进来的" })\n// apply / bind 同理',
    pointsTo: 'call/apply/bind 的第一个参数',
    note: '不猜了，直接把 this 作为参数塞进去，优先级高于隐式绑定。',
  },
  {
    name: 'new 绑定',
    code: 'function Person(name) {\n  this.name = name  // this 是？\n}\nconst p = new Person("小明")',
    pointsTo: 'new 刚刚创建出来的新实例',
    note: 'new 做了四件事，其中一件就是把 this 指向全新的空对象，优先级最高。',
  },
]

export default function thisBindingViz(el, config) {
  const c = cfg(config, { cases: DEFAULT_CASES })
  const cases = (Array.isArray(c.cases) && c.cases.length ? c.cases : DEFAULT_CASES).filter(
    (x) => x && x.name
  )
  if (!cases.length) {
    el.append(warnBox('this-binding-viz 需要 config.cases 数组'))
    return
  }
  let current = 0
  const tabs = h('div', { class: 'tb-tabs' })
  const codeBox = h('pre', { class: 'tb-code' })
  const arrowBox = h('div', { class: 'tb-arrow' })
  const noteBox = h('div', { class: 'bm-formula' })

  function draw() {
    const kase = cases[current]
    tabs.innerHTML = ''
    cases.forEach((k, i) => {
      const t = h('button', { type: 'button', class: `tb-tab ${i === current ? 'on' : ''}`, onclick: () => { current = i; draw() } }, k.name)
      tabs.append(t)
    })
    codeBox.classList.remove('flash')
    void codeBox.offsetWidth
    codeBox.classList.add('flash')
    codeBox.textContent = kase.code || ''
    arrowBox.innerHTML =
      `<span class="tb-this">this</span> <span class="tb-arrow-line">➜➜➜</span> <span class="tb-target">${escapeHtml(kase.pointsTo || '?')}</span>`
    noteBox.innerHTML = `<span class="dim">${escapeHtml(kase.note || '')}</span>`
  }

  el.append(
    h('div', { class: 'anim' },
      h('p', { class: 'lab-hint' }, '切换四种调用方式，看同一个 this 分别被绑到谁身上（优先级：new > 显式 > 隐式 > 默认）。'),
      tabs, codeBox, arrowBox, noteBox
    )
  )
  draw()
}
