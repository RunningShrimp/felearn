---
id: s5-handwrite-promise
title: 手写 Promise/A+
stage: 5
deps: [s1-js-event-loop]
tags: [手写, promise, 异步, 源码级]
anchor: 三态一去不回头，then 返回新 Promise
card_q: 手写 Promise 中 then 为什么要返回新的 Promise？
card_a: 为了支持链式调用：then 回调的返回值决定新 Promise 的状态，从而把异步步骤串联起来；同时实现值穿透与错误沿链冒泡到最近的 catch。
related: [s1-js-es6]
---

# 手写 Promise/A+

## 小白讲解

### 要解决什么痛点：回调地狱

想象你要依次做三件事：先读一个文件，再拿文件里的地址去请求接口，最后把结果写进页面。用最原始的回调函数（callback，把"做完之后要做的事"作为参数传给异步函数）来写，就是一层套一层：

```js
readFile(path, (err, data) => {
  request(data.url, (err2, res) => {
    render(res, (err3) => {
      // 缩进越来越深，错误处理重复三遍……
    })
  })
})
```

代码像被拉长的锯齿，改一步要动三层，错误要挨个判——这就是让无数新手崩溃的**回调地狱**。Promise 就是官方给出的解药：把"将来才会有的结果"装进一个凭证对象里，用 `.then()` 平铺地串联步骤。而要真正弄懂它，最好的办法就是亲手写一个。这一页我们就照着 Promises/A+ 规范（社区公认的 Promise 实现标准）从零手写。

### 它是什么：一台三态状态机

Promise 本质上是一台**状态机**（在几个状态之间按规则流转的机器）。它内部只有三个状态：

1. **pending（等待中）**：初始状态，结果还没出来。
2. **fulfilled（已成功）**：调用 `resolve(值)` 后进入，携带成功值。
3. **rejected（已失败）**：调用 `reject(原因)` 后进入，携带失败原因。

关键规则是：**流转只能发生一次，且一去不回头**。pending 可以变成 fulfilled 或 rejected，但变过之后状态和值就永久凝固，再调用 resolve/reject 都无效。`.then()` 做的事，其实是"往这台机器上登记回调"：状态是 fulfilled 就调成功回调，rejected 就调失败回调；如果还在 pending，就先把回调排队，等状态变化时再唤醒。

<figure>
  <svg width="100%" viewBox="0 0 560 270" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Promise 状态机与 then 链示意图">
    <rect x="200" y="24" width="160" height="48" rx="10" fill="#fef9c3" stroke="#ca8a04" stroke-width="2"/>
    <text x="280" y="53" font-size="15" text-anchor="middle" fill="#854d0e">pending 等待中</text>
    <line x1="212" y1="60" x2="120" y2="128" stroke="#dc2626" stroke-width="2" marker-end="url(#ar)"/>
    <text x="118" y="88" font-size="12" fill="#dc2626">reject(原因)</text>
    <line x1="348" y1="60" x2="440" y2="128" stroke="#16a34a" stroke-width="2" marker-end="url(#ar)"/>
    <text x="400" y="88" font-size="12" fill="#16a34a">resolve(值)</text>
    <rect x="64" y="132" width="150" height="44" rx="10" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
    <text x="139" y="159" font-size="14" text-anchor="middle" fill="#991b1b">rejected 已失败</text>
    <rect x="346" y="132" width="150" height="44" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
    <text x="421" y="159" font-size="14" text-anchor="middle" fill="#166534">fulfilled 已成功</text>
    <text x="280" y="112" font-size="11" text-anchor="middle" fill="#64748b">状态只能单向流转一次，之后永久凝固</text>
    <rect x="40" y="212" width="130" height="36" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="1.5"/>
    <text x="105" y="235" font-size="13" text-anchor="middle" fill="#1d4ed8">p.then(回调1)</text>
    <rect x="215" y="212" width="130" height="36" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="1.5"/>
    <text x="280" y="235" font-size="13" text-anchor="middle" fill="#1d4ed8">.then(回调2)</text>
    <rect x="390" y="212" width="130" height="36" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="1.5"/>
    <text x="455" y="235" font-size="13" text-anchor="middle" fill="#1d4ed8">.then(回调3)</text>
    <line x1="170" y1="230" x2="210" y2="230" stroke="#3b82f6" stroke-width="2" marker-end="url(#ar)"/>
    <line x1="345" y1="230" x2="385" y2="230" stroke="#3b82f6" stroke-width="2" marker-end="url(#ar)"/>
    <text x="280" y="265" font-size="11" text-anchor="middle" fill="#64748b">每个 then 都返回一个全新的 Promise，回调的返回值交给下一环</text>
    <defs>
      <marker id="ar" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
        <path d="M0,0 L8,4 L0,8 z" fill="#475569"/>
      </marker>
    </defs>
  </svg>
  <figcaption>Promise 是一台三态状态机：pending 单向流向 fulfilled/rejected，每个 then 产生新的 Promise 串成链。</figcaption>
