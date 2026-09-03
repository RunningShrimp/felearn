---
id: s2-security-xss-csrf
title: XSS/CSRF 安全基础
stage: 2
deps: [s2-http-cache, s2-cors]
tags: [安全, xss, csrf, csp]
anchor: XSS 注入转义拦，CSRF 伪造 Token 防
card_q: CSRF 为什么能得手？前端如何防？
card_a: 浏览器自动携带 cookie 使伪造请求看起来合法；防御：服务端校验 CSRF Token、SameSite=Lax/Strict 限制跨站 cookie、校验 Origin/Referer，敏感操作二次验证。
related: [s6-hybrid-webview]
---

# XSS/CSRF 安全基础

## 小白讲解

前两页我们认识了浏览器的两条规则：请求会自动携带 cookie（HTTP 缓存页里讲的凭证），以及同源策略拦住"别家网站读我们的数据"（跨域页）。但浏览器还有一面它完全信任的东西——**网页里跑的代码**。这一页讲两个最经典的攻击：坏人利用浏览器的信任骗它，一个叫 **XSS**，一个叫 **CSRF**。先建立一句话直觉：**XSS 是"把坏代码塞进你的页面"，CSRF 是"借你的身份发请求"**。

### XSS：坏人往你页面里塞代码

**XSS（跨站脚本攻击，Cross-Site Scripting）** 指攻击者设法让"他写的 JavaScript"在你的网站上运行。为什么危险？因为脚本一旦在你的域名下运行，浏览器就把它当成"你自己网站的正经代码"：可以读 cookie、可以冒充用户调接口、可以改页面骗用户输入密码。按剧本不同分三类：

1. **存储型**：坏人把脚本写进留言板/评论区，服务器原样存下来；此后每个打开该页面的访客都会执行——杀伤面最大。
2. **反射型**：脚本藏在 URL 参数里（比如搜索关键词），服务器把参数原样拼回页面，受害者点了坏人的链接才中招。
3. **DOM 型**：不经过服务器，前端代码自己把不可信的数据直接塞进 `innerHTML`（innerHTML 会把字符串当 HTML 解析执行），等于亲手开门放贼。

防御核心一句话：**不可信数据永远不当代码执行**。具体拳法有四招：输出转义（把 `<` 变成 `&lt;`，让脚本从"命令"降级成"纯文字"）；优先用 `textContent` 而不是 `innerHTML` 插入动态内容；给 cookie 加 **HttpOnly** 标记（脚本读不到 cookie，偷不走）；部署 **CSP（内容安全策略，Content-Security-Policy）**——服务器用响应头声明"只允许这些来源的脚本执行"，就算被注入也跑不起来。

