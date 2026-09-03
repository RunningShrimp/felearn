---
id: s3-vue-reactivity
title: Vue3 响应式系统（使用层）
stage: 3
deps: [s3-vue-composition, s1-js-event-loop]
tags: [vue, 响应式, watch, nexttick]
anchor: 数据变触发更新，nextTick 等 DOM
card_q: 修改响应式数据后为什么拿不到最新 DOM？
card_a: Vue 的 DOM 更新是异步批处理的：修改数据只标记待更新，真实渲染在微任务中执行；需要最新 DOM 时用 nextTick 包裹回调。
related: [s5-vue3-reactivity-source, s3-pinia, s5-mini-vue-reactivity, s3-react-hooks]
---

# Vue3 响应式系统（使用层）

## 小白讲解

### 它是什么：数据一变，页面自动跟着变

上一页你已经会用 `ref` 让页面自动更新了。这套"数据与视图自动同步"的机制，正式名字叫**响应式系统（Reactivity）**：你把数据交给 Vue 盯梢，之后修改数据的瞬间，Vue 就知道"谁用了这个数据、该刷新哪块页面"，全程不需要你手动碰 DOM。本页讲使用层——也就是"怎么用、坑在哪"；至于它内部怎么实现的，先记住一句话："读取时登记、修改时触发"，原理在阶段 5 的源码页揭晓。

### ref 与 reactive：两种"被盯梢"的数据

- `ref(初始值)`：基本类型（数字、字符串、布尔）的唯一选择，对象也包得住。脚本里通过 `.value` 读写；模板里自动解包。整体替换也方便：`userRef.value = 新对象` 一句就换。
- `reactive(对象)`：只接受对象、数组、Map、Set。优点是直接改属性：`state.count++`，不用 `.value`。但有个著名陷阱——**解构即断线**：`const { count } = state` 之后，count 是一个普通数字，改它页面不会再更新。需要解构时用 `toRefs(state)` 保持连接。

Vue 内部监听读写靠的是 Proxy（一种能拦截对象读写的语言机制）。你只需要知道表现：**读的时候 Vue 记下"这个组件用了这个属性"，写的时候 Vue 通知这些地方更新**。

### computed 与 watch：两种"自动响应"

- `computed`：**派生值**。回调里读了哪些响应式数据，Vue 就自动把它登记为依赖，"谁变了重算谁"，且结果有缓存。适合"由数据算数据"：总价、过滤后的列表。
- `watch`：**侦听副作用**。数据变化后执行一段逻辑，适合"由数据触发动作"：发请求、写 localStorage、操作图表。另外还有 `watchEffect`：立即执行一次回调，回调里用到谁就自动追踪谁，适合依赖关系复杂的场景。
- `shallowRef`：浅层响应式的 ref——只有 `.value` **整体替换**时才触发更新，深层属性改动不追踪；配合 `triggerRef()` 可手动强制触发。处理超大对象、第三方实例时有性能优势。

### 更新时机：改完数据，DOM 不会立刻变

