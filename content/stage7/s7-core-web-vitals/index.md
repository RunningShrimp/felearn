---
id: s7-core-web-vitals
title: Core Web Vitals 核心指标
stage: 7
deps: [s7-first-screen, s2-browser-render]
tags: [性能, core-web-vitals, lcp, inp, cls]
anchor: LCP 求快 CLS 求稳 INP 求灵
card_q: CLS 怎么产生的？如何避免？
card_a: 异步内容插入未预留空间导致布局偏移；给图片视频定宽高或 aspect-ratio、广告位预留占位、动态插入放进已预留容器、避免在视口顶部插入内容。
related: [s5-react-scheduler-source, s1-css-animation]
---

# Core Web Vitals 核心指标

## 小白讲解

### Core Web Vitals 是什么：给"体验"打三个可测量的分

前几页学了一堆优化手段，但"页面到底快不快"不能靠感觉，得有统一的考卷。**Core Web Vitals（核心网页指标）**就是 Google 定的三项体验成绩单，分别回答三个问题：主要内容出得**快不快**（LCP）、页面**稳不稳**会不会乱跳（CLS）、点了**有没有反应**（INP）。测量分两类：**实验室数据**（Lighthouse 等工具在受控设备与网络下模拟跑分）和**真实用户数据**（field data，真实访客的浏览器自动上报的体验），两者都要看，缺一不可。

### LCP：最大内容绘制 —— 考"快"

**LCP（Largest Contentful Paint，最大内容绘制）**指视口内**最大的那个内容元素**（大 banner 图、大标题块、视频封面）被渲染出来的时刻。它比"所有资源加载完"更贴近用户感知——用户觉得"页面出来了"，通常就是看到这块大内容的时候。量化线：**≤2.5 秒良好；2.5~4 秒需改进；>4 秒差**。优化抓手基本都是首屏页那一套：压缩并预加载 LCP 图片、缩短关键渲染路径、必要时上 SSR；特别提醒——别给首屏大图加懒加载，那是把成绩单主动改差。

### CLS：累积布局偏移 —— 考"稳"

**CLS（Cumulative Layout Shift，累积布局偏移）**把生命周期内的偏移按“位移幅度×影响范围”折算成分数，取**最严重的一波突发**（浏览器按 5 秒滑动窗口分组后取最大值）作为 CLS。注意限定词是**意外**：用户点击按钮后内容收缩是交互反馈，不计分；图片加载完把正文顶下去才算。量化线：**≤0.1 良好；0.1~0.25 需改进；>0.25 差**——别小看 0.25，大约相当于视口四分之一高度的内容整体跳位。三大祸源与药方：图片视频不写宽高（→ 写 `width/height` 或 `aspect-ratio` 提前占位）、广告位这个"迟到大个子"（→ 提前放固定高度的占位容器）、顶部横幅延迟插入（→ 放进已预留的位置，别推挤正文）。

