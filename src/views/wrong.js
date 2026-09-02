import { loadGraph, loadQuiz, stageOf } from '../api.js'
import { wrongByTopic, removeWrong } from '../store.js'
import { renderQuestion } from '../quiz.js'

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export async function renderWrong(outlet) {
  const graph = await loadGraph()
  const groups = wrongByTopic() // Map<topicId, [{topicId,qId,at}]>

  outlet.innerHTML = `
    <div class="page-head">
      <h2>📕 错题本</h2>
      <div class="page-head-actions">
        <button id="redo-all" class="a-btn primary" type="button">🔁 一键重做全部</button>
      </div>
    </div>
    <div id="wrong-body"><div class="boot-loading">加载中…</div></div>
  `

  const body = outlet.querySelector('#wrong-body')
  const byId = new Map(graph.topics.map((t) => [t.id, t]))

  async function drawAll() {
    const groupsNow = wrongByTopic()
    if (!groupsNow.size) {
      body.innerHTML =
        '<div class="empty-box">🎉 错题本是空的！做错例题后会自动收进这里，随时可以回来重做。</div>'
      return
    }
    body.innerHTML = ''
    for (const [topicId, wrongs] of groupsNow) {
      const meta = byId.get(topicId)
      const stage = meta ? stageOf(graph, meta.stage) : null
      const questions = await loadQuiz(topicId)
      const group = document.createElement('section')
      group.className = 'wrong-group'
      const head = document.createElement('div')
      head.className = 'wrong-group-head'
      head.innerHTML = `<span class="stage-chip small" style="--c:${stage ? stage.color : '#94a3b8'}">${stage ? `阶段${stage.id}` : ''}</span>
        <a class="wrong-topic" href="#/t/${topicId}">${escapeHtml(meta ? meta.title : topicId)}</a>
        <span class="wrong-count">${wrongs.length} 题待重做</span>`
      group.append(head)
      if (!questions) {
        group.append(Object.assign(document.createElement('div'), { className: 'anim-warn', textContent: '题目数据缺失' }))
        body.append(group)
        continue
      }
      for (const w of wrongs) {
        const q = questions.find((x) => x.id === w.qId)
        if (!q) continue
        const holder = document.createElement('div')
        holder.className = 'wrong-q'
        group.append(holder)
        redrawOne(holder, q, topicId)
      }
      body.append(group)
    }
  }

  function redrawOne(holder, q, topicId) {
    holder.innerHTML = ''
    holder.append(
      renderQuestion(q, topicId, {
        onResult: (correct) => {
          if (correct) {
            removeWrong(topicId, q.id)
            holder.innerHTML =
              '<div class="wrong-cleared">✅ 这次答对了，已从错题本移除。</div>'
          } else {
            // 答错保留，稍后可再重做（recordAnswer 已刷新时间戳）
            const tip = document.createElement('div')
            tip.className = 'wrong-keep'
            tip.textContent = '还是没答对，题目保留在错题本里，稍后再战。'
            holder.append(tip)
          }
        },
      })
    )
  }

  outlet.querySelector('#redo-all').addEventListener('click', drawAll)
  await drawAll()
}
