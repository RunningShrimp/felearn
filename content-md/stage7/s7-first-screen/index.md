---
id: s7-first-screen
title: 首屏性能优化
stage: 7
deps: [s2-browser-render, s2-http-cache]
tags: [性能, 首屏, 关键渲染路径, ssr]
anchor: 关键路径最短化，先见内容再补全
card_q: 首屏优化有哪些核心手段？
card_a: 压缩关键路径（内联关键 CSS/延迟 JS）、路由与组件代码分割、图片懒加载与首屏图预加载、CDN 与缓存、SSR/预渲染减少白屏、接口并行与预请求。
related: [s7-core-web-vitals, s6-cross-perf]
---

# 首屏性能优化

## 小白讲解

### 两个基本词：什么是"首屏"，它为什么会慢

**首屏**指的是：页面打开后，用户第一眼看到、不用滚动就能看到的那个区域；这块内容完整显示出来所花的耗时，就是我们常说的"首屏时间"。在那之前如果屏幕一片空白，就叫**白屏**。用户对白屏的容忍度非常低——打开等了三四秒还白着，相当一部分人就直接关掉了，流量和订单也就跟着没了。

页面慢，慢在三个环节。第一，**网络传输**：每个资源（HTML、CSS、JS、图片）都要从远处的服务器下载回来，一来一回的时间叫往返延迟。第二，**资源体积**：文件越大，同样的网络下载越久。第三，**渲染管线**：就算资源都到手了，浏览器还要解析、排版、绘制，才能把它变成屏幕上的像素（管线细节在浏览器渲染原理一页讲过）。三段任何一段卡住，首屏就晚到。所以优化的总思路一句话：**让必须走的东西更少、更小、更早，让不必须的东西靠后**。

### 关键渲染路径：画出第一屏的必经之路

**关键渲染路径（Critical Rendering Path）**是浏览器从收到 HTML 到画出第一批像素必须走完的流程：下载并解析 HTML 构建 **DOM 树**（文档对象模型，页面的结构骨架）→ 下载并解析 CSS 构建 **CSSOM 树**（样式规则树）→ 两者合成**渲染树** → **布局**算出每个元素的位置和大小 → **绘制**把像素画上屏。这条路上有两个著名"堵点"：

- **CSS 阻塞渲染**：浏览器没拿到 CSS 就不敢画（怕画出"没穿衣服"的页面），所以 `head` 里的外部样式表会卡住首屏。
- **同步 JS 阻塞一切**：`<script>` 不加属性时，浏览器解析到它必须先停下来——下载、执行完才继续，因为脚本可能修改页面结构。

