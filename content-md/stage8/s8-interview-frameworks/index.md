---
id: s8-interview-frameworks
title: 框架双栈高频面试题精讲
stage: 8
deps: [s3-react-hooks, s3-vue-reactivity]
tags: [面试, vue, react, 源码]
anchor: 双栈对照各一句，原理答完带源码收尾
card_q: 被问'Vue 和 React 响应式区别'怎么答？
card_a: Vue 细粒度依赖收集自动更新（Proxy/effect）；React 不可变数据+调度重渲染，靠 diff 出最小变更；再各补一句代价：Vue 注意解构失效，React 注意依赖数组与 memo。
related: [s5-mini-react-fiber]
---

# 框架双栈高频面试题精讲

## 小白讲解

框架面试有个特点：**面试官往往同时面试过 Vue 和 React 的使用者，最爱问「区别类」问题**。只会一个框架答不了这类题，两个都学过（你在阶段 3、5 已经完成）却不会「对照着说」，也答不出彩。所以本页的答题心法是四个字：**双栈对照**——同一个问题，先各用一句话定位两个框架的方案，再对比它们的路径与代价，最后补一句你动手实现过的细节（阶段 5 的 mini 系列）。

### 双栈对照答题法

对照法的句式模板是：「Vue 是……，React 是……；它们殊途同归，都是为了……；各自的代价是……」。比如被问「数据变了页面怎么更新」：Vue 走「Proxy 拦截 → 依赖触发 → 组件级更新」，React 走「setState → 调度 → 函数组件重新执行 → diff」。先分后合、各有代价，这就是高分答案的结构。注意「原理带源码一句」——每道题收尾时提一句你在阶段 5 手写过对应实现（mini-Vue、mini-React），是最省力的加分动作。

<figure>
  <svg width="100%" viewBox="0 0 560 290" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Vue 与 React 更新路径对照图">
    <rect x="14" y="30" width="240" height="34" rx="8" fill="#e8f5e9" stroke="#2e7d32" stroke-width="2"/>
    <text x="134" y="52" font-size="14" font-weight="bold" text-anchor="middle" fill="#1b5e20">同一次数据修改</text>
    <rect x="30" y="96" width="215" height="40" rx="8" fill="#e3f2fd" stroke="#1565c0" stroke-width="2"/>
    <text x="137" y="121" font-size="13" text-anchor="middle" fill="#0d47a1">Vue：Proxy set → trigger</text>
    <rect x="30" y="150" width="215" height="40" rx="8" fill="#e3f2fd" stroke="#1565c0" stroke-width="2"/>
    <text x="137" y="175" font-size="13" text-anchor="middle" fill="#0d47a1">依赖收集命中 → 组件级更新</text>
    <rect x="315" y="96" width="215" height="40" rx="8" fill="#fff3e0" stroke="#ef6c00" stroke-width="2"/>
    <text x="422" y="121" font-size="13" text-anchor="middle" fill="#e65100">React：setState → 进入调度</text>
    <rect x="315" y="150" width="215" height="40" rx="8" fill="#fff3e0" stroke="#ef6c00" stroke-width="2"/>
    <text x="422" y="175" font-size="13" text-anchor="middle" fill="#e65100">重跑函数组件 → diff 出最小变更</text>
    <line x1="120" y1="64" x2="132" y2="92" stroke="#2e7d32" stroke-width="2" marker-end="url(#ar2)"/>
    <line x1="440" y1="64" x2="426" y2="92" stroke="#ef6c00" stroke-width="2" marker-end="url(#ar2)"/>
    <defs>
      <marker id="ar2" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#546e7a"/></marker>
    </defs>
    <rect x="70" y="222" width="420" height="40" rx="8" fill="#f3e5f5" stroke="#7b1fa2" stroke-width="1.5"/>
    <text x="280" y="247" font-size="13" text-anchor="middle" fill="#6a1b9a">殊途同归：改了什么就更新什么；代价分别是响应式规则 / 不可变约束</text>
  </svg>
  <figcaption>双栈对照：同一次数据修改在 Vue（依赖触发）与 React（调度重渲染）中的路径差异。</figcaption>
