# 前端学习地图（felearn）

一个部署在 GitHub Pages 的**纯静态**前端交互式学习站点：60 个知识点（八阶段）组成 SVG 学习地图，每个知识点带小白讲解、交互动画、随堂判题、间隔复习（SM-2 简化）与错题本。全部判题/进度/复习逻辑在浏览器内完成，进度保存在 localStorage（`felearn:v1`），无任何服务端。

## 本地开发

```bash
npm install        # 安装依赖（vite / markdown-it / gray-matter 等）
npm run dev        # 开发服务器 http://localhost:5173（内容管线以中间件即时生成）
npm run build      # 产出 dist/（含 data/*.json 与 content-md/**）
npm run preview    # 本地预览 dist
npm run validate:content   # 校验 content/**（--strict 附加“知识图谱登记的必须全部存在”）
```

## 目录结构

```
index.html                 站点入口（hash 路由 #/ #/t/<id> #/wrong #/review）
vite.config.js             Vite 配置（base:'./' + 内容管线插件）
scripts/
  build-content.mjs        内容管线：扫描 content/** → dist/data/**（graph/topics/quiz/search-index）
  validate-content.mjs     内容校验器（frontmatter/小节/占位符/quiz/依赖环，--strict）
  anim-list.mjs            20 个动画组件的注册名单（单一来源）
content/
  stage<N>/<topic-id>/
    index.md               frontmatter + 正文（占位符 ::anim ::quiz :::note :::derive）
    quiz.json              例题与解析（构建期答案被分离混淆）
docs/
  CONTENT-SPEC.md          写作规格（lesson-writer 依据）
  ANIM-CONTRACT.md         动画组件契约（20 个组件的 config schema）
  knowledge-map.json       知识图谱索引（id 登记，防死链）
src/
  main.js / router.js      入口与 hash 路由
  api.js                   数据加载 + quiz 答案 XOR/base64 解码
  store.js                 进度模块（localStorage，SM-2 简化复习）
  quiz.js                  判题组件（single/multi/judge/fill/sort）
  search.js                全站搜索（search-index.json 前端过滤）
  views/                   地图 / 知识点 / 错题本 / 复习 四个页面
  anims/                   动画引擎 + 20 个注册动画组件
  styles/main.css          全站样式（深色，移动端适配）
.github/workflows/deploy.yml  push main → 构建并部署 GitHub Pages
```

## 内容管线（构建期）

`content/stage*/<topic>/` 下的每个 `index.md` 会被解析为：

- `dist/data/graph.json` —— 阶段/节点坐标（按阶段分组网格布局）/依赖边/拓扑线性序
- `dist/data/topics/<id>.json` —— `{ meta, html }`（占位符已替换为组件 slot）
- `dist/data/quiz/<id>.questions.json` —— 仅题干与选项（无答案痕迹）
- `dist/data/quiz/<id>.answers.json` —— `{ a: base64(XOR(答案+解析, topicId+'felearn-salt-2026')) }`
- `dist/data/search-index.json` —— 搜索索引（标题/标签/口诀/正文前 600 字）
- `dist/content-md/stage*/<topic>/index.md` —— 原始 markdown 存档

管线对内容缺失宽容：只有 1 个知识点也能构建成功（不存在的依赖边自动忽略并告警）。

## 一键部署到 GitHub Pages

1. 在 GitHub 新建一个仓库（Public）。
2. 本地执行：

   ```bash
   git init
   git add -A
   git commit -m "init: 前端学习地图"
   git branch -M main
   git remote add origin https://github.com/<你的用户名>/<仓库名>.git
   git push -u origin main
   ```

3. 打开仓库 **Settings → Pages → Build and deployment → Source 选择 “GitHub Actions”**。
4. 之后每次 push 到 `main`，`.github/workflows/deploy.yml` 会自动：`npm ci → validate → build → deploy`。
5. 稍等一两分钟，访问 `https://<你的用户名>.github.io/<仓库名>/` 即可。

> 产物全部为相对路径（`base: './'`），部署在任意子路径都能直接打开，无需配置仓库名。
