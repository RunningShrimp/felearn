/** position-lab：定位演示。切换 static/relative/absolute/fixed/sticky，滑块/拖动看行为差异。 */
import { h, cfg, slider, selectBox, warnBox } from './engine.js'

export default function positionLab(el, config) {
  const c = cfg(config, { mode: 'relative', top: 24, left: 24 })
  const state = {
    mode: ['static', 'relative', 'absolute', 'fixed', 'sticky'].includes(c.mode) ? c.mode : 'relative',
    top: c.top, left: c.left,
  }
  const NOTES = {
    static: 'static：默认值，top/left 无效，元素按文档流排列。',
    relative: 'relative：仍在文档流占位，top/left 让它相对「自己原来的位置」偏移。',
    absolute: 'absolute：脱离文档流，相对最近的非 static 祖先（这里是虚线舞台）定位。',
    fixed: 'fixed：脱离文档流，相对浏览器视口定位——滚动页面它也不动（试试滚动本页）。',
    sticky: 'sticky：像 relative 一样占位，但滚到阈值内会「粘」在容器顶部（在右侧滚动区里滚一滚）。',
  }

  const scroll = h('div', { class: 'ps-scroll' })
  const stage = h('div', { class: 'ps-stage' }, scroll)
  const item = h('div', { class: 'ps-item', html: '小方块' })
  const tip = h('div', { class: 'bm-formula' })
  const slTop = slider({ label: 'top', min: 0, max: 260, step: 2, value: state.top, onInput: (v) => { state.top = v; place() }, fmt: (v) => v + 'px' })
  const slLeft = slider({ label: 'left', min: 0, max: 260, step: 2, value: state.left, onInput: (v) => { state.left = v; place() }, fmt: (v) => v + 'px' })

  function place() {
    item.className = 'ps-item mode-' + state.mode
    item.style.top = state.mode === 'static' ? '' : state.top + 'px'
    item.style.left = state.mode === 'static' ? '' : state.left + 'px'
    tip.innerHTML = `<code>position: ${state.mode};${state.mode === 'static' ? '' : ` top:${state.top}px; left:${state.left}px;`}</code><br><span class="dim">${NOTES[state.mode]}</span>`
  }

  const modeSel = selectBox({
    label: 'position',
    value: state.mode,
    options: ['static', 'relative', 'absolute', 'fixed', 'sticky'].map((m) => ({ value: m, label: m })),
    onChange: (v) => { state.mode = v; place() },
  })

  // 拖动（用指针事件同步到滑块）
  let dragging = false
  item.addEventListener('pointerdown', (e) => {
    if (state.mode === 'static') return
    dragging = true
    item.setPointerCapture(e.pointerId)
  })
  item.addEventListener('pointermove', (e) => {
    if (!dragging) return
    const rect = (state.mode === 'fixed' ? document.body : stage).getBoundingClientRect()
    state.left = Math.round(Math.max(0, Math.min(260, e.clientX - rect.left)))
    state.top = Math.round(Math.max(0, Math.min(260, e.clientY - rect.top - (state.mode === 'fixed' ? 0 : scroll.scrollTop))))
    slTop.input.value = state.top
    slLeft.input.value = state.left
    slTop.setVal.textContent = state.top + 'px'
    slLeft.setVal.textContent = state.left + 'px'
    place()
  })
  item.addEventListener('pointerup', () => { dragging = false })

  scroll.innerHTML = `<p class="ps-fill">↓ 滚动区域（sticky/fixed 演示用）</p>`.repeat(1) + '<div style="height:520px"></div>'
  scroll.append(item)

  el.append(
    h('div', { class: 'anim' },
      h('div', { class: 'lab-grid' },
        h('div', { class: 'lab-controls' }, modeSel.el, slTop.el, slLeft.el,
          h('p', { class: 'lab-hint' }, '小方块可以拖动（static 除外）。切到 fixed 后请滚动整个页面，体会它"钉在视口上"。')),
        h('div', { class: 'lab-stage' }, stage, tip)
      )
    )
  )
  place()
  void warnBox
}
