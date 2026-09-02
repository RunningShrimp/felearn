/** event-loop-sim：事件循环模拟器（重点）。调用栈 + 宏任务队列 + 微任务队列，逐步播放执行顺序。 */
import { h, cfg, btn, slider, warnBox, escapeHtml } from './engine.js'

const DEFAULT_OPS = [
  { kind: 'sync', label: "console.log('1 同步开始')", out: '1 同步开始' },
  { kind: 'macro', label: 'setTimeout(打印 4, 0) —— 登记宏任务', out: '4 宏任务回调' },
  { kind: 'micro', label: 'Promise.then(打印 3) —— 登记微任务', out: '3 微任务回调' },
  { kind: 'sync', label: "console.log('2 同步结束')", out: '2 同步结束' },
]

/** 由 ops 预演生成一串快照帧，播放时逐帧回放，保证确定性 */
function simulate(ops) {
  const frames = []
  let stack = []
  let mac = []
  let mic = []
  const logs = []
  const snap = (caption) =>
    frames.push({ stack: [...stack], mac: [...mac], mic: [...mic], logs: [...logs], caption })

  snap('脚本开始：同步代码依次入调用栈执行')
  for (const op of ops) {
    if (op.kind === 'sync') {
      stack.push(op.label)
      snap(`同步执行：${op.label}`)
      logs.push(op.out || '')
      stack.pop()
      snap('同步代码执行完，出栈')
    } else if (op.kind === 'macro') {
      mac.push(op.label)
      snap(`是宏任务（setTimeout 等）→ 丢进「宏任务队列」等着`)
    } else if (op.kind === 'micro') {
      mic.push(op.label)
      snap(`是微任务（Promise.then 等）→ 丢进「微任务队列」等着`)
    }
  }
  snap('同步代码跑完！接下来清空微任务队列 → 再取一个宏任务，循环往复')
  while (mac.length || mic.length) {
    while (mic.length) {
      const label = mic.shift()
      stack.push(label)
      snap(`清微任务：${label}`)
      const op = ops.find((o) => o.label === label)
      logs.push((op && op.out) || label)
      stack.pop()
      snap('微任务执行完，继续看微任务队列')
    }
    if (mac.length) {
      const label = mac.shift()
      stack.push(label)
      snap(`取一个宏任务执行：${label}`)
      const op = ops.find((o) => o.label === label)
      logs.push((op && op.out) || label)
      stack.pop()
      snap('宏任务执行完 → 先清空微任务队列，再取下一个宏任务')
    }
  }
  snap('结束。执行顺序就是控制台打印的顺序 —— 这就是事件循环！')
  return frames
}

export default function eventLoopSim(el, config) {
  const c = cfg(config, { program: DEFAULT_OPS, speed: 1 })
  const ops = (Array.isArray(c.program) && c.program.length ? c.program : DEFAULT_OPS).filter(
    (o) => o && o.kind && ['sync', 'macro', 'micro'].includes(o.kind)
  )
  if (!ops.length) {
    el.append(warnBox('event-loop-sim 需要 config.program 数组（kind: sync/macro/micro）'))
    return
  }
  const frames = simulate(ops)
  let i = 0
  let timer = null
  let playing = false
  const delayMs = () => Math.max(220, 900 / Math.max(0.3, c.speed))

  const stackBox = h('div', { class: 'el-box el-stack' }, h('b', {}, '调用栈'), h('div', { class: 'el-items' }))
  const macBox = h('div', { class: 'el-box el-macro' }, h('b', {}, '⏰ 宏任务队列'), h('div', { class: 'el-items' }))
  const micBox = h('div', { class: 'el-box el-micro' }, h('b', {}, '⚡ 微任务队列'), h('div', { class: 'el-items' }))
  const caption = h('div', { class: 'el-caption' })
  const consoleBox = h('div', { class: 'el-console' })
  const stepLabel = h('span', { class: 'sp-val' })

  function draw() {
    const f = frames[i] || frames[0]
    stackBox.querySelector('.el-items').innerHTML = f.stack.map((s) => `<div class="el-item">${escapeHtml(s)}</div>`).reverse().join('')
    macBox.querySelector('.el-items').innerHTML = f.mac.map((s) => `<div class="el-item">${escapeHtml(s)}</div>`).join('')
    micBox.querySelector('.el-items').innerHTML = f.mic.map((s) => `<div class="el-item">${escapeHtml(s)}</div>`).join('')
    caption.textContent = f.caption
    consoleBox.innerHTML = f.logs.length
      ? f.logs.map((l) => `<div class="el-log">› ${escapeHtml(l)}</div>`).join('')
      : '<div class="el-log dim">（控制台还没有输出）</div>'
    stepLabel.textContent = `${i + 1} / ${frames.length}`
    prevBtn.disabled = i === 0
    nextBtn.disabled = i === frames.length - 1
  }

  function stopAuto() {
    playing = false
    clearTimeout(timer)
    autoBtn.textContent = '▶ 自动播放'
  }

  const nextBtn = btn('下一步 →', () => { stopAuto(); if (i < frames.length - 1) { i++; draw() } }, 'primary')
  const prevBtn = btn('← 上一步', () => { stopAuto(); if (i > 0) { i--; draw() } })
  const autoBtn = btn('▶ 自动播放', () => {
    if (playing) return stopAuto()
    playing = true
    autoBtn.textContent = '⏸ 暂停'
    const tick = () => {
      if (!playing) return
      if (i < frames.length - 1) {
        i++
        draw()
        timer = setTimeout(tick, delayMs())
      } else {
        stopAuto()
      }
    }
    tick()
  })
  const replayBtn = btn('↺ 重播', () => { stopAuto(); i = 0; draw() })

  el.append(
    h('div', { class: 'anim' },
      h('p', { class: 'lab-hint' }, '黄色=同步代码直接执行；蓝色=setTimeout 宏任务；紫色=Promise 微任务。重点观察：同步跑完 → 清空微任务 → 才轮到宏任务。'),
      h('div', { class: 'el-grid' }, stackBox, micBox, macBox),
      caption, consoleBox,
      h('div', { class: 'sp-controls' }, prevBtn, nextBtn, autoBtn, replayBtn, stepLabel)
    )
  )
  draw()
  void slider
}
