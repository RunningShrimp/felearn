---
id: s2-ts-generics
title: TypeScript 泛型
stage: 2
deps: [s2-ts-basics]
tags: [typescript, 泛型, 复用, 类型安全]
anchor: "类型当参数传，extends 加约束"
card_q: "泛型解决了什么问题？"
card_a: "让同一逻辑适配多种类型而不丢类型信息：用 any 会放弃检查，用联合类型要穷举；泛型把类型变成参数，调用时自动推导，兼得复用与安全。"
related: [s2-ts-utility-types, s1-js-es6]
---

# TypeScript 泛型

## 小白讲解

### 它是什么：把"类型"也变成参数

你已经会写普通参数：`function f(x)` 里的 x 是**值的占位符**，调用时才确定具体值。泛型（generics）做的是同一件事，只不过占位的是**类型**：`function f<T>(x: T): T` 里的 T 就是类型占位符（习惯用 T，是 Type 的首字母，写成 U、Item 也完全可以）。调用时传什么类型，T 就代表什么类型——**把类型当参数传**，这就是泛型的全部思想。

### 为什么需要它：any 与复制粘贴都不是好路

想写一个"原样返回传入值"的函数，不用泛型你只有两条烂路。第一条：写 `function identity(x: any): any`——any（任意类型，代表"放弃类型检查"）确实什么都能传，但返回值类型也是 any，调用方拿到结果后随便点什么都编译通过，上一页铺好的保护网形同虚设。第二条：为每种类型复制一份——`identityString`、`identityNumber`……逻辑一模一样却抄了 N 份，改一处漏一处。泛型让你**一份逻辑适配多种类型，还一点不丢类型信息**，复用与安全兼得。

```ts
function identity<T>(x: T): T {
  return x
}
const a = identity('hi')    // T 被自动推导为 string，a 的类型是 string
const b = identity(42)      // T 被自动推导为 number，b 的类型是 number
```

<figure>
  <svg width="100%" viewBox="0 0 620 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="泛型函数类型推导示意图">
    <text x="310" y="24" font-size="14" font-weight="bold" text-anchor="middle" fill="#5b21b6">泛型 = 类型的占位符 T，调用时才确定</text>
    <rect x="24" y="46" width="160" height="44" rx="8" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.5"/>
    <text x="104" y="64" font-size="12" text-anchor="middle" fill="#334155">identity('hi')</text>
    <text x="104" y="81" font-size="11" text-anchor="middle" fill="#64748b">传入 string</text>
    <rect x="24" y="160" width="160" height="44" rx="8" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.5"/>
    <text x="104" y="178" font-size="12" text-anchor="middle" fill="#334155">identity(42)</text>
    <text x="104" y="195" font-size="11" text-anchor="middle" fill="#64748b">传入 number</text>
    <line x1="184" y1="68" x2="238" y2="105" stroke="#8b5cf6" stroke-width="1.5"/>
    <line x1="184" y1="182" x2="238" y2="145" stroke="#8b5cf6" stroke-width="1.5"/>
    <rect x="240" y="100" width="180" height="50" rx="10" fill="#ede9fe" stroke="#8b5cf6" stroke-width="2"/>
    <text x="330" y="121" font-size="13" font-weight="bold" text-anchor="middle" fill="#5b21b6">identity&lt;T&gt;</text>
    <text x="330" y="139" font-size="11" text-anchor="middle" fill="#6d28d9">同一份逻辑，T 随调用变化</text>
    <line x1="420" y1="105" x2="474" y2="68" stroke="#16a34a" stroke-width="1.5"/>
    <line x1="420" y1="145" x2="474" y2="182" stroke="#16a34a" stroke-width="1.5"/>
    <rect x="476" y="46" width="130" height="44" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="541" y="64" font-size="12" text-anchor="middle" fill="#166534">返回 string</text>
    <text x="541" y="81" font-size="11" text-anchor="middle" fill="#15803d">能点出 toUpperCase</text>
    <rect x="476" y="160" width="130" height="44" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="541" y="178" font-size="12" text-anchor="middle" fill="#166534">返回 number</text>
    <text x="541" y="195" font-size="11" text-anchor="middle" fill="#15803d">能点出 toFixed</text>
  </svg>
  <figcaption>同一个泛型函数：传 string 得 string，传 number 得 number，返回值类型始终精确。</figcaption>
</figure>

### 调用时靠"类型推导"

注意上面两次调用都没写 `<string>`——TypeScript 会从实参**自动推导（inference，指编译器根据传入值反推类型）**出 T 是什么。显式标注常用于两种情况：一是字面量收窄，比如想拿到精确的 `identity<'hi'>('hi')` 而不是宽泛的 string 类型；二是参数与返回类型无关联时。多数场景都交给推导，代码更清爽。

### 泛型接口与默认值

泛型不只用在函数上。接口和类型别名同样可以带类型参数，这在描述"容器"时特别好用：

```ts
interface Box<T = string> {   // = string 是默认值：不传就用它
  content: T
}
const b1: Box = { content: '默认是字符串' }
const b2: Box<number> = { content: 100 }
```

