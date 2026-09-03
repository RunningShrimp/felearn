---
id: s5-vue3-reactivity-source
title: Vue3 响应式源码导读
stage: 5
deps: [s5-mini-vue-reactivity]
tags: [vue, 源码, proxy, 响应式]
anchor: Proxy 拦读写，副作用先清再收
card_q: 为什么 Vue3 用 Proxy 替代 defineProperty？
card_a: Proxy 可拦截新增/删除属性、数组索引与 length 等所有操作，无需递归初始化、惰性代理性能更好；defineProperty 只能劫持已知属性，导致 Vue2 的种种限制。
related: [s3-vue-reactivity, s3-pinia]
---

# Vue3 响应式源码导读

## 小白讲解

上一页我们用不到百行代码跑通了响应式最小闭环，还故意留下了三个窟窿：**没有 cleanup（旧依赖残留）、没有嵌套 effect（登记位只有一个）、深层对象没有递归代理**。这一页就带着这张"窟窿清单"走进真实仓库 `@vue/reactivity`（本页基于 ~3.4 版本，3.4 的内部重构会单独点出，不影响主线）。源码并不可怕——你已经见过它的骨架了，缺的只是认路。

### 第一步：先看地图，再进城

读源码最忌讳从第一行读到最后一行。正确姿势是先看**目录结构和导出清单**，建立"哪个文件管什么"的全局感。`@vue/reactivity` 的源码在 `packages/reactivity/src` 下，核心就五个文件，`index.ts` 负责把对外 API 全部导出：

<figure>
  <svg width="100%" viewBox="0 0 660 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="reactivity 包文件结构图">
    <defs>
      <marker id="ar3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b"/>
      </marker>
    </defs>
    <rect x="210" y="16" width="240" height="46" rx="8" fill="#e0e7ff" stroke="#4f46e5" stroke-width="1.5"/>
    <text x="330" y="36" text-anchor="middle" font-size="13" font-weight="bold">index.ts（大门）</text>
    <text x="330" y="53" text-anchor="middle" font-size="11" fill="#4338ca">导出 reactive / effect / ref / computed</text>
    <rect x="16" y="112" width="150" height="56" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="91" y="134" text-anchor="middle" font-size="13">reactive.ts</text>
    <text x="91" y="152" text-anchor="middle" font-size="10.5" fill="#15803d">造代理 + proxyMap 缓存</text>
    <rect x="186" y="112" width="150" height="56" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="1.5"/>
    <text x="261" y="134" text-anchor="middle" font-size="13">baseHandlers.ts</text>
    <text x="261" y="152" text-anchor="middle" font-size="10.5" fill="#1d4ed8">Proxy 的 get/set 陷阱</text>
    <rect x="356" y="112" width="150" height="56" rx="8" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.5"/>
    <text x="431" y="134" text-anchor="middle" font-size="13">effect.ts</text>
    <text x="431" y="152" text-anchor="middle" font-size="10.5" fill="#a16207">副作用 + track/trigger</text>
    <rect x="526" y="112" width="118" height="56" rx="8" fill="#fae8ff" stroke="#a21caf" stroke-width="1.5"/>
    <text x="585" y="134" text-anchor="middle" font-size="13">ref.ts</text>
    <text x="585" y="152" text-anchor="middle" font-size="10.5" fill="#86198f">基本类型的壳</text>
    <rect x="186" y="234" width="150" height="56" rx="8" fill="#ffe4e6" stroke="#e11d48" stroke-width="1.5"/>
    <text x="261" y="256" text-anchor="middle" font-size="13">computed.ts</text>
    <text x="261" y="274" text-anchor="middle" font-size="10.5" fill="#be123c">计算属性 + 脏检查</text>
    <rect x="400" y="234" width="240" height="56" rx="8" fill="#f1f5f9" stroke="#64748b" stroke-width="1.5"/>
    <text x="520" y="256" text-anchor="middle" font-size="12">targetMap（WeakMap 三层仓库）</text>
    <text x="520" y="274" text-anchor="middle" font-size="10.5" fill="#475569">对象 → key → 依赖集合，effect.ts 管家</text>
    <line x1="300" y1="62" x2="105" y2="108" stroke="#64748b" stroke-width="1.5" marker-end="url(#ar3)"/>
    <line x1="330" y1="62" x2="265" y2="108" stroke="#64748b" stroke-width="1.5" marker-end="url(#ar3)"/>
    <line x1="360" y1="62" x2="425" y2="108" stroke="#64748b" stroke-width="1.5" marker-end="url(#ar3)"/>
    <line x1="390" y1="62" x2="575" y2="108" stroke="#64748b" stroke-width="1.5" marker-end="url(#ar3)"/>
    <line x1="250" y1="168" x2="261" y2="230" stroke="#64748b" stroke-width="1.5" marker-end="url(#ar3)"/>
    <line x1="430" y1="168" x2="520" y2="230" stroke="#64748b" stroke-width="1.5" marker-end="url(#ar3)"/>
    <text x="120" y="215" font-size="11" fill="#64748b">调用链：reactive 选用 handlers，handlers 调 track/trigger</text>
  </svg>
  <figcaption>@vue/reactivity 的地图：index.ts 是大门，reactive 管造代理，handlers 管拦截，effect 管依赖，ref/computed 是同一机制的两种马甲。</figcaption>
