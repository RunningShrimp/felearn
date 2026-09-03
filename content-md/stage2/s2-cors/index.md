---
id: s2-cors
title: 跨域与同源策略
stage: 2
deps: [s2-http-cache]
tags: [跨域, cors, 同源策略, 预检]
anchor: 非简单先 OPTIONS，服务端点头才放行
card_q: 什么请求会触发预检？
card_a: 非简单请求会先发 OPTIONS 预检：如 PUT/DELETE 方法、Content-Type 为 application/json、携带自定义头；服务器返回 Access-Control-Allow-* 系列头许可后才会发真实请求。
related: [s2-security-xss-csrf]
---

# 跨域与同源策略

## 小白讲解

先想一个问题：你在浏览器里登录了自己的邮箱，然后又打开了一个陌生网站。如果没有任何限制，这个陌生网站的代码理论上也能"替你"向邮箱服务器发请求——因为浏览器会自动带上你的登录凭证。为了不让这种事发生，浏览器内置了一条铁律：**同源策略（Same-Origin Policy）**。而日常开发中反复报错的 **CORS（跨域资源共享）**，就是这条铁律的"官方放行"机制。本页先把铁律讲清楚，再讲怎么合规放行。

### 它是什么：什么才算"同源"

两个地址只要**协议、域名、端口**三者完全相同，就叫**同源**。拿 `https://a.com/page` 来说：`https://a.com/api` 同源（路径不影响判断）；`http://a.com` 不同源（协议从 https 变成了 http）；`https://a.com:8080` 不同源（端口不同）；`https://b.com` 就更不同源了。只要有一条不同，浏览器就认定这是**跨域（也叫跨源）请求**，要按跨域规则处理。注意：同源是"协议+域名+端口"三件套的整体判断，跟路径、参数无关。

### 为什么要有同源策略

同源策略保护的是"你在这家网站的数据，不能被那家网站偷看"。回忆上一页：浏览器发请求会自动携带 cookie（你的身份凭证）。假如没有同源策略，你登录网银后随手打开一个恶意页面，它就能悄悄向网银服务器发请求并把响应读走——服务器看到 cookie 有效，根本分不清这是"你本人操作"还是"恶意页面代发"。所以浏览器给 JS 划了条线：**不同源的文档，互相不能读对方的数据**。这是浏览器安全的地基石，后面的安全页还会回到它。

### 关键澄清：拦的是"读取"，不是"发送"

新手最容易误解的一点：跨域请求**其实发出去了**，服务器甚至正常处理了（后端日志里看得清清楚楚）。浏览器拦下的是最后一步——**不把响应交给页面里的 JS**。响应就像被海关扣下的包裹：货到了港口，但你取不出来。而 CORS 就是海关的"官方放行"机制：服务器在响应头里盖一个章，声明"我允许某某网站来读我"，浏览器看到章，才把响应交给 JS。

