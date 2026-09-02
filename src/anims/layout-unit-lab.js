/** layout-unit-lab：rpx/rem/vw 换算实验。拖动屏幕宽度与根字号，实时算出像素值。 */
import { h, cfg, slider } from './engine.js'

export default function layoutUnitLab(el, config) {
  const c = cfg(config, { designWidth: 375, viewport: 375, rootFontSize: 16 })
  const state = {
    designWidth: Math.max(320, Math.min(750, Number(c.designWidth) || 375)),
    viewport: Math.max(280, Math.min(900, Number(c.viewport) || 375)),
    root: Math.max(12, Math.min(24, Number(c.rootFontSize) || 16)),
  }

  const phone = h('div', { class: 'lu-phone', html: '<span class="lu-screen-label"></span>' })
  const table = h('div', { class: 'lu-table' })

  function draw() {
    const px = {
      rem1: state.root,
      rem04: +(0.4 * state.root).toFixed(1),
      vw50: +(state.viewport * 0.5).toFixed(1),
      rpx300: +((state.viewport * 300) / 750).toFixed(1),
    }
    phone.style.width = state.viewport + 'px'
    phone.querySelector('.lu-screen-label').textContent = `手机屏幕宽度 = ${state.viewport}px`
    table.innerHTML = `
      <tr><th>单位</th><th>写法</th><th>换算公式</th><th>实际像素</th></tr>
      <tr><td>rem</td><td>1rem</td><td>= 根字号 html{font-size:${state.root}px}</td><td><b>${px.rem1}px</b></td></tr>
      <tr><td>rem</td><td>0.4rem</td><td>= 0.4 × ${state.root}px</td><td><b>${px.rem04}px</b></td></tr>
      <tr><td>vw</td><td>50vw</td><td>= 50% × 屏宽(${state.viewport}px)</td><td><b>${px.vw50}px</b></td></tr>
      <tr><td>rpx</td><td>300rpx</td><td>= 300/750 × 屏宽(${state.viewport}px)，按 ${state.designWidth} 设计稿换算</td><td><b>${px.rpx300}px</b></td></tr>`
  }

  el.append(
    h('div', { class: 'anim' },
      h('div', { class: 'lab-grid' },
        h('div', { class: 'lab-controls' },
          slider({ label: '屏幕宽度', min: 280, max: 900, step: 5, value: state.viewport, onInput: (v) => { state.viewport = v; draw() }, fmt: (v) => v + 'px' }).el,
          slider({ label: '根字号（rem 基准）', min: 12, max: 24, value: state.root, onInput: (v) => { state.root = v; draw() }, fmt: (v) => v + 'px' }).el,
          h('p', { class: 'lab-hint' }, '把屏幕拉宽：rem 纹丝不动（只认根字号），vw 和 rpx 跟着屏幕等比变大 —— 这正是"等比缩放"和"稳定排版"两种思路的区别。')),
        h('div', { class: 'lab-stage' },
          h('div', { class: 'lu-phone-wrap' }, phone),
          h('table', { class: 'lu-table' }, table))
      )
    )
  )
  draw()
}
