#!/usr/bin/env node
/**
 * 内容校验器：npm run validate:content [-- --strict]
 *
 * 只校验 content/ 下已存在的知识点（缺的不管）。
 *   非 strict：knowledge-map.json 登记但尚未写出的 topic 不报错；链接目标已登记即算存在。
 *   --strict ：knowledge-map.json 登记的全部 id 必须都有对应 content/**，缺一即 P0。
 *
 * 退出码：有 P0（error）问题 → 1，否则 0（warning 只打印）。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ANIM_NAMES } from './anim-list.mjs'
import { parseFrontmatter } from './frontmatter.mjs'

const ROOT = path.dirname(fileURLToPath(import.meta.url)) // scripts/
const PROJECT = path.dirname(ROOT)
const STRICT = process.argv.includes('--strict')

const REQUIRED_FM = ['id', 'title', 'stage', 'deps', 'tags', 'anchor', 'card_q', 'card_a', 'related']
const REQUIRED_H2 = ['小白讲解', '生活类比', '交互动画', '动手检验', '知识联系', '记忆锚点']
const KNOWN_TYPES = new Set(['single', 'multi', 'judge', 'fill', 'sort'])

const errors = []
const warnings = []
const err = (topic, msg) => errors.push(`[P0] ${topic}: ${msg}`)
const warn = (topic, msg) => warnings.push(`${topic}: ${msg}`)

/* ---------------- 收集 content ---------------- */
function scanContent() {
  const dir = path.join(PROJECT, 'content')
  const out = []
  if (!fs.existsSync(dir)) return out
  for (const stageDir of fs.readdirSync(dir).sort()) {
    const m = /^stage(\d+)$/.exec(stageDir)
    if (!m) continue
    const sp = path.join(dir, stageDir)
    for (const sub of fs.readdirSync(sp).sort()) {
      const md = path.join(sp, sub, 'index.md')
      if (fs.existsSync(md)) out.push({ dir: sub, stage: Number(m[1]), mdPath: md, quizPath: path.join(sp, sub, 'quiz.json') })
    }
  }
  return out
}

/* ---------------- knowledge-map.json（researcher 维护，可能不存在） ---------------- */
function loadKnowledgeMap() {
  const p = path.join(PROJECT, 'docs', 'knowledge-map.json')
  if (!fs.existsSync(p)) return null
  try {
    const data = JSON.parse(fs.readFileSync(p, 'utf8'))
    // 兼容多种形状：{topics:[{id,stage...}]} / {topics:{id:{...}}} / {id:{...}} / [ {id...} ]
    let list = []
    if (Array.isArray(data)) list = data
    else if (Array.isArray(data.topics)) list = data.topics
    else if (data.topics && typeof data.topics === 'object') list = Object.entries(data.topics).map(([id, v]) => ({ id, ...(typeof v === 'object' ? v : {}) }))
    else list = Object.entries(data).map(([id, v]) => ({ id, ...(typeof v === 'object' ? v : {}) }))
    const map = new Map()
    for (const t of list) {
      if (t && typeof t.id === 'string') map.set(t.id, { stage: Number(t.stage) || null, raw: t })
    }
    return map
  } catch (e) {
    warn('knowledge-map', `docs/knowledge-map.json 解析失败：${e.message}（校验按“仅已写出的内容”进行）`)
    return null
  }
}

