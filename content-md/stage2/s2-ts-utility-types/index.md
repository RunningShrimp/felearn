---
id: s2-ts-utility-types
title: TypeScript 工具类型
stage: 2
deps: [s2-ts-generics]
tags: [typescript, 工具类型, 映射类型, 条件类型]
anchor: "keyof 取键映射变，条件 infer 再推导"
card_q: "Partial<T> 是如何实现的？"
card_a: "用映射类型遍历 T 的所有键：type Partial<T> = { [K in keyof T]?: T[K] }，keyof 取键联合，in 遍历映射，? 变可选。"
related: [s2-ts-basics]
---

# TypeScript 工具类型

## 小白讲解

### 它是什么：类型世界的"加工机"

前两页你已经会给类型"贴标签"、把类型当参数传。这一页学的是**改造类型**：拿一个已有类型当原料，加工出另一个新类型。TS 内置了一整箱这样的加工机，统称**工具类型（utility types）**——`Partial<T>`、`Pick<T, K>`、`Omit<T, K>`、`Record<K, V>`、`ReturnType<T>` 等。它们全部建立在三块地基上：keyof、映射类型、条件类型。看懂地基，所有工具类型你都能自己亲手推出来。

### 地基一：keyof——把键名变成联合类型

keyof（取键操作符）作用于一个类型，得到它所有键名组成的**联合类型**，回答的问题是："这个对象的键都有哪些？"

```ts
type User = { id: number; name: string; vip: boolean }
type UserKeys = keyof User   // 'id' | 'name' | 'vip'
```

### 地基二：映射类型——in 遍历改造每个字段

映射类型（mapped type）用 `in` 遍历一个键联合，对每个字段做同样的改造，像流水线加工每一个零件：

```ts
type Clone<T> = { [K in keyof T]: T[K] }        // 逐键复制，得到同构新类型
type MyPartial<T> = { [K in keyof T]?: T[K] }   // 加一个 ?，所有字段变可选
```

这就是官方 Partial 的真身——**keyof 取键、in 遍历、? 改造**，一行完事。把 `?` 换成 `-?`（去掉可选修饰）就是 Required（全部变必选）。原类型从头到尾没有被修改，产物是一个全新的类型。

### 地基三：条件类型——类型版的三目运算符，配 infer 抽取

条件类型（conditional type）写法类似三目表达式：`T extends U ? A : B`——满足就取 A，否则取 B。配合 infer（推断关键字，在条件分支里"声明一个待抽取的占位"），还能从复合类型里抽取一部分，比如从函数类型里抽返回值：

```ts
type MyReturnType<T> = T extends (...args: any[]) => infer R ? R : never
```

内置的 ReturnType 就是这个原理：T 是函数就 infer 出返回值 R，否则给 never（空集，表示"没有这种类型"）。注意口径区分：教学版 MyReturnType 用 never 兜底便于理解；官方 ReturnType 给 T 加了函数约束、兜底写的是 any，实践中几乎不会走到兜底分支。

顺带一提，Record 适合"字典/枚举映射"的场景：键集合固定、值类型统一时，一句话就能描述整张映射表。理解工具类型的心智模型是"类型层的函数"——普通函数吃值吐值，工具类型吃类型吐类型，同一个抽象在类型层重演一遍而已。

