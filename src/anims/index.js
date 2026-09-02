/**
 * 动画组件注册表：组件名 → 实现函数。
 * 名单唯一来源是 scripts/anim-list.mjs（与 docs/ANIM-CONTRACT.md 保持同步）。
 * mountAnims(root)：扫描 root 内所有 .anim-slot，按 data-anim 实例化。
 * 任何错误（未知组件/坏配置/组件内部异常）都降级为占位提示，绝不影响整页渲染。
 */
import stepsPlayer from './steps-player.js'
import boxModelLab from './box-model-lab.js'
import cascadeLab from './cascade-lab.js'
import flexLab from './flex-lab.js'
import positionLab from './position-lab.js'
import cssAnimLab from './css-anim-lab.js'
import typeCoerceLab from './type-coerce-lab.js'
import scopeChainViz from './scope-chain-viz.js'
import protoChainViz from './proto-chain-viz.js'
import thisBindingViz from './this-binding-viz.js'
import eventLoopSim from './event-loop-sim.js'
import promiseMachine from './promise-machine.js'
import renderPipeline from './render-pipeline.js'
import httpCacheFlow from './http-cache-flow.js'
import reactivityViz from './reactivity-viz.js'
import vdDiffViz from './vd-diff-viz.js'
import schedulerViz from './scheduler-viz.js'
import bundlerFlow from './bundler-flow.js'
import layoutUnitLab from './layout-unit-lab.js'
import debounceThrottleLab from './debounce-throttle-lab.js'

export const ANIMS = {
  'steps-player': stepsPlayer,
  'box-model-lab': boxModelLab,
  'cascade-lab': cascadeLab,
  'flex-lab': flexLab,
  'position-lab': positionLab,
  'css-anim-lab': cssAnimLab,
  'type-coerce-lab': typeCoerceLab,
  'scope-chain-viz': scopeChainViz,
  'proto-chain-viz': protoChainViz,
  'this-binding-viz': thisBindingViz,
  'event-loop-sim': eventLoopSim,
  'promise-machine': promiseMachine,
  'render-pipeline': renderPipeline,
  'http-cache-flow': httpCacheFlow,
  'reactivity-viz': reactivityViz,
  'vd-diff-viz': vdDiffViz,
  'scheduler-viz': schedulerViz,
  'bundler-flow': bundlerFlow,
  'layout-unit-lab': layoutUnitLab,
  'debounce-throttle-lab': debounceThrottleLab,
}

function warnSlot(slot, msg) {
  const box = document.createElement('div')
  box.className = 'anim-warn'
  box.textContent = `⚠️ ${msg}`
  slot.innerHTML = ''
  slot.append(box)
}

export function mountAnims(root) {
  root.querySelectorAll('.anim-slot').forEach((slot) => {
    const name = slot.dataset.anim
    const comp = ANIMS[name]
    if (!comp) {
      warnSlot(slot, `未注册的动画组件「${name}」，请查看 docs/ANIM-CONTRACT.md 的组件名单。`)
      return
    }
    let config = {}
    const raw = slot.dataset.config
    if (raw) {
      try {
        config = JSON.parse(raw)
      } catch {
        warnSlot(slot, `组件「${name}」的 config JSON 无效，已按默认配置渲染。`)
      }
    }
    try {
      slot.innerHTML = ''
      comp(slot, config)
    } catch (e) {
      console.error('[anim]', name, e)
      warnSlot(slot, `组件「${name}」渲染出错：${e.message}`)
    }
  })
}