<figure>
  <svg width="100%" viewBox="0 0 560 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Core Web Vitals 三指标时间轴示意图">
    <line x1="40" y1="240" x2="540" y2="240" stroke="#64748b" stroke-width="2"/>
    <text x="40" y="262" font-size="11" text-anchor="middle" fill="#64748b">0s</text>
    <text x="140" y="262" font-size="11" text-anchor="middle" fill="#64748b">1s</text>
    <text x="240" y="262" font-size="11" text-anchor="middle" fill="#64748b">2s</text>
    <text x="290" y="278" font-size="10" text-anchor="middle" fill="#16a34a">2.5s</text>
    <text x="340" y="262" font-size="11" text-anchor="middle" fill="#64748b">3s</text>
    <text x="440" y="262" font-size="11" text-anchor="middle" fill="#64748b">4s</text>
    <text x="530" y="262" font-size="11" text-anchor="middle" fill="#64748b">5s</text>
    <line x1="140" y1="30" x2="140" y2="240" stroke="#94a3b8" stroke-width="1" stroke-dasharray="3 4"/>
    <line x1="240" y1="30" x2="240" y2="240" stroke="#94a3b8" stroke-width="1" stroke-dasharray="3 4"/>
    <line x1="340" y1="30" x2="340" y2="240" stroke="#94a3b8" stroke-width="1" stroke-dasharray="3 4"/>
    <line x1="440" y1="30" x2="440" y2="240" stroke="#94a3b8" stroke-width="1" stroke-dasharray="3 4"/>
    <line x1="290" y1="40" x2="290" y2="240" stroke="#16a34a" stroke-width="1.5" stroke-dasharray="6 4"/>
    <text x="290" y="34" font-size="10" text-anchor="middle" fill="#16a34a">LCP 良好线 2.5s</text>
    <line x1="450" y1="66" x2="450" y2="240" stroke="#dc2626" stroke-width="2"/>
    <rect x="318" y="44" width="200" height="26" rx="4" fill="#fee2e2" stroke="#dc2626" stroke-width="1.5"/>
    <text x="418" y="62" font-size="12" text-anchor="middle" fill="#991b1b">LCP = 4.1s（&gt;4s：差）</text>
    <circle cx="450" cy="240" r="6" fill="#dc2626"/>
    <text x="452" y="292" font-size="10" text-anchor="middle" fill="#b91c1c">大图此刻才画出来</text>
    <rect x="130" y="168" width="80" height="30" rx="3" fill="#93c5fd" stroke="#3b82f6"/>
    <text x="170" y="188" font-size="11" text-anchor="middle" fill="#1e3a8a">正文</text>
    <rect x="150" y="202" width="80" height="30" rx="3" fill="#eff6ff" stroke="#3b82f6" stroke-dasharray="4 3"/>
    <text x="190" y="222" font-size="11" text-anchor="middle" fill="#1d4ed8">被顶下去</text>
    <line x1="172" y1="198" x2="158" y2="216" stroke="#2563eb" stroke-width="2" marker-end="url(#ar4b)"/>
    <text x="120" y="158" font-size="11" fill="#2563eb">CLS：1.2s 时图片到达，正文被顶开（+0.12，需改进）</text>
    <circle cx="300" cy="240" r="6" fill="#ca8a04"/>
    <line x1="300" y1="240" x2="386" y2="216" stroke="#ca8a04" stroke-width="2" marker-end="url(#ar4y)"/>
    <rect x="330" y="96" width="200" height="30" rx="4" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.5"/>
    <text x="430" y="116" font-size="12" text-anchor="middle" fill="#854d0e">点击 → 下一帧 420ms（需改进）</text>
    <text x="308" y="288" font-size="10" fill="#a16207">用户在 2.6s 点击</text>
    <rect x="372" y="140" width="168" height="76" rx="6" fill="#f8fafc" stroke="#94a3b8"/>
    <text x="456" y="160" font-size="11" text-anchor="middle" fill="#334155">良好线速查</text>
    <text x="456" y="178" font-size="11" text-anchor="middle" fill="#166534">LCP ≤ 2.5s</text>
    <text x="456" y="194" font-size="11" text-anchor="middle" fill="#166534">CLS ≤ 0.1</text>
    <text x="456" y="210" font-size="11" text-anchor="middle" fill="#166534">INP ≤ 200ms</text>
    <defs>
      <marker id="ar4b" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#2563eb"/></marker>
      <marker id="ar4y" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#ca8a04"/></marker>
    </defs>
  </svg>
  <figcaption>一条页面时间轴上的三项指标：LCP 看大内容几点出现，CLS 看内容有没有被顶得乱跳，INP 看点击后多久画面有反应。</figcaption>
</figure>

### INP：交互到下一次绘制 —— 考"灵"

**INP（Interaction to Next Paint，交互到下一次绘制）**测量用户交互（点击、点按、键盘输入）到屏幕**下一次画面更新**之间的延迟，并取整个生命周期中约第 98 百分位（百分位数：把所有样本从小到大排队，第 98 位就是"比 98% 的样本都差"的那次）的最差交互来代表整体水平。量化线：**≤200 毫秒良好；200~500 毫秒需改进；>500 毫秒差**。最常见的元凶是**长任务**（执行超过 50 毫秒的 JS）：用户点按钮那一刻主线程还被堵着，浏览器迟迟画不出下一帧。药方是拆分长任务、时间切片调度（React 调度器正是这套思想）、精简交互路径上的渲染工作；顺滑的动画（优先 transform/opacity 走合成器，见 CSS 动画一页）也能让手感更灵。