<figure>
  <svg width="100%" viewBox="0 0 640 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="同源策略与 CORS 放行示意图">
    <defs>
      <marker id="arrow-cors" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
        <path d="M0,0 L7,3 L0,6 Z" fill="#64748b"/>
      </marker>
    </defs>
    <rect x="16" y="116" width="150" height="70" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
    <text x="91" y="144" font-size="14" text-anchor="middle" fill="#1d4ed8">页面 JS</text>
    <text x="91" y="164" font-size="11" text-anchor="middle" fill="#475569">https://a.com</text>
    <rect x="240" y="36" width="180" height="60" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
    <text x="330" y="61" font-size="13" text-anchor="middle" fill="#15803d">请求 https://a.com/api</text>
    <text x="330" y="80" font-size="11" text-anchor="middle" fill="#166534">同源：直接放行</text>
    <rect x="240" y="182" width="180" height="60" rx="10" fill="#fef9c3" stroke="#ca8a04" stroke-width="2"/>
    <text x="330" y="207" font-size="13" text-anchor="middle" fill="#a16207">请求 https://b.com/api</text>
    <text x="330" y="226" font-size="11" text-anchor="middle" fill="#854d0e">跨域：看响应头有没有盖章</text>
    <rect x="486" y="36" width="138" height="60" rx="10" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
    <text x="555" y="61" font-size="13" text-anchor="middle" fill="#0369a1">响应交给 JS</text>
    <text x="555" y="80" font-size="11" text-anchor="middle" fill="#075985">数据正常读取</text>
    <rect x="486" y="130" width="138" height="56" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
    <text x="555" y="152" font-size="12" text-anchor="middle" fill="#15803d">有 Allow-Origin 章</text>
    <text x="555" y="170" font-size="11" text-anchor="middle" fill="#166534">CORS 放行</text>
    <rect x="486" y="224" width="138" height="56" rx="10" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
    <text x="555" y="246" font-size="12" text-anchor="middle" fill="#b91c1c">没有章</text>
    <text x="555" y="264" font-size="11" text-anchor="middle" fill="#991b1b">浏览器扣下响应，报 CORS 错</text>
    <path d="M166 138 C 200 120 206 70 240 66" stroke="#64748b" stroke-width="2" fill="none" marker-end="url(#arrow-cors)"/>
    <path d="M166 164 C 200 182 206 216 240 214" stroke="#64748b" stroke-width="2" fill="none" marker-end="url(#arrow-cors)"/>
    <path d="M420 66 H 486" stroke="#64748b" stroke-width="2" fill="none" marker-end="url(#arrow-cors)"/>
    <path d="M420 206 C 450 190 460 170 486 160" stroke="#64748b" stroke-width="2" fill="none" marker-end="url(#arrow-cors)"/>
    <text x="436" y="138" font-size="11" fill="#15803d">盖了章</text>
    <path d="M420 222 C 450 232 460 248 486 252" stroke="#64748b" stroke-width="2" fill="none" marker-end="url(#arrow-cors)"/>
    <text x="436" y="262" font-size="11" fill="#b91c1c">没盖章</text>
  </svg>
  <figcaption>同源策略拦的是响应读取权：同源直接放行；跨域要看服务器是否用 Access-Control-Allow-Origin 盖章。</figcaption>
</figure>

### CORS 怎么盖章：响应头

最核心的章是 `Access-Control-Allow-Origin`：服务器可以写具体来源（如 `https://a.com`），也可以写 `*`（允许任何来源）。但有一个著名的坑：如果请求要携带 cookie（叫"凭证模式"，前端 fetch 要配 `credentials: 'include'`），`*` 无效——必须写具体域名，并且额外加一个 `Access-Control-Allow-Credentials: true` 头，浏览器才放行。所以"后端加了 \* 还报跨域错"是真实项目里的高频问题。

### 简单请求与预检请求

浏览器把跨域请求分成两档。**简单请求**（如不带自定义头的 GET/POST，Content-Type 是 `application/x-www-form-urlencoded`、`multipart/form-data`、`text/plain` 这几种传统格式）直接发出，服务器盖了章就放行。**非简单请求**（比如 PUT/DELETE 方法、Content-Type 为 `application/json`、带自定义头如 `X-Token`）要多走一步：浏览器先自动发一个 **OPTIONS 预检请求**，用 `Access-Control-Request-Method` 和 `Access-Control-Request-Headers` 把"我接下来想用什么方法、带什么头"先报给服务器；服务器用 `Access-Control-Allow-Methods`、`Access-Control-Allow-Headers` 等头回应"可以"，预检通过后才发真正的请求；预检不通过，浏览器直接报 CORS 错误。预检是浏览器自动发的，你的代码里根本看不到它——很多人第一次遇到都以为是自己接口写错了。

### 开发期怎么办：代理

生产环境的跨域要后端配好 CORS 响应头（或统一走网关）。开发期更常用**代理（proxy）**：给开发服务器（如 Vite 的 `server.proxy`）配一条转发规则，浏览器请求自己的同源接口，开发服务器在幕后转发给真正的后端——服务器和服务器之间互相调用，不受同源策略管，等于找了个"内部员工"替你跑腿。理解了"限制只存在于浏览器"，代理方案就好懂了。

### 常见误区

- **误区一：跨域是前端代码写错了。** 拦截发生在浏览器，但放行的钥匙握在服务端响应头里，通常需要前后端配合解决。
- **误区二：看到 OPTIONS 报错就以为是接口挂了。** 先看预检响应里有没有正确的 `Access-Control-Allow-*` 头，这是预检失败的标准排查路径。
- **误区三：加了 `*` 就万事大吉。** 带 cookie 的凭证请求下 `*` 无效，必须写具体来源并配合 `Access-Control-Allow-Credentials`。

