import { loadGraph } from '../api.js'
import { dueList, gradeReview } from '../store.js'

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export async function renderReview(outlet) {
  const graph = await loadGraph()
  let queue = dueList(graph.topics)

  outlet.innerHTML = `
    <div class="page-head">
      <h2>🃏 间隔复习</h2>
      <div class="page-head-actions"><span class="review-count" id="review-count"></span></div>
    </div>
    <div id="review-body"></div>
  `
  const body = outlet.querySelector('#review-body')
  const countEl = outlet.querySelector('#review-count')

  function updateCount() {
    countEl.textContent = `今日到期 ${queue.length} 张`
  }

  function done() {
    body.innerHTML = `
      <div class="review-done">
        <div class="review-done-emoji">🎉</div>
        <h3>今日复习完成！</h3>
        <p>到期卡片已清空。根据你的打分，下一次复习时间已按记忆曲线排好。</p>
        <a class="a-btn primary" href="#/">回到学习地图</a>
      </div>`
    updateCount()
  }

  function drawCard() {
    if (!queue.length) {
      body.innerHTML =
        '<div class="empty-box">今天没有到期卡片。<br><small>例题答完、复习打分后，卡片会按记忆曲线自动安排下一次到期时间。</small></div>'
      updateCount()
      return
    }
    const card = queue[0]
    let flipped = false

    body.innerHTML = `
      <div class="review-card" id="review-card">
        <div class="review-meta">
          <span class="stage-chip small">复习卡片</span>
          <a href="#/t/${card.topicId}">${escapeHtml(card.title)}</a>
          <span class="review-reps">已复习 ${card.reps || 0} 次 · 间隔 ${card.interval} 天</span>
        </div>
        <div class="review-face front">
          <div class="review-q">❓ ${escapeHtml(card.card_q || '（该卡片缺少问题）')}</div>
          <div class="review-hint">先在脑子里自测，再点击翻卡 👇</div>
        </div>
        <div class="review-face back" hidden>
          <div class="review-a">💡 ${escapeHtml(card.card_a || '（缺少答案）')}</div>
          ${card.anchor ? `<div class="review-anchor">🧠 口诀：${escapeHtml(card.anchor)}</div>` : ''}
        </div>
        <div class="review-actions">
          <button class="a-btn" id="flip-btn" type="button">🔄 翻卡看答案</button>
          <span id="grade-btns" hidden>
            <button class="a-btn danger" id="btn-forgot" type="button">😅 忘了</button>
            <button class="a-btn success" id="btn-ok" type="button">😊 记得</button>
          </span>
        </div>
      </div>`

    updateCount()
    const flipBtn = body.querySelector('#flip-btn')
    const gradeBtns = body.querySelector('#grade-btns')
    flipBtn.addEventListener('click', () => {
      flipped = !flipped
      body.querySelector('.review-face.front').hidden = flipped
      body.querySelector('.review-face.back').hidden = !flipped
      flipBtn.hidden = flipped
      gradeBtns.hidden = !flipped
    })
    body.querySelector('#btn-ok').addEventListener('click', () => grade(true))
    body.querySelector('#btn-forgot').addEventListener('click', () => grade(false))

    function grade(remembered) {
      gradeReview(card.topicId, remembered)
      queue = queue.slice(1)
      drawCard()
    }
  }

  drawCard()
}
