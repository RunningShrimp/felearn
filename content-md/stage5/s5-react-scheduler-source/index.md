---
id: s5-react-scheduler-source
title: React 调度机制源码导读
stage: 5
deps: [s5-mini-react-fiber]
tags: [react, 调度, 时间切片, 优先级]
anchor: 切片让出主线程，高优先级可插队
card_q: React 时间切片为什么用 MessageChannel 而不是 setTimeout？
card_a: setTimeout 有最小 4ms 嵌套延迟且精度差；MessageChannel 宏任务嵌套无延迟、触发时机更早，能在帧空闲尽早让出主线程，实现更细的切片。
related: [s1-js-event-loop, s7-core-web-vitals]
---

# React 调度机制源码导读

## 小白讲解

上一页的 mini-Fiber 里，我们的 `workLoop` 是一个同步 while 循环一口气跑完，注释里留了个"可以让出"的位置。真实 React 里，**决定"什么时候干活、干多久、先干谁的活"的，是一个独立的包：`packages/scheduler`（调度器）**。这一页我们就去这个包里看三样东西：优先级怎么表达（lane 模型）、怎么切时间片、让出主线程后怎么准时回来。（说明：以下基于 React 18 的实现讲解，并做了教学简化；源码细节远比这里丰富，但主干思想不变。）

### 它是什么：渲染工作前的"前台领班"

浏览器的主线程同一时刻只能干一件事：跑 JS、响应输入、绘制画面都要轮流来。React 的 reconcile（上一页讲过的"算出该改哪"）是纯计算大户，如果放任它连续跑几秒，用户输入就会被饿死。调度器（scheduler）的角色就是**领班**：所有渲染更新先到它这里排队，它安排"一次只干 5 毫秒就交还主线程"，并且让"用户正在打字"这类急事优先插队。它和协调器（reconciler）是两个包，靠回调衔接——这也是 React 团队能单独迭代调度器的原因。

### 优先级：lane 模型概览

React 18 用 **lane（车道）模型**表达优先级。本质很朴素：拿一个 31 位的二进制数，**每一位代表一条优先级车道**，1 表示"这个优先级的活要干"。比如 `SyncLane`（同步，最急）是 `0b0001`，`InputContinuousLane`（连续输入，如拖动）位次更低一些，`DefaultLane`（普通更新）再低，`TransitionLane`（`startTransition` 包住的过渡更新）更低，最高位（写得最左）还有 `IdleLane`（空闲才干）。一个组件可能同时挂着好几件事，把几条 lane **按位或（|）合并成一个数字**，就得到这个 fiber 的总优先级集合；挑活时找"最靠右的 1"（最高优先级位）即可。**为什么用二进制位而不用数字大小？** 因为位运算（`|` 合并、`&` 取交集、`& ~` 移除）都是一条 CPU 指令级别的操作，比遍历数组比较快得多，也方便把"一批优先级"打包成一个字段存到 fiber 上。

### 时间切片：5ms 一让

调度器驱动 fiber 工作的循环长这样：`do { 工作一格 } while (workInProgress !== null && !shouldYield())`。`shouldYield()`（该让了吗）里就一句核心判断：**当前时间超过 `deadline`（最后期限）就返回 true**。deadline 在开始这轮工作时定为"现在 + 5 毫秒"——所以每个切片最长 5ms，到点立刻跳出循环，把主线程还给浏览器（让浏览器处理输入、绘制画面），下一轮宏任务再从 `workInProgress`（正在处理的 fiber）继续。这就是上一页 `nextUnitOfWork` 的"官方驱动版"。

