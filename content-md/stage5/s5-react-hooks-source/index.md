---
id: s5-react-hooks-source
title: React Hooks 链表实现源码导读
stage: 5
deps: [s5-mini-react-fiber, s3-react-hooks]
tags: [react, hooks, 源码, 链表]
anchor: Hooks 挂 fiber 链表，顺序错位全盘崩
card_q: 为什么 Hooks 不能写在条件分支里？
card_a: Hooks 按调用顺序存在 fiber 的链表上，更新时按同样顺序逐位匹配；条件调用导致链表错位，取到错误的 hook 状态引发错乱。
related: [s3-react-state, s3-vue-composition]
---

# React Hooks 链表实现源码导读

## 小白讲解

阶段 3 我们天天用 `useState`：一行代码，函数组件就有了"记性"。但你有没有想过一个怪问题——**组件函数每次渲染都从头到尾重跑一遍，里面的局部变量理应全部归零，为什么 `useState` 返回的值能一直接续上一次的？** 这一页我们就钻进 React 源码（主要是 `ReactFiberHooks.js` 这个文件）把这件事看穿，并顺手解开那条著名规则："Hooks 只能在顶层调用"。

### 一切的前提：函数组件会重跑，状态必须存在函数外面

先想清楚矛盾在哪。组件函数体内的普通变量，每次执行都是新的，执行完就被回收。`useState` 想保留值，只有一条路：**把状态存在函数体外面、且和"这一次渲染的这个组件"绑定的地方**。绑到哪？答案是上一页讲的 **fiber 节点**——React 给每个组件实例都建了一个 fiber 对象（描述该组件的工作单元），组件函数本身挂在 `fiber.type` 上。 fiber 对象生命周期和组件一致，重跑多少次它都在，状态自然存它身上。

### 核心数据结构：fiber.memoizedState 是一条 hook 链表

真实的存储结构很简单，简单到会让你惊讶：`fiber.memoizedState` 指向一个**单向链表**（一环扣一环的结构，每环记着下一环的位置），链表上每个节点叫一个 **hook 对象**，大致长这样：

```js
{ memoizedState: 当前值, queue: 更新队列, next: 下一个 hook }
```

你在组件里每写一次 `useState`（或任何 hook），就往这条链表上追加/读取一个节点。**第一个 useState 是 1 号节点，第二个是 2 号节点——节点不认识变量名，只按调用顺序排座次。** 组件第一次渲染（mount，挂载帧）时按顺序逐个"建节点接入链表"；之后每次更新（update 帧）时，React 拿一个游标从链表头出发，**第 N 次调用 useState 就走到第 N 个节点**，读出它存的值，再把游标移到下一环。

