---
id: s1-js-es6
title: ES6+ 核心新特性
stage: 1
deps: [s1-js-types, s1-js-scope-closure]
tags: [javascript, es6, 语法糖, 现代js]
anchor: let 块级箭头稳，解构展开少代码
card_q: let/const 与 var 的核心区别？
card_a: let/const 有块级作用域且存在暂时性死区，声明前访问直接报错；var 是函数作用域且变量提升后可访问到 undefined；const 声明后引用不可再绑定。
related: [s4-esm-cjs, s2-ts-basics]
---

# ES6+ 核心新特性

## 小白讲解

你在文档、教程里看到的现代 JS 代码——`const`、箭头函数、`...args`、`class`——几乎都是 2015 年之后才有的写法。那一年 JS 发布了有史以来最大的一次升级 **ES6**（ECMAScript 2015；**ECMAScript** 是 JS 语言的官方标准名，ES6 之后改为每年小步更新，习惯上统称 ES6+）。本页把最常用的八大特性过一遍：每一个都回答"旧写法哪里疼、新语法怎么治"。

### 它是什么：一次解决历史包袱的大版本升级

ES6 之前（也叫 ES5 时代）的 JS 有诸多别扭：变量用 `var` 声明会"提升"、没有块级作用域；函数写法冗长、回调里 `this` 乱指；拼接字符串靠加号，引号一漏就报错。ES6 一次性补齐了这些短板。下面的八组"旧 → 新"对照，建议当作查询表来学。

<figure>
  <svg width="100%" viewBox="0 0 560 310" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ES6 新旧写法对照">
    <rect x="20" y="24" width="230" height="48" rx="8" fill="#fee2e2" stroke="#ef4444" stroke-width="1.5"/>
    <text x="135" y="44" font-size="12" text-anchor="middle" fill="#b91c1c">旧：var x = 1</text>
    <text x="135" y="62" font-size="11" text-anchor="middle" fill="#b91c1c">函数作用域 + 变量提升</text>
    <line x1="250" y1="48" x2="302" y2="48" stroke="#16a34a" stroke-width="2"/>
    <polygon points="310,48 300,43 300,53" fill="#16a34a"/>
    <text x="280" y="38" font-size="10" text-anchor="middle" fill="#16a34a">ES6</text>
    <rect x="310" y="24" width="230" height="48" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="425" y="44" font-size="12" text-anchor="middle" fill="#166534">新：let / const</text>
    <text x="425" y="62" font-size="11" text-anchor="middle" fill="#166534">块级作用域 + 暂时性死区</text>
    <rect x="20" y="96" width="230" height="48" rx="8" fill="#fee2e2" stroke="#ef4444" stroke-width="1.5"/>
    <text x="135" y="116" font-size="12" text-anchor="middle" fill="#b91c1c">旧：function (x) { return x*2 }</text>
    <text x="135" y="134" font-size="11" text-anchor="middle" fill="#b91c1c">冗长，回调里 this 乱指</text>
    <line x1="250" y1="120" x2="302" y2="120" stroke="#16a34a" stroke-width="2"/>
    <polygon points="310,120 300,115 300,125" fill="#16a34a"/>
    <text x="280" y="110" font-size="10" text-anchor="middle" fill="#16a34a">ES6</text>
    <rect x="310" y="96" width="230" height="48" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="425" y="116" font-size="12" text-anchor="middle" fill="#166534">新：箭头函数 x =&gt; x * 2</text>
    <text x="425" y="134" font-size="11" text-anchor="middle" fill="#166534">更短，this 看定义处外层</text>
    <rect x="20" y="168" width="230" height="48" rx="8" fill="#fee2e2" stroke="#ef4444" stroke-width="1.5"/>
    <text x="135" y="188" font-size="12" text-anchor="middle" fill="#b91c1c">旧：'共 ' + n + ' 件'</text>
    <text x="135" y="206" font-size="11" text-anchor="middle" fill="#b91c1c">加号拼接，引号易错</text>
    <line x1="250" y1="192" x2="302" y2="192" stroke="#16a34a" stroke-width="2"/>
    <polygon points="310,192 300,187 300,197" fill="#16a34a"/>
    <text x="280" y="182" font-size="10" text-anchor="middle" fill="#16a34a">ES6</text>
    <rect x="310" y="168" width="230" height="48" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="425" y="188" font-size="12" text-anchor="middle" fill="#166534">新：`共 ${n} 件`</text>
    <text x="425" y="206" font-size="11" text-anchor="middle" fill="#166534">模板字符串，支持换行</text>
    <rect x="20" y="240" width="230" height="48" rx="8" fill="#fee2e2" stroke="#ef4444" stroke-width="1.5"/>
    <text x="135" y="260" font-size="12" text-anchor="middle" fill="#b91c1c">旧：逐行 obj.xxx 取值拼接</text>
    <text x="135" y="278" font-size="11" text-anchor="middle" fill="#b91c1c">重复啰嗦，容易漏</text>
    <line x1="250" y1="264" x2="302" y2="264" stroke="#16a34a" stroke-width="2"/>
    <polygon points="310,264 300,259 300,269" fill="#16a34a"/>
    <text x="280" y="254" font-size="10" text-anchor="middle" fill="#16a34a">ES6</text>
    <rect x="310" y="240" width="230" height="48" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="425" y="260" font-size="12" text-anchor="middle" fill="#166534">新：解构 / 展开运算符</text>
    <text x="425" y="278" font-size="11" text-anchor="middle" fill="#166534">const { n } = obj、[...arr]</text>
  </svg>
  <figcaption>ES6 的思路是"旧写法哪里疼就治哪里"：作用域、this、拼接、取值都有对应的新语法。</figcaption>
