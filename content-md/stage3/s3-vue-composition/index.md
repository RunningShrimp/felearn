---
id: s3-vue-composition
title: Vue3 组合式 API
stage: 3
deps: [s1-js-es6, s1-js-this]
tags: [vue, 组合式api, setup, ref]
anchor: setup 打头阵，ref 解包响应跟
card_q: ref 和 reactive 怎么选？
card_a: ref 可包装基本类型且整体替换赋值方便，模板自动解包；reactive 适合对象集合但要警惕解构后失去响应式；组合式函数对外推荐统一用 ref。
related: [s3-vue-reactivity, s1-js-this, s2-ts-generics]
---

# Vue3 组合式 API

## 小白讲解

### 先看没有框架的日子：改个字都要"亲手搬 DOM"

假设没有 Vue 这类**前端框架**（帮你把"数据"和"页面"自动绑定在一起的工具库），你要做一个"点击按钮，数字加一"的小功能，得全程亲手操作页面：先用 `document.querySelector` 找到按钮和数字节点，再给按钮挂事件监听，最后手动把新数字写进 `innerText`。功能少还好，功能一多，"哪块数据对应哪块页面"全靠脑子记，漏改一处就是 bug，而且代码没法优雅地拆分复用。

框架把分工彻底翻转了：你只负责**声明式**地描述"界面长什么样"——比如在模板里写 `{{ count }}`，意思是"这里显示 count 的值"；至于"count 变了之后，去改哪一块 DOM、怎么改"，全部交给框架自动完成。一句话记住本阶段的核心思想：**你负责描述，框架负责动手**。本页就是这条思想的入口。

### 它是什么：同一个功能，换一种组织代码的方式

写 Vue 组件有两种风格。老的**选项式 API（Options API）**按"选项"给代码分类：数据统一放 `data`，方法统一放 `methods`，监听统一放 `watch`。它的问题是"按选项分家"：同一个功能（比如"追踪鼠标坐标"）的数据、更新方法、清理逻辑会被拆到三个选项里。功能一多，读一个功能要在文件里上蹿下跳，想把这段逻辑搬去别的组件，只能整段复制再手工拆开。

Vue3 推出的**组合式 API（Composition API）**换了个思路：不再按选项分类，而是**按功能聚拢**。所有代码写进 `setup` 这个执行入口——实际项目里几乎都写 `<script setup>`，它是 setup 的**语法糖**（编译时自动帮你补上导出变量、注册组件等样板代码，让你写得更短）。同一功能的数据和方法写在一起，想复用就整块搬走，这正是"组合式"三个字的含义。

### 核心三件套：ref、computed、watch

- `ref(初始值)`：把一个普通值包成**响应式引用**（被 Vue "盯梢"的数据，一变化就能通知页面更新）。在脚本里读写要走 `.value`，例如 `count.value++`；在模板里则自动解包，直接写 `{{ count }}`。
- `computed(() => 计算式)`：**计算属性**，由已有数据"派生"出来的新值，自带缓存——依赖的数据没变时，重复读取不会重复计算。
- `watch(数据源, 回调)`：**侦听器**，在数据变化后执行一段逻辑。这类"计算结果之外的操作"（发请求、写缓存、弹提示）有个专门的名字叫**副作用（side effect）**。

### 逻辑复用：组合式函数 useXxx

组合式 API 最大的价值在复用。一段"带响应式数据的完整逻辑"（比如鼠标坐标追踪：坐标数据 + 监听 + 卸载时清理）可以抽成一个 `useMouse()` 函数，哪个组件需要就在里面调用一行——这种函数约定用 `use` 开头命名，叫**组合式函数（composable）**。逻辑从组件里解放出来，变成了可自由拼装的积木。

### 常见误区

