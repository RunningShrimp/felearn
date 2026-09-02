---
id: s2-http-cache
title: HTTP/HTTPS 与缓存
stage: 2
deps: []
tags: [http, https, 缓存, 强缓存, 协商缓存]
anchor: 强缓存不问询，协商缓存对指纹
card_q: 强缓存和协商缓存的区别？
card_a: 强缓存靠 Cache-Control/Expires 本地直接命中、不发请求；过期后走协商缓存，带 If-None-Match/If-Modified-Since 问服务器，未变返回 304 用本地，变了返回 200 新资源。
related: [s2-cors, s7-lazyload-codesplit]
---

# HTTP/HTTPS 与缓存

## 小白讲解

浏览器每次打开一个网页，其实都在和一台远方的电脑打交道：你的浏览器是买家，服务器（存放网站文件的那台电脑）是卖家。双方说话要遵守同一套规矩，这套规矩就是 **HTTP（超文本传输协议）**——它规定了"怎么问"和"怎么答"。而网页动辄几十个文件，如果每次都全套重新下载，实在太慢，所以浏览器还有一套"留副本"的省钱机制，叫**缓存**。本页就讲三件事：请求响应怎么对话、缓存怎么省流量、HTTPS 怎么保安全。

### 它是什么：一次请求，一次响应

浏览器向服务器要东西，每要一次就叫一次**请求（Request）**；服务器回话叫**响应（Response）**。请求里要写清楚：用什么**方法**（最常见 GET 表示"我要读个文件"，POST 表示"我要提交数据"）、要哪个路径。响应里最重要的第一行是**状态码**，用三位数字概括结果：

- **2xx 成功**：最常见的是 200，意思是"东西在这儿，给你"。
- **3xx 转告**：比如 304，意思是"你手里那份就是最新的，不用重发"（下面马上讲它）。
- **4xx 你这边出错**：404 是"找不到这个路径"，403 是"你不配拿"。
- **5xx 服务器出错**：500 表示服务器自己崩了，和你没关系。

<figure>
  <svg width="100%" viewBox="0 0 640 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="强缓存与协商缓存决策流程图">
    <defs>
      <marker id="arrow-hc" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
        <path d="M0,0 L7,3 L0,6 Z" fill="#64748b"/>
      </marker>
    </defs>
    <rect x="16" y="108" width="120" height="68" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
    <text x="76" y="136" font-size="14" text-anchor="middle" fill="#1d4ed8">浏览器</text>
    <text x="76" y="156" font-size="11" text-anchor="middle" fill="#475569">要加载 logo.png</text>
    <rect x="196" y="30" width="160" height="60" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
    <text x="276" y="55" font-size="13" text-anchor="middle" fill="#15803d">强缓存判断</text>
    <text x="276" y="74" font-size="11" text-anchor="middle" fill="#166534">max-age 还没过期？</text>
    <rect x="196" y="192" width="160" height="60" rx="10" fill="#fef9c3" stroke="#ca8a04" stroke-width="2"/>
    <text x="276" y="217" font-size="13" text-anchor="middle" fill="#a16207">已过期：协商缓存</text>
    <text x="276" y="236" font-size="11" text-anchor="middle" fill="#854d0e">带 If-None-Match 去问</text>
    <rect x="466" y="30" width="158" height="60" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
    <text x="545" y="55" font-size="13" text-anchor="middle" fill="#15803d">200 (from cache)</text>
    <text x="545" y="74" font-size="11" text-anchor="middle" fill="#166534">本地直接用，不发请求</text>
    <rect x="466" y="118" width="158" height="56" rx="10" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
    <text x="545" y="141" font-size="13" text-anchor="middle" fill="#0369a1">304 Not Modified</text>
    <text x="545" y="160" font-size="11" text-anchor="middle" fill="#075985">指纹一致：继续用本地</text>
    <rect x="466" y="228" width="158" height="56" rx="10" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
    <text x="545" y="251" font-size="13" text-anchor="middle" fill="#b91c1c">200 + 新资源</text>
    <text x="545" y="270" font-size="11" text-anchor="middle" fill="#991b1b">指纹变了：下载并更新缓存</text>
    <path d="M136 128 C 170 122 164 62 196 60" stroke="#64748b" stroke-width="2" fill="none" marker-end="url(#arrow-hc)"/>
    <text x="156" y="88" font-size="11" fill="#15803d">没过期</text>
    <path d="M136 156 C 170 162 164 222 196 224" stroke="#64748b" stroke-width="2" fill="none" marker-end="url(#arrow-hc)"/>
    <text x="156" y="200" font-size="11" fill="#a16207">过期了</text>
    <path d="M356 60 H 466" stroke="#64748b" stroke-width="2" fill="none" marker-end="url(#arrow-hc)"/>
    <path d="M356 210 C 408 200 420 168 466 152" stroke="#64748b" stroke-width="2" fill="none" marker-end="url(#arrow-hc)"/>
    <text x="396" y="186" font-size="11" fill="#0369a1">没变</text>
    <path d="M356 232 C 408 240 420 254 466 256" stroke="#64748b" stroke-width="2" fill="none" marker-end="url(#arrow-hc)"/>
    <text x="398" y="264" font-size="11" fill="#b91c1c">变了</text>
  </svg>
  <figcaption>HTTP 缓存决策流程：强缓存命中零请求；过期后带 ETag 协商，304 继续用本地，200 才真正更新。</figcaption>
