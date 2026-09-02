---
id: s6-react-native-bridge
title: React Native 桥机制概览
stage: 6
deps: [s6-miniprogram, s3-react-jsx-vdom]
tags: [react-native, 桥接, jsi, 跨端]
anchor: 老桥异步传 JSON，新桥 JSI 直调
card_q: RN 新架构（JSI）解决了旧 Bridge 的什么问题？
card_a: 旧 Bridge 异步批量传 JSON，序列化有延迟与拷贝开销，高频率通信易阻塞；JSI 让 JS 持有原生对象引用、可同步直调，免序列化、低延迟。
related: [s7-core-web-vitals]
---

# React Native 桥机制概览

:::note 教学概览
本页是 React Native 通信机制的**教学概览**，聚焦新旧两代架构的主干原理；JSI、Fabric、TurboModule 等组件的最新实现细节，以 React Native 官方文档为准。
:::

## 小白讲解

### 先回答：RN 为什么必须有一座"桥"？

先分清两件事：Hybrid/WebView 方案里，屏幕上画的是网页；而 React Native（RN）里，你用 React（JSX 加组件）写界面，屏幕上最终画出来的却是**原生控件**——RN 的 `<Text>` 对应 iOS 的 UILabel、Android 的 TextView，`<ScrollView>` 对应原生滚动容器。问题来了：JS 世界和原生世界（iOS 的 Objective-C/Swift、Android 的 Java/Kotlin）是两种语言、两个运行环境。JS 想创建一个原生按钮、调一次相机；原生拍完照，又想把结果告诉 JS——它们互相听不懂对方的话，中间必须有一个翻译兼传话的机制。这座连接两个世界的桥，就叫 **Bridge（桥）**。

### 老 Bridge：异步消息队列 + JSON 序列化

早期（旧架构）里，桥的工作方式像一条"异步快递通道"。参与的有三个角色：**JS 线程**（跑你的 React 代码）、**原生主线程/UI 线程**（管理真正的界面绘制）、中间的 **Bridge**。JS 想调原生时：把"调用名 + 参数"**序列化**（打包成 JSON 这种两边都认的通用格式，对象会在两边各复制一份）成一条消息，扔进队列；消息**异步**（发出后不等待、不等回信，JS 继续跑自己的）**批量**（攒一批一起送）地过桥；原生侧拆包、按调用名查表、执行；要返回结果时，再把结果序列化后沿原路传回，由 JS 侧事先登记的回调接收。这套设计换来了两边解耦、谁也不阻塞谁；代价是三笔固定开销：**序列化的拷贝开销、异步的等待、高峰期消息排队**。

<figure>
  <svg width="100%" viewBox="0 0 560 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="旧 Bridge 与新 JSI 通信方式对比示意图">
    <rect x="24" y="30" width="150" height="120" rx="10" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>
    <text x="99" y="56" font-size="14" font-weight="bold" text-anchor="middle" fill="#1d4ed8">JS 线程</text>
    <text x="99" y="80" font-size="11" text-anchor="middle" fill="#334155">跑 React 代码</text>
    <text x="99" y="100" font-size="11" text-anchor="middle" fill="#334155">登记回调等回信</text>
    <rect x="386" y="30" width="150" height="120" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
    <text x="461" y="56" font-size="14" font-weight="bold" text-anchor="middle" fill="#15803d">原生线程</text>
    <text x="461" y="80" font-size="11" text-anchor="middle" fill="#334155">OC/Swift、Java/Kotlin</text>
    <text x="461" y="100" font-size="11" text-anchor="middle" fill="#334155">绘制原生控件、执行能力</text>
    <rect x="204" y="30" width="152" height="120" rx="8" fill="#fee2e2" stroke="#e11d48" stroke-width="2"/>
    <text x="280" y="54" font-size="13" font-weight="bold" text-anchor="middle" fill="#b91c1c">旧 Bridge</text>
    <text x="280" y="76" font-size="11" text-anchor="middle" fill="#334155">消息队列（异步批量）</text>
    <text x="280" y="96" font-size="11" text-anchor="middle" fill="#334155">JSON 序列化 / 拆包</text>
    <text x="280" y="116" font-size="11" text-anchor="middle" fill="#b91c1c">高频时排队拥堵</text>
    <text x="280" y="136" font-size="11" text-anchor="middle" fill="#b91c1c">拿不到同步返回值</text>
    <line x1="174" y1="90" x2="204" y2="90" stroke="#3b82f6" stroke-width="3"/>
    <line x1="356" y1="90" x2="386" y2="90" stroke="#16a34a" stroke-width="3"/>
    <rect x="204" y="200" width="332" height="56" rx="8" fill="#fef9c3" stroke="#ca8a04" stroke-width="2"/>
    <text x="370" y="222" font-size="12" font-weight="bold" text-anchor="middle" fill="#a16207">新架构 JSI（JavaScript Interface）</text>
    <text x="370" y="242" font-size="11" text-anchor="middle" fill="#a16207">JS 直接持有原生对象引用：同步直调、免序列化、低延迟</text>
    <line x1="99" y1="150" x2="99" y2="228" stroke="#ca8a04" stroke-width="2" stroke-dasharray="5 4"/>
    <line x1="461" y1="150" x2="461" y2="228" stroke="#ca8a04" stroke-width="2" stroke-dasharray="5 4"/>
    <line x1="99" y1="228" x2="204" y2="228" stroke="#ca8a04" stroke-width="2" stroke-dasharray="5 4"/>
    <line x1="370" y1="228" x2="461" y2="228" stroke="#ca8a04" stroke-width="2" stroke-dasharray="5 4"/>
  </svg>
  <figcaption>对比：旧 Bridge 要过"队列 + JSON"两道工序；新架构 JSI 让 JS 与原生直连（虚线），绕开打包与排队。</figcaption>
