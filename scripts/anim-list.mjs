/**
 * 20 个动画组件的唯一注册名单。
 * src/anims/index.js（运行时注册表）与 scripts/validate-content.mjs（校验器）都以此为准。
 * 与 docs/ANIM-CONTRACT.md 保持同步；新增组件时三处一起改。
 */
export const ANIM_NAMES = [
  'steps-player',
  'box-model-lab',
  'cascade-lab',
  'flex-lab',
  'position-lab',
  'css-anim-lab',
  'type-coerce-lab',
  'scope-chain-viz',
  'proto-chain-viz',
  'this-binding-viz',
  'event-loop-sim',
  'promise-machine',
  'render-pipeline',
  'http-cache-flow',
  'reactivity-viz',
  'vd-diff-viz',
  'scheduler-viz',
  'bundler-flow',
  'layout-unit-lab',
  'debounce-throttle-lab',
]
