---
id: s5-mini-react-fiber
title: mini-React 简化 Fiber reconcile
stage: 5
deps: [s3-react-hooks, s1-js-event-loop]
tags: [react, fiber, reconcile, 可中断渲染]
anchor: render 可中断，commit 一气呵成
card_q: Fiber 架构解决了什么问题？
card_a: 老版递归 diff 不可中断、易形成长任务卡死主线程；Fiber 把工作拆成链表化的 fiber 单元，render 阶段可暂停让位高优任务，commit 阶段同步提交保证一致性。
related: [s5-react-scheduler-source, s3-react-jsx-vdom]
---

# mini-React 简化 Fiber reconcile

## 小白讲解

在阶段 3 我们已经会用了：`setState` 一调，页面就更新。但"页面怎么更新"这件事，才是本页的主角。这一页我们亲手写一个**只有几十行、但核心思想与 React 一致的迷你版**，把它跑通，你就不会再觉得 Fiber（纤维，React 内部工作单元的名字）是面试黑话了。

### 先接住阶段 3：一次 setState 到底发生了什么

React 更新界面走的是这样一条流水线：`setState` 触发组件函数重跑 → 生成一棵新的**虚拟 DOM**（用普通 JS 对象描述"界面应该长什么样"的树）→ 和旧树做 **diff**（对比新旧两棵树，找出最小改动）→ 把改动真正应用到页面。前三步全是纯计算，只有最后一步碰真实的页面。这套"算出该改什么"的过程，官方叫 **reconcile（协调）**。

### 为什么需要"可中断渲染"：递归 diff 的死穴

React 15 时代的做法是：拿到新虚拟 DOM 树后，**用一个递归函数一口气遍历完整棵树**。递归有个致命特点——一旦开始就停不下来，函数不返回，主线程就一直被占着。主线程是浏览器里干活的"唯一工人"，它被占满时，用户敲键盘、点按钮产生的事件只能排队。如果这棵树很大，遍历耗时超过 50 毫秒，就形成一个**长任务（long task，阻塞主线程过久的任务）**，表现就是：输入框打字卡、按钮点了没反应。

