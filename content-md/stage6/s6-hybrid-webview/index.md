---
id: s6-hybrid-webview
title: Hybrid 与 WebView 通信
stage: 6
deps: [s2-cors]
tags: [hybrid, webview, jsbridge, 离线包]
anchor: "H5 壳里跑，Bridge 通原生"
card_q: JSBridge 的两种实现原理是什么？
card_a: "URL 拦截：H5 发自定义协议请求，原生拦截 scheme 解析执行；注入 API：原生向 window 注入对象、H5 直接调用，更高效。两者都以回调 id 关联异步结果。"
related: [s2-security-xss-csrf]
---

# Hybrid 与 WebView 通信

## 小白讲解

### 先回答：为什么要"原生壳 + H5 页"这种混搭？

先看两头的困境。纯原生开发：iOS 和 Android 各养一套团队，每上一个新活动都要双端排期、打包、送应用商店审核，慢且贵。纯 H5 跑在手机浏览器里：改版快是真快，可它够不着原生能力——调不起相机、拿不到通讯录，体验也弱一截。**Hybrid（混合开发）**就是取两者所长的方案：App 里嵌一个 **WebView**（原生系统提供的浏览器组件，能在 App 内部加载并渲染网页），日常业务用 H5 写——改完随时上线，不用等审核；需要原生能力时，H5 通过一条约定好的通道"伸出手"让外面的壳帮忙，再把结果递回来。这条通道及其配套约定，就叫 **JSBridge（JS 桥）**。

### H5 怎么"喊"原生：两条主要通道

方向一：**H5 → 原生**。早期主流是 **URL scheme 拦截**：H5 发出一个自定义协议的"假请求"，比如 `jsbridge://takePhoto?cb=cb_12`（常用手法是创建一个 iframe，改它的 src 来触发请求），原生在 WebView 的"请求即将发出"钩子上把它拦下来，解析出方法名和参数，再去执行真正的原生能力——本质是"借请求之名传消息"。这条路简单通用，但消息要走 URL，长度有限制、发送频繁时还可能丢。现在更常用的是**注入 API**：原生在启动时直接往 `window` 对象上挂一个对象（Android 用 addJavascriptInterface，iOS 的 WKWebView 用 messageHandlers），H5 直接调用 `window.NativeBridge.takePhoto(...)`——不走 URL、没有长度烦恼，效率也更高。此外还有 postMessage 这类消息通道（iOS 的 WKScriptMessageHandler 就基于它），思路同源：先约定信箱，再投递消息。

### 原生怎么"回话"，结果怎么对上号

方向二：**原生 → H5**。原生调用 WebView 提供的"执行 JS"接口（Android 的 evaluateJavascript、iOS 的 evaluateJavaScript），相当于替 H5 页面现场跑一句 JS。因为整个过程是异步的——H5 喊完原生不会停在那儿干等——就必须解决"结果回来交给谁"的问题。通用做法是**回调 id 对暗号**：H5 调用时先登记一个回调函数并领取编号（callbackId，如 `cb_12`），把这个编号一并传给原生；原生办完事，按编号找到对应回调，用"执行 JS"的方式调用 `window.__cb.cb_12(照片数据)`；H5 侧的函数被唤醒、拿到结果。凭编号认领，哪怕同时发起十笔调用也不会串。

<figure>
  <svg width="100%" viewBox="0 0 560 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="JSBridge 双向通信示意图">
    <rect x="30" y="60" width="170" height="150" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
    <text x="115" y="88" font-size="14" font-weight="bold" text-anchor="middle" fill="#15803d">原生 App（壳）</text>
    <text x="115" y="114" font-size="11" text-anchor="middle" fill="#334155">相机 / 定位 / 支付…</text>
    <text x="115" y="136" font-size="11" text-anchor="middle" fill="#334155">拦截 scheme 或接收调用</text>
    <text x="115" y="158" font-size="11" text-anchor="middle" fill="#334155">办完事凭 callbackId 回话</text>
    <text x="115" y="186" font-size="11" text-anchor="middle" fill="#64748b">域名白名单 + 鉴权</text>
    <rect x="360" y="60" width="170" height="150" rx="10" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>
    <text x="445" y="88" font-size="14" font-weight="bold" text-anchor="middle" fill="#1d4ed8">WebView 里的 H5</text>
    <text x="445" y="114" font-size="11" text-anchor="middle" fill="#334155">bridge.takePhoto(cb_12)</text>
    <text x="445" y="136" font-size="11" text-anchor="middle" fill="#334155">scheme：jsbridge://takePhoto</text>
    <text x="445" y="158" font-size="11" text-anchor="middle" fill="#334155">或注入：window.NativeBridge</text>
    <text x="445" y="186" font-size="11" text-anchor="middle" fill="#64748b">登记回调，凭编号领结果</text>
    <path d="M 200 108 L 360 108" stroke="#e11d48" stroke-width="2.5" marker-end="url(#arrR)"/>
    <text x="280" y="98" font-size="11" text-anchor="middle" fill="#e11d48">① 调用：scheme 拦截 / 注入对象</text>
    <path d="M 360 168 L 200 168" stroke="#ca8a04" stroke-width="2.5" marker-end="url(#arrY)"/>
    <text x="280" y="158" font-size="11" text-anchor="middle" fill="#a16207">② 回话：evaluateJS 执行回调</text>
    <defs>
      <marker id="arrR" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
        <path d="M0,0 L6,3 L0,6 Z" fill="#e11d48"/>
      </marker>
      <marker id="arrY" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
        <path d="M0,0 L6,3 L0,6 Z" fill="#ca8a04"/>
      </marker>
    </defs>
    <text x="280" y="248" font-size="12" text-anchor="middle" fill="#334155">双向通信闭环：调用带上编号 → 原生执行 → 按编号回传结果</text>
  </svg>
  <figcaption>JSBridge 双向通道：去程走 scheme 拦截或注入对象，回程靠原生执行 JS，callbackId 把两段对上号。</figcaption>
