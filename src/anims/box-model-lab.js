/** box-model-lab：盒模型实验台。滑块调 content/padding/border/margin，实时显示总尺寸，box-sizing 切换。 */
import { h, cfg, slider, selectBox, escapeHtml } from './engine.js'

export default function boxModelLab(el, config) {
  const c = cfg(config, { content: 200, padding: 16, border: 6, margin: 14, boxSizing: 'content-box' })
  const state = { content: c.content, padding: c.padding, border: c.border, margin: c.margin, boxSizing: c.boxSizing === 'border-box' ? 'border-box' : 'content-box' }

  const visual = h('div', { class: 'bm-stage' })
  const formula = h('div', { class: 'bm-formula' })

  function draw() {
    const { content, padding, border, margin, boxSizing } = state
    let contentW, totalW
    if (boxSizing === 'border-box') {
      totalW = content
      contentW = Math.max(0, content - padding * 2 - border * 2)
    } else {
      contentW = content
      totalW = content + padding * 2 + border * 2
    }
    const totalH = boxSizing === 'border-box' ? Math.max(60, content * 0.6) : Math.max(60, content * 0.6) + padding * 2 + border * 2
    visual.innerHTML = `
      <div class="bm-margin" style="padding:${margin}px; width:${totalW + margin * 2}px">
        <div class="bm-border" style="border-width:${border}px; padding:${padding}px">
          <div class="bm-content" style="width:${contentW}px; height:${Math.max(36, content * 0.4)}px">content ${Math.round(contentW)}px</div>
        </div>
      </div>
      <div class="bm-tags">
        <span style="background:#fdba74">margin ${margin}px</span>
        <span style="background:#fcd34d">border ${border}px</span>
        <span style="background:#86efac">padding ${padding}px</span>
      </div>`
    formula.innerHTML =
      `box-sizing: <b>${boxSizing}</b>　→　总宽 = <b>${totalW}px</b>　总高 ≈ <b>${Math.round(totalH)}px</b><br>` +
      (boxSizing === 'border-box'
        ? `<span class="dim">border-box：width(${content}px) 已包含 padding 和 border，content 被压到 ${Math.round(contentW)}px</span>`
        : `<span class="dim">content-box：总宽 = content(${content}) + 2×padding(${padding}) + 2×border(${border})</span>`)
  }

  const sliders = [
    slider({ label: 'content 宽', min: 60, max: 320, value: state.content, onInput: (v) => { state.content = v; draw() }, fmt: (v) => v + 'px' }),
    slider({ label: 'padding', min: 0, max: 60, value: state.padding, onInput: (v) => { state.padding = v; draw() }, fmt: (v) => v + 'px' }),
    slider({ label: 'border', min: 0, max: 24, value: state.border, onInput: (v) => { state.border = v; draw() }, fmt: (v) => v + 'px' }),
    slider({ label: 'margin', min: 0, max: 60, value: state.margin, onInput: (v) => { state.margin = v; draw() }, fmt: (v) => v + 'px' }),
  ]
  const sizing = selectBox({
    label: 'box-sizing',
    value: state.boxSizing,
    options: [
      { value: 'content-box', label: 'content-box（width 只算内容）' },
      { value: 'border-box', label: 'border-box（width 算到边框外侧）' },
    ],
    onChange: (v) => { state.boxSizing = v; draw() },
  })

  const panel = h('div', { class: 'anim' },
    h('div', { class: 'lab-grid' },
      h('div', { class: 'lab-controls' }, ...sliders.map((s) => s.el), sizing.el),
      h('div', { class: 'lab-stage' }, visual, formula)
    )
  )
  el.append(panel)
  draw()
  void escapeHtml
}