<figure>
  <svg width="100%" viewBox="0 0 560 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="hook 链表两次渲染按序对齐示意图">
    <defs>
      <marker id="ar2" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0,0 L7,3 L0,6" fill="#475569"/></marker>
    </defs>
    <rect x="20" y="40" width="90" height="60" rx="8" fill="#e0e7ff" stroke="#6366f1" stroke-width="1.5"/>
    <text x="65" y="66" font-size="12" text-anchor="middle" fill="#3730a3">fiber</text>
    <text x="65" y="86" font-size="10" text-anchor="middle" fill="#64748b">memoizedState ↓</text>
    <rect x="150" y="30" width="130" height="38" rx="7" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="215" y="48" font-size="11" text-anchor="middle" fill="#166534">hook1 useState</text>
    <text x="215" y="62" font-size="10" text-anchor="middle" fill="#4d7c0f">count = 0</text>
    <line x1="110" y1="60" x2="146" y2="52" stroke="#475569" stroke-width="1.5" marker-end="url(#ar2)"/>
    <rect x="320" y="30" width="130" height="38" rx="7" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="385" y="48" font-size="11" text-anchor="middle" fill="#166534">hook2 useState</text>
    <text x="385" y="62" font-size="10" text-anchor="middle" fill="#4d7c0f">name = "计数器"</text>
    <line x1="280" y1="49" x2="316" y2="49" stroke="#475569" stroke-width="1.5" marker-end="url(#ar2)"/>
    <rect x="480" y="30" width="70" height="38" rx="7" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.5"/>
    <text x="515" y="48" font-size="11" text-anchor="middle" fill="#854d0e">hook3</text>
    <text x="515" y="62" font-size="10" text-anchor="middle" fill="#a16207">useEffect</text>
    <line x1="450" y1="49" x2="476" y2="49" stroke="#475569" stroke-width="1.5" marker-end="url(#ar2)"/>
    <text x="20" y="120" font-size="13" font-weight="bold" fill="#334155">mount 帧：按调用顺序建链表 → update 帧：游标从链表头按序取，第 N 个调用对第 N 个节点</text>
    <rect x="150" y="140" width="130" height="38" rx="7" fill="#dbeafe" stroke="#2563eb" stroke-width="1.5"/>
    <text x="215" y="158" font-size="11" text-anchor="middle" fill="#1e40af">游标 ①→②→③</text>
    <text x="215" y="172" font-size="10" text-anchor="middle" fill="#64748b">两个 useState 各就各位</text>
    <rect x="150" y="210" width="400" height="66" rx="7" fill="#fee2e2" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="6 4"/>
    <text x="350" y="234" font-size="12" text-anchor="middle" fill="#991b1b">若把 useState 写进 if：某次更新少调一个 → 游标对不上节点</text>
    <text x="350" y="256" font-size="12" text-anchor="middle" fill="#991b1b">→ 读到别人的状态，或直接抛错 Rendered fewer hooks…</text>
    <text x="20" y="290" font-size="11" fill="#64748b">链表节点的座次 = 代码书写顺序，React 不认识变量名，只认"第几个"</text>
  </svg>
  <figcaption>hook 链表挂在 fiber.memoizedState 上：mount 建链，update 按序取槽；条件分支会让游标与节点错位。</figcaption>
</figure>

### 两套 dispatcher：mountState 与 updateState 是两副面孔

源码里其实有两套 hook 实现：**mountState**（首帧用，负责建链表节点、生成 setState）和 **updateState**（更新帧用，负责沿链表取值）。React 内部用一个全局的 `dispatcher`（分发器，指向当前生效的那套实现）切换：渲染前如果是首帧就把 dispatcher 指向 mount 版，更新帧指向 update 版。所以你在代码里调的永远是同一个 `useState` 名字，背后却是"建座位"和"找座位"两套动作。dispatcher 一旦用错时机（比如你在渲染期之外调 hook），React 会直接抛 "Invalid hook call"——因为此时 dispatcher 可能根本没对准你的 fiber。

### useState 的"双槽位"：current 与 workInProgress 各存一份

还记得上一页的**双缓冲**吗？屏幕上是 current 树，后台正在算的是 workInProgress 树。hook 也跟着 fiber 走：同一个组件在两棵树上各有一条 hook 链表，**同位置的 hook 互为 alternate（配对）**——这就像每个 hook 有一对"双槽位"。更新时，React 把 current 链表上旧 hook 的值克隆到 workInProgress 的新 hook 上，再叠加这一轮收到的更新，所以旧值永远还在 current 上、随时可以回退（这也是并发特性敢"算了但不用"的底气）。我们下面的参考实现为了聚焦"顺序"这根主线，把双槽位简化成了单链表，但链表对齐的机制一模一样。

### 为什么不能写在 if 里：把崩溃现场推给你看

现在规则不言自明：**链表是按"第几个"对齐的，条件分支让"第几个"变得不确定**。首帧 if 成立调了 3 个 hook，更新帧 if 不成立只调 2 个——游标走到 2 号节点就停了，第 3 个节点成了"幽灵"；反过来若 if 在更新帧多调一个，游标会踩到 `null`。React 检测到后直接报错：`Rendered more hooks than during the previous render` 或 `Rendered fewer hooks than expected`。就算数量碰巧一样，**只要顺序变了也会错位**——比如两个分支分别先调 A 后调 B，React 会把 A 的值发给 B。这就是官方规则"只在函数最顶层调用"的全部原因：它不是代码洁癖，是链表对齐的硬约束。