<figure>
  <svg width="100%" viewBox="0 0 640 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="XSS 与 CSRF 攻击链路对比图">
    <defs>
      <marker id="arrow-sec" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
        <path d="M0,0 L7,3 L0,6 Z" fill="#64748b"/>
      </marker>
    </defs>
    <text x="20" y="30" font-size="14" font-weight="bold" fill="#b91c1c">XSS：把坏代码塞进你的页面</text>
    <rect x="20" y="44" width="130" height="56" rx="8" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
    <text x="85" y="68" font-size="12" text-anchor="middle" fill="#b91c1c">坏人提交评论</text>
    <text x="85" y="86" font-size="11" text-anchor="middle" fill="#991b1b">夹带恶意脚本</text>
    <rect x="190" y="44" width="130" height="56" rx="8" fill="#fef9c3" stroke="#ca8a04" stroke-width="2"/>
    <text x="255" y="68" font-size="12" text-anchor="middle" fill="#a16207">服务器原样保存</text>
    <text x="255" y="86" font-size="11" text-anchor="middle" fill="#854d0e">页面原样渲染</text>
    <rect x="360" y="44" width="130" height="56" rx="8" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
    <text x="425" y="68" font-size="12" text-anchor="middle" fill="#1d4ed8">访客浏览器</text>
    <text x="425" y="86" font-size="11" text-anchor="middle" fill="#475569">脚本被当站点代码执行</text>
    <rect x="530" y="44" width="96" height="56" rx="8" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
    <text x="578" y="68" font-size="12" text-anchor="middle" fill="#b91c1c">cookie</text>
    <text x="578" y="86" font-size="11" text-anchor="middle" fill="#991b1b">被发往坏人</text>
    <path d="M150 72 H 190" stroke="#64748b" stroke-width="2" fill="none" marker-end="url(#arrow-sec)"/>
    <path d="M320 72 H 360" stroke="#64748b" stroke-width="2" fill="none" marker-end="url(#arrow-sec)"/>
    <path d="M490 72 H 530" stroke="#64748b" stroke-width="2" fill="none" marker-end="url(#arrow-sec)"/>

    <text x="20" y="168" font-size="14" font-weight="bold" fill="#b91c1c">CSRF：借你的身份发请求</text>
    <rect x="20" y="182" width="130" height="56" rx="8" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
    <text x="85" y="206" font-size="12" text-anchor="middle" fill="#b91c1c">你点开坏人网页</text>
    <text x="85" y="224" font-size="11" text-anchor="middle" fill="#991b1b">藏着自动提交的表单</text>
    <rect x="190" y="182" width="130" height="56" rx="8" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
    <text x="255" y="206" font-size="12" text-anchor="middle" fill="#1d4ed8">请求发往购物网站</text>
    <text x="255" y="224" font-size="11" text-anchor="middle" fill="#475569">浏览器自动带上 cookie</text>
    <rect x="360" y="182" width="130" height="56" rx="8" fill="#fef9c3" stroke="#ca8a04" stroke-width="2"/>
    <text x="425" y="206" font-size="12" text-anchor="middle" fill="#a16207">服务器验 cookie</text>
    <text x="425" y="224" font-size="11" text-anchor="middle" fill="#854d0e">误以为是本人操作</text>
    <rect x="530" y="182" width="96" height="56" rx="8" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
    <text x="578" y="206" font-size="12" text-anchor="middle" fill="#b91c1c">伪造请求得手</text>
    <text x="578" y="224" font-size="11" text-anchor="middle" fill="#991b1b">如转账/改信息</text>
    <path d="M150 210 H 190" stroke="#64748b" stroke-width="2" fill="none" marker-end="url(#arrow-sec)"/>
    <path d="M320 210 H 360" stroke="#64748b" stroke-width="2" fill="none" marker-end="url(#arrow-sec)"/>
    <path d="M490 210 H 530" stroke="#64748b" stroke-width="2" fill="none" marker-end="url(#arrow-sec)"/>

    <text x="20" y="292" font-size="12" fill="#475569">防御：XSS 靠输出转义 + CSP + HttpOnly；CSRF 靠 Token + SameSite + 校验 Origin。</text>
  </svg>
  <figcaption>两条攻击链：XSS 让坏代码在你的域名下运行；CSRF 让伪造请求自动携带你的 cookie。</figcaption>
</figure>

### CSRF：坏人借你的手发请求

**CSRF（跨站请求伪造，Cross-Site Request Forgery）** 不偷数据，而是**冒用你的身份**。剧本是这样的：你上午登录过购物网站 A，cookie 还有效；下午闲逛点开了坏人网站 B，B 的页面里藏着一个自动提交的表单，悄悄向 A 发一个"转账"请求。关键来了：这个请求到达 A 时，**浏览器会自动附上你在 A 的 cookie**——这正是本阶段反复讲的"凭证自动携带"。A 服务器一看 cookie 有效，误以为是本人操作，请求就成功了。注意整个过程中坏人根本没拿到你的 cookie，他只是"借用"了浏览器自动带它的习惯。

CSRF 能得手靠两个前提：一是 cookie 自动携带，二是服务器"只认 cookie、不认别的"。防御也就打这两个前提：

1. **CSRF Token**：服务器在页面表单里埋一个随机值，提交时必须原样带回；坏人站点拿不到这个值——这一次同源策略反而帮了我们（他读不到我们页面的内容），校验不过就拒绝。
2. **SameSite cookie**：给 cookie 设 `SameSite=Lax`，跨站 POST 与子资源请求默认不再携带 cookie，但顶级 GET 导航仍会带（所以敏感操作绝不能用 GET）；`SameSite=Strict` 则跨站一律不带，伪造的表单 POST 请求直接没了通行证。
3. **校验 Origin/Referer**：服务器看一眼请求"从哪个网站发起"，来自陌生站点就拒绝；转账、改密码这类敏感操作再加短信等二次验证兜底。

### XSS 和 CSRF 是一对组合威胁

要特别注意：如果 XSS 没防住，CSRF 的 Token 防御也可能被攻破——注入的脚本可以直接读页面里的 Token，再"合法"地提交。所以安全从来是**纵深防御**：转义 + CSP + HttpOnly 管 XSS，Token + SameSite 管 CSRF，一层失守还有下一层兜底，不能指望银弹。

### 常见误区

- **误区一：加了 HttpOnly 就安全了。** 它只堵"JS 读 cookie"这一条路；注入的脚本仍然能发请求、改页面、监听键盘输入。
- **误区二：只转义几个输入口就够了。** 存储型的数据会在列表页、详情页、搜索页等很多地方被渲染，漏一处就破防，要输出点全覆盖并配合 CSP 兜底。
- **误区三：上了 HTTPS 就没有这些攻击。** HTTPS 防的是传输途中被窃听篡改；页面内容本身有毒（XSS）或请求被伪造（CSRF），它管不着。

