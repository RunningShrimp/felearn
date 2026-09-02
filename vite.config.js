import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { buildSite } from './scripts/build-content.mjs'

const ROOT = path.dirname(fileURLToPath(import.meta.url))

/**
 * 内容管线插件：
 * - build：在 closeBundle（dist 已产出）后把 data/*.json、content-md/** 写入 dist。
 * - dev：用中间件即时生成 /data/**、/content-md/**（无需落盘）。
 * 这样无论 content/ 里只有 1 个知识点还是 60 个，构建都能成功。
 */
function felearnContent() {
  return {
    name: 'felearn-content-pipeline',
    closeBundle() {
      const outDir = path.join(ROOT, 'dist')
      const { files, warnings, stats } = buildSite({ root: ROOT, outDir })
      for (const w of warnings) console.warn(`[content] 警告: ${w}`)
      console.log(
        `[content] 已生成 ${stats.topics} 个知识点 / ${stats.files} 个数据文件` +
          (stats.quiz ? ` / ${stats.quiz} 份例题` : '')
      )
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        let url
        try {
          url = decodeURIComponent((req.url || '').split('?')[0])
        } catch {
          return next()
        }
        if (!url.startsWith('/data/') && !url.startsWith('/content-md/')) return next()
        const rel = url.slice(1)
        const { files } = buildSite({ root: ROOT })
        const body = files.get(rel)
        if (body == null) {
          res.statusCode = 404
          res.end('not found')
          return
        }
        res.setHeader(
          'Content-Type',
          rel.endsWith('.json')
            ? 'application/json; charset=utf-8'
            : 'text/markdown; charset=utf-8'
        )
        res.setHeader('Cache-Control', 'no-store')
        res.end(body)
      })
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [felearnContent()],
  build: {
    target: 'es2019',
    chunkSizeWarningLimit: 900,
  },
  server: {
    port: 5173,
  },
})
