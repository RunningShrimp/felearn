---
id: s4-vite
title: Vite 原理与配置
stage: 4
deps: [s4-esm-cjs, s4-npm-pnpm]
tags: [vite, 构建, esbuild, rollup]
anchor: 开发按需 ESM，生产 Rollup 收官
card_q: Vite 为什么冷启动比 webpack 快？
card_a: dev 不打包全量 bundle：esbuild 预构建依赖，源码按浏览器 ESM 请求按需编译返回，改文件只需失效单模块 HMR；webpack 则需先把整棵依赖图打包完。
related: [s5-mini-bundler, s7-lazyload-codesplit]
---

# Vite 原理与配置

## 小白讲解

你写的代码是 `.vue`、`.tsx`、`.scss` 这样的文件，而浏览器只认识 HTML、CSS 和 JavaScript——中间必须有一个"翻译 + 组装"的角色：开发时把浏览器看不懂的文件**当场翻译**成 JS/CSS，上线前再把散装源码加工成少量优化过的静态文件。这个角色就是**构建工具**，**Vite**（法语"快"）是当下最主流的一个。

### 开发时为什么不打包（本页核心）

传统的 webpack 有个"先苦后甜"的启动流程：从入口文件出发，把整棵依赖图（项目中所有互相 import 的模块）**全部打包成一两个 bundle**，打包完毕才启动开发服务器——项目越大，这个"等打包"的过程越漫长，几百个模块就要等几十秒。

Vite 换了一个思路：现代浏览器**原生支持 ES Module**（见上一页），浏览器自己看到 `import { x } from './a.js'` 就会**主动发请求**去拿 a.js。于是 Vite 的开发服务器什么都不用提前做，只需要"守株待兔"：浏览器请求哪个文件，它就把**那一个文件**即时编译成 ESM 格式返回。启动一个几百上千个模块的项目，冷启动（从头开始启动）也只要几百毫秒，因为启动时**源码**不打包（第三方依赖的预构建只在首次执行、随后缓存复用）。

改文件时同样受益：你改了某个 `.vue` 文件，Vite 只让**这一个模块**失效，重新编译它，再通过 **HMR**（Hot Module Replacement，热模块替换——浏览器不刷新整页、只把新模块换进去）推给浏览器，改完代码几乎是"眨眼间"页面就更新。

<figure>
  <svg width="100%" viewBox="0 0 560 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="webpack 全量打包与 Vite 按需编译启动时序对比">
    <defs>
      <marker id="arrow-vite" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b"/>
      </marker>
    </defs>
    <text x="20" y="34" font-size="13" fill="#be123c" font-weight="bold">webpack：先打包，后启动</text>
    <rect x="20" y="46" width="330" height="40" rx="8" fill="#fee2e2" stroke="#dc2626" stroke-width="1.6"/>
    <text x="185" y="71" font-size="12" text-anchor="middle" fill="#991b1b">从入口打包完整棵依赖图（几秒 ~ 几十秒）</text>
    <rect x="382" y="46" width="158" height="40" rx="8" fill="#f1f5f9" stroke="#64748b" stroke-width="1.6"/>
    <text x="461" y="71" font-size="12" text-anchor="middle" fill="#334155">然后浏览器才能用</text>
    <line x1="350" y1="66" x2="380" y2="66" stroke="#64748b" stroke-width="1.6" marker-end="url(#arrow-vite)"/>
    <text x="20" y="136" font-size="13" fill="#15803d" font-weight="bold">Vite：先启动，按需编译</text>
    <rect x="20" y="148" width="150" height="40" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.6"/>
    <text x="95" y="173" font-size="12" text-anchor="middle" fill="#166534">启动服务器（毫秒级）</text>
    <rect x="205" y="148" width="150" height="40" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.6"/>
    <text x="280" y="173" font-size="12" text-anchor="middle" fill="#166534">浏览器请求某文件</text>
    <rect x="390" y="148" width="150" height="40" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.6"/>
    <text x="465" y="173" font-size="12" text-anchor="middle" fill="#166534">Vite 即时编译返回</text>
    <line x1="170" y1="168" x2="203" y2="168" stroke="#64748b" stroke-width="1.6" marker-end="url(#arrow-vite)"/>
    <line x1="355" y1="168" x2="388" y2="168" stroke="#64748b" stroke-width="1.6" marker-end="url(#arrow-vite)"/>
    <path d="M 465 148 C 465 118, 280 118, 280 146" fill="none" stroke="#a3a3a3" stroke-width="1.4" stroke-dasharray="5 4" marker-end="url(#arrow-vite)"/>
    <text x="373" y="122" font-size="10" fill="#737373">每个 import 都是一次请求，逐个按需编译</text>
    <text x="20" y="222" font-size="11" fill="#64748b">改一个文件 → 只失效该模块 → 重新编译它 → HMR 推送（不用重打包整棵依赖图）</text>
  </svg>
  <figcaption>启动时序对比：webpack 先把整棵依赖图打包完才可用；Vite 先起服务器，浏览器请求哪个文件就即时编译哪个。</figcaption>
</figure>

### esbuild 预构建：先把 node_modules 整理好

