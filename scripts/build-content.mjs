/**
 * 内容构建管线（构建期运行，Node 环境）。
 *
 * 扫描 content/stageN/<topic>/，产出（可写入 dist 或以内存 Map 返回）：
 *   data/graph.json                    地图数据（阶段/节点/坐标/依赖边/线性序）
 *   data/topics/<id>.json              { meta, html } 渲染后的正文
 *   data/quiz/<id>.questions.json      仅 stem/options/items（无答案痕迹）
 *   data/quiz/<id>.answers.json        { a: base64(XOR(答案+解析 JSON, key)) }
 *   data/search-index.json             [{id,title,stage,tags,anchor,excerpt}]
 *   content-md/stageN/<topic>/index.md 原样 raw markdown
 *
 * 占位符（与 docs/CONTENT-SPEC.md 一致）：
 *   ::anim 名字 [行内JSON] / ::anim 名字 + 紧跟 ```json 围栏
 *   ::quiz
 *   :::note 标题 ... :::
 *   :::derive 标题 ... :::
 */
import fs from 'node:fs'
import path from 'node:path'
import MarkdownIt from 'markdown-it'
import mdContainer from 'markdown-it-container'
import { ANIM_NAMES } from './anim-list.mjs'
import { parseFrontmatter } from './frontmatter.mjs'

export const SITE_TITLE = '前端学习地图'
export const SALT = 'felearn-salt-2026'
export const STORAGE_KEY = 'felearn:v1'

export const STAGES = [
  { id: 1, name: '基础三件套', color: '#3b82f6' },
  { id: 2, name: '进阶', color: '#8b5cf6' },
  { id: 3, name: '框架双栈', color: '#ec4899' },
  { id: 4, name: '工程化', color: '#f59e0b' },
  { id: 5, name: '源码解析与手写', color: '#10b981' },
  { id: 6, name: '跨端开发与优化', color: '#06b6d4' },
  { id: 7, name: '性能与质量', color: '#ef4444' },
  { id: 8, name: '面试冲刺', color: '#64748b' },
]

/* ------------------------------------------------------------------ */
/* 工具                                                                */
/* ------------------------------------------------------------------ */

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
function escapeAttr(s) {
  return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;')
}

/** 混淆：base64( XOR( JSON(obj), key ) ) */
export function xorBase64(obj, keyStr) {
  const key = Buffer.from(keyStr, 'utf8')
  const data = Buffer.from(JSON.stringify(obj), 'utf8')
  const out = Buffer.alloc(data.length)
  for (let i = 0; i < data.length; i++) out[i] = data[i] ^ key[i % key.length]
  return out.toString('base64')
}

export function stageOf(n) {
  const s = STAGES.find((x) => x.id === Number(n))
  return s || { id: Number(n) || 0, name: `阶段${n}`, color: '#94a3b8' }
}

/* ------------------------------------------------------------------ */
/* 扫描 content/                                                       */
/* ------------------------------------------------------------------ */

export function scanTopics(root) {
  const contentDir = path.join(root, 'content')
  const out = []
  if (!fs.existsSync(contentDir)) return out
  for (const stageDir of fs.readdirSync(contentDir).sort()) {
    const m = /^stage(\d+)$/.exec(stageDir)
    if (!m) continue
    const stagePath = path.join(contentDir, stageDir)
    if (!fs.statSync(stagePath).isDirectory()) continue
    for (const dir of fs.readdirSync(stagePath).sort()) {
      const mdPath = path.join(stagePath, dir, 'index.md')
      if (!fs.existsSync(mdPath)) continue
      out.push({
        dir,
        stage: Number(m[1]),
        mdPath,
        quizPath: path.join(stagePath, dir, 'quiz.json'),
      })
    }
  }
  out.sort((a, b) => a.stage - b.stage || a.dir.localeCompare(b.dir))
  return out
}

/* ------------------------------------------------------------------ */
/* markdown 渲染（占位符 → slot div）                                   */
/* ------------------------------------------------------------------ */

