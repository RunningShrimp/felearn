---
id: s5-handwrite-debounce-throttle
title: 手写防抖与节流
stage: 5
deps: [s1-js-event-loop, s1-js-scope-closure]
tags: [手写, 防抖, 节流, 性能]
anchor: 防抖等最后一响，节流掐固定间隔
card_q: 防抖和节流的本质区别？
card_a: 防抖把多次触发合并为最后一次之后执行（搜索输入）；节流保证固定时间窗口内最多执行一次（滚动/拖拽）；前者重结果、后者控频率。
related: [s7-debounce-throttle-practice]
---

# 手写防抖与节流

## 小白讲解

### 要解决什么痛点：高频事件把页面拖垮

先看三个让新手抓狂的现场。现场一：电商大促页的"领券"按钮，用户手抖连点了 20 下，后端一口气收到 20 个下单请求。现场二：搜索框每敲一个字符就发一次联想请求，一个词打了 8 个字母，接口被打了 8 次，返回顺序错乱还互相覆盖。现场三：给滚动事件挂了监听，滚动时浏览器每秒触发几十上百次回调，页面直接卡成幻灯片。

这些问题有个共同点：**事件本身触发得太快、太密，但业务逻辑并不需要每次都执行**。解药是两个经典的控制手段——**防抖（debounce）**和**节流（throttle）**，它们都是"给高频事件加一道闸门"的高阶函数（接收函数、返回新函数的函数）。这一页我们不只会用，还要亲手写出来。

### 防抖：等最后一响，只执行一次

防抖的策略是：**事件停止触发 wait 毫秒后，才执行一次；期间只要再触发，就重新计时**。就像电梯关门——门开始关了又有人按开门键，于是重新等待，直到最后一次按键之后几秒无人再按，门才真正关上。它适合"只关心最后结果"的场景：搜索联想（等用户打完字）、输入校验（等停止输入）、窗口 resize 结束后重新算布局。

手写防抖的关键只有一个：**用闭包保存一个定时器 id**。每次触发时先 `clearTimeout` 拆掉旧闹钟，再设一个新闹钟——闹钟永远只有最新一个在计时，它响了才真正执行业务函数。

<figure>
  <svg width="100%" viewBox="0 0 560 280" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="防抖与节流在时间轴上的触发对比图">
    <text x="24" y="34" font-size="13" fill="#334155">用户触发</text>
    <line x1="110" y1="30" x2="540" y2="30" stroke="#94a3b8" stroke-width="2"/>
    <circle cx="130" cy="30" r="6" fill="#64748b"/>
    <circle cx="180" cy="30" r="6" fill="#64748b"/>
    <circle cx="220" cy="30" r="6" fill="#64748b"/>
    <circle cx="330" cy="30" r="6" fill="#64748b"/>
    <circle cx="380" cy="30" r="6" fill="#64748b"/>
    <text x="24" y="94" font-size="13" fill="#2563eb">防抖执行</text>
    <line x1="110" y1="90" x2="540" y2="90" stroke="#bfdbfe" stroke-width="2"/>
    <rect x="220" y="78" width="4" height="24" fill="#2563eb"/>
    <rect x="380" y="78" width="4" height="24" fill="#2563eb"/>
    <text x="228" y="120" font-size="11" fill="#2563eb">停止触发 200ms 后才执行，前面的触发全部作废</text>
    <text x="24" y="174" font-size="13" fill="#16a34a">节流执行</text>
    <line x1="110" y1="170" x2="540" y2="170" stroke="#bbf7d0" stroke-width="2"/>
    <rect x="130" y="158" width="4" height="24" fill="#16a34a"/>
    <rect x="250" y="158" width="4" height="24" fill="#16a34a"/>
    <rect x="370" y="158" width="4" height="24" fill="#16a34a"/>
    <rect x="490" y="158" width="4" height="24" fill="#16a34a"/>
    <text x="258" y="200" font-size="11" fill="#16a34a">每 120ms 窗口最多执行一次，触发再密也压得住</text>
    <text x="24" y="252" font-size="12" fill="#64748b">同一串高频触发事件，过不同的闸门，执行点的分布完全不同</text>
    <defs>
      <marker id="ar3" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
        <path d="M0,0 L8,4 L0,8 z" fill="#475569"/>
      </marker>
    </defs>
  </svg>
  <figcaption>同一串密集触发（上），防抖只在"最后一响"后执行（中），节流按固定窗口稀疏执行（下）。</figcaption>
