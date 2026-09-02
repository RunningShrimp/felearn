/** scheduler-viz：调度与时间切片。任务按优先级排进一帧 16.6ms，超时中断续接。 */
import { h, cfg, btn, warnBox } from './engine.js'

const P_COLORS = { 3: '#ef4444', 2: '#f59e0b', 1: '#3b82f6' }
const P_NAMES = { 3: '紧急（用户输入）', 2: '普通', 1: '可推迟（后台）' }

export default function schedulerViz(el, config) {
  const c = cfg(config, {
    frameMs: 16.6,
    tasks: [
      { name: '点击响应', cost: 5, priority: 3 },
      { name: '网络回调', cost: 8, priority: 2 },
      { name: '大数据 diff', cost: 26, priority: 1 },
    ],
  })
  const frameMs = Math.max(8, Math.min(50, Number(c.frameMs) || 16.6))
  const tasks = (Array.isArray(c.tasks) && c.tasks.length ? c.tasks : null)
  if (!tasks) {
    el.append(warnBox('scheduler-viz 需要 config.tasks 数组'))
    return
  }
  const queue = tasks
    .map((t, i) => ({ name: t.name || `任务${i + 1}`, cost: Math.max(1, Number(t.cost) || 5), priority: Math.min(3, Math.max(1, Number(t.priority) || 1)) }))
    .sort((a, b) => b.priority - a.priority)

  // 预演：时间片切分
  const segments = []
  let t = 0
  const pending = queue.map((q) => ({ ...q, remain: q.cost }))
  while (pending.length) {
    const job = pending[0]
    const frameEnd = Math.floor(t / frameMs) * frameMs + frameMs
    const budget = frameEnd - t
    if (job.remain <= budget) {
      segments.push({ name: job.name, priority: job.priority, start: t, end: t + job.remain, yielded: false })
      t += job.remain
      pending.shift()
    } else {
      segments.push({ name: job.name, priority: job.priority, start: t, end: frameEnd, yielded: true, contOf: job.name })
      job.remain -= budget
      t = frameEnd
    }
  }
  const totalMs = segments.length ? segments[segments.length - 1].end : frameMs
  let i = 0
  let timer = null
  let playing = false

  const track = h('div', { class: 'sch-track' })
  const caption = h('div', { class: 'bm-formula' })
  const queueBox = h('div', { class: 'sch-queue' })

  function drawQueue() {
    queueBox.innerHTML = '<b>优先级队列（高优先级先出）</b>'
    pendingAt(i).forEach((j, k) =>
      queueBox.append(h('div', { class: `sch-task p${j.priority} ${k === 0 ? 'head' : ''}` },
        `${j.name}（还剩 ${j.remainAt || j.remain}ms · ${P_NAMES[j.priority]}）`)))
    if (!pendingAt(i).length) queueBox.append(h('div', { class: 'dim' }, '（队列空，主线程空闲 🍵）'))
  }
  function pendingAt(idx) {
    const done = new Set(segments.slice(0, idx).map((s) => (s.yielded ? s.contOf : s.name)))
    return queue
      .map((q) => ({ ...q }))
      .filter((q) => !done.has(q.name))
      .map((q) => ({ ...q, remain: q.cost - segments.slice(0, idx).filter((s) => s.contOf === q.name || (!s.yielded && s.name === q.name)).reduce((a, s) => a + (s.end - s.start), 0) }))
  }

  function draw() {
    track.innerHTML = ''
    // 帧边界
    const nFrames = Math.ceil(totalMs / frameMs)
    for (let f = 0; f < nFrames; f++) {
      track.append(h('div', { class: 'sch-frame-line', style: { left: ((f * frameMs) / totalMs) * 100 + '%' } },
        h('span', { class: 'sch-frame-label' }, `第 ${f + 1} 帧 16.6ms`)))
    }
    segments.slice(0, i + 1).forEach((s, k) => {
      const bar = h('div', {
        class: `sch-seg ${s.yielded ? 'yield' : ''} ${k === i ? 'now' : ''}`,
        style: {
          left: (s.start / totalMs) * 100 + '%',
          width: ((s.end - s.start) / totalMs) * 100 + '%',
          background: P_COLORS[s.priority] || '#94a3b8',
        },
      }, s.name + (s.yielded ? ' ⏸让出' : ''))
      track.append(bar)
    })
    const s = segments[i]
    caption.innerHTML = s
      ? `<b>时间轴 ${s.start}ms → ${s.end}ms</b>　${s.name}${s.yielded ? ' 没跑完，但这一帧的 16.6ms 用完了 → <b>主动让出主线程</b>（保证不掉帧），下一帧从断点续接。' : ' 在本帧内顺利执行完毕 ✅'}`
      : ''
    drawQueue()
    prevBtn.disabled = i <= 0
    nextBtn.disabled = i >= segments.length - 1
  }

  function stopAuto() {
    playing = false
    clearTimeout(timer)
    autoBtn.textContent = '▶ 自动播放'
  }
  const nextBtn = btn('下一步 →', () => { stopAuto(); if (i < segments.length - 1) { i++; draw() } }, 'primary')
  const prevBtn = btn('← 上一步', () => { stopAuto(); if (i > 0) { i--; draw() } })
  const autoBtn = btn('▶ 自动播放', () => {
    if (playing) return stopAuto()
    playing = true
    autoBtn.textContent = '⏸ 暂停'
    const tick = () => {
      if (!playing) return
      if (i < segments.length - 1) {
        i++
        draw()
        timer = setTimeout(tick, 700)
      } else stopAuto()
    }
    tick()
  })
  const replayBtn = btn('↺ 重播', () => { stopAuto(); i = 0; draw() })

  el.append(
    h('div', { class: 'anim' },
      h('p', { class: 'lab-hint' }, '浏览器每 16.6ms 要出一帧（60fps）。长任务被切成小片：帧预算用完就让出，紧急任务插队优先跑 —— 这就是 React 调度的思想。'),
      queueBox, track, caption,
      h('div', { class: 'sp-controls' }, prevBtn, nextBtn, autoBtn, replayBtn)
    )
  )
  draw()
}