/** 把“::anim 名字”后紧跟的 ```json 围栏合并为行内 JSON（便于块级规则统一处理） */
function mergeFenceConfig(src, warn) {
  return src.replace(
    /^::anim[ \t]+([A-Za-z0-9-]+)[ \t]*\n```json[ \t]*\n([\s\S]*?)```[ \t]*(?:\n|$)/gm,
    (whole, name, body) => {
      try {
        return `::anim ${name} ${JSON.stringify(JSON.parse(body))}\n`
      } catch (e) {
        warn(`::anim ${name} 的 json 配置块解析失败，已忽略配置：${e.message}`)
        return `::anim ${name}\n`
      }
    }
  )
}

function createMarkdownIt(warn, env) {
  const md = new MarkdownIt({ html: true, linkify: false, breaks: false })

  // :::note 标题 ... :::
  md.use(mdContainer, 'note', {
    render(tokens, idx) {
      if (tokens[idx].nesting === 1) {
        const info = tokens[idx].info.trim().replace(/^note\s*/, '') || '提示'
        return `<aside class="note"><div class="note-title">💡 ${escapeHtml(info)}</div>\n`
      }
      return '</aside>\n'
    },
  })

  // :::derive 标题 ... :::
  md.use(mdContainer, 'derive', {
    render(tokens, idx) {
      if (tokens[idx].nesting === 1) {
        const info = tokens[idx].info.trim().replace(/^derive\s*/, '') || '从零推导'
        return `<details class="derive"><summary>🔍 ${escapeHtml(info)}</summary>\n<div class="derive-body">\n`
      }
      return '</div>\n</details>\n'
    },
  })

  // ::anim / ::quiz 块级规则
  md.block.ruler.before('fence', 'felearn_directive', (state, startLine, endLine, silent) => {
    const startPos = state.bMarks[startLine] + state.tShift[startLine]
    const maxPos = state.eMarks[startLine]
    const line = state.src.slice(startPos, maxPos).trim()
    const mq = /^::quiz\s*$/.exec(line)
    const ma = /^::anim\s+([A-Za-z0-9-]+)(?:\s+(\{.*\}))?\s*$/.exec(line)
    if (!mq && !ma) return false
    if (silent) return true
    const token = state.push('html_block', '', 0)
    if (mq) {
      const topicId = (state.env && state.env.topicId) || ''
      token.content = `<div class="quiz-slot" data-topic="${escapeHtml(topicId)}"></div>`
    } else {
      const name = ma[1]
      let cfg = {}
      if (ma[2]) {
        try {
          cfg = JSON.parse(ma[2])
        } catch (e) {
          warn(`::anim ${name} 行内 JSON 无效，已忽略配置：${e.message}`)
        }
      }
      if (cfg == null || typeof cfg !== 'object' || Array.isArray(cfg)) {
        if (ma[2]) warn(`::anim ${name} 的 config 必须是 JSON 对象，已忽略`)
        cfg = {}
      }
      token.content =
        `<div class="anim-slot" data-anim="${escapeHtml(name)}"` +
        ` data-config="${escapeAttr(JSON.stringify(cfg))}"></div>`
    }
    state.line = startLine + 1
    return true
  })

  void env
  return md
}

export function renderMarkdown(body, topicId, warn) {
  const md = createMarkdownIt(warn)
  const pre = mergeFenceConfig(body, warn)
  return md.render(pre, { topicId, warn })
}

/* ------------------------------------------------------------------ */
/* 地图布局（按阶段分组的网格布局）                                      */
/* ------------------------------------------------------------------ */

const L = { cols: 5, cellW: 232, cellH: 100, padX: 44, headH: 72, gap: 34, top: 28 }

export function computeLayout(linear, byId) {
  const byStage = new Map()
  for (const id of linear) {
    const st = byId.get(id).meta.stage
    if (!byStage.has(st)) byStage.set(st, [])
    byStage.get(st).push(id)
  }
  const width = L.padX * 2 + L.cols * L.cellW
  let y = L.top
  const pos = {}
  const stageAnchors = []
  for (const stage of STAGES) {
    const ids = byStage.get(stage.id) || []
    if (!ids.length) continue
    stageAnchors.push({ stage: stage.id, x: L.padX, y: y + 30 })
    y += L.headH
    ids.forEach((id, i) => {
      const r = Math.floor(i / L.cols)
      const c = i % L.cols
      pos[id] = {
        x: L.padX + c * L.cellW + L.cellW / 2,
        y: y + r * L.cellH + L.cellH / 2,
      }
    })
    y += Math.ceil(ids.length / L.cols) * L.cellH + L.gap
  }
  return { width, height: Math.max(y, 400), pos, stageAnchors, cell: { w: 200, h: 76 } }
}