</figure>

### let / const：把变量关进花括号

**块级作用域（block scope，变量只在最近一层 `{}` 内有效）**，这正是[作用域](#/t/s1-js-scope-closure)页埋的伏笔：

```js
if (true) {
  var a = 1 // 泄漏到全局，花括号外还能访问
  let b = 2 // 只在这个 {} 里有效
}
console.log(a) // 1
console.log(b) // 报错：b is not defined
```

`let` / `const` 还有**暂时性死区（TDZ，声明语句执行之前访问变量直接报错的保护机制）**，取代了 `var` 提升后读到 `undefined` 的暧昧行为。`const` 表示"引用不可再绑定"：不能 `const x = 1; x = 2`，但 `const obj = {}` 里 `obj.name = 1` 完全合法——锁的是变量与值的绑定关系，不是值的内容。**现代项目默认用 const，确定要重新赋值才用 let，var 已淘汰。**

### 箭头函数：更短的函数 + 稳定的 this

`() => {}` 不只是把 `function` 写短：它**没有自己的 this**，用定义处外层的 this（规则详见[this 页](#/t/s1-js-this)），写回调时不用再写 `const self = this` 这种补丁。

### 解构赋值：按名字或位置一次性取值

**解构（destructuring，从对象或数组里按结构直接提取值的语法）**消灭重复的取值代码：

```js
const user = { name: '旺财', age: 3 }
const { name, age } = user       // 对象解构：按属性名取
const [first, second] = [10, 20] // 数组解构：按位置取
// 等价于旧写法的三行 const name = user.name; ...
```

### 展开与剩余：三个点的两种用法

**展开运算符（`...`，把数组/对象"摊开"成一个个成员）**让合并与拷贝变得轻松：

```js
const arr = [1, 2, 3]
const bigger = [...arr, 4]        // [1, 2, 3, 4]，浅拷贝 + 追加
const info = { ...user, age: 4 }  // 复制对象并覆盖 age
function sum(...nums) {           // 剩余参数：把散落参数收成数组
  return nums.reduce((a, b) => a + b, 0)
}
```

### 模板字符串：告别加号拼接

用反引号 `` ` `` 包裹、`${}` 里直接放表达式，支持换行：

```js
const msg = `${user.name} 今年 ${user.age} 岁，明年 ${user.age + 1} 岁`
```

### Promise：异步的"取餐凭证"

**Promise（对一次异步操作结果的凭证式封装：现在没结果，但未来一定给"成功"或"失败"）**用 `.then` 链式回调取代层层嵌套，彻底治理"回调地狱"；它的执行时机（微任务）在[事件循环](#/t/s1-js-event-loop)页已详细拆解。

### class 与模块：面向对象与国际标准写法

**class（类）**是原型与继承的语法糖（底层机制见[原型链](#/t/s1-js-prototype)页），用 `class Dog extends Animal` 就能完成过去手搓原型链的活。**模块**方面 ES6 给出了官方标准 `import` / `export`，取代各家自造的加载方案——它是现代打包体系的地基，差异细节在[ES Module 与 CommonJS](#/t/s4-esm-cjs)页展开。

### 常见误区

- **误区一：const 的对象完全不能改。** 不能改的是绑定（`obj = 新对象` 报错），改属性、push 数组都行；真想全冻结用 `Object.freeze`。
- **误区二：箭头函数是万能的短。** 它没有自己的 this、`arguments`，不能当构造函数 new，也不适合做需要 this 的对象方法。
- **误区三：解构失败的值会报错。** 不会，取不到就是 `undefined`，配合默认值语法 `const { page = 1 } = query` 更稳。

## 生活类比

**类比一：var 是整层楼公用的白板，let 是工位隔间白板，const 是激光刻字的铭牌。** `var` 写在"整层楼"（函数）都能看到的公共白板上，谁路过谁改；`let` 写在自己工位隔间（`{}`）的白板，出了隔间就看不见；`const` 是激光刻出来的铭牌——牌子上的信息（对象属性）可以保养更新，但这块牌子永远不能换成写别人名字的（引用不可重绑）。而"暂时性死区"像新工位还没装白板前，伸手去写就撞墙报警，比"白板还没装但摸到一块旧板子瞎写"（var 提升）安全得多。

**类比二：解构像报菜名取餐，展开像把整袋外卖倒进大盘。** 以前取值要一层层翻袋子（`obj.a`、`obj.b` 写一长串），现在直接对老板报菜名"我要 name、age"，一次端齐（解构）。`...` 展开则是把一整袋菜全倒进新盘子，想加个鸡腿再单点一份放最上面（`[...arr, 4]`）——新盘子是复制品，倒腾它不会打翻原来那袋。

## 交互动画

步骤播放器按顺序摆了七组「旧写法 → 新写法」的对照。点「下一步」逐组切换，每组重点看底部的痛点说明：新语法分别治好了哪类老毛病（变量泄漏、this 丢失、取值冗长、拼接易错、拷贝繁琐、回调嵌套、写法绕口）。全部过完后，试着盖住右侧，把左边的旧代码口头改写成新写法自测一遍。

::anim steps-player
```json
{"steps":[{"title":"var → let / const","html":"<code>var score = 90</code> → <code>let score = 90</code> / <code>const MAX = 100</code>","note":"治好变量提升与作用域泄漏：块级作用域 + 暂时性死区，现代项目默认 const"},{"title":"function → 箭头函数","html":"<code>arr.map(function (x) { return x * 2 })</code> → <code>arr.map(x =&gt; x * 2)</code>","note":"更短，且回调里直接用外层 this，告别 const self = this 补丁"},{"title":"逐个取值 → 解构赋值","html":"<code>const name = user.name; const age = user.age</code> → <code>const { name, age } = user</code>","note":"按名字一次取齐，还能配默认值 const { page = 1 } = query"},{"title":"加号拼接 → 模板字符串","html":"<code>'你好 ' + name + '，共 ' + n + ' 件'</code> → <code>你好 ${name}，共 ${n} 件（反引号包裹）</code>","note":"引号不再配错，表达式直接嵌入，还支持多行"},{"title":"concat 手工合并 → 展开运算符","html":"<code>old.concat([4])</code> / <code>Object.assign({}, a)</code> → <code>[...arr, 4]</code> / <code>{ ...a, age: 4 }</code>","note":"合并、浅拷贝、覆盖默认值一气呵成，读代码的人一眼看懂意图"},{"title":"回调嵌套 → Promise 链","html":"<code>getData(function (d) { getMore(d, function (d2) { ... }) })</code> → <code>getData().then(...).then(...).catch(...)</code>","note":"横向铺开的链式写法治理回调地狱，错误统一掉进 catch"},{"title":"function 构造函数 → class","html":"<code>function Dog() {...} Dog.prototype.bark = ...</code> → <code>class Dog extends Animal { bark() {...} }</code>","note":"原型与继承的语法糖：extends、constructor、super 都有了标准写法"}]}
```

## 动手检验

学完就练，三道小题检验你是不是真的会用、也真的知道新语法的边界（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[JS 类型与隐式转换](#/t/s1-js-types) 与 [作用域与闭包](#/t/s1-js-scope-closure) —— let/const 的块级作用域与暂时性死区是对 var 历史问题的修正，不先懂"作用域是什么"，就体会不到 ES6 到底解决了什么。
- **后置知识**：[TypeScript 类型系统基础](#/t/s2-ts-basics) —— 现代语法写顺手之后，下一步就是给变量补上类型注解，让编辑器帮你抓错；TS 正建立在 ES6+ 语法之上。
- **横向联系**（跨阶段）：[ES Module 与 CommonJS](#/t/s4-esm-cjs) —— ES6 的 import/export 模块标准长成了现代打包体系（Vite/webpack）的地基，学语言特性就是在给工程化铺路。

## 记忆锚点

> 🧠 **口诀**：let 块级箭头稳，解构展开少代码
>
> 🃏 **复习卡片**
> **问**：let/const 与 var 的核心区别？
> **答**：let/const 有块级作用域且存在暂时性死区，声明前访问直接报错；var 是函数作用域且变量提升后可访问到 undefined；const 声明后引用不可再绑定。