</figure>

这张图和上一页的代码是一一对应的：我们手写的 `reactive` 散在 reactive.ts 与 baseHandlers.ts 里，`track/trigger/effect` 全在 effect.ts，`ref` 在 ref.ts。**手写版就是这五个文件的"压缩包"**。

### 为什么是 Proxy：Vue2 留下的伤疤

面试必问，答案就写在复习卡片里：Vue2 用 `Object.defineProperty` 劫持属性，它**只能劫持"初始化时就存在的键"**，所以 Vue2 新增属性不响应（要靠 `$set`）、删属性不响应、数组下标和 length 拦不住，还必须在初始化时递归遍历整个对象逐个劫持（大对象首屏就慢）。**Proxy** 拦的是"对这个对象的一切操作"：读、写、新增、删除、`in`、遍历全都能捕获，而且**惰性**——嵌套对象用到哪层才代理哪层，不用一上来递归全量转换。这就是响应式整体换引擎的原因。

### reactive.ts 与 baseHandlers.ts：造代理的两层

真正干活的是 `createReactiveObject`，核心四步：校验 target 是对象 → 查 **proxyMap**（WeakMap 缓存"原对象→代理"）→ 按类型选 handlers（普通对象/集合各一套）→ `new Proxy`。缓存不是锦上添花而是必需品：`reactive(reactive(obj))` 必须拿到同一个代理，否则依赖登记到两个壳上就乱了套。`baseHandlers.ts` 里的 get/set 陷阱和上一页手写版长得几乎一样，只是多了些"边角处理"：新旧值相同（`Object.is`）就不必 trigger；`Reflect.get/set` 带上 receiver 保证嵌套对象读写不"逃逸"出代理层。

### effect.ts：比手写版多出来的三样东西

这是本页的主菜。对照手写版，生产版多了三样：

1. **ReactiveEffect 类**：不再是裸函数，身上挂着 `active`（是否被 stop）、`deps`（反向记录"我进过哪些依赖集合"）等字段，支持 `stop()` 彻底断开订阅。
2. **effectStack（栈）**：手写版全局只有一个 `activeEffect` 槽位，嵌套 effect 时内层跑完标记就丢了。源码用栈——进入压栈、退出弹栈、`activeEffect` 永远指向栈顶，组件嵌套渲染各归各位。
3. **cleanupEffect（先清再收）**：effect 每次重跑**之前**，先把自己从所有旧依赖集合里摘掉，再按本次实际读取重新登记。这解决了分支问题：if 第一次读了 a、翻转后只读 b，a 的旧依赖会被清掉，改 a 不再白白触发重跑。

