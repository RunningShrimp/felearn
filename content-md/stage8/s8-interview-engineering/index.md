---
id: s8-interview-engineering
title: 工程化与浏览器高频面试题精讲
stage: 8
deps: [s2-browser-render, s4-vite]
tags: [面试, 工程化, 浏览器, 构建]
anchor: 被问现象答原理，被问优化给清单，收尾给取舍
card_q: 被问'从输入 URL 到页面展示'怎么答出层次？
card_a: 按 DNS→TCP/TLS→HTTP→解析构建 DOM/CSSOM→布局绘制合成→缓存介入的主线答，每步加可优化点（预解析/CDN/缓存策略/关键渲染路径），体现体系化。
related: [s7-first-screen]
---

# 工程化与浏览器高频面试题精讲

## 小白讲解

工程化与浏览器题有一个共同气质：**考的是「为什么」而不是「是什么」**。API 谁都会用，面试官想知道的是你懂不懂它背后的机制——Vite 为什么快、304 是怎么发生的、为什么有跨域限制。所以本页答题心法一句话：**被问现象答原理，被问优化给清单，收尾给取舍**：被问一个现象，先答底层原理；被问「怎么优化」，别只报一招，按层给一套清单并说明取舍。

### 主线题：把「输入 URL」当成答题地图

「从输入 URL 到页面展示发生了什么」是工程侧的万能开场题，也是后面一半题目的地图：它能串起 DNS、TCP/TLS、HTTP、渲染流水线、缓存五块知识。标准答法是**按时间主线逐段走，每段补一个可优化点**（DNS 预解析/CDN、连接复用、缓存策略、关键渲染路径、合成层优化）。答出主线只算及格，每段都能带上优化点才显体系化——这张地图记住一张，能覆盖至少五道题。

<figure>
  <svg width="100%" viewBox="0 0 560 270" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="从输入 URL 到页面展示的答题地图">
    <rect x="12" y="46" width="100" height="46" rx="8" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
    <text x="62" y="66" font-size="12" font-weight="bold" text-anchor="middle" fill="#1d4ed8">DNS 解析</text>
    <text x="62" y="83" font-size="10" text-anchor="middle" fill="#475569">预解析/CDN</text>
    <rect x="126" y="46" width="100" height="46" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
    <text x="176" y="66" font-size="12" font-weight="bold" text-anchor="middle" fill="#15803d">TCP/TLS</text>
    <text x="176" y="83" font-size="10" text-anchor="middle" fill="#475569">连接复用</text>
    <rect x="240" y="46" width="100" height="46" rx="8" fill="#fef9c3" stroke="#ca8a04" stroke-width="2"/>
    <text x="290" y="66" font-size="12" font-weight="bold" text-anchor="middle" fill="#a16207">HTTP 请求</text>
    <text x="290" y="83" font-size="10" text-anchor="middle" fill="#475569">强缓存/协商缓存</text>
    <rect x="354" y="46" width="100" height="46" rx="8" fill="#ffedd5" stroke="#ea580c" stroke-width="2"/>
    <text x="404" y="66" font-size="12" font-weight="bold" text-anchor="middle" fill="#c2410c">解析构建</text>
    <text x="404" y="83" font-size="10" text-anchor="middle" fill="#475569">关键 CSS/defer</text>
    <rect x="468" y="46" width="84" height="46" rx="8" fill="#f3e8ff" stroke="#9333ea" stroke-width="2"/>
    <text x="510" y="66" font-size="12" font-weight="bold" text-anchor="middle" fill="#7e22ce">布局绘制</text>
    <text x="510" y="83" font-size="10" text-anchor="middle" fill="#475569">合成层</text>
    <line x1="112" y1="69" x2="122" y2="69" stroke="#64748b" stroke-width="2" marker-end="url(#ar3)"/>
    <line x1="226" y1="69" x2="236" y2="69" stroke="#64748b" stroke-width="2" marker-end="url(#ar3)"/>
    <line x1="340" y1="69" x2="350" y2="69" stroke="#64748b" stroke-width="2" marker-end="url(#ar3)"/>
    <line x1="454" y1="69" x2="464" y2="69" stroke="#64748b" stroke-width="2" marker-end="url(#ar3)"/>
    <defs>
      <marker id="ar3" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#64748b"/></marker>
    </defs>
    <rect x="40" y="140" width="480" height="86" rx="10" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="6 4"/>
    <text x="280" y="168" font-size="13" font-weight="bold" text-anchor="middle" fill="#334155">答题要领：主线 + 每段一个可优化点</text>
    <text x="280" y="192" font-size="12" text-anchor="middle" fill="#64748b">「DNS 之后浏览器按 IP 建连拿资源；强缓存直接本地用，</text>
    <text x="280" y="210" font-size="12" text-anchor="middle" fill="#64748b">过期走协商 304；解析渲染按流水线走，重排重绘要会讲」</text>
  </svg>
  <figcaption>「输入 URL」答题地图：五个主线段各挂一个可优化点，体系化感立刻不同。</figcaption>