<figure>
  <svg width="100%" viewBox="0 0 620 280" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="工具类型加工流水线示意图">
    <rect x="20" y="105" width="150" height="80" rx="10" fill="#f1f5f9" stroke="#64748b" stroke-width="1.5"/>
    <text x="95" y="132" font-size="13" font-weight="bold" text-anchor="middle" fill="#334155">原料：User</text>
    <text x="95" y="152" font-size="11" text-anchor="middle" fill="#64748b">id / name / vip</text>
    <text x="95" y="170" font-size="11" text-anchor="middle" fill="#64748b">三栏全必填</text>
    <line x1="170" y1="70" x2="264" y2="70" stroke="#8b5cf6" stroke-width="1.5"/>
    <line x1="170" y1="145" x2="264" y2="145" stroke="#16a34a" stroke-width="1.5"/>
    <line x1="170" y1="220" x2="264" y2="220" stroke="#f59e0b" stroke-width="1.5"/>
    <rect x="266" y="46" width="140" height="48" rx="8" fill="#ede9fe" stroke="#8b5cf6" stroke-width="1.5"/>
    <text x="336" y="68" font-size="12" font-weight="bold" text-anchor="middle" fill="#5b21b6">Partial&lt;User&gt;</text>
    <text x="336" y="84" font-size="10" text-anchor="middle" fill="#6d28d9">全部字段变可选</text>
    <rect x="266" y="121" width="140" height="48" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="336" y="143" font-size="12" font-weight="bold" text-anchor="middle" fill="#166534">Pick&lt;User,'name'&gt;</text>
    <text x="336" y="159" font-size="10" text-anchor="middle" fill="#15803d">只挑出 name 字段</text>
    <rect x="266" y="196" width="140" height="48" rx="8" fill="#fef3c7" stroke="#f59e0b" stroke-width="1.5"/>
    <text x="336" y="218" font-size="12" font-weight="bold" text-anchor="middle" fill="#b45309">Omit&lt;User,'vip'&gt;</text>
    <text x="336" y="234" font-size="10" text-anchor="middle" fill="#b45309">去掉 vip，其余保留</text>
    <line x1="406" y1="70" x2="460" y2="70" stroke="#8b5cf6" stroke-width="1.5"/>
    <line x1="406" y1="145" x2="460" y2="145" stroke="#16a34a" stroke-width="1.5"/>
    <line x1="406" y1="220" x2="460" y2="220" stroke="#f59e0b" stroke-width="1.5"/>
    <rect x="462" y="46" width="140" height="48" rx="8" fill="#fff" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="4 3"/>
    <text x="532" y="66" font-size="11" text-anchor="middle" fill="#334155">id?: number</text>
    <text x="532" y="82" font-size="11" text-anchor="middle" fill="#334155">name?: string …</text>
    <rect x="462" y="121" width="140" height="48" rx="8" fill="#fff" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="4 3"/>
    <text x="532" y="141" font-size="11" text-anchor="middle" fill="#334155">{ name: string }</text>
    <text x="532" y="157" font-size="11" text-anchor="middle" fill="#334155">单字段新类型</text>
    <rect x="462" y="196" width="140" height="48" rx="8" fill="#fff" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="4 3"/>
    <text x="532" y="216" font-size="11" text-anchor="middle" fill="#334155">{ id, name }</text>
    <text x="532" y="232" font-size="11" text-anchor="middle" fill="#334155">两字段新类型</text>
    <text x="310" y="26" font-size="13" font-weight="bold" text-anchor="middle" fill="#334155">同一份原料，加工出不同成品，原料本身不被修改</text>
  </svg>
  <figcaption>工具类型像加工流水线：Partial/Pick/Omit 都从 User 加工出新类型，原类型不变。</figcaption>
</figure>

### 高频工具类型速查

```ts
type User = { id: number; name: string; vip: boolean }

Partial<User>                  // 全部字段可选：适合「只改一部分」的更新参数/草稿表单
Required<User>                 // 全部字段必选：Partial 的反面
Pick<User, 'name' | 'vip'>     // 只挑指定字段：适合精简的展示模型
Omit<User, 'vip'>              // 排除指定字段，其余保留：与 Pick 一体两面
Record<'a' | 'b', number>      // 用键集合造对象，值统一为 number：适合字典/映射表
ReturnType<() => string>       // 取函数返回值类型，得到 string
```

### 常见误区