<figure>
  <svg width="100%" viewBox="0 0 560 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="时间切片与优先级插队示意图">
    <defs>
      <marker id="ar3" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0,0 L7,3 L0,6" fill="#475569"/></marker>
    </defs>
    <text x="20" y="28" font-size="14" font-weight="bold" fill="#334155">一条时间轴上的调度：切片、让出、插队</text>
    <line x1="20" y1="60" x2="540" y2="60" stroke="#94a3b8" stroke-width="2" marker-end="url(#ar3)"/>
    <text x="528" y="48" font-size="10" fill="#64748b">时间</text>
    <rect x="20" y="76" width="66" height="26" rx="4" fill="#fecaca" stroke="#dc2626"/>
    <text x="53" y="93" font-size="10" text-anchor="middle" fill="#991b1b">过渡渲染 5ms</text>
    <rect x="86" y="76" width="66" height="26" rx="4" fill="#fecaca" stroke="#dc2626"/>
    <text x="119" y="93" font-size="10" text-anchor="middle" fill="#991b1b">过渡渲染 5ms</text>
    <rect x="152" y="76" width="90" height="26" rx="4" fill="#bfdbfe" stroke="#2563eb"/>
    <text x="197" y="93" font-size="10" text-anchor="middle" fill="#1e40af">用户输入（插队）</text>
    <rect x="242" y="76" width="66" height="26" rx="4" fill="#fecaca" stroke="#dc2626"/>
    <text x="275" y="93" font-size="10" text-anchor="middle" fill="#991b1b">过渡渲染续跑</text>
    <rect x="308" y="76" width="60" height="26" rx="4" fill="#e2e8f0" stroke="#64748b"/>
    <text x="338" y="93" font-size="10" text-anchor="middle" fill="#475569">日志上报</text>
    <text x="20" y="132" font-size="11" fill="#64748b">↑ 红色段之间是"让出"的间隙：浏览器在这里处理输入与绘制；急事（蓝）一到立刻插队</text>
    <text x="20" y="170" font-size="14" font-weight="bold" fill="#334155">让出之后靠什么回来：宏任务（MessageChannel）</text>
    <rect x="20" y="184" width="160" height="56" rx="7" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.5"/>
    <text x="100" y="206" font-size="11" text-anchor="middle" fill="#854d0e">时间片用完</text>
    <text x="100" y="224" font-size="10" text-anchor="middle" fill="#a16207">port.postMessage 通知</text>
    <line x1="180" y1="212" x2="240" y2="212" stroke="#475569" stroke-width="1.5" marker-end="url(#ar3)"/>
    <rect x="242" y="184" width="150" height="56" rx="7" fill="#dbeafe" stroke="#2563eb" stroke-width="1.5"/>
    <text x="317" y="206" font-size="11" text-anchor="middle" fill="#1e40af">浏览器有空了</text>
    <text x="317" y="224" font-size="10" text-anchor="middle" fill="#1d4ed8">处理输入/绘制/宏任务队列</text>
    <line x1="392" y1="212" x2="440" y2="212" stroke="#475569" stroke-width="1.5" marker-end="url(#ar3)"/>
    <rect x="442" y="184" width="100" height="56" rx="7" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="492" y="206" font-size="11" text-anchor="middle" fill="#166534">onmessage 触发</text>
    <text x="492" y="224" font-size="10" text-anchor="middle" fill="#15803d">续跑下一切片</text>
    <text x="20" y="278" font-size="11" fill="#64748b">不用 setTimeout：嵌套超过 5 层后最小间隔被钳到 4ms，切片节奏会被拖慢</text>
  </svg>
  <figcaption>切片在帧间隙让出主线程，急事插队；让出后用 MessageChannel 宏任务准时报到，续接上次进度。</figcaption>
</figure>

### 让出之后怎么回来：MessageChannel 宏任务

