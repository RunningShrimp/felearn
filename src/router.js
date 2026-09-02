import { loadGraph } from './api.js'
import { renderMap } from './views/map.js'
import { renderTopic } from './views/topic.js'
import { renderWrong } from './views/wrong.js'
import { renderReview } from './views/review.js'

function currentRoute() {
  const hash = location.hash || '#/'
  const m = /^#\/t\/([A-Za-z0-9-]+)/.exec(hash)
  if (m) return { name: 'topic', id: m[1] }
  if (hash.startsWith('#/wrong')) return { name: 'wrong' }
  if (hash.startsWith('#/review')) return { name: 'review' }
  return { name: 'map' }
}

function markNav(name) {
  document.querySelectorAll('.topnav a').forEach((a) => {
    a.classList.toggle('active', a.dataset.nav === name)
  })
}

export function initRouter(outlet) {
  let renderSeq = 0

  async function handle() {
    const seq = ++renderSeq
    const route = currentRoute()
    markNav(route.name === 'topic' ? 'map' : route.name)
    outlet.innerHTML = '<div class="boot-loading">加载中…</div>'
    try {
      if (route.name === 'map') await renderMap(outlet)
      else if (route.name === 'wrong') await renderWrong(outlet)
      else if (route.name === 'review') await renderReview(outlet)
      else if (route.name === 'topic') await renderTopic(outlet, route.id)
      if (seq !== renderSeq) return // 已被更新的导航抢占
      outlet.dataset.route = route.name
    } catch (e) {
      console.error(e)
      if (seq === renderSeq) {
        outlet.innerHTML = `<div class="empty-box">页面加载出错：${String(e.message || e)}</div>`
      }
    }
    window.scrollTo(0, 0)
  }

  window.addEventListener('hashchange', handle)
  // 图数据预取
  loadGraph().catch(() => {})
  handle()
}