/* ------------------------------------------------------------------ */
/* 主流程                                                              */
/* ------------------------------------------------------------------ */

export function buildSite({ root, outDir } = {}) {
  const warnings = []
  const files = new Map()
  const entries = scanTopics(root)
  const topics = []

  for (const ent of entries) {
    const warn = (msg) => warnings.push(`${ent.dir}: ${msg}`)
    let raw
    try {
      raw = fs.readFileSync(ent.mdPath, 'utf8')
    } catch (e) {
      warnings.push(`${ent.dir}: index.md 读取失败 ${e.message}`)
      continue
    }
    let fm = {}
    let body = raw
    try {
      const parsed = parseFrontmatter(raw)
      fm = parsed.data || {}
      body = parsed.content || ''
    } catch (e) {
      warn(`frontmatter 解析失败：${e.message}`)
    }
    const id = typeof fm.id === 'string' && fm.id ? fm.id : ent.dir
    const stage = Number.isInteger(Number(fm.stage)) ? Number(fm.stage) : ent.stage

    const meta = {
      id,
      title: String(fm.title || id),
      stage,
      deps: Array.isArray(fm.deps) ? fm.deps.map(String) : [],
      tags: Array.isArray(fm.tags) ? fm.tags.map(String) : [],
      anchor: String(fm.anchor || ''),
      card_q: String(fm.card_q || ''),
      card_a: String(fm.card_a || ''),
      related: Array.isArray(fm.related) ? fm.related.map(String) : [],
    }

    let html = ''
    try {
      html = renderMarkdown(body, id, warn)
    } catch (e) {
      warn(`markdown 渲染失败：${e.message}`)
      html = `<p>⚠️ 本页正文渲染失败，请检查 markdown 语法。</p>`
    }

    // quiz 拆分与混淆
    let quizSplit = null
    if (fs.existsSync(ent.quizPath)) {
      try {
        const q = JSON.parse(fs.readFileSync(ent.quizPath, 'utf8'))
        const list = Array.isArray(q.questions) ? q.questions : []
        const questions = list.map((qq) => ({
          id: String(qq.id || ''),
          type: String(qq.type || ''),
          stem: String(qq.stem || ''),
          ...(Array.isArray(qq.options) ? { options: qq.options } : {}),
          ...(Array.isArray(qq.items) ? { items: qq.items } : {}),
        }))
        const answers = list.map((qq) => ({
          id: String(qq.id || ''),
          answer: qq.answer,
          ...(qq.accept !== undefined ? { accept: qq.accept } : {}),
          ...(qq.explanation !== undefined ? { explanation: qq.explanation } : {}),
          ...(qq.perOption !== undefined ? { perOption: qq.perOption } : {}),
        }))
        quizSplit = { questions, answers }
      } catch (e) {
        warn(`quiz.json 解析失败：${e.message}`)
      }
    } else {
      warn('缺少 quiz.json（判题占位符将无法加载例题）')
    }

    topics.push({ meta, html, rawMd: raw, quiz: quizSplit })
  }

  /* ---- graph：拓扑排序 + 布局 ---- */
  const byId = new Map(topics.map((t) => [t.meta.id, t]))
  const edges = []
  const seenEdge = new Set()
  for (const t of topics) {
    for (const d of t.meta.deps) {
      if (!byId.has(d)) continue // 未写入的依赖忽略（校验器负责报错），保证构建永远成功
      const k = `${d}->${t.meta.id}`
      if (seenEdge.has(k)) continue
      seenEdge.add(k)
      edges.push({ from: d, to: t.meta.id })
    }
  }

  // Kahn 拓扑排序，tie-break：stage 升序 → id 字典序（确定性）
  const indeg = new Map(topics.map((t) => [t.meta.id, 0]))
  const adj = new Map(topics.map((t) => [t.meta.id, []]))
  for (const e of edges) {
    adj.get(e.from).push(e.to)
    indeg.set(e.to, indeg.get(e.to) + 1)
  }
  const stageOfId = (id) => byId.get(id).meta.stage
  const cmp = (a, b) => stageOfId(a) - stageOfId(b) || a.localeCompare(b)
  const ready = topics.map((t) => t.meta.id).filter((id) => indeg.get(id) === 0).sort(cmp)
  const linear = []
  while (ready.length) {
    const id = ready.shift()
    linear.push(id)
    for (const nx of adj.get(id)) {
      indeg.set(nx, indeg.get(nx) - 1)
      if (indeg.get(nx) === 0) ready.push(nx)
      ready.sort(cmp)
    }
  }
  if (linear.length < topics.length) {
    const rest = topics
      .map((t) => t.meta.id)
      .filter((id) => !linear.includes(id))
      .sort(cmp)
    warnings.push(`依赖存在环，以下知识点跳过拓扑排序追加在末尾：${rest.join(', ')}`)
    linear.push(...rest)
  }

  // orderHint：阶段内顺序（按线性序）
  const hintCount = new Map()
  for (const id of linear) {
    const st = stageOfId(id)
    const n = hintCount.get(st) || 0
    hintCount.set(st, n + 1)
    byId.get(id).orderHint = n
  }

  const layout = computeLayout(linear, byId)

  const graph = {
    site: { title: SITE_TITLE },
    stages: STAGES,
    topics: topics.map((t) => ({
      ...t.meta,
      orderHint: t.orderHint,
      x: Math.round(layout.pos[t.meta.id].x),
      y: Math.round(layout.pos[t.meta.id].y),
    })),
    edges,
    linearOrder: linear,
    layout: {
      width: layout.width,
      height: layout.height,
      node: layout.cell,
      stageAnchors: layout.stageAnchors,
    },
  }

  /* ---- 输出文件 ---- */
  files.set('data/graph.json', JSON.stringify(graph))

  const searchIndex = []
  for (const t of topics) {
    files.set(`data/topics/${t.meta.id}.json`, JSON.stringify({ meta: t.meta, html: t.html }))
    if (t.quiz) {
      files.set(
        `data/quiz/${t.meta.id}.questions.json`,
        JSON.stringify({ topic: t.meta.id, questions: t.quiz.questions })
      )
      files.set(
        `data/quiz/${t.meta.id}.answers.json`,
        JSON.stringify({ a: xorBase64({ answers: t.quiz.answers }, t.meta.id + SALT) })
      )
    }
    const excerpt = t.html
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&[a-zA-Z#0-9]+;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 600)
    searchIndex.push({
      id: t.meta.id,
      title: t.meta.title,
      stage: t.meta.stage,
      tags: t.meta.tags,
      anchor: t.meta.anchor,
      excerpt,
    })
  }
  files.set('data/search-index.json', JSON.stringify(searchIndex))

  // raw markdown 原样复制（每个 topic 一份，直接遍历 topics）
  for (const t of topics) {
    files.set(`content-md/stage${t.meta.stage}/${t.meta.id}/index.md`, t.rawMd)
  }

  // 冒烟断言：content-md 必须恰好每 topic 一份，防止静默缺失/覆盖溜过构建
  const mdFiles = [...files.keys()].filter(
    (k) => k.startsWith('content-md/') && k.endsWith('/index.md')
  )
  if (mdFiles.length !== topics.length) {
    const expected = new Set(
      topics.map((t) => `content-md/stage${t.meta.stage}/${t.meta.id}/index.md`)
    )
    const actual = new Set(mdFiles)
    const missing = [...expected].filter((k) => !actual.has(k))
    throw new Error(
      `content-md 冒烟断言失败：期望 ${topics.length} 份 index.md，实际仅 ${mdFiles.length} 份。` +
        (missing.length ? `缺失：${missing.join('、')}` : '（可能存在重复 id+stage 导致覆盖）')
    )
  }

  /* ---- 落盘或返回内存 ---- */
  if (outDir) {
    for (const [rel, content] of files) {
      const abs = path.join(outDir, rel)
      fs.mkdirSync(path.dirname(abs), { recursive: true })
      fs.writeFileSync(abs, content)
    }
  }

  return {
    files,
    warnings,
    graph,
    stats: {
      topics: topics.length,
      files: files.size,
      quiz: topics.filter((t) => t.quiz).length,
    },
  }
}
