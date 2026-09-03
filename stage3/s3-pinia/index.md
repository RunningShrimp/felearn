---
id: s3-pinia
title: Pinia 状态管理
stage: 3
deps: [s3-vue-reactivity, s3-vue-communication]
tags: [vue, pinia, 状态管理, store]
anchor: defineStore 一处定义，多组件共享响应
card_q: Pinia 为什么可以没有 mutation？
card_a: Pinia 基于 Proxy 响应式，直接改 state 就能触发更新且 DevTools 可追踪；mutation 是 Vuex 为严格模式与日志设的约束，Pinia 用 action 承载异步与业务逻辑更简洁。
related: [s3-react-state, s5-vue3-reactivity-source, s3-vue-reactivity]
---

# Pinia 状态管理

## 小白讲解

### 它是什么：全应用共享的"数据仓库"

上一页通信方案的结尾留了一个悬念：当共享数据的范围扩大到全应用——购物车数量要同时出现在商品页、购物车页、头部角标——props 传不动，provide/inject 也开始理不清"谁提供、谁修改"。**状态管理**的思路是：把这些共享状态从组件里搬出来，放进一个**组件之外的公共仓库**，任何组件都直接读写同一份数据。**Pinia** 是 Vue 官方推荐的状态管理库（Vuex 的新一代继任者），本页的主角。

这个仓库有个学名：**store（仓库/存储）**。一个应用可以有很多个 store：购物车一个、用户信息一个、主题设置一个，各管一摊。同一个 store 在任何组件里取到的都是**同一个实例**——全应用只有一份数据，这就是"单一数据源"。

### 定义一个 store：defineStore 两种写法

用 `defineStore('cart', ...)` 定义 store，第一个参数是它的**唯一 id**（DevTools 靠它识别）。写法有两种。**选项式写法**：传入 `{ state, getters, actions }` 三个选项，其中 `state` 必须是**函数**并返回对象（和组件 data 同理，保证每次初始化拿到独立副本）。**组合式（setup）写法**：传入一个函数，里面用 `ref` 定义 state、`computed` 定义 getter、普通函数定义 action，最后 return 出去——和你写 `<script setup>` 的习惯完全一致。两种写法能力等价，团队统一一种即可；组合式写法对组合式函数更友好（store 里可以直接复用 useXxx）。

### 三件套：state / getter / action

- **state**：仓库里的数据本身，如 `cartCount`、`items`。
- **getter**：从 state **派生**出来的计算值，如"双倍积分""含运费总价"，等价于组件外的 computed，自带缓存。
- **action**：修改数据的方法，同步异步都行——`addToCart()` 里既可以 `cartCount++`，也可以先 `await` 请求再改数据。业务逻辑都收拢在这里，组件只负责"调用动作"。

### 在组件里使用

`const store = useCartStore()` 之后，读改都直接来：`store.cartCount++` 立刻触发所有用到它的组件更新。要解构时注意：**state 和 getter 必须用 `storeToRefs(store)` 解构**才不丢响应式（直接解构又掉进"断开连接"的老坑），而 action 是普通函数，直接解构没有任何问题。

### 为什么可以没有 mutation

老前辈 Vuex 规定：改 state 必须先提交 mutation（同步方法），action 只能间接调 mutation——这套仪式是为了开启严格模式阻止野改、并让日志逐条可追。Pinia 砍掉了这一层：它建立在 Proxy 响应式之上（回想上一页："读取登记、修改触发"），**直接改 state 就能触发更新，DevTools 照样记录每次变更**；异步和业务逻辑统一交给 action 承载。少一层仪式，心智负担小一截。

### 插件与它和响应式的关系

Pinia 支持插件扩展，最常用的是**持久化插件**（如 pinia-plugin-persistedstate）：把指定 store 自动同步到 localStorage，刷新页面购物车不丢。最后串起因果：store 之所以"一处改、处处更新"，正因为它的 state 就是一个大的响应式对象——响应式内核的原理在阶段 5 揭晓，届时你会发现 Pinia 就是那套机制的实战应用。

