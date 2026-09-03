---
id: s3-vue-communication
title: Vue 组件通信
stage: 3
deps: [s3-vue-composition]
tags: [vue, 组件通信, props, provide]
anchor: 父子 props 下 emit 上，跨层 provide 注
card_q: 跨多层组件传递数据有哪些方案？
card_a: 祖先用 provide/inject 注入（适合组件库/主题）；全局共享用 Pinia；也可用事件总线（慎用难追踪）；props 逐层透传仅在层级浅时可接受。
related: [s3-pinia, s3-react-state, s3-vue-composition]
---

# Vue 组件通信

## 小白讲解

### 它是什么：组件拆开之后，数据怎么流动

组件化把页面拆成一棵**组件树**：根组件套页面，页面套卡片，卡片套按钮。拆开之后马上遇到新问题——按钮要显示的数据在页面组件手里，按钮被点击后页面又要知道。**组件通信**研究的就是：数据在组件之间按什么路线流动。Vue 给它定了一条总原则，叫**单向数据流**：数据主要从上往下传（父 → 子用 props），变更请求主要从下往上报（子 → 父用 emit）。方向单一，数据从哪来、被谁改的才查得清。

### 父传子：props

父组件在模板里给子组件传值，子组件用 `defineProps` 声明自己接收什么（`defineProps` 是 `<script setup>` 的编译宏——编译阶段展开的特殊函数，不用 import）。要立一条规矩：**子组件不许直接改 props**。props 是父组件的财产，子组件只读；直接赋值 `props.count = 5` 无效且会被警告。有人发现"props 传来的对象，改它的属性能生效"（因为对象是同一个引用），这叫偷渡，技术上能跑，但破坏了单向数据流，排查问题时是灾难，禁止这样写。

### 子传父：emit

子组件想告诉父组件"出事了"，用 `defineEmits` 声明事件，然后 `emit('add', 1)` 上报；父组件在模板里用 `@add="..."` 接住。事件名里可以带参数，父组件借此更新自己的数据——数据仍然是父组件的，子组件只是"递了一张纸条"。

### 父子双向：v-model 的本质

表单常用 `v-model="text"` 双向绑定。拆开看它并不神秘：**v-model 就是 props 加 emit 的语法糖**——组件上等价于传一个 `modelValue` prop，再监听 `update:modelValue` 事件；子组件内部用 `defineModel()` 一行就能接住这套协议。理解了本质，你就明白"双向绑定"没有违反单向数据流：数据仍然只有父组件那一份，子组件改的每次"双向"，都是一次标准的 emit 上报。

### 跨层传递：provide / inject

如果数据要从根组件送到五层之下的深组件，props 得一层层中转，中间四个组件根本不用这数据却被迫"过路收费"，这叫 **props 透传（prop drilling）**。解法是 `provide`：祖先组件声明"我提供 theme 这个数据"；树里**任意深度**的后代用 `inject('theme')` 直接取用，中间层完全无感。它适合主题色、国际化语言、当前登录用户这类"纵向贯穿"的数据，也是组件库作者的最爱。

### 任意组件之间：从事件总线到状态库的演进

最早（Vue2 时代）大家拿一个空 Vue 实例当**事件总线（event bus）**：任何组件 `$on` 订阅、任何组件 `$emit` 广播，彻底去中心化。Vue3 移除了 `$on`，社区换用 mitt 之类的库，但问题没变：谁发的、谁改的、什么顺序，全靠翻代码，**数据流不可追踪**，项目一大就成了"大型车祸现场"。于是正统方案登场：把跨组件的共享状态放进**全局状态库 Pinia**——一份集中管理的响应式数据，任何组件直接读写，DevTools 还能回放每次变更（下一页展开）。事件总线如今只适合"发完就忘、无状态"的通知场景（如弹一个全局 toast）。

### 怎么选：按通信距离选工具

父子直连用 props/emit；表单双向用 v-model；跨若干层、纵向数据用 provide/inject；全应用共享、需要多处读写用 Pinia；层级浅的透传偶尔可以接受，层级深就别硬扛了。

<figure>
  <svg width="100%" viewBox="0 0 640 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="组件树上的四种通信路线">
    <defs>
      <marker id="arrowDown" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0,0 L7,3 L0,6 Z" fill="#16a34a"/></marker>
      <marker id="arrowUp" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0,0 L7,3 L0,6 Z" fill="#e11d48"/></marker>
    </defs>
    <rect x="250" y="18" width="120" height="40" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>
    <text x="310" y="43" font-size="13" text-anchor="middle" fill="#1d4ed8">App（根）</text>
    <rect x="120" y="100" width="120" height="40" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>
    <text x="180" y="125" font-size="13" text-anchor="middle" fill="#1d4ed8">页面 A</text>
    <rect x="400" y="100" width="120" height="40" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>
    <text x="460" y="125" font-size="13" text-anchor="middle" fill="#1d4ed8">侧栏 B</text>
    <rect x="120" y="190" width="120" height="40" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>
    <text x="180" y="215" font-size="13" text-anchor="middle" fill="#1d4ed8">深层组件 C</text>
    <path d="M280,58 L200,96" stroke="#16a34a" stroke-width="2.5" marker-end="url(#arrowDown)"/>
    <path d="M230,140 L150,186" stroke="#16a34a" stroke-width="2.5" marker-end="url(#arrowDown)"/>
    <path d="M230,96 L300,58" stroke="#e11d48" stroke-width="2.5" marker-end="url(#arrowUp)"/>
    <path d="M268,34 Q460,30 462,96" stroke="#7c3aed" stroke-width="2" fill="none" stroke-dasharray="6 4"/>
    <text x="475" y="60" font-size="12" fill="#6d28d9">provide/inject</text>
    <text x="475" y="76" font-size="11" fill="#6d28d9">跨层直达，中间层无感</text>
    <text x="86" y="80" font-size="12" fill="#166534">props ↓ 数据下行</text>
    <text x="30" y="168" font-size="12" fill="#be123c">emit ↑ 事件上行</text>
    <rect x="486" y="188" width="140" height="46" rx="8" fill="#fef9c3" stroke="#eab308" stroke-width="2"/>
    <text x="556" y="208" font-size="13" text-anchor="middle" fill="#854d0e">Pinia store</text>
    <text x="556" y="226" font-size="11" text-anchor="middle" fill="#a16207">全局一份，任意读写</text>
    <path d="M540,186 Q520,140 470,126" stroke="#eab308" stroke-width="2" fill="none"/>
    <text x="180" y="252" font-size="12" text-anchor="middle" fill="#64748b">父子直连：props 下行 + emit 上行</text>
    <text x="475" y="252" font-size="12" text-anchor="middle" fill="#64748b">跨层与全局各有专线</text>
  </svg>
  <figcaption>组件树上的通信路线：props 下行、emit 上行、provide/inject 跨层直达、Pinia 全局枢纽。</figcaption>
