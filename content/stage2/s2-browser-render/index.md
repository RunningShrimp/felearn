---
id: s2-browser-render
title: 浏览器渲染原理与重排重绘
stage: 2
deps: [s1-html-semantic, s1-position-bfc]
tags: [浏览器, 渲染原理, 重排, 重绘, 合成]
anchor: "DOM 样式再布局，能合成时不动重排"
card_q: "什么操作会触发重排？如何减少？"
card_a: "改样式后立刻读 offsetTop 等布局属性，会强制浏览器同步重排；读写分离、批量读取可避免。display:none 不进渲染树，visibility:hidden 进但不占布局。"
related: [s7-first-screen]
---

# 浏览器渲染原理与重排重绘

## 小白讲解

### 先搞清楚：浏览器拿到的是什么

你在地址栏敲下网址回车后，服务器发给浏览器的**不是画好的页面，而是一长串文本字符**——HTML 源码和 CSS 文件。浏览器要把这串字符一步步加工成你眼前的画面，这条加工流水线就叫**渲染管线（rendering pipeline）**。理解它，你才能解释"为什么改个颜色便宜、改个尺寸贵"，也就真正读懂了重排与重绘。

### 第 1 步：解析 HTML，搭出 DOM 树

浏览器逐字读 HTML，把一个个标签组装成一棵树——这棵树就是 **DOM（Document Object Model，文档对象模型）**：页面里每个标签、每段文字都是树上的一个节点，`<html>` 是根，`<body>`、`<div>`、文字依次往下挂。DOM 是 JS 能直接操作的"页面地图"：你写 `document.querySelector` 找的、改的，都是这棵树上的节点。[HTML 语义化](#/t/s1-html-semantic) 一页写的语义标签，正是这棵树的优质原料。

### 第 2 步：解析 CSS，搭出 CSSOM 树

CSS 同样会被解析成树，叫 **CSSOM（CSS Object Model，CSS 对象模型）**：每条样式规则是树上的节点，带着优先级、继承、层叠（谁覆盖谁）的计算结果。CSSOM 决定"每个节点该长什么样"。DOM 和 CSSOM 通常可以并行构建，两者都就绪才能进入下一步。

### 第 3 步：合并出渲染树

DOM 管"有什么"，CSSOM 管"长什么样"，两者合并生成**渲染树（Render Tree）**：一棵**只包含可见节点**的树。两个关键细节：`display: none` 的元素**不进**渲染树（页面上彻底当它不存在）；`<head>` 这类不产生画面的节点也不进。但 `visibility: hidden` 的元素**在**渲染树里——它看不见，却占着位置。还记得 [定位与 BFC](#/t/s1-position-bfc) 里的这两种写法区别吗？根源就在渲染树这里。

### 第 4 步：布局 Layout——算出位置和大小

渲染树只是"参赛名单"，还不知道每个节点摆在哪、有多大。**布局（Layout）**从根节点开始递归计算每个可见节点的**几何信息**：横纵坐标、宽度、高度。你在盒模型、Flex、BFC 里学的所有规则，都是在这一步被真正算出来的。

### 第 5 步：绘制 Paint——填出像素

**绘制（Paint）**把每个节点真正"画"出来：文字、颜色、边框、阴影、背景图，逐一变成位图像素。屏幕上的画面从这一步开始有了内容。注意：绘制产物通常是**一层层**的位图，而不是一张整图。

### 第 6 步：合成 Composite——分层拼装上屏

现代浏览器会把页面切成多个**层（layer）**，各层单独绘制，最后由**合成器**（配合 GPU）把各层拼成最终画面送上屏幕。transform 和 opacity 动画只动"拼装"这一步，不惊动布局和绘制，所以最丝滑——[CSS 动画](#/t/s1-css-animation) 页推荐用它们做动画，根子就在这里。

<figure>
  <svg width="100%" viewBox="0 0 620 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="浏览器渲染管线示意图">
    <rect x="20" y="24" width="150" height="40" rx="8" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.5"/>
    <text x="95" y="49" font-size="13" text-anchor="middle" fill="#334155">HTML 字符串</text>
    <rect x="20" y="96" width="150" height="40" rx="8" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.5"/>
    <text x="95" y="121" font-size="13" text-anchor="middle" fill="#334155">CSS 字符串</text>
    <line x1="170" y1="44" x2="212" y2="44" stroke="#4f8ef7" stroke-width="1.5"/>
    <line x1="170" y1="116" x2="212" y2="116" stroke="#8e6df7" stroke-width="1.5"/>
    <rect x="214" y="24" width="130" height="40" rx="8" fill="#dbeafe" stroke="#4f8ef7" stroke-width="1.5"/>
    <text x="279" y="49" font-size="13" text-anchor="middle" fill="#1d4ed8">DOM 树</text>
    <rect x="214" y="96" width="130" height="40" rx="8" fill="#ede9fe" stroke="#8e6df7" stroke-width="1.5"/>
    <text x="279" y="121" font-size="13" text-anchor="middle" fill="#6d28d9">CSSOM 树</text>
    <line x1="279" y1="64" x2="279" y2="156" stroke="#94a3b8" stroke-width="1.5"/>
    <line x1="279" y1="136" x2="279" y2="156" stroke="#94a3b8" stroke-width="1.5"/>
    <rect x="160" y="158" width="130" height="40" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="225" y="176" font-size="13" text-anchor="middle" fill="#166534">渲染树</text>
    <text x="225" y="191" font-size="10" text-anchor="middle" fill="#15803d">只含可见节点</text>
    <line x1="290" y1="178" x2="322" y2="178" stroke="#16a34a" stroke-width="1.5"/>
    <rect x="324" y="158" width="88" height="40" rx="8" fill="#fef3c7" stroke="#f59e0b" stroke-width="1.5"/>
    <text x="368" y="182" font-size="13" text-anchor="middle" fill="#b45309">布局</text>
    <line x1="412" y1="178" x2="444" y2="178" stroke="#f59e0b" stroke-width="1.5"/>
    <rect x="446" y="158" width="80" height="40" rx="8" fill="#ffedd5" stroke="#f97316" stroke-width="1.5"/>
    <text x="486" y="182" font-size="13" text-anchor="middle" fill="#c2410c">绘制</text>
    <line x1="526" y1="178" x2="552" y2="178" stroke="#f97316" stroke-width="1.5"/>
    <rect x="554" y="158" width="56" height="40" rx="8" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.5"/>
    <text x="582" y="182" font-size="13" text-anchor="middle" fill="#075985">合成</text>
    <rect x="60" y="236" width="500" height="34" rx="6" fill="#fee2e2" stroke="#ef4444" stroke-width="1.2"/>
    <text x="310" y="257" font-size="12" text-anchor="middle" fill="#b91c1c">重排（回流）：几何变了，渲染树变 → 从「布局」起整条重跑，最贵</text>
    <rect x="60" y="278" width="500" height="34" rx="6" fill="#fef9c3" stroke="#eab308" stroke-width="1.2"/>
    <text x="310" y="299" font-size="12" text-anchor="middle" fill="#a16207">重绘：只改颜色/阴影等外观 → 跳过布局，从「绘制」起重跑</text>
    <text x="310" y="324" font-size="11" text-anchor="middle" fill="#64748b">改 transform / opacity → 只重跑「合成」，几乎免费</text>
  </svg>
  <figcaption>渲染管线六站：HTML/CSS 解析成 DOM/CSSOM，合成渲染树后经布局、绘制、合成送上屏幕；改动发生在哪一站，决定重跑多远。</figcaption>
</figure>

### 重排与重绘：代价天差地别

页面首绘完成后，JS 的每次改动都会让管线"部分重跑"，**重跑范围决定代价**：

- **重排（reflow，也叫回流）**：改动了**几何信息**（宽高、位置、字号）或增删了节点 → 渲染树变了 → 从**布局开始整条管线重跑**。最贵，改动还可能向上波及父级、兄弟节点。
- **重绘（repaint）**：只改了**外观**（颜色、背景、可见的阴影）→ 几何没变 → 跳过布局，从**绘制开始重跑**。便宜一些，但也不免费。
- **只合成**：改 transform/opacity → 布局绘制都不碰，只重跑合成。几乎免费。

常见重排触发清单：改 width/height/top/margin/font-size、增删 DOM 节点、浏览器窗口缩放；还有一个最隐蔽的——**读取 offsetTop / offsetHeight / getBoundingClientRect 这类布局属性**。如果刚改过样式，浏览器被迫当场把布局算完才能给你准数；在循环里"改一下、读一下"反复交替（强制同步布局），性能极差。

:::note 什么是强制同步布局
在一段 JS 里「改样式 → 读 offsetHeight → 再改样式」交替进行时，每次读取都会强迫浏览器立刻完成一次布局计算，管线被反复打断重跑。规范做法是**读写分离**：先把所有布局属性集中读完，再集中改样式。
:::

### 如何减少重排重绘

- **批量修改**：十次 style 修改合并成一次，或直接切换一个预先写好的 class。
- **用 transform 代替位置动画**：left/top 动画每帧都重排，translateX 只重跑合成。
- **读写分离**：别在循环里边读布局属性边改样式。
- **离线操作**：对要频繁改动的元素先 `display: none` 摘下、改完再放回，或用文档碎片一次性插入。

## 生活类比

**类比一：装修新家。** 收房后你先画户型结构图——有哪些房间、门窗在哪（DOM：页面有什么）；再定装修方案——每面墙什么颜色、地面铺什么（CSSOM：每样东西长什么样）；两份合起来出施工图（渲染树：只包含真要装的可见部分）。开工先量尺放线，定好每件家具的精确位置（布局），然后刷漆、装灯、贴壁纸（绘制），最后把各房间成果拼装验收（合成）。住进去后你说"客厅墙换个颜色"——尺寸一厘米没变，工人只需重新刷漆（重绘）；你说"把厨房和客厅打通"——砸墙之后量尺、刷漆、拼装全部重来（重排），连隔壁房间的家具都得挪。

**类比二：图书馆上架。** 进一批新书，管理员要重新规划它们放哪层哪格、还要复核层板承重——一个格子的变化会让同层所有书挪位（重排：牵一发动全身）。而只是把"新书推荐"的标签从蓝色换成红色（重绘），所有书一毫米都不用动，贴纸组单独搞定。所以有经验的馆员会**攒一批书一次上架**（批量修改），而不是来一本折腾一次——这正是减少重排的核心思想。

## 交互动画

下面这条流水线就是浏览器渲染的六站传送带。先选「首次加载」播放，看页面从字符串到像素的全流程；再切到「只改颜色」场景，注意高亮只停留在绘制与合成两站；最后切到「改尺寸」场景，看布局之后的所有站点全部重新点亮。对比两次改动的"波及范围"，你就明白为什么性能优化总在强调避开重排。

::anim render-pipeline
```json
{"stages": ["解析 HTML → DOM 树", "解析 CSS → CSSOM 树", "合成渲染树", "布局 Layout", "绘制 Paint", "合成 Composite"]}
```

## 动手检验

三道小题检验你是否能预判一次样式改动的真实代价（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[HTML 语义化](#/t/s1-html-semantic) 与 [定位与 BFC](#/t/s1-position-bfc) —— 语义标签是 DOM 树的原料，BFC 决定布局阶段的排版边界，两者都直接进入这条管线。
- **后置知识**：[首屏性能优化](#/t/s7-first-screen) —— 首屏优化的本质，就是压缩这条渲染管线的总耗时。
- **横向联系**（跨阶段）：[Core Web Vitals 核心指标](#/t/s7-core-web-vitals) —— LCP/CLS/INP 每个指标都对应管线中某一段的耗时，原理与本页一一对应。

## 记忆锚点

> 🧠 **口诀**：DOM 样式再布局，能合成时不动重排
>
> 🃏 **复习卡片**
> **问**：什么操作会触发重排？如何减少？
> **答**：改样式后立刻读 offsetTop 等布局属性，会强制浏览器同步重排；读写分离、批量读取可避免。display:none 不进渲染树，visibility:hidden 进但不占布局。
