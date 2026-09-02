/** render-pipeline：浏览器渲染流水线。切换"首次渲染/只改颜色/改尺寸"看回流重绘路径。 */
import { h, cfg, btn } from './engine.js'

const DEFAULT_STAGES = ['HTML → DOM 树', 'CSS → CSSOM 树', '合成渲染树', 'Layout 布局计算', 'Paint 绘制', 'Composite 合成']

const SCENARIOS = [
  {
    name: '🚀 首次加载',
    // 每一步：哪些阶段点亮（索引），说明
    frames: [
      { on: [0], note: '逐字节解析 HTML，构建 DOM 树（节点=标签）。遇到 CSS 不阻塞 DOM 解析。' },
      { on: [0, 1], note: '解析 CSS，构建 CSSOM 树（节点=样式规则）。' },
      { on: [0, 1, 2], note: 'DOM + CSSOM 合成渲染树：只包含"可见"节点（head、display:none 不在内）。' },
      { on: [0, 1, 2, 3], note: 'Layout 回流：算出每个节点在屏幕上的确切位置和大小。' },
      { on: [0, 1, 2, 3, 4], note: 'Paint 绘制：把节点画成图层上的像素（填充颜色、文字、阴影）。' },
      { on: [0, 1, 2, 3, 4, 5], note: 'Composite 合成：GPU 把各图层合并输出到屏幕。首屏完成！' },
    ],
  },
  {
    name: '🎨 只改颜色（重绘）',
    frames: [
      { on: [4, 5], kind: 'repaint', note: '改 color/background 不影响几何 → 跳过 Layout，只重新 Paint + Composite，代价小。' },
    ],
  },
  {
    name: '📏 改尺寸（回流）',
    frames: [
      { on: [3, 4, 5], kind: 'reflow', note: '改 width/font-size 改变几何 → 从 Layout 开始整条重来，代价大！改一个元素可能牵连整棵树。' },
    ],
  },
]

export default function renderPipeline(el, config) {
  const c = cfg(config, { stages: DEFAULT_STAGES })
  const stages = Array.isArray(c.stages) && c.stages.length === DEFAULT_STAGES.length ? c.stages : DEFAULT_STAGES

  const row = h('div', { class: 'rp-row' })
  const note = h('div', { class: 'bm-formula' })
  const tabs = h('div', { class: 'tb-tabs' })
  const controls = h('div', { class: 'sp-controls' })
  let frames = []
  let i = 0

  function drawRow(onIdx, kind) {
    row.innerHTML = ''
    stages.forEach((s, idx) => {
      const on = onIdx.includes(idx)
      row.append(
        h('div', { class: `rp-stage ${on ? (kind === 'reflow' ? 'reflow' : 'on') : 'off'}` },
          h('span', { class: 'rp-idx' }, String(idx + 1)),
          s),
        idx < stages.length - 1 ? h('div', { class: 'rp-arrow' }, '➜') : ''
      )
    })
  }

  function drawFrame() {
    const f = frames[Math.min(i, frames.length - 1)]
    if (!f) return
    drawRow(f.on || [], f.kind)
    note.innerHTML = `<b>第 ${Math.min(i, frames.length - 1) + 1}/${frames.length} 步</b>　${f.note || ''}`
    prevBtn.disabled = i === 0
    nextBtn.disabled = i >= frames.length - 1
  }

  function pick(k) {
    frames = SCENARIOS[k].frames
    i = 0
    ;[...tabs.children].forEach((t, ti) => t.classList.toggle('on', ti === k))
    drawFrame()
  }

  SCENARIOS.forEach((s, k) => tabs.append(h('button', { type: 'button', class: 'tb-tab', onclick: () => pick(k) }, s.name)))
  const prevBtn = btn('← 上一步', () => { if (i > 0) { i--; drawFrame() } })
  const nextBtn = btn('下一步 →', () => { if (i < frames.length - 1) { i++; drawFrame() } }, 'primary')
  const replayBtn = btn('↺ 重播', () => { i = 0; drawFrame() })
  controls.append(prevBtn, nextBtn, replayBtn)

  el.append(
    h('div', { class: 'anim' },
      h('p', { class: 'lab-hint' }, '选一个场景，逐步看浏览器走哪些流水线阶段——红色路径越短，页面越流畅。'),
      tabs, row, note, controls
    )
  )
  pick(0)
}
