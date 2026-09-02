/**
 * 动画组件公共引擎：DOM 构建、配置合并兜底、滑块/下拉、步骤播放器、提示框。
 * 所有组件约定：component(container, config) 直接渲染，内部自行兜底，不向外抛错。
 */

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue
    if (k === 'class') el.className = v
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v)
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v)
    else if (k === 'html') el.innerHTML = v
    else if (v === true) el.setAttribute(k, '')
    else el.setAttribute(k, v)
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue
    el.append(c.nodeType ? c : document.createTextNode(String(c)))
  }
  return el
}

/** 宽容的 config 合并：以 defaults 的类型为基准，非法值一律回退默认 */
export function cfg(config, defaults) {
  const out = { ...defaults }
  if (!config || typeof config !== 'object' || Array.isArray(config)) return out
  for (const [k, v] of Object.entries(config)) {
    if (v === undefined || v === null) continue
    const d = defaults[k]
    if (d === undefined || d === null) {
      out[k] = v
      continue
    }
    if (Array.isArray(d)) {
      if (Array.isArray(v)) out[k] = v
    } else if (typeof d === 'number') {
      const n = Number(v)
      if (Number.isFinite(n)) out[k] = n
    } else if (typeof d === 'boolean') {
      out[k] = Boolean(v)
    } else if (typeof d === 'string') {
      out[k] = String(v)
    } else {
      out[k] = v
    }
  }
  return out
}

export const btn = (label, onClick, cls = '') =>
  h('button', { class: `a-btn ${cls}`.trim(), type: 'button', onclick: onClick }, label)

export function slider({ label, min, max, step = 1, value, onInput, fmt }) {
  const val = h('span', { class: 'sl-val' }, (fmt || ((v) => v))(value))
  const input = h('input', {
    class: 'a-range',
    type: 'range',
    min,
    max,
    step,
    value,
    'aria-label': label,
    oninput: (e) => {
      const n = Number(e.target.value)
      val.textContent = (fmt || ((v) => v))(n)
      onInput(n)
    },
  })
  return { el: h('label', { class: 'a-slider' }, h('span', { class: 'sl-label' }, label), input, val), input, setVal: val }
}

export function selectBox({ label, value, options, onChange }) {
  const sel = h('select', { class: 'a-select', 'aria-label': label, onchange: (e) => onChange(e.target.value) })
  for (const opt of options) {
    const o = h('option', { value: opt.value }, opt.label)
    if (String(opt.value) === String(value)) o.selected = true
    sel.append(o)
  }
  return { el: h('label', { class: 'a-select-wrap' }, h('span', { class: 'sl-label' }, label), sel), select: sel }
}

export const warnBox = (msg) => h('div', { class: 'anim-warn' }, `⚠️ ${msg}`)

/**
 * 通用步骤播放器。
 * steps: [{ title, html, note }]
 * opts.render(step, i, bodyEl) 可在每步追加自定义渲染；返回 cleanup 函数可选。
 */
export function stepPlayer(host, steps, opts = {}) {
  let i = 0
  let cleanup = null
  const head = h('div', { class: 'sp-head' })
  const body = h('div', { class: 'sp-body' })
  const note = h('div', { class: 'sp-note' })
  const dots = h('div', { class: 'sp-dots' })
  const controls = h('div', { class: 'sp-controls' })
  const prev = btn('← 上一步', () => go(i - 1))
  const next = btn('下一步 →', () => go(i + 1), 'primary')
  const replay = btn('↺ 重播', () => go(0))
  controls.append(prev, next, replay)

  function go(n) {
    if (n < 0 || n >= steps.length) return
    if (typeof cleanup === 'function') cleanup()
    i = n
    const s = steps[i] || {}
    head.innerHTML = `<b>${i + 1}/${steps.length}</b> ${s.title || ''}`
    body.innerHTML = s.html || ''
    note.innerHTML = s.note || ''
    dots.innerHTML = steps
      .map((_, k) => `<i class="${k === i ? 'on' : ''}${k < i ? 'past' : ''}"></i>`)
      .join('')
    prev.disabled = i === 0
    next.disabled = i === steps.length - 1
    cleanup = opts.render ? opts.render(s, i, body) : null
  }
  host.append(head, body, note, dots, controls)
  go(0)
  return { go, next: () => go(i + 1), get index() { return i } }
}

/** 简单洗牌（返回副本） */
export function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export const escapeHtml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
