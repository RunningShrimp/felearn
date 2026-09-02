import { loadGraph, stageOf } from '../api.js'
import { all, stageProgress, topicStatus, dueList, isCompleted } from '../store.js'

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export async function renderMap(outlet) {
  const graph = await loadGraph()
  const topics = graph.topics
  const st = all()
  const total = topics.length
  const done = topics.filter((t) => st.completed[t.id]).length
  const pct = total ? Math.round((done / total) * 100) : 0
  const stages = stageProgress(topics)
  const due = dueList(topics)

  // 继续学习：线性序里第一个未完成的知识点
  const nextId = graph.linearOrder.find((id) => !isCompleted(id)) || graph.linearOrder[0]
  const nextTopic = topics.find((t) => t.id === nextId)

  const stageChips = [...stages.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([sid, s]) => {
      const stage = stageOf(graph, sid)
      const p = s.total ? Math.round((s.done / s.total) * 100) : 0
      return `<a class="stage-chip" href="#/t/${nextTopicInStage(graph, sid) || ''}" style="--c:${stage.color}">
        <span class="sc-dot"></span>阶段${sid} ${escapeHtml(stage.name)}
        <b>${s.done}/${s.total}</b>
        <span class="sc-bar"><i style="width:${p}%"></i></span>
      </a>`
    })
    .join('')

  outlet.innerHTML = `
    <section class="map-head">
      <div class="map-head-main">
        <div class="map-progress-line">
          <div class="map-progress-txt"><b>全站进度</b><span>${done} / ${total} 个知识点（${pct}%）</span></div>
          <div class="big-bar"><i style="width:${pct}%"></i></div>
        </div>
        <div class="stage-chips">${stageChips}</div>
      </div>
      <div class="map-head-side">
        ${nextTopic ? `<a class="continue-btn" href="#/t/${nextTopic.id}">▶ 继续学习：${escapeHtml(nextTopic.title)}</a>` : '<span class="continue-btn done-all">🎉 全部学完！</span>'}
      </div>
    </section>
    <section class="map-canvas-wrap">
      <div class="map-canvas" id="map-canvas"></div>
      <div class="map-legend">
        <span><i class="lg lg-todo"></i>未学</span>
        <span><i class="lg lg-doing"></i>进行中</span>
        <span><i class="lg lg-done"></i>已完成</span>
        <span class="lg-line">— 细线为前置依赖</span>
      </div>
    </section>
    <section class="due-box">
      <h3>📌 今日该复习 <small>${due.length ? `${due.length} 张卡片到期` : '今天没有到期卡片'}</small></h3>
      ${
        due.length
          ? `<ul class="due-list">${due
              .slice(0, 6)
              .map(
                (d) => `<li><span class="due-title">${escapeHtml(d.title)}</span>
                  <span class="due-anchor">${escapeHtml(d.anchor || '')}</span></li>`
              )
              .join('')}</ul>
        <a class="a-btn primary" href="#/review">去复习（${due.length} 张）</a>`
          : '<p class="due-empty">复习队列空空如也。做完知识点页的例题，或到 <a href="#/review">复习页</a> 翻卡后，到期卡片会出现在这里。</p>'
      }
    </section>
  `

  renderSvgMap(document.getElementById('map-canvas'), graph, st)
}

function nextTopicInStage(graph, stage) {
  const t = graph.topics.find((x) => x.stage === stage)
  return t ? t.id : ''
}

function renderSvgMap(host, graph, st) {
  const { width, height, node, stageAnchors } = graph.layout
  const byId = new Map(graph.topics.map((t) => [t.id, t]))
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`)
  svg.setAttribute('width', width)
  svg.setAttribute('height', height)
  svg.classList.add('map-svg')

  // 依赖边
  const defs = document.createElementNS(ns, 'defs')
  defs.innerHTML = `<marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#94a3b8"/></marker>`
  svg.append(defs)
  for (const e of graph.edges) {
    const a = byId.get(e.from)
    const b = byId.get(e.to)
    if (!a || !b) continue
    const line = document.createElementNS(ns, 'line')
    line.setAttribute('x1', a.x)
    line.setAttribute('y1', a.y)
    line.setAttribute('x2', b.x)
    line.setAttribute('y2', b.y)
    line.setAttribute('class', 'map-edge')
    line.setAttribute('marker-end', 'url(#arr)')
    svg.append(line)
  }

  // 阶段标签
  for (const anchor of stageAnchors) {
    const stage = stageOf(graph, anchor.stage)
    const g = document.createElementNS(ns, 'g')
    g.setAttribute('transform', `translate(${anchor.x},${anchor.y})`)
    g.innerHTML = `<rect x="0" y="-22" rx="8" width="${stageLabelWidth(stage)}" height="30" fill="${stage.color}"/>
      <text x="12" y="-2" fill="#fff" font-size="14" font-weight="700">阶段${stage.id} · ${escapeHtml(stage.name)}</text>`
    svg.append(g)
  }

  // 节点
  for (const t of graph.topics) {
    const status = topicStatus(t.id)
    const stage = stageOf(graph, t.stage)
    const g = document.createElementNS(ns, 'g')
    g.setAttribute('class', `map-node st-${status}`)
    g.setAttribute('transform', `translate(${t.x},${t.y})`)
    g.dataset.id = t.id
    const titleLen = [...t.title].length
    const fontSize = titleLen > 15 ? 11 : titleLen > 12 ? 12 : 13
    g.innerHTML = `
      <rect x="${-node.w / 2}" y="${-node.h / 2}" width="${node.w}" height="${node.h}" rx="12"
        fill="${stage.color}" fill-opacity="${status === 'done' ? 0.28 : status === 'doing' ? 0.16 : 0.08}"
        stroke="${stage.color}" stroke-width="${status === 'done' ? 2.5 : 1.5}"/>
      <circle class="mn-dot" cx="${-node.w / 2 + 16}" cy="0" r="5.5" fill="${statusColor(status)}"/>
      <text class="mn-title" x="0" y="-4" font-size="${fontSize}" text-anchor="middle">${escapeHtml(t.title)}</text>
      <text class="mn-sub" x="0" y="16" font-size="10.5" text-anchor="middle">第 ${t.orderHint + 1} 站 · ${statusText(status)}</text>`
    svg.append(g)
  }

  host.innerHTML = ''
  host.append(svg)
  svg.addEventListener('click', (e) => {
    const nodeEl = e.target.closest('g.map-node')
    if (nodeEl && nodeEl.dataset.id) location.hash = `#/t/${nodeEl.dataset.id}`
  })
}

function stageLabelWidth(stage) {
  const len = [...`阶段${stage.id} · ${stage.name}`].length
  return len * 15 + 24
}
function statusColor(s) {
  return s === 'done' ? '#22c55e' : s === 'doing' ? '#f59e0b' : '#94a3b8'
}
function statusText(s) {
  return s === 'done' ? '已完成 ✓' : s === 'doing' ? '进行中' : '未学'
}
