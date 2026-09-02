---
id: s2-ts-basics
title: TypeScript 类型系统基础
stage: 2
deps: [s1-js-types, s1-js-es6]
tags: [typescript, 类型系统, interface, 收窄]
anchor: "先注解后收窄，类型即文档"
card_q: "interface 和 type 有什么区别？"
card_a: "两者都能描述对象结构；interface 可声明合并、可被 extends，type 支持联合/交叉/条件等类型运算。日常对象用 interface，需要类型运算时用 type。"
related: [s2-ts-generics]
---

# TypeScript 类型系统基础

## 小白讲解

### 它是什么：JavaScript 的超集，写完要编译成 JS

先记住两个最重要的前提。第一，**TypeScript 不是一门全新的语言，它是 JavaScript 的超集（superset，意思是 JS 能写的它全都能写，它只是在 JS 之上"加料"）**。加的料是什么？主要是**类型系统**——一套给代码"贴类型标签"的规则，让工具在你运行代码之前就帮你抓住错误。你在 ES6+ 新特性页学过的箭头函数、解构、模板字符串，在 TS 里原样可用。

第二，**浏览器不认识 TypeScript，它只认 JavaScript**。所以 `.ts` 文件写完必须先经过**编译**（compile，指用 TypeScript 编译器把 .ts 文件翻译成 .js 文件的过程，也叫转译），浏览器拿到编译产物后才能真正运行。顺带一提：编译时所有类型标注会被**完全擦除**，最终运行的其实就是"干净的 JS"。这意味着 TS 不会让网页多出任何新功能，它的全部价值都发生在**写代码的阶段**。

### 为什么需要它：动态类型要等运行时才炸

