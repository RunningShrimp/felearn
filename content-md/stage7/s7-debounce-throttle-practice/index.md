---
id: s7-debounce-throttle-practice
title: 防抖节流性能实践
stage: 7
deps: [s5-handwrite-debounce-throttle, s7-first-screen]
tags: [性能优化, 防抖, 节流, 实战]
anchor: 输入防抖三百度，滚动节流十六毫秒
card_q: 搜索输入框为什么要用防抖？参数怎么选？
card_a: 合并连续输入避免每键一次请求；一般取 300ms 停顿阈值，配合取消上一次请求（AbortController）防竞态；越短越实时但请求越多，需平衡体验与成本。
related: [s6-cross-perf]
---

# 防抖节流性能实践

## 小白讲解

### 开场先划清分工：原理已会，这页学"用兵"

阶段 5 的"手写防抖与节流"已经把两道闸门的原理拆到了底：**防抖（debounce）**——事件停止触发 wait 毫秒后才执行一次，期间再触发就重新计时，重在"只认最后一响"；**节流（throttle）**——固定时间窗口内最多执行一次，重在"匀速限频"。原理懂了，实战里真正让人翻车的是三个决策：**这个场景用哪个？参数填多少？要不要再配点别的手段？**这一页就按三个最高频的场景，把答案一套一套过给你。

### 场景一：搜索框联想 —— 防抖 300ms，再配"取消旧请求"

输入联想只关心用户"停下来之后"敲出的完整词，所以用防抖是对的；300ms 是经验值：再短请求还是太多，再长操作者会觉得搜索迟钝。但只加防抖不够——**竞态（race condition，多个请求在途、返回顺序不确定导致的错乱）**会来捣乱：先发出的请求可能后返回，旧词的联想结果把新词的覆盖掉，界面答非所问。根治办法是配一个 **AbortController**（浏览器提供的请求取消控制器）：每次发起新请求前，把上一次还在途的请求 abort 掉，保证"只有最新的结果能上屏"。

```js
let controller = null
function onSearch(keyword) {
  if (controller) controller.abort()      // 取消上一次还在途的请求
  controller = new AbortController()
  fetch('/suggest?kw=' + keyword, { signal: controller.signal })
    .then((r) => r.json())
    .then((list) => render(list))         // 只有最新请求能走到这里
    .catch((e) => { if (e.name !== 'AbortError') console.error(e) })
}
input.addEventListener('input', debounce(onSearch, 300))
```

### 场景二：滚动加载与吸顶判断 —— 节流 100~200ms

滚动时浏览器每秒可触发上百次 scroll 回调，但"离底部还有多远"这类状态并不需要每个像素都刷新一次——我们要的不是"最后一响"，而是**匀速采样**：用节流压到每 100~200ms 检查一次（或用 requestAnimationFrame 对齐渲染帧，每帧最多检查一次），回调里再避免反复读取会强制重排的布局属性。同类场景还有滚动吸顶、监听窗口 resize 后重算布局、拖拽跟随。跨端场景（小程序长列表、Hybrid 页面）里同样的手法照用，只是瓶颈还多了一层通信成本，详见跨端性能优化一页。

### 场景三：提交按钮防重复提交 —— 两个都不是，用"状态锁"

新手最容易在这里犯错：给提交函数套个防抖，以为万事大吉。错在两处：**防抖会推迟第一次提交**——用户点完"提交"还得等 wait 毫秒才发出请求，体验莫名其妙；**停顿超过 wait 后再点，第二次请求照样发出去**——根本没防住。正确姿势是**状态锁**：进入提交立即上锁，拿到结果再解锁。

```js
let submitting = false
async function onSubmit() {
  if (submitting) return          // 正在提交中，直接拦下重复调用
  submitting = true
  try {
    await createOrder()
    showToast('下单成功')
  } finally {
    submitting = false            // 无论成功失败都要解锁
  }
}
```

同时把按钮置为 loading/disabled，让用户"看得见锁"。三者分工一句话：**防抖管输入、节流管滚动、状态锁管提交**。