</figure>

### 节流：掐固定间隔，窗口内最多一次

节流的策略完全不同：**不管触发多密，固定时间间隔内最多执行一次**。就像地铁不管站台上挤了多少人，固定三分钟一班。它适合"过程要持续反馈"的场景：滚动加载（滚动中持续检查位置）、拖拽跟手、鼠标移动画轨迹。

手写节流如果只用一个时间戳判断"距上次执行够不够久"，会有个小遗憾：用户停止触发后，最后一次事件可能恰好落在窗口中间而被丢掉（没有"尾调用"）。生产级写法是**时间戳 + 定时器组合**：窗口已过就立即执行（保证首触发响应快）；窗口没到就排一个定时器闹钟，保证停止触发后最后一次也能补上。

### 手写时的三个必查细节

无论防抖还是节流，新函数都要过三道关：**第一，this 和参数要透传**——内部必须用 `fn.apply(this, args)`，否则调用者的 this 和事件对象（event）会丢；**第二，状态要存在闭包里**——timer、last 时间戳属于"这把闸门"自己，绝不能放到全局变量，否则两把闸门互相干扰；**第三，最好支持 cancel**——组件卸载时取消未触发的定时器，避免内存泄漏和迟到回调。

### 常见误区

- **误区一：两者选错场景。** 给搜索框用节流，输入停了还会多发一次请求；给滚动加载用防抖，滚动停了才触发一次，中途的加载检查全丢了。记住：只关心最终结果用防抖，过程要持续反馈用节流。
- **误区二：直接返回 `fn(...)` 而不是返回新函数。** 防抖节流的本质是"包装"，必须返回新函数去替换原监听器。
- **误区三：以为防抖"一次都不执行"。** 防抖只是推迟，只要停止触发满 wait 毫秒，它一定会执行（除非你调用了 cancel）。

## 生活类比

**类比一：电梯关门（防抖）。** 电梯门正在缓缓关上，有人冲进来按了开门键，于是电梯重新开始倒数"5 秒后关门"；倒数还没结束又有人进来，再重新倒数。直到**最后一次**有人进出之后满 5 秒不再有人按，门才真正关上、电梯才发车。电梯不关心中途按了多少次开门键，只关心"最后安静下来是什么时候"——这正是防抖"等最后一响"的逻辑，wait 参数就相当于这 5 秒。

**类比二：地铁发车（节流）。** 早高峰地铁站台人山人海，乘客源源不断地涌来（高频事件），但地铁不会来一个人发一趟车，而是**固定每 3 分钟发一班**，一班最多装一次人。乘客再多，发车频率也被死死控制在"每 3 分钟一次"；就算某一班之间突然没人来了，到点照样发车。节流干的就是这件事：把"执行的频率"钉死在固定间隔上，事件再密集也不失控。

## 交互动画

下面这个实验台用真实计时器驱动，三列并排对比。请连续快速点击"触发事件"按钮：第一列是原始事件（点几次记几次）；第二列防抖（默认 500ms）会等你停下来才执行一次；第三列节流（默认 1000ms）会按固定间隔执行，点得再快次数也有限。观察每列的时间点分布与最右侧的次数统计，然后拖动滑块把两个参数调小再试一轮，体会"wait/interval 的取值如何改变闸门的松紧"。

::anim debounce-throttle-lab
```json
{"debounceWait": 500, "throttleInterval": 800}
```

## 动手检验

