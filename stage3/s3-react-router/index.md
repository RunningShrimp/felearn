---
id: s3-react-router
title: React Router
stage: 3
deps: [s3-react-jsx-vdom]
tags: [react, 路由, 嵌套路由, spa]
anchor: 路径即组件，嵌套路由 Outlet 承接
card_q: React Router 中如何做路由守卫？
card_a: 没有 Vue 式全局守卫，惯用包装组件：渲染前校验权限，不满足则 Navigate 重定向；也可集中配置 loader 在进入路由前做数据与权限校验。
related: [s3-vue-router]
---

# React Router

> 本文示例基于 React 18+ 与 React Router v6+，统一使用函数组件 + Hooks 写法。

## 小白讲解

### 它是什么：把 URL 变成"该显示哪个组件"的对照表

前面学的 React 应用都挤在一个页面里。而真实的网站有 /home、/detail/3、/login 等很多"地址"。React 应用通常是 **SPA**（Single Page Application，单页应用：整个站点其实只有一个 HTML 文件，"换页面"的本质是**换组件**）。这个"URL → 组件"的对照与切换工作，就交给 React Router（路由器）：你声明一张路由表，URL 一变，路由器就查出该渲染哪些组件。

### 核心三件套：路由表、Link、Outlet

路由表可以用 `<Routes>/<Route>` 声明式写法或 createBrowserRouter 配置式写法建立；页面之间导航用 `<Link to="/about">`——它最终渲染成一个 `<a>` 标签，但点击时**不整页刷新**，而是改 URL 并通知路由器重新匹配（这正是它和裸 `<a href>` 的本质区别）。**嵌套路由**则靠 `<Outlet />`（出口）：在父路由组件里放一个 Outlet，子路由匹配到的组件就渲染在这个位置——侧边栏、顶栏这些布局写一次，内容区随 URL 变化。

### 动态路由与传参

把 path 写成 `/detail/:id` 就是**动态路由**（:id 是参数占位符）：访问 /detail/3 时，用 useParams() 拿到 `{ id: '3' }`。跨页面传参除了路径参数，还有 `?keyword=css` 这样的查询参数（useSearchParams 读写），以及跳转时顺路携带的 state（跳转方传、useLocation 读，不显示在地址栏，适合传对象）。

### 导航守卫：React Router 没有"全局守卫"

