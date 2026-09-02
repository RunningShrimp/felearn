/** vd-diff-viz：虚拟 DOM diff。同类型复用 / 类型不同重建 / key 复用 三个场景逐步 patch。 */
import { h, cfg, btn, escapeHtml } from './engine.js'

const SCENARIOS = [
  {
    name: '✅ 同类型节点 → 复用更新',
    oldTree: '<div class="vd-node" data-k="root"><div class="vd-leaf">旧文本</div></div>',
    newTree: '<div class="vd-node" data-k="root"><div class="vd-leaf new">新文本</div></div>',
    frames: [
      { note: '新树的根还是 div → 同类型！Vue/React 不会销毁它，直接复用这个真实 DOM 节点。', hl: ['root'] },
      { note: '只把变化的部分（文本 "旧文本" → "新文本"）打上 patch，浏览器最小代价完成更新。', hl: ['root'], hlLeaf: true },
    ],
  },
  {
    name: '💥 类型不同 → 销毁重建',
    oldTree: '<div class="vd-node" data-k="root"><div class="vd-leaf">我是 div</div></div>',
    newTree: '<div class="vd-node" data-k="root"><span class="vd-leaf new">变成 span 了</span></div>',
    frames: [
      { note: 'diff 发现同一位置的节点从 div 变成了 span → 类型不同，整棵子树直接扔掉！', hl: [] },
      { note: '重建一个新的 span 挂上去。所以写组件时保持标签/组件类型稳定，能避免大量无谓重建。', hl: ['root'], hlLeaf: true },
    ],
  },
  {
    name: '🔑 列表带 key → 精准复用',
    oldTree: '<div class="vd-node" data-k="root"><div class="vd-leaf" data-k="a">A</div><div class="vd-leaf" data-k="b">B</div><div class="vd-leaf" data-k="c">C</div></div>',
    newTree: '<div class="vd-node" data-k="root"><div class="vd-leaf new" data-k="a">A</div><div class="vd-leaf new" data-k="c">C</div><div class="vd-leaf" data-k="d">D</div></div>',
    frames: [
      { note: 'B 被删掉。没有 key 的话，框架会以为 C 变成了 B、D 变成了 C，全部重打补丁。', hl: ['root'] },
      { note: '有 key（key=a/b/c/d）后，diff 按 key 对号入座：A、C 只是挪了位置被复用，只有 D 是真正新建的。', hl: ['a', 'c'], hlLeaf: true },
    ],
  },
]

export default function vdDiffViz(el, config) {
  cfg(config, {}) // 本组件全部内置默认，config 预留扩展
  const tabs = h('div', { class: 'tb-tabs' })
  const stage = h('div', { class: 'vd-stage' })
  const note = h('div', { class: 'bm-formula' })
  const controls = h('div', { class: 'sp-controls' })
  let frames = [], i = 0, scenario = null

  function renderTree(side, html, hlKeys, hlLeaf) {
    const box = h('div', { class: 'vd-tree' }, h('b', { class: 'vd-side' }, side))
    const tmp = h('div', {}, '')
    tmp.innerHTML = html
    const root = tmp.firstElementChild
    const paint = (node) => {
      const k = node.dataset && node.dataset.k
      if (k && hlKeys.includes(k)) node.classList.add('hl')
      if (hlLeaf && node.classList.contains('vd-leaf') && node.classList.contains('new')) node.classList.add('patched')
      if (hlLeaf && node.classList.contains('vd-leaf') && !node.classList.contains('new') && !node.dataset?.k) node.classList.add('dropped')
      for (const child of node.children) paint(child)
    }
    if (root) { paint(root); box.append(root) }
    return box
  }

  function draw() {
    if (!scenario) return
    const f = frames[Math.min(i, frames.length - 1)]
    stage.innerHTML = ''
    const hl = f.hl || []
    stage.append(renderTree('旧树（prev）', scenario.oldTree, [], false))
    stage.append(h('div', { class: 'vd-arrow' }, 'diff ➜'))
    stage.append(renderTree('新树（next）', scenario.newTree, hl, f.hlLeaf))
    note.innerHTML = `<b>第 ${Math.min(i, frames.length - 1) + 1}/${frames.length} 步</b>　${f.note || ''}`
    prevBtn.disabled = i === 0
    nextBtn.disabled = i >= frames.length - 1
  }

  function pick(k) {
    scenario = SCENARIOS[k]
    frames = scenario.frames
    i = 0
    ;[...tabs.children].forEach((t, ti) => t.classList.toggle('on', ti === k))
    draw()
  }

  SCENARIOS.forEach((s, k) => tabs.append(h('button', { type: 'button', class: 'tb-tab', onclick: () => pick(k) }, s.name)))
  const prevBtn = btn('← 上一步', () => { if (i > 0) { i--; draw() } })
  const nextBtn = btn('下一步 →', () => { if (i < frames.length - 1) { i++; draw() } }, 'primary')
  const replayBtn = btn('↺ 重播', () => { i = 0; draw() })
  controls.append(prevBtn, nextBtn, replayBtn)

  el.append(
    h('div', { class: 'anim' },
      h('p', { class: 'lab-hint' }, '虚拟 DOM 的意义：先在 JS 里比出"哪里变了"，再只动真实 DOM 里变化的那一点点。切场景逐步看。'),
      tabs, stage, note, controls
    )
  )
  pick(0)
  void escapeHtml
}