学完就练，三道小题检验你是否分得清两道闸门、写得出关键细节（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[作用域与闭包](#/t/s1-js-scope-closure) —— 防抖节流的定时器与时间戳全靠闭包保存，没有闭包，多次调用就无法共享同一份"闸门状态"。
- **后置知识**：[防抖节流性能实践](#/t/s7-debounce-throttle-practice) —— 手写完原理，到真实场景里学参数选型、防抖取消与请求竞态的组合拳。
- **横向联系**（跨阶段）：[跨端场景下的性能优化](#/t/s6-cross-perf) —— 小程序长列表的滚动监听同样靠节流控频率，原理与这里完全一致，只是瓶颈在 setData 通信。

## 记忆锚点

> 🧠 **口诀**：防抖等最后一响，节流掐固定间隔
>
> 🃏 **复习卡片**
> **问**：防抖和节流的本质区别？
> **答**：防抖把多次触发合并为最后一次之后执行（搜索输入）；节流保证固定时间窗口内最多执行一次（滚动/拖拽）；前者重结果、后者控频率。

## 参考实现

下面是生产级写法：防抖（含立即执行 leading 与可取消 cancel）+ 节流（时间戳 + 定时器组合，首触发立即、停止触发有尾调用），合计约 55 行。复制到 Node 运行，末尾注释即预期输出（本机实测：防抖 600ms 时执行 1 次；节流 500ms 内约执行 5~6 次）。

```js
// 防抖：停止触发 wait 毫秒后才执行；期间再触发就重新计时（等最后一响）
function debounce(fn, wait, { leading = false } = {}) {
  let timer = null                     // 闭包保存定时器：所有调用共享同一份状态
  function debounced(...args) {
    if (timer) clearTimeout(timer)     // 有旧闹钟就拆掉，重新计时
    if (leading && !timer) fn.apply(this, args) // 立即执行版：第一次立刻执行
    timer = setTimeout(() => {
      timer = null
      if (!leading) fn.apply(this, args) // 静默期满才真正执行（非立即模式）
    }, wait)
  }
  debounced.cancel = () => { clearTimeout(timer); timer = null } // 可取消：组件卸载时防泄漏
  return debounced
}

// 节流：固定时间窗口内最多执行一次（时间戳 + 定时器：首触发立即执行，且有尾调用）
function throttle(fn, interval) {
  let timer = null
  let last = 0                         // 上次真正执行的时间戳
  function throttled(...args) {
    const remain = interval - (Date.now() - last) // 距离下次可执行还差多久
    if (remain <= 0) {                 // 窗口已过：立即执行
      last = Date.now()
      fn.apply(this, args)
    } else if (!timer) {               // 窗口未到：只排一个"尾调用"闹钟
      timer = setTimeout(() => {
        timer = null
        last = Date.now()
        fn.apply(this, args)           // 保证停止触发后最后一次也能收到
      }, remain)
    }
  }
  return throttled
}

/* ===== 使用示例与预期输出 ===== */
// 防抖：连续点 3 次（0/50/100ms），只有最后一次之后 100ms 才执行 1 次
let dCount = 0
const onTap = debounce(() => console.log('防抖执行，第', ++dCount, '次'), 100)
onTap(); setTimeout(onTap, 50); setTimeout(onTap, 100)
setTimeout(() => console.log('600ms 时 dCount =', dCount), 600) // 预期：600ms 时 dCount = 1

// 立即执行版防抖：第一次点立刻执行，后续快速点击不再触发
let lCount = 0
const onLeading = debounce(() => console.log('立即执行，第', ++lCount, '次'), 100, { leading: true })
onLeading(); onLeading(); onLeading()   // 预期立刻打印：立即执行，第 1 次

// 节流：每 30ms 触发一次，节流 100ms → 500ms 内约执行 5~6 次（首尾都有）
let tCount = 0
const onScroll = throttle(() => { tCount++ }, 100)
const iv = setInterval(onScroll, 30)
setTimeout(() => { clearInterval(iv); console.log('500ms 内节流执行次数 ≈', tCount) }, 500)

// 可取消：调用 cancel 后不再执行
const c1 = debounce(() => console.log('不该出现'), 100)
c1(); c1.cancel()
console.log('已取消，上面一行不应打印')   // 预期只打印这一句
```

:::derive 从零推导：手写防抖与节流

### 第 1 步：从需求出发——最朴素的"定时器延后执行"

空白文件第一行写什么？先解决"点太快"：点一下就设一个 setTimeout 延后执行。但立刻发现问题——每点一下都会设一个新闹钟，结果是"点 20 下执行 20 次"，只是各晚一点而已，什么也没合并。

```js
function naiveDebounce(fn, wait) {
  return function () {
    setTimeout(fn, wait)   // 每次触发都排一个闹钟：错！
  }
}
```

**为什么这么写是错的**：闹钟之间互相不知道对方存在，20 个闹钟各自独立计时。要合并，必须让"下一个闹钟"能找到并拆掉"上一个闹钟"——这需要一个所有调用共享的变量。

### 第 2 步：引入闭包——一个定时器管所有调用

把 timer 变量放在外层函数里，返回的新函数每次触发都先 `clearTimeout(timer)` 拆旧闹钟、再设新闹钟。这样任何时刻最多只有一个闹钟在跑，它响了才执行 fn——防抖的核心逻辑就这四行。

```js
function debounce(fn, wait) {
  let timer = null                 // 闭包：所有调用共享同一份 timer
  return function () {
    if (timer) clearTimeout(timer) // 拆旧
    timer = setTimeout(fn, wait)   // 设新
  }
}
```

**为什么这么写**：闭包是共享状态的容器——timer 不在全局、不随每次调用重置，而是被这把"闸门"永久记住。这正是阶段 1 闭包知识点的最典型应用。

### 第 3 步：补上 this 与参数透传

第 2 步有个致命细节：setTimeout 回调里直接调 fn，this 会丢（非严格模式指向全局），事件对象 event 也传不进去。修法：新函数先用自己的 `...args` 收集参数，回调改写成箭头函数捕获外层的 this，用 `fn.apply(this, args)` 透传。

```js
return function (...args) {
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    fn.apply(this, args)           // this 与事件对象原样交接
  }, wait)
}
```

**为什么这么写**：防抖函数常被用作事件监听器，调用方（如 DOM 事件处理）的 this 是绑定事件的元素、参数是 event 对象，丢掉任何一个，业务代码里 `e.target` 就直接报 undefined。

### 第 4 步：加两个工程能力——立即执行与可取消

有的场景希望"第一次点立刻响应"（按钮防连点），加一个 leading 选项：第一次触发且没有闹钟在计时，就直接执行。再给返回的函数挂一个 `cancel` 方法：拆掉闹钟并清空 timer，组件卸载时调用它，避免迟到的回调操作已销毁的组件。

```js
debounced.cancel = () => { clearTimeout(timer); timer = null }
```

**为什么这么写**：leading 版让防抖从"只重结果"扩展到"既要首响又要防连点"；cancel 则是对付"闭包状态无法被外部清理"的标准出口——能开闸也能关闸，才算生产级。

### 第 5 步：换一道闸门——节流的时间戳版

防抖解决不了"过程要持续反馈"：滚动 10 秒不停，防抖 10 秒一次都不执行。节流的思路是记一个 `last` 时间戳（上次执行时刻），每次触发算一下 `interval - (now - last)`：窗口已过就立刻执行并更新 last。它响应快，但有缺陷——停止触发后，最后一次事件若落在窗口中间会被直接丢掉。

```js
let last = 0
return function () {
  if (Date.now() - last >= interval) {
    last = Date.now()
    fn.apply(this, arguments)
  }
}
```

**为什么这么写**：时间戳判断是无状态的"到点就走"，首触发必然立即执行；但正因为它"窗口内一律不执行"，尾部那次触发就成了漏网之鱼——这逼着我们再叠加一个定时器。

### 第 6 步：组合拳——时间戳 + 定时器，既有首触发又有尾调用

把两种手段合体：窗口已过（remain <= 0）就立即执行；窗口没到但还没有排定闹钟（!timer），就排一个 remain 毫秒后执行的"尾调用"闹钟，保证停止触发后最后一次事件也能落地。参考实现的 throttle 就是这样约 18 行收工。

```js
if (remain <= 0) { last = Date.now(); fn.apply(this, args) }
else if (!timer) {
  timer = setTimeout(() => { timer = null; last = Date.now(); fn.apply(this, args) }, remain)
}
```

**为什么这么写**：两个分支各管一头——时间戳管"前面响应快"，定时器管"后面不丢尾"；`!timer` 守卫保证窗口内只排一个尾闹钟，不会越排越多。至此防抖、节流两条闸门全部竣工，用第 1、3 步的用例分别跑一遍，输出与预期注释完全一致。

### 第 7 步：验收与选型回顾

最后用三组用例对拍验收：连点 3 次防抖只执行 1 次、leading 版第一次立即执行、节流 500ms 内约 6 次。再回顾选型口诀——只关心最终结果（搜索联想、输入校验）用防抖；过程要持续反馈（滚动、拖拽、动画跟随）用节流。参数没有银弹，去后置知识页看真实场景怎么选。

**为什么这么写**：手写的终点不是代码跑通，而是"遇到场景能选对工具、说清参数影响"。把每一步的演进原因串起来，面试时就能从需求讲到实现，而不是背一段代码。

:::