请求封装是经典场景：`interface Res<T> { code: number; data: T }`，用户接口的 data 是用户对象，订单接口的 data 是订单数组，一个 Res 全搞定。

### 泛型约束：extends 给 T 划底线

有时你需要在函数体里访问 T 的某个成员，比如 `x.length`。直接写 TS 会报错"T 上不存在 length"——因为它可能是任何类型。**泛型约束（constraint）**用 extends 解决：声明"T 必须满足某个结构"才允许传进来。

```ts
function logLen<T extends { length: number }>(x: T) {
  console.log(x.length)   // ✅ 约束保证一定有 length
}
logLen('hello')      // ✅ string 有 length
logLen([1, 2, 3])    // ✅ 数组有 length
logLen(123)          // ❌ number 没有 length，编译报错
```

### 常见误区

- **误区一：泛型参数必须叫 T。** T 只是社区习惯，K、V、U、Item 都行；多个泛型时常用 T、U 区分，如 `function pair<T, U>(a: T, b: U)`。
- **误区二：泛型是运行时机制，会拖慢程序。** 泛型和类型注解一样在编译后被擦除，运行的仍是普通 JS，零运行时开销。
- **误区三：泛型约等于 any。** 方向完全相反：any 是"现在就不检查"，泛型是"晚一点再确定，但照查不误"——一个是放弃，一个是延后。

## 生活类比

**类比一：冰格模具。** 同一副冰格，倒水冻出来是冰块，倒果汁冻出来是果汁冰——模具（函数逻辑）只此一副，原料（类型）你来定，而且**端出来之前你就知道里面冻的是什么**，绝不会拿错。any 版相当于"随便倒点啥"：端出来是什么只能靠尝（运行时才知道），没准还混进了洗衣粉。给 T 加 extends 约束，则相当于模具上刻着"只收液体"——你想倒一把豆子进去，格子本身先把你拦下来。

**类比二：酒店前台订房。** 你订"大床房"前台就给大床房，订"双床房"就给双床房——房型是参数（泛型 T），房卡（返回值）与房型严格对应，进门之前你就知道屋里是几张床。要是前台只说"放心，给你一间房"（any），你可能拖家带口进了单人房，行李箱都打不开，到门口才发现——这就是"运行时才炸"。而 extends 约束相当于酒店规定"本店所有房型必须带窗户"，没有窗户的房型（不满足约束的类型）在预订环节就直接被拒。

## 交互动画

下面的步骤播放器把 identity 函数从 any 版逐步升级为泛型版：点「下一步」，先看 any 版如何在返回值上"隐藏所有错误"，再看 T 占位符如何接管、类型推导如何省掉手动标注，接着看 extends 约束把 123 拒之门外，最后看默认值怎么让泛型接口开箱即用。请重点观察每一步里"编辑器反应"的变化。

::anim steps-player
```json
{"steps":[{"title":"第 1 步：any 版埋雷","html":"<code>function identity(x: any): any { return x }</code><br>拿到返回值后调用 <code>r.toFixed(2)</code>，即使 r 其实是字符串也不报错","note":"any 把类型信息弄丢，检查形同虚设"},{"title":"第 2 步：类型变成参数","html":"<code>function identity&lt;T&gt;(x: T): T { return x }</code><br>T 是类型占位符：调用时传什么类型，T 就代表什么类型","note":"从此一份逻辑服务所有类型"},{"title":"第 3 步：自动推导","html":"<code>identity('hi')</code> 不用手写泛型参数，TS 自动推导 T = string，返回值自然是 string","note":"多数场景交给推导，无需显式标注"},{"title":"第 4 步：extends 划底线","html":"<code>function logLen&lt;T extends { length: number }&gt;(x: T)</code><br><code>logLen(123)</code> 立刻标红：number 没有 length 属性","note":"约束 = 提前声明 T 必须满足的结构"},{"title":"第 5 步：默认值兜底","html":"<code>interface Box&lt;T = string&gt; { content: T }</code><br>不传类型参数就用 string，传了则覆盖默认值","note":"默认值让泛型接口开箱即用"}]}
```

## 动手检验

三道小题检验你是否真会"传类型、加约束"（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[TypeScript 类型系统基础](#/t/s2-ts-basics) —— 泛型建立在类型注解与 interface 之上，先会"贴标签"，才能让标签变成参数。
- **后置知识**：[TypeScript 工具类型](#/t/s2-ts-utility-types) —— Partial/Pick 等内置工具类型，全部是"泛型 + 类型运算"的产物。
- **横向联系**（跨阶段）：[Vue3 组合式 API](#/t/s3-vue-composition) —— ref<number>()、defineProps<{...}>() 的类型推导，正是泛型在框架里的日常实战。

## 记忆锚点

> 🧠 **口诀**：类型当参数传，extends 加约束
>
> 🃏 **复习卡片**
> **问**：泛型解决了什么问题？
> **答**：让同一逻辑适配多种类型而不丢类型信息：用 any 会放弃检查，用联合类型要穷举；泛型把类型变成参数，调用时自动推导，兼得复用与安全。
