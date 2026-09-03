---
id: s1-js-event-loop
title: 异步与事件循环
stage: 1
deps: [s1-js-scope-closure]
tags: [javascript, 事件循环, 宏任务, 微任务, 异步]
anchor: 同步让路微任务，一轮宏任务查一次微队列
card_q: setTimeout(fn,0) 和 Promise.then 谁先执行？
card_a: Promise.then 是微任务，当前同步代码执行完后立即清空微任务队列；setTimeout 是宏任务要等下一轮，所以 then 先执行，即使延时为 0。
related: [s5-handwrite-promise, s3-vue-reactivity]
---

# 异步与事件循环

## 小白讲解

先来做道"预言题"：一段代码里同时有 `console.log`、`setTimeout` 和 `Promise.then`，谁能说出打印顺序？新手靠猜，学完本页的你靠推。这一页讲的就是 JS 最核心的运行机制——**事件循环（event loop，调度"先干谁后干谁"的总指挥）**，它是异步编程、也是后面框架里 nextTick、调度器等地基中的地基。

### 为什么需要异步：JS 是单线程

JS 是**单线程**语言：同一时刻只能干一件事，所有代码排成一队，前面的不干完后面的干等。这对网页是必然选择——JS 要随时修改页面，如果允许两个线程同时改同一个节点，就乱套了。

但单线程有个致命弱点：万一某件事很慢（比如请求服务器数据要 200ms），整个线程就卡死 200ms，页面动都动不了。于是 JS 用**异步（async，先把耗时任务"挂起"，不等它做完就继续往下执行，等它完成后再回来处理结果）**来破局。注意：定时器、网络请求这些能力本身不是 JS 提供的，而是**宿主环境（运行 JS 的外部环境，浏览器或 Node.js）**提供的。

### 同步、异步与调用栈

- **同步任务**：在主线程上排队依次执行的任务，比如普通的 `console.log`；
- **异步任务**：先登记（比如 `setTimeout(fn)` 登记了"时间到了请执行 fn"），条件满足后它的回调函数才进入队列等待执行；
- **调用栈（call stack，记录"正在执行哪个函数"的栈，后进先出）**：JS 执行代码的跑道。函数调用就入栈，执行完就出栈，栈空了说明这一批同步代码跑完了。

### 宏任务与微任务：两种插队特权不同的队伍

异步回调并非排一条队，而是分成两条，特权不同：

- **宏任务（macro task）**：`setTimeout` / `setInterval` 的回调、I/O 回调、UI 事件等，一条一条慢慢来；
- **微任务（micro task）**：`Promise.then` / `catch` / `finally` 的回调、`queueMicrotask` 等，紧跟当前同步代码之后、插队级别更高。

**事件循环一轮的固定流程**是：① 执行完当前所有同步代码（调用栈清空）→ ② 把微任务队列**一次性全部清空** → ③（浏览器可能借机渲染一帧页面）→ ④ 从宏任务队列取**一个**宏任务执行 → ⑤ 执行完再回到第②步，循环往复。

记住这个节奏的关键词：**微任务清空、宏任务轮一个**。

<figure>
  <svg width="100%" viewBox="0 0 560 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="事件循环一轮流程示意">
    <rect x="205" y="20" width="150" height="70" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>
    <text x="280" y="48" font-size="14" text-anchor="middle" fill="#1d4ed8">调用栈</text>
    <text x="280" y="70" font-size="11" text-anchor="middle" fill="#1d4ed8">同步代码逐个执行</text>
    <rect x="30" y="150" width="180" height="80" rx="8" fill="#fef9c3" stroke="#ca8a04" stroke-width="2"/>
    <text x="120" y="180" font-size="14" text-anchor="middle" fill="#854d0e">宏任务队列</text>
    <text x="120" y="202" font-size="11" text-anchor="middle" fill="#854d0e">setTimeout 等</text>
    <text x="120" y="218" font-size="11" text-anchor="middle" fill="#854d0e">每轮只取一个</text>
    <rect x="350" y="150" width="180" height="80" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
    <text x="440" y="180" font-size="14" text-anchor="middle" fill="#166534">微任务队列</text>
    <text x="440" y="202" font-size="11" text-anchor="middle" fill="#166534">Promise.then 等</text>
    <text x="440" y="218" font-size="11" text-anchor="middle" fill="#166534">每轮一次性清空</text>
    <line x1="205" y1="60" x2="140" y2="150" stroke="#64748b" stroke-width="2"/>
    <polygon points="140,150 143,139 152,145" fill="#64748b"/>
    <text x="118" y="105" font-size="11" fill="#64748b">栈空后①先清微任务</text>
    <line x1="420" y1="150" x2="340" y2="90" stroke="#16a34a" stroke-width="2"/>
    <polygon points="340,90 350,92 345,101" fill="#16a34a"/>
    <text x="400" y="110" font-size="11" fill="#166534">②微任务回栈清空</text>
    <line x1="130" y1="150" x2="215" y2="92" stroke="#ca8a04" stroke-width="2"/>
    <polygon points="215,92 210,102 204,94" fill="#ca8a04"/>
    <text x="88" y="128" font-size="11" fill="#854d0e">④再取一个宏任务</text>
    <path d="M 120 230 Q 120 280 280 280 Q 440 280 440 230" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="5 4"/>
    <text x="280" y="272" font-size="11" text-anchor="middle" fill="#64748b">循环往复，直到两个队列都为空</text>
  </svg>
  <figcaption>事件循环一轮：同步代码跑完 → 微任务整队清空 → 取一个宏任务 → 再清微任务，如此往复。</figcaption>