</figure>

### 工程题的四个板块

工程化题集中在四块：**构建工具（Vite/Rollup、tree-shaking）、模块化（ESM/CJS）、依赖管理与协作（npm/pnpm、Git、规范）**，外加 **TypeScript** 这个常驻嘉宾。它们的答题骨架几乎都是「解决什么问题 → 怎么解决 → 代价与取舍」，和原理题同构，只是主角从运行时换成了编译期。

### 「优化给清单」的分层口诀

被问性能/优化类问题，按「**资源层 → 渲染层 → 逻辑层**」三组报方案：资源层（压缩、分割、懒加载、CDN、缓存）、渲染层（合成层、避免重排、骨架屏）、逻辑层（防抖节流、长任务切片）。给清单的同时点名取舍（比如分割过碎会增加请求数），面试官就知道你不是背的。

### 真题精讲（12 道）

每题自答 → 对照骨架 → 回链补原理。工程题的追问往往落在「具体数字/具体配置」，追问预警里都标了。

### Q1 从输入 URL 到页面展示，发生了什么？

**面试官为什么问它**：万能开场题，一次考查网络、渲染、缓存的知识面与表达条理，5 分钟内就能给候选人画像。
**满分答题骨架**：
1. DNS：域名解析成 IP（浏览器缓存→系统缓存→递归查询），可提 dns-prefetch 与 CDN 调度。
2. 连接与请求：TCP 三次握手、TLS 握手，然后发 HTTP 请求；提 keep-alive/HTTP2 多路复用。
3. 缓存介入：强缓存命中直接本地用；过期走协商缓存，304 则复用本地副本。
4. 渲染主线：解析 HTML 建 DOM 树、解析 CSS 建 CSSOM → 合成渲染树 → 布局 → 绘制 → 合成；JS 可能阻塞解析，用 defer/async。
**追问预警**：「HTTPS 握手过程」；「首屏能怎么优化」（立刻进入下一题的领域）。
**回链**：[首屏性能优化](#/t/s7-first-screen)、[浏览器渲染原理与重排重绘](#/t/s2-browser-render)

### Q2 什么是重排和重绘？怎么减少？

**面试官为什么问它**：渲染性能的第一题，答得出「合成层」说明有真实的性能调优经验。
**满分答题骨架**：
1. 一句定义：重排（reflow）是几何信息重新计算（布局），重绘（repaint）是像素重新画；**重排必然引发重绘，重绘不一定重排**。
2. 触发分点：改宽高/位置/字号触发重排；改颜色/可见性只触发重绘；改 transform/opacity 走合成，几乎不占主线程。
3. 优化清单：批量改样式（改 class）、读写分离避免强制同步布局、动画只用 transform/opacity、离屏操作用文档碎片、合理用 will-change。
4. 收尾：用 DevTools 的 Performance 面板验证优化前后，不凭感觉。
**追问预警**：「什么是强制同步布局」（读 offsetTop 前刚写过样式，被迫立即重排）；「will-change 滥用的代价」（占内存、层爆炸）。
**回链**：[浏览器渲染原理与重排重绘](#/t/s2-browser-render)

### Q3 强缓存和协商缓存的完整流程？

**面试官为什么问它**：缓存在面试里出场率极高，因为它同时考 HTTP 协议与工程落地（打包 hash 命名）。
**满分答题骨架**：
1. 一句定义：强缓存是浏览器直接用本地副本不发请求（Expires/Cache-Control: max-age）；协商缓存是过期后问服务器「变没变」，没变回 304 继续用本地。
2. 协商字段：ETag/If-None-Match（内容指纹）与 Last-Modified/If-Modified-Since（修改时间），ETag 优先。
3. 流程分点：有缓存且新鲜 → 用；过期 → 带 If-None-Match 请求 → 服务器比对 → 304 用本地 / 200 返回新资源并更新缓存。
4. 工程实践：HTML 用 no-cache 每次协商，带内容 hash 的 JS/CSS 设一年强缓存，发布即失效。
**追问预警**：「304 和 from disk cache 的区别」（前者经过网络确认，后者完全没发请求）；「刷新与强刷的区别」（强刷绕过缓存）。
**回链**：[HTTP/HTTPS 与缓存](#/t/s2-http-cache)

### Q4 跨域是怎么回事？怎么解决？

**面试官为什么问它**：每个项目都会撞上，考同源策略的理解深度与真实解决方案。
**满分答题骨架**：
1. 一句定义：同源策略是浏览器的安全机制，协议/域名/端口任一不同即「非同源」，（简单请求）浏览器拦截的是**响应的读取**，请求本身已发出；非简单请求则卡在预检，真实请求不会发出。
2. 主解法 CORS：服务端返回 Access-Control-Allow-Origin 等响应头放行；非简单请求（如带自定义头、Content-Type 为 json 的 POST）会先发 OPTIONS 预检。
3. 开发环境：用 devServer 代理（Vite/webpack 的 proxy），让请求「看起来同源」。
4. 边界收尾：带 cookie 需前端 withCredentials + 服务端指定具体 origin（不能是 *）；JSONP 只支持 GET，已属历史方案。
**追问预警**：「简单请求的判定条件」；「为什么跨域限制是浏览器行为而不是服务器行为」（curl 不受限制）。
**回链**：[跨域与同源策略](#/t/s2-cors)

### Q5 XSS 和 CSRF 的原理与防御？

**面试官为什么问它**：安全题考「攻防成对」的思维，答完攻击面必须立刻跟上防御面。
**满分答题骨架**：
1. XSS 一句：把恶意脚本注入页面让其他用户执行，分存储型/反射型/DOM 型。
2. XSS 防御：输出转义、CSP 限制脚本来源、cookie 加 HttpOnly、不把不可信内容塞进 innerHTML/v-html。
3. CSRF 一句：借用户在目标站已登录的身份，从第三方页面伪造请求（浏览器自动带 cookie）。
4. CSRF 防御：CSRF Token 校验、cookie 设 SameSite、校验 Origin/Referer。
**追问预警**：「SameSite 三个取值的含义」（Strict/Lax/None）；「CSP 是什么」（内容安全策略，白名单机制）。
**回链**：[XSS/CSRF 安全基础](#/t/s2-security-xss-csrf)

### Q6 ESM 和 CommonJS 有什么区别？

**面试官为什么问它**：模块化是工程化的地基，答得清它，Vite/tree-shaking 的题都能接得住。
**满分答题骨架**：
1. 一句定义：CommonJS 是 Node 的社区方案，运行时同步加载（require/module.exports）；ESM 是语言标准，静态结构（import/export）。
2. 差异分点：ESM 静态可分析——编译期就能确定依赖关系，所以能 tree-shaking、支持顶层 await；CJS 导出是值的拷贝，ESM 是只读的动态绑定（live binding）。
3. 循环依赖：CJS 拿到的是部分导出的快照，ESM 靠声明提升与引用绑定，表现不同但都要避免设计出环。
4. 收尾：这正是 Vite 开发快、生产能摇树的前提。
**追问预警**：「import() 动态导入返回什么」（Promise，代码分割的基础）；「package.json 的 type 字段干嘛的」。
**回链**：[ES Module 与 CommonJS](#/t/s4-esm-cjs)

### Q7 Vite 为什么快？

**面试官为什么问它**：构建工具必问，考「知其所以然」——快在哪一步、用什么手段快的。
**满分答题骨架**：
1. 开发期：基于浏览器原生 ESM 按需编译，**启动时不需要打包整个应用**，请求哪个模块编译哪个。
2. 依赖预构建：用 esbuild（Go 编写，比 JS 工具链快一个量级）把 CJS 依赖统一转成 ESM 并合并零散请求，结果缓存复用。
3. HMR：精确到模块级，改一个文件只重新编译它自己，毫秒级热更新且不丢状态。
4. 边界收尾：生产环境用的是 Rollup 而非 esbuild——生态与产物优化（代码分割、tree-shaking）更成熟，这是常被追问的取舍点。
**追问预警**：「生产为什么不用 esbuild」；「什么时候预构建缓存会失效」（锁文件/配置/相关依赖变化）。
**回链**：[Vite 原理与配置](#/t/s4-vite)

### Q8 打包器都做了什么？tree-shaking 什么时候生效？

**面试官为什么问它**：从「会用构建工具」升级到「懂构建原理」的分界题，能手写迷你打包器是强信号。
**满分答题骨架**：
1. 主线分点：从入口出发 → 解析成 AST 找出 import → 递归建立**依赖图** → 转换（编译/压缩）→ 合并成 chunk → 输出产物。
2. tree-shaking：依赖 ESM 的静态结构标记「导出但未被使用」的代码，在压缩阶段删除；CJS 的动态 require 无法静态分析，摇不动。
3. 工程实践：package.json 标 sideEffects 帮助摇树、用 manualChunks/splitChunks 做代码分割。
4. 收尾加分：提一句「我在阶段 5 手写过依赖图分析和打包的迷你实现」。
**追问预警**：「Rollup 和 Webpack 的取舍」（库用 Rollup/纯 ESM 输出，应用用 Webpack/Vite）；「chunk 拆太碎有什么问题」。
**回链**：[手写简易打包器](#/t/s5-mini-bundler)

### Q9 npm 和 pnpm 的依赖管理有什么区别？

**面试官为什么问它**：考依赖管理的「坑」理解（幽灵依赖、磁盘占用），也间接考你所在团队的工程规范。
**满分答题骨架**：
1. npm 的问题：扁平化 node_modules（依赖提升）导致**幽灵依赖**——没写进 package.json 的包也能 require 到；多项目间相同包重复下载占磁盘。
2. pnpm 方案：全局内容寻址仓库存一份文件，项目里用符号链接组织结构，硬链接复用文件——装得快、省磁盘、结构严格（require 不到未声明的包）。
3. 共同基线：lockfile 锁定版本保证可复现安装；workspace 支持 monorepo。
4. 收尾：迁移成本低（一条命令），团队收益明显，所以新项目普遍选 pnpm。
**追问预警**：「幽灵依赖的危害」（升删间接依赖时项目突然崩）；「peerDependencies 是干嘛的」（插件声明「宿主要提供我」）。
**回链**：[npm 与 pnpm 依赖管理](#/t/s4-npm-pnpm)

### Q10 TypeScript 的类型系统有什么价值？泛型什么时候用？

**面试官为什么问它**：TS 已是招聘硬门槛，考的是类型思维而非语法记忆。
**满分答题骨架**：
1. 价值一句：把一大类错误从运行时提前到编译期，重构有类型检查兜底，类型定义本身就是文档。
2. 泛型一句：类型参数化，让函数/类型「对多种类型复用，同时保持输入输出类型的关联」；常用 extends 约束泛型范围。
3. 工具类型分点：Partial/Required/Record/Pick/Omit/ReturnType 等内置工具类型，由映射类型与条件类型推导而来，面试常考手写 Partial。
4. 收尾：any 是逃生舱不是默认值，不确定类型优先 unknown（使用时必须收窄，更安全）。
**追问预警**：「手写 Partial<T>」（映射类型 + ?）；「any 和 unknown 的区别」（unknown 用前必须收窄）。
**回链**：[TypeScript 类型系统基础](#/t/s2-ts-basics)、[TypeScript 泛型](#/t/s2-ts-generics)、[TypeScript 工具类型](#/t/s2-ts-utility-types)

### Q11 你们团队的 Git 工作流是怎么设计的？

**面试官为什么问它**：考协作素养——不只是会 commit，还要懂分支策略、评审与规范自动化。
**满分答题骨架**：
1. 主干模型：main 受保护 + 短生命周期 feature 分支 + PR/MR 评审，squash 合并保持主历史干净。
2. 提交规范：约定式提交（feat/fix/chore...）+ commitlint 卡口，提交历史可读、可自动生成 changelog。
3. 分支场景：release 分支做预发验证，hotfix 从 main 拉出修完即合；同步主干用 rebase，公共分支禁 rebase。
4. 收尾：用 husky + lint-staged 把检查挂到提交前，规范不靠自觉靠工具。
**追问预警**：「rebase 和 merge 怎么选」（个人分支整理历史用 rebase，合入公共历史用 merge）；「冲突怎么安全解决」。
**回链**：[Git 工作流](#/t/s4-git)

### Q12 懒加载和代码分割怎么落地？规范工具链怎么搭？

**面试官为什么问它**：一半考性能落地（动态 import），一半考工程规范（ESLint/Prettier 分工），两题常打包出现。
**满分答题骨架**：
1. 原理一句：动态 `import()` 让打包器把模块拆成独立 chunk，用到时才加载；路由级组件懒加载是最常用的落地点。
2. 场景分点：首屏不用的重组件、弹窗图表按需加载；图片用 loading="lazy" 或 IntersectionObserver。
3. 收益：首屏只拉关键代码，LCP/TTI 直接受益；注意别拆过碎，请求数与缓存命中率要平衡。
4. 规范分工：ESLint 管代码质量规则（能发现 bug 的），Prettier 只管格式，两者用配置互不覆盖，husky 提交前自动执行。
**追问预警**：「动态 import 和静态 import 能混用吗」；「ESLint 和 Prettier 冲突怎么解」（eslint-config-prettier 关掉重叠规则）。
**回链**：[懒加载与代码分割](#/t/s7-lazyload-codesplit)、[ESLint 与 Prettier 代码规范](#/t/s4-eslint-prettier)

## 生活类比

**类比一：输入 URL 像一次完整的外出就医。** 你要先查医院地址（DNS 解析），再规划路线开车过去（TCP/TLS 建连），挂号递交病历（HTTP 请求），医生翻病历做检查（解析构建 DOM/CSSOM），最后给你诊断方案（渲染展示）。而你随身带着上次的检查单（本地缓存），没过期就直接给医生看不用重查（强缓存），过期了医生打电话给检验科确认「结果变没变」（协商缓存 304）。面试答这题，就是把每一段「路上发生了什么 + 怎么少跑一趟」讲清楚。

**类比二：Vite 开发快像「现点现做」对比「先做满一桌」。** 传统打包器是先备齐满汉全席再让你动筷（启动全量打包）；Vite 是顾客点一道炒一道（浏览器按需请求模块、按需编译），后厨有台超快切菜机（esbuild 预构建依赖）把大块食材提前切成统一规格。但正式宴席（生产环境）还是交给经验老到的宴席主管（Rollup）统筹摆盘——快和稳各司其职。

## 交互动画

下面这个播放器把「从输入 URL 到页面展示」的答题地图拆成五步：点「下一步」逐段点亮主线和每一段的优化点，观察每一站的「主线动作 + 可优化点」成对出现。请跟着最后一步的组合话术，把整条链路完整口述一遍。

::anim steps-player
```json
{"steps":[{"title":"第 1 站：DNS 解析","html":"主线：域名 → IP（浏览器缓存→系统→递归查询）。优化点：<code>dns-prefetch</code> 预解析、CDN 就近调度。","note":"口述句：「先查地址，顺便说下预解析」"},{"title":"第 2 站：TCP/TLS 建连","html":"主线：三次握手 + TLS 握手。优化点：<code>keep-alive</code> 连接复用、HTTP2 多路复用。","note":"被追问「HTTPS 握手」就从这里展开"},{"title":"第 3 站：HTTP 请求与缓存","html":"主线：发请求拿资源。优化点：强缓存（max-age）直接本地用；过期带 If-None-Match 协商，304 复用本地。","note":"缓存三问：命中谁、过期找谁、谁说了算"},{"title":"第 4 站：解析与构建","html":"主线：HTML→DOM 树、CSS→CSSOM，JS 可能阻塞解析。优化点：关键 CSS 内联、script 加 <code>defer</code>。","note":"把「JS 阻塞解析」讲出来就是加分点"},{"title":"第 5 站：组合成体系化答案","html":"连起来口述：「DNS→建连→拿资源（缓存介入）→解析渲染（布局绘制合成），每段都有对应优化手段——这就是完整的加载链路。」","note":"主线 + 每段一个优化点 = 体系化"}]}
```

## 动手检验

三道情景化真题，覆盖缓存、构建、渲染三大高频区。做完对照解析，把错的题对应的骨架重背一遍。

::quiz

## 知识联系

- **前置知识**：[浏览器渲染原理与重排重绘](#/t/s2-browser-render)、[Vite 原理与配置](#/t/s4-vite) —— 本页一半的题是这两页知识的「问法变体」，原理先扎实再背骨架。
- **后置知识**：[跨端与性能场景面试题精讲](#/t/s8-interview-cross-perf) —— 工程原理答顺了，接着练把原理用进场景设计的最后一关。
- **横向联系**（跨阶段）：[首屏性能优化](#/t/s7-first-screen) —— 性能优化题与工程题常连环追问，本页「优化给清单」的分层口诀正是在那一页练成的。

## 记忆锚点

> 🧠 **口诀**：被问现象答原理，被问优化给清单，收尾给取舍
>
> 🃏 **复习卡片**
> **问**：被问'从输入 URL 到页面展示'怎么答出层次？
> **答**：按 DNS→TCP/TLS→HTTP→解析构建 DOM/CSSOM→布局绘制合成→缓存介入的主线答，每步加可优化点（预解析/CDN/缓存策略/关键渲染路径），体现体系化。