[JS 类型与隐式转换](#/t/s1-js-types) 告诉过你，JS 是**动态类型**语言：变量是什么类型，要等代码真正跑起来才知道。于是一个 `pay('一百')` 的手滑，能安安静静算出 `NaN` 上线，直到用户投诉才被发现。TS 的解法是**类型注解**（type annotation，写在变量名或参数后面的 `: 类型` 标注）：把"这个位置应该是什么类型"提前声明出来，TS 编译器逐行核对，不匹配就标红。错误的暴露时间从"上线之后"提前到了"敲代码之时"。

```ts
function pay(price: number) {   // : number 就是类型注解
  return price * 0.9
}
pay(100)    // ✅ 通过
pay('100')  // ❌ 编辑器立刻标红：string 不能赋给 number
```

<figure>
  <svg width="100%" viewBox="0 0 620 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="JS 与 TS 运行流程对比图">
    <text x="16" y="26" font-size="14" font-weight="bold" fill="#64748b">JavaScript：直接运行</text>
    <rect x="16" y="36" width="120" height="44" rx="8" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.5"/>
    <text x="76" y="62" font-size="13" text-anchor="middle" fill="#334155">写 main.js</text>
    <line x1="136" y1="58" x2="176" y2="58" stroke="#94a3b8" stroke-width="1.5" marker-end="url(#arr1)"/>
    <rect x="178" y="36" width="150" height="44" rx="8" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.5"/>
    <text x="253" y="62" font-size="13" text-anchor="middle" fill="#334155">浏览器直接运行</text>
    <line x1="328" y1="58" x2="368" y2="58" stroke="#94a3b8" stroke-width="1.5"/>
    <rect x="370" y="36" width="180" height="44" rx="8" fill="#fee2e2" stroke="#ef4444" stroke-width="1.5"/>
    <text x="460" y="54" font-size="12" text-anchor="middle" fill="#b91c1c">传错类型没人拦</text>
    <text x="460" y="71" font-size="12" text-anchor="middle" fill="#b91c1c">运行时才发现 NaN</text>
    <text x="16" y="130" font-size="14" font-weight="bold" fill="#7c3aed">TypeScript：先编译检查，再运行</text>
    <rect x="16" y="140" width="160" height="44" rx="8" fill="#ede9fe" stroke="#8b5cf6" stroke-width="1.5"/>
    <text x="96" y="166" font-size="13" text-anchor="middle" fill="#5b21b6">写 main.ts（带类型）</text>
    <line x1="176" y1="162" x2="216" y2="162" stroke="#8b5cf6" stroke-width="1.5"/>
    <rect x="218" y="140" width="150" height="44" rx="8" fill="#ede9fe" stroke="#8b5cf6" stroke-width="1.5"/>
    <text x="293" y="158" font-size="13" text-anchor="middle" fill="#5b21b6">编译器逐行检查</text>
    <text x="293" y="175" font-size="11" text-anchor="middle" fill="#6d28d9">编辑器同步标红</text>
    <line x1="368" y1="162" x2="408" y2="162" stroke="#8b5cf6" stroke-width="1.5"/>
    <rect x="410" y="140" width="180" height="44" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="500" y="158" font-size="13" text-anchor="middle" fill="#166534">编译成 main.js</text>
    <text x="500" y="175" font-size="11" text-anchor="middle" fill="#15803d">类型注解已擦除，浏览器正常运行</text>
    <line x1="293" y1="184" x2="293" y2="212" stroke="#ef4444" stroke-width="1.5"/>
    <rect x="218" y="212" width="150" height="30" rx="6" fill="#fee2e2" stroke="#ef4444" stroke-width="1.5"/>
    <text x="293" y="232" font-size="12" text-anchor="middle" fill="#b91c1c">❌ 类型不符，编译拦截</text>
  </svg>
  <figcaption>JS 错误要到运行时才暴露；TS 在编译阶段就把类型错误拦下，编译产物仍是普通 JS。</figcaption>
</figure>

### 描述对象结构：interface 与 type

真实项目里最多的不是单个数字，而是"对象该长什么样"。TS 提供两种写法：**interface（接口）**和 **type（类型别名，type alias）**，都能声明"这个对象必须有哪些字段、各是什么类型"。

```ts
interface Order {
  id: number
  amount: number
  remark?: string        // ? 表示可选字段，可以不传
}
const o: Order = { id: 1, amount: 99 }
o.amout   // ❌ 拼错字段名立刻报错，还提示「你是不是想写 amount」
```

两者日常可以互换，差别在细节：interface 可以被 `extends` 继承、同名声明会自动合并；type 更全能，还能定义联合、交叉这些"运算出来的类型"。常见约定是：**描述对象结构用 interface，需要类型运算时用 type**。

### 类型可以组合：联合、字面量与交叉

**联合类型（union type）**用 `|` 连接，表示"是其中之一"：`let age: number | string` 既能存 18 也能存 `'18'`。联合的绝配是**字面量类型**——把取值范围锁死成几个具体值：

```ts
let role: 'admin' | 'guest' = 'guest'
role = 'vip'   // ❌ 'vip' 不在允许的取值列表里
```

**交叉类型（intersection type）**用 `&` 连接，表示"同时满足"：`type A = { id: number } & { name: string }`，得到的新类型两个字段都必须有。

### 类型收窄：先判断，再放心使用

联合类型带来新问题：一个 `string | number` 的值，到底能不能调 `toUpperCase()`？TS 的答案是**类型收窄（narrowing）**——在 if 判断之后，TS 会自动把类型"缩小"到当前分支匹配的那一种：

```ts
function show(x: string | number) {
  if (typeof x === 'string') {
    x.toUpperCase()   // ✅ 这里 TS 已确认 x 是 string
  } else {
    x.toFixed(2)      // ✅ 这里一定是 number
  }
}
```

### 常见误区

- **误区一：TS 会让网页更安全、运行时也在检查类型。** 不会。编译后注解全部擦除，运行的就是普通 JS，没有任何类型检查开销；类型是"开发期的保护网"，不是"运行期的保险丝"。
- **误区二：加了类型注解会改变程序逻辑。** 注解只是说明书，不参与计算，删掉所有注解，程序行为完全不变。
- **误区三：搞不定就 any。** any 表示"放弃类型检查"，等于在保护网上剪了个洞，应把它当最后手段，而不是万能钥匙。

## 生活类比

**类比一：入职登记表模板。** 人事部发的登记表就像 interface：表格上印死了"姓名（文本）、年龄（数字）、入职日期（日期）"这些格子，还有两格标注"选填"。你填表时在年龄栏写下"十八岁整，属虎，乐观开朗"——人事当场把表退回："格式不对，重填。"这就是 TS 的编译报错：**不用等你入职工作半年（程序运行）才发现信息有问题，交表那一刻（编译时）就拦下**。而 JS 相当于"口头报名"，说什么收什么，等发工资那天才发现年龄栏根本没法用。

**类比二：医院分诊台。** 病人走进医院说"我可能胃疼也可能牙疼"，这就像联合类型——两种可能并存。分诊护士不会直接开药，而是先量体温、问诊，**确认**你属于哪一科之后才对症处理——这就是类型收窄：先判断（typeof / if），后使用。跳过分诊直接开药，就可能胃药牙药一起吃；同样，不对联合类型收窄就直接调方法，TS 会在每一处提醒你"还不知道它是什么类型，不能这么调"。

## 交互动画

下面的步骤播放器演示"同一段 JS 如何一步步穿上类型盔甲"：点「下一步」依次观看——裸奔的 JS 传错参数无人拦截 → 加上参数注解后编辑器标红 → 用 interface 锁死对象结构 → 用字面量联合限定取值 → 最后用 if 收窄让联合类型安心可用。每一步请重点观察"编辑器的反应"变化，这正是 TypeScript 的全部价值所在。

::anim steps-player
```json
{"steps":[{"title":"第 1 步：裸奔的 JS","html":"<code>function pay(price) { return price * 0.9 }</code><br>同事手滑调用 <code>pay('一百')</code>，程序照常运行，结果算出 <code>NaN</code>，没有任何提醒","note":"动态类型：错误要等到运行时才炸"},{"title":"第 2 步：加上参数注解","html":"<code>function pay(price: number) { return price * 0.9 }</code><br>编辑器立刻在 <code>pay('一百')</code> 下画红线：string 不能赋给 number","note":"检查发生在敲代码与编译时，不用等运行"},{"title":"第 3 步：interface 锁结构","html":"<code>interface Order { id: number; amount: number }</code><br>写成 <code>order.amout</code>（拼错）瞬间报错，并提示「你是不是想写 amount」","note":"类型就是一份会自动检查的文档"},{"title":"第 4 步：字面量联合锁取值","html":"<code>let role: 'admin' | 'guest' = 'guest'</code><br>赋值 <code>role = 'vip'</code> 这种不在列表里的值直接标红","note":"把取值范围锁死成几个合法值"},{"title":"第 5 步：先收窄再使用","html":"<code>if (typeof x === 'string') { x.toUpperCase() }</code><br>if 之后 TS 知道 x 一定是 string，字符串方法随便调","note":"类型收窄：先判断，再放心用"}]}
```

## 动手检验

学完就练：三道小题检验你是否真的分清了"编译时"与"运行时"、interface 与联合类型的边界（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[JS 类型与隐式转换](#/t/s1-js-types) —— TS 的注解正是在给 JS 的七种基本类型与对象类型"立规矩"，不熟悉它们寸步难行（ES6+ 新特性同样要先掌握）。
- **后置知识**：[TypeScript 泛型](#/t/s2-ts-generics) —— 学会贴类型标签后，下一步是把类型变成"参数"，让一套逻辑安全地服务多种类型。
- **横向联系**（跨阶段）：[React 状态管理（Redux/Zustand）](#/t/s3-react-state) —— 框架里 state 与 action 的类型安全，全靠本页的 interface、联合与字面量类型兜底。

## 记忆锚点

> 🧠 **口诀**：先注解后收窄，类型即文档
>
> 🃏 **复习卡片**
> **问**：interface 和 type 有什么区别？
> **答**：两者都能描述对象结构；interface 可声明合并、可被 extends，type 支持联合/交叉/条件等类型运算。日常对象用 interface，需要类型运算时用 type。
