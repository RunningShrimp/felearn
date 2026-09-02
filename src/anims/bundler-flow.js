/** bundler-flow：打包流程。入口 → 解析依赖 → 模块图 → 合并 chunk → 产物，逐步演示。 */
import { h, cfg, btn } from './engine.js'

const DEFAULT_MODULES = [
  { name: 'main.js', deps: ['math.js', 'ui.js'] },
  { name: 'math.js', deps: ['format.js'] },
  { name: 'ui.js', deps: ['format.js'] },
  { name: 'format.js', deps: [] },
]

const STEPS = [
  { title: '找到入口', html: '从配置里的 <code>entry</code>（默认 main.js）开始，它是依赖分析的第一站。' },
  { title: '解析：把代码变成 AST', html: '逐个读取模块文件，用解析器把字符串代码变成抽象语法树（AST），这样才能"看懂" import 了谁。' },
  { title: '构建模块依赖图', html: '从入口递归收集所有 import，画出完整依赖图（下图连线）。' },
  { title: '合并成一个 chunk', html: '把所有模块包进一个立即执行函数里，每个模块拿到独立 id，用 <code>__webpack_require__</code> 式的模块表互相引用。' },
  { title: '输出产物 bundle.js', html: '写入最终文件：体积、混淆、按需拆分（code splitting）都在这一步决定。浏览器从此只需加载少量文件。' },
]

export default function bundlerFlow(el, config) {
  const c = cfg(config, { entry: 'main.js', modules: DEFAULT_MODULES })
  const modules = Array.isArray(c.modules) && c.modules.length ? c.modules : DEFAULT_MODULES
  const names = modules.map((m) => m.name)
  const entry = names.includes(c.entry) ? c.entry : names[0]

  // 深度分层布局
  const depth = new Map([[entry, 0]])
  const queue = [entry]
  while (queue.length) {
    const cur = queue.shift()
    const m = modules.find((x) => x.name === cur)
    for (const d of (m && m.deps) || []) {
      if (names.includes(d) && !depth.has(d)) {
        depth.set(d, depth.get(cur) + 1)
        queue.push(d)
      }
    }
  }
  const layers = new Map()
  for (const [name, d] of depth) {
    if (!layers.has(d)) layers.set(d, [])
    layers.get(d).push(name)
  }
  const pos = new Map()
  const COL_W = 150, ROW_H = 56
  let maxRows = 1
  for (const [d, list] of layers) {
    maxRows = Math.max(maxRows, list.length)
    list.forEach((name, i) => pos.set(name, { x: 90 + d * COL_W, y: 40 + i * ROW_H }))
  }
  const W = 90 + (layers.size - 1) * COL_W + 140
  const H = 60 + maxRows * ROW_H

  const graphBox = h('div', { class: 'bf-graph' })
  const note = h('div', { class: 'bm-formula' })
  const chunkBox = h('div', { class: 'bf-chunk', hidden: true })

  function svg() {
    let edges = ''
    for (const m of modules) {
      for (const d of m.deps || []) {
        if (!pos.has(d)) continue
        edges += `<line class="bf-edge" x1="${pos.get(m.name).x + 60}" y1="${pos.get(m.name).y + 16}" x2="${pos.get(d).x}" y2="${pos.get(d).y + 16}"><title>${m.name} → ${d}</title></line>`
      }
    }
    const nodes = modules
      .map((m) => {
        const p = pos.get(m.name)
        return `<g class="bf-node ${m.name === entry ? 'entry' : ''}" data-name="${m.name}"><rect width="120" height="32" rx="8"/><text x="60" y="21" text-anchor="middle">${m.name}</text></g>`
      })
      .join('')
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px">${edges}${nodes}</svg>`
  }

  function highlight(stepIdx) {
    graphBox.innerHTML = svg()
    const svgEl = graphBox.querySelector('svg')
    const nodes = [...svgEl.querySelectorAll('.bf-node')]
    const edges = [...svgEl.querySelectorAll('.bf-edge')]
    if (stepIdx === 0) {
      nodes.forEach((n) => n.classList.toggle('hl', n.dataset.name === entry))
    } else if (stepIdx === 1) {
      nodes.forEach((n) => n.classList.add('scan'))
    } else if (stepIdx === 2) {
      nodes.forEach((n) => n.classList.add('hl'))
      edges.forEach((e) => e.classList.add('hl'))
      chunkBox.hidden = true
    } else {
      nodes.forEach((n) => n.classList.add('merge'))
      chunkBox.hidden = stepIdx !== 3 && stepIdx !== 4
      if (stepIdx === 4) {
        note.innerHTML += `<br><code>bundle.js · ${(modules.length * 3 + 12)}KB · 模块表：{0: main, 1: math, 2: ui, 3: format}</code>`
      }
    }
  }

  const player = h('div', { class: 'anim' })
  const stepsBox = h('div', { class: 'sp-head' })
  const controls = h('div', { class: 'sp-controls' })
  let i = 0
  function draw() {
    stepsBox.innerHTML = `<b>${i + 1}/${STEPS.length}</b> ${STEPS[i].title}`
    note.innerHTML = STEPS[i].html
    highlight(i)
    prevBtn.disabled = i === 0
    nextBtn.disabled = i === STEPS.length - 1
  }
  const prevBtn = btn('← 上一步', () => { if (i > 0) { i--; draw() } })
  const nextBtn = btn('下一步 →', () => { if (i < STEPS.length - 1) { i++; draw() } }, 'primary')
  const replayBtn = btn('↺ 重播', () => { i = 0; draw() })
  controls.append(prevBtn, nextBtn, replayBtn)

  graphBox.append(chunkBox)
  player.append(
    h('p', { class: 'lab-hint' }, '打包器做的事一句话：看懂每个文件 import 了谁 → 织成依赖网 → 缝成一两个浏览器能直接跑的文件。逐步看它怎么做。'),
    stepsBox, graphBox, chunkBox, note, controls
  )
  el.append(player)
  draw()
}