</figure>

### 手写要抓住的四个关键点

- **三态不可逆**：resolve/reject 里必须先判断"当前还是 pending 吗"，不是就直接返回。
- **then 返回新 Promise**：这是链式调用的命脉。每个 then 都造一个新 Promise（记作 p2），回调执行的结果决定 p2 的状态——回调正常返回值，p2 就成功；回调抛错，p2 就失败。
- **回调必须异步执行**：规范要求 then 的回调放到微任务（microtask，当前同步代码跑完后立刻执行的队列）里，即使 Promise 已经有结果。我们用 `queueMicrotask` 实现。
- **值穿透与错误冒泡**：then 没传成功回调时，值要原样传给下一环；某环出错，错误要沿着链条一路往后传，直到被最近的 `catch` 接住——而 `catch(fn)` 只是 `then(null, fn)` 的语法糖（等价的简写形式）。

### 常见误区

- **误区一：then 里 `return this` 就能省事。** 不行。返回自身会让回调的返回值没有“新家”，链条上每一环拿到的都是最初的旧值。
- **误区二：resolve 之后还能用 reject 改状态。** 不行，状态凝固后一切修改调用都被忽略。
- **误区三：then 的回调是同步执行的。** 即使是已经成功的 Promise，回调也要排进微任务，这保证了 `.then` 里读到的一定是"已完成"的确定状态。

## 生活类比

**类比一：银行取号票。** 你去银行办业务（一个异步任务），柜员给你一张取号票——这张票就是 Promise。票有三种状态：还在排队是 pending；办完了是 fulfilled，票上写着结果；资料不齐办不了是 rejected，票上写着原因。你可以在票上预先登记"办完后请打这个电话通知我"（then 注册回调）。最关键的是：一张票只能定性一次，一旦"办完了"，它永远不会变回"排队中"，也不可能中途改成"办不了"。

**类比二：奶茶店接力单。** 你点了一杯奶茶（第一步 then），店员做完递给下一个窗口加珍珠（第二个 then），再加封口膜（第三个 then）。每个窗口拿到的是**上一个窗口刚做完的新杯子**，而不是你最初那张小票——这正是"then 返回新 Promise"：回调的产出被装进新凭证继续往下传。中间任何一环做砸了（抛错），后面的正常窗口都不接手，直接流转到"售后服务台"（catch）统一处理。

## 交互动画

下面这台"Promise 状态机"就是我们要手写的东西的可视化版。先点 **resolve** 按钮，观察状态从 pending 流向 fulfilled、then 链从左到右逐环点亮的过程；刷新后再点 **reject**，注意这一次中间的 then 会被跳过、直接亮到最后面的 catch 节点——这就是"错误沿链冒泡"。反复操作几次，记住两条：状态只变一次；每个 then 都是新的一环。

::anim promise-machine
```json
{"chain": ["then：给结果加 1", "then：结果乘以 10", "then：打印最终结果"], "catch": "catch：统一兜底处理错误"}
```

