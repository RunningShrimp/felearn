/**
 * 进度模块（localStorage，key = felearn:v1）
 * 结构：{ completed:{topicId:时间戳}, answers:{topicId:{qId:{correct,chosen,at}}},
 *         wrongBook:[{topicId,qId,at}], review:{topicId:{ease,interval,due,reps}} }
 * SM-2 简化：对 → interval=ceil(interval*ease)（最少 1 天），ease+0.1；
 *            错 → interval=1，ease=max(1.3, ease-0.2)，并入错题本。
 */

const KEY = 'felearn:v1'
const DAY = 86400000

function empty() {
  return { completed: {}, answers: {}, wrongBook: [], review: {} }
}

let state = load()

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (raw && typeof raw === 'object') {
      return { ...empty(), ...raw }
    }
  } catch {
    /* 损坏数据 → 重置 */
  }
  return empty()
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch (e) {
    console.warn('进度保存失败', e)
  }
}

export function all() {
  return state
}

export function isCompleted(topicId) {
  return Boolean(state.completed[topicId])
}

export function setCompleted(topicId, done) {
  if (done) state.completed[topicId] = Date.now()
  else delete state.completed[topicId]
  save()
}

export function answersFor(topicId) {
  return state.answers[topicId] || {}
}

function touchReview(topicId, correct) {
  const rec = state.review[topicId] || { ease: 2.5, interval: 1, reps: 0, due: 0 }
  if (correct) {
    rec.interval = Math.max(1, Math.ceil(rec.interval * rec.ease))
    rec.ease = Math.min(3.2, +(rec.ease + 0.1).toFixed(2))
  } else {
    rec.interval = 1
    rec.ease = Math.max(1.3, +(rec.ease - 0.2).toFixed(2))
  }
  rec.reps = (rec.reps || 0) + 1
  rec.due = Date.now() + rec.interval * DAY
  state.review[topicId] = rec
}

/** 判题后调用：记录答案 + 更新错题本 + 更新复习队列 */
export function recordAnswer(topicId, qId, correct, chosen) {
  if (!state.answers[topicId]) state.answers[topicId] = {}
  state.answers[topicId][qId] = { correct: Boolean(correct), chosen, at: Date.now() }
  if (correct) {
    state.wrongBook = state.wrongBook.filter((w) => !(w.topicId === topicId && w.qId === qId))
  } else {
    const exist = state.wrongBook.find((w) => w.topicId === topicId && w.qId === qId)
    if (exist) exist.at = Date.now()
    else state.wrongBook.push({ topicId, qId, at: Date.now() })
  }
  touchReview(topicId, correct)
  save()
}

export function removeWrong(topicId, qId) {
  state.wrongBook = state.wrongBook.filter((w) => !(w.topicId === topicId && w.qId === qId))
  save()
}

export function wrongByTopic() {
  const map = new Map()
  for (const w of state.wrongBook) {
    if (!map.has(w.topicId)) map.set(w.topicId, [])
    map.get(w.topicId).push(w)
  }
  return map
}

/** 复习打分（翻卡：记得 = 对，忘了 = 错） */
export function gradeReview(topicId, remembered) {
  touchReview(topicId, remembered)
  save()
}

function endOfToday() {
  const d = new Date()
  d.setHours(23, 59, 59, 999)
  return d.getTime()
}

/** 今日该复习：due ≤ 今天的卡片 */
export function dueList(topics) {
  const limit = endOfToday()
  const byId = new Map(topics.map((t) => [t.id, t]))
  const list = []
  for (const [topicId, rec] of Object.entries(state.review)) {
    const meta = byId.get(topicId)
    if (!meta || !rec.due || rec.due > limit) continue
    list.push({ topicId, ...meta, ...rec })
  }
  list.sort((a, b) => a.due - b.due)
  return list
}

/** 各阶段进度统计：{ [stage]: {done, total} } */
export function stageProgress(topics) {
  const map = new Map()
  for (const t of topics) {
    if (!map.has(t.stage)) map.set(t.stage, { done: 0, total: 0 })
    const s = map.get(t.stage)
    s.total++
    if (state.completed[t.id]) s.done++
  }
  return map
}

/** 地图节点状态：todo / doing / done */
export function topicStatus(topicId) {
  if (state.completed[topicId]) return 'done'
  const a = state.answers[topicId]
  if (a && Object.keys(a).length) return 'doing'
  return 'todo'
}

export function resetAll() {
  state = empty()
  save()
}