:::note 术语提示：INP 与 FID 的关系
INP 于 2024 年 3 月正式取代了老指标 FID（First Input Delay，首次输入延迟）。FID 只测"第一次"交互且只测延迟、不看画面是否真的更新；INP 覆盖整个生命周期的所有交互，更能代表真实手感。旧资料里看到 FID，直接按"INP 的前身"理解即可。
:::

### 怎么测与常见误区

测量工具三件套：Lighthouse（实验室跑分，浏览器开发者工具内置）、PageSpeed Insights（实验室 + 真实用户数据合并报告）、web-vitals JS 库（在真实用户浏览器里采集并上报到自家监控）。两个误区：一是**实验室满分不等于真实用户好**——低端机与弱网用户才是重灾区，最终以真实用户数据为准；二是**只盯 LCP 单科**——CLS 炸了的页面一样被用户骂"破页面"，三项要一起看。评估是否达标时，业界惯例看真实用户数据的第 75 百分位。

## 生活类比

**类比一：体检报告。** Core Web Vitals 就像体检单上的三项核心指标：LCP 是"起跑速度"、CLS 是"平衡能力"、INP 是"反应速度"，每项都印着正常参考范围（≤2.5 秒、≤0.1、≤200 毫秒），超标不等于绝症，但一定会被标"需复查"。体检还分"医院精密仪器测"（实验室数据）和"日常手环记录"（真实用户数据）——仪器说没事不代表你日常没问题，得两边对照着看。

**类比二：餐厅体验三连问。** 进店后招牌菜多久端上来（LCP）；吃着吃着桌子会不会被服务员突然挪走、菜盘被挤到一边（CLS）；举手喊"服务员"多久有人应（INP）。三问全优，顾客才愿意常来——用户对网页的评价逻辑一模一样，而且他们也像顾客一样，不会告诉你哪道菜慢了，只会默默不再来。

## 交互动画

下面这条流水线是浏览器把页面画上屏幕的传送带，三个指标都能在这条线上找到位置：LCP 卡在起点——资源加载与解析越慢，大内容出现得越晚；CLS 藏在样式与布局的重算里；INP 则看主线程是否被长任务堵住——堵住了，点击后要等很久才轮到“绘制”上屏。先播放「首次加载」看完整流程，再切到「只改颜色」和「改尺寸」两个场景对比点亮范围的差异：「改尺寸」会从布局一站开始整条重新点亮，那些被推倒重算的时刻，正是“内容挪位”被计分的时刻。看的时候对照右上角的量化速查，想想你最近用过的哪个页面会得“差”。

::anim render-pipeline
```json
{"stages": ["解析 HTML → DOM 树", "解析 CSS → CSSOM 树", "合成渲染树", "布局 Layout", "绘制 Paint", "合成 Composite"]}
```

## 动手检验

学完就练，三道小题检验你能不能看懂这份"体检报告"、开出对的药方（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[首屏性能优化](#/t/s7-first-screen) 与 [浏览器渲染原理与重排重绘](#/t/s2-browser-render) —— LCP 的优化手段就是首屏优化那套；CLS/INP 则要回到渲染管线里才能看懂偏移与长任务发生在这条流水线的哪一站。
- **后置知识**：[跨端与性能场景面试题精讲](#/t/s8-interview-cross-perf) —— "页面卡顿怎么排查"的场景题，答题框架第一步就是看 LCP/INP/CLS 定位瓶颈。
- **横向联系**（跨阶段）：[React 调度机制源码导读](#/t/s5-react-scheduler-source) 与 [CSS 动画](#/t/s1-css-animation) —— INP 的头号敌人长任务，靠时间切片调度化解；优先 transform/opacity 的合成器动画则是保住"手感"的渲染层功夫。

## 记忆锚点

> 🧠 **口诀**：LCP 求快 CLS 求稳 INP 求灵
>
> 🃏 **复习卡片**
> **问**：CLS 怎么产生的？如何避免？
> **答**：异步内容插入未预留空间导致布局偏移；给图片视频定宽高或 aspect-ratio、广告位预留占位、动态插入放进已预留容器、避免在视口顶部插入内容。