## 动手检验

学完就练，三道小题检验你是否真的吃透了状态机与 then 链的规则（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[异步与事件循环](#/t/s1-js-event-loop) —— 手写 Promise 的回调排队、微任务时机，全部建立在这一页的队列模型上。
- **后置知识**：[JS 与 CSS 高频面试题精讲](#/t/s8-interview-js-css) —— 手写 Promise 是手写题头号常客，学完本页的参考实现即可直接进面试演练。
- **横向联系**（跨阶段）：[Vue3 响应式系统（使用层）](#/t/s3-vue-reactivity) —— Vue 的 nextTick 返回的就是 Promise，其链式异步语义与本页的 then 链同源。

## 记忆锚点

> 🧠 **口诀**：三态一去不回头，then 返回新 Promise
>
> 🃏 **复习卡片**
> **问**：手写 Promise 中 then 为什么要返回新的 Promise？
> **答**：为了支持链式调用：then 回调的返回值决定新 Promise 的状态，从而把异步步骤串联起来；同时实现值穿透与错误沿链冒泡到最近的 catch。

## 参考实现

下面是按 Promises/A+ 核心规则手写的核心实现（约 75 行），包含三态状态机、then 链、值穿透、异步解析与错误冒泡。已知简化：executor 的 resolve 收到 Promise/thenable 不自动展开（A+ 只对 then 回调返回值要求展开）。复制到 Node 里直接运行，末尾注释即预期输出。

```js
// 手写 Promise/A+（核心版）：三态状态机 + then 链 + 值穿透 + 异步解析
class MyPromise {
  constructor(executor) {
    this.state = 'pending'   // 当前状态：pending / fulfilled / rejected
    this.value = undefined   // 成功值或失败原因
    this.callbacks = []      // pending 期间排队的回调 {onFulfilled, onRejected}

    const resolve = (value) => {
      if (this.state !== 'pending') return          // 状态凝固，二次调用无效
      this.state = 'fulfilled'
      this.value = value
      this.callbacks.forEach((c) => c.onFulfilled()) // 唤醒所有排队的回调
    }
    const reject = (reason) => {
      if (this.state !== 'pending') return
      this.state = 'rejected'
      this.value = reason
      this.callbacks.forEach((c) => c.onRejected())
    }
    try { executor(resolve, reject) }               // 执行器同步执行
    catch (e) { reject(e) }                         // 执行器抛错 ≈ reject
  }

  then(onFulfilled, onRejected) {
    // 值穿透：没给回调时，把值/原因原样传给下一个 then
    onFulfilled = typeof onFulfilled === 'function' ? onFulfilled : (v) => v
    onRejected = typeof onRejected === 'function' ? onRejected : (e) => { throw e }
    const p2 = new MyPromise((resolve2, reject2) => {
      const run = (fn) => {
        queueMicrotask(() => {                      // 规范要求：then 回调异步执行
          try {
            const x = fn(this.value)                // 执行回调，拿到返回值 x
            resolvePromise(p2, x, resolve2, reject2) // 用 x 决定 p2 的命运
          } catch (e) { reject2(e) }                // 回调抛错 → p2 失败
        })
      }
      if (this.state === 'fulfilled') run(onFulfilled)
      else if (this.state === 'rejected') run(onRejected)
      else this.callbacks.push({ onFulfilled: () => run(onFulfilled), onRejected: () => run(onRejected) })
    })
    return p2                                       // 返回新 Promise，链式调用靠它
  }

  catch(onRejected) { return this.then(null, onRejected) } // 语法糖
}

// 解析 then 回调的返回值 x（规范 2.3 节核心）
function resolvePromise(p2, x, resolve2, reject2) {
  if (x === p2) return reject2(new TypeError('不能返回自身，会造成循环引用')) // 2.3.1
  if (x instanceof MyPromise) return x.then(resolve2, reject2)               // 2.3.2 采纳 x
  if (x !== null && (typeof x === 'object' || typeof x === 'function')) {
    let called = false                              // 只允许调用一次
    try {
      const then = x.then
      if (typeof then === 'function') {             // 2.3.3 x 是 thenable
        then.call(x,
          (y) => { if (!called) { called = true; resolvePromise(p2, y, resolve2, reject2) } },
          (r) => { if (!called) { called = true; reject2(r) } })
      } else resolve2(x)                            // 普通对象：直接成功
    } catch (e) { if (!called) { called = true; reject2(e) } }
    return
  }
  resolve2(x)                                       // 2.3.4 基本值：直接成功
}

/* ===== 使用示例与预期输出 ===== */
// 1) 异步 + 链式：100ms 后输出 1 → 20
new MyPromise((resolve) => setTimeout(() => resolve(1), 100))
  .then((v) => { console.log(v); return v + 1 })            // 打印 1
  .then((v) => new MyPromise((r) => setTimeout(() => r(v * 10), 50)))
  .then((v) => console.log(v))                              // 打印 20

// 2) 错误沿链冒泡到最近的 catch
new MyPromise((resolve, reject) => reject(new Error('boom')))
  .then((v) => console.log('不会执行：', v))
  .catch((e) => console.log('捕获：', e.message))            // 打印 捕获： boom

// 3) 值穿透：中间的 then 没给成功回调，值原样穿过
new MyPromise((r) => r(7)).then().then((v) => console.log('穿透：', v)) // 打印 穿透： 7

// 4) 状态凝固：resolve 之后 reject 无效
new MyPromise((resolve, reject) => { resolve('定'); reject(new Error('无效')) })
  .then((v) => console.log('凝固：', v))                     // 打印 凝固： 定
```

:::derive 从零推导：手写 Promise/A+

### 第 1 步：先定状态机的骨架——构造函数与两个触发器

面对空白文件，第一件事不是写 then，而是回答"Promise 里到底存什么"。答案：一个状态、一个值、以及将来要执行的回调。于是先搭出构造函数，定义 `resolve` 和 `reject` 两个只能由执行器（executor，new Promise 时传入的那个函数）调用的触发器，并约定执行器抛错等价于 reject。

```js
class MyPromise {
  constructor(executor) {
    this.state = 'pending'
    this.value = undefined
    const resolve = (value) => { this.state = 'fulfilled'; this.value = value }
    const reject = (reason) => { this.state = 'rejected'; this.value = reason }
    executor(resolve, reject)
  }
}
```

**为什么这么写**：状态机是一切行为的根。先让"状态 + 值"能被改变，后面的 then 才有东西可依据；执行器同步执行是原生 Promise 的行为，照抄它。

### 第 2 步：堵住漏洞——三态一去不回头

现在 `resolve` 可以被反复调用，后一次会覆盖前一次，这违反规范。给两个触发器开头都加一道闸门：状态不是 pending 就直接 return。

```js
const resolve = (value) => {
  if (this.state !== 'pending') return
  this.state = 'fulfilled'; this.value = value
}
```

**为什么这么写**：真实世界里结果只有一个——"办成了"就不能再变"办砸了"。这道闸门就是口诀"三态一去不回头"的代码形态，也是无数面试官最爱追问的第一处细节。

### 第 3 步：让 then 在"还没出结果"时也能用——回调排队

如果只在状态变化后才调用 then，那 `setTimeout` 里的 resolve 就永远等不到回调。所以需要一个 `callbacks` 数组：then 进来时如果还在 pending，就把回调塞进数组；resolve/reject 触发时遍历数组，把排队的回调全部唤醒。

```js
this.callbacks = []
const resolve = (value) => {
  if (this.state !== 'pending') return
  this.state = 'fulfilled'; this.value = value
  this.callbacks.forEach((c) => c.onFulfilled())
}
then(onFulfilled, onRejected) {
  if (this.state === 'pending') {
    this.callbacks.push({ onFulfilled, onRejected })
  } else if (this.state === 'fulfilled') onFulfilled(this.value)
  else onRejected(this.value)
}
```

**为什么这么写**：异步的本质就是"结果未定时先预订，出结果后按序兑现"。队列保证了先注册的先执行，顺序可预期。

### 第 4 步：then 必须返回新 Promise——链式调用的命脉

现在还无法 `p.then(f1).then(f2)`，因为 then 什么也不返回。核心动作：把 then 改造成**在内部 new 一个新 Promise（p2）并返回它**，回调的返回值通过 p2 的 resolve 交给下一环。

```js
then(onFulfilled, onRejected) {
  const p2 = new MyPromise((resolve2, reject2) => {
    const run = (fn) => {
      try {
        const x = fn(this.value)     // 执行回调，拿到返回值 x
        resolve2(x)                  // x 成为 p2 的成功值
      } catch (e) { reject2(e) }     // 回调抛错 → p2 失败
    }
    /* 三种时机的调度同上一步 */
  })
  return p2
}
```

**为什么这么写**：`f1` 的产出必须成为 `f2` 的输入，链条才有意义；把产出交给"新造的 p2"而不是改自己，既保留了自身的状态凝固性，又天然支持无限续链。这一步正是卡片问题"then 为什么要返回新 Promise"的答案所在。

### 第 5 步：回调异步执行 + 值穿透

规范要求 then 的回调放进微任务，即使状态已定；同时，当调用方没传成功回调时（如 `.then()` 空着），值要原样穿过。做法：用 `queueMicrotask` 包住 run；用默认函数补齐缺失的回调——成功缺省为 `v => v`，失败缺省为 `e => { throw e }`。

```js
onFulfilled = typeof onFulfilled === 'function' ? onFulfilled : (v) => v
onRejected = typeof onRejected === 'function' ? onRejected : (e) => { throw e }
const run = (fn) => queueMicrotask(() => { /* 执行并交接 */ })
```

**为什么这么写**：异步执行保证了回调执行时状态一定已凝固、时序与原生一致；默认的 `v => v` 让值像穿过透明管道一样原样落到下一环，`e => { throw e }` 则让错误继续往后飞，两者合起来就是"穿透"。

### 第 6 步：resolvePromise——返回值 x 的四种去向

第 4 步里我们直接 `resolve2(x)`，但 x 可能是任何东西：如果 x 又是一个 Promise，p2 应该等 x 定型而不是把整个对象当值；如果 x 恰好是 p2 自己，那就是循环引用，必须判死。于是抽出 `resolvePromise(p2, x, resolve2, reject2)`，按规范 2.3 节依次判断：x === p2 → TypeError；x 是 MyPromise → 采纳它；x 是带 then 方法的对象（thenable，形似 Promise 的鸭子类型）→ 只调用一次它的 then；否则按普通值直接成功。

```js
if (x === p2) return reject2(new TypeError('循环引用'))
if (x instanceof MyPromise) return x.then(resolve2, reject2)
/* 剩下：thenable 与普通值 */
```

**为什么这么写**：链式调用的强大之处在于"then 里可以再返回一个异步任务，链条会自动等它"——这正是靠这一步的分支判断实现的；`called` 标记则防止 thenable 的两个回调都被调用造成二次定型。

### 第 7 步：补上 catch，组装验证

最后加一行语法糖 `catch(fn) { return this.then(null, fn) }`，把参考实现整体抄进 Node 运行四个用例：异步链式输出 1、20，错误冒泡被 catch 捕获，空 then 值穿透，resolve 后 reject 被忽略——与预期注释完全一致，手写完成。

**为什么这么写**：错误冒泡不需要单独机制——每一环的 `e => { throw e }` 缺省回调会把错误不断抛给下一环，直到遇到真正的 onRejected，这就是"最近的 catch 兜底"的全部秘密。先跑通用例再谈扩展（all/race/finally），是手写类知识点最稳的收尾节奏。

:::