对应两个门面函数 `trackEffects` / `triggerEffects`：前者把 activeEffect 加进 dep 并反向记录；后者**先拷贝集合再遍历**（防边遍历边改），并且回调里如果 effect 配了 **scheduler** 就交给 scheduler——真实 Vue 的"组件更新不直接重跑、而是进队列异步批量执行"正是靠这个钩子接出去的。

### ref.ts 与 computed.ts：同一机制的另两件马甲

**RefImpl** 就是一个自带 `dep`（依赖集合）的小对象，`.value` 的 getter/setter 里调用同一套 track/trigger——和上一页手写版思路一致，只是依赖直接挂在实例上，不必进 targetMap；`ref({})` 还会顺手把内层对象转成 reactive。**computed** 内部也是一个 ReactiveEffect，外加一个 `dirty`（脏）标记：依赖没变就把缓存值直接还给你，变了才重算——"缓存"两字的实现就这么朴素。

### 怎么读：一条可执行的路线

建议路线：`packages/reactivity/__tests__` 里的单测是最好的说明书（每个测试文件就是一个行为清单）→ 打断点看一次完整的 track→trigger 往返 → 对照上一页手写版逐个找"多出来的函数补的是哪个窟窿"。最后补一句 3.4 的变化：从 3.4 起 dep 不再是裸 `Set`，被重构成**版本计数 + 双向链表**的 Dep 类，computed 的依赖清理更精准、遍历更快——这是纯性能工程，机制思想与你手写的完全一致，先读懂经典结构再看重构只会觉得"换了个数据结构"。

## 生活类比

**类比一：自己搭的树屋 vs 正式商品房。** 上一页的手写版像你搭的树屋：能住（响应式闭环能跑），但没有消防验收（没有 stop/effectScope，订阅断不干净会"漏电"——内存泄漏）、没有电梯（没有 computed 缓存，每次都要爬楼重算）、没有物业调度（没有 scheduler，一有动静立刻全场重跑）。生产源码就是把这三样基建补齐的商品房——梁柱结构（track/trigger/Proxy 拦截）你早就见过了。

**类比二：读源码像逛陌生城市。** 一进城就钻小巷（从文件第一行读起），很快迷路；正确做法是先看地铁线路图（目录结构与 index.ts 导出清单），记住"哪站换哪线"（哪个文件调用哪个文件），再挑两三条线路实地走一遍（断点跟踪一次完整的 track→trigger 往返）。地图在手，之后无论钻哪条巷子（读某个边角函数），你都知道自己在城市的哪个位置。

## 交互动画

这个依赖收集实验台可以当作"源码行为的可视化断点"：先对 `count` 点**读取（收集依赖）**，右侧仓库亮起的正是源码里 `targetMap → depsMap → dep` 三层结构的填充过程；再点**修改（触发更新）**，观察被唤醒的登记项——真实源码里这一步就是 `triggerEffects` 从 dep 集合取 effect 的瞬间。建议边玩边对照上文的文件地图，把每个动作"归档"到对应源码文件。

::anim reactivity-viz
```json
{"state": {"count": 0, "name": "Vue"}}
```

## 动手检验

三道题检验你是在"读故事"还是真的把源码结构装进了脑子（每道题都有解析）。

::quiz

## 知识联系

