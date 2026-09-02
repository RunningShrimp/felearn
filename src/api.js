/** 数据加载与 quiz 解码（全部相对路径，子路径部署可用） */

export const SALT = 'felearn-salt-2026'

function xorDecode(b64, keyStr) {
  const key = new TextEncoder().encode(keyStr)
  const bin = atob(b64)
  const data = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) data[i] = bin.charCodeAt(i)
  const out = new Uint8Array(data.length)
  for (let i = 0; i < data.length; i++) out[i] = data[i] ^ key[i % key.length]
  return new TextDecoder().decode(out)
}

let graphPromise = null
export function loadGraph() {
  if (!graphPromise) {
    graphPromise = fetch('./data/graph.json').then((r) => {
      if (!r.ok) throw new Error('graph.json 加载失败 ' + r.status)
      return r.json()
    })
  }
  return graphPromise
}

export async function loadTopic(id) {
  const r = await fetch(`./data/topics/${encodeURIComponent(id)}.json`)
  if (!r.ok) return null
  return r.json()
}

/** 返回合并了答案/解析的题目数组；无题目返回 null */
export async function loadQuiz(topicId) {
  let questions = []
  try {
    const qr = await fetch(`./data/quiz/${encodeURIComponent(topicId)}.questions.json`)
    if (qr.ok) questions = (await qr.json()).questions || []
  } catch {
    return null
  }
  if (!questions.length) return null
  const answerMap = {}
  try {
    const ar = await fetch(`./data/quiz/${encodeURIComponent(topicId)}.answers.json`)
    if (ar.ok) {
      const { a } = await ar.json()
      const decoded = JSON.parse(xorDecode(a, topicId + SALT))
      for (const item of decoded.answers || []) answerMap[item.id] = item
    }
  } catch (e) {
    console.warn('答案解码失败', topicId, e)
  }
  return questions.map((q) => ({ ...q, ...(answerMap[q.id] || {}) }))
}

let searchPromise = null
export function loadSearchIndex() {
  if (!searchPromise) {
    searchPromise = fetch('./data/search-index.json').then((r) => (r.ok ? r.json() : []))
  }
  return searchPromise
}

export function stageOf(graph, n) {
  return (
    graph.stages.find((s) => s.id === Number(n)) || {
      id: Number(n) || 0,
      name: `阶段${n}`,
      color: '#94a3b8',
    }
  )
}
