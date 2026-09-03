---
id: s3-vue-router
title: Vue Router
stage: 3
deps: [s3-vue-composition]
tags: [vue, 路由, 守卫, spa]
anchor: hash 改锚点，history 靠服务端兜底
card_q: hash 与 history 模式的区别？
card_a: "hash 基于 # 后内容变化、不发起请求、兼容好但 URL 带 #；history 用 pushState 改 URL 更美观，但刷新需服务端把所有路径回退到 index.html，否则 404。"
related: [s3-react-router, s7-lazyload-codesplit, s3-pinia]
---

# Vue Router

## 小白讲解

### 它是什么：单页应用里的"导航员"

先认识 **SPA（Single-Page Application，单页应用）**：整个网站只有一个 HTML 文件，你在站内"切换页面"时，浏览器并不会向服务器要一个新 HTML，而是由 JS 把当前组件卸下、换成另一个组件——页面没刷新，体验像原生 App。那么问题来了：用户点了"去用户页"，浏览器地址栏要变、界面也要换，**谁来决定"哪个网址显示哪个组件"？** 这就是**路由（Router）**的工作：维护一张「URL 路径 → 组件」的映射表，URL 一变就按表换组件。Vue Router 是 Vue 官方的路由器。

### 最小可用三步

1. 定义路由表：`createRouter({ history: createWebHistory(), routes })`，routes 里每项形如 `{ path: '/user/:id', component: User }`；
2. 在入口 `app.use(router)` 注册；
3. 模板里用两个内置组件：`<RouterLink to="/user/42">` 生成跳转链接（不会整页刷新），`<RouterView />` 是**出口**——当前匹配到的组件就渲染在这个位置。

组件内拿参数用组合式函数：`useRoute()` 返回当前路由信息（`route.params.id`、`route.query.keyword`），负责"读"；`useRouter()` 返回路由器实例（`router.push('/login')`、`router.back()`），负责"动作"。一个是地图，一个是方向盘。

### 动态路由与嵌套路由

用户详情页有成千上万个 id，不可能一条条写。把路径某段写成变量：`path: '/user/:id'`，它就能匹配 `/user/42`、`/user/100`，组件里从 `route.params.id` 取值——这叫**动态路由**。搜索词这类"不需要进路径结构"的参数放在查询串 `?keyword=vue`，从 `route.query` 取。

页面常有"外壳套内容"的结构：后台管理左侧菜单不变、右侧内容区切换。用**嵌套路由**：父路由配置 `children` 数组装子路由，父组件模板里再放一个 `<RouterView />` 作为二级出口，外壳只写一次，内容区随意换。

### 导航守卫：跳转路上的安检门

**导航守卫**是路由跳转过程中的钩子函数，最常用的是全局前置守卫 `router.beforeEach((to, from) => {...})`——每次跳转**进入组件之前**执行。典型用途是登录校验：给需要登录的路由打标记 `meta: { requiresLogin: true }`，守卫里检查 `to.meta` 和登录态，未登录就 `return '/login'` 重定向（或 `return false` 取消跳转）。它像机场安检：没登机牌（未登录）的旅客，直接被分流去值机柜台，根本到不了登机口。

### 两种模式：hash 与 history

路由改 URL 有两套手段，决定了两种模式。**hash 模式**：URL 用 `#/user/42`，`#` 后面的部分叫锚（fragment），它变化**不会向服务器发请求**，浏览器原生支持，部署零配置；缺点是 URL 里挂着个 `#`，不够美观。**history 模式**：用 HTML5 的 `pushState` API 直接改路径为 `/user/42`，URL 干净漂亮；但这个路径是"前端画上去的"，服务器上并没有 `/user/42` 这个文件——一旦用户在这个地址**刷新**，请求真的发到服务器，服务器找不到就返回 404。所以 history 模式要求服务端做**兜底配置**：所有路径都回退到 index.html，交给前端路由接管。顺带补一句时序：`pushState` 改 URL 发生在**导航确认**（守卫全部放行）之后而非点击瞬间，被守卫拦截或重定向的跳转不会改动地址栏。一句口诀收尾：hash 改锚点，history 靠服务端兜底。