</figure>

### 新架构一句话：JSI 直调

官方新架构（JSI + Fabric + TurboModule，这里各一句话带过）就是冲着拆掉这三笔开销来的。核心是 **JSI（JavaScript Interface）**：一层用 C++ 写的通用接口，让 JS 侧能**直接持有原生对象的引用**——不用再打包成 JSON，不用排队等回信，可以**同步直调**，延迟与开销大幅降低。Fabric 是基于 JSI 重写的新渲染器（负责把界面更新落到原生视图上），TurboModule 是按需加载的原生模块。一句话记忆：老桥是"传真机"，JSI 是"内线直通电话"。

### 常见误区

**误区一：以为 RN 的 `<Text>` 就是网页里的 `<span>`。** 不是，它是货真价实的原生控件；桥上传的是"创建/更新哪些原生视图"的描述，而不是 HTML。**误区二：滚动卡顿一定是 JS 逻辑写得慢。** 很多时候瓶颈在桥——比如滚动过程中每一帧都发起好几次通信，序列化和消息排队就先顶不住了。这也解释了为什么新架构把"免序列化、可同步"当作头号卖点，以及为什么老 RN 项目里"减少跨桥通信"是性能优化的第一原则。

## 生活类比

**类比一：靠传真机沟通的两地办公室。** 老 Bridge 像跨国公司的两地办公室之间只有一台传真机：所有单据都要先誊写成对方认的通用格式（JSON 序列化），传真过去（异步排队），对方收到还要重新誊录一遍才能办（反序列化）。业务一忙，传真机前排起长队（消息堆积），再急的单子也只能排着——这正是高频通信掉帧的根源。而且发传真问问题，答案要等下一班传真才回来，谁也没法"当场问当场答"（拿不到同步返回值）。

**类比二：装了内线电话的办公室。** 新架构 JSI 像给两边办公室装了内线直通电话，而且两边员工都进修过对方的"行话"（JS 直接持有原生对象引用）：有事直接喊一声、当场办结（同步直调），不用誊写单据、不用排队等传真，声音（数据）也不用中途变形（免序列化）。

## 交互动画

这台播放器演示一次"JS 调用原生能力"在新旧两套机制下的完整旅程。先按顺序从 ① 走到 ⑤，感受老 Bridge 的五道工序——重点盯第②步"打包成 JSON"和第③步"异步排队"；看完最后一步再对比 JSI 直调：五道工序缩成一步。

::anim steps-player
```json
{"steps":[{"title":"① JS 发起调用","html":"JS 想创建一个原生按钮或调一次相机：<code>NativeModules.Camera.take()</code>","note":"老 Bridge 机制下，这一切都是异步的"},{"title":"② 打包成 JSON 消息","html":"调用名和参数被序列化成 JSON，塞进消息队列","note":"对象变通用格式，两边各拷贝一份"},{"title":"③ 异步跨过 Bridge","html":"消息批量送过桥，JS 不等待、继续往下跑自己的代码","note":"所以旧架构拿不到同步返回值"},{"title":"④ 原生解析执行","html":"原生侧拆包，按调用名查表找到对应方法并执行","note":"高频调用时队列拥堵，界面更新就掉帧"},{"title":"⑤ 结果再打包传回","html":"返回值同样要序列化，经队列传回 JS 侧登记的回调","note":"一来一回要过两趟序列化"},{"title":"对比：新架构 JSI 直调","html":"JSI 让 JS 直接持有原生对象的引用，可同步调用、免序列化","note":"从「传真机」升级成「内线电话」"}]}
```

## 动手检验

学完就练：三道小题检验你是否分清了"老桥"与"JSI"各自的机制（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[小程序架构与双线程模型](#/t/s6-miniprogram) —— 小程序的"逻辑层/渲染层隔离"与 RN 的"JS/原生隔离"是同一类问题，先在小程序那里见过跨线程通信的代价，这里换个场景再遇一次。
- **后置知识**：[跨端场景下的性能优化](#/t/s6-cross-perf) —— 学完本页你就能懂它：优化清单里"桥通信瘦身"的判断依据（哪些调用该合并、哪些该少过桥）正来自这座桥的工作方式。
- **横向联系**（跨阶段）：[异步与事件循环](#/t/s1-js-event-loop) —— 桥消息送达 JS 侧后以回调形式进入事件循环排队，理解宏任务/微任务的顺序，才能分析"桥堵了之后 JS 什么时候收到回信"。

## 记忆锚点

> 🧠 **口诀**：老桥异步传 JSON，新桥 JSI 直调
>
> 🃏 **复习卡片**
> **问**：RN 新架构（JSI）解决了旧 Bridge 的什么问题？
> **答**：旧 Bridge 异步批量传 JSON，序列化有延迟与拷贝开销，高频率通信易阻塞；JSI 让 JS 持有原生对象引用、可同步直调，免序列化、低延迟。
