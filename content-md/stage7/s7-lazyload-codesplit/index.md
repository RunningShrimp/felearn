---
id: s7-lazyload-codesplit
title: 懒加载与代码分割
stage: 7
deps: [s7-first-screen, s4-vite]
tags: [懒加载, 代码分割, tree-shaking, 动态import]
anchor: 按需分割路由级，占位骨架防跳动
card_q: 动态 import 与静态 import 的区别？
card_a: 静态 import 编译期确定依赖并打包进主 chunk；动态 import() 返回 Promise、运行时按需加载独立 chunk，实现路由级懒加载，但过度分割会造成请求碎片化。
related: [s2-http-cache, s5-mini-bundler]
---

# 懒加载与代码分割

## 小白讲解

### 先把两个词拆开：懒加载与代码分割

**懒加载（Lazy Loading，也叫惰性加载）**的思想一句话：**不用就不加载，用到才加载**。**代码分割（Code Splitting）**的思想一句话：**别把所有代码打成一坨，按使用场景拆成小块，用到哪块下哪块**——每一小块产物叫一个 **chunk（块）**。两者是同一个"按需"思想在不同对象上的应用：代码分割主要管 JS，懒加载更多管图片、组件这类资源。它们回应的是上一页留下的难题：别让首屏替所有页面买单。

### 为什么要分割：首屏不该为没去的页面付费

打包器（bundler，如 Vite 背后的 Rollup、老牌的 webpack）默认从入口出发，把所有被静态 `import` 引用的模块打成一个 bundle。静态 import 的特点是**编译期就定死依赖**：只要首页 import 了订单页、设置页的组件，哪怕用户一辈子不点进去，这些代码也躺在首屏要下载的那 2MB 里。分割之后，首屏只下载首页需要的 chunk，其余 chunk 等用户真的用到再下载——首屏更小、更快，流量也更省。

### 动态 import()：路由级分割的开关

```js
// 静态导入：OrderPage 一定被打进首屏主包
import OrderPage from './OrderPage.vue'

// 动态导入：单独打成 chunk，跳到订单页那一刻才下载
const OrderPage = () => import('./OrderPage.vue')
```

`import()` 返回一个 **Promise**（异步操作的凭据：加载完成时兑现），执行到这一行才发起网络请求。Vue Router 的 `component: () => import(...)` 和 React 的 `React.lazy` 本质都是它，这种按"页面"为粒度拆包的做法叫**路由级代码分割**。权衡要记住：拆得太碎会产生大量几 KB 的小请求（**请求碎片化**），每个 HTTP 请求都有固定开销，反而变慢；一般以路由/页面为最小分割单位。

### 图片懒加载：视口外的图先别下载

- **原生方案**：给 `<img>` 加 `loading="lazy"`，一行搞定，浏览器会在图片接近视口时自动加载。
- **JS 方案**：**IntersectionObserver（交叉观察器）**——异步观察"某个元素与视口是否相交"，进入视口时在回调里把占位图换成真实 src。它不像监听 scroll 那样高频占用主线程，还能自定义阈值（比如"距离视口还有 200px 就开始加载"）。
- **配套动作：占位防跳动**。图片加载前不占位、加载后突然撑开，页面会整体跳动（这正是 CLS 最恨的事——CLS 即累积布局偏移，衡量页面内容乱跳程度的指标，下一页细讲），所以要提前写死宽高或用 `aspect-ratio` 占住空间，加载中显示骨架屏（灰色的占位骨架块）。

<figure>
  <svg width="100%" viewBox="0 0 560 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="代码分割与图片懒加载前后对比图">
    <text x="20" y="26" font-size="13" fill="#334155">改造前：所有页面打成一个 2.4MB 的 bundle</text>
    <rect x="30" y="40" width="320" height="88" rx="8" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
    <rect x="42" y="52" width="70" height="64" rx="4" fill="#fff" stroke="#f87171"/>
    <text x="77" y="88" font-size="11" text-anchor="middle" fill="#991b1b">首页代码</text>
    <rect x="118" y="52" width="70" height="64" rx="4" fill="#fff" stroke="#f87171"/>
    <text x="153" y="88" font-size="11" text-anchor="middle" fill="#991b1b">订单页</text>
    <rect x="194" y="52" width="70" height="64" rx="4" fill="#fff" stroke="#f87171"/>
    <text x="229" y="88" font-size="11" text-anchor="middle" fill="#991b1b">设置页</text>
    <rect x="270" y="52" width="70" height="64" rx="4" fill="#fff" stroke="#f87171"/>
    <text x="305" y="88" font-size="11" text-anchor="middle" fill="#991b1b">帮助中心</text>
    <line x1="350" y1="84" x2="404" y2="84" stroke="#dc2626" stroke-width="2" marker-end="url(#ar2)"/>
    <rect x="408" y="56" width="122" height="56" rx="8" fill="#fff" stroke="#64748b"/>
    <text x="469" y="80" font-size="12" text-anchor="middle" fill="#334155">打开首页</text>
    <text x="469" y="98" font-size="11" text-anchor="middle" fill="#b91c1c">却下载了全部 2.4MB</text>
    <text x="20" y="172" font-size="13" fill="#334155">改造后：首屏只带主包，其余按需</text>
    <rect x="30" y="184" width="150" height="44" rx="6" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
    <text x="105" y="204" font-size="12" text-anchor="middle" fill="#166534">main.js + 首页代码</text>
    <text x="105" y="220" font-size="11" text-anchor="middle" fill="#15803d">首屏立即加载 · 300KB</text>
    <rect x="205" y="184" width="150" height="44" rx="6" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="5 4"/>
    <text x="280" y="204" font-size="12" text-anchor="middle" fill="#475569">order.chunk.js</text>
    <text x="280" y="220" font-size="11" text-anchor="middle" fill="#64748b">跳到订单页才下载</text>
    <rect x="380" y="184" width="150" height="44" rx="6" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="5 4"/>
    <text x="455" y="204" font-size="12" text-anchor="middle" fill="#475569">setting.chunk.js</text>
    <text x="455" y="220" font-size="11" text-anchor="middle" fill="#64748b">跳到设置页才下载</text>
    <text x="30" y="262" font-size="12" fill="#334155">图片同理：视口内的先加载，视口外的标 lazy 等一等</text>
    <line x1="30" y1="286" x2="530" y2="286" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="6 4"/>
    <text x="530" y="304" font-size="10" text-anchor="end" fill="#64748b">视口线（首屏底边）</text>
    <rect x="40" y="272" width="64" height="14" rx="2" fill="#93c5fd" stroke="#3b82f6"/>
    <text x="40" y="268" font-size="10" fill="#1d4ed8">已加载</text>
    <rect x="140" y="292" width="64" height="26" rx="2" fill="#e2e8f0" stroke="#94a3b8" stroke-dasharray="4 3"/>
    <text x="172" y="326" font-size="10" text-anchor="middle" fill="#64748b">lazy 未下载</text>
    <rect x="240" y="292" width="64" height="26" rx="2" fill="#e2e8f0" stroke="#94a3b8" stroke-dasharray="4 3"/>
    <text x="272" y="326" font-size="10" text-anchor="middle" fill="#64748b">lazy 未下载</text>
    <defs>
      <marker id="ar2" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#dc2626"/></marker>
    </defs>
  </svg>
  <figcaption>上：单一 bundle 让首屏替所有页面买单；下：分割后首屏只带主包，其余 chunk 与视口外图片按需加载。</figcaption>