### 常见误区

- **误区一：状态存在 useState 的参数里。** 初始值只在 mount 帧用一次（给链表节点上户口），更新帧传什么初始值都会被忽略。
- **误区二：自定义 Hook 会共享状态。** 每个组件调用自定义 Hook，都是在**自己的** fiber 链表上建自己的节点，互不相干——共享的只有逻辑，不是数据。
- **误区三：只要总数量一样就没事。** 不行，顺序与数量必须逐次完全一致，React 只按序号配对。

## 生活类比

**类比一：超市寄存柜。** 进门时服务台按顺序给你编号：1 号柜放背包、2 号柜放雨伞（mount 建链表）。下次再来，服务台不看你穿什么、说了什么，**直接从 1 号柜开始按编号问下去**（update 按序取槽）。如果某次你说"今天没带伞，跳过 2 号"（条件分支少调一个 hook），从 3 号柜开始的所有东西都顶错了格——服务台（React）宁可报警拒绝服务（抛错），也不愿拿错你的东西。

**类比二：体检中心的固定流程单。** 体检单上印死顺序：抽血 → B 超 → 心电图，你每层楼都必须按单子走。某天你想"人少，先做心电图再抽血"，结果心电图室按单子把抽血报告贴到了你名下——因为每个房间只认"你是这一趟的第几项"，不认项目名。hook 链表就是这张流程单，渲染就是走一遍流程；想改顺序？可以，但每一趟都得改得完全一样。

## 交互动画

下面的步骤播放器把"链表对齐"拆成了四幕：先点「下一步」看 mount 帧怎么按调用顺序建链表；再看 update 帧游标如何逐位对齐、各回各家；然后看把 useState 写进 if 之后，某次更新少调一个 hook 的场景；最后一幕是 React 检测到错位直接抛错。请重点观察第二幕和第四幕中"游标位置"与"节点序号"的对应关系。

::anim steps-player
```json
{"steps": [{"title": "第 1 幕：mount 建链表", "html": "首帧渲染 Counter：<code>useState(count)</code> 建 1 号节点，<code>useState(name)</code> 建 2 号节点，依次接在 fiber.memoizedState 链表上", "note": "链表顺序 = 代码书写顺序，初始值只在这一帧生效"}, {"title": "第 2 幕：update 按序取槽", "html": "更新帧游标回到链表头：第 1 个 useState 取 1 号节点读 count，第 2 个取 2 号节点读 name —— 各回各家", "note": "不建新节点，只按位读取；变量名不参与匹配"}, {"title": "第 3 幕：把 useState 写进 if", "html": "某次更新 if 不成立，第 2 个 useState 没被调用，游标只走到 1 号节点", "note": "链表还是 2 个节点，但对齐动作少了一步"}, {"title": "第 4 幕：错位崩溃", "html": "组件取到错误槽位；React 检测后抛出 <code>Rendered fewer hooks than expected</code>", "note": "这就是『Hooks 必须在顶层调用』规则的由来"}]}
```

## 动手检验