切片的本质是"把一个大计算拆成一串宏任务"（回忆[异步与事件循环](#/t/s1-js-event-loop)：宏任务之间浏览器才有机会处理输入和绘制）。那用什么定时器发起下一个宏任务？React 选了 **MessageChannel**（一个允许同页面两端互发消息的浏览器 API）：时间片用完就 `port.postMessage`，浏览器忙完当前事务后触发 `onmessage` 回调，继续下一片。为什么不用更出名的 `setTimeout(fn, 0)`？因为规范规定 **setTimeout 嵌套调用超过 5 层后最小间隔被强制钳到 4 毫秒**，切片越密集被拖慢得越明显，精度也不稳；MessageChannel 的消息宏任务没有这个下限，发出去下一轮就能到，让"让出→续跑"的衔接更紧。为什么不用 `Promise.then`（微任务）？微任务在当前宏任务结束后**立刻全部清空**，浏览器连渲染的机会都没有——那等于没让路。

### 饿死问题：过期时间的兜底

急事总插队，慢事会不会永远排不上？会，如果不加保护。调度器给每个任务记了**过期时间（expirationTime）**：优先级越低容忍等待越久，但一旦等待超时，任务被标记为"过期"，直接升到最高档立刻执行——这是防饿死的兜底。（教学简化：React 18 里这套时间逻辑与 lane 位配合演化成了 `eventTime`/`expirationTime` 的位运算组合，思想不变：低优先级 ≠ 永远让路。）

### 常见误区

- **误区一：时间切片是 `requestAnimationFrame` 驱动的。** rAF 只是浏览器绘制前的回调，React 的切片不由它驱动（React 18 的 scheduler 用 MessageChannel 续跑切片，setTimeout 兜底）。
- **误区二：切片让总耗时变短了。** 切片反而增加了让出开销，总时长可能略增——买的是"输入不被卡"，用总时长换交互响应。
- **误区三：所有 setState 都会被切片。** 同步优先级（如离散输入触发的更新）走同步通道不切片；只有可中断的并发更新（如过渡更新）才被切。

## 生活类比

**类比一：只有一个灶眼的大排档。** 老板（主线程）一次只能炒一个菜。今晚有桌客人点了满汉全席（长渲染任务），如果一锅到底，新客人的"加瓶啤酒"（用户输入）要等半小时。领班（调度器）立了规矩：每炒 5 分钟必须停下看看有没有新单；红色加急单（用户输入）一到，立刻放下炒锅先上啤酒，回来接着炒那锅半成品。锅还是那口锅，菜的总火候一点没省，但再没客人因为等太久掀桌子。

**类比二：政务大厅的叫号系统。** 窗口一次只办一单，普通业务（普通优先级）取号排队；VIP 号（用户交互）来了直接插到最前面。为防"窗口被一个超大业务霸占一上午"，规矩是每办 5 分钟必须重新叫号——大厅广播（MessageChannel）一喊，你办完这单就得回队列听候安排；而等了太久的号（过期任务）会被直接升级成 VIP 处理，谁也别想永远排不上。

## 交互动画

下面的时间轴就是一台"调度器模拟器"：点「逐步播放」，看三个任务按优先级排队——4ms 的"输入响应"优先级最高，先执行完；30ms 的"过渡渲染"塞不进一个时间片，被切成一段一段、段与段之间让出主线程；6ms 的"日志上报"优先级最低，排在最后。重点观察两点：切片之间的让出间隙（那正是浏览器处理输入与绘制的时机），以及时间片到期时任务如何"记着剩余量"续接，而不是从头再来。

::anim scheduler-viz
```json
{"frameMs": 16.6, "tasks": [{"name": "输入响应", "cost": 4, "priority": 3}, {"name": "过渡渲染（startTransition）", "cost": 30, "priority": 2}, {"name": "日志上报", "cost": 6, "priority": 1}]}
```

## 动手检验

学完就练，三道小题检验你是否真懂"切片、插队、防饿死"这套机制（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[mini-React 简化 Fiber reconcile](#/t/s5-mini-react-fiber) —— 调度器驱动的那条 fiber 链表和 nextUnitOfWork，都是本页工作的对象。
- **后置知识**：[Core Web Vitals 核心指标](#/t/s7-core-web-vitals) —— 长任务直接拖垮 INP，调度切片正是把"长任务"拆短的工程解法。
- **横向联系**（跨阶段）：[异步与事件循环](#/t/s1-js-event-loop) —— 切片能"让出再回来"，靠的正是宏任务之间浏览器可插入输入与绘制的这一机制（stage1 的地基支撑 stage5 的调度）。

## 记忆锚点

> 🧠 **口诀**：切片让出主线程，高优先级可插队
>
> 🃏 **复习卡片**
> **问**：React 时间切片为什么用 MessageChannel 而不是 setTimeout？
> **答**：setTimeout 有最小 4ms 嵌套延迟且精度差；MessageChannel 宏任务嵌套无延迟、触发时机更早，能在帧空闲尽早让出主线程，实现更细的切片。

## 参考实现

下面是调度器核心思想的可运行模拟（教学简化点，注明与 React 18 源码的差异：① 真实源码用 lane 位掩码表达优先级集合，这里用 0~3 数字；② 真实源码用 MessageChannel 宏任务推进切片，这里手动推进模拟时钟；③ 真实源码有过期时间防饿死，这里用注释说明）。运行后能看到：时间片切分、时间片到期让出、高优任务插队。

```js
// ===== mini-scheduler：优先级 + 时间切片（React 18 思想的教学模拟）=====
const SLICE = 5          // 时间片：单次连续执行最多 5ms（真实 React 也是 5ms）
let now = 0              // 模拟时钟（ms）
const queue = []         // 任务队列：{ name, cost, priority }，priority 3=用户交互 2=普通 1=可推迟

function pushTask(name, cost, priority) {
  queue.push({ name, cost, priority })
  queue.sort((a, b) => b.priority - a.priority)   // 优先级高的排前面（真实源码按 lane 位找最高位）
  console.log(`[t=${now}ms] 任务入队「${name}」需要 ${cost}ms，优先级 ${priority}`)
}

function runSlice() {    // 跑"一个时间片"：挑优先级最高的任务，最多干 5ms
  if (!queue.length) return false
  const task = queue[0]
  const piece = Math.min(SLICE, task.cost)
  now += piece
  task.cost -= piece
  console.log(`[t=${now}ms]   切片执行「${task.name}」${piece}ms` +
    (task.cost > 0 ? `（时间片用完，剩余 ${task.cost}ms，让出主线程）` : '（✅ 完成）'))
  if (task.cost <= 0) queue.shift()
  return true
}

// ===== 使用示例：看优先级插队与时间片切分 =====
pushTask('渲染大列表（普通优）', 12, 2)   // 12ms > 5ms，注定要被切成 3 片
pushTask('埋点上报（可推迟）', 3, 1)
runSlice()   // t=5ms：大列表干了一半
runSlice()   // t=10ms：大列表还剩 2ms
console.log('[t=10ms] 🔴 用户此刻点击了按钮！')
pushTask('输入响应（用户交互）', 3, 3)    // 高优先级任务插队
while (queue.length) runSlice()
// 预期输出：
// [t=0ms] 任务入队「渲染大列表（普通优）」需要 12ms，优先级 2
// [t=0ms] 任务入队「埋点上报（可推迟）」需要 3ms，优先级 1
// [t=5ms]   切片执行「渲染大列表（普通优）」5ms（时间片用完，剩余 7ms，让出主线程）
// [t=10ms]  切片执行「渲染大列表（普通优）」5ms（时间片用完，剩余 2ms，让出主线程）
// [t=10ms] 🔴 用户此刻点击了按钮！
// [t=10ms] 任务入队「输入响应（用户交互）」需要 3ms，优先级 3
// [t=13ms]  切片执行「输入响应（用户交互）」3ms（✅ 完成）      ← 插队！
// [t=15ms]  切片执行「渲染大列表（普通优）」2ms（✅ 完成）      ← 从上次进度续跑
// [t=18ms]  切片执行「埋点上报（可推迟）」3ms（✅ 完成）
```

:::derive 从零推导：React 调度器
### 第 1 步：从问题出发——长任务卡死输入
空白文件第一行之前先复现痛点：一个 200ms 的 diff 同步跑完（上一页的 workLoop 同步版），期间打字、点击全部冻结。目标写下来：**把大计算切成小片，片与片之间允许浏览器处理输入**。
**为什么这么写**：调度器不是"性能优化技巧"，是围绕"主线程是单线程"这一物理约束设计的协作式让路方案，先认约束再谈方案。
### 第 2 步：让出的时机——先问"该让了吗"
```js
do { workInProgress = performUnitOfWork(workInProgress) }
while (workInProgress !== null && !shouldYield())
```
把"每格都检查时间"改成"循环条件里统一判断"：`shouldYield()` 返回 true 就跳出。此刻所有状态都还在 `workInProgress` 变量里，随时可以从头再进循环续跑。
**为什么这么写**：判断集中在一处，工作函数保持纯净；"进度在变量里"正是上一页 fiber 链表化的回报。
### 第 3 步：切片标准——5ms deadline
`shouldYield()` 的实现：`return currentTime >= deadline`。deadline 定为这轮工作开始时 `startTime + 5`（帧间隔 16.6ms 的约三分之一，留足绘制与输入时间）。
**为什么这么写**：片太长输入卡、片太短让出开销占比高；5ms 是 React 团队按"单帧内仍能留出响应窗口"定下的经验值。
### 第 4 步：优先级队列——先用数字版跑通
多个任务抢主线程，得排个序。最小实现：数组 + 按 priority 排序，每次取最大者执行。跑通"高优先执行"后，再考虑升级表达方式。
**为什么这么写**：先把"排队 + 插队"的语义跑对，数据结构只是载体；先朴素后精巧，避免一上来就被位运算劝退。
### 第 5 步：升级 lane——为什么改用二进制位
真实 fiber 上要同时表达"挂着哪几档优先级的活"，数字只能存一个值，多档并存就得开数组、遍历比较。改成 31 位二进制：合并用 `|`、取最高优用"找最右的 1"、移除某档用 `& ~lane`，全是位运算。
**为什么这么写**：位运算把"一组优先级"压进一个整数，一次内存读取、常数时间运算，对每次更新都要反复算优先级的 React 来说收益巨大——lane 是性能诉求与语义表达的合体。
### 第 6 步：让出后怎么回来——MessageChannel 宏任务
试过三条路：微任务（Promise.then）会让浏览器连渲染机会都没有，等于没让；setTimeout 嵌套超 5 层最小间隔被钳到 4ms，切片节奏被拖慢；最终选 MessageChannel：`port.postMessage` 发出，浏览器处理完当前事务立刻 `onmessage` 回调续跑，把"循环"变成"宏任务链"。
**为什么这么写**：切片续跑的本质是"把 while 循环摊开成事件循环里的一串宏任务"，载体必须是没有额外延迟下限的宏任务通道。
### 第 7 步：补上防饿死与同步通道——对齐真实源码
低优任务若一直被插队怎么办？给每个任务记过期时间，超时即升为最高档强制执行；而对"打字、点击"这类离散输入，React 18 直接走同步通道不切片，保证即时反馈。到这里：lane 表达优先级、deadline 切片、MessageChannel 续跑、expirationTime 兜底——四个零件就是 scheduler 包的骨架。
**为什么这么写**：调度系统的完备性来自"极端情况"：饿死、过期、同步需求，每一种都对应一个机制；理解了机制为什么存在，源码里的每个字段就都有了名字。
:::
