---
id: s6-miniprogram
title: 小程序架构与双线程模型
stage: 6
deps: [s2-browser-render]
tags: [小程序, 双线程, setdata, 架构]
anchor: 逻辑渲染两线程，setData 是界桥
card_q: 小程序为什么比 H5 慢在通信上？
card_a: 逻辑层与渲染层是两个线程，setData 的数据要序列化跨线程传输再触发渲染；频繁/大数据量 setData 造成通信瓶颈，应合并更新、只传变化字段。
related: [s6-taro-uniapp]
---

# 小程序架构与双线程模型

## 小白讲解

### 先回答：为什么不能直接拿网页那一套来写？

你之前学的网页前端是"浏览器三件套"：HTML 加 CSS 加 JS，其中 JS 可以用 `document` 直接抓节点、改样式。但小程序不是一个普通网页——它跑在微信、支付宝这类宿主 App（"宿主"就是"别人家的 App"，小程序寄生在里面）提供的容器里，和浏览器完全是两个环境。那宿主为什么不直接让你写网页，非要另起炉灶？主要有三个原因。

第一是**安全与管控**：宿主不允许小程序的代码随意操纵界面、乱跳页面或偷读用户数据。如果 JS 能直接碰 DOM（DOM 是浏览器里那棵"节点树"，网页内容的对象形式，改它就等于直接改画面），管控就无从谈起。第二是**性能隔离**：把 JS 执行和界面绘制拆到两个线程，JS 算得再久也不会卡死正在进行的画面更新；出问题的小程序也更容易被宿主整体隔离掉（那靠的是独立进程/沙箱，不是双线程本身）。第三是**体验一致**：导航栏、下拉刷新这些"壳层"能力由宿主统一提供，各小程序长一个样。于是小程序干脆做了一个大胆的设计——把"跑 JS 的地方"和"画界面的地方"彻底拆开。

### 双线程模型：逻辑层与渲染层"两地分居"

这个设计就叫**双线程模型**：一个线程负责"想"，一个线程负责"画"。

- **逻辑层**：你的所有 JS 代码都跑在一个独立的 JS 引擎里（iOS 上常见是 JsCore，Android 上常见是 V8——它们都是"只认 JS、不认网页"的解释器）。关键点：逻辑层里**没有 DOM，也没有 BOM**（BOM 是浏览器给的 `window`、`location` 等浏览器对象）。你想 `document.querySelector`，这个 API 压根不存在。
- **渲染层**：负责把界面画出来。每个页面对应一个渲染层（早期用 WebView——App 内嵌的浏览器组件——实现），渲染的是 WXML（小程序版的 HTML 模板语言）和 WXSS（小程序版的 CSS）。

<figure>
  <svg width="100%" viewBox="0 0 560 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="小程序双线程架构示意图">
    <rect x="24" y="40" width="180" height="170" rx="10" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>
    <text x="114" y="66" font-size="15" font-weight="bold" text-anchor="middle" fill="#1d4ed8">逻辑层</text>
    <text x="114" y="90" font-size="12" text-anchor="middle" fill="#334155">JS 引擎（JsCore/V8）</text>
    <text x="114" y="112" font-size="12" text-anchor="middle" fill="#334155">跑你的 JS 代码</text>
    <text x="114" y="140" font-size="12" text-anchor="middle" fill="#b91c1c">没有 DOM / 没有 BOM</text>
    <text x="114" y="162" font-size="12" text-anchor="middle" fill="#64748b">只能改数据，不能碰画面</text>
    <rect x="356" y="40" width="180" height="170" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
    <text x="446" y="66" font-size="15" font-weight="bold" text-anchor="middle" fill="#15803d">渲染层</text>
    <text x="446" y="90" font-size="12" text-anchor="middle" fill="#334155">WebView / 渲染引擎</text>
    <text x="446" y="112" font-size="12" text-anchor="middle" fill="#334155">加载 WXML + WXSS</text>
    <text x="446" y="140" font-size="12" text-anchor="middle" fill="#334155">只负责"画"</text>
    <text x="446" y="162" font-size="12" text-anchor="middle" fill="#64748b">不会跑你的业务 JS</text>
    <rect x="226" y="58" width="108" height="134" rx="8" fill="#fef9c3" stroke="#ca8a04" stroke-width="2"/>
    <text x="280" y="84" font-size="13" font-weight="bold" text-anchor="middle" fill="#a16207">Native</text>
    <text x="280" y="104" font-size="11" text-anchor="middle" fill="#a16207">客户端中转站</text>
    <text x="280" y="124" font-size="11" text-anchor="middle" fill="#a16207">(宿主原生层)</text>
    <line x1="204" y1="108" x2="226" y2="108" stroke="#3b82f6" stroke-width="3"/>
    <line x1="334" y1="108" x2="356" y2="108" stroke="#16a34a" stroke-width="3"/>
    <path d="M 280 192 L 280 236" stroke="#e11d48" stroke-width="2" marker-end="url(#arr1)"/>
    <defs>
      <marker id="arr1" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
        <path d="M0,0 L6,3 L0,6 Z" fill="#e11d48"/>
      </marker>
    </defs>
    <text x="280" y="256" font-size="12" text-anchor="middle" fill="#e11d48">setData：序列化 → 跨线程传输 → 反序列化 → 更新画面</text>
  </svg>
  <figcaption>双线程模型：逻辑层与渲染层互不接触，所有消息都经 Native 中转，setData 是数据过桥的必经之路。</figcaption>
