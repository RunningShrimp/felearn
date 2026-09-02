/** css-anim-lab：transition/animation 参数实验。duration/delay/timing 滑块 + 播放。 */
import { h, cfg, slider, selectBox, btn } from './engine.js'

const TIMINGS = [
  { value: 'linear', label: 'linear（匀速）' },
  { value: 'ease', label: 'ease（默认）' },
  { value: 'ease-in', label: 'ease-in（加速）' },
  { value: 'ease-out', label: 'ease-out（减速）' },
  { value: 'ease-in-out', label: 'ease-in-out' },
  { value: 'cubic-bezier(.68,-0.55,.27,1.55)', label: '回弹 cubic-bezier' },
]
const PROPS = [
  { value: 'translateX(160px)', label: '位移（translateX）' },
  { value: 'scale(1.6)', label: '放大（scale）' },
  { value: 'rotate(180deg)', label: '旋转（rotate）' },
]

export default function cssAnimLab(el, config) {
  const c = cfg(config, { duration: 1, delay: 0, timing: 'ease', target: 'translateX(160px)' })
  const state = {
    duration: Math.min(3, Math.max(0, c.duration)),
    delay: Math.min(1.5, Math.max(0, c.delay)),
    timing: String(c.timing || 'ease'),
    target: String(c.target || 'translateX(160px)'),
    active: false,
  }
  let timer = null

  const ball = h('div', { class: 'ca-ball' })
  const stage = h('div', { class: 'ca-stage' }, ball)
  const code = h('div', { class: 'bm-formula' })

  function cssText() {
    return `transition: transform ${state.duration}s ${state.timing} ${state.delay}s;`
  }
  function drawCode() {
    code.innerHTML = `<code>.ball { ${cssText()} }<br>/* 目标态 */ transform: ${state.target};</code>`
  }
  function apply() {
    ball.style.transition = `transform ${state.duration}s ${state.timing} ${state.delay}s`
  }

  const play = btn('▶ 播放动画', () => {
    apply()
    ball.style.transform = state.target
    play.disabled = true
    clearTimeout(timer)
    timer = setTimeout(() => {
      ball.style.transform = 'none'
      timer = setTimeout(() => { play.disabled = false }, state.duration * 1000 + state.delay * 1000)
    }, (state.duration + state.delay) * 1000 + 450)
  }, 'primary')

  el.append(
    h('div', { class: 'anim' },
      h('div', { class: 'lab-grid' },
        h('div', { class: 'lab-controls' },
          slider({ label: 'duration 时长', min: 0, max: 3, step: 0.1, value: state.duration, onInput: (v) => { state.duration = v; apply(); drawCode() }, fmt: (v) => v + 's' }).el,
          slider({ label: 'delay 延迟', min: 0, max: 1.5, step: 0.1, value: state.delay, onInput: (v) => { state.delay = v; apply(); drawCode() }, fmt: (v) => v + 's' }).el,
          selectBox({ label: 'timing-function', value: state.timing, options: TIMINGS, onChange: (v) => { state.timing = v; apply(); drawCode() } }).el,
          selectBox({ label: '变化属性', value: state.target, options: PROPS, onChange: (v) => { state.target = v; ball.style.transform = 'none'; drawCode() } }).el,
          play,
          h('p', { class: 'lab-hint' }, '先点播放，再把 delay 拉到 1s 感受"点了但没动"的延迟感；换回弹曲线看"过冲再回来"。')
        ),
        h('div', { class: 'lab-stage' }, stage, code)
      )
    )
  )
  drawCode()
}