### 常见误区

- **本地正常、线上刷新 404**：九成是切了 history 模式但服务端没配兜底，查服务器而不是查路由表。
- **动态参数变了页面"不刷新"**：`/user/1` 跳 `/user/2` 复用同一个组件实例，不会重新走生命周期，要监听 `route.params` 或用 `onBeforeRouteUpdate`。
- **忘记兜底路由**：加一条 `path: '/:pathMatch(.*)*'` 指向 404 页面，别让用户看到白屏。

<figure>
  <svg width="100%" viewBox="0 0 640 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="一次路由跳转的完整流程">
    <defs>
      <marker id="arrow3" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0,0 L7,3 L0,6 Z" fill="#64748b"/></marker>
    </defs>
    <rect x="20" y="30" width="110" height="64" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>
    <text x="75" y="56" font-size="12" text-anchor="middle" fill="#1d4ed8">点击 RouterLink</text>
    <text x="75" y="76" font-size="11" text-anchor="middle" fill="#64748b">to="/user/42"</text>
    <rect x="160" y="30" width="110" height="64" rx="8" fill="#fef9c3" stroke="#eab308" stroke-width="2"/>
    <text x="215" y="56" font-size="12" text-anchor="middle" fill="#854d0e">匹配路由表</text>
    <text x="215" y="76" font-size="11" text-anchor="middle" fill="#a16207">/user/:id 命中</text>
    <rect x="300" y="30" width="150" height="64" rx="8" fill="#fee2e2" stroke="#ef4444" stroke-width="2"/>
    <text x="375" y="52" font-size="12" text-anchor="middle" fill="#991b1b">全局守卫 beforeEach</text>
    <text x="375" y="72" font-size="11" text-anchor="middle" fill="#b91c1c">未登录 → 重定向 /login</text>
    <text x="375" y="88" font-size="11" text-anchor="middle" fill="#16a34a">已登录 → 放行</text>
    <rect x="480" y="30" width="140" height="64" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
    <text x="550" y="52" font-size="12" text-anchor="middle" fill="#166534">导航确认，更新 URL</text>
    <text x="550" y="72" font-size="11" text-anchor="middle" fill="#64748b">pushState，不发请求</text>
    <path d="M130,62 L156,62" stroke="#64748b" stroke-width="2" marker-end="url(#arrow3)"/>
    <path d="M270,62 L296,62" stroke="#64748b" stroke-width="2" marker-end="url(#arrow3)"/>
    <path d="M450,62 L476,62" stroke="#64748b" stroke-width="2" marker-end="url(#arrow3)"/>
    <rect x="170" y="150" width="200" height="58" rx="8" fill="#e0e7ff" stroke="#6366f1" stroke-width="2"/>
    <text x="270" y="174" font-size="12" text-anchor="middle" fill="#3730a3">卸载旧组件，挂载 User 组件</text>
    <text x="270" y="194" font-size="11" text-anchor="middle" fill="#4338ca">params.id = 42，onMounted 可发请求</text>
    <rect x="410" y="150" width="180" height="58" rx="8" fill="#f3e8ff" stroke="#a855f7" stroke-width="2"/>
    <text x="500" y="174" font-size="12" text-anchor="middle" fill="#7e22ce">&lt;RouterView /&gt; 显示</text>
    <text x="500" y="194" font-size="11" text-anchor="middle" fill="#9333ea">页面切换完成，全程未刷新</text>
    <path d="M550,98 Q550,124 374,158" stroke="#16a34a" stroke-width="2" fill="none" marker-end="url(#arrow3)"/>
    <text x="475" y="132" font-size="11" fill="#166534">导航确认后</text>
    <path d="M370,179 L406,179" stroke="#64748b" stroke-width="2" marker-end="url(#arrow3)"/>
  </svg>
  <figcaption>一次 SPA 跳转的完整链路：匹配路由 → 守卫安检 → 导航确认后改 URL（不发请求）→ 挂载组件渲染到 RouterView。</figcaption>
</figure>

## 生活类比

