---
id: s3-react-jsx-vdom
title: React JSX 与虚拟 DOM
stage: 3
deps: [s1-js-es6, s1-js-prototype]
tags: [react, jsx, 虚拟dom, diff]
anchor: 同层先比 key 与类型，diff 完成再提交
card_q: 列表渲染为什么需要 key？用 index 会怎样？
card_a: key 帮 diff 算法识别同层节点的身份以复用；用 index 时插入删除会导致后续项 key 错位，引发不必要的更新甚至状态错乱（如输入框内容串位）。
related: [s3-react-hooks, s5-mini-vue-vdom-diff]
---

# React JSX 与虚拟 DOM

> 本文示例基于 React 18+，统一使用函数组件 + Hooks 写法。

## 小白讲解

第一次看 React 代码的人几乎都会愣住：JavaScript 文件里怎么会出现 `<div>` 标签？这一页就解决两个灵魂问题——**你写的"HTML"到底是什么**，以及 **React 为什么不直接去改页面，而是绕一个大弯**。

### 它是什么：JSX 不是 HTML，是函数调用的语法糖

JSX（JavaScript XML）是一种允许你把"类 HTML 标签"直接写进 JS 代码的语法。最关键的一句话：**浏览器根本不认识 JSX**。你写下的标签并不会原样发给浏览器，而是在构建阶段被编译器翻译成普通的函数调用：

```jsx
// 你写的 JSX
const el = <h1 className="title">你好</h1>

// 构建工具（Babel/SWC）翻译后的等价代码
const el = React.createElement('h1', { className: 'title' }, '你好')
```

`createElement`（创建元素）就是个普通函数，调用它返回一个**普通的 JS 对象**，大致长这样：`{ type: 'h1', props: { className: 'title', children: '你好' } }`。所以 JSX 被叫做**语法糖**（syntactic sugar，让代码更好写、更好看的便捷写法，不增加新能力）：标签写法只是让"页面长什么样"一目了然，本质仍然是 JavaScript。这也顺手解释了几个新手必问的"怪规矩"：属性要用 `className` 而不是 `class`（class 是 JS 的保留字）、样式要传对象 `style={{ color: 'red' }}`、标签必须闭合——因为它从头到尾就是代码，不是标记语言。

:::note 术语提示
编译（compile）在这里指构建工具把"人写的高级写法"翻译成"运行环境认识的普通代码"，发生在代码真正运行之前，和你写的逻辑无关。
:::

### 虚拟 DOM：先在 JS 世界里打草稿