## 生活类比

**类比一：小区门禁与访客章。** 你住在 A 小区（页面来源 a.com），去 B 小区找朋友顺便取个包裹（向 b.com 发请求）。保安（浏览器）不会拦你走进 B 小区的大门——请求确实发出去了，B 小区的物业也确实把包裹打包好了（服务器处理了请求）。但你想把包裹带出 B 小区，物业必须在包裹上盖一个"允许带入 A 小区"的章（响应头 `Access-Control-Allow-Origin: https://a.com`）；保安放行时只认章。没盖章？你人能回来，包裹却被扣在门卫室，两手空空——这就是"请求成功、JS 拿不到响应"。至于"预检"，就像你开货车进小区前，保安先让你到岗亭登记"我要开什么车、装什么货"，物业点头后才放行货车。

**类比二：前台代取外卖。** 写字楼门禁森严，外卖员（跨域请求）进不去。但你可以把餐送到楼下的物业前台（同源的开发服务器代理），前台本来就持有整栋楼的通行权限，由它转交给目标办公室，再把回执带出来。服务器与服务器之间互相调用不受"门禁"管——开发期的 proxy 方案用的正是这个思路。

## 交互动画

下面这台步骤播放器把一次跨域请求拍成了连续剧。请从第 1 步开始点"下一步"推进：先看浏览器如何判定"不同源"，再对比简单请求"直接发"与非简单请求"先发 OPTIONS 预检"的差别；重点盯第 4 步——服务器在响应头里盖章，第 5 步浏览器才把响应交给页面；最后看第 6 步：没盖章时报的 CORS 错误到底拦住了什么。

::anim steps-player
```json
{"steps":[{"title":"第 1 步：判定同源","html":"页面在 <code>https://a.com</code>，想请求 <code>https://api.b.com</code>，域名不同 → 跨域","note":"协议、域名、端口任一不同就算跨源"},{"title":"第 2 步：先分简单还是复杂","html":"带自定义头 <code>X-Token</code> 的 POST 属于非简单请求，浏览器要先发预检","note":"纯 GET 等简单请求没有这一步，直接发"},{"title":"第 3 步：OPTIONS 预检出发","html":"浏览器自动发出 <code>OPTIONS</code> 预检，附上 <code>Access-Control-Request-Method</code> 等头，告诉服务器我接下来想干什么","note":"预检不是你的代码发的，是浏览器自动发的"},{"title":"第 4 步：服务器点头","html":"服务器响应带 <code>Access-Control-Allow-Origin</code> 等头，声明允许的来源、方法与请求头","note":"钥匙在服务端：没这些头，后面全卡住"},{"title":"第 5 步：真实请求与放行","html":"预检通过 → 浏览器发出真正的 POST，并把响应交给页面 JS","note":"到这一步数据才真正可读"},{"title":"第 6 步：不通过的下场","html":"预检没通过 → 控制台报 CORS 错误，页面 JS 拿不到响应","note":"预检没通过时，真正的请求根本不会发出；不带预检的简单请求才是「请求已到服务器、响应被浏览器扣下」"}]}
```

## 动手检验

学完就练，三道小题检验你是不是真的分清了"发送被拦"和"读取被拦"、简单请求和预检请求（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[HTTP/HTTPS 与缓存](#/t/s2-http-cache) —— 先懂"请求-响应-状态码"这套对话规则和 cookie 凭证，才能理解浏览器在这条链路上加了什么限制。
- **后置知识**：[XSS/CSRF 安全基础](#/t/s2-security-xss-csrf) —— 同源策略防的是"别人读你的数据"；下一页讲坏人怎么"借你的身份发请求"，两道防线合起来才是完整的安全观。
- **横向联系**（跨阶段）：[Hybrid 与 WebView 通信](#/t/s6-hybrid-webview) —— WebView 里的 H5 同样面临跨域，实际项目常由原生容器或网关配合解决。

## 记忆锚点

> 🧠 **口诀**：非简单先 OPTIONS，服务端点头才放行
>
> 🃏 **复习卡片**
> **问**：什么请求会触发预检？
> **答**：非简单请求会先发 OPTIONS 预检：如 PUT/DELETE 方法、Content-Type 为 application/json、携带自定义头；服务器返回 Access-Control-Allow-* 系列头许可后才会发真实请求。