<figure>
  <svg width="100%" viewBox="0 0 560 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="三大高频场景与对应闸门处方图">
    <rect x="20" y="30" width="190" height="56" rx="8" fill="#f8fafc" stroke="#64748b" stroke-width="1.5"/>
    <text x="115" y="54" font-size="13" text-anchor="middle" fill="#334155">搜索框：每敲一键</text>
    <text x="115" y="72" font-size="11" text-anchor="middle" fill="#64748b">input 事件高频触发</text>
    <line x1="210" y1="58" x2="244" y2="58" stroke="#3b82f6" stroke-width="2" marker-end="url(#ar3b)"/>
    <rect x="250" y="30" width="290" height="56" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>
    <text x="395" y="54" font-size="13" text-anchor="middle" fill="#1d4ed8">防抖 300ms</text>
    <text x="395" y="72" font-size="11" text-anchor="middle" fill="#1d4ed8">+ AbortController 取消旧请求，防竞态</text>
    <rect x="20" y="122" width="190" height="56" rx="8" fill="#f8fafc" stroke="#64748b" stroke-width="1.5"/>
    <text x="115" y="146" font-size="13" text-anchor="middle" fill="#334155">scroll 滚动加载</text>
    <text x="115" y="164" font-size="11" text-anchor="middle" fill="#64748b">每秒触发可达上百次</text>
    <line x1="210" y1="150" x2="244" y2="150" stroke="#16a34a" stroke-width="2" marker-end="url(#ar3g)"/>
    <rect x="250" y="122" width="290" height="56" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
    <text x="395" y="146" font-size="13" text-anchor="middle" fill="#166534">节流 100~200ms</text>
    <text x="395" y="164" font-size="11" text-anchor="middle" fill="#166534">（或 requestAnimationFrame 每帧一次）</text>
    <rect x="20" y="214" width="190" height="56" rx="8" fill="#f8fafc" stroke="#64748b" stroke-width="1.5"/>
    <text x="115" y="238" font-size="13" text-anchor="middle" fill="#334155">提交订单按钮</text>
    <text x="115" y="256" font-size="11" text-anchor="middle" fill="#64748b">连点导致重复下单</text>
    <line x1="210" y1="242" x2="244" y2="242" stroke="#dc2626" stroke-width="2" marker-end="url(#ar3r)"/>
    <rect x="250" y="214" width="290" height="56" rx="8" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
    <text x="395" y="238" font-size="13" text-anchor="middle" fill="#991b1b">状态锁：loading + disabled</text>
    <text x="395" y="256" font-size="11" text-anchor="middle" fill="#b91c1c">不是防抖！防抖会推迟首次提交还防不住</text>
    <defs>
      <marker id="ar3b" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#3b82f6"/></marker>
      <marker id="ar3g" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#16a34a"/></marker>
      <marker id="ar3r" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#dc2626"/></marker>
    </defs>
  </svg>
  <figcaption>三张高频场景的处方笺：输入找防抖、滚动找节流、提交找状态锁——硬把防抖塞给提交按钮是最常见的新手错方。</figcaption>
</figure>

### 参数速查与常见误区

常用参考值：搜索防抖 300ms 上下；resize 防抖 200~500ms；滚动/拖拽节流 100~200ms（口诀里的“十六毫秒”指 rAF 对齐渲染帧、每帧最多执行一次的方案；用定时器节流时取 100~200ms 即可）。数值没有标准答案，本质是在“响应灵敏度”与“触发次数成本”之间做权衡。三个常见误区：一是**所有高频事件无脑节流**——联想输入用节流会发出大量无用请求；二是**防抖没有取消**——组件销毁前不清掉定时器，回调仍会触发（手写页的"可取消版"就是为它准备的）；三是**以为防抖等于防重复提交**——那是状态锁的活。

## 生活类比

**类比一：给服务员报菜名。** 你念菜单时一道一道加，聪明的服务员不会每听一道就冲进厨房下一次单（每键一请求），而是等你念完"就这些"再下单（防抖）。如果任务换成了"帮我看下餐台还满不满"这类巡视，你要的是服务员每隔 5 分钟看一眼（节流），而不是等你喊完半天才看。至于"刷卡结账"，则更简单：卡一插机器立刻亮出"交易中"，交易没完成谁也刷不了第二笔（状态锁）——把防抖硬套在结账上，只会让第一笔交易莫名其妙地迟到。

**类比二：照相机的三种拍法。** 防抖像"等你手完全稳住才按快门，手一抖就重新等你"——适合拍静止的证件照（等打完字）；节流像"连拍模式，每秒固定咔嚓两张，手抖也不多拍"——适合抓拍奔跑的孩子（滚动）；而"提交订单"更像打印店取号——取号后屏幕亮出"办理中"，在叫号前你排第二个号也没用（状态锁）。

## 交互动画

把下面的实验台当成一个真实输入框：连续点击「连续快点我！」按钮，相当于你连续敲字。观察三列的差异——原始列每一次都执行（就像不加闸门的 input 事件）；防抖列默认等你停手 300ms 才执行一次，把「防抖等待」滑块调到 1000ms 再试一轮，体会“参数太大搜索会迟钝”；节流列每 500ms 最多执行一次，对应滚动场景的匀速采样。数一数一轮连点后三列的执行次数，再想一想：提交订单按钮该交给哪一列？——答案是都不该，它需要的是状态锁。

::anim debounce-throttle-lab
```json
{"debounceWait": 300, "throttleInterval": 500}
```

## 动手检验

学完就练，三道小题全部来自真实业务现场，检验你会不会"开方子"（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[手写防抖与节流](#/t/s5-handwrite-debounce-throttle) 与 [首屏性能优化](#/t/s7-first-screen) —— 上一阶段你已经能手写两道闸门，这一页回答"什么场景用哪个"；高频事件控制本就是首屏性能的一部分。
- **后置知识**：[跨端与性能场景面试题精讲](#/t/s8-interview-cross-perf) —— "搜索联想怎么做""滚动卡顿怎么排查"正是性能场景题的高频素材，这一页是答题的弹药库。
- **横向联系**（跨阶段）：[跨端场景下的性能优化](#/t/s6-cross-perf) —— 小程序长列表的滚动监听同样靠节流控频率，还要叠加 setData 通信成本的考量。

## 记忆锚点

> 🧠 **口诀**：输入防抖三百度，滚动节流十六毫秒
>
> 🃏 **复习卡片**
> **问**：搜索输入框为什么要用防抖？参数怎么选？
> **答**：合并连续输入避免每键一次请求；一般取 300ms 停顿阈值，配合取消上一次请求（AbortController）防竞态；越短越实时但请求越多，需平衡体验与成本。
