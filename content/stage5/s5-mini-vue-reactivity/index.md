---
id: s5-mini-vue-reactivity
title: mini-Vue 响应式（effect/ref）
stage: 5
deps: [s3-vue-reactivity, s1-js-event-loop]
tags: [vue, 响应式, effect, 手写框架]
anchor: track 收依赖，trigger 跑 effect
card_q: effect 与依赖收集是什么关系？
card_a: effect 执行时把自己设为活跃副作用，读取响应式属性即触发 track 把 effect 记入该属性的依赖集合；写入时 trigger 取出集合重跑，形成数据→视图的自动更新闭环。
related: [s5-vue3-reactivity-source]
---

# mini-Vue 响应式（effect/ref）

## 小白讲解

你在阶段 3 已经天天用 `ref` 和 `reactive` 了：改一下数据，页面自动变。用归用，心里难免嘀咕——**JS 变量改了值，凭什么别的代码会自己重新执行？** 本页就把这个黑盒拆开，用不到一百行代码亲手实现 Vue3 响应式的内核。这一页不求覆盖全部源码细节，只求把"自动更新"的最小闭环跑通；生产级实现长什么样，留给下一页源码导读。

### 先定目标：我们要造的东西长什么样

先给**响应式（reactivity）**下个定义：数据被修改时，所有"用到这段数据的代码"自动重新执行。那些"用到了数据的代码"，Vue 给它起了个名字叫**副作用（effect）**——意思是这个函数的执行结果会受外部数据影响，数据一变，它就该重跑。我们的验收标准只有四行：

```js
const state = reactive({ count: 0 })
effect(() => console.log(state.count)) // 打印 0
state.count = 1 // 没写任何额外的"刷新"代码
// 控制台自动打印 1 —— 这就是我们要造的魔法
```

看到没？中间没有任何"手动刷新"的调用。整个魔法由三块积木搭成：**Proxy 拦读写、track 登记依赖、trigger 广播更新**。下面逐块拆。

### 积木一：用 Proxy 拦住"读"和"写"

自动更新的前提，是我们必须**知道数据什么时候被读、什么时候被写**。普通变量做不到这一点——`let a = 1` 之后谁也拦不住你改它。但对象可以：**Proxy（代理）**是 ES6 提供的机制，能把一个对象"包"起来，之后对这个对象的一切读写都会先经过你设置的拦截函数：

```js
function reactive(target) {
  return new Proxy(target, {
    get(t, k) { console.log(`有人读了 ${k}`); return Reflect.get(t, k) },
    set(t, k, v) { console.log(`有人写了 ${k} = ${v}`); Reflect.set(t, k, v); return true },
  })
}
```

其中 **Reflect** 是"反射"工具，作用是"执行这个操作本来的默认行为"（比如真正去取值、真正写入）。为什么读写都要借 Reflect 的手？因为 Proxy 拦截后默认行为会“丢”，必须显式补上；真实 Vue 会把 receiver 传给 Reflect，保证嵌套对象的读写不逃逸出代理层；本页从简未传，下一页源码导读会看到完整做法。拦截器里 `return true` 是 Proxy 的 set 约定：必须返回布尔值，严格模式下漏写会直接抛错。

### 积木二：光知道"被读了"不够，还得知道"是谁在读"

写入时该通知谁？答案藏在"读"的那一刻。试想：effect 执行期间，它读到的每个属性都天然可以记下"此刻正在执行的就是我"。于是约定一个全局变量 **activeEffect**（当前活跃副作用）当作登记处前台：

```js
let activeEffect = null
function effect(fn) {
  const run = () => { activeEffect = run; fn(); activeEffect = null }
  run() // 先执行一次：fn 里读数据时会触发拦截的 get
  return run
}
```

**effect 先跑一次**是整条链路的起点：执行过程中一旦读到响应式属性，就会走进 Proxy 的 get，此刻 `activeEffect` 正指着它——"谁在读"的采集就自动完成了。这就是前文 card 里"effect 与依赖收集的关系"的代码真相：**effect 不是被谁调用的，而是自己站出来被打上标记的**。

### 积木三：依赖仓库 targetMap——三层结构存"粉丝名单"