第三方依赖有两个麻烦：一是很多包是 CJS 格式（浏览器不认，见"ES Module 与 CommonJS"页）；二是有些包被拆成成百上千个小文件，如果让浏览器逐个请求会把请求队列挤爆。所以 Vite 首次启动时会用 **esbuild**（Go 语言编写的打包器，速度比 JS 工具链快一个数量级）对依赖做**预构建**：统一转成 ESM、把碎片文件合并成少量文件，结果缓存在 `node_modules/.vite` 里，依赖没变下次启动直接复用。注意：预构建**只处理第三方依赖，不打包你的源码**——源码始终按需逐个编译。

### 生产怎么打包：Rollup 收官

开发时"不打包"的策略到了生产要反转过来：几百个零散请求在线上网络里反而更慢（请求排队、无法整体压缩），所以 `vite build` 会切换到 **Rollup** 打包器完成收尾：tree-shaking 摇掉没用的导出、代码分割（把动态 import 的页面拆成独立 chunk 按需加载）、压缩混淆。记住本页口诀的完整两半：**开发按需 ESM，生产 Rollup 收官**。

### 常用配置速览

```js
// vite.config.js —— Vite 的配置文件（运行在 Node 环境）
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],                     // 插件：让 Vite 认识 .vue 单文件组件
  resolve: {
    alias: { '@': '/src' },             // 路径别名：import x from '@/utils' 等价于 /src/utils
  },
  server: {
    port: 5173,                         // dev 服务器端口
    proxy: {                            // 开发期代理：把 /api 开头的请求转发给后端，绕开跨域
      '/api': { target: 'http://localhost:3000', changeOrigin: true },
    },
  },
})
```

环境变量放在项目根目录的 `.env` 文件里，写 `VITE_BASE_URL=...`；代码里用 `import.meta.env.VITE_BASE_URL` 读取。只有带 `VITE_` 前缀的变量才会暴露给前端代码——这是防止把数据库密码这类服务端机密打进浏览器包的防线。

### 常见误区

- **误区一："Vite 生产也不打包"。** 错。"不打包"只是开发阶段的策略，生产构建照样由 Rollup 完整打包、分割、压缩。
- **误区二："预构建会把我的业务代码也打成一个 bundle"。** 不会。预构建只处理 `node_modules` 里的依赖，你的源码始终按需逐文件编译。
- **误区三："改了 vite.config.js 会像源码一样热更新"。** 不会。配置文件不像源码那样热更新；不过 Vite 检测到它变化会**自动重启 dev server**（终端会提示 restarting），等几秒即可，个别重启失败的场景才需要手动 Ctrl+C 再起。

## 生活类比

**类比一：自助宴 vs 现点现做。** webpack 像**自助宴的后厨**：必须把全桌两百道菜全部做完端上（打包完整棵依赖图），你才能动第一筷子（页面才可用），菜越多等得越久。Vite 像**现点现做的档口**：你说要哪道菜（浏览器请求哪个模块），师傅就炒哪道（即时编译哪个文件），第一口上得飞快；中途你想改一道菜（改一个文件），只需重炒那一道再端上来（HMR），完全不用整桌推倒重来。

**类比二：散装糖称重 vs 超市组合装。** node_modules 里的依赖原本像货架上散装的一粒粒糖（一个包几百个小文件），颗颗都要扫码称重（浏览器逐个请求）会把结账队伍堵死。esbuild 预构建就像超市提前把它们装成几大包组合装、贴好标签（转 ESM + 合并文件），你结账时一提就走。而你自己书包里的东西（业务源码）还是逐件按需拿——因为它们经常变，提前打包反而浪费。

## 交互动画

这次换一个真实视角：Vite 开发时的入口其实是 `index.html`——浏览器先拿到它，再顺着里面的 import 一层一层发请求拉取模块。请点"下一步"逐步播放，观察依赖如何被**按需**逐层展开：每一步都对应一次"浏览器请求 + Vite 即时编译"，而不是提前打包好的大文件一次给完。看到最后合并产物那一步时，可以联想到生产环境正是换成 Rollup 来做这件事。

::anim bundler-flow
```json
{"entry":"index.html","modules":[{"name":"index.html","deps":["main.js"]},{"name":"main.js","deps":["App.vue","style.css"]},{"name":"App.vue","deps":["utils.js"]},{"name":"utils.js","deps":[]},{"name":"style.css","deps":[]}]}
```

## 动手检验

学完就练：开发为什么快、预构建动了谁、生产交给谁，三道小题检验你是否真懂了 Vite 的两副面孔（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[ES Module 与 CommonJS](#/t/s4-esm-cjs) —— "开发时不打包"的地基是浏览器原生 ESM；[npm 与 pnpm 依赖管理](#/t/s4-npm-pnpm) —— 预构建加工的对象正是 node_modules 里的依赖包。
- **后置知识**：[手写简易打包器](#/t/s5-mini-bundler) —— 依赖图 → 模块包装 → chunk 的完整流程，正是 Rollup 在生产构建时做的事。
- **横向联系**（跨阶段）：[懒加载与代码分割](#/t/s7-lazyload-codesplit) —— Rollup 的 chunk 分割策略直接决定线上按需加载的包体积与首屏速度，构建与优化在这里接轨。

## 记忆锚点

> 🧠 **口诀**：开发按需 ESM，生产 Rollup 收官
>
> 🃏 **复习卡片**
> **问**：Vite 为什么冷启动比 webpack 快？
> **答**：dev 不打包全量 bundle：esbuild 预构建依赖，源码按浏览器 ESM 请求按需编译返回，改文件只需失效单模块 HMR；webpack 则需先把整棵依赖图打包完。