<figure>
  <svg width="100%" viewBox="0 0 560 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="关键渲染路径示意图">
    <text x="20" y="24" font-size="12" fill="#64748b">① 下载阶段（CDN 就近 · 强缓存 · gzip/brotli 压缩都在这里省时间）</text>
    <rect x="20" y="36" width="96" height="44" rx="6" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>
    <text x="68" y="62" font-size="13" text-anchor="middle" fill="#1d4ed8">HTML</text>
    <rect x="168" y="36" width="104" height="44" rx="6" fill="#eff6ff" stroke="#60a5fa" stroke-width="1.5"/>
    <text x="220" y="62" font-size="13" text-anchor="middle" fill="#1d4ed8">DOM 树</text>
    <line x1="116" y1="58" x2="164" y2="58" stroke="#3b82f6" stroke-width="2" marker-end="url(#ar1)"/>
    <rect x="20" y="110" width="96" height="44" rx="6" fill="#fef9c3" stroke="#ca8a04" stroke-width="2"/>
    <text x="68" y="129" font-size="13" text-anchor="middle" fill="#854d0e">CSS 文件</text>
    <text x="68" y="145" font-size="10" text-anchor="middle" fill="#a16207">关键 CSS 可内联</text>
    <rect x="168" y="110" width="104" height="44" rx="6" fill="#fefce8" stroke="#eab308" stroke-width="1.5"/>
    <text x="220" y="136" font-size="13" text-anchor="middle" fill="#854d0e">CSSOM 树</text>
    <line x1="116" y1="132" x2="164" y2="132" stroke="#ca8a04" stroke-width="2" marker-end="url(#ar1)"/>
    <rect x="168" y="184" width="104" height="44" rx="6" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
    <text x="220" y="203" font-size="13" text-anchor="middle" fill="#991b1b">同步 JS</text>
    <text x="220" y="219" font-size="10" text-anchor="middle" fill="#b91c1c">阻塞解析与渲染</text>
    <line x1="220" y1="80" x2="220" y2="180" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#arr1)"/>
    <text x="232" y="172" font-size="10" fill="#dc2626">defer/async：让 JS 别挡路</text>
    <rect x="360" y="36" width="150" height="40" rx="6" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
    <text x="435" y="60" font-size="13" text-anchor="middle" fill="#166534">渲染树</text>
    <line x1="272" y1="52" x2="356" y2="52" stroke="#16a34a" stroke-width="2" marker-end="url(#arg1)"/>
    <line x1="272" y1="126" x2="330" y2="66" stroke="#16a34a" stroke-width="2" marker-end="url(#arg1)"/>
    <rect x="360" y="106" width="150" height="40" rx="6" fill="#d1fae5" stroke="#10b981" stroke-width="1.5"/>
    <text x="435" y="130" font-size="13" text-anchor="middle" fill="#065f46">布局 Layout</text>
    <line x1="435" y1="76" x2="435" y2="102" stroke="#16a34a" stroke-width="2" marker-end="url(#arg1)"/>
    <rect x="360" y="176" width="150" height="40" rx="6" fill="#ecfdf5" stroke="#34d399" stroke-width="1.5"/>
    <text x="435" y="200" font-size="13" text-anchor="middle" fill="#065f46">绘制 Paint</text>
    <line x1="435" y1="146" x2="435" y2="172" stroke="#16a34a" stroke-width="2" marker-end="url(#arg1)"/>
    <rect x="360" y="246" width="150" height="40" rx="6" fill="#fde68a" stroke="#d97706" stroke-width="2"/>
    <text x="435" y="270" font-size="13" text-anchor="middle" fill="#92400e">★ 首屏像素</text>
    <line x1="435" y1="216" x2="435" y2="242" stroke="#16a34a" stroke-width="2" marker-end="url(#arg1)"/>
    <text x="20" y="300" font-size="11" fill="#64748b">左列是"下载与解析"（优化主战场），右列是"合成 → 布局 → 绘制 → 首屏像素"。</text>
    <defs>
      <marker id="ar1" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#3b82f6"/></marker>
      <marker id="arr1" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#dc2626"/></marker>
      <marker id="arg1" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#16a34a"/></marker>
    </defs>
  </svg>
  <figcaption>关键渲染路径：同步 JS 会把"解析"拦停下来，下载阶段与每个环节的耗时共同决定首屏像素几点出现。</figcaption>
</figure>

### 抓手一：把关键路径变短、变细

- **给 JS 松绑**：`defer` 让脚本并行下载、等 DOM 解析完再按顺序执行；`async` 下载完就执行，适合不依赖页面结构的统计类脚本。首屏用不到的脚本，一律别同步加载。
- **拆分 CSS**：把首屏必需的"关键 CSS"直接内联进 HTML，剩下的样式异步加载，浏览器不必等外部样式表往返一圈才敢画。
- **压体积**：HTML/CSS/JS 做压缩（去掉空格注释、缩短变量名），传输时再经 gzip/brotli 压缩；图片压缩并使用合适尺寸，首屏大图用 `<link rel="preload">` 预加载——提前声明"这个资源很重要，请早点下载"。
- **接口并行**：首屏需要的多个数据接口并行请求，能预请求的提前发，别一个等一个地串行排队。

### 抓手二：让资源离得更近、更容易命中

**CDN（内容分发网络）**在世界各地部署缓存节点，静态资源从离用户最近的节点返回，往返延迟大幅下降。**缓存**则让"来过的人"几乎瞬间打开：强缓存命中时浏览器直接用本地副本，连请求都不发（强缓存与协商缓存的机制详见 HTTP/HTTPS 与缓存一页）；协商缓存过期后问一句"变没变"，没变只回一个轻量的 304。二次访问的首屏速度，基本由缓存策略决定。

### 抓手三：先见内容，再补全（SSR 一句话定位）