知道谁在读之后，得找个地方记账，写入时才查得到。这个仓库叫 **targetMap**，是一个 **WeakMap**（弱引用 Map：键只被弱引用，对象不再使用时会被垃圾回收，登记也跟着消失，不会内存泄漏），结构是三层：**原对象 → Map(属性名 → Set(effect 集合))**。**Set**（集合）的特点是自动去重——同一个 effect 读同一个属性一百次，名单里也只记一次。

<figure>
  <svg width="100%" viewBox="0 0 660 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="响应式读写闭环示意图">
    <defs>
      <marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b"/>
      </marker>
    </defs>
    <text x="20" y="28" font-size="14" font-weight="bold" fill="#1d4ed8">读路径：effect(fn) 先跑一次，读到谁就登记谁</text>
    <rect x="20" y="42" width="128" height="50" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="1.5"/>
    <text x="84" y="63" text-anchor="middle" font-size="12">effect(fn)</text>
    <text x="84" y="80" text-anchor="middle" font-size="11" fill="#475569">自我标记 activeEffect</text>
    <rect x="196" y="42" width="150" height="50" rx="8" fill="#f1f5f9" stroke="#64748b" stroke-width="1.5"/>
    <text x="271" y="63" text-anchor="middle" font-size="12">读 state.count</text>
    <text x="271" y="80" text-anchor="middle" font-size="11" fill="#475569">Proxy get 拦截</text>
    <rect x="394" y="42" width="112" height="50" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="450" y="63" text-anchor="middle" font-size="12">track()</text>
    <text x="450" y="80" text-anchor="middle" font-size="11" fill="#15803d">读时登记</text>
    <rect x="534" y="42" width="112" height="50" rx="8" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.5"/>
    <text x="590" y="63" text-anchor="middle" font-size="12">targetMap</text>
    <text x="590" y="80" text-anchor="middle" font-size="11" fill="#a16207">对象→key→Set</text>
    <line x1="148" y1="67" x2="192" y2="67" stroke="#64748b" stroke-width="1.5" marker-end="url(#ar)"/>
    <line x1="346" y1="67" x2="390" y2="67" stroke="#64748b" stroke-width="1.5" marker-end="url(#ar)"/>
    <line x1="506" y1="67" x2="530" y2="67" stroke="#64748b" stroke-width="1.5" marker-end="url(#ar)"/>
    <text x="20" y="150" font-size="14" font-weight="bold" fill="#b91c1c">写路径：state.count = 2，取出名单重跑</text>
    <rect x="20" y="164" width="150" height="50" rx="8" fill="#fee2e2" stroke="#ef4444" stroke-width="1.5"/>
    <text x="95" y="185" text-anchor="middle" font-size="12">写 state.count = 2</text>
    <text x="95" y="202" text-anchor="middle" font-size="11" fill="#991b1b">Proxy set 拦截</text>
    <rect x="220" y="164" width="112" height="50" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="276" y="185" text-anchor="middle" font-size="12">trigger()</text>
    <text x="276" y="202" text-anchor="middle" font-size="11" fill="#15803d">写时广播</text>
    <rect x="382" y="164" width="264" height="50" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="1.5"/>
    <text x="514" y="185" text-anchor="middle" font-size="12">名单里的 effect 全部重跑</text>
    <text x="514" y="202" text-anchor="middle" font-size="11" fill="#1d4ed8">重跑时再次读取 → 重新登记（闭环）</text>
    <line x1="170" y1="189" x2="216" y2="189" stroke="#64748b" stroke-width="1.5" marker-end="url(#ar)"/>
    <line x1="332" y1="189" x2="378" y2="189" stroke="#64748b" stroke-width="1.5" marker-end="url(#ar)"/>
    <path d="M 590 96 C 590 130, 95 130, 95 160" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="5 4" marker-end="url(#ar)"/>
    <text x="330" y="138" font-size="11" fill="#64748b">重跑又触发读路径 → 依赖始终最新</text>
    <text x="20" y="258" font-size="13" fill="#334155">仓库三层结构：targetMap（WeakMap）</text>
    <rect x="20" y="268" width="180" height="36" rx="6" fill="#fef9c3" stroke="#ca8a04"/>
    <text x="110" y="291" text-anchor="middle" font-size="12">原对象 state</text>
    <rect x="236" y="268" width="180" height="36" rx="6" fill="#fef9c3" stroke="#ca8a04"/>
    <text x="326" y="291" text-anchor="middle" font-size="12">属性名 "count"</text>
    <rect x="452" y="268" width="194" height="36" rx="6" fill="#fef9c3" stroke="#ca8a04"/>
    <text x="549" y="291" text-anchor="middle" font-size="12">Set{ effect 的 run }</text>
    <line x1="200" y1="286" x2="232" y2="286" stroke="#64748b" stroke-width="1.5" marker-end="url(#ar)"/>
    <line x1="416" y1="286" x2="448" y2="286" stroke="#64748b" stroke-width="1.5" marker-end="url(#ar)"/>
  </svg>
  <figcaption>响应式闭环：读时 track 登记（对象→key→Set 三层仓库），写时 trigger 取出名单重跑 effect。</figcaption>