回忆[异步与事件循环](#/t/s1-js-event-loop)：浏览器大约每 16.6 毫秒刷新一帧，JS 代码、事件处理、页面绘制都要轮流用主线程。递归 diff 相当于工人被一个长活拴住，期间谁也叫不走他。

### Fiber 是什么：把"搬一棵树"拆成"搬一个格子"

Fiber 的思路不是把 diff 写得更快，而是**把"一口气"拆碎**：每处理一个虚拟 DOM 节点前，先把它包装成一个 **fiber 节点**（一个带指针的 JS 对象），所有 fiber 节点用指针串成**链表**（一环扣一环的线性结构，记住当前这一环，就能随时停下、随时续上）。每个 fiber 节点主要有这几个字段：

- `type` / `props`：对应虚拟 DOM 的类型和属性；
- `dom`：干完活生成的（模拟）DOM；
- `child` / `sibling` / `parent`：三个指针，把树"拍扁"成可逐步遍历的链表；
- `alternate`：指向上一次渲染中"对应位置"的旧 fiber，diff 就靠它找到旧节点；
- `effectTag`：干活的结论——`PLACEMENT`（新增）、`UPDATE`（更新）、`DELETION`（删除）。

遍历顺序固定为：**先孩子（child），再兄弟（sibling），没有兄弟就回到父级找"叔叔"**。因为进度只需要一个变量 `nextUnitOfWork`（下一个工作单元）就能记住，所以循环随时可以 break，下帧从它继续——这就是"可中断"的全部秘密。

<figure>
  <svg width="100%" viewBox="0 0 560 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="fiber 链表遍历与两阶段提交示意图">
    <defs>
      <marker id="ar1" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0,0 L7,3 L0,6" fill="#475569"/></marker>
    </defs>
    <text x="20" y="26" font-size="14" font-weight="bold" fill="#334155">workLoop 沿 fiber 链表逐格干活（循环，可随时暂停）</text>
    <rect x="20" y="46" width="88" height="34" rx="7" fill="#e0e7ff" stroke="#6366f1" stroke-width="1.5"/>
    <text x="64" y="68" font-size="12" text-anchor="middle" fill="#3730a3">div fiber ①</text>
    <line x1="108" y1="63" x2="146" y2="63" stroke="#475569" stroke-width="1.5" marker-end="url(#ar1)"/>
    <text x="127" y="55" font-size="10" text-anchor="middle" fill="#64748b">child</text>
    <rect x="148" y="46" width="88" height="34" rx="7" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="192" y="68" font-size="12" text-anchor="middle" fill="#166534">h1 fiber ②</text>
    <line x1="236" y1="63" x2="274" y2="63" stroke="#475569" stroke-width="1.5" marker-end="url(#ar1)"/>
    <text x="255" y="55" font-size="10" text-anchor="middle" fill="#64748b">sibling</text>
    <rect x="276" y="46" width="110" height="34" rx="7" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.5"/>
    <text x="331" y="68" font-size="11" text-anchor="middle" fill="#854d0e">"计数器" TEXT ③</text>
    <path d="M 331 82 C 331 116, 192 116, 192 84" fill="none" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="4 3" marker-end="url(#ar1)"/>
    <text x="262" y="112" font-size="10" text-anchor="middle" fill="#64748b">没兄弟了→回父级，父级也无兄弟→处理父级的兄弟</text>
    <rect x="276" y="120" width="110" height="34" rx="7" fill="#dbeafe" stroke="#2563eb" stroke-width="1.5"/>
    <text x="331" y="142" font-size="11" text-anchor="middle" fill="#1e40af">p fiber ④</text>
    <line x1="386" y1="137" x2="424" y2="137" stroke="#475569" stroke-width="1.5" marker-end="url(#ar1)"/>
    <text x="405" y="128" font-size="10" text-anchor="middle" fill="#64748b">child</text>
    <rect x="426" y="120" width="114" height="34" rx="7" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.5"/>
    <text x="483" y="142" font-size="11" text-anchor="middle" fill="#854d0e">"当前：0" ⑤</text>
    <text x="20" y="196" font-size="14" font-weight="bold" fill="#334155">两阶段架构：算和贴是分开的</text>
    <rect x="20" y="210" width="296" height="34" rx="6" fill="#fee2e2" stroke="#dc2626" stroke-width="1.5"/>
    <text x="168" y="232" font-size="12" text-anchor="middle" fill="#991b1b">render 阶段：逐格 diff，随时可中断让路</text>
    <line x1="316" y1="227" x2="340" y2="227" stroke="#475569" stroke-width="1.5" marker-end="url(#ar1)"/>
    <rect x="342" y="210" width="130" height="34" rx="6" fill="#dbeafe" stroke="#2563eb" stroke-width="1.5"/>
    <text x="407" y="232" font-size="12" text-anchor="middle" fill="#1e40af">commit：同步一口气</text>
    <line x1="472" y1="227" x2="492" y2="227" stroke="#475569" stroke-width="1.5" marker-end="url(#ar1)"/>
    <rect x="494" y="210" width="46" height="34" rx="6" fill="#f1f5f9" stroke="#64748b" stroke-width="1.5"/>
    <text x="517" y="232" font-size="12" text-anchor="middle" fill="#475569">绘制</text>
    <text x="20" y="276" font-size="11" fill="#64748b">alternate 指针把新旧两棵 fiber 树对应起来，diff 靠它找到"上次的我"</text>
  </svg>
  <figcaption>fiber 链表把树"拍扁"成可逐格处理的清单；render 阶段可中断，commit 阶段同步提交。</figcaption>
</figure>

### 两阶段架构：render 可中断，commit 一气呵成

Fiber 把一次更新分成两个阶段。**render 阶段**：沿链表逐格 diff，每格都是纯计算、不碰页面，所以随时可以暂停——真实 React 会在每个时间片（时间的小段）检查"这帧还有没有空闲时间"，没有就把主线程还给浏览器。**commit 阶段**：把 render 阶段收集到的所有 `effectTag` 改动，**同步地、一口气**应用到 DOM。commit 绝不能中断，否则用户会看到"改了一半"的界面。配套的还有**双缓冲（double buffering，游戏术语：后台先画好一整幅，再瞬间切换）**：render 阶段在后台搭一棵新 fiber 树（workInProgress 树），搭完瞬间和屏幕上的 current 树交换。

### 常见误区

- **误区一：Fiber 让渲染变快了。** 不是变快，是"会让路"。总计算量没少，但长任务被切碎，输入响应不再被卡死。
- **误区二：render 阶段能中断，所以 DOM 会更新一半。** 不会。中断只发生在纯计算的 render 阶段，commit 是原子的。
- **误区三：Fiber 取代了虚拟 DOM。** 不是。fiber 是虚拟 DOM 节点的"加强版载体"，多了指针和标记，diff 的输入依然是新旧两棵树。

## 生活类比

**类比一：搬家公司的两种搬法。** 老方法是一个壮汉"从卧室一口气搬到货车"不许任何人打断，中途快递上门、客人来访全都在门口干等。Fiber 方法是先把家当列成一张带顺序的清单（fiber 链表），搬一件划掉一件（`nextUnitOfWork`）；中途门铃响了（用户输入）就先去开门，回来接着划清单。最后把货车开走（commit）这一步绝不半路停车——不然车厢里东西摆一半，路人都看糊涂了。

**类比二：舞台换布景。** 演出进行中要换景，业余做法是当着观众的面边演边拆边搭，观众会看到"半新半旧"的舞台。专业剧团在**后台**（render 阶段，workInProgress 树）把新布景完整搭好，趁着换幕的一瞬间整体推上台（commit 阶段切换 current 树）。后台怎么慢都行、随时可以停，台上那一秒绝不拖泥带水。

## 交互动画

下面的时间轴模拟的就是 Fiber 的"切片让路"：点「逐步播放」，先看 4ms 的"输入响应"凭最高优先级最先执行；然后观察那个 35ms 的"diff 大列表"任务如何被切成几段，每段之间让出主线程，再从剩余量续跑；1 优先级的"埋点上报"排到最后才轮到。看完请留意一个细节——被切片的任务每次都从"上次的进度"继续，这就是 fiber 链表 + 工作单元游标（nextUnitOfWork）的功劳。

::anim scheduler-viz
```json
{"frameMs": 16.6, "tasks": [{"name": "diff 大列表（render 阶段）", "cost": 35, "priority": 2}, {"name": "输入响应", "cost": 4, "priority": 3}, {"name": "埋点上报", "cost": 3, "priority": 1}]}
```

## 动手检验

学完就练，三道小题检验你是否真分清了"render 可中断、commit 不能断"这套架构（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[React Hooks 体系](#/t/s3-react-hooks) 与 [异步与事件循环](#/t/s1-js-event-loop) —— 先会用 useState 触发更新，才知道 fiber 树上承载的正是这些组件与状态；“时间片用完就还主线程”这件事为什么能成立，靠的是宏任务与帧调度的知识。
- **后置知识**：[React 调度机制源码导读](#/t/s5-react-scheduler-source) —— 本页的 workLoop 用同步循环偷了懒，真实 React 怎么切片、怎么排优先级，下一页揭晓。
- **横向联系**（跨阶段）：[React JSX 与虚拟 DOM](#/t/s3-react-jsx-vdom) —— 虚拟 DOM 是 Fiber 的输入，jsx 树到 fiber 链表的转换是理解本页代码的前提（对照 stage3 的使用层与本页的手写层）。

## 记忆锚点

> 🧠 **口诀**：render 可中断，commit 一气呵成
>
> 🃏 **复习卡片**
> **问**：Fiber 架构解决了什么问题？
> **答**：老版递归 diff 不可中断、易形成长任务卡死主线程；Fiber 把工作拆成链表化的 fiber 单元，render 阶段可暂停让位高优任务，commit 阶段同步提交保证一致性。

## 参考实现

下面是一个可在 Node 直接运行的 mini-Fiber：用普通对象模拟 DOM，打印代替真实渲染（教学简化点：① 用同步循环代替真实调度器分片，"可以让出"的位置已用注释标出；② 没有处理函数组件与 lane 优先级）。第 1 次渲染全部新建，第 2 次渲染只有文字变化——注意日志里 fiber 如何被复用。

```js
// ===== mini-fiber：可运行的 Fiber reconcile（教学简化版）=====
function createElement(type, props, ...children) {   // 相当于 JSX 编译后的产物
  return { type, props: { ...props, children: children.map((c) =>
    typeof c === 'object' ? c : { type: 'TEXT', props: { nodeValue: String(c), children: [] } }) } }
}
let wipRoot = null        // 正在构建的"工作中" fiber 树
let currentRoot = null    // 屏幕上正在显示的那棵树（上次 commit 的结果）
let nextUnitOfWork = null // 下一个待处理的 fiber 单元（可中断的关键：进度全在这个变量里）
let deletions = []        // 本次提交要删除的旧节点

function performUnitOfWork(fiber) {  // 处理一个单元：造 dom、diff 孩子、返回下一个单元
  if (!fiber.dom) fiber.dom = { tag: fiber.type, props: { ...fiber.props }, children: [] }
  reconcileChildren(fiber, fiber.props.children)
  if (fiber.child) return fiber.child           // 先孩子
  let f = fiber
  while (f) {                                    // 再兄弟；没有就回父级找叔叔
    if (f.sibling) return f.sibling
    f = f.parent
  }
  return null
}

function reconcileChildren(wipFiber, elements) { // diff：新旧对比，标记 增/改/删
  let oldFiber = wipFiber.alternate && wipFiber.alternate.child
  let prevSibling = null
  for (const el of elements) {
    const sameType = oldFiber && el.type === oldFiber.type
    let newFiber = null
    if (sameType) {   // 类型相同：复用旧 fiber 和旧 dom，只换 props
      newFiber = { type: el.type, props: el.props, dom: oldFiber.dom,
        parent: wipFiber, alternate: oldFiber, effectTag: 'UPDATE' }
      console.log(`  [render 阶段] diff <${el.type}> → UPDATE（复用旧 fiber）`)
    } else {          // 类型不同或新增：新建 fiber
      newFiber = { type: el.type, props: el.props, dom: null,
        parent: wipFiber, alternate: null, effectTag: 'PLACEMENT' }
      console.log(`  [render 阶段] diff <${el.type}> → PLACEMENT（新建 fiber）`)
    }
    if (oldFiber && !sameType) { oldFiber.effectTag = 'DELETION'; deletions.push(oldFiber) }
    if (oldFiber) oldFiber = oldFiber.sibling
    if (prevSibling) prevSibling.sibling = newFiber
    else wipFiber.child = newFiber
    if (newFiber) prevSibling = newFiber
  }
  while (oldFiber) { oldFiber.effectTag = 'DELETION'; deletions.push(oldFiber); oldFiber = oldFiber.sibling }
}

function workLoop() {
  while (nextUnitOfWork) {
    // ★ 可中断点：真实 React 在这里检查时间片，用完就 return 把主线程还给浏览器，
    //   下次空闲从 nextUnitOfWork 继续 —— 递归版 diff 做不到这一点。
    nextUnitOfWork = performUnitOfWork(nextUnitOfWork)
  }
  if (wipRoot) commitRoot()   // 整棵树算完 → commit 阶段一口气提交（绝不中断）
}
function commitRoot() {
  deletions.forEach(commitWork)
  if (wipRoot.child) commitWork(wipRoot.child)
  currentRoot = wipRoot       // 双缓冲交换：刚建好的树变成"屏幕上的树"
  wipRoot = null
  deletions = []
}
function commitWork(fiber) {
  if (!fiber) return
  const parent = fiber.parent.dom
  if (fiber.effectTag === 'PLACEMENT') parent.children.push(fiber.dom)
  else if (fiber.effectTag === 'UPDATE') fiber.dom.props = { ...fiber.props }
  else if (fiber.effectTag === 'DELETION') {
    const i = parent.children.indexOf(fiber.dom)
    if (i > -1) parent.children.splice(i, 1)
    return
  }
  commitWork(fiber.child)
  commitWork(fiber.sibling)
}
function render(element, container) {
  wipRoot = { type: 'ROOT', dom: container, props: { children: [element] }, alternate: currentRoot }
  nextUnitOfWork = wipRoot
  deletions = []
  workLoop()   // 真实 React：交给调度器分片执行；教学版同步跑完
}
function printDom(dom, depth = 0) {
  if (dom.tag === 'TEXT') return console.log('  '.repeat(depth) + `"${dom.props.nodeValue}"`)
  console.log('  '.repeat(depth) + `<${dom.tag}>`)
  dom.children.forEach((c) => printDom(c, depth + 1))
}

// ===== 使用示例：一次渲染 + 一次更新 =====
const root = { tag: 'ROOT', children: [] }
console.log('== 第 1 次渲染（mount，全部是新建）==')
render(createElement('div', { id: 'app' },
  createElement('h1', null, '计数器'),
  createElement('p', null, '当前：0')), root)
printDom(root)
console.log('== 第 2 次渲染（update：只有文字变了，其余复用旧 fiber）==')
render(createElement('div', { id: 'app' },
  createElement('h1', null, '计数器'),
  createElement('p', null, '当前：1')), root)
printDom(root)
// 预期输出：
// 第 1 次：div/h1/p/TEXT 全部 PLACEMENT；打印出 完整树，p 下文本为 "当前：0"
// 第 2 次：div/h1/p/TEXT 全部 UPDATE（复用旧 fiber）；打印树中 p 的文本变为 "当前：1"
```

:::derive 从零推导：mini-React 的 Fiber reconcile
### 第 1 步：先能描述 UI——写 createElement
空白文件第一行不能是 fiber，因为我们连"要渲染什么"都还没表达出来。先写一个 `createElement(type, props, ...children)`，把 `h('div', null, 'hi')` 这样的调用变成普通对象树（文本子节点包成 `{type:'TEXT'}`）。它就是 JSX 编译产物的替身。
**为什么这么写**：Fiber 的一切都建立在"虚拟 DOM 树"这个输入上，先把输入造出来，后面每一步才有东西可处理。
### 第 2 步：最笨的渲染——递归整棵树
```js
function render(el, parentDom) {
  const dom = createDom(el)
  parentDom.appendChild(dom)
  el.props.children.forEach((child) => render(child, dom))
}
```
能跑了，但请盯着它看 10 秒：这两行递归一旦开始就停不下来，`forEach` 不结束，谁都别想插队——这正是 React 15 被吐槽卡顿的根源。
**为什么这么写**：先用最直觉的实现把"渲染"这件事跑通，才能清楚地暴露"不可中断"这个要解决的问题。
### 第 3 步：把树"拍扁"成链表
递归的问题在"函数调用栈替我们记进度"，想可中断，就得自己记进度。给每个节点造一个 fiber 对象，加 `child/sibling/parent` 三个指针：先孩子、再兄弟、回父级。树还是那棵树，但遍历方式从"递归"变成"沿指针走一格"。
**为什么这么写**：链表的优势是"进度只需要一个指针"——走到哪一格，那一格就是现场，随时停、随时续。
### 第 4 步：可暂停的 workLoop
```js
let nextUnitOfWork = null
function workLoop() {
  while (nextUnitOfWork) {
    nextUnitOfWork = performUnitOfWork(nextUnitOfWork)
    // if (该让路了) return   ← 真实 React 在这里检查时间片
  }
}
```
`performUnitOfWork` 每次只处理一个 fiber：造 dom、diff 孩子、返回下一格。循环体越小，中断粒度越细。
**为什么这么写**：把"处理一个节点"变成最小工作单元，中断和续接都发生在格子边界上，界面永远不会看到半成品——因为还没碰 DOM。
### 第 5 步：diff——alternate 找旧我、effectTag 记结论
第二次渲染时怎么和上次比？让每棵新 fiber 带 `alternate` 指向上次同位置的旧 fiber：类型相同就复用旧 dom、标 `UPDATE`；不同就新建、标 `PLACEMENT`；旧的有、新的没有，就标 `DELETION` 塞进 `deletions` 列表。render 阶段只做标记，一个 DOM 都不动。
**为什么这么写**：diff 结论先攒成"副作用清单"，render 才能放心中断——中断只会打断"算"，不会打断"改"。
### 第 6 步：commit 与双缓冲
所有格子处理完，调用 `commitRoot`：按清单把 `PLACEMENT/UPDATE/DELETION` 同步应用到 DOM，然后 `currentRoot = wipRoot`，后台树瞬间转正成屏幕树。这两段代码中间找不到任何"可以让出"的位置——故意的。
**为什么这么写**：DOM 改一半被暂停，用户就会看到脏界面；"render 可中断、commit 同步"合起来才是完整的一致性方案。
### 第 7 步：对齐真实源码——我们还差什么
真实 ReactFiberWorkLoop 里：workLoop 由调度器按时间片驱动（下一页的主题）；fiber 上还有 `lanes` 优先级、函数组件与 hooks 的处理（下一页主角）、副作用先挂 `flags` 再统一收集等。但"链表化 + nextUnitOfWork + 双缓冲 + 两阶段"这四根支柱，与本页 mini 版一一对应。
**为什么这么写**：先手握可运行的最小闭环，再去读源码时，每一层复杂度都能对应回一个你已经理解过的"为什么"。
:::
