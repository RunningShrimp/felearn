/** steps-player：通用步骤播放器（万能兜底）。config: { steps:[{title,html,note}] } */
import { h, cfg, stepPlayer, warnBox } from './engine.js'

export default function stepsPlayer(el, config) {
  const c = cfg(config, { steps: [] })
  const steps = Array.isArray(c.steps)
    ? c.steps.filter((s) => s && typeof s === 'object')
    : []
  if (!steps.length) {
    el.append(warnBox('steps-player 需要 config.steps 数组，例如 {"steps":[{"title":"…","html":"…"}]}'))
    return
  }
  const wrap = h('div', { class: 'anim' })
  stepPlayer(wrap, steps.map((s) => ({ title: s.title || '', html: s.html || '', note: s.note || '' })))
  el.append(wrap)
}