</figure>

### 为什么需要缓存

一个网页动辄几十个文件（HTML、CSS、JS、图片），每个文件都要"浏览器发问 → 网络跑一趟 → 服务器回答"。网络这一趟有延迟、有流量成本，还可能堵车。**缓存（Cache）** 就是浏览器把下载过的文件在自己家里（内存或磁盘）留一份副本，下次要用时先看本地有没有——大多数时候根本不用惊动服务器。缓存直接决定了"第二次打开这个网站有多快"，所以它是前端性能的第一道关口。

### 强缓存：没过期就不问

服务器第一次响应时，会在响应头里给文件贴一张"保质期标签"：`Cache-Control: max-age=600` 意思是"这份文件 600 秒内保证新鲜"。在保质期内，浏览器再次需要这个文件时**直接用本地副本，连请求都不发**，开发者工具 Network 面板里显示 200 (from disk cache)。这就是**强缓存**：不问询、零等待、毫秒级返回。老式的 `Expires` 头作用类似，只是写"过期的具体时刻"，会受用户电脑时钟不准的影响，所以现在一般以 Cache-Control 为准。

### 协商缓存：过期了先对暗号

保质期一过，浏览器不敢直接用旧副本，但也不急着重新下载整个文件，而是先"对个暗号"：把上次响应里的 **ETag**（服务器给文件算的指纹，内容一变指纹就变）放进 `If-None-Match` 头发去问服务器。服务器一比对：指纹一致 → 回一个 **304 Not Modified**（响应体是空的，相当于只回一句"没变"），浏览器继续用本地副本；指纹不一致 → 回 **200** 和完整新文件，浏览器用新文件并更新缓存。另一种更老的暗号是 `Last-Modified`/`If-Modified-Since`（按最后修改时间对比）；ETag 更可靠，因为同一秒内改三次文件，时间戳可能看不出差别，指纹却一定不同。

### HTTPS：给信件套上防拆的保险箱

HTTP 传输的是明文，路途中的任何节点（公共 Wi-Fi、路由器）都能偷看甚至篡改内容。**HTTPS** 就是给 HTTP 套一层 **TLS（Transport Layer Security，传输层安全协议，专门负责加密通信）加密**：连接开始时先"握手"——服务器出示由权威机构（CA，证书签发机构）签发的**证书**（相当于营业执照，浏览器会验真伪），双方协商出一把只有彼此知道的密钥，之后的通信全部是密文。地址栏的小锁图标就代表这一层。现在几乎所有网站都强制 HTTPS。