</figure>

### 约束与常见误区

**误区一：以为 H5 天然能调用一切原生能力。** 不能。Bridge 暴露的每个方法都要原生侧显式实现，而且必须校验调用方（域名白名单、鉴权），否则恶意页面混进 WebView 也能调起支付、读取敏感信息。**误区二：以为 Hybrid 页面一定慢。** 配合**离线包**（把 H5 的静态资源提前打包预置或预下载到本地，WebView 直接从本地加载，不走网络）首屏可以非常快。记住主线三句话：壳里跑网页；Bridge 通原生；回调 id 对暗号。

## 生活类比

**类比一：住酒店的客人点餐。** H5 是住进酒店（WebView）的客人，厨房（原生能力）不让客人进。想吃饭有两条路：把需求写成点菜单从前台递进厨房（URL scheme——单子上写清"菜名 + 取餐号"）；或者酒店给每间房配一部直通厨房的内线电话（注入 API），开口就能点。菜做好后，厨房按小票上的取餐号广播"12 号餐好了"（callbackId 回调），客人凭号领餐——就算同时点十道菜也不会拿错。

**类比二：电视与遥控器。** 原生 App 是电视机本体（宿主），H5 是屏幕上播放的节目画面，JSBridge 是遥控器到主板的信号通路：你按"调台"（调用原生能力），指令按固定协议传给主板执行，执行完把新状态显示回屏幕（回调返回结果）。注意遥控器上只有厂商开放的那几个键（白名单方法）——你想按出一个不存在的功能，是按不出来的。

## 交互动画

这台播放器把一次"H5 调用拍照"的完整消息闭环拆成五步。跟着步骤走，重点观察第①步回调编号怎么领、第④步原生怎么凭编号把结果送回 H5——闭环走完，双向通信就通了。

::anim steps-player
```json
{"steps":[{"title":"① H5 发起调用","html":"页面要拍照：<code>bridge.takePhoto(callback)</code>，先登记回调，领到编号 cb_12","note":"回调编号是两边对暗号的凭据"},{"title":"② 消息过桥","html":"URL 拦截方案：发一个 <code>jsbridge://takePhoto?cb=cb_12</code> 的假请求被原生拦下；注入方案：直接调 <code>window.NativeBridge.takePhoto()</code>","note":"两条通道二选一，注入更高效"},{"title":"③ 原生解析执行","html":"原生解析方法名和参数，启动相机、拍下照片","note":"真正的原生能力在这里发生"},{"title":"④ 按编号回话","html":"原生调用 <code>evaluateJS('window.__cb.cb_12(照片数据)')</code>，把结果送回 H5","note":"原生 → H5 的回程通道"},{"title":"⑤ H5 凭编号认领结果","html":"cb_12 对应的回调函数被调用，页面把照片展示出来","note":"一次完整闭环结束"}]}
```

## 动手检验

学完就练：三道小题检验你是否真的掌握了 JSBridge 的两条通道与回调闭环（答错没关系，每道题都有解析）。

::quiz

## 知识联系

- **前置知识**：[跨域与同源策略](#/t/s2-cors) —— WebView 里的 H5 同样活在同源策略的规则下；正因为网页被隔离，才需要 JSBridge 这类显式通道与原生对话。
- **后置知识**：[Electron 基础](#/t/s6-electron) —— 学完本页你就能懂它：Electron 的 preload 脚本加 contextBridge，正是 JSBridge 思想在桌面端的延续（向页面暴露白名单 API）。
- **横向联系**（跨阶段）：[XSS/CSRF 安全基础](#/t/s2-security-xss-csrf) —— Bridge 等于把原生能力递到了网页手边，一旦恶意脚本注入即可越权调用，所以域名白名单与鉴权必须在设计期就前置。

## 记忆锚点

> 🧠 **口诀**：H5 壳里跑，Bridge 通原生
>
> 🃏 **复习卡片**
> **问**：JSBridge 的两种实现原理是什么？
> **答**：URL 拦截：H5 发自定义协议请求，原生拦截 scheme 解析执行；注入 API：原生向 window 注入对象、H5 直接调用，更高效。两者都以回调 id 关联异步结果。