- **误区一：Partial 会"传染"嵌套对象。** 不会，它是**浅层**的：`profile: { city: string }` 里的 profile 变可选了，但里面的 city 仍是必填。需要深层可选得自己定义 DeepPartial 递归处理。
- **误区二：工具类型会在运行时干活。** 不会。它们只在编译期做类型运算，编译产物 JS 里没有它们的任何痕迹，零运行时开销。
- **误区三：Omit 和 Pick 毫无关系。** 其实 `Omit<T, K>` 等价于 `Pick<T, Exclude<keyof T, K>>`——一个是"留谁"，一个是"去谁"，是同一枚硬币的两面。

## 生活类比

**类比一：行政做表格。** 公司花名册（User：姓名、手机、工号三栏全必填）是原料。行政要做"团建报名表"，只想让人填姓名和手机、而且可以到场再补填——先 Pick 挑出两栏、再 Partial 全变选填；做"访客登记表"时不该出现工号——Omit 去掉它。**同一份原始数据，按用途裁剪出不同表格**，而原版花名册一张都没动过——工具类型也从不修改原类型，只产出新类型。

**类比二：快递分拣流水线。** 包裹（每个字段）进流水线：先扫码登记生成全部运单清单（keyof 列出所有键名），再上传送带逐件处理（in 映射：每一件都做同样的加工），中途遇到分拣岔口按规则改道（条件类型：满足规则走 A 道，否则走 B 道）。整条流水线跑完，出来的是贴好新标签的新包裹（新类型），原有包裹原封不动。infer 则像"从包裹上撕下某一张面单留存"——从复合类型里抽出你真正要的那一部分。

## 交互动画

下面的步骤播放器逐步拆解 Partial 与 ReturnType 的实现过程：点「下一步」，先备好 User 原料，再看 keyof 如何列出键名清单、in 如何逐键映射，然后看加一个 ? 就得到 Partial 的完整实现，最后看条件类型配合 infer 如何抽函数返回值。请对照右侧每一步产出的类型形态变化来理解。

::anim steps-player
```json
{"steps":[{"title":"第 1 步：备好原料","html":"<code>type User = { id: number; name: string; vip: boolean }</code><br>它是接下来所有加工的原料，全程不会被修改","note":"工具类型只产出新类型，不动原类型"},{"title":"第 2 步：keyof 列清单","html":"<code>keyof User</code> 得到联合类型 <code>'id' | 'name' | 'vip'</code>","note":"keyof 回答：这个类型有哪些键"},{"title":"第 3 步：in 逐键映射","html":"<code>{ [K in keyof T]: T[K] }</code><br>逐个取键并原样复制值类型，得到同构新类型","note":"映射类型 = 给每个字段过一遍流水线"},{"title":"第 4 步：加 ? 得到 Partial","html":"<code>type MyPartial&lt;T&gt; = { [K in keyof T]?: T[K] }</code><br>流水线上加一个 ?，所有字段全部变可选","note":"官方 Partial 的完整实现就这一行"},{"title":"第 5 步：条件类型分拣","html":"<code>T extends (...args: any[]) =&gt; infer R ? R : never</code><br>是函数就抽出返回值 R，这正是 ReturnType 的实现","note":"条件类型 = 类型世界的 if/else，infer 负责抽取"}]}
```

## 动手检验

三道小题检验你是否真懂 keyof、映射类型与常用工具类型的组合（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[TypeScript 泛型](#/t/s2-ts-generics) —— 每个工具类型都是泛型：T 就是你传入的原料类型参数。
- **后置知识**：[Pinia 状态管理](#/t/s3-pinia) —— defineStore 的 state/getters 类型，常用 Pick/Omit 从业务大类型里派生。
- **横向联系**（跨阶段）：[React 状态管理（Redux/Zustand）](#/t/s3-react-state) —— reducer 的"部分更新"参数普遍用 Partial/Omit 派生，思路与本页完全同源。

## 记忆锚点

> 🧠 **口诀**：keyof 取键映射变，条件 infer 再推导
>
> 🃏 **复习卡片**
> **问**：Partial<T> 是如何实现的？
> **答**：用映射类型遍历 T 的所有键：type Partial<T> = { [K in keyof T]?: T[K] }，keyof 取键联合，in 遍历映射，? 变可选。
