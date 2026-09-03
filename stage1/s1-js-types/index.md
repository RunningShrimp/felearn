---
id: s1-js-types
title: JS 类型与隐式转换
stage: 1
deps: []
tags: [javascript, 类型, 隐式转换, 基础]
anchor: 类型判断用全等，隐式转换藏大坑
card_q: 0.1+0.2 为什么不等于 0.3？如何判断？
card_a: JS 数字是 IEEE754 双精度浮点，二进制无法精确表示 0.1 和 0.2，相加产生误差；可用 Number.EPSILON 比较误差或 toFixed 处理展示。
related: [s2-ts-basics]
---

# JS 类型与隐式转换

## 小白讲解

网页上的一切——商品价格、购物车数量、按钮是否可点——在 JavaScript（简称 JS，驱动网页行为的编程语言）眼里都是**数据**。JS 用**类型（type）**给数据分类。它是门"动态类型"语言：声明变量（用一个名字保存数据的"容器"）时不用规定类型，一个变量今天装数字、明天装文字都行。自由是自由，代价是坑多——本页就把类型体系与著名的"隐式转换坑"一次讲透。

### 它是什么：七种原始类型与对象类型

JS 的值分两大阵营。

**原始类型（primitive，最小的、不可再拆的数据单位）**共七种：

- **number**：数字，整数小数都算，比如 `42`、`3.14`；
- **string**：字符串（一串文字），比如 `'旺财'`；
- **boolean**：布尔值，只有 `true` 和 `false` 两个，表示"是 / 否"；
- **undefined**：变量声明了但还没赋值时的默认值，意思是"还没定义"；
- **null**：表示"故意留空"，通常由程序员主动赋值；
- **symbol**（ES6 新增）：生成全局独一无二的值，当唯一标识用，入门阶段见得少；
- **bigint**：能表示超大的整数。

**对象类型（也叫引用类型）**：除上面七种之外的一切——普通对象、数组、函数都是对象。它和原始类型最关键的区别在**存储方式**：原始类型变量里直接装"值"；对象变量里装的是"地址"（对象在内存里的位置），复制变量只是复制了一份地址。

<figure>
  <svg width="100%" viewBox="0 0 560 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="原始类型与引用类型的存储差异">
    <rect x="20" y="26" width="240" height="210" rx="10" fill="#eff6ff" stroke="#3b82f6" stroke-width="2"/>
    <text x="140" y="54" font-size="15" text-anchor="middle" fill="#1d4ed8">原始类型：变量直接存值</text>
    <rect x="46" y="76" width="84" height="36" rx="6" fill="#fff" stroke="#64748b" stroke-width="1.5"/>
    <text x="88" y="99" font-size="13" text-anchor="middle" fill="#334155">a = 5</text>
    <rect x="152" y="76" width="84" height="36" rx="6" fill="#fff" stroke="#64748b" stroke-width="1.5"/>
    <text x="194" y="99" font-size="13" text-anchor="middle" fill="#334155">b = 5</text>
    <text x="140" y="150" font-size="12" text-anchor="middle" fill="#64748b">let a = 5; let b = a</text>
    <text x="140" y="170" font-size="12" text-anchor="middle" fill="#64748b">复制的是值本身</text>
    <text x="140" y="190" font-size="12" text-anchor="middle" fill="#64748b">改 a 不影响 b</text>
    <rect x="300" y="26" width="240" height="210" rx="10" fill="#fef2f2" stroke="#ef4444" stroke-width="2"/>
    <text x="420" y="54" font-size="15" text-anchor="middle" fill="#b91c1c">引用类型：变量存地址</text>
    <rect x="326" y="76" width="96" height="36" rx="6" fill="#fff" stroke="#64748b" stroke-width="1.5"/>
    <text x="374" y="99" font-size="13" text-anchor="middle" fill="#334155">obj → 地址</text>
    <rect x="356" y="146" width="150" height="40" rx="6" fill="#fff" stroke="#94a3b8" stroke-width="1.5"/>
    <text x="431" y="171" font-size="13" text-anchor="middle" fill="#334155">{ name: '旺财' }</text>
    <line x1="374" y1="112" x2="416" y2="146" stroke="#ef4444" stroke-width="2"/>
    <polygon points="416,146 406,140 411,132" fill="#ef4444"/>
    <text x="420" y="212" font-size="12" text-anchor="middle" fill="#64748b">复制的是"钥匙"（地址），房子只有一套</text>
  </svg>
  <figcaption>原始类型按值复制、互不影响；引用类型复制的是地址，两个变量指向堆里同一个对象。</figcaption>
</figure>

### 为什么 0.1 + 0.2 不等于 0.3

打开控制台输入 `0.1 + 0.2`，结果是 `0.30000000000000004`。这不是 JS 算错了，而是所有主流语言共用的数字标准 **IEEE754**（用二进制表示小数的格式）造成的：二进制写不出精确的 0.1 和 0.2——就像十进制写不出 1/3 一样，只能是无限循环——于是只能存"近似值"，两个近似值一相加，误差就露出来了。

工程上的解法是"允许极小误差"。JS 内置了 `Number.EPSILON`（可容忍的最小精度差）：

```js
function nearlyEqual(a, b) {
  // 两数之差小于极小量，就认为相等
  return Math.abs(a - b) < Number.EPSILON
}
nearlyEqual(0.1 + 0.2, 0.3) // true
```