上面那个 JS 对象，就是**虚拟 DOM**（Virtual DOM，用 JS 对象描述页面结构的一份"内存草稿"）。为什么需要草稿？因为**直接操作真实 DOM 非常昂贵**：DOM 是浏览器亲自管理的"家底"，对它做一次增删改，可能连带触发样式计算、布局、绘制等一整条流水线的后续工作（细节见[浏览器渲染原理](#/t/s2-browser-render)）。如果每改一条数据就立刻去摸真实 DOM，改 10 个字段就是 10 次昂贵操作。

React 的策略分三步：数据变化时，先在内存里重新生成一棵新的虚拟 DOM 树——纯 JS 对象操作，又快又便宜；然后把新旧两棵树**对比**，算出一份"最小改动清单"；最后只把清单里的改动应用到真实 DOM 上。这个对比过程叫 **diff**（difference，差异比较）。

<figure>
  <svg width="100%" viewBox="0 0 640 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="JSX 编译为虚拟 DOM 再 diff 提交的流程图">
    <defs>
      <marker id="arw1" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
        <path d="M0,0 L8,4 L0,8 Z" fill="#64748b"/>
      </marker>
    </defs>
    <rect x="14" y="52" width="100" height="58" rx="8" fill="#ede9fe" stroke="#7c3aed" stroke-width="1.5"/>
    <text x="64" y="76" font-size="13" text-anchor="middle" fill="#5b21b6">你写的 JSX</text>
    <text x="64" y="96" font-size="11" text-anchor="middle" fill="#6d28d9">&lt;h1&gt;你好&lt;/h1&gt;</text>
    <line x1="114" y1="81" x2="134" y2="81" stroke="#64748b" stroke-width="2" marker-end="url(#arw1)"/>
    <rect x="140" y="52" width="112" height="58" rx="8" fill="#dbeafe" stroke="#2563eb" stroke-width="1.5"/>
    <text x="196" y="76" font-size="13" text-anchor="middle" fill="#1e40af">构建工具编译</text>
    <text x="196" y="96" font-size="11" text-anchor="middle" fill="#1d4ed8">Babel / SWC</text>
    <line x1="252" y1="81" x2="272" y2="81" stroke="#64748b" stroke-width="2" marker-end="url(#arw1)"/>
    <rect x="278" y="52" width="132" height="58" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="344" y="76" font-size="13" text-anchor="middle" fill="#14532d">createElement()</text>
    <text x="344" y="96" font-size="11" text-anchor="middle" fill="#166534">返回普通 JS 对象</text>
    <line x1="410" y1="81" x2="430" y2="81" stroke="#64748b" stroke-width="2" marker-end="url(#arw1)"/>
    <rect x="436" y="52" width="130" height="58" rx="8" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.5"/>
    <text x="501" y="76" font-size="13" text-anchor="middle" fill="#713f12">虚拟 DOM 树</text>
    <text x="501" y="96" font-size="11" text-anchor="middle" fill="#854d0e">JS 对象草稿，改起来便宜</text>
    <line x1="501" y1="110" x2="501" y2="144" stroke="#64748b" stroke-width="2" marker-end="url(#arw1)"/>
    <text x="512" y="132" font-size="11" fill="#64748b">数据变化，重算出新树</text>
    <rect x="436" y="150" width="130" height="58" rx="8" fill="#fee2e2" stroke="#dc2626" stroke-width="1.5"/>
    <text x="501" y="174" font-size="13" text-anchor="middle" fill="#7f1d1d">diff 差异比较</text>
    <text x="501" y="194" font-size="11" text-anchor="middle" fill="#991b1b">新旧两棵树同层对比</text>
    <line x1="436" y1="179" x2="416" y2="179" stroke="#64748b" stroke-width="2" marker-end="url(#arw1)"/>
    <rect x="278" y="150" width="132" height="58" rx="8" fill="#f1f5f9" stroke="#475569" stroke-width="1.5"/>
    <text x="344" y="174" font-size="13" text-anchor="middle" fill="#0f172a">生成最小补丁</text>
    <text x="344" y="194" font-size="11" text-anchor="middle" fill="#334155">只列真正变化的部分</text>
    <line x1="278" y1="179" x2="258" y2="179" stroke="#64748b" stroke-width="2" marker-end="url(#arw1)"/>
    <rect x="120" y="150" width="132" height="58" rx="8" fill="#cffafe" stroke="#0891b2" stroke-width="1.5"/>
    <text x="186" y="174" font-size="13" text-anchor="middle" fill="#164e63">提交到真实 DOM</text>
    <text x="186" y="194" font-size="11" text-anchor="middle" fill="#0e7490">只改动有差异的节点</text>
  </svg>
  <figcaption>一条流水线：JSX 编译成函数调用 → 生成虚拟 DOM → diff 出最小补丁 → 只把差异提交给真实 DOM。</figcaption>
</figure>

### diff 怎么比：同层比较，key 认人

把两棵树彻底比一遍在算法上慢得没法用，React 靠两条工程假设把代价降到接近线性：

1. **只比较同一层**：节点类型不同（比如 div 换成 span）就直接销毁重建，它的整棵子树全部重来，绝不跨层"认亲"。
2. **同层用 key 认人**：key 是开发者给列表项指定的唯一身份号。同层节点的类型和 key 都相同，就复用旧节点、只更新内容；找不到配对的才新建或删除。

这引出了 React 最经典的坑：**用数组下标 index 当 key**。下标不是身份——在头部插入一项后，后面所有项的下标都移了一位，React 按"同 key"错误复用，把旧数据塞给新位置的节点，出现复选框勾选串位、输入框内容残留等问题。key 应该用数据里稳定唯一的字段（如后端返回的 id）。

### 常见误区

- **误区一："有了虚拟 DOM，页面一定更快"。** 不完全对。它多付出了一次树对比的计算，换来的是**可控的最小更新**和跨平台能力（同一套虚拟 DOM 可以渲染成网页节点、也可以渲染成原生控件）。真正的快，来自少碰真实 DOM。
- **误区二："JSX 里有循环和条件语法"。** JSX 本身没有任何模板语法：条件渲染用 JS 的三元表达式、逻辑与，列表渲染用 map——这恰恰再次印证了"它就是 JavaScript"。
- **排查建议**：想亲眼看看编译产物，把一段 JSX 贴进 Babel 官网的在线 REPL，能实时看到它变成了什么函数调用，"语法糖"三个字立刻具象。

## 生活类比

**类比一：装修效果图。** 你不会每冒出一个想法就让工人砸一次墙，而是先在 3D 效果图（虚拟 DOM）上反复调整——改图几乎零成本；定稿后，把"新旧效果图的差异"列成施工单（diff 结果），工人只执行单子上的项目（最小化的真实 DOM 操作）。因为改图便宜，你才敢多试几个方案；因为只按施工单动工，房子不会被翻来覆去折腾。

**类比二：学号与座位号。** 班主任认人不靠座位号（index），因为插班生一来，后排所有人座位号都后移，按座位认人必出错；学号（稳定的 key）才是终身不变的身份。React 的 diff 同理：key 选错了，它就会"张冠李戴"地复用节点——界面不会报错崩溃，而是**悄悄错着**，这比崩溃更难排查。

## 交互动画

下面这个演示器内置了三个 diff 场景。请点击"下一步"逐步推进，观察左右两棵虚拟 DOM 树的比较路径：先比同层节点的类型，再比对 key；绿色代表"复用并打补丁"，红色代表"销毁重建"。重点看第三个场景——列表插入一项时，key 用得对与不对，复用结果天差地别。

::anim vd-diff-viz

## 动手检验

学完就练：三道小题，检验你是否分清了 JSX、虚拟 DOM、diff、key 各自的角色（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[ES6+ 核心新特性](#/t/s1-js-es6) —— JSX 的编译产物里全是箭头函数、解构、展开运算符，先认识这些语法，看"翻译后"的代码才不吃力。
- **前置知识**：[原型链](#/t/s1-js-prototype) —— createElement 返回的对象、组件实例的创建都建立在原型机制上，懂对象是怎么来的，才懂虚拟 DOM 的本质。
- **后置知识**：[React Hooks 体系](#/t/s3-react-hooks) —— 本页解决"页面长什么样、怎么最小化更新"，Hooks 解决"状态怎么存、副作用何时做"，是让组件活起来的下一课。
- **横向联系**（跨阶段）：[mini-Vue 虚拟 DOM 与 diff](#/t/s5-mini-vue-vdom-diff) —— Vue 与 React 的 diff 同源：都采用同层比较 + key 复用策略，亲手实现一遍 diff，能把两个框架的更新机制一次打通。
- **横向联系**（跨阶段·进阶）：[mini-React 简化 Fiber reconcile](#/t/s5-mini-react-fiber) —— 虚拟 DOM 树正是 Fiber 架构的输入，理解 diff 才能看懂"渲染阶段可中断、提交阶段一次性"的设计。

## 记忆锚点

> 🧠 **口诀**：同层先比 key 与类型，diff 完成再提交
>
> 🃏 **复习卡片**
> **问**：列表渲染为什么需要 key？用 index 会怎样？
> **答**：key 帮 diff 算法识别同层节点的身份以复用；用 index 时插入删除会导致后续项 key 错位，引发不必要的更新甚至状态错乱（如输入框内容串位）。