**类比一：公司前台与门禁。** 访客登记簿上的"要找的部门"是 **URL**；墙上那张"部门名 → 会议室"的分布图是**路由表**；前台保安是**导航守卫**——查你有没有工卡（登录态），没有就把你领去访客登记处办卡（重定向到登录页），而不是让你硬闯；会议室 `<RouterView>` 则是同一个房间：今天市场部用就摆市场的牌子，明天技术部用就换技术的牌子——房间没换（页面没刷新），牌子换了（组件换了）。

**类比二：名片背面便签 vs 正式公文编号。** hash 模式像把信息写在名片**背面**：翻过来看就能改（`#` 后面的变化只在浏览器本地处理），对外递名片（向服务器发请求）时背面内容根本不递过去，所以服务器永远不用认识它。history 模式像给每页起**正式公文编号**（干净的路径）：看着专业，但档案室（服务器）必须提前登记"所有编号都先送总台 index.html 处理"，否则访客拿着编号来查实体档案，只会得到一句"查无此人"（404）。

## 交互动画

下面的步骤播放器演示一次完整跳转：从点击 RouterLink 开始，依次经过路由表匹配、全局守卫安检、导航确认后更新 URL，最后组件挂载到 RouterView。请逐步点击，重点观察第 3 步——守卫在这里有两种分支：放行继续走，或重定向去登录页。

::anim steps-player
```json
{"steps":[{"title":"① 点击跳转入口","html":"用户点击 <code>&lt;RouterLink to=\"/user/42\"&gt;</code>，或代码里执行 <code>router.push('/user/42')</code>","note":"路由跳转的两种常见起点"},{"title":"② 匹配路由表","html":"/user/42 命中 <code>{ path: '/user/:id', component: User }</code>，解析出 params.id = 42","note":"动态路由：一段路径当变量用"},{"title":"③ 全局守卫 beforeEach","html":"检查 <code>to.meta.requiresLogin</code>：未登录 return '/login' 重定向；已登录放行","note":"安检门：不良请求到不了组件就折返"},{"title":"④ 导航确认，更新 URL","html":"守卫放行后导航才被确认，history 模式调用 <code>history.pushState</code> 把地址改成 /user/42，hash 模式改 # 后的锚点","note":"被拦截或重定向的跳转不会改动地址栏"},{"title":"⑤ 卸旧挂新","html":"旧组件卸载，User 组件挂载，onMounted 里拿着 params.id = 42 去请求用户数据","note":"同参数间跳转复用实例，需监听 route 更新"},{"title":"⑥ 渲染到 RouterView","html":"新页面出现在 <code>&lt;RouterView /&gt;</code> 出口，beforeEach 之后还有 afterEach 适合做埋点统计","note":"全程无刷新，地址栏与界面同步完成"}]}
```

## 动手检验

学完就练，三道小题检验你是不是真的理解路由模式与守卫（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[Vue3 组合式 API](#/t/s3-vue-composition) —— 路由页面本质是组件，useRoute/useRouter 都是组合式函数，先把 `<script setup>` 用顺。
- **后置知识**：[Pinia 状态管理](#/t/s3-pinia) —— 守卫里判断「是否已登录」时，登录态通常存在 Pinia 里；路由管"去哪"，状态库管"带着什么去"。
- **横向联系**（跨阶段）：[懒加载与代码分割](#/t/s7-lazyload-codesplit) —— 把路由写成 `component: () => import('./User.vue')`，每个页面单独打包、访问时才下载，是 SPA 首屏优化的标配手段。
- **双栈对照**（React 视角）：[React Router](#/t/s3-react-router) —— 同为 SPA 路由：Vue Router 内置全局守卫 beforeEach，React 惯用包装组件或 loader 校验；而 history 模式的刷新 404 问题与「服务端兜底回 index.html」的解法，两边完全一致。

## 记忆锚点

> 🧠 **口诀**：hash 改锚点，history 靠服务端兜底
>
> 🃏 **复习卡片**
> **问**：hash 与 history 模式的区别？
> **答**：hash 基于 # 后内容变化、不发起请求、兼容好但 URL 带 #；history 用 pushState 改 URL 更美观，但刷新需服务端把所有路径回退到 index.html，否则 404。
