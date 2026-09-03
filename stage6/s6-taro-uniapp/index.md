---
id: s6-taro-uniapp
title: Taro/uni-app 编译原理概览
stage: 6
deps: [s6-miniprogram, s3-vue-composition]
tags: [taro, uniapp, 跨端, 编译原理]
anchor: 编译时转模板，运行时映射节点
card_q: Taro 运行时方案如何让 React 跑在小程序上？
card_a: 用自定义渲染器接管 React 的 vdom 操作，把增删改查翻译成小程序指令（setData/模板数据绑定），本质是把框架 diff 结果映射成宿主节点操作。
related: [s5-mini-vue-vdom-diff]
---

# Taro/uni-app 编译原理概览

:::note 教学概览
本页是跨端框架编译原理的**教学概览**，只讲主干思路，帮助你建立"一份代码多端跑"的心智模型；具体 API、配置与最新实现细节，以 Taro 与 uni-app 官方文档为准。
:::

## 小白讲解

### 先回答：为什么需要"一份代码多端跑"？

假设你做了一个电商活动页，老板要求同时上线微信小程序、支付宝小程序、H5 和 App。可这四个端像四个说不同语言的国度：微信小程序用 WXML/WXSS 加自己那套 JS 接口，支付宝小程序语法相近但接口不同，H5 用标准网页三件套，App 又分 iOS/Android 两套原生。每个端手写一遍，就是四份要同时开发、同时改 bug、同时排期的代码——人多、钱多、节奏慢。跨端框架（Taro、uni-app 是其中代表）的野心就在这里：你只写**一份代码**，用熟悉的 Vue 或 React 语法，框架负责把它变成各端能跑的产物。它靠两条技术路线实现这件事，先讲第一条。

### 路线一：编译时转换——把你的代码"翻译"成各端代码

**编译时**方案的核心动作发生在打包构建阶段。框架把你的源码解析成 AST（Abstract Syntax Tree，抽象语法树——把代码拆成一棵带结构的树，程序就能逐个节点地读和处理），然后像人工翻译一样逐节点替换：模板里的 `<view>`、`v-if`、`@click` 这类统一组件与指令，被转换成目标端的写法——产出到微信小程序就是 WXML + JS + WXSS 三件套，产出到 H5 就是标准网页代码。uni-app 的思路就偏这条路线。好处是**运行时轻**：最终跑的就是各端自己的代码，性能接近手写。代价是转换依赖"写法能被静态分析出来"：凡是构建阶段确定不了的动态写法（比如把组件存进变量、运行时再决定渲染什么），编译器就看不懂、转不动。

### 路线二：运行时适配——用"模板 + vdom 映射"现场翻译

**运行时**方案换了个思路：编译时只做轻量处理，把"动态的活儿"留到运行时干。以 Taro 3 让 React 跑在微信小程序为例：框架自带一个**自定义渲染器**（custom renderer，框架提供的"画界面接口"，你告诉它节点怎么变，它决定落到哪个宿主上），接管 React 的**虚拟 DOM**（vdom，用 JS 对象描述界面结构的中间层，React 每次更新先在这层算出"哪些节点要增、删、改"）操作。自定义渲染器不把这些变化画成真实 DOM，而是**翻译成小程序能理解的指令**：调用 setData 把一份"节点描述数据"发给渲染层。而渲染层的 WXML 里预先埋好了一套 **Template 模板**——把 view、text、button 等各种标签的渲染规则提前写成模板，收到数据就照着数据"画"出对应节点。一句话总结：**运行时方案就是把框架的 diff 结果，映射成宿主的节点操作**。

