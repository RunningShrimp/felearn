/** promise-machine：Promise 状态机。点 resolve/reject 触发流转，then 链逐环点亮。 */
import { h, cfg, btn, escapeHtml } from './engine.js'

export default function promiseMachine(el, config) {
  const c = cfg(config, {
    chain: ['then：拿到结果，打印 A', 'then：再加工，打印 B'],
    catch: 'catch：出错了，兜底处理',
  })
  const chain = (Array.isArray(c.chain) && c.chain.length ? c.chain : ['then：处理结果']).map(String)
  const catchLabel = String(c.catch || 'catch：兜底处理')
  let timers = []

  const stateBadge = h('div', { class: 'pm-state pending' }, 'pending（等待中）')
  const chainBox = h('div', { class: 'pm-chain' })
  const log = h('div', { class: 'el-console' }, '<div class="el-log dim">（点击上面的按钮开始）</div>')

  function draw() {
    clearTimers()
    stateBadge.className = 'pm-state pending'
    stateBadge.textContent = 'pending（等待中）'
    chainBox.innerHTML =
      chain
        .map((s, i) => `<div class="pm-node" data-i="${i}"><span class="pm-no">then ${i + 1}</span>${escapeHtml(s)}</div>`)
        .join('') +
      `<div class="pm-node pm-catch" data-catch="1"><span class="pm-no">catch</span>${escapeHtml(catchLabel)}</div>`
    log.innerHTML = '<div class="el-log dim">（等待 resolve / reject）</div>'
  }

  function lightSeq(start, cls, logs) {
    let delay = 0
    const nodes = [...chainBox.children].slice(start)
    nodes.forEach((n, k) => {
      timers.push(
        setTimeout(() => {
          n.classList.add(cls)
          if (logs && logs[k]) log.innerHTML += `<div class="el-log">› ${escapeHtml(logs[k])}</div>`
        }, delay)
      )
      delay += 500
    })
    return delay
  }

  function onResolve() {
    clearTimers()
    stateBadge.className = 'pm-state fulfilled'
    stateBadge.textContent = 'fulfilled（已成功）✅'
    log.innerHTML = '<div class="el-log">› resolve(结果) —— 状态只能改变一次，之后永久锁定</div>'
    const logs = chain.map((s, i) => `第 ${i + 1} 个 then 收到结果并执行`)
    lightSeq(0, 'lit', logs)
  }

  function onReject() {
    clearTimers()
    stateBadge.className = 'pm-state rejected'
    stateBadge.textContent = 'rejected（已失败）❌'
    log.innerHTML = '<div class="el-log bad">› reject(错误) —— 注意：后面的 then 全部跳过！</div>'
    const nodes = [...chainBox.children]
    const catchIdx = nodes.findIndex((n) => n.dataset.catch)
    nodes.slice(0, catchIdx === -1 ? nodes.length : catchIdx).forEach((n) => n.classList.add('skip'))
    lightSeq(catchIdx === -1 ? nodes.length : catchIdx, 'lit', ['catch 捕获到错误'])
  }

  function clearTimers() {
    timers.forEach(clearTimeout)
    timers = []
  }

  el.append(
    h('div', { class: 'anim' },
      h('div', { class: 'pm-top' }, stateBadge,
        h('div', { class: 'a-row' },
          btn('✅ resolve()', onResolve, 'success'),
          btn('❌ reject()', onReject, 'danger'),
          btn('↺ 重置', () => draw()))),
      h('p', { class: 'lab-hint' }, '状态机只有一条单行道：pending → fulfilled 或 pending → rejected，走完就锁定，再也不能回头。'),
      chainBox, log
    )
  )
  draw()
}