纯前端渲染（CSR）的页面，HTML 只是个空壳，要等 JS 下载执行完才有内容，首屏天然偏慢。**SSR（服务端渲染）**反过来：服务器先把页面渲染成完整的 HTML 发过来，用户立刻看到内容，之后 JS 再接管页面让它"活"起来（这一步叫水合，hydration）。一句话记住定位：**SSR 解决的是"内容出现得晚"，它不是万能提速药**，代价是服务器负载与架构复杂度；静态内容为主的页面还可以用更轻的**预渲染**（构建时就提前生成好完整 HTML）。具体实现不在本阶段展开，先建立概念即可。

### 常见误区

- **误区一：给首屏大图加懒加载。** 懒加载是"用到再加载"，而首屏图恰恰是用户一进来就要看的，懒加载反而把它推后。懒加载的正确对象是视口外的图（下一页细讲）。
- **误区二：把所有代码合并成一个大文件。** "少发请求"听着有理，但首屏被迫替所有页面下载代码。正确方向是代码分割，同样在下一页。
- **误区三：优化完不测量。** 凭感觉说"变快了"没有意义。用 Lighthouse（谷歌出品的网页体检工具）跑分、用 Performance 面板录制优化前后对比；下一页还会给出 LCP 等可量化的体验指标。

## 生活类比

**类比一：餐厅的上菜策略。** 顾客坐下最想要的是"马上有东西吃"。聪明的餐厅先端上免费小菜和茶水（内联关键 CSS、首屏内容先行），让你立刻"开吃"；硬菜慢工出细活，后厨做完再上（非关键 JS 用 defer、视口外图片懒加载）；绝不会把所有菜全部做完、攒成一桌才端出来（把所有资源串行加载完才渲染）。上菜顺序的编排，就是关键渲染路径的编排。

**类比二：连锁超市的区域仓库。** 商品如果每次都从千里之外的总部发货，到你手上要好几天；连锁超市把热销商品提前囤进你所在城市的仓库（CDN 边缘节点），下单后从最近的仓发货，次日甚至当日就到。而你家里常备的米面油（强缓存的本地副本），要用时连订单都不用下，伸手就拿。二次访问首屏快，靠的就是"家里有货"。

## 交互动画

下面这条流水线就是浏览器画出首屏的传送带，而传送带开动之前，还要先把 HTML 与关键资源下载回来——CDN、压缩与缓存正是在这段下载等待里省时间的地方。先选「首次加载」场景播放，从第一站看到最后一站，边看边想：每一站花了什么时间、能从哪里省？——从解析到上屏这几站连起来的总时长就是关键渲染路径。再切到「只改颜色」和「改尺寸」两个场景，对比高亮范围的变化，体会“哪些改动便宜、哪些改动贵”。

::anim render-pipeline
```json
{"stages": ["HTML → DOM 树", "CSS → CSSOM 树", "合成渲染树", "Layout 布局计算", "Paint 绘制", "Composite 合成"]}
```

## 动手检验

学完就练，三道小题检验你是否真的抓住了首屏慢的病根与药方（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[浏览器渲染原理与重排重绘](#/t/s2-browser-render) 与 [HTTP/HTTPS 与缓存](#/t/s2-http-cache) —— 首屏慢的本质是"渲染管线前几站耗时 + 资源网络耗时"，前者给你分析的显微镜，后者给你缓存这把钥匙。
- **后置知识**：[Core Web Vitals 核心指标](#/t/s7-core-web-vitals) —— 优化做得好不好不能靠感觉，LCP 等三大指标就是首屏的成绩单。
- **横向联系**（跨阶段）：[Vite 原理与配置](#/t/s4-vite) —— 压缩、代码分割、预加载指令都在构建期由 Vite/Rollup 落地，是首屏优化最重要的工程抓手。

## 记忆锚点

> 🧠 **口诀**：关键路径最短化，先见内容再补全
>
> 🃏 **复习卡片**
> **问**：首屏优化有哪些核心手段？
> **答**：压缩关键路径（内联关键 CSS/延迟 JS）、路由与组件代码分割、图片懒加载与首屏图预加载、CDN 与缓存、SSR/预渲染减少白屏、接口并行与预请求。