</figure>

## 生活类比

**类比一：公司里的沟通层级。** 直属领导给你派活并把需求文档发给你，这是 **props**——文档是他的，你不能私自改版；你做完向上汇报"已完成，交付物在附件"，这是 **emit**。有个事项需要 CEO 直批，你不用一级级请托——走"特批通道"直达最高层，这是 **provide/inject**。而全公司共享的在线文档（考勤表、报销制度），任何人打开都是最新版、谁改了全员同步可见——这是 **Pinia**。至于拿大喇叭喊话（事件总线），听着高效，但喊过什么、谁听见了，事后没人说得清。

**类比二：v-model 像快递签收回执。** 父组件给子组件发包裹（props 传值），子组件拆包后不能把包裹"据为己有"重新定义内容，而是填一张签收回执寄回去（emit 更新事件），父组件收到回执再更新自己的台账。v-model 只是把"发货 + 回执"这套标准动作打包成一条龙服务——本质上还是那两步，方向没有乱。

## 交互动画

下面的步骤播放器按"通信距离由近到远"依次演示六种方案：先看 props 如何下行、emit 如何上行；再逐步看到 v-model、provide/inject、事件总线的历史身影，最后是 Pinia 全局仓库。请逐步点击，观察每一步里"数据从谁流向谁、距离多远"。

::anim steps-player
```json
{"steps":[{"title":"① 父传子：props 下行","html":"父组件 <code>&lt;Child :count=\"total\" /&gt;</code>，子组件 defineProps 声明后只读","note":"单向数据流：改它的权限只在父组件手里"},{"title":"② 子传父：emit 上行","html":"子组件 <code>emit('add', 1)</code>，父组件 <code>@add=\"total += $event\"</code> 接住后自己改数据","note":"子组件递纸条，账本仍归父组件"},{"title":"③ 父子双向：v-model","html":"<code>v-model</code> = 传 modelValue 这个 prop + 监听 update:modelValue 事件；子组件用 defineModel 一行接住","note":"语法糖而已，本质还是 props + emit"},{"title":"④ 跨层直达：provide / inject","html":"根组件 provide('theme', theme)，五层之下的按钮 inject('theme') 直接取用","note":"中间层不再被迫过路转发"},{"title":"⑤ 历史方案：事件总线","html":"Vue2 用空实例 $on/$emit 全局广播；Vue3 移除 $on，社区用 mitt 代替","note":"数据流不可追踪，只适合无状态的一次性通知"},{"title":"⑥ 全局仓库：Pinia","html":"defineStore 定义一份响应式 store，任何组件直接读写，DevTools 可回放每次变更","note":"跨组件共享的正统归宿，下一页展开"}]}
```

## 动手检验

学完就练，三道小题检验你会不会按场景选通信方案（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[Vue3 组合式 API](#/t/s3-vue-composition) —— defineProps/defineEmits/defineModel 都是 `<script setup>` 里的编译宏，先把组合式写法用顺，通信 API 才不别扭。
- **后置知识**：[Pinia 状态管理](#/t/s3-pinia) —— 当"共享"的范围扩大到全应用、读写关系复杂起来，provide/inject 也会吃力，就该集中式状态库登场了。
- **横向联系**（跨阶段）：[小程序架构与双线程模型](#/t/s6-miniprogram) —— 小程序里页面与组件隔着一层线程桥，数据要靠 setData 序列化传输；对照 Vue 的组件树内通信，更能体会框架帮你封装掉了什么。
- **双栈对照**（React 视角）：[React 状态管理（Redux/Zustand）](#/t/s3-react-state) —— React 父子通信同样靠 props（传回调函数当"emit"）；跨层共享没有 provide/inject 这样的内置方案，惯用 Context 或直接上状态库，思路殊途同归。

## 记忆锚点

> 🧠 **口诀**：父子 props 下 emit 上，跨层 provide 注
>
> 🃏 **复习卡片**
> **问**：跨多层组件传递数据有哪些方案？
> **答**：祖先用 provide/inject 注入（适合组件库/主题）；全局共享用 Pinia；也可用事件总线（慎用难追踪）；props 逐层透传仅在层级浅时可接受。