</figure>

### 手推输出题的四步法

面试里这类题只需四步：**① 划线**：把每行代码标成同步 / 宏任务 / 微任务（注意 `setTimeout` 整体登记为宏任务，`Promise.then` 整体登记为微任务，`new Promise(...)` 里立即执行的构造部分仍是同步）；**② 同步先跑**，按顺序打印；**③ 清微任务**，按入队顺序打印；**④ 取一个宏任务**打印。三轮走完，答案就出来了。

### 常见误区

- **误区一：`setTimeout(fn, 0)` 表示 fn 立即执行。** 不是。0 只是"最早可执行时间"，fn 必须等同步代码 + 全部微任务清完、下一轮宏任务轮到它才执行，所以它永远排在微任务后面。
- **误区二：微任务比宏任务"后注册却先执行"不公平。** 公平，两者排队机制不同而已：微任务队每轮全清，宏任务队每轮只出一个，保证页面有机会渲染。
- **误区三：`async/await` 是另一套机制。** 不是，一句话说透：`await` 之后的代码相当于放进 `then` 回调，也就是微任务，完全遵守本页规则。

## 生活类比

**类比一：奶茶店取餐。** 店员只有一个（单线程），一次只能做一杯。到店点单是同步任务，当场做完交给你；小程序下单是异步任务，先记到取餐屏上。取餐屏分两个区：**VIP 微任务区**（Promise 的单）和**普通宏任务区**（setTimeout 的单）。店员每做完手头一杯，先扫一眼 VIP 区——**有的话全部做完**；VIP 区空了才去普通区**取一杯**，做完再回来扫 VIP 区。这样 VIP 单永远不会被后来的普通单压住，普通单也保证有机会被处理。

**类比二：老师改作业。** 当面交的作业当场批改（同步）；作业箱里的先放着（异步）。每批完手头这份，老师先掏出箱里所有"贴了便利贴加急"的（微任务）一次批完，再从箱里抽出一份普通提交的（宏任务）来批。便利贴之所以快，不是因为它插队不讲理，而是它的"批改时机"被规定在每一轮的开始。

## 交互动画

模拟器分三栏：左边是**调用栈**（正在执行的代码），右上、右下分别是**宏任务队列**和**微任务队列**，底部是控制台输出。操作建议：先点「下一步」逐格走——看同步代码逐行入栈、出栈并打印；调用栈一空的瞬间，注意微任务队列被**整批清空**（两条 then 依次执行），而宏任务在原地纹丝不动；再点几下才轮到宏任务出栈。也可以点「自动播放」完整看一遍，最后核对控制台顺序是不是 `1 → 2 → 3a → 3b → 4`——这正是判断题的满分答案。

::anim event-loop-sim
```json
{"program":[{"kind":"sync","label":"console.log('1 同步开始')","out":"1"},{"kind":"macro","label":"setTimeout(() => console.log('4 宏任务'), 0)","out":"4"},{"kind":"micro","label":"Promise.resolve().then(() => console.log('3a 微任务'))","out":"3a"},{"kind":"micro","label":"Promise.resolve().then(() => console.log('3b 微任务'))","out":"3b"},{"kind":"sync","label":"console.log('2 同步结束')","out":"2"}],"speed":1}
```

## 动手检验

学完就练，三道小题检验你是不是能徒手推事件循环（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[作用域与闭包](#/t/s1-js-scope-closure) —— 异步回调被登记后跨越了原代码的执行时机，全靠闭包记住当时的变量；先懂"函数记住出生地"，才懂回调为什么还能用外面的变量。
- **后置知识**：[ES6+ 核心新特性](#/t/s1-js-es6) —— Promise、class 等本页反复出现的角色，正是下一页 ES6 新特性的主角，那里会系统补齐语法细节。
- **横向联系**（跨阶段）：[Vue3 响应式系统](#/t/s3-vue-reactivity) —— Vue 的 nextTick 基于微任务：数据改完，DOM 更新被排进微任务批次，回调能在"同一轮"拿到新 DOM，本质就是本页的清微任务时机。

## 记忆锚点

> 🧠 **口诀**：同步让路微任务，一轮宏任务查一次微队列
>
> 🃏 **复习卡片**
> **问**：setTimeout(fn,0) 和 Promise.then 谁先执行？
> **答**：Promise.then 是微任务，当前同步代码执行完后立即清空微任务队列；setTimeout 是宏任务要等下一轮，所以 then 先执行，即使延时为 0。
