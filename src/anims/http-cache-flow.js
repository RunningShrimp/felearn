/** http-cache-flow：HTTP 缓存决策流程。分支动画：强缓存 → 协商缓存（ETag/Last-Modified）。 */
import { h, cfg, btn, escapeHtml } from './engine.js'

function defaultFlow(c) {
  const cc = c.cacheControl || 'max-age=31536000'
  const etag = c.etag || '"abc123"'
  return [
    {
      id: 'req', title: '浏览器要请求 /logo.png',
      html: `先翻自己的缓存抽屉：这张图片以前下载过吗？`,
      choices: [
        { label: '本地有副本', goto: 'fresh' },
        { label: '没有副本', goto: 'net' },
      ],
    },
    {
      id: 'fresh', title: '检查强缓存（是否新鲜）',
      html: `看上次响应头里的 <code>Cache-Control: ${escapeHtml(cc)}</code> —— 还在有效期吗？`,
      choices: [
        { label: '没过期 → 命中强缓存', goto: 'strong' },
        { label: '已过期 → 走协商缓存', goto: 'nego' },
      ],
    },
    {
      id: 'strong', title: '✅ 200（from disk cache）',
      html: '直接使用本地副本，<b>全程没有发出任何网络请求</b>，速度最快、服务器零压力。这就是"强缓存"。',
      end: true,
    },
    {
      id: 'nego', title: '协商缓存：问服务器"变了吗"',
      html: `带上两张"指纹"：<code>If-None-Match: ${escapeHtml(etag)}</code>（ETag）和 <code>If-Modified-Since</code>（上次修改时间）。`,
      choices: [
        { label: '服务器说没变', goto: 'notmod' },
        { label: '服务器说变了', goto: 'net' },
      ],
    },
    {
      id: 'notmod', title: '✅ 304 Not Modified',
      html: '服务器只回一个 304 状态码（不传body），浏览器放心继续用本地副本，并刷新新的过期时间。省流量！',
      end: true,
    },
    {
      id: 'net', title: '🌍 200（真实下载）',
      html: '服务器返回完整新资源 + 新的缓存响应头，浏览器存一份副本备用，下次就有得商量了。',
      end: true,
    },
  ]
}

export default function httpCacheFlow(el, config) {
  const c = cfg(config, {})
  const flow = Array.isArray(c.steps) && c.steps.length ? c.steps : defaultFlow(c)
  const byId = new Map(flow.map((s, i) => [s, i]))
  let current = 0
  const trail = []

  const cardBox = h('div', { class: 'hc-card' })
  const choicesBox = h('div', { class: 'a-row' })
  const pathBox = h('div', { class: 'hc-path' })

  function draw(id) {
    const idx = typeof id === 'number' ? id : flow.findIndex((s) => s.id === id)
    current = idx === -1 ? 0 : idx
    const step = flow[current]
    trail.push(step.title)
    cardBox.innerHTML = `<div class="hc-title">${escapeHtml(step.title || '')}</div><div class="hc-html">${step.html || ''}</div>`
    choicesBox.innerHTML = ''
    if (step.choices && step.choices.length) {
      for (const ch of step.choices) {
        choicesBox.append(btn(ch.label, () => draw(ch.goto), 'primary'))
      }
    } else {
      choicesBox.append(btn('↺ 从头再走一遍', () => { trail.length = 0; pathBox.innerHTML = ''; draw(0) }, 'ghost'))
    }
    pathBox.innerHTML =
      '<b>你走过的路径：</b>' +
      [...new Set(trail)].map((t) => `<span class="hc-step">${escapeHtml(t)}</span>`).join(' <span class="dim">→</span> ')
    void byId
  }

  el.append(
    h('div', { class: 'anim' },
      h('p', { class: 'lab-hint' }, '你自己来当浏览器：在每个岔路口做选择，走完强缓存/协商缓存两条路线，体会"缓存为什么能让页面变快"。'),
      cardBox, choicesBox, pathBox
    )
  )
  draw(0)
}
