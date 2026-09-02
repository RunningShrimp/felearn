import { loadGraph, loadTopic, stageOf } from '../api.js'
import { isCompleted, setCompleted } from '../store.js'
import { mountAnims } from '../anims/index.js'
import { mountQuiz } from '../quiz.js'

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export async function renderTopic(outlet, id) {
  const graph = await loadGraph()
  const meta = graph.topics.find((t) => t.id === id)
  if (!meta) {
    outlet.innerHTML = `<div class="empty-box">没有找到知识点「${escapeHtml(id)}」。<a href="#/">返回学习地图</a></div>`
    return
  }
  const data = await loadTopic(id)
  if (!data) {
    outlet.innerHTML = `<div class="empty-box">「${escapeHtml(meta.title)}」的内容还没写好（data/topics/${escapeHtml(id)}.json 不存在）。<a href="#/">返回学习地图</a></div>`
    return
  }

  const stage = stageOf(graph, meta.stage)
  const lin = graph.linearOrder
  const i = lin.indexOf(id)
  const prevId = i > 0 ? lin[i - 1] : null
  const nextId = i < lin.length - 1 ? lin[i + 1] : null
  const prev = prevId ? graph.topics.find((t) => t.id === prevId) : null
  const next = nextId ? graph.topics.find((t) => t.id === nextId) : null

  outlet.innerHTML = `
    <nav class="crumbs">
      <a href="#/">🗺 学习地图</a><span class="crumb-sep">›</span>
      <span class="stage-chip small" style="--c:${stage.color}">阶段${stage.id} · ${escapeHtml(stage.name)}</span>
      <span class="crumb-sep">›</span><span>${escapeHtml(meta.title)}</span>
    </nav>
    <article class="topic-doc" id="topic-doc">${data.html}</article>
    <div class="topic-foot">
      <div class="topic-nav">
        ${prev ? `<a class="tnav prev" href="#/t/${prev.id}">← 上一篇：${escapeHtml(prev.title)}</a>` : '<span></span>'}
        <button id="mark-done" class="a-btn ${isCompleted(id) ? 'ghost' : 'primary'}" type="button">
          ${isCompleted(id) ? '✓ 已标记学完（点击取消）' : '标记已学完'}
        </button>
        ${next ? `<a class="tnav next" href="#/t/${next.id}">下一篇：${escapeHtml(next.title)} →</a>` : '<span></span>'}
      </div>
    </div>
  `

  const doc = outlet.querySelector('#topic-doc')
  mountAnims(doc)
  const markBtn = outlet.querySelector('#mark-done')
  markBtn.addEventListener('click', () => {
    const done = !isCompleted(id)
    setCompleted(id, done)
    markBtn.className = `a-btn ${done ? 'ghost' : 'primary'}`
    markBtn.textContent = done ? '✓ 已标记学完（点击取消）' : '标记已学完'
  })
  mountQuiz(doc, id)
}
