/** debounce-throttle-lab：防抖节流对比。连点按钮，三列实时对比触发记录。 */
import { h, cfg, btn, slider } from './engine.js'

export default function debounceThrottleLab(el, config) {
  const c = cfg(config, { debounceWait: 800, throttleInterval: 1000 })
  const state = {
    wait: Math.max(200, Number(c.debounceWait) || 800),
    interval: Math.max(300, Number(c.throttleInterval) || 1000),
  }
  const t0 = Date.now()
  const logs = { raw: [], debounce: [], throttle: [] }
  let debounceTimer = null
  let lastThrottle = 0
  let throttleTimer = null
  let timers = []

  const lanes = {}
  function lane(key, title, color) {
    const list = h('div', { class: 'dt-list' })
    const count = h('b', { class: 'dt-count' }, '0 次')
    lanes[key] = { list, count }
    return h('div', { class: 'dt-lane', style: { '--c': color } },
      h('div', { class: 'dt-lane-head' }, h('span', {}, title), count), list)
  }

  function stamp() {
    return `+${((Date.now() - t0) / 1000).toFixed(1)}s`
  }
  function record(key) {
    logs[key].push(stamp())
    if (logs[key].length > 10) logs[key].shift()
    const laneObj = lanes[key]
    laneObj.count.textContent = logs[key].length + ' 次'
    laneObj.list.innerHTML = logs[key].map((s) => `<span class="dt-dot">${s}</span>`).join('')
    laneObj.list.lastElementChild?.classList.add('pop')
  }

  function onClick() {
    record('raw')
    clearTimeout(debounceTimer)
    debounceTimer = setTimeout(() => record('debounce'), state.wait)
    const now = Date.now()
    if (now - lastThrottle >= state.interval) {
      lastThrottle = now
      record('throttle')
    } else if (!throttleTimer) {
      throttleTimer = setTimeout(() => {
        lastThrottle = Date.now()
        record('throttle')
        throttleTimer = null
      }, state.interval - (now - lastThrottle))
    }
  }

  function reset() {
    timers.forEach(clearTimeout)
    timers = []
    clearTimeout(debounceTimer)
    clearTimeout(throttleTimer)
    throttleTimer = null
    lastThrottle = 0
    for (const k of Object.keys(logs)) {
      logs[k] = []
      lanes[k].count.textContent = '0 次'
      lanes[k].list.innerHTML = ''
    }
  }

  const clickBtn = btn('👆 连续快点我！（点 5 下试试）', onClick, 'primary big')

  el.append(
    h('div', { class: 'anim' },
      h('div', { class: 'lab-controls a-row' },
        slider({ label: '防抖等待', min: 300, max: 2000, step: 100, value: state.wait, onInput: (v) => { state.wait = v }, fmt: (v) => v + 'ms' }).el,
        slider({ label: '节流间隔', min: 300, max: 2000, step: 100, value: state.interval, onInput: (v) => { state.interval = v }, fmt: (v) => v + 'ms' }).el,
        btn('↺ 清空记录', reset, 'ghost')),
      clickBtn,
      h('div', { class: 'dt-grid' },
        lane('raw', '原始触发（每点一次都执行）', '#94a3b8'),
        lane('debounce', `防抖：停下 ${state.wait}ms 后只执行最后一次`, '#8b5cf6'),
        lane('throttle', `节流：每 ${state.interval}ms 最多执行一次`, '#06b6d4')),
      h('p', { class: 'lab-hint' }, '防抖＝"等你停下再执行"（搜索框输入联想）；节流＝"按固定频率放行"（滚动/拖拽）。连点后看三列次数差异。')
    )
  )
  void timers
}