</figure>

两个线程互相看不见、也互相够不着，中间由原生层（Native，宿主 App 自己的原生代码）当传话人。渲染层不止一个——你开三个小程序页面就有三个渲染层各画各的，互不拖累。

### setData：两个世界之间唯一的传话通道

小程序采用**数据驱动**的思路：界面 = 模板 + 数据。你不去改节点，而是把新数据"播报"给渲染层，用的就是 `setData`。一次 setData 的完整旅程是：逻辑层把要更新的数据**序列化**（内存里的对象转成能跨线程传递的字符串/字典格式），交给 Native 中转，渲染层收到后**反序列化**拆包，套进 WXML 模板重新算出界面并重绘。反过来，用户点击按钮产生的事件，也沿同一条路传回逻辑层。也就是说：**改数据必须过桥，事件回传也要过桥**，桥上没有免费的通行。

这条路是有成本的：每次通信都要"打包—传递—拆包"三道工序，数据体积越大打包越慢，调用越频繁排队越长。这就是为什么 setData 被称为小程序开发的头号性能瓶颈——很多"小程序比 H5 卡"的体感，卡的其实不是渲染，而是这条通信链路。

### 开发约束与常见误区

**误区一：直接改 `this.data.count = 1` 就该生效。** 错。这只是改了逻辑层自己的变量，渲染层毫不知情，必须调 `setData` 播报出去。**误区二：一次传整个大数组最省事。** 错。正确做法是合并更新、只传变化的字段——渲染层支持 `list[2].name` 这种"数据路径"写法，可以精准更新某一条。此外还有两条约束一句话记住即可：主包体积有限制（超出要分包加载）；地图、视频等**原生组件**由系统单独渲染，层级和普通节点不同，需注意遮挡问题。总之一句话：小程序不是"阉割版网页"，而是一个架构完全不同的新容器。

## 生活类比

**类比一：异地恋靠传纸条。** 小刘和小周两地分居（逻辑层和渲染层两个线程），不能见面说话，所有话都要写在纸条上（序列化）交给快递员（Native）送过去，对方拆开纸条（反序列化）才能明白。纸条写得越长，送得越慢；一天塞二十张纸条，快递员也会积压——这就是频繁 setData 卡顿的原因。聪明的做法是想说的话攒一攒、写短点、一张纸条说清楚，正对应"合并 setData、只传变化字段"。

**类比二：餐厅的前厅与后厨。** 前厅服务员（渲染层）负责摆盘上菜给客人看，后厨（逻辑层）负责做菜，两边隔着传菜口（Native 中转）。餐厅有铁规矩：后厨不许冲进前厅亲手挪盘子（不能操作 DOM），只能在订单小票上写"3 号桌加一份薯条"（setData 传变化字段）。小票越短、张数越少，传菜口越顺畅，上菜（界面更新）就越快。

## 交互动画

下面这台播放器把一次 `setData` 的完整旅程拆成五步。点"下一步"从 ① 走到 ⑤，重点盯第②步"序列化打包"和第③步"Native 中转"——这两步就是跨线程通信的固定成本；看完最后一步你就明白，为什么"循环调用一百次 setData"会让页面卡住。

::anim steps-player
```json
{"steps":[{"title":"① 你在 JS 里改数据","html":"调用 <code>this.setData({ count: 1 })</code>。注意不能直接写 <code>this.data.count = 1</code>，那样渲染层永远不知道","note":"逻辑层只是改了自己手里的变量"},{"title":"② 序列化打包","html":"要更新的数据被转成可跨线程传输的字符串/字典，体积越大打包越慢","note":"这一步叫序列化：内存对象 → 可传递格式"},{"title":"③ Native 中转","html":"打包好的数据交给客户端原生层，跨线程转发给渲染层","note":"两个线程不能直接说话，必须经中间人"},{"title":"④ 渲染层更新","html":"渲染层拆包（反序列化），把新数据套进 WXML 模板重新渲染","note":"模板绑定的数据变了，对应画面才重画"},{"title":"⑤ 画面刷新完成","html":"从 ① 到 ⑤ 每次调用都要完整走一遍这条链路","note":"循环调 100 次 = 排 100 次队，卡顿就是这么来的"}]}
```

## 动手检验

学完就练：三道小题检验你是否真的理解了"为什么慢在通信上"（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[浏览器渲染原理与重排重绘](#/t/s2-browser-render) —— 先知道网页里"JS 改样式 → 渲染管线重排重绘"是一条线跑完的，才能对比出小程序为什么偏要把 JS 和渲染拆成两个线程。
- **后置知识**：[Taro/uni-app 编译原理概览](#/t/s6-taro-uniapp) —— 学完本页你就能懂它：跨端框架要解决的第一件事，正是把框架的界面更新翻译成 setData 这条唯一通道上的指令。
- **横向联系**（跨阶段）：[Vue 组件通信](#/t/s3-vue-communication) —— Vue 的 props/emit 是框架内部的对象传递，小程序则是跨线程序列化传输，对照着看能明白框架平时帮你封装掉了什么。

## 记忆锚点

> 🧠 **口诀**：逻辑渲染两线程，setData 是界桥
>
> 🃏 **复习卡片**
> **问**：小程序为什么比 H5 慢在通信上？
> **答**：逻辑层与渲染层是两个线程，setData 的数据要序列化跨线程传输再触发渲染；频繁/大数据量 setData 造成通信瓶颈，应合并更新、只传变化字段。
