---
id: s5-handwrite-deep-clone
title: 手写深拷贝
stage: 5
deps: [s1-js-prototype, s1-js-es6]
tags: [手写, 深拷贝, 递归, 循环引用]
anchor: 递归克隆分类型，WeakMap 解循环
card_q: 深拷贝为什么要用 WeakMap？
card_a: 缓存已拷贝对象解决循环引用死递归；WeakMap 键为弱引用、不妨碍原对象被垃圾回收，比 Map 更适合这种临时缓存场景。
related: [s3-react-state]
---

# 手写深拷贝

## 小白讲解

### 要解决什么痛点：引用共享，改一个动全身

先看一个让无数新手瞬间懵掉的现场。小李复制了一份用户数据，改副本里的分数，结果原数据也变了：

```js
const a = { info: { score: 90 } }
const b = { ...a }        // 展开运算符只是浅拷贝
b.info.score = 60
console.log(a.info.score) // 60 ！原数据被改了
```

原因在于 JS 的赋值规则：对象类型的变量存的是**引用**（指向内存中同一份数据的地址），`{ ...a }` 和 `Object.assign` 这类**浅拷贝**只复制了第一层——第一层的 `b.info` 和 `a.info` 仍指向同一个内部对象。想得到一份"改副本绝不动原件"的完整复制品，就需要**深拷贝**：沿着对象的每一层嵌套，把所有引用类型的值都重新创建一遍。这一页我们就手写一个能处理循环引用与 Map/Set 等类型的深拷贝。

### 第一步直觉为什么不够：JSON 方案的四个坑

很多教程教你一行搞定：`JSON.parse(JSON.stringify(obj))`。它确实能把纯数据对象拷干净，但坑不少：**其一**，函数和 undefined 会直接丢失；**其二**，Date 对象变成字符串，Map/Set 变成空对象 `{}`；**其三**，遇到循环引用（对象的某个属性指回自己，比如 `obj.self = obj`）直接抛错 `Converting circular structure to JSON`；**其四**，NaN/Infinity 变成 null。所以面试官要的是"你能手写一个更完善的"，而不是"你背了一行代码"。

<figure>
  <svg width="100%" viewBox="0 0 560 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="深拷贝递归与循环引用缓存示意图">
    <rect x="40" y="30" width="120" height="44" rx="10" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>
    <text x="100" y="57" font-size="13" text-anchor="middle" fill="#1d4ed8">原对象 obj</text>
    <rect x="40" y="150" width="120" height="44" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
    <text x="100" y="177" font-size="13" text-anchor="middle" fill="#166534">副本 copy</text>
    <line x1="100" y1="74" x2="100" y2="146" stroke="#16a34a" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#ar4)"/>
    <text x="112" y="116" font-size="11" fill="#15803d">整体新建一份</text>
    <rect x="240" y="96" width="150" height="120" rx="10" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.5"/>
    <text x="315" y="120" font-size="12" text-anchor="middle" fill="#854d0e">WeakMap 缓存</text>
    <text x="315" y="140" font-size="11" text-anchor="middle" fill="#a16207">obj → copy（已拷贝登记）</text>
    <path d="M 402 112 C 452 112 452 76 402 76" fill="none" stroke="#dc2626" stroke-width="2" marker-end="url(#ar4)"/>
    <text x="452" y="60" font-size="11" text-anchor="middle" fill="#dc2626">循环引用：self 指回自己</text>
    <line x1="402" y1="118" x2="394" y2="122" stroke="#dc2626" stroke-width="0"/>
    <line x1="402" y1="124" x2="392" y2="128" stroke="#dc2626" stroke-width="0"/>
    <path d="M 160 52 C 200 52 240 100 296 108" fill="none" stroke="#475569" stroke-width="2" marker-end="url(#ar4)"/>
    <text x="205" y="42" font-size="11" fill="#475569">递归下钻每个属性</text>
    <path d="M 400 140 C 360 168 320 160 316 150" fill="none" stroke="#dc2626" stroke-width="0"/>
    <line x1="399" y1="150" x2="320" y2="196" stroke="#dc2626" stroke-width="2" marker-end="url(#ar4)"/>
    <text x="380" y="186" font-size="11" fill="#dc2626">再遇 obj：命中缓存</text>
    <line x1="160" y1="180" x2="240" y2="168" stroke="#475569" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#ar4)"/>
    <text x="24" y="238" font-size="12" fill="#64748b">递归克隆时先在 WeakMap 登记副本；递归途中再遇同一对象，直接领缓存回退，死递归被掐断。</text>
    <defs>
      <marker id="ar4" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
        <path d="M0,0 L8,4 L0,8 z" fill="#475569"/>
      </marker>
    </defs>
  </svg>
  <figcaption>深拷贝 = 递归下钻 + 分类型新建 + WeakMap 缓存掐断循环引用的死递归。</figcaption>