- **忘写 `.value`**：在脚本里写 `count = 5` 拿不到响应式更新——若 `count` 声明为 `const`，直接赋值会抛 TypeError（Assignment to constant variable）；若声明为 `let` 则静默把变量改指向一个普通数字。两种情况页面都不会更新，正解都是 `count.value = 5`。
- **还在找 this**：`<script setup>` 里干脆没有 `this`。回想 [this 的指向规则](#/t/s1-js-this)——普通函数的 this 由调用方式决定，是出了名的坑；组合式 API 直接绕开它，变量声明在哪就在哪用。
- **reactive 一解构就失效**：`reactive` 包的对象一旦解构，属性就失去响应式，这个坑留到下一页展开。

<figure>
  <svg width="100%" viewBox="0 0 620 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="选项式按选项分家 vs 组合式按功能聚拢">
    <defs>
      <marker id="arrow1" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0,0 L7,3 L0,6 Z" fill="#64748b"/></marker>
    </defs>
    <text x="150" y="26" font-size="15" text-anchor="middle" fill="#334155" font-weight="bold">选项式 API：按选项分家</text>
    <rect x="30" y="44" width="240" height="54" rx="6" fill="#fee2e2" stroke="#ef4444"/>
    <text x="42" y="66" font-size="13" fill="#991b1b">data：count、x、y、msg …</text>
    <text x="42" y="86" font-size="11" fill="#b91c1c">功能 A 和 B 的数据混在一起</text>
    <rect x="30" y="106" width="240" height="54" rx="6" fill="#fef9c3" stroke="#eab308"/>
    <text x="42" y="128" font-size="13" fill="#854d0e">methods：addA、moveB、clear …</text>
    <text x="42" y="148" font-size="11" fill="#a16207">功能 A 和 B 的方法混在一起</text>
    <rect x="30" y="168" width="240" height="54" rx="6" fill="#dbeafe" stroke="#3b82f6"/>
    <text x="42" y="190" font-size="13" fill="#1e40af">watch：watchA、watchB …</text>
    <text x="42" y="210" font-size="11" fill="#1d4ed8">找齐功能 A 要翻三个选项</text>
    <path d="M270,120 L340,120" stroke="#64748b" stroke-width="2" marker-end="url(#arrow1)"/>
    <text x="150" y="246" font-size="12" text-anchor="middle" fill="#64748b">同一功能（红/黄/蓝）被拆散到各选项</text>
    <text x="475" y="26" font-size="15" text-anchor="middle" fill="#334155" font-weight="bold">组合式 API：按功能聚拢</text>
    <rect x="355" y="44" width="240" height="84" rx="6" fill="#dcfce7" stroke="#16a34a"/>
    <text x="367" y="68" font-size="13" fill="#166534">功能 A（一整块）</text>
    <text x="367" y="88" font-size="12" fill="#15803d">const count = ref(0)</text>
    <text x="367" y="106" font-size="12" fill="#15803d">function add() { count.value++ }</text>
    <rect x="355" y="138" width="240" height="84" rx="6" fill="#e0e7ff" stroke="#6366f1"/>
    <text x="367" y="162" font-size="13" fill="#3730a3">功能 B（一整块）→ 抽成 useMouse()</text>
    <text x="367" y="182" font-size="12" fill="#4338ca">const { x, y } = useMouse()</text>
    <text x="367" y="200" font-size="12" fill="#4338ca">任何组件一行引入即可复用</text>
    <text x="475" y="246" font-size="12" text-anchor="middle" fill="#64748b">同色系代码住在一起，整块可搬走</text>
  </svg>
  <figcaption>选项式按"选项类别"存放代码，组合式按"功能"存放代码，后者整块可复用。</figcaption>
</figure>

## 生活类比

**类比一：衣柜 vs 旅行收纳袋。** 选项式 API 像一个"按衣物种类"收纳的衣柜：上衣区、裤子区、鞋区各一层。周末去郊游，你得从三层各抽几件凑齐"一套郊游装备"，抽漏一件就出洋相。组合式 API 像旅行收纳袋：把"郊游这一场景"需要的外套、裤子、鞋提前打包成一袋，出发时拎起整袋就走——这就是把一个功能抽成 `useXxx()` 组合式函数的感觉。

**类比二：点菜 vs 自己下厨。** 没有框架时你像在自家厨房掌勺：菜要自己洗（找 DOM）、自己炒（改 DOM）、自己装盘（更新页面），一步不亲自动手就上不了桌。声明式像下馆子点菜：你只管对着菜单报"我要一份红烧肉"（描述界面长什么样），后厨（框架）怎么颠勺、怎么摆盘你不用管，菜自己会端上来（数据变了页面自动更新）。

## 交互动画

下面的步骤播放器演示"一个组件从选项式重构成组合式"的全过程。请按"下一步"逐步观看：先看选项式时代数据、方法、监听分散三处；再逐台看它如何搬进 `<script setup>`，最后一步把整块功能抽成 `useCounter()` 组合式函数——注意观察每一步之后"同一功能的代码"是不是越来越集中。

::anim steps-player
```json
{"steps":[{"title":"出发：选项式写法","html":"<code>data</code> 放 count，<code>methods</code> 放 add，<code>watch</code> 放副作用，同一功能散落三处","note":"找一个功能的全部代码要在文件里跳三次"},{"title":"第 1 步：换成 <script setup>","html":"<code>&lt;script setup&gt;</code> 顶层就是 setup，不再需要 export default 大对象","note":"语法糖：编译时自动补齐样板代码"},{"title":"第 2 步：data → ref","html":"<code>const count = ref(0)</code>，脚本里读写用 <code>count.value</code>，模板里用双大括号插值直接写 count，自动解包","note":"ref 让这个数字被 Vue 盯梢"},{"title":"第 3 步：methods → 普通函数","html":"<code>function add() { count.value++ }</code>，直接写在顶层，不用再挂到 methods 里","note":"函数和它操作的数据终于住在一起"},{"title":"第 4 步：watch 原地搬进来","html":"<code>watch(count, n =&gt; save(n))</code>，紧挨着 count 声明，一眼看完整个功能","note":"副作用也归队了"},{"title":"第 5 步：抽成组合式函数","html":"整块逻辑挪进 <code>useCounter()</code>，组件里一行 <code>const { count, add } = useCounter()</code> 完成复用","note":"功能变成可搬运的积木，这就是组合式 API 的终极形态"}]}
```

## 动手检验

学完就练，三道小题检验你是不是真的会用 ref 与组合式写法（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[ES6+ 核心新特性](#/t/s1-js-es6) 与 [this 的指向规则](#/t/s1-js-this) —— 组合式 API 全程在用解构、箭头函数、模块导入；而它用 setup 绕开了 this 的混乱，先知道 this 有哪些坑，才懂这个设计的妙处。
- **后置知识**：[Vue3 响应式系统（使用层）](#/t/s3-vue-reactivity) —— 本页把 ref 当"能自动更新页面的盒子"用；下一页讲清它何时触发更新、为什么改完数据要 nextTick 才能拿到新 DOM。
- **横向联系**（跨阶段）：[Taro/uni-app 编译原理概览](#/t/s6-taro-uniapp) —— Taro/uni-app 直接复用 Vue 组合式语法实现一套代码多端运行，本页学扎实，跨端开发几乎零成本上手。
- **双栈对照**（React 视角）：[React Hooks 体系](#/t/s3-react-hooks) —— React 的逻辑复用方案是 Hooks；对比记忆：Vue 的 computed 自动追踪依赖，React 的 useMemo 要手写依赖数组；组合式函数基于普通闭包作用域，没有 Hooks 的"不能写在 if 里"限制。

## 记忆锚点

> 🧠 **口诀**：setup 打头阵，ref 解包响应跟
>
> 🃏 **复习卡片**
> **问**：ref 和 reactive 怎么选？
> **答**：ref 可包装基本类型且整体替换赋值方便，模板自动解包；reactive 适合对象集合但要警惕解构后失去响应式；组合式函数对外推荐统一用 ref。