</figure>

### 框架题的六大板块

双栈面试题集中在六个板块：**响应式原理、虚拟 DOM 与 diff、组件写法与 Hooks/组合式、组件通信、状态管理、路由与调度**。每块都有「使用层（阶段 3）」和「实现层（阶段 5）」两个深度，面试官问到哪层就答到哪层——先给使用层结论，被追问再下潜到实现层，节奏由你掌控。

### 加分动作：把「手写过」变成口头禅

「这个我在 mini-Vue 里实现过 effect 的依赖收集」「Fiber 的链表结构我在 mini-React 里搭过」——这类句子成本极低、说服力极高，因为它证明了你不是看博客背的。本页每道题的骨架末尾都留了放置这句话的位置。

### 追问是框架题的常态

框架题第一问通常是开放题，真正的筛选发生在第二三问：问响应式必追「Vue2 为什么不行」，问 diff 必追「key 用索引会怎样」，问 Hooks 必追「为什么不能写在条件里」。本页每道题的「追问预警」就是这些标准第二三问，务必提前备好。

### 真题精讲（10 道）

每题先自答再对照骨架，最后用回链补原理。双栈题建议把两个框架各答一遍，练出「对照感」。

### Q1 Vue3 的响应式是怎么实现的？

**面试官为什么问它**：这是 Vue 侧的「元问题」，往深追能一路追到源码，往浅答也能筛掉只会用 API 的人。
**满分答题骨架**：
1. 一句定义：Vue3 用 Proxy 重写整个对象的 get/set 拦截，替代 Vue2 的 Object.defineProperty。
2. 机制：get 时 track 收集「谁在读这个属性」（依赖），set 时 trigger 通知这些依赖更新，副作用函数 effect 是两者的桥梁。
3. 相比 Vue2 的优势：能监听属性新增/删除、数组索引与 length 修改，不再需要 `$set`。
4. 边界收尾：直接解构 reactive 对象会丢失响应式（要用 toRefs）；原始值用 ref 包一层 `.value`。
**追问预警**：「Vue2 defineProperty 为什么搞不定新增属性」（初始化时要递归遍历，后续新增拦截不到）；「ref 和 reactive 怎么选」。
**回链**：[Vue3 响应式系统（使用层）](#/t/s3-vue-reactivity)、[Vue3 响应式源码导读](#/t/s5-vue3-reactivity-source)

### Q2 Vue 和 React 的更新机制有什么区别？

**面试官为什么问它**：双栈必考题，同时考两个框架的底层模型，答不出对照等于只学了一个。
**满分答题骨架**：
1. 各一句定位：Vue 是细粒度依赖收集，数据变了精确通知订阅者；React 是不可变数据 + 调度重渲染，数据变了从组件重新执行再 diff。
2. 路径对照：Vue 走「修改响应式数据 → trigger → 组件级更新队列（nextTick 批处理）」；React 走「setState → 标记 + 调度 → 函数组件重跑 → diff 出最小 DOM 变更」。
3. 代价对照：Vue 要遵守响应式规则（解构失效、原始值要 ref）；React 要遵守不可变更新、关心依赖数组和 memo。
4. 收尾：殊途同归——都为了「改了什么就更新什么」，只是「谁来判断变了」不同（框架自动侦测 vs 开发者显式声明）。
**追问预警**：「为什么 React 要求不可变而 Vue 不太强调」（React 靠引用比较判断是否变化，Vue 靠拦截赋值动作）；「这两个框架 diff 有什么不同」。
**回链**：[mini-Vue 响应式（effect/ref）](#/t/s5-mini-vue-reactivity)

### Q3 虚拟 DOM 和 diff 算法，key 到底干了什么？

**面试官为什么问它**：虚拟 DOM 是两个框架共同的底座，「key 用索引有什么问题」几乎是每一场必出现的追问。
**满分答题骨架**：
1. 一句定义：虚拟 DOM 是用 JS 对象描述真实 DOM 的轻量副本，数据变化后先在 JS 层算出最小变更再更新真实 DOM。
2. diff 策略分点：只做同层比较；节点类型不同直接销毁重建；同类型复用节点只更新属性；列表用 key 建立新旧节点映射。
3. key 的作用：给节点发「身份证」，让移动/插入被识别成移动而非重建；用数组索引当 key，在头部插入时后续节点全部错位，带状态的子组件会串数据。
4. 边界收尾：虚拟 DOM 不一定比手动操作 DOM 快，它的价值在声明式、可维护和批量最小更新。
**追问预警**：「简单 diff 和双端 diff 的区别」（双端从两头同时比对，移动次数更少）；「Vue3 的静态提升是什么」。
**回链**：[React JSX 与虚拟 DOM](#/t/s3-react-jsx-vdom)、[mini-Vue 虚拟 DOM 与 diff](#/t/s5-mini-vue-vdom-diff)

### Q4 React Hooks 有哪些规则和坑？闭包陷阱是怎么回事？

**面试官为什么问它**：Hooks 是 React 侧的使用层元问题，闭包陷阱是最能暴露「用过」还是「用明白」的考点。
**满分答题骨架**：
1. 一句定位：Hooks 让函数组件拥有状态与副作用，常用 useState/useEffect/useMemo/useCallback/useRef。
2. 规则分点：只在最顶层调用 Hook，不能放在条件、循环、嵌套函数里；依赖数组如实声明。
3. 闭包陷阱：useEffect 依赖数组为空时，回调捕获的是首次渲染的 count，setInterval 里永远读到旧值；解法是函数式更新 `setCount(c => c + 1)` 或正确声明依赖。
4. 边界收尾：useLayoutEffect 在浏览器绘制前同步执行（测布局用），useEffect 在绘制后异步执行。
**追问预警**：「清理函数什么时候执行」（下次 effect 运行前与组件卸载时）；「useMemo 和 useCallback 区别」（缓存值 vs 缓存函数引用）。
**回链**：[React Hooks 体系](#/t/s3-react-hooks)

### Q5 为什么 Hooks 不能写在条件语句里？

**面试官为什么问它**：从「规则是什么」下潜到「为什么」，直接检验有没有理解 Hooks 的实现原理。
**满分答题骨架**：
1. 一句结论：Hook 的状态按**调用顺序**存在组件 Fiber 节点的一条链表里，useState 靠「第几次调用」对号入座。
2. 机制：首次渲染按调用顺序建链表，更新时按相同顺序逐个取值；一旦某次渲染少调/多调一个 Hook，顺序错位，状态全部串门。
3. 实践：需要条件逻辑就把条件放进 Hook 内部（如 `useEffect(() => { if (x) {...} })`）。
4. 加分收尾：补一句「我在 mini-React 里用链表实现过 useState，指针按调用顺序后移」。
**追问预警**：「手写一个 mini useState」；「为什么自定义 Hook 可以互相调用」（同样按组件内调用顺序入链表）。
**回链**：[React Hooks 链表实现源码导读](#/t/s5-react-hooks-source)

### Q6 组合式 API 比 Options API 好在哪？ref/reactive 怎么选？

**面试官为什么问它**：考 Vue3 使用层的理解深度，「为什么好」比「怎么用」更能区分水平。
**满分答题骨架**：
1. 一句定位：Options API 按「选项类型」（data/methods/computed）切代码，组合式 API 按「逻辑功能」聚合代码。
2. 优势分点：相关逻辑集中在一个 setup/组合函数里，大组件可读性好；逻辑复用从 mixin 升级为 composable 函数（来源清晰、不冲突）；TS 类型推导更友好。
3. 选型：原始值或需要整体替换的值用 ref；对象/数组用 reactive；拿不准就用 ref。
4. 边界收尾：reactive 解构会丢响应式，需要 toRefs 保持连接。
**追问预警**：「composable 相比 mixin 好在哪」；「setup 里为什么不建议用 this」（实例尚未完全绑定，且组合式刻意去 this 化）。
**回链**：[Vue3 组合式 API](#/t/s3-vue-composition)

### Q7 Vue 组件通信你有哪些方案？

**面试官为什么问它**：考方案储备与选型意识，报不全说明项目经验薄，报全了但不会选说明没做过复杂组件。
**满分答题骨架**：
1. 分类作答：父子用 props/emit（v-model 是它的语法糖）；跨层级用 provide/inject；全局共享用状态库（Pinia）；任意组件可用事件总线（mitt）；还可以 `$refs`/`$attrs` 这类 DOM 层手段。
2. 选型原则：层级浅用 props 直传；跨树共享状态上 Pinia；provide/inject 适合组件库内部注入。
3. 例子：主题色、当前用户这类「很多组件都要」的数据，provide 一次全树可用。
4. 边界收尾：事件总线事件难追踪，慎用于复杂逻辑；props 单向数据流不要反向修改。
**追问预警**：「v-model 在组件上的原理」（modelValue prop + update:modelValue 事件）；「provide/inject 注入的值是响应式的吗」（传 ref/reactive 对象就是）。
**回链**：[Vue 组件通信](#/t/s3-vue-communication)

### Q8 Redux/Zustand 和 Pinia，状态管理怎么答？

**面试官为什么问它**：中大型项目必用状态管理，考的是「为什么需要」与「核心思想」而非 API 背诵。
**满分答题骨架**：
1. 为什么需要：跨组件共享状态集中化，变更可预测、可调试（时间旅行、日志）。
2. Redux 核心：单一 store、状态只读、只能通过纯函数 reducer 响应 action 更新；样板代码多，所以社区有 Redux Toolkit、Zustand 这类轻量方案。
3. Pinia：Vue 官方推荐，去掉了 mutation 概念、天然 TS 支持、store 模块化按需引入。
4. 收尾对照：各家核心都是「单一数据源 + 显式更新」，差异只在 API 风格与约束强度。
**追问预警**：「reducer 为什么必须是纯函数」（可重放、可预测、利于调试与时间旅行）；「持久化怎么做」（插件把状态同步到 localStorage）。
**回链**：[React 状态管理（Redux/Zustand）](#/t/s3-react-state)、[Pinia 状态管理](#/t/s3-pinia)

### Q9 hash 路由和 history 路由的区别？

**面试官为什么问它**：前端路由原理题，考 URL 变化为何不刷新页面，以及部署时最经典的 404 问题。
**满分答题骨架**：
1. 一句定义：hash 模式用 URL 里 `#` 后面的部分做路由，改变不发起请求，监听 hashchange；history 模式用 pushState/replaceState 改真实路径，监听 popstate。
2. 对比分点：hash 兼容性好但 URL 带 # 不美观、不利于 SEO；history 路径干净，但用户直接刷新/分享深层链接时服务端必须把所有路径回退到 index.html（fallback），否则 404。
3. 双栈对应：Vue Router 的 createWebHashHistory/createWebHistory 与 React Router 的 HashRouter/BrowserRouter 是同一思想的两家实现。
4. 边界收尾：history 模式还需处理滚动位置恢复与路由守卫差异。
**追问预警**：「路由守卫怎么做权限控制」；「动态路由参数怎么取」。
**回链**：[Vue Router](#/t/s3-vue-router)、[React Router](#/t/s3-react-router)

### Q10 说说 React Fiber 和它的调度机制

**面试官为什么问它**：React 高阶必问，从「可中断渲染」一路能追问到时间切片，是区分中高级的分水岭。
**满分答题骨架**：
1. 背景：旧架构的 diff 是一次性递归、不可中断，组件树一大就形成长任务，阻塞用户输入。
2. Fiber 核心：把渲染拆成一个个小单元（Fiber 节点，用 child/sibling/return 指针串成链表），做到可中断、可恢复、可放弃。
3. 调度：Scheduler 按优先级给任务排队，在一帧的空闲时间片里执行，时间用完就让出主线程（时间切片），高优先级更新（如输入）可以插队。
4. 收尾加分：补一句「我在 mini-React 里实现过 Fiber reconcile 和简单的优先级调度」，然后等追问。
**追问预警**：「为什么渲染阶段可中断而 commit 不可中断」（commit 涉及真实 DOM 一致性，必须原子完成）；「useTransition 是干什么的」（把更新标记为可中断的低优先级）。
**回链**：[mini-React 简化 Fiber reconcile](#/t/s5-mini-react-fiber)、[React 调度机制源码导读](#/t/s5-react-scheduler-source)

## 生活类比

**类比一：双栈对照像双语导游。** 带一个既有中国游客又有外国游客的团，导游不能把中文解说逐字翻过去，而要说「这里中文语境讲『寓意吉祥』，英文语境更强调『craftsmanship』」——同一个景点，两套语言各有表达方式，核心意思一致。答「Vue 和 React 区别」就是这个动作：不是评判谁好，而是说清两套「语言」各自怎么表达同一件事。

**类比二：同一家连锁餐厅的两间厨房。** 同一道菜（「数据变了要更新页面」），A 店的规矩是备料台自动监测（依赖收集，料一动就通知灶台）；B 店的规矩是每单从头按流程过一遍（重跑组件），但流程师会对比上一单只改有变化的部分（diff）。两间店都能出菜，理解了各自的「店规」，你才能在任何一间后厨不慌。

## 交互动画

下面这个播放器把「Vue 和 React 响应式区别」这道双栈必考题的标准答题步骤拆成五步：点「下一步」逐步展开，先各给定位、再走两条路径、再比代价、最后收尾加分。建议跟着每步的口述句练两遍，把「对照感」练成肌肉记忆。

::anim steps-player
```json
{"steps":[{"title":"第 1 步：两个框架各给一句定位","html":"口述：「Vue 是<strong>细粒度依赖收集</strong>，React 是<strong>不可变数据 + 调度重渲染</strong>。」——先把两座山头立起来。","note":"开场 10 秒内让面试官看到双栈视野"},{"title":"第 2 步：走 Vue 的路径","html":"修改响应式数据 → Proxy set 拦截 → trigger 通知依赖 → 只更新订阅了该数据的组件（nextTick 批处理）。","note":"关键词：track / trigger / 组件级更新"},{"title":"第 3 步：走 React 的路径","html":"setState → 标记更新并进入<strong>调度</strong> → 函数组件<strong>重新执行</strong> → diff 比对新旧虚拟 DOM → 提交最小变更。","note":"关键词：调度 / 重渲染 / diff"},{"title":"第 4 步：比代价，显示工程感","html":"「Vue 的代价是响应式规则（解构失效、原始值用 ref）；React 的代价是不可变更新与依赖数组、memo 调优。」","note":"只讲优点不谈代价 = 背书感"},{"title":"第 5 步：收尾带一句实现经历","html":"「这两个路径我在 mini-Vue 和 mini-React 里都实现过，比如 effect 的依赖收集和 Fiber 的链表遍历。」","note":"主动递台阶，引导面试官追问你熟的领域"}]}
```

## 动手检验

三道框架情景题，都是面试现场的「第二三问」风格，答错说明对应骨架还没长在身上，请回到上面对应题复习。

::quiz

## 知识联系

- **前置知识**：[Vue3 响应式系统（使用层）](#/t/s3-vue-reactivity)、[React Hooks 体系](#/t/s3-react-hooks) —— 双栈题的两大使用层地基，先会用再谈原理。
- **后置知识**：[工程化与浏览器高频面试题精讲](#/t/s8-interview-engineering) —— 框架题之后常接「构建与渲染」连环追问，答题框架照常复用。
- **横向联系**（跨阶段）：[mini-React 简化 Fiber reconcile](#/t/s5-mini-react-fiber) —— 框架原理题的高阶加分素材：亲手搭过 Fiber 链表，答「可中断渲染」才有底气。

## 记忆锚点

> 🧠 **口诀**：双栈对照各一句，原理答完带源码收尾
>
> 🃏 **复习卡片**
> **问**：被问'Vue 和 React 响应式区别'怎么答？
> **答**：Vue 细粒度依赖收集自动更新（Proxy/effect）；React 不可变数据+调度重渲染，靠 diff 出最小变更；再各补一句代价：Vue 注意解构失效，React 注意依赖数组与 memo。
