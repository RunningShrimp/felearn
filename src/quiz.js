/**
 * 判题组件：single / multi / judge / fill / sort 五种题型。
 * - 即时判分；答错展示正确答案与逐项解析（answers.json 解码后传入）。
 * - 每题判完写进度（recordAnswer）；全部答对触发庆祝反馈并回调 onAllCorrect。
 */
import { loadQuiz } from './api.js'
import { recordAnswer, answersFor } from './store.js'

const TYPE_LABEL = { single: '单选', multi: '多选', judge: '判断', fill: '填空', sort: '排序' }

function el(tag, cls, html) {
  const d = document.createElement(tag)
  if (cls) d.className = cls
  if (html !== undefined) d.innerHTML = html
  return d
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

const normFill = (s) =>
  String(s == null ? '' : s)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function correctAnswerText(q) {
  const a = q.answer
  if (q.type === 'single') return String(a)
  if (q.type === 'multi') return (Array.isArray(a) ? a : []).join('、')
  if (q.type === 'judge') return a ? '正确 ✔' : '错误 ✘'
  if (q.type === 'fill') return (Array.isArray(a) ? a : []).join(' / ')
  if (q.type === 'sort') {
    const map = new Map((q.items || []).map((it) => [it.key, it.text]))
    return (Array.isArray(a) ? a : []).map((k) => map.get(k) || k).join(' → ')
  }
  return String(a)
}

/** 比较用户作答与答案 */
function judge(q, resp) {
  const a = q.answer
  switch (q.type) {
    case 'single':
      return resp === a
    case 'multi': {
      const want = [...(Array.isArray(a) ? a : [])].sort().join('|')
      const got = [...(resp || [])].sort().join('|')
      return want === got && want.length > 0
    }
    case 'judge':
      return Boolean(resp) === Boolean(a)
    case 'fill': {
      const blanks = Array.isArray(a) ? a : [a]
      const got = Array.isArray(resp) ? resp : [resp]
      return blanks.every((ans, i) => {
        const accepts = [ans, ...((q.accept && q.accept[i]) || [])]
        return accepts.some((x) => normFill(x) === normFill(got[i] == null ? '' : got[i]))
      })
    }
    case 'sort': {
      const want = (Array.isArray(a) ? a : []).join('|')
      const got = (resp || []).join('|')
      return want === got && want.length > 0
    }
    default:
      return false
  }
}

/** 渲染一道题（可独立用于错题本重做）。onResult(correct, q) 判定后回调。 */
export function renderQuestion(q, topicId, { onResult, prior } = {}) {
  const card = el('div', 'q-card')
  card.append(
    el(
      'div',
      'q-head',
      `<span class="q-badge t-${q.type}">${TYPE_LABEL[q.type] || q.type}</span>` +
        `<span class="q-stem">${escapeHtml(q.stem)}</span>` +
        (prior === true ? '<span class="q-prior ok">上次答对</span>' : '') +
        (prior === false ? '<span class="q-prior bad">上次答错</span>' : '')
    )
  )
  const body = el('div', 'q-body')
  const fb = el('div', 'q-feedback')
  card.append(body, fb)

  let answered = false

  function finish(correct, chosen) {
    if (answered) return
    answered = true
    showFeedback(fb, q, correct)
    card.classList.add(correct ? 'is-right' : 'is-wrong')
    recordAnswer(topicId, q.id, correct, chosen)
    if (onResult) onResult(correct, q)
  }

  const optBtns = []
  function lockOptions(correctKey) {
    for (const b of optBtns) {
      b.disabled = true
      if (correctKey && b.dataset.key === correctKey) b.classList.add('is-correct')
    }
  }

  if (q.type === 'single' || q.type === 'multi') {
    const chosen = new Set()
    for (const opt of q.options || []) {
      const b = el('button', 'q-opt', `<span class="q-key">${escapeHtml(opt.key)}</span><span>${escapeHtml(opt.text)}</span>`)
      b.dataset.key = opt.key
      b.type = 'button'
      b.addEventListener('click', () => {
        if (answered) return
        if (q.type === 'single') {
          finish(opt.key === q.answer, opt.key)
          b.classList.add(opt.key === q.answer ? 'is-correct' : 'is-wrong')
          lockOptions(q.answer)
        } else {
          if (chosen.has(opt.key)) {
            chosen.delete(opt.key)
            b.classList.remove('is-picked')
          } else {
            chosen.add(opt.key)
            b.classList.add('is-picked')
          }
          submitBtn.disabled = chosen.size === 0
        }
      })
      optBtns.push(b)
      body.append(b)
    }
    if (q.type === 'multi') {
      const submitBtn = el('button', 'a-btn primary', '提交答案')
      submitBtn.type = 'button'
      submitBtn.disabled = true
      submitBtn.addEventListener('click', () => {
        if (answered) return
        const picked = [...chosen]
        const correct = judge(q, picked)
        for (const b of optBtns) {
          b.disabled = true
          if (chosen.has(b.dataset.key)) b.classList.add((Array.isArray(q.answer) ? q.answer : []).includes(b.dataset.key) ? 'is-correct' : 'is-wrong')
          else if ((Array.isArray(q.answer) ? q.answer : []).includes(b.dataset.key)) b.classList.add('is-correct')
        }
        finish(correct, picked)
      })
      body.append(el('div', 'q-actions'), submitBtn)
    }
  } else if (q.type === 'judge') {
    const mk = (label, val) => {
      const b = el('button', 'q-opt judge-opt', label)
      b.type = 'button'
      b.addEventListener('click', () => {
        if (answered) return
        const correct = Boolean(val) === Boolean(q.answer)
        b.classList.add(correct ? 'is-correct' : 'is-wrong')
        lockOptions()
        finish(correct, val)
      })
      optBtns.push(b)
      return b
    }
    body.append(mk('✔ 正确', true), mk('✘ 错误', false))
  } else if (q.type === 'fill') {
    const blanks = Array.isArray(q.answer) ? q.answer : [q.answer]
    const inputs = blanks.map(() => {
      const i = el('input', 'q-fill')
      i.type = 'text'
      i.placeholder = '用英文作答'
      i.setAttribute('autocomplete', 'off')
      return i
    })
    const wrap = el('div', 'q-fills')
    inputs.forEach((i, idx) => {
      wrap.append(el('span', 'q-fill-label', `第 ${idx + 1} 空`), i)
    })
    const submitBtn = el('button', 'a-btn primary', '提交')
    submitBtn.type = 'button'
    submitBtn.addEventListener('click', () => {
      if (answered) return
      const got = inputs.map((i) => i.value)
      const correct = judge(q, got)
      inputs.forEach((i) => (i.disabled = true))
      finish(correct, got)
    })
    body.append(wrap, el('div', 'q-actions'), submitBtn)
  } else if (q.type === 'sort') {
    const pool = shuffle(q.items || [])
    const pickedKeys = []
    const poolWrap = el('div', 'sort-pool')
    const seqWrap = el('div', 'sort-seq')
    const refresh = () => {
      poolWrap.innerHTML = ''
      seqWrap.innerHTML = ''
      pool.forEach((it) => {
        if (pickedKeys.includes(it.key)) return
        const c = el('button', 'sort-chip', escapeHtml(it.text))
        c.type = 'button'
        c.addEventListener('click', () => {
          if (answered) return
          pickedKeys.push(it.key)
          refresh()
          submitBtn.disabled = pickedKeys.length !== (q.items || []).length
        })
        poolWrap.append(c)
      })
      pickedKeys.forEach((k, idx) => {
        const it = (q.items || []).find((x) => x.key === k)
        const c = el(
          'button',
          'sort-chip placed',
          `<span class="sort-no">${idx + 1}</span>${escapeHtml(it ? it.text : k)}`
        )
        c.type = 'button'
        c.title = '点击移除'
        c.addEventListener('click', () => {
          if (answered) return
          pickedKeys.splice(idx, 1)
          refresh()
          submitBtn.disabled = true
        })
        seqWrap.append(c)
      })
    }
    refresh()
    const submitBtn = el('button', 'a-btn primary', '提交排序')
    submitBtn.type = 'button'
    submitBtn.disabled = true
    submitBtn.addEventListener('click', () => {
      if (answered) return
      const correct = judge(q, [...pickedKeys])
      // 标注每个位置对错
      ;[...seqWrap.children].forEach((chip, idx) => {
        const ok = q.answer && q.answer[idx] === pickedKeys[idx]
        chip.classList.add(ok ? 'pos-ok' : 'pos-bad')
        chip.disabled = true
      })
      finish(correct, [...pickedKeys])
    })
    const resetBtn = el('button', 'a-btn ghost', '重排')
    resetBtn.type = 'button'
    resetBtn.addEventListener('click', () => {
      if (answered) return
      pickedKeys.length = 0
      submitBtn.disabled = true
      refresh()
    })
    body.append(
      el('div', 'sort-hint', '① 按你认为正确的顺序点击下面的步骤 ② 点已排的条目可撤销'),
      poolWrap,
      el('div', 'sort-arrow', '⬇ 排列结果'),
      seqWrap,
      el('div', 'q-actions'),
      submitBtn,
      resetBtn
    )
  }

  return card
}

function showFeedback(fb, q, correct) {
  fb.innerHTML = ''
  fb.hidden = false
  if (correct) {
    fb.append(el('div', 'qfb ok', '🎉 回答正确！'))
    if (q.explanation) fb.append(el('div', 'q-expl', `<b>解析：</b>${escapeHtml(q.explanation)}`))
    return
  }
  fb.append(el('div', 'qfb bad', `❌ 答错了，正确答案是：${escapeHtml(correctAnswerText(q))}`))
  if (q.explanation) fb.append(el('div', 'q-expl', `<b>解析：</b>${escapeHtml(q.explanation)}`))
  if (q.perOption && typeof q.perOption === 'object') {
    const box = el('div', 'q-peropt')
    box.append(el('div', 'q-peropt-t', '逐项解析'))
    for (const [key, text] of Object.entries(q.perOption)) {
      box.append(el('div', 'po-line', `<b>${escapeHtml(key)}.</b> ${escapeHtml(text)}`))
    }
    fb.append(box)
  }
}

/** 在知识点页挂载 ::quiz slot */
export function mountQuiz(rootEl, topicId, onAllCorrect) {
  rootEl.querySelectorAll('.quiz-slot').forEach(async (slot) => {
    slot.innerHTML = '<div class="quiz-loading">加载例题中…</div>'
    const questions = await loadQuiz(topicId)
    if (!questions || !questions.length) {
      slot.innerHTML =
        '<div class="anim-warn">本页暂无例题数据（quiz.json 缺失或未生成）。</div>'
      return
    }
    slot.innerHTML = ''
    const history = answersFor(topicId)
    const box = el('div', 'quiz-box')
    const board = el(
      'div',
      'quiz-board',
      `<span>本节例题 <b>${questions.length}</b> 题</span><span class="quiz-score" id-role="score">已作答 0 题</span>`
    )
    const celebrate = el('div', 'quiz-celebrate')
    celebrate.innerHTML = '🎉🎉🎉 <b>全部答对！</b>这一节你已经拿下，去地图上把它标记为「已学完」吧 🎉🎉🎉'
    celebrate.hidden = true
    box.append(board, celebrate)

    let doneCount = 0
    const results = new Array(questions.length).fill(null)

    const checkAll = () => {
      if (results.every((r) => r === true)) {
        celebrate.hidden = false
        box.classList.add('all-pass')
        if (onAllCorrect) onAllCorrect()
      }
    }

    questions.forEach((q, i) => {
      const card = renderQuestion(q, topicId, {
        prior: history[q.id] ? history[q.id].correct : undefined,
        onResult: (correct) => {
          results[i] = correct
          doneCount++
          board.querySelector('.quiz-score').textContent = `已作答 ${doneCount} / ${questions.length} 题`
          checkAll()
        },
      })
      box.append(card)
    })
    slot.append(box)
  })
}