### 常见误区

- **误区一：304 说明浏览器重新下载了文件。** 恰恰相反，304 的响应体是空的，浏览器用的还是上次那份本地文件——这正是协商缓存省流量的方式。
- **误区二：no-cache 就是不缓存。** `no-cache` 的意思是"可以缓存，但每次用之前必须先找服务器验证"；真正禁止缓存的是 `no-store`。
- **误区三：HTTPS 能防一切问题。** HTTPS 只保证传输过程不被窃听篡改，至于内容本身有没有毒（比如被注入恶意脚本），它管不着——那是安全页的主题。

## 生活类比

**类比一：网购寄快递。** 你在网上买了一箱书，第一次快递员把包裹送到家，你拆开放进自家储物柜——这相当于首次请求，浏览器把资源存进本地缓存。包裹上贴着"保质期 10 天"的标签（`Cache-Control: max-age`），10 天内你想再看说明书，直接开储物柜就行，完全不用再下一单——这就是强缓存命中，一次请求都不发。第 11 天保质期过了，你不敢确定内容有没有改版，就打个电话问商家："我这版的指纹编号是 abc123，还是最新的吗？"（带 `If-None-Match` 询问）商家说"没变"（304），你不用收新包裹，说明书照用；商家说"改版了"（200），才重新寄一箱给你。打电话问了但不收货，就是协商缓存省流量的精髓。

**类比二：指纹比对与日期比对。** 商家核对文件版本有两种办法：一种是让你报"手里那份的指纹编号"（ETag，内容一变编号就换，最精确）；另一种是问"这份文件最后修改是几号"（Last-Modified，按日期猜）。如果商家一天之内悄悄改了三次文件但没换登记日期，按日期核对就会误判"没变"，而按指纹核对一眼就穿帮。所以讲究的网站都用 ETag 当指纹，老的日期暗号只作备用。

## 交互动画

下面这个模拟器让你亲自当一回浏览器，走一遍完整的缓存决策流。在每个岔路口替浏览器做选择：第一次访问时选"没有缓存"，体验文件老老实实下载一次；第二次访问选"有缓存且新鲜"，看强缓存如何做到零请求秒回；再把缓存状态选成"已过期"，走进协商缓存岔路，分别试试服务器答"304 没变"与"200 变了"，边走边观察：哪一步在发请求、哪一步在省流量。

::anim http-cache-flow
```json
{"cacheControl": "max-age=600", "etag": "\"v1-a1b2c3\""}
```

## 动手检验

学完就练，三道小题检验你是不是真的分清了强缓存、协商缓存和 304 的分工（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[浏览器渲染原理](#/t/s2-browser-render) —— 浏览器渲染前得先把 HTML/CSS/JS 下载回来，HTTP 就是负责运输的那一环，先懂运输再看装配。
- **后置知识**：[跨域与同源策略](#/t/s2-cors) —— 请求发出去之后，浏览器还要按同源规则决定要不要把响应交给页面，本页的请求响应模型正是它的地基。
- **横向联系**（跨阶段）：[首屏性能优化](#/t/s7-first-screen) —— 缓存策略直接决定二次访问的首屏速度，"HTML 不缓存 + 静态资源长强缓存"是性能优化的经典组合拳。

## 记忆锚点

> 🧠 **口诀**：强缓存不问询，协商缓存对指纹
>
> 🃏 **复习卡片**
> **问**：强缓存和协商缓存的区别？
> **答**：强缓存靠 Cache-Control/Expires 本地直接命中、不发请求；过期后走协商缓存，带 If-None-Match/If-Modified-Since 问服务器，未变返回 304 用本地，变了返回 200 新资源。