## 生活类比

**类比一：小区公告栏被塞假通知（XSS）。** 物业在公告栏（你的网页）贴通知，业主也允许留言（用户输入），但物业图省事，谁写什么就原样贴什么（不转义直接渲染）。坏人在纸条上写"看到本条请把家门钥匙挂在门口"（恶意脚本），邻居们看到后把它当成"物业的话"照做——因为大家默认**公告栏上的内容都是物业审核过的**。输出转义就是物业的审稿动作：把纸条里的"命令句"涂改成普通文字（`<` 变 `&lt;`），让它只能当字看、不能当指令办。

**类比二：健身房前台只认卡（CSRF）。** 你的会员卡（cookie）一直放在健身房前台，前台立了条规矩"只认卡不认人"（服务器只验证 cookie）。坏人开了一家"免费领礼品"的店，你一进门，他的店员立刻拿着一张以你名义写的申请单（自动提交的表单）跑去健身房前台——店员没带你的卡，但前台记得"这卡是登记过的"（浏览器自动附上 cookie），看卡就给办了。CSRF Token 相当于前台后来加的新规矩："办业务必须出示我亲手发给你的取件码"——取件码只有本人在场才拿得到，外人递来的单子一律退回。

## 交互动画

下面这台播放器把"坏人骗浏览器"的完整剧本拆成了七幕。从第 1 幕开始点"下一步"：先看 XSS 三连——注入、执行、偷 cookie，以及第 4 幕的防御如何逐层拆招；接着画风一转看 CSRF 两幕——坏人网页自动发请求、浏览器"好心"带上 cookie；最后看第 7 幕 Token 与 SameSite 如何让伪造请求吃闭门羹。看的时候留意：哪几步在"注入代码"，哪几步在"借身份"。

::anim steps-player
```json
{"steps":[{"title":"第 1 幕：坏人下钩子（XSS）","html":"坏人在留言板提交一条夹带恶意脚本的评论，服务器没做检查，原样存进数据库","note":"存储型 XSS 的注入点"},{"title":"第 2 幕：受害者中招","html":"你打开留言页，页面把评论原样塞进 <code>innerHTML</code>，坏人的脚本被当成网站自己的代码执行","note":"此刻脚本拥有你在这个网站的全部权限"},{"title":"第 3 幕：cookie 被偷","html":"脚本读取 <code>document.cookie</code>，悄悄发到坏人的服务器","note":"如果 cookie 设了 HttpOnly，这一步就读不到"},{"title":"第 4 幕：防御登场","html":"输出转义让脚本变成纯文字展示，CSP 只放行可信来源的脚本，HttpOnly 兜住 cookie","note":"不可信数据永远不当代码执行"},{"title":"第 5 幕：坏人换招（CSRF）","html":"偷不到就借：你刚登录过购物网站，又点开坏人的小站，里面藏着自动提交的转账表单","note":"CSRF 不偷数据，只借身份"},{"title":"第 6 幕：浏览器好心办坏事","html":"请求发往购物网站时，浏览器自动附上你的登录 cookie，服务器误以为是本人操作","note":"cookie 自动携带正是 CSRF 得手的关键"},{"title":"第 7 幕：Token 与 SameSite 拦截","html":"服务器只认自己下发的随机 Token，跨站伪造拿不到；SameSite 让 cookie 不随跨站请求携带","note":"组合拳才有防御力"}]}
```

## 动手检验

学完就练，三道小题检验你是不是能分清 XSS 与 CSRF 的作案手法、以及每招防御各自管谁（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[跨域与同源策略](#/t/s2-cors) —— 同源策略是第一道墙；先懂它拦的是"别家读数据"，才能懂 XSS/CSRF 钻的是"塞代码"与"借身份"两个空子。
- **后置知识**：[Electron 基础](#/t/s6-electron) —— 桌面端 Electron 用 contextBridge 白名单暴露 API，正是把本页"最小信任"的思想延伸到原生容器。
- **横向联系**（跨阶段）：[Hybrid 与 WebView 通信](#/t/s6-hybrid-webview) —— WebView 加载不可信页面时注入风险更高，Bridge 暴露原生能力必须做域名白名单与鉴权。

## 记忆锚点

> 🧠 **口诀**：XSS 注入转义拦，CSRF 伪造 Token 防
>
> 🃏 **复习卡片**
> **问**：CSRF 为什么能得手？前端如何防？
> **答**：浏览器自动携带 cookie 使伪造请求看起来合法；防御：服务端校验 CSRF Token、SameSite=Lax/Strict 限制跨站 cookie、校验 Origin/Referer，敏感操作二次验证。