</figure>

### 手写思路：递归 + 分类型 + 缓存

手写深拷贝就是三件事的叠加。**第一件，递归**（函数调用自己）：拿到一个值，如果它是基本类型（数字、字符串、布尔等）就直接返回——它们本来就没有引用问题；如果是对象，就新建一个同类型空壳，再遍历每个属性对值继续调用深拷贝，一层层下钻到基本类型为止。**第二件，分类型**：Date 要用 `new Date(原时间戳)`，RegExp 要带上标志位重建，Map/Set 要逐项克隆，普通对象和数组用 `new source.constructor()` 就能保住原型。**第三件，缓存**：用一个 WeakMap 记下"原对象 → 已拷贝副本"的对应关系，递归途中再遇到同一个对象时直接返回缓存——这一招专门掐断循环引用造成的死递归（无限调用自己直到栈溢出）。

### 为什么是 WeakMap 而不是 Map

缓存如果用普通 Map，被拷贝过的原对象会被 Map 牢牢攥住引用，只要缓存活着，对象就无法被垃圾回收（GC，JS 自动释放不再使用的内存的机制），拷贝函数用得越多内存越沉。**WeakMap 的键是弱引用**——不阻止垃圾回收：当外界不再使用某个原对象时，对应的缓存条目会被自动清除。深拷贝的缓存是典型的"临时用途"，用完即弃，WeakMap 正好对症。另一个细节是登记时机：必须**先在缓存里登记空壳、再开始递归**填属性——如果等属性填完才登记，递归途中遇到自己时缓存还是空的，死递归照旧。

### 常见误区

- **误区一：把展开运算符 `{...a}` 当深拷贝。** 它只复制第一层，嵌套对象仍是共享引用，第二层起改一处动全身。
- **误区二：用 Map 做缓存也"能用就行"。** 功能上能防死递归，但会拖长所有被拷贝对象的生命周期，大对象场景下是实打实的内存泄漏隐患。
- **误区三：递归不设边界。** 极深或巨大的对象会导致栈溢出或耗时爆炸，生产环境可考虑改为循环 + 栈，或直接用 `structuredClone`（浏览器内置的结构化克隆 API，但不能克隆函数）。

## 生活类比

**类比一：抄文件清单与复印整个文件柜。** 浅拷贝像只抄了一份文件夹的**清单**：清单是新的一张纸（第一层是新对象），但清单上每个条目指向的还是原来的那些文件本体（嵌套层共享引用），你按"复印件"去改文件，原件当然跟着变。深拷贝则是把**整个文件柜连同每个抽屉里的每份文件都复印一遍**：从柜子开始（递归入口），打开抽屉就复印抽屉（逐层下钻），遇到一份文件就复印一份（新建引用类型），直到最底层的便签（基本类型）直接照抄。复印过程中你还给每份原件贴了张"已复印，复印件在第几柜"的编号牌（WeakMap 缓存），万一某份文件里夹着一张"请参见本文件"的自引条（循环引用），你按编号牌直接找到刚复印的那份，而不是陷入无限复印。

**类比二：两面镜子对照的无限回廊。** 把两面镜子面对面放着，影像会来回反射"无限嵌套"——这正是循环引用送给递归的死局：克隆 obj 时发现属性 self 指回 obj，于是又去克隆 obj……栈空间像回廊一样被瞬间填满直至报错。WeakMap 缓存就是给每面镜子发的"到此一游"手环：再次照到自己时，看一眼手环就知道"这个影像我已经克隆过了"，直接复用第一次的结果，无限循环戛然而止。

## 交互动画

下面的步骤播放器把一次深拷贝的递归过程拆成了五幕。请按"上一步/下一步"逐幕推进：先看普通对象如何进入递归下钻，再看 Date/RegExp 为什么必须按类型新建，然后重点看第四幕——递归途中撞上循环引用时，WeakMap 缓存如何让克隆"原地回退"而不是无限下钻；最后一幕对比克隆完成后的独立性。

::anim steps-player
```json
{"steps": [{"title": "遇到普通对象", "html": "<code>{ num: 1, child: {...} }</code> 不是基本类型 → 进入递归", "note": "先在 WeakMap 登记空壳，再逐个属性下钻"}, {"title": "遇到嵌套对象", "html": "child 又是对象 → 继续递归克隆", "note": "一层层下钻，直到基本类型才直接返回落地"}, {"title": "遇到 Date / RegExp", "html": "<code>new Date(src.getTime())</code> 按类型新建", "note": "直接赋值仍是共享引用，必须按类型重建"}, {"title": "遇到循环引用", "html": "<code>obj.self = obj</code> → 命中 WeakMap 缓存", "note": "直接返回已拷贝的副本，死递归被当场掐断"}, {"title": "克隆完成", "html": "副本与原对象完全独立，改 copy 不再影响原对象", "note": "copy.self === copy：循环引用正确指向副本自身"}]}
```