- **前置知识**：[mini-Vue 响应式（effect/ref）](#/t/s5-mini-vue-reactivity) —— 手写版是本页的地图与对照系，源码里每个"多出来的东西"都对应手写版的一个已知简化。
- **后置知识**：[框架双栈高频面试题精讲](#/t/s8-interview-frameworks) —— 答框架原理题时能说出 cleanup、effectStack、scheduler 这些具体结构，就是"读过源码"和"背过结论"的区别。
- **横向联系**（跨阶段）：[Vue3 响应式系统（使用层）](#/t/s3-vue-reactivity) 与 [Pinia 状态管理](#/t/s3-pinia) —— 学完源码回看使用层，`watchEffect` 的自动追踪、Pinia 改 state 即更新，每个现象都能在 effect.ts 里找到出处。

## 记忆锚点

> 🧠 **口诀**：Proxy 拦读写，副作用先清再收
>
> 🃏 **复习卡片**
> **问**：为什么 Vue3 用 Proxy 替代 defineProperty？
> **答**：Proxy 可拦截新增/删除属性、数组索引与 length 等所有操作，无需递归初始化、惰性代理性能更好；defineProperty 只能劫持已知属性，导致 Vue2 的种种限制。

## 参考实现

生产源码太长没法整包运行，本页的参考实现是一份**结构对齐源码的迷你复刻版**（对应 reactive.ts / baseHandlers.ts / effect.ts 三个文件的骨架），已在 Node 验证通过。它比上一页手写版多出生产版的三个关键结构：**cleanup、proxyMap 缓存、ReactiveEffect 类**。存为 `vue3-like-reactivity.mjs` 运行，可亲眼看到 cleanup 解决"分支依赖"问题。

```js
// ===== @vue/reactivity 迷你复刻：文件结构与源码对齐（基于 ~3.4 之前的经典结构）=====
// 对应关系：reactive.ts → baseHandlers.ts → effect.ts（生产版还有 ref.ts / computed.ts）

let activeEffect = null

// ---------- effect.ts：ReactiveEffect 类 ----------
class ReactiveEffect {
  active = true
  deps = [] // 反向记录"我"被登记进了哪些集合，stop/cleanup 时用
  constructor(fn) { this.fn = fn }
  run() {
    if (!this.active) return this.fn() // 已 stop 的 effect：只执行、不再收集依赖
    activeEffect = this
    cleanupEffect(this) // 关键一步：重跑前先把自己从所有旧依赖集合里摘掉
    const result = this.fn() // 执行中读取属性 → track → 按本次实际读取重新登记
    activeEffect = null
    return result
  }
  stop() { if (this.active) { cleanupEffect(this); this.active = false } }
}
function cleanupEffect(effect) { // 清理：从每个旧集合里删除自己，再清空反向记录
  effect.deps.forEach((depSet) => depSet.delete(effect))
  effect.deps.length = 0
}

// ---------- effect.ts：track / trigger ----------
const targetMap = new WeakMap() // 原对象 -> Map(属性名 -> Set<ReactiveEffect>)
function track(target, key) {
  if (!activeEffect) return
  let depsMap = targetMap.get(target)
  if (!depsMap) targetMap.set(target, (depsMap = new Map()))
  let dep = depsMap.get(key)
  if (!dep) depsMap.set(key, (dep = new Set()))
  dep.add(activeEffect)
  activeEffect.deps.push(dep) // 反向记录，cleanup 要用
}
function trigger(target, key) {
  const dep = targetMap.get(target)?.get(key)
  if (!dep) return
  ;[...dep].forEach((effect) => effect.run()) // 拷贝再遍历，防边遍历边改
}

// ---------- baseHandlers.ts：Proxy 的 get / set 陷阱 ----------
const mutableHandlers = {
  get(target, key, receiver) {
    const res = Reflect.get(target, key, receiver) // receiver 保证取值时 this 指向代理
    track(target, key)
    return res
  },
  set(target, key, value, receiver) {
    const res = Reflect.set(target, key, value, receiver)
    trigger(target, key)
    return res // Proxy 的 set 约定必须返回布尔值
  },
}

// ---------- reactive.ts：createReactiveObject 的核心思路 ----------
const proxyMap = new WeakMap() // 缓存：原对象 -> 代理对象，避免重复 new Proxy
function reactive(target) {
  if (proxyMap.has(target)) return proxyMap.get(target) // 同一对象永远是同一个代理
  const proxy = new Proxy(target, mutableHandlers)
  proxyMap.set(target, proxy)
  return proxy
}
function effect(fn) { const e = new ReactiveEffect(fn); e.run(); return () => e.run() }

/* ================= 使用示例：验证 cleanup 解决"分支依赖"问题 ================= */
const state = reactive({ ok: true, text: 'hello' })

const rerun = effect(() => {
  console.log(state.ok ? state.text : 'ok 为 false，这次没读 text')
})
// 预期输出：hello                       （首次执行，text 和 ok 都进了依赖）

state.ok = false
// 预期输出：ok 为 false，这次没读 text    （重跑时只读到 ok，text 的依赖被 cleanup 摘除）

state.text = 'changed'
// 预期输出：（什么都不打印！）text 已不在依赖名单里——这就是 cleanup 的价值

rerun()
// 预期输出：ok 为 false，这次没读 text    （手动重跑一次，行为不变）
```

:::derive 从零推导（导读版）：真实 @vue/reactivity 是怎么长成这样的
### 第 1 步：从仓库目录读起——先建地图，别急着读代码
`packages/reactivity/src` 下就五个核心文件：reactive.ts、baseHandlers.ts、effect.ts、ref.ts、computed.ts，index.ts 把 API 全部导出。
**为什么这么写**：源码按职责拆文件——"怎么造代理"（reactive/baseHandlers）与"怎么管依赖"（effect）是两件独立的事，分开才好各自演化；先记住地图，再钻任何细节都不会迷路。

### 第 2 步：reactive.ts——入口函数 createReactiveObject 的四步
校验 target 是对象 → 查 proxyMap 缓存 → 按类型选 handlers → new Proxy；另配 toRaw（从代理拿回原对象）。
**为什么这么写**：`reactive(reactive(obj))` 必须返回同一个代理，否则同一条依赖登记到两个壳上，trigger 就乱了——所以 WeakMap 缓存是正确性要求，不是性能优化。

### 第 3 步：baseHandlers.ts——get/set 陷阱里的"边角处理"
手写版骨架之外，源码 get 里处理数组特殊键与各种内部标识，set 里先用 Object.is 判断新旧值相同就跳过 trigger，且 Reflect 全程带 receiver。
**为什么这么写**：receiver 保证嵌套对象读写时不"逃逸"出代理层（否则深层的读写拦截会失效）；值没变就跳过，避免用户疯狂赋同值时白白重渲染。

### 第 4 步：effect.ts——activeEffect 从"单槽位"升级成 effectStack
```js
// 简化示意
effectStack.push(this); activeEffect = this
cleanupEffect(this)            // 先清后收
const res = this.fn()
effectStack.pop()
activeEffect = effectStack[effectStack.length - 1] || null
```
**为什么这么写**：手写版只有一个全局槽位，嵌套 effect（父组件渲染中触发子组件渲染）时内层跑完外层就"隐身"了。栈结构保证谁在执行、谁在栈顶，各归各位。

### 第 5 步：trackEffects / triggerEffects——集合操作的两个门面
track 把 activeEffect 加进 dep（3.4 之前是 Set<ReactiveEffect>），同时 `effect.deps.push(dep)` 反向记录；trigger 先拷贝集合再遍历，且 effect 配了 scheduler 就交给 scheduler。
**为什么这么写**：反向记录是给 cleanup 用的；拷贝防"遍历中增删"死循环；scheduler 把"依赖关系"与"更新时机"解耦——组件更新由此得以进队列异步批量执行，而不是同步重跑。

### 第 6 步：ref.ts——RefImpl 只是一个自带 dep 的壳对象
```js
// 简化示意
class RefImpl {
  dep = new Set()
  get value() { trackRefValue(this); return this._value }
  set value(v) { this._value = toReactive(v); triggerRefValue(this) }
}
```
**为什么这么写**：基本类型拦不住，就造个对象壳——与手写版思路一致，但依赖直接挂在实例上（不必进 targetMap），且 toReactive 让 `ref({})` 的内层对象也获得代理，体验与 reactive 无缝衔接。

### 第 7 步：computed.ts 与 3.4 重构——同一机制的最终形态
computed 内部就是一个 ReactiveEffect 外加 dirty（脏）标记：依赖没变直接还缓存值；从 3.4 起 dep 从裸 Set 重构成"版本计数 + 双向链表"的 Dep 类，依赖清理更精准、遍历更快。
**为什么这么写**：computed 的价值是缓存，脏检查是最直接的实现；3.4 的重构属于纯性能工程——机制思想与你手写的完全一致，先懂经典结构，再看重构就只是"换数据结构"。
:::