</figure>

### ref：给基本类型也套上"壳"

Proxy 只能代理**对象**，`let num = 1` 这样的基本类型是拦不住的。Vue 的解法是 **ref**——造一个带 `.value` 的壳对象，用 getter/setter 手动实现同一套"读登记、写广播"：

```js
function ref(value) {
  const deps = new Set() // 壳对象自带的粉丝名单
  return {
    get value() { if (activeEffect) deps.add(activeEffect); return value },
    set value(v) { value = v; [...deps].forEach((eff) => eff()) },
  }
}
```

`.value` 不是设计者故弄玄虚，而是 JS 语言的无奈：基本类型无法被拦截，必须包一层对象才能装上钩子。

### 常见误区与已知简化

- **误区一：解构后还有响应式。** `const { count } = state` 拿到的是普通数字，后续读写都绕开了 Proxy，响应式就此丢失。要么用 `state.count`，要么 `toRefs` 逐个包回壳。
- **误区二：在 effect 外面读数据也会收集依赖。** 不会。effect 外读数据时 `activeEffect` 是 null，track 直接返回——**没有 effect 的数据变更无人订阅**。
- **已知简化**：本页实现没有做"分支切换清理旧依赖"（if 分支变了，旧属性的登记还挂着）、没有嵌套 effect（全局只有一个登记位）、深层对象也没有递归代理。这些窟窿正是下一页真实源码里 `cleanupEffect`、`effectStack`、`Reflect` 深层代理要补的，先记住"我们省了什么"，读源码就不迷路。

## 生活类比

**类比一：奶茶店的会员登记。** 你（effect）第一次进店点单（effect 首次执行、读取数据）时，店员请你留下手机号（track 把你登记进"粉丝名单"）。之后店里每次到新货（写入数据、trigger），就按名单群发短信，你收到后按当天库存重新下单（effect 重跑），并顺手更新自己的口味偏好（重新收集最新依赖）。关键在于：**不进店点单（不在 effect 里读取）就没人给你登记，到货永远不会通知你**——这就是"effect 外读数据不收集依赖"。

**类比二：小区物业的分层住户表。** 物业（targetMap）按"小区 → 楼栋门牌 → 住户名单"三层存表：修 A 栋 302 的水管（改 state.count），只通知登记过的 302 住户（该属性的 Set），不会把 B 栋全员都吵醒（不误伤其他属性）。用 WeakMap 的好处像"住户搬走就自动销户"：对象没人用了，整张表跟着被回收，物业不会永远留着一堆空房间的名单。

## 交互动画

下面这台"依赖收集实验台"和我们的手写代码是一一对应的。操作顺序建议：先点 `count` 的**读取（收集依赖）**，看右侧依赖仓库里出现一条登记记录；再给 `message` 也做一次读取；然后点 `count` 的**修改（触发更新）**，观察只有 count 的登记被唤醒——这正是 trigger "按属性精准广播"的行为。

::anim reactivity-viz
```json
{"state": {"count": 0, "message": "hello"}}
```

## 动手检验

光看会了不算会，三道小题检验你是否真的分清了 track、trigger 和 effect 的分工（每道题都有逐项解析，答错没关系）。

::quiz

## 知识联系