## 动手检验

学完就练，三道小题检验你是否真分得清深浅、写得对缓存（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[原型链](#/t/s1-js-prototype) —— 判断"该用哪个模具克隆"靠 constructor 与原型；本页还要克隆 ES6 的 Map/Set，二者缺一不可。
- **后置知识**：[React 状态管理（Redux/Zustand）](#/t/s3-react-state) —— 不可变更新背后的"浅拷贝顶层、引用旧子树"技巧，学完本页再看会非常透彻。
- **横向联系**（跨阶段）：[跨端与性能场景面试题精讲](#/t/s8-interview-cross-perf) —— 手写深拷贝（含循环引用追问）是该页高频手写题清单的常客，先在本页练熟再冲刺。

## 记忆锚点

> 🧠 **口诀**：递归克隆分类型，WeakMap 解循环
>
> 🃏 **复习卡片**
> **问**：深拷贝为什么要用 WeakMap？
> **答**：缓存已拷贝对象解决循环引用死递归；WeakMap 键为弱引用、不妨碍原对象被垃圾回收，比 Map 更适合这种临时缓存场景。

## 参考实现

下面是手写深拷贝的完整实现（约 40 行）：递归 + 分类型 + WeakMap 缓存，支持循环引用、Date/RegExp/Map/Set 与 Symbol 键。已在本机 Node 实测，末尾注释即预期输出。

```js
// 深拷贝：递归克隆 + 分类型处理 + WeakMap 解决循环引用
function deepClone(source, cache = new WeakMap()) {
  // 基本类型与函数：直接返回（函数一般不拷贝，共享即可）
  if (source === null || typeof source !== 'object') return source
  // 循环引用：拷贝过就直接返回旧副本，掐断死递归
  if (cache.has(source)) return cache.get(source)
  // 按类型选"模具"，保证 Date/RegExp/Map/Set 克隆后仍是原类型
  let result
  if (source instanceof Date) result = new Date(source.getTime())
  else if (source instanceof RegExp) result = new RegExp(source.source, source.flags)
  else if (source instanceof Map) {
    result = new Map()
    source.forEach((v, k) => result.set(deepClone(k, cache), deepClone(v, cache)))
  } else if (source instanceof Set) {
    result = new Set()
    source.forEach((v) => result.add(deepClone(v, cache)))
  } else {
    result = new source.constructor()   // Object → {}、Array → []、自定义类保留原型
  }
  cache.set(source, result)             // 先登记再递归：递归中遇到自己能命中缓存
  for (const key of Reflect.ownKeys(source)) { // 含 Symbol 键，逐一深克隆
    result[key] = deepClone(source[key], cache)
  }
  return result
}

/* ===== 使用示例与预期输出 ===== */
const obj = {
  num: 1, str: 'hello',
  date: new Date('2026-01-01T00:00:00Z'),
  reg: /abc/gi,
  arr: [1, [2, 3]],
  map: new Map([['k', 'v']]),
  set: new Set([1, 2]),
}
obj.self = obj                    // 制造循环引用

const copy = deepClone(obj)

console.log(copy !== obj)                       // true：最外层是全新对象
console.log(copy.arr[1] !== obj.arr[1])         // true：嵌套层也是全新的
console.log(copy.self === copy)                 // true：循环引用指向副本自身，不死递归
console.log(copy.date instanceof Date, copy.date.getTime()) // true 1767225600000（与原值一致）
console.log(copy.reg.source, copy.reg.flags)    // abc gi
console.log(copy.map.get('k'), [...copy.set])   // v [ 1, 2 ]
copy.num = 999
console.log(obj.num)                            // 1：改副本完全不影响原对象

// WeakMap 缓存的额外收益：同一个子对象只克隆一次，副本中仍保持共享
const shared = { x: 1 }
const wrap = { a: shared, b: shared }
const copy2 = deepClone(wrap)
console.log(copy2.a === copy2.b)                // true：a、b 在副本中仍指向同一份克隆
```

:::derive 从零推导：手写深拷贝

### 第 1 步：从需求出发——最朴素的 for 循环，先暴露问题

空白文件第一行写什么？最直觉的方案：遍历原对象的每个属性，一个一个赋到新对象上。

```js
function naiveClone(obj) {
  const result = {}
  for (const key in obj) result[key] = obj[key]
  return result
}
```

**为什么这么写不够**：这是标准的浅拷贝——当属性值本身是对象时，赋的只是引用，第二层起仍然共享。改 `copy.child.score` 照样牵动原件，需求根本没被满足。这个"不满足"正是深拷贝的出发点：必须处理嵌套。

### 第 2 步：让函数调用自己——递归下钻嵌套层

怎么处理嵌套？很自然：赋值前先问一句"这个值是不是对象"，是就再走一遍同样的拷贝流程——递归。递归必须有两件套：**递归前进的条件**（值是对象）和**递归退出的边界**（值是基本类型直接返回），否则就是无限调用、栈溢出。

```js
function deepClone(source) {
  if (source === null || typeof source !== 'object') return source // 边界：基本类型直接返回
  const result = Array.isArray(source) ? [] : {}
  for (const key in source) {
    result[key] = deepClone(source[key])   // 对象就继续下钻
  }
  return result
}
```

**为什么这么写**：`typeof null === 'object'` 是 JS 的历史遗留坑，必须先排除 null；数组和对象分别造 `[]` 和 `{}`，让克隆结果保住原来的类型。

### 第 3 步：分类型新建——Date/RegExp/Map/Set 不能一概而论

现在克隆 `{ date: new Date() }` 会翻车：Date 被 for...in 遍历后变成一个空对象。不同引用类型要有自己的"模具"：Date 按时间戳重建，RegExp 带上标志位重建，Map/Set 逐项递归克隆，普通对象与数组用 `new source.constructor()` 一步到位（连自定义类的原型都能保住）。

```js
if (source instanceof Date) result = new Date(source.getTime())
else if (source instanceof RegExp) result = new RegExp(source.source, source.flags)
else if (source instanceof Map) { /* 逐项 set(deepClone(k), deepClone(v)) */ }
else if (source instanceof Set) { /* 逐项 add(deepClone(v)) */ }
else result = new source.constructor()
```

**为什么这么写**：判断依据用 instanceof 而不是 constructor.name——跨 iframe（页面里嵌的另一份文档环境）时同名构造函数并非同一个，instanceof 顺着原型链判定更稳，这正是阶段 1 原型链知识的直接应用。

### 第 4 步：撞上死局——循环引用让递归永不落地

测试 `{ self: obj }` 让 obj 指回自己，递归瞬间栈溢出：克隆 obj → 遇到 self 是对象 → 克隆 self（就是 obj）→ 又遇到 self……解法是"记账"：维护一个缓存，记录"哪些原对象已经拷过、副本是谁"；进入函数先查缓存，命中就直接返回旧副本。

```js
if (cache.has(source)) return cache.get(source) // 查账：拷过了就领副本回退
```

**为什么这么写**：循环引用的本质是"同一个对象被访问第二次"，缓存放永久的账本，第二次访问就不用再走一遍克隆——既防死递归，也避免共享子对象被重复克隆（原对象里 a、b 引用同一个子对象时，副本里也该是同一个）。

### 第 5 步：为什么必须是 WeakMap，以及"先登记再递归"

缓存选型上有一个关键决策：用 Map 还是 WeakMap？Map 会攥住所有原对象的强引用，函数返回后这些大对象依然无法被垃圾回收，用得越多内存越沉；WeakMap 的键是弱引用，原对象在外界失去引用后缓存条目自动消失——临时缓存的天选容器。登记时机同样要命：必须**先 `cache.set(source, result)` 再递归填属性**，否则递归途中遇到自己时账本上还是空白，死递归复活。

```js
cache.set(source, result)   // 先登记空壳
for (const key of Reflect.ownKeys(source)) result[key] = deepClone(source[key], cache)
```

**为什么这么写**：`Reflect.ownKeys` 能把 Symbol 键也一网打尽（for...in 只走可枚举字符串键）；`cache` 作为参数一路透传，保证整棵对象树共享同一本账。这两处细节是"能跑"与"正确"的分界线。

### 第 6 步：组装并用七个断言验收

把前五步拼装成约 40 行的最终版，跑一遍验收清单：外层与嵌套层都是新引用、循环引用指向副本自身、Date 时间戳与 RegExp 标志位保持、Map/Set 内容完整、改副本不动原件、共享子对象在副本中仍共享。全部输出与预期注释一致，深拷贝竣工。

**为什么这么写**：深拷贝是典型的"细节决定对错"的手写题——递归、分类型、WeakMap 三板斧每一斧都对应一类翻车现场。把验收断言写全，既是给自己上保险，也是面试现场展示严谨度的最佳方式。

:::