学完就练，三道小题检验你是否真懂"按调用顺序对齐"这条铁律（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[mini-React 简化 Fiber reconcile](#/t/s5-mini-react-fiber) 与 [React Hooks 体系](#/t/s3-react-hooks) —— 先知道 fiber 是组件的“存档位”，hook 链表才有地方挂；使用层的规则（依赖数组、自定义 Hook）都在，本页负责回答“为什么”。
- **后置知识**：[框架双栈高频面试题精讲](#/t/s8-interview-frameworks) —— "为什么 Hooks 不能写在 if 里"是框架原理题的常客，学完本页你能答出链表错位这一层。
- **横向联系**（跨阶段）：[Vue3 组合式 API](#/t/s3-vue-composition) —— 同样是"函数里保存组件状态"，Vue 靠闭包作用域在 setup 执行时捕获变量，React 靠 fiber 上的 hook 链表按序对齐，双栈机制对照记忆更牢。

## 记忆锚点

> 🧠 **口诀**：Hooks 挂 fiber 链表，顺序错位全盘崩
>
> 🃏 **复习卡片**
> **问**：为什么 Hooks 不能写在条件分支里？
> **答**：Hooks 按调用顺序存在 fiber 的链表上，更新时按同样顺序逐位匹配；条件调用导致链表错位，取到错误的 hook 状态引发错乱。

## 参考实现

下面是 `ReactFiberHooks` 的可运行迷你复刻（教学简化点：① hook 节点只保留 `memoizedState/next`，省略更新队列 queue；② 双槽位简化为单链表，只保留"按序对齐"这条主线）。它在 Node 里跑通两件事：同一组件函数连续重渲染时 useState 各槽位取值正确；把 useState 写进 if 后，更新帧直接复现 React 的报错。

```js
// ===== mini-hooks：useState 的链表槽位实现（教学简化版）=====
let fiber = null      // 模拟"组件 fiber"，只关心 memoizedState（hook 链表头）
let cursor = null     // 渲染游标：刚取过的 hook；取下一个 = cursor.next
let isMount = true    // 首帧 true → 建链表；之后 → 按序取槽（真实源码用两套 dispatcher）
let Component = null  // 当前渲染的组件函数（真实 React 存在 fiber.type 上）

function useState(initial) {
  let hook
  if (isMount) {
    // mount：按调用顺序追加到链表尾 —— 第 N 个 useState 就是第 N 个节点
    hook = { memoizedState: initial, next: null }
    if (!fiber.memoizedState) fiber.memoizedState = hook
    else {
      let tail = fiber.memoizedState
      while (tail.next) tail = tail.next
      tail.next = hook
    }
  } else {
    // update：绝不追加！严格按上次的调用顺序取下一个槽位
    hook = cursor === null ? fiber.memoizedState : cursor.next
    if (!hook) throw new Error('Rendered more hooks than during the previous render')
  }
  cursor = hook
  const setState = (action) => {   // 相当于源码里的 dispatchSetState（简化）
    hook.memoizedState = typeof action === 'function' ? action(hook.memoizedState) : action
    rerender()                     // 状态变了 → 触发组件函数重跑
  }
  return [hook.memoizedState, setState]
}

function rerender() {              // 更新帧：游标复位，从链表头按序重新对齐
  cursor = null
  const result = Component()
  if (cursor.next !== null) throw new Error('Rendered fewer hooks than expected')
  return result
}

function render(Comp) {            // 相当于 ReactDOM.render：首帧挂载
  isMount = true
  fiber = { memoizedState: null, type: Comp }
  Component = Comp
  cursor = null
  const result = Comp()
  isMount = false                  // 首帧结束，之后都走 update 分支
  return result
}

// ===== 使用示例：同一组件函数连续调用，useState 每次返回正确槽位 =====
function Counter() {
  const [count, setCount] = useState(0)   // 槽位 1
  const [step, setStep] = useState(1)     // 槽位 2
  console.log(`渲染 Counter → 槽位1(count)=${count}，槽位2(step)=${step}`)
  return { setCount, setStep }
}
const app = render(Counter)              // → 槽位1(count)=0，槽位2(step)=1
app.setCount(5)                          // 只改槽位 1，组件函数自动重跑
// → 槽位1(count)=5，槽位2(step)=1  ← 槽位没串！

// ===== 反面教材：把 hook 写进条件分支 → 链表错位，直接崩 =====
function Bad() {
  const [show, setShow] = useState(true)  // 槽位 1
  if (show) useState('B')                 // 槽位 2 挂在 if 里
  console.log(`渲染 Bad → 槽位1(show)=${show}`)
  return { setShow }
}
const bad = render(Bad)                  // 首帧 show=true：调 2 个 hook，正常
try {
  bad.setShow(false)                     // 更新帧 if 不成立 → 只调 1 个 hook
} catch (e) {
  console.log('💥 链表对不上，React 崩了：' + e.message)
}
// 预期输出：
// 渲染 Counter → 槽位1(count)=0，槽位2(step)=1
// 渲染 Counter → 槽位1(count)=5，槽位2(step)=1
// 渲染 Bad → 槽位1(show)=true
// 渲染 Bad → 槽位1(show)=false
// 💥 链表对不上，React 崩了：Rendered fewer hooks than expected
```

:::derive 从零推导：React Hooks 的链表实现
### 第 1 步：从需求出发——函数组件凭什么有记忆
空白文件第一行之前，先把矛盾写下来：组件函数每次渲染重跑，局部变量归零，但 `useState(0)` 第二次渲染必须返回上次的值。结论只有一个——状态必须存在函数外面、且与"这个组件"绑定的位置。这个位置，就是 fiber 节点。
**为什么这么写**：先把"存到哪"定了，"怎么存"才有约束条件：这个存储必须经得起任意次数的重跑。
### 第 2 步：最笨方案——一个全局变量
```js
let state
function useState(initial) {
  state = state ?? initial
  const setState = (v) => { state = v; render() }
  return [state, setState]
}
```
一个 useState 时它居然能用！但写第二个 `useState` 立刻穿帮：两个调用读写同一个 `state`，互相覆盖。
**为什么这么写**：先用一槽版暴露"多槽"需求，才知道接下来要解决的是"多个状态如何各自占位、互不干扰"。
### 第 3 步：多槽位——引入链表
给每个 useState 分一个节点，节点里存值、再记着下一个节点：`{ memoizedState, next }`。为什么用链表不用数组？因为渲染是逐个调用 useState 的流式过程，链表"边遍历边消费"最贴合；而且 fiber 体系里本来就到处是链表，风格统一。
**为什么这么写**：节点只靠 next 指针串联，增删不用搬动其他元素，也天然表达了"顺序"这个核心语义。
### 第 4 步：挂到 fiber 上——memoizedState 链表头
把链表头挂在 `fiber.memoizedState` 上，再配一个渲染期游标 `cursor`：mount 时新节点追加到链表尾，每次渲染开始游标归零。
**为什么这么写**：状态的生命周期必须跟组件走（fiber 不会在重渲染间被回收），挂在 fiber 上还顺便解决了"多组件不互相串台"——每个 fiber 有自己的一条链。
### 第 5 步：mount 与 update 分道——两套动作
```js
if (isMount) { hook = { memoizedState: initial, next: null }; 接到链表尾 }
else { hook = cursor === null ? fiber.memoizedState : cursor.next }
```
首帧是"建座位"，更新帧是"找座位"——同一个 useState 名字背后是两套逻辑。真实源码把它们拆成 mountState/updateState 两套 dispatcher，渲染前换挡。
**为什么这么写**：两阶段动作差异巨大，硬塞进一个函数会让"对齐"逻辑被建表逻辑淹没；分开设也方便 React 在错误时机调用时立刻识别。
### 第 6 步：亲手制造崩溃——条件分支错位
写一个组件：首帧 if 成立调 2 个 hook，更新帧 if 不成立只调 1 个。跑一下：游标走完 1 号节点就停了，链表上有节点没被消费——真实 React 在这里抛 `Rendered fewer hooks than expected`。再反过来试"更新帧多调一个"，游标踩空，抛 `Rendered more hooks…`。
**为什么这么写**：规则不是背出来的，是撞出来的。亲眼看到错位，"只在顶层调用"就从教条变成了推理结果。
### 第 7 步：对齐真实源码——我们省掉了什么
`ReactFiberHooks.js` 里每个 hook 还有 `queue`（本帧收集的所有 setState 动作，渲染时批量结算，这就是"传函数进 setState"的实现）；双缓冲让同位置 hook 在 current 与 workInProgress 两棵树上各有一份（双槽位，alternate 互指）；setState 还带"急切计算"与优先级（下一页的调度知识）。主线不变：**mount 建链、update 按序取槽、错位即崩**。
**为什么这么写**：queue 解决"一帧多次 setState 谁说了算"，双槽位解决"并发渲染要能回头"，它们都是在主线骨架上做加法——骨架就是你刚跑通的这几行。
:::