- **前置知识**：[Vue3 响应式系统（使用层）](#/t/s3-vue-reactivity) 与 [异步与事件循环](#/t/s1-js-event-loop) —— 前者让你带着使用层的现象来拆黑盒；后者解释为什么真实 Vue 的更新是异步批处理（本页为了简化是同步重跑）。
- **后置知识**：[Vue3 响应式源码导读](#/t/s5-vue3-reactivity-source) —— 手写版每个"省略点"，都能在真实源码里找到对应的生产级实现。
- **横向联系**（跨阶段）：[Pinia 状态管理](#/t/s3-pinia) —— Pinia 的 store 本质上就是用这套 reactive/effect 系统包装出来的，理解了本页，"Pinia 为什么没有 mutation"就从背答案变成了推理。

## 记忆锚点

> 🧠 **口诀**：track 收依赖，trigger 跑 effect
>
> 🃏 **复习卡片**
> **问**：effect 与依赖收集是什么关系？
> **答**：effect 执行时把自己设为活跃副作用，读取响应式属性即触发 track 把 effect 记入该属性的依赖集合；写入时 trigger 取出集合重跑，形成数据→视图的自动更新闭环。

## 参考实现

以下实现已在 Node 中跑通，复制存为 `mini-reactivity.mjs`，运行 `node mini-reactivity.mjs` 即可看到"改数据 → effect 自动重跑"。

```js
// ===== mini-vue 响应式内核：reactive + track/trigger + effect + ref =====

// 1. 全局"前台登记员"：effect 执行期间，它指向当前这个 effect
let activeEffect = null
// 2. 依赖仓库：原对象 -> (属性名 -> 依赖这个属性的 effect 集合)
const targetMap = new WeakMap()

// 3. 收集依赖：谁读了属性，就把谁记进该属性的"粉丝名单"
function track(target, key) {
  if (!activeEffect) return // 不在 effect 里读的（比如普通代码），不用登记
  let depsMap = targetMap.get(target)
  if (!depsMap) targetMap.set(target, (depsMap = new Map()))
  let deps = depsMap.get(key)
  if (!deps) depsMap.set(key, (deps = new Set()))
  deps.add(activeEffect) // Set 自动去重：同一个 effect 只记一次
}

// 4. 触发更新：属性被写入，把粉丝名单整个拉出来重跑
function trigger(target, key) {
  const deps = targetMap.get(target)?.get(key)
  if (!deps) return
  ;[...deps].forEach((eff) => eff()) // 拷贝一份再遍历，防止 effect 重跑时改动集合出乱子
}

// 5. reactive：用 Proxy 拦截对象的"读"和"写"
function reactive(target) {
  return new Proxy(target, {
    get(target, key) {
      track(target, key) // 读之前：先登记
      return Reflect.get(target, key) // 再真正去原对象取值
    },
    set(target, key, value) {
      Reflect.set(target, key, value) // 先真正写入
      trigger(target, key) // 写完之后：通知粉丝
      return true
    },
  })
}

// 6. effect：把一段"依赖数据的代码"包起来，先跑一次完成登记
function effect(fn) {
  const run = () => {
    activeEffect = run // 执行期间自我标记，让 track 认识"我"
    fn() // fn 里读响应式数据 → 触发 track → run 被记进依赖
    activeEffect = null
  }
  run()
  return run
}

// 7. ref：给基本类型也套上响应式的"壳"（访问要经过 .value）
function ref(value) {
  const deps = new Set() // 这个 ref 自己的粉丝名单（挂在壳对象上）
  return {
    get value() {
      if (activeEffect) deps.add(activeEffect) // 读 .value 时登记
      return value
    },
    set value(newValue) {
      value = newValue
      ;[...deps].forEach((eff) => eff()) // 写 .value 时通知
    },
  }
}

/* ================= 使用示例 ================= */
const state = reactive({ count: 0, msg: 'hi' })
const num = ref(1)

effect(() => {
  console.log(`count = ${state.count} | msg = ${state.msg} | num = ${num.value}`)
})
// 预期输出：count = 0 | msg = hi | num = 1   （首次执行，顺便完成依赖收集）

state.count = 1
// 预期输出：count = 1 | msg = hi | num = 1   （改 count → effect 自动重跑）

state.msg = 'hello mini-vue'
// 预期输出：count = 1 | msg = hello mini-vue | num = 1

num.value = 42
// 预期输出：count = 1 | msg = hello mini-vue | num = 42
```

:::derive 从零推导：手写 mini-Vue 响应式
### 第 1 步：空白文件第一件事——写下"验收标准"
新建 `mini-reactivity.js`，先不写任何实现，把我们想要的用法钉死在文件开头：
```js
const state = reactive({ count: 0 })
effect(() => console.log(state.count)) // 打印 0
state.count = 1 // 不写任何额外代码，应自动再打印 1
```
**为什么这么写**：先有"什么样算成功"的裁判，后面每一步才有对错可判。手写一切库都从用例出发，而不是从 API 出发。

### 第 2 步：先排除两条死路——轮询与手动刷新
最笨的办法：定时器每 16ms 读一次数据比对，或每次改完手动调 `render()`。
```js
setInterval(() => { if (state.count !== last) render() }, 16) // 又费电又延迟
state.count = 1; render() // 等于没有自动化
```
**为什么这么写**：快速排除"肯定不行"的路，问题就收敛成一句话——**JS 需要一个"数据被读/被写"的时机**。能拦住读写，自动化才有抓手。

### 第 3 步：制造时机——用 Proxy 把对象包起来
```js
function reactive(target) {
  return new Proxy(target, {
    get(t, k) { console.log(`读了 ${k}`); return Reflect.get(t, k) },
    set(t, k, v) { Reflect.set(t, k, v); console.log(`写了 ${k}`); return true },
  })
}
```
**为什么这么写**：Proxy 能拦截对象的一切读写（含新增/删除属性），比 Vue2 的 Object.defineProperty 能力全；Reflect 负责"按默认行为执行"，保证拦截不破坏取值与写入本身。

### 第 4 步：写入时该通知谁？——先让读者"自我报到"
通知名单从哪来？来自"读"的瞬间。约定全局变量 activeEffect，让 effect 执行期间自己站出来：
```js
let activeEffect = null
function effect(fn) {
  const run = () => { activeEffect = run; fn(); activeEffect = null }
  run() // 首次执行：fn 读数据 → 触发 get → 此刻能认出读者
  return run
}
```
**为什么这么写**：effect 先跑一次是"登记仪式"，执行中读到的每个属性都能借 get 拦截认出"是我读的"。没有这次执行，依赖收集无从谈起。

### 第 5 步：把读者记进仓库——targetMap 三层结构
```js
const targetMap = new WeakMap()
function track(target, key) {
  if (!activeEffect) return
  let m = targetMap.get(target) || (targetMap.set(target, (m = new Map())), m)
  let s = m.get(key) || (m.set(key, (s = new Set())), s)
  s.add(activeEffect)
}
```
**为什么这么写**：必须精确到"哪个对象的哪个属性"，改 a 的 count 不能误伤 b 的 count。外层 WeakMap 让对象销毁时登记自动回收；内层 Set 自动去重。

### 第 6 步：写入广播——trigger 取名单重跑
```js
function trigger(target, key) {
  const s = targetMap.get(target)?.get(key)
  if (!s) return
  ;[...s].forEach((eff) => eff()) // 拷贝后再遍历
}
```
**为什么这么写**：这是"数据变→代码自动跑"的临门一脚。`[...s]` 是防御：effect 重跑途中可能再次读写同一属性，边遍历边改同一个集合会出乱子。

### 第 7 步：基本类型拦不住——ref 套壳
```js
function ref(value) {
  const deps = new Set()
  return {
    get value() { if (activeEffect) deps.add(activeEffect); return value },
    set value(v) { value = v; [...deps].forEach((eff) => eff()) },
  }
}
```
**为什么这么写**：getter/setter 复用了同一套"读登记、写广播"思想；代价是必须经 `.value` 访问——这不是怪癖，是 JS 无法拦截裸基本类型的读写。

### 第 8 步：合并积木对照参考实现，圈出"我们省了什么"
八步积木拼起来就是上文参考实现。但它有三个已知简化：没有 cleanup（分支切换后旧依赖残留）、没有 effectStack（嵌套 effect 会串台）、深层对象没有递归代理。
**为什么这么写**：先明确自己砍掉了什么，去读真实源码时才知道 `cleanupEffect`、`effectStack` 这些"多出来的东西"分别在补哪个窟窿——这正是下一页源码导读的地图。
:::