这是使用层最重要的一条规则。当你执行 `count.value++`，Vue 并不会马上去改 DOM——它只是把这次修改**标记**下来（"有一个组件待更新"），等当前同步代码全部跑完，再在**微任务**（microtask，事件循环中排在当前同步代码之后的一批任务，回想[异步与事件循环](#/t/s1-js-event-loop)）里**批量**执行真实渲染。好处是：一段代码里连改十次数据，页面只重渲染一次。

后果就是本页口诀的后半句：改完数据立刻去读 `innerText`，拿到的还是**旧 DOM**。想等"新 DOM 就位"之后再操作，把代码包进 `await nextTick()`——它返回的 Promise 恰好在渲染完成后的微任务里兑现。

### 常见误区

- **reactive 解构丢响应式**：见上文，用 `toRefs` 或干脆整对象访问 `state.count`。
- **ref 忘写 `.value`**：脚本里 `count++` 静默无效，页面不动还不报错，新手排查半小时的常客。
- **改完数据同步读 DOM**：包 `nextTick`；测试、操作第三方图表库时尤其常见。
- **在 watch 里再改自己监听的数据**：容易造成无限循环，Vue 会警告，设计数据流时要避免。

<figure>
  <svg width="100%" viewBox="0 0 640 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="从修改数据到 DOM 更新的异步批处理时间线">
    <defs>
      <marker id="arrow2" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0,0 L7,3 L0,6 Z" fill="#64748b"/></marker>
    </defs>
    <line x1="30" y1="70" x2="610" y2="70" stroke="#94a3b8" stroke-width="3"/>
    <circle cx="60" cy="70" r="7" fill="#16a34a"/>
    <text x="60" y="50" font-size="12" text-anchor="middle" fill="#166534">count.value++</text>
    <text x="60" y="96" font-size="11" text-anchor="middle" fill="#64748b">只标记待更新</text>
    <circle cx="185" cy="70" r="7" fill="#f59e0b"/>
    <text x="185" y="50" font-size="12" text-anchor="middle" fill="#b45309">同步代码继续跑</text>
    <text x="185" y="96" font-size="11" text-anchor="middle" fill="#64748b">期间改 100 次也只记账</text>
    <circle cx="320" cy="70" r="7" fill="#3b82f6"/>
    <text x="320" y="50" font-size="12" text-anchor="middle" fill="#1d4ed8">同步代码跑完</text>
    <text x="320" y="96" font-size="11" text-anchor="middle" fill="#64748b">清空微任务队列</text>
    <circle cx="450" cy="70" r="7" fill="#8b5cf6"/>
    <text x="450" y="50" font-size="12" text-anchor="middle" fill="#6d28d9">批量渲染（微任务）</text>
    <text x="450" y="96" font-size="11" text-anchor="middle" fill="#64748b">一次更新真实 DOM</text>
    <circle cx="570" cy="70" r="7" fill="#e11d48"/>
    <text x="570" y="50" font-size="12" text-anchor="middle" fill="#be123c">nextTick 回调</text>
    <text x="570" y="96" font-size="11" text-anchor="middle" fill="#64748b">此时才能拿到新 DOM</text>
    <rect x="60" y="130" width="250" height="72" rx="8" fill="#dcfce7" stroke="#16a34a"/>
    <text x="74" y="156" font-size="13" fill="#166534">读取数据（组件渲染时）</text>
    <text x="74" y="178" font-size="12" fill="#15803d">→ 登记依赖：谁用了这个属性</text>
    <rect x="340" y="130" width="250" height="72" rx="8" fill="#fee2e2" stroke="#ef4444"/>
    <text x="354" y="156" font-size="13" fill="#991b1b">修改数据</text>
    <text x="354" y="178" font-size="12" fill="#b91c1c">→ 触发更新：通知所有登记过的组件</text>
    <path d="M310,166 L340,166" stroke="#64748b" stroke-width="2" marker-end="url(#arrow2)"/>
  </svg>
  <figcaption>上半：修改数据到 DOM 更新的异步批处理时间线；下半：读取登记依赖、修改触发更新的一来一回。</figcaption>
</figure>

## 生活类比

**类比一：订阅快递通知。** 你网购后留了手机号，相当于"读取数据时登记依赖"；商家发货（数据修改）那一刻，系统自动给你推短信（触发更新），你不需要每隔十分钟跑去驿站问一遍（手动查 DOM）。反过来，如果发货时系统不记地址、只喊一嗓子"发货啦"，那没留手机号的人（没被登记的代码）就永远收不到通知——这就是为什么数据必须先被 Vue 包装过才"响应"。

**类比二：食堂合并出菜。** 午高峰十个人先后喊"加个菜"，师傅不会炒十锅，而是把单子记在夹子上（标记待更新），凑一轮一起下锅（微任务里批量渲染），出锅后喊一声"好了"（nextTick 回调）大家再来端。你若在师傅记账的当口冲到窗口抢盘子（改完数据同步读 DOM），端到的自然是上一锅（旧 DOM）。

## 交互动画

下面是响应式依赖收集实验台。先点「读取」两三个属性，观察右侧依赖仓库如何把"谁用了这个属性"记录在案；再点「修改」，看触发更新沿登记名单逐个通知的过程。建议连续快速修改同一个属性两次，体会"多次修改、合并为一次更新"的批处理思想。

::anim reactivity-viz
```json
{"state": {"count": 0, "message": "hello"}}
```

## 动手检验

学完就练，三道小题检验你是不是真的掌握响应式的使用规则与更新时机（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[Vue3 组合式 API](#/t/s3-vue-composition) 与 [异步与事件循环](#/t/s1-js-event-loop) —— 前者给了 ref/computed/watch 这些工具；后者解释"为什么改完数据 DOM 不是立刻变"：真实渲染排在微任务里，nextTick 正是排在它后面的微任务。
- **后置知识**：[Pinia 状态管理](#/t/s3-pinia) —— store 本质上就是一份"放在组件外面共享的响应式数据"，本页的 ref/reactive 就是它的建筑材料。
- **横向联系**（跨阶段）：[mini-Vue 响应式（effect/ref）](#/t/s5-mini-vue-reactivity) —— 使用层知道"怎么用"，亲手实现一遍 track/trigger，才能彻底看穿"为什么改个数字页面就会动"。
- **双栈对照**（React 视角）：[React Hooks 体系](#/t/s3-react-hooks) —— React 没有细粒度响应式：改 state 触发整个组件重新渲染再 diff；Vue 精确追踪到"哪个属性被哪个组件用了"。拿最新 DOM 的姿势也不同：Vue 用 nextTick，React 用 useEffect/flushSync。

## 记忆锚点

> 🧠 **口诀**：数据变触发更新，nextTick 等 DOM
>
> 🃏 **复习卡片**
> **问**：修改响应式数据后为什么拿不到最新 DOM？
> **答**：Vue 的 DOM 更新是异步批处理的：修改数据只标记待更新，真实渲染在微任务中执行；需要最新 DOM 时用 nextTick 包裹回调。