### 怎么判断类型：typeof 与它的两个坑

**typeof** 是一个运算符（对值做计算并返回结果的符号），返回类型名字符串：`typeof 42` 得 `'number'`。但它有两个著名的坑：

- `typeof null` 返回 `'object'`——上古时期的 bug，为了兼容旧网页永远改不了。判断 null 请直接写 `x === null`；
- `typeof [1, 2, 3]` 也是 `'object'`——数组本来就是对象的一种，判断数组要用 `Array.isArray(arr)`。

函数比较特殊：`typeof fn` 返回 `'function'`，这是唯一能被 typeof 单独认出来的引用类型。想知道"某个对象是不是某个类的实例"，用 `instanceof`，它沿着原型链查找——学到[原型链](#/t/s1-js-prototype)那页你会彻底明白它的原理。

### 隐式转换：== 背后藏着的"自动加工"

`==`（宽松相等）在比较前，如果发现两边类型不同，会**偷偷转换类型**再比，这就叫**隐式转换**。主要规则四条：

1. 字符串遇到数字：字符串被 `ToNumber`（转成数字）——`'5' == 5` 为 true，`'' == 0` 也为 true（空字符串转成 0）；
2. 布尔值参与比较：先转数字，`true` 变 1、`false` 变 0；
3. 对象参与比较：先做 `ToPrimitive`（把对象转成原始值，大致是先调 `valueOf` 再调 `toString`），所以 `[] == false` 居然是 true；
4. 两个特例：`null == undefined` 为 true；`NaN`（Not a Number，非法数学运算的结果，比如 `'abc' - 1`）和任何值都不相等，包括它自己。

`===`（全等）则完全不做转换：类型不同，直接 false。**新手的保命法则：一律用 `===` 和 `!==`**，需要转类型时自己明确写 `Number(x)`、`String(x)`，把"自动加工"变成"手动加工"。

### 常见误区

- 用 `==` 判断一个数是不是 NaN——结果永远是 false，请用 `Number.isNaN(x)`；
- `'5' + 3` 得 `'53'`（加号一遇到字符串就变成拼接），`'5' - 3` 却得 `2`（减号只做数学）——同一个家族的符号两种脾气，这正是推荐显式转换的原因；
- 把 `0.1 + 0.2 === 0.3` 写进业务判断——永远不会成立，原因见上一小节。

## 生活类比

**类比一：现金与房门钥匙。** 原始类型像现金：你给我一百块，我复制的是"钱本身"，我的钱包和你的钱包互不干扰。引用类型像房门钥匙：你配一把钥匙给朋友，房子还是同一套——朋友进门把沙发搬走了，你回家也会发现沙发没了。`const obj2 = obj1` 复制的是钥匙而不是房子，所以改 `obj2.name` 时 `obj1.name` 跟着变，新手最常在这里翻车。

**类比二：严格保安与"熟人"保安。** `===` 是严格保安：核对证件类型和号码，护照和身份证号码再像也不通融。`==` 是"讲人情"的保安：看脸差不多就放行——`'5' == 5` 放行了，`'' == 0` 放行了，连 `[] == false` 都放行了。方便是真方便，放错人也是真放错，所以重要场合（业务判断）必须用严格保安。

## 交互动画

下面这台"隐式转换演示机"里放了五条最经典的坑题表达式。逐条点击左边的表达式切换，看每一步的转换说明：先转谁、转成什么、为什么最后是这个结果。全部看完后回头想一想：如果把 `==` 换成 `===`，这五条里有几条会立刻变成 false？

::anim type-coerce-lab
```json
{"expressions":[{"code":"'5' == 5","steps":["== 发现两边类型不同，触发隐式转换","字符串转数字：ToNumber('5') = 5","5 == 5，结果为真"],"result":true},{"code":"'' == 0","steps":["空字符串转数字：ToNumber('') = 0","0 == 0，结果为真"],"result":true},{"code":"null == undefined","steps":["规范特例：null 与 undefined 相互相等，且不做数字转换","结果为真"],"result":true},{"code":"NaN == NaN","steps":["NaN 与任何值都不相等，包括它自己","结果为假"],"result":false},{"code":"'5' === 5","steps":["=== 不做任何转换，先比类型","字符串和数字类型不同，直接为假"],"result":false}]}
```

## 动手检验

学完就练，三道小题检验你是不是真的认清了类型与转换的坑（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：无——本页是 JavaScript 学习线的起点，会打开浏览器就行。
- **后置知识**：[作用域与闭包](#/t/s1-js-scope-closure) —— 类型回答"值长什么样"，作用域回答"变量存在哪里、谁能看到它"，两者合起来才是 JS 基础的完整地基。
- **横向联系**（跨阶段）：[TypeScript 类型系统基础](#/t/s2-ts-basics) —— JS 的类型错误要等运行时才爆炸，TypeScript 把类型检查提前到你写代码的那一刻，正是冲着本页这些坑来的。

## 记忆锚点

> 🧠 **口诀**：类型判断用全等，隐式转换藏大坑
>
> 🃏 **复习卡片**
> **问**：0.1+0.2 为什么不等于 0.3？如何判断？
> **答**：JS 数字是 IEEE754 双精度浮点，二进制无法精确表示 0.1 和 0.2，相加产生误差；可用 Number.EPSILON 比较误差或 toFixed 处理展示。