Vue Router 有 beforeEach 这样的全局守卫（见[Vue Router](#/t/s3-vue-router)页）；**React Router 没有这个内置概念**，惯用两种替代方案：

1. **包装组件**：写一个 RequireAuth 组件，渲染时先校验登录态，不通过就渲染 `<Navigate to="/login" replace />`（Navigate 是"渲染即跳转"的组件），通过就渲染 `<Outlet />`；把需要保护的路由包在它里面。
2. **loader**：在路由配置上挂 loader 函数，它会在**进入路由之前**执行，适合做权限校验和预取页面数据，不满足条件可以直接 redirect 重定向。

<figure>
  <svg width="100%" viewBox="0 0 640 270" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="React Router 匹配与守卫流程图">
    <defs>
      <marker id="arw4" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
        <path d="M0,0 L8,4 L0,8 Z" fill="#64748b"/>
      </marker>
    </defs>
    <rect x="20" y="24" width="120" height="52" rx="8" fill="#ede9fe" stroke="#7c3aed" stroke-width="1.5"/>
    <text x="80" y="46" font-size="13" text-anchor="middle" fill="#5b21b6">URL: /orders</text>
    <text x="80" y="66" font-size="11" text-anchor="middle" fill="#6d28d9">点击 Link 改地址</text>
    <line x1="144" y1="50" x2="174" y2="50" stroke="#64748b" stroke-width="2" marker-end="url(#arw4)"/>
    <rect x="180" y="24" width="130" height="52" rx="8" fill="#dbeafe" stroke="#2563eb" stroke-width="1.5"/>
    <text x="245" y="46" font-size="13" text-anchor="middle" fill="#1e40af">匹配路由表</text>
    <text x="245" y="66" font-size="11" text-anchor="middle" fill="#1d4ed8">path: 'orders'</text>
    <line x1="314" y1="50" x2="344" y2="50" stroke="#64748b" stroke-width="2" marker-end="url(#arw4)"/>
    <rect x="350" y="24" width="130" height="52" rx="8" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.5"/>
    <text x="415" y="46" font-size="13" text-anchor="middle" fill="#713f12">RequireAuth</text>
    <text x="415" y="66" font-size="11" text-anchor="middle" fill="#854d0e">登录了吗？</text>
    <line x1="484" y1="50" x2="514" y2="50" stroke="#64748b" stroke-width="2" marker-end="url(#arw4)"/>
    <text x="492" y="40" font-size="11" fill="#16a34a">通过</text>
    <rect x="520" y="24" width="104" height="52" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="572" y="46" font-size="13" text-anchor="middle" fill="#14532d">渲染页面</text>
    <text x="572" y="66" font-size="11" text-anchor="middle" fill="#166534">布局 + Outlet</text>
    <line x1="415" y1="76" x2="415" y2="114" stroke="#64748b" stroke-width="2" marker-end="url(#arw4)"/>
    <text x="424" y="100" font-size="11" fill="#dc2626">未通过</text>
    <rect x="350" y="120" width="130" height="52" rx="8" fill="#fee2e2" stroke="#dc2626" stroke-width="1.5"/>
    <text x="415" y="142" font-size="12" text-anchor="middle" fill="#7f1d1d">&lt;Navigate to="/login"/&gt;</text>
    <text x="415" y="162" font-size="11" text-anchor="middle" fill="#991b1b">渲染即重定向</text>
    <line x1="484" y1="146" x2="514" y2="146" stroke="#64748b" stroke-width="2" marker-end="url(#arw4)"/>
    <rect x="520" y="120" width="104" height="52" rx="8" fill="#f1f5f9" stroke="#475569" stroke-width="1.5"/>
    <text x="572" y="142" font-size="13" text-anchor="middle" fill="#0f172a">/login 页面</text>
    <text x="572" y="162" font-size="11" text-anchor="middle" fill="#334155">登录后跳回原页</text>
    <rect x="20" y="200" width="604" height="46" rx="8" fill="#fff7ed" stroke="#f59e0b" stroke-width="1.5"/>
    <text x="36" y="219" font-size="12" fill="#9a3412">在 /orders 按 F5 刷新：浏览器真的向服务器要 /orders 这个文件 —— 需要服务器把未命中路径</text>
    <text x="36" y="238" font-size="12" fill="#9a3412">回退到 index.html（history 模式必配），否则用户刷新就 404。</text>
  </svg>
  <figcaption>路由流程：URL 变化 → 匹配路由表 → 守卫校验（不通过则 Navigate 重定向）→ 渲染布局与 Outlet 内容。</figcaption>
</figure>

### 两种模式与一个必踩的坑

BrowserRouter 使用 history API（pushState）修改 URL，地址干净好看；但用户在 /list 页**按下 F5 刷新**时，浏览器真的向服务器请求 /list 这个文件——服务器上没有，就 404。所以 history 模式必须让服务端做**回退路由**（fallback：所有未命中的路径都返回 index.html）。HashRouter 则用 # 后面的部分当路由，# 后变化不发起请求，刷新天然不 404，代价是地址里带个 #。另外，页面组件可以用 React.lazy 懒加载，让首屏只下载当前页的代码（详见[懒加载与代码分割](#/t/s7-lazyload-codesplit)）。

### 常见误区

- **用 `<a href>` 代替 `<Link>`**：触发整页刷新，整个应用重新启动，登录态、组件里的状态全部丢失。
- **上线后刷新 404**：忘了配服务端回退路由，本地开发没事（devServer 默认回退），一部署就暴露。
- **嵌套路由"有 URL 没画面"**：父组件里忘了写 `<Outlet />`，子路由匹配到了却无处渲染。

## 生活类比

**类比一：酒店房间分配。** 前台（路由器）拿着一张"房号（URL）→ 房型（组件）"的对照表；客人报房号后先过门禁验证（守卫：没卡就送回大堂，即重定向到 /login），验证通过进入房间套间（父布局），套间里的"可变隔间"（Outlet）再按订单换成大床房或双床房（子组件）。整个过程中楼（SPA 外壳）不用推倒重建，只换房间里的布置。

**类比二：遥控器换台与重新开机。** `<Link>` 是遥控器换台：信号（应用状态）不中断，画面（组件）切换；`<a href>` 整页刷新则是关机再开机重新搜台，看到哪个台不重要，重要的是"正在播放的临时内容"（组件状态）全没了。嵌套路由像综艺节目：固定舞台和灯光（布局）一直亮着，只有中央表演区（Outlet）每轮换节目。

## 交互动画

下面的步骤播放器演示"小美点击侧边栏的订单页"后发生的完整路由流程：请逐步点击"下一步"，对照观察 URL 与页面内容的变化——从 Link 改地址、路由表匹配，到守卫发现未登录如何重定向 /login，登录回跳后如何命中嵌套路由并渲染进 Outlet，最后一步演示刷新时服务端回退为什么必不可少。

::anim steps-player
```json
{"steps":[
  {"title":"① 点击导航","html":"点击 <code>&lt;Link to=&quot;/orders&quot;&gt;</code>，URL 变为 /orders，页面<strong>没有</strong>整页刷新","note":"history.pushState 只改地址栏并通知路由器"},
  {"title":"② 匹配路由表","html":"路由器按配置逐条匹配，命中 <code>path: 'orders'</code>","note":"动态段如 orders/:id 也在这一步解析出参数"},
  {"title":"③ 守卫校验","html":"外层的 <code>&lt;RequireAuth&gt;</code> 检查登录态：未登录 → 渲染 <code>&lt;Navigate to=&quot;/login&quot; /&gt;</code>","note":"React Router 没有全局守卫，守卫就是一个普通组件"},
  {"title":"④ 登录后回跳","html":"登录完成后跳回 /orders，再次走一遍匹配流程","note":"replace 跳转不留历史记录，回退不绕路"},
  {"title":"⑤ 渲染嵌套路由","html":"布局路由渲染侧边栏与顶栏，订单页渲染进布局里的 <code>&lt;Outlet /&gt;</code>","note":"布局只挂载一次，出口内容随 URL 切换"},
  {"title":"⑥ 刷新也不慌","html":"在 /orders 按 F5：服务器把未命中路径回退到 index.html，应用重启后由路由表渲染订单页","note":"没有回退配置就会 404——history 模式的必配项"}
]}
```

## 动手检验

学完就练：三道小题，检验路由表、守卫、两种模式有没有真的分清（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[React JSX 与虚拟 DOM](#/t/s3-react-jsx-vdom) —— 路由表里全是组件与 JSX，"换页 = 换组件"的认知建立在虚拟 DOM 渲染之上。
- **后置知识**：[mini-React 简化 Fiber reconcile](#/t/s5-mini-react-fiber) —— 路由切换的本质是组件树的卸载与重建，想深入理解这一过程，就要懂 Fiber 架构里的提交（commit）阶段。
- **横向联系**（跨阶段）：[懒加载与代码分割](#/t/s7-lazyload-codesplit) —— 路由懒加载按需下载页面 chunk，直接决定首屏要加载多少 JS，理解 chunk 生成原理才能配好按需加载。
- **横向联系**（双栈对照）：[Vue Router](#/t/s3-vue-router) —— Vue 有全局 beforeEach 守卫，React 用"包装组件 + Navigate"或 loader 替代；hash 与 history 两种模式的坑两边一模一样。

## 记忆锚点

> 🧠 **口诀**：路径即组件，嵌套路由 Outlet 承接
>
> 🃏 **复习卡片**
> **问**：React Router 中如何做路由守卫？
> **答**：没有 Vue 式全局守卫，惯用包装组件：渲染前校验权限，不满足则 Navigate 重定向；也可集中配置 loader 在进入路由前做数据与权限校验。