</figure>

### 顺手赚一笔：tree-shaking

**tree-shaking（摇树优化）**指打包时把"导出了但没人引用"的代码摇掉、不进产物。它依赖 ES Module 的静态结构——编译期就能分析出谁被引用了、谁是死代码（原理见打包器一页）。实操建议：尽量用 ESM 写法，避免 `import *` 把整个库整包拖进来。

### 常见误区

- **给首屏内容也懒加载**：首屏图要的是"快"不是"省"，懒加载只属于视口外内容。
- **懒加载不做占位**：页面跳来跳去，省了流量伤了体验，CLS 分数还爆炸。
- **把 `import()` 当万能药拆得稀碎**：小 chunk 满天飞，请求数爆炸，总耗时反升。

## 生活类比

**类比一：全家桶与单点。** 打包器默认端上来的是"全家桶套餐"：你只想吃一个汉堡（首页），也得为薯条、鸡翅、蛋挞（订单页、设置页、帮助中心）付钱并拎着走。代码分割就是改回"单点"：吃什么点什么。懒加载则更进一步——"吃完再下单下一份"：服务员（IntersectionObserver）盯着你的餐盘，快见底了才去厨房取下一份，而不是一次把十份全堆在桌上占地方。

**类比二：图书馆借书。** 没人写作业前把整个书架搬回家，而是一本一本借（按需 chunk）。借来的书先在桌上用书立占好位置（宽高占位、骨架屏），书到手直接放进空位，不会把桌上其他东西挤得东倒西歪（布局跳动）。细心的管理员还会盯着你的阅读进度，快读完了就把下一本悄悄递过来（预取），整个过程你毫无等待感。

## 交互动画

下面这台打包流程演示器从入口 main.js 出发，跟着"入口 → 解析 → 依赖图 → 合并 chunk → 产物"五步逐步播放。重点观察依赖图：main.js → router.js → home.js 这条链是首屏真正需要的；而 detail.js 没有被任何模块静态引用——在真实项目里它就是被 `import()` 动态引用的详情页 chunk，只有真的跳到详情页那一刻才会进入下载队列。对照上一页"首屏替所有页面买单"的瀑布图，感受分割后首屏的负担轻了多少。

::anim bundler-flow
```json
{"entry": "main.js", "modules": [{"name": "main.js", "deps": ["router.js"]}, {"name": "router.js", "deps": ["home.js"]}, {"name": "home.js", "deps": []}, {"name": "detail.js", "deps": []}]}
```

## 动手检验

学完就练，三道小题检验你是否分得清"什么时候该懒、什么时候该快"（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[首屏性能优化](#/t/s7-first-screen) 与 [Vite 原理与配置](#/t/s4-vite) —— 代码分割是首屏优化的核心手段，而分割产物正是构建工具在打包阶段切出来的。
- **后置知识**：[Core Web Vitals 核心指标](#/t/s7-core-web-vitals) —— 分割与懒加载做好了 LCP（最大内容绘制，衡量主内容出现时间的指标）才有得救；占位防跳动则是保住 CLS 的关键动作。
- **横向联系**（跨阶段）：[HTTP/HTTPS 与缓存](#/t/s2-http-cache) 与 [手写简易打包器](#/t/s5-mini-bundler) —— chunk 靠内容 hash 与强缓存配合才能长效复用；想真正吃透 chunk 怎么切出来的，去亲手写个迷你打包器。

## 记忆锚点

> 🧠 **口诀**：按需分割路由级，占位骨架防跳动
>
> 🃏 **复习卡片**
> **问**：动态 import 与静态 import 的区别？
> **答**：静态 import 编译期确定依赖并打包进主 chunk；动态 import() 返回 Promise、运行时按需加载独立 chunk，实现路由级懒加载，但过度分割会造成请求碎片化。
