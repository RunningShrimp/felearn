/** flex-lab：Flex 属性实验台。下拉+滑块实时重排容器内的盒子。 */
import { h, cfg, slider, selectBox } from './engine.js'

export default function flexLab(el, config) {
  const c = cfg(config, {
    direction: 'row',
    justify: 'flex-start',
    align: 'stretch',
    wrap: 'nowrap',
    gap: 8,
    count: 4,
  })
  const state = {
    direction: ['row', 'column'].includes(c.direction) ? c.direction : 'row',
    justify: c.justify,
    align: c.align,
    wrap: c.wrap === 'wrap' ? 'wrap' : 'nowrap',
    gap: c.gap,
    count: Math.min(10, Math.max(1, c.count)),
  }

  const box = h('div', { class: 'fx-box' })
  const code = h('div', { class: 'bm-formula' })

  function draw() {
    box.style.flexDirection = state.direction
    box.style.justifyContent = state.justify
    box.style.alignItems = state.align
    box.style.flexWrap = state.wrap
    box.style.gap = state.gap + 'px'
    box.innerHTML = ''
    for (let i = 1; i <= state.count; i++) {
      box.append(h('div', { class: 'fx-item' }, String(i)))
    }
    code.innerHTML =
      `<code>display:flex; flex-direction:${state.direction}; justify-content:${state.justify}; align-items:${state.align}; flex-wrap:${state.wrap}; gap:${state.gap}px;</code>`
  }

  el.append(
    h('div', { class: 'anim' },
      h('div', { class: 'lab-grid' },
        h('div', { class: 'lab-controls' },
          selectBox({ label: 'flex-direction', value: state.direction, options: [
            { value: 'row', label: 'row（横向）' }, { value: 'column', label: 'column（纵向）' },
          ], onChange: (v) => { state.direction = v; draw() } }).el,
          selectBox({ label: 'justify-content（主轴）', value: state.justify, options: [
            { value: 'flex-start', label: 'flex-start' }, { value: 'center', label: 'center' },
            { value: 'flex-end', label: 'flex-end' }, { value: 'space-between', label: 'space-between' },
            { value: 'space-around', label: 'space-around' }, { value: 'space-evenly', label: 'space-evenly' },
          ], onChange: (v) => { state.justify = v; draw() } }).el,
          selectBox({ label: 'align-items（交叉轴）', value: state.align, options: [
            { value: 'stretch', label: 'stretch（拉伸）' }, { value: 'flex-start', label: 'flex-start' },
            { value: 'center', label: 'center' }, { value: 'flex-end', label: 'flex-end' }, { value: 'baseline', label: 'baseline' },
          ], onChange: (v) => { state.align = v; draw() } }).el,
          selectBox({ label: 'flex-wrap', value: state.wrap, options: [
            { value: 'nowrap', label: 'nowrap（不换行）' }, { value: 'wrap', label: 'wrap（换行）' },
          ], onChange: (v) => { state.wrap = v; draw() } }).el,
          slider({ label: 'gap 间距', min: 0, max: 40, value: state.gap, onInput: (v) => { state.gap = v; draw() }, fmt: (v) => v + 'px' }).el,
          slider({ label: '子项数量', min: 1, max: 10, value: state.count, onInput: (v) => { state.count = v; draw() }, fmt: (v) => String(v) }).el
        ),
        h('div', { class: 'lab-stage' }, box, code)
      )
    )
  )
  draw()
}