<figure>
  <svg width="100%" viewBox="0 0 560 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="编译时与运行时两条路线示意图">
    <rect x="190" y="14" width="180" height="42" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>
    <text x="280" y="40" font-size="13" text-anchor="middle" fill="#1d4ed8">一份代码（Vue / React 语法）</text>
    <rect x="40" y="104" width="220" height="96" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
    <text x="150" y="128" font-size="13" font-weight="bold" text-anchor="middle" fill="#15803d">路线一：编译时转换</text>
    <text x="150" y="150" font-size="11" text-anchor="middle" fill="#334155">解析 AST → 逐节点替换</text>
    <text x="150" y="170" font-size="11" text-anchor="middle" fill="#334155">构建阶段产出各端代码</text>
    <text x="150" y="190" font-size="11" text-anchor="middle" fill="#64748b">运行轻，但动态写法转不动</text>
    <rect x="300" y="104" width="220" height="96" rx="8" fill="#fef9c3" stroke="#ca8a04" stroke-width="2"/>
    <text x="410" y="128" font-size="13" font-weight="bold" text-anchor="middle" fill="#a16207">路线二：运行时适配</text>
    <text x="410" y="150" font-size="11" text-anchor="middle" fill="#334155">自定义渲染器接管 vdom 操作</text>
    <text x="410" y="170" font-size="11" text-anchor="middle" fill="#334155">翻译成宿主指令（setData）</text>
    <text x="410" y="190" font-size="11" text-anchor="middle" fill="#64748b">特性全，但多一层通信开销</text>
    <line x1="240" y1="56" x2="150" y2="104" stroke="#16a34a" stroke-width="2"/>
    <line x1="320" y1="56" x2="410" y2="104" stroke="#ca8a04" stroke-width="2"/>
    <rect x="40" y="248" width="480" height="48" rx="8" fill="#f1f5f9" stroke="#64748b" stroke-width="1.5"/>
    <text x="280" y="268" font-size="12" text-anchor="middle" fill="#334155">产物：微信小程序 ｜ 支付宝小程序 ｜ H5 ｜ App（RN 原生控件）</text>
    <text x="280" y="286" font-size="11" text-anchor="middle" fill="#64748b">各端产物各是各的结构，不是"网页自动变原生"</text>
    <line x1="150" y1="200" x2="150" y2="248" stroke="#16a34a" stroke-width="2"/>
    <line x1="410" y1="200" x2="410" y2="248" stroke="#ca8a04" stroke-width="2"/>
  </svg>
  <figcaption>两条路线：编译时在构建阶段"整本翻译"，运行时靠自定义渲染器 + 模板数据绑定"现场翻译"。</figcaption>
</figure>

### 两条路线怎么取舍

编译时：快、轻，但受限（要求写法可静态识别）；运行时：完整支持框架特性、写法自由，但多出一层 vdom 计算与 setData 通信的开销——这正好接上上一页讲的"setData 是有代价的"。Taro 早期主打编译时，后来为了完整支持 React/Vue 的动态特性转向运行时为主，uni-app 则偏编译时思路，两家都在互相吸收对方的长处。**常见误区**：以为跨端框架能"把网页自动变成原生 App"——不能。小程序端的产物仍是小程序结构，App 端（走 RN 时）渲染的是原生控件，各端各是各，框架只是让"源码"看起来只有一份。

## 生活类比

**类比一：出国演讲的两种翻译方式。** 你要带同一份讲稿去五个国家演讲。编译时方案像出发前把讲稿整本翻译好：到了现场照稿念，又快又顺——但讲稿必须提前定稿，现场即兴发挥（动态写法）它翻译不了。运行时方案像带一位同声传译：你随便发挥，译员现场翻——什么都能说，但每句话都要过译员一道手，稍慢一点。Taro 早期主打"出发前翻译"，后来发现大家即兴太多，就升级成了"同传"。

**类比二：预先刻好的印章盒。** 小程序渲染层里的 Template 模板像一盒提前刻好的印章：view 章、text 章、image 章都刻好了。运行时送来的 setData 数据是一份"盖章清单"——哪个位置盖哪枚章、章上写什么字——渲染层照单盖章，界面就出来了。数据是活的，印章是提前刻好的；这也解释了为什么小程序端必须多一步"把清单送过去"（setData 通信）。

## 交互动画

这个演示器展示的是虚拟 DOM diff 的过程。连点"下一步"走完一次组件更新的三个场景：哪些节点被复用、哪些节点被打补丁、列表更新时 key 如何精准定位——运行时方案的自定义渲染器，做的正是把这里的 diff 结论翻译成宿主指令（比如小程序的一次 setData）。

::anim vd-diff-viz

## 动手检验

学完就练：三道小题检验你是不是真的分清了"编译时"与"运行时"两条路线（答错没关系，每道题都有解析）。

::quiz

## 知识联系

- **前置知识**：[小程序架构与双线程模型](#/t/s6-miniprogram) —— 先懂"逻辑层/渲染层隔离、setData 是唯一通道"，才明白跨端框架为什么必须设计出"模板 + 数据"的映射层。
- **后置知识**：[跨端场景下的性能优化](#/t/s6-cross-perf) —— 学完本页你就能懂它：优化清单里"setData 瘦身、减少桥通信"的原理出处，正是运行时方案的这条通信链路。
- **横向联系**（跨阶段）：[mini-Vue 虚拟 DOM 与 diff](#/t/s5-mini-vue-vdom-diff) —— Taro 的桥接层正是消费 vdom diff 结果的下游：那边算出"界面该怎么改"，这边翻译成"宿主该怎么做"。

## 记忆锚点

> 🧠 **口诀**：编译时转模板，运行时映射节点
>
> 🃏 **复习卡片**
> **问**：Taro 运行时方案如何让 React 跑在小程序上？
> **答**：用自定义渲染器接管 React 的 vdom 操作，把增删改查翻译成小程序指令（setData/模板数据绑定），本质是把框架 diff 结果映射成宿主节点操作。
