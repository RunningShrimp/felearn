import { loadSearchIndex } from './api.js'

/** 全站搜索：标题 / 标签 / 口诀 / 摘要 前端过滤 */
export function initSearch(container) {
  container.innerHTML = ''
  const wrap = document.createElement('div')
  wrap.className = 'search-wrap'
  const input = document.createElement('input')
  input.type = 'search'
  input.className = 'search-input'
  input.placeholder = '搜索知识点 / 标签 / 口诀…'
  input.setAttribute('aria-label', '全站搜索')
  const drop = document.createElement('div')
  drop.className = 'search-drop'
  drop.hidden = true
  wrap.append(input, drop)
  container.append(wrap)

  let index = null
  let results = []

  async function ensureIndex() {
    if (index === null) {
      try {
        index = await loadSearchIndex()
      } catch {
        index = []
      }
    }
    return index
  }

  function close() {
    drop.hidden = true
    results = []
  }

  function renderDrop() {
    if (!results.length) {
      close()
      return
    }
    drop.innerHTML = ''
    for (const r of results) {
      const item = document.createElement('a')
      item.className = 'search-item'
      item.href = `#/t/${r.id}`
      const tagHtml = (r.tags || [])
        .slice(0, 3)
        .map((t) => `<span class="mini-tag">${escape(t)}</span>`)
        .join('')
      item.innerHTML = `<div class="si-title">${escape(r.title)}<span class="si-stage">阶段${r.stage}</span></div>
        <div class="si-sub">${escape(r.anchor || '')} ${tagHtml}</div>`
      item.addEventListener('click', () => {
        close()
        input.value = ''
        input.blur()
      })
      drop.append(item)
    }
    drop.hidden = false
  }

  function escape(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  }

  input.addEventListener('input', async () => {
    const q = input.value.trim().toLowerCase()
    if (q.length < 1) {
      close()
      return
    }
    const list = await ensureIndex()
    const scored = []
    for (const it of list) {
      const title = (it.title || '').toLowerCase()
      const tags = (it.tags || []).join(' ').toLowerCase()
      const anchor = (it.anchor || '').toLowerCase()
      const excerpt = (it.excerpt || '').toLowerCase()
      let score = -1
      if (title.includes(q)) score = 3
      else if (tags.includes(q)) score = 2
      else if (anchor.includes(q)) score = 1.5
      else if (excerpt.includes(q)) score = 1
      if (score > 0) scored.push({ it, score })
    }
    scored.sort((a, b) => b.score - a.score)
    results = scored.slice(0, 8).map((x) => x.it)
    renderDrop()
  })

  input.addEventListener('focus', () => {
    if (results.length) drop.hidden = false
  })
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close()
  })
  document.addEventListener('click', (e) => {
    if (!wrap.contains(e.target)) close()
  })
}