/* ---------------- 单文件校验 ---------------- */
function splitSection(body, heading) {
  const re = new RegExp(`^##\\s+${heading}\\s*$`, 'm')
  const m = re.exec(body)
  if (!m) return null
  const start = m.index + m[0].length
  const next = body.slice(start).search(/^##\s+/m)
  return next === -1 ? body.slice(start) : body.slice(start, start + next)
}

function checkQuiz(topic, quizPath) {
  if (!fs.existsSync(quizPath)) {
    err(topic, '缺少 quiz.json')
    return
  }
  let q
  try {
    q = JSON.parse(fs.readFileSync(quizPath, 'utf8'))
  } catch (e) {
    err(topic, `quiz.json 不是合法 JSON：${e.message}`)
    return
  }
  const list = Array.isArray(q.questions) ? q.questions : []
  if (list.length < 2 || list.length > 3) err(topic, `quiz.json 需要 2~3 题，当前 ${list.length} 题`)
  const types = new Set(list.map((x) => x.type))
  if (types.size < 2) err(topic, `一页内至少 2 种题型，当前只有：${[...types].join(',') || '无'}`)
  const ids = new Set()
  for (const qq of list) {
    const id = qq.id || '(无id)'
    if (ids.has(qq.id)) err(topic, `quiz 题目 id 重复：${qq.id}`)
    ids.add(qq.id)
    if (!KNOWN_TYPES.has(qq.type)) {
      err(topic, `题 ${id} type 非法：${qq.type}（应为 single/multi/judge/fill/sort）`)
      continue
    }
    if (!qq.stem) err(topic, `题 ${id} 缺 stem`)
    if (qq.type === 'single' || qq.type === 'multi') {
      if (!Array.isArray(qq.options) || qq.options.length < 2) err(topic, `题 ${id} options 至少 2 项`)
      if (qq.answer === undefined) err(topic, `题 ${id} 缺 answer`)
      if (!qq.perOption || typeof qq.perOption !== 'object') {
        err(topic, `题 ${id}（${qq.type}）缺少 perOption 逐项解析`)
      } else if (Array.isArray(qq.options)) {
        for (const op of qq.options) {
          if (op && op.key && !qq.perOption[op.key]) warn(topic, `题 ${id} perOption 缺少选项 ${op.key} 的解析`)
        }
      }
    } else if (qq.type === 'judge') {
      if (typeof qq.answer !== 'boolean') err(topic, `题 ${id}（judge）answer 必须是 true/false`)
      if (!qq.explanation) warn(topic, `题 ${id}（judge）建议给 explanation`)
    } else if (qq.type === 'fill') {
      if (!Array.isArray(qq.answer) || !qq.answer.length) err(topic, `题 ${id}（fill）answer 必须是非空数组（每空一个）`)
      if (!qq.accept) warn(topic, `题 ${id}（fill）建议给 accept 同义答案数组`)
    } else if (qq.type === 'sort') {
      if (!Array.isArray(qq.items) || qq.items.length < 2) err(topic, `题 ${id}（sort）items 至少 2 项`)
      if (!Array.isArray(qq.answer) || !qq.answer.length) err(topic, `题 ${id}（sort）answer 必须是 key 数组`)
    }
  }
}

function validateTopic(ent, contentIds, mapIds) {
  const t = ent.dir
  let raw
  try {
    raw = fs.readFileSync(ent.mdPath, 'utf8')
  } catch (e) {
    err(t, `index.md 读取失败：${e.message}`)
    return { id: t, stage: ent.stage, deps: [] }
  }
  let fm = {}
  let body = raw
  try {
    const parsed = parseFrontmatter(raw)
    fm = parsed.data || {}
    body = parsed.content || ''
  } catch (e) {
    err(t, `frontmatter 解析失败：${e.message}`)
  }

  // 1) frontmatter 字段齐全 + 类型
  for (const f of REQUIRED_FM) {
    if (fm[f] === undefined || fm[f] === null || fm[f] === '') err(t, `frontmatter 缺少必填字段 ${f}`)
  }
  const id = fm.id
  if (id !== ent.dir) err(t, `frontmatter id（${id}）与目录名（${ent.dir}）不一致`)
  const stage = Number(fm.stage)
  if (!Number.isInteger(stage) || stage < 1 || stage > 8) err(t, `stage 必须是 1~8 整数，当前：${fm.stage}`)
  else if (stage !== ent.stage) err(t, `frontmatter stage=${stage} 与目录 stage${ent.stage} 不一致`)
  if (!Array.isArray(fm.deps)) err(t, 'deps 必须是数组')
  if (!Array.isArray(fm.related)) err(t, 'related 必须是数组')
  if (!Array.isArray(fm.tags) && fm.tags) err(t, 'tags 必须是数组')
  if (Array.isArray(fm.tags) && (fm.tags.length < 3 || fm.tags.length > 6)) warn(t, `tags 建议 3~6 个，当前 ${fm.tags.length} 个`)

  // 1.5) frontmatter 值与 knowledge-map.json 一致性（deps/anchor/card_q/card_a/anim；related/tags 豁免）
  const mapEntry = mapIds && mapIds.get(id) ? mapIds.get(id).raw : null
  if (mapEntry) {
    const eq = (a, b) => String(a ?? '').trim() === String(b ?? '').trim()
    const fmDeps = Array.isArray(fm.deps) ? [...fm.deps].map(String).sort().join(',') : ''
    const mapDeps = Array.isArray(mapEntry.deps) ? [...mapEntry.deps].map(String).sort().join(',') : ''
    if (fmDeps !== mapDeps) err(t, `frontmatter deps 与 knowledge-map 不一致：fm=[${fmDeps}] map=[${mapDeps}]`)
    for (const k of ['anchor', 'card_q', 'card_a']) {
      if (mapEntry[k] !== undefined && mapEntry[k] !== null && mapEntry[k] !== '' && !eq(fm[k], mapEntry[k])) {
        err(t, `frontmatter ${k} 与 knowledge-map 不一致：fm="${fm[k]}" map="${mapEntry[k]}"`)
      }
    }
  }

  // 2) 六个 h2 小节逐字匹配
  for (const h of REQUIRED_H2) {
    if (!splitSection(body, h)) err(t, `缺少 h2 小节「${h}」（标题需逐字一致）`)
  }

  // 3) 图示：<figure 或 <svg
  if (!/<figure|<svg/.test(body)) err(t, '正文缺少内联 SVG 图示（需 <figure> 包 <svg>）')

  // 4) ::anim ≥1 且组件名在注册表
  const anims = [...body.matchAll(/^::anim\s+([A-Za-z0-9-]+)/gm)].map((m) => m[1])
  if (!anims.length) err(t, '缺少 ::anim 占位符（至少 1 个）')
  for (const name of anims) {
    if (!ANIM_NAMES.includes(name)) err(t, `::anim 组件「${name}」不在注册表中（见 docs/ANIM-CONTRACT.md）`)
  }
  // 知识图谱登记的动画组件必须在本页出现（规划保真）
  const mapAnim = mapEntry && mapEntry.anim
  if (mapAnim && !anims.includes(mapAnim)) err(t, `knowledge-map 登记的动画组件「${mapAnim}」未在本页 ::anim 中使用（当前：${anims.join(', ') || '无'}）`)

  // 5) ::quiz 存在
  if (!/^::quiz\s*$/m.test(body)) err(t, '缺少 ::quiz 占位符')

  // 6) 知识联系：跨阶段链接 ≥1，链接 id 存在
  const linksSec = splitSection(body, '知识联系') || ''
  const targets = [...linksSec.matchAll(/#\/t\/([A-Za-z0-9-]+)/g)].map((m) => m[1])
  if (!targets.length) err(t, '知识联系小节没有 #/t/<id> 链接')
  const known = (tid) => contentIds.has(tid) || (mapIds && mapIds.has(tid))
  for (const tid of targets) {
    if (!known(tid)) {
      // 知识图谱已登记的不算错；两者都没有 → 死链 P0；图谱缺失时降级为警告
      if (mapIds) err(t, `知识联系链接目标不存在（content 与 knowledge-map 都没有）：${tid}`)
      else warn(t, `知识联系链接目标 ${tid} 尚未写出且 knowledge-map.json 缺失，暂记警告`)
    }
  }
  let crossOk = false
  for (const tid of targets) {
    const st = contentIds.get(tid)?.stage ?? mapIds?.get(tid)?.stage ?? null
    if (st !== null && st !== stage && st >= 1) crossOk = true
  }
  if (!crossOk) {
    if (mapIds) err(t, '知识联系缺少 ≥1 条跨阶段链接（目标 stage ≠ 本页 stage）')
    else warn(t, '无法判定跨阶段链接（knowledge-map.json 缺失），暂记警告')
  }
  const lines = linksSec.split('\n').filter((l) => l.trim().startsWith('- '))
  if (lines.length < 3) warn(t, `知识联系建议「前置/后置/横向」三行结构，当前 ${lines.length} 行`)

  // 7) quiz.json
  checkQuiz(t, ent.quizPath)

  // 8) stage5 附加要求
  if (stage === 5) {
    if (!/^:::derive\s+/m.test(body)) err(t, 'stage5 必须包含 :::derive 推导面板')
    const deriveBlock = (/\n:::derive\s+([^\n]*)\n([\s\S]*?)\n:::\s*\n/.exec(body) || [])[2] || ''
    const steps = [...deriveBlock.matchAll(/^###\s*第\s*\d+\s*步/gm)].length
    if (steps < 6) err(t, `stage5 推导步骤需 ≥6（### 第 N 步），当前 ${steps}`)
    const ref = splitSection(body, '参考实现') || ''
    if (!ref) err(t, 'stage5 缺少「## 参考实现」小节')
    else if (!/```(?:js|javascript)\b/i.test(ref)) err(t, 'stage5 参考实现需含 js 代码块')
  }

  return { id, stage, deps: Array.isArray(fm.deps) ? fm.deps.map(String) : [] }
}

/* ---------------- 主流程 ---------------- */
function main() {
  const entries = scanContent()
  const kmap = loadKnowledgeMap()
  const contentIds = new Map() // id -> {stage}
  const records = []

  if (!entries.length) {
    warn('content', 'content/ 下没有找到任何知识点（stage*/<topic>/index.md）')
    if (STRICT) err('strict', 'strict 模式要求全部知识点存在')
  }

  // 第一轮：快速收集全部已写出 topic 的 id/stage（供链接与 deps 判断）
  for (const ent of entries) {
    try {
      const fm = parseFrontmatter(fs.readFileSync(ent.mdPath, 'utf8')).data || {}
      contentIds.set(typeof fm.id === 'string' && fm.id ? fm.id : ent.dir, { stage: Number(fm.stage) || ent.stage })
    } catch {
      contentIds.set(ent.dir, { stage: ent.stage })
    }
  }

  // 第二轮：逐个完整校验
  for (const ent of entries) {
    const r = validateTopic(ent, contentIds, kmap)
    records.push(r)
  }

  // deps 检查（跨 topic，第二轮：contentIds 已齐）
  for (const r of records) {
    for (const d of r.deps) {
      if (d === r.id) err(r.id, `deps 依赖自己`)
      if (contentIds.has(d)) continue
      if (kmap && kmap.has(d)) {
        const msg = `deps 前置 ${d} 已登记但尚未写出`
        if (STRICT) err(r.id, msg)
        else warn(r.id, msg + '（非 strict 不报错）')
      } else {
        err(r.id, `deps 前置 ${d} 不存在（content 与 knowledge-map 都没有）`)
      }
    }
  }

  // 依赖环检测（仅对已写出的内容构成的图）
  {
    const idset = new Set(records.map((r) => r.id))
    const adj = new Map(records.map((r) => [r.id, r.deps.filter((d) => idset.has(d))]))
    const WHITE = 0, GRAY = 1, BLACK = 2
    const color = new Map(records.map((r) => [r.id, WHITE]))
    const stack = []
    let cycle = null
    const dfs = (u) => {
      color.set(u, GRAY)
      stack.push(u)
      for (const v of adj.get(u) || []) {
        if (color.get(v) === GRAY) {
          cycle = [...stack.slice(stack.indexOf(v)), v]
          return true
        }
        if (color.get(v) === WHITE && dfs(v)) return true
      }
      color.set(u, BLACK)
      stack.pop()
      return false
    }
    for (const r of records) {
      if (color.get(r.id) === WHITE && dfs(r.id)) break
    }
    if (cycle) err('(全局)', `deps 存在循环依赖：${cycle.join(' → ')}`)
  }

  // strict：knowledge-map 登记的必须全存在
  if (STRICT) {
    if (!kmap) err('strict', 'strict 模式需要 docs/knowledge-map.json，但文件不存在')
    else {
      const missing = [...kmap.keys()].filter((id) => !contentIds.has(id))
      if (missing.length) err('strict', `knowledge-map 登记的 ${missing.length} 个知识点未写出：${missing.join(', ')}`)
    }
  }

  /* ---------------- 报告 ---------------- */
  const line = '─'.repeat(56)
  console.log(line)
  console.log(`内容校验 ${STRICT ? '（strict）' : ''}｜已检查知识点：${records.length} 个`)
  console.log(line)
  if (warnings.length) {
    console.log(`\n⚠️ 警告 ${warnings.length} 条：`)
    for (const w of warnings) console.log(`  - ${w}`)
  }
  if (errors.length) {
    console.log(`\n❌ P0 问题 ${errors.length} 条：`)
    for (const e of errors) console.log(`  - ${e}`)
    console.log(line)
    console.log('校验失败：存在 P0 问题。')
    process.exit(1)
  }
  console.log('\n✅ 校验通过：无 P0 问题。')
  console.log(line)
  process.exit(0)
}

main()
