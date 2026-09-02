/**
 * 宽容的 frontmatter 解析：先走标准 js-yaml（gray-matter），
 * 失败（如未加引号的值里含 ": "，CONTENT-SPEC 示例即如此）时退回逐行解析。
 */
import Matter from 'gray-matter'

function tolerantYamlParse(text) {
  const data = {}
  for (const line of String(text).split('\n')) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const m = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/.exec(t)
    if (!m) continue
    let v = m[2].trim().replace(/^['"]|['"]$/g, '')
    if (v.startsWith('[') && v.endsWith(']')) {
      v = v
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean)
    } else if (/^-?\d+$/.test(v)) {
      v = parseInt(v, 10)
    } else if (v === 'true') {
      v = true
    } else if (v === 'false') {
      v = false
    }
    data[m[1]] = v
  }
  return data
}

export function parseFrontmatter(raw) {
  try {
    const parsed = Matter(raw)
    if (parsed.data && Object.keys(parsed.data).length) return { data: parsed.data, content: parsed.content }
  } catch {
    /* fall through to tolerant parser */
  }
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw)
  if (!m) return { data: {}, content: raw }
  return { data: tolerantYamlParse(m[1]), content: raw.slice(m[0].length) }
}