<figure>
  <svg width="100%" viewBox="0 0 640 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Pinia store 与多个组件的读写关系">
    <defs>
      <marker id="arrow4" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0,0 L7,3 L0,6 Z" fill="#64748b"/></marker>
    </defs>
    <rect x="220" y="80" width="200" height="110" rx="10" fill="#fef9c3" stroke="#eab308" stroke-width="3"/>
    <text x="320" y="106" font-size="15" text-anchor="middle" fill="#854d0e" font-weight="bold">cart store</text>
    <text x="320" y="130" font-size="12" text-anchor="middle" fill="#a16207">state：cartCount = 2</text>
    <text x="320" y="150" font-size="12" text-anchor="middle" fill="#a16207">getter：doublePoints（派生+缓存）</text>
    <text x="320" y="170" font-size="12" text-anchor="middle" fill="#a16207">action：addToCart() 同步/异步</text>
    <text x="320" y="230" font-size="12" text-anchor="middle" fill="#64748b">全应用唯一实例：一处修改，处处更新</text>
    <rect x="30" y="40" width="130" height="44" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>
    <text x="95" y="67" font-size="13" text-anchor="middle" fill="#1d4ed8">头部角标组件</text>
    <rect x="30" y="180" width="130" height="44" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>
    <text x="95" y="207" font-size="13" text-anchor="middle" fill="#1d4ed8">商品列表页</text>
    <rect x="480" y="110" width="130" height="44" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>
    <text x="545" y="137" font-size="13" text-anchor="middle" fill="#1d4ed8">购物车页</text>
    <path d="M162,58 C210,70 224,86 234,96" stroke="#16a34a" stroke-width="2" fill="none" marker-end="url(#arrow4)"/>
    <path d="M160,204 C210,190 226,172 234,162" stroke="#e11d48" stroke-width="2" fill="none" marker-end="url(#arrow4)"/>
    <path d="M476,138 C444,136 428,134 424,132" stroke="#16a34a" stroke-width="2" fill="none" marker-end="url(#arrow4)"/>
    <text x="96" y="34" font-size="11" fill="#166534">读 state（自动更新角标）</text>
    <text x="60" y="242" font-size="11" fill="#be123c">调用 action：addToCart()</text>
    <text x="470" y="176" font-size="11" fill="#166534">读 getter 算总价</text>
  </svg>
  <figcaption>多个组件围绕同一个 store：有的只读，有的调 action 写入；数据只有一份，更新自动同步。</figcaption>
</figure>

## 生活类比

**类比一：教务处的成绩总表。** 全校的成绩只登记在教务处**一张总表**上（单一数据源）：各科老师（组件）都来读写这一张表，谁改了一行，楼道里的公示屏、家长端小程序（订阅组件）自动同步刷新——因为大家看的是同一份数据，不是各自的复印件。改表必须走流程（调用 action），教务处留痕（DevTools 回放），出了争议能查到"谁在几点改了什么"。

**类比二：每人口袋记账的乱象。** 反过来想：如果没有公共仓库，购物车数量让每个页面**各自存一份**（props 复制来复制去），你在商品页加了购，头部角标那一份不知道，购物车页那一份也不知道，三处数字对不上，用户以为少了一件货。共享仓库的价值就在于此：**全世界只保留一份真相**，所有展示端都是它的实时镜像。

## 交互动画

下面用响应式实验台模拟一个共享 store：假设左侧属性是购物车数量、右侧是用户昵称。请先点「读取」模拟头部角标、商品页各自订阅数据（看依赖仓库记录下订阅者）；再点「修改」模拟 action 改 state——观察修改之后，所有登记过的订阅方如何同步更新，这正是"一处定义、多组件共享响应"的运行真相。

::anim reactivity-viz
```json
{"state": {"cartCount": 0, "user": "游客"}}
```

## 动手检验

学完就练，三道小题检验你是不是真的会用 Pinia（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[Vue3 响应式系统（使用层）](#/t/s3-vue-reactivity) 与 [Vue 组件通信](#/t/s3-vue-communication) —— store 本质就是一份放在组件外的响应式数据；而状态库解决的，正是通信方案覆盖不住的"全应用共享"。
- **后置知识**：[框架双栈高频面试题精讲](#/t/s8-interview-frameworks) —— 「Pinia 为什么可以没有 mutation」「Vuex/Pinia/Redux 怎么选」都是框架面试高频真题，本页内容就是你的答题素材。
- **横向联系**（跨阶段）：[Vue3 响应式源码导读](#/t/s5-vue3-reactivity-source) —— Pinia 的 state 是一个 reactive 对象，其依赖追踪与 effect 作用域管理正是阶段 5 要读的响应式内核；届时回看本页，每个行为都有源码出处。
- **双栈对照**（React 视角）：[React 状态管理（Redux/Zustand）](#/t/s3-react-state) —— Redux 要求 reducer 是纯函数、必须不可变更新；Pinia 允许直接改 state，仪式感更轻——但两者「单一数据源、集中管理变更」的思想完全一致。

## 记忆锚点

> 🧠 **口诀**：defineStore 一处定义，多组件共享响应
>
> 🃏 **复习卡片**
> **问**：Pinia 为什么可以没有 mutation？
> **答**：Pinia 基于 Proxy 响应式，直接改 state 就能触发更新且 DevTools 可追踪；mutation 是 Vuex 为严格模式与日志设的约束，Pinia 用 action 承载异步与业务逻辑更简洁。
