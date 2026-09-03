---
id: s1-js-this
title: this 的指向规则
stage: 1
deps: [s1-js-scope-closure, s1-js-prototype]
tags: [javascript, this, 箭头函数, 绑定]
anchor: new 显隐默认排优先，箭头函数看外层
card_q: 箭头函数的 this 由什么决定？
card_a: 由定义处外层作用域的 this 决定，词法绑定且不可被 call/apply/bind 改变；普通函数由调用方式决定，遵循默认/隐式/显式/new 的优先级。
related: [s3-vue-composition, s5-handwrite-call-apply-bind]
---

# this 的指向规则

## 小白讲解

`this` 大概是 JS 里被骂得最惨的关键字：同一个函数，昨天打印出来是对象，今天就成了 `undefined`。其实它一点都不玄——**this 是函数运行时才确定的"现场指针"，指向"这次调用"的归属者**。只要背熟四条规则和一条优先级，99% 的指向问题都能推出来。

### 它是什么：定义时是谜底，调用时才揭晓

先立一个反直觉的结论：**普通函数的 this 不由函数写在哪里决定，而由"怎么被调用"决定**。这和上一页的作用域正好相反——作用域认"出生地"（词法作用域），this 认"签收人"（调用方式）。所以判断 this 只需要看**调用位置（函数最终被触发的那一行代码）长什么样**，与函数定义在哪个文件、哪个对象里统统无关。

### 规则一：默认绑定——孤零零调用

函数前面没有任何修饰、直接 `fn()` 调用，this 指向全局对象（浏览器里是 `window`）；如果代码开头写了 `'use strict'`（**严格模式**，让引擎用更严格的规则检查代码），this 就是 `undefined`。

```js
function show() {
  console.log(this) // 非严格模式：window；严格模式：undefined
}
show()
```

### 规则二：隐式绑定——谁点它，this 就是谁

用 `对象.方法()` 的形式调用，this 指向**点号前面那个对象**：

```js
const dog = {
  name: '旺财',
  say() { console.log(this.name) }
}
dog.say() // '旺财'：this 是 dog
```

隐式绑定最著名的陷阱是"**赋值丢失**"：把方法取出来赋给一个变量再调用，链断了，回落到默认绑定。

```js
const fn = dog.say // 只取走了函数本身，不带 dog
fn() // this 变成 window/undefined，打印 undefined 甚至报错
```

### 规则三：显式绑定——call / apply / bind 亲手指定

不想靠"谁点"猜，可以亲手指定 this：

- `fn.call(目标, 参数1, 参数2)`：立即调用，this 设为"目标"，参数逐个传；
- `fn.apply(目标, [参数数组])`：立即调用，与 call 唯一区别是参数用数组打包；
- `const newFn = fn.bind(目标)`：**不立即调用**，返回一个 this 被"焊死"的新函数。

```js
function introduce(hobby) {
  console.log(`${this.name} 喜欢${hobby}`)
}
const cat = { name: '咪咪' }
introduce.call(cat, '睡觉')   // 咪咪 喜欢睡觉
const bound = introduce.bind(cat) // 先绑好，随时调用
bound('抓鱼')                  // 咪咪 喜欢抓鱼
```

### 规则四：new 绑定——优先级最高的"开新工位"

`new fn()` 调用时（过程见[原型链](#/t/s1-js-prototype)页的四步），this 被**锁定为刚创建的新对象**，不受其他规则影响。

### 特例：箭头函数没有自己的 this

**箭头函数（`() => {}`，ES6 的短写法函数）是全场唯一的例外：它压根没有自己的 this**，用到的 this 是**定义处外层作用域的 this**（词法绑定，和作用域一样认"出生地"），并且 call/apply/bind 都改不动它。

```js
const timer = {
  seconds: 0,
  start() {
    // setInterval 的回调如果用普通函数，this 会丢失指向 window
    setInterval(() => {
      this.seconds++ // 箭头函数继承 start 的 this，也就是 timer
    }, 1000)
  }
}
timer.start()
```

### 优先级与常见误区

四条规则的优先级从高到低：**new 绑定 > 显式绑定（call/apply/bind）> 隐式绑定 > 默认绑定**。判断口令按顺序问：是 new 调用吗？是 call/apply/bind 吗？是 `对象.方法()` 吗？都不是才回落默认。

<figure>
  <svg width="100%" viewBox="0 0 560 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="this 四条绑定规则的判定流程">
    <rect x="40" y="16" width="200" height="40" rx="8" fill="#e2e8f0" stroke="#64748b" stroke-width="1.5"/>
    <text x="140" y="41" font-size="13" text-anchor="middle" fill="#334155">普通函数被调用</text>
    <line x1="140" y1="56" x2="140" y2="82" stroke="#64748b" stroke-width="2"/>
    <polygon points="140,86 135,76 145,76" fill="#64748b"/>
    <text x="152" y="76" font-size="11" fill="#64748b">否</text>
    <rect x="40" y="86" width="200" height="40" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="1.5"/>
    <text x="140" y="111" font-size="13" text-anchor="middle" fill="#1d4ed8">① 是 new 调用吗？</text>
    <line x1="240" y1="106" x2="322" y2="106" stroke="#16a34a" stroke-width="2"/>
    <polygon points="330,106 320,101 320,111" fill="#16a34a"/>
    <text x="285" y="98" font-size="11" fill="#16a34a">是</text>
    <rect x="330" y="86" width="210" height="40" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="435" y="111" font-size="12" text-anchor="middle" fill="#166534">this = new 创建的新对象</text>
    <line x1="140" y1="126" x2="140" y2="152" stroke="#64748b" stroke-width="2"/>
    <polygon points="140,156 135,146 145,146" fill="#64748b"/>
    <text x="152" y="146" font-size="11" fill="#64748b">否</text>
    <rect x="40" y="156" width="200" height="40" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="1.5"/>
    <text x="140" y="181" font-size="13" text-anchor="middle" fill="#1d4ed8">② 是 call/apply/bind？</text>
    <line x1="240" y1="176" x2="322" y2="176" stroke="#16a34a" stroke-width="2"/>
    <polygon points="330,176 320,171 320,181" fill="#16a34a"/>
    <text x="285" y="168" font-size="11" fill="#16a34a">是</text>
    <rect x="330" y="156" width="210" height="40" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="435" y="181" font-size="12" text-anchor="middle" fill="#166534">this = 手动传入的对象</text>
    <line x1="140" y1="196" x2="140" y2="222" stroke="#64748b" stroke-width="2"/>
    <polygon points="140,226 135,216 145,216" fill="#64748b"/>
    <text x="152" y="216" font-size="11" fill="#64748b">否</text>
    <rect x="40" y="226" width="200" height="40" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="1.5"/>
    <text x="140" y="251" font-size="13" text-anchor="middle" fill="#1d4ed8">③ 是 对象.方法() 吗？</text>
    <line x1="240" y1="246" x2="322" y2="246" stroke="#16a34a" stroke-width="2"/>
    <polygon points="330,246 320,241 320,251" fill="#16a34a"/>
    <text x="285" y="238" font-size="11" fill="#16a34a">是</text>
    <rect x="330" y="226" width="210" height="40" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="435" y="251" font-size="12" text-anchor="middle" fill="#166534">this = 点号前的调用者</text>
    <line x1="140" y1="266" x2="140" y2="292" stroke="#64748b" stroke-width="2"/>
    <polygon points="140,296 135,286 145,286" fill="#64748b"/>
    <text x="152" y="286" font-size="11" fill="#64748b">否</text>
    <rect x="40" y="296" width="200" height="40" rx="8" fill="#fee2e2" stroke="#ef4444" stroke-width="1.5"/>
    <text x="140" y="321" font-size="12" text-anchor="middle" fill="#b91c1c">④ 默认绑定：window / undefined</text>
    <rect x="330" y="296" width="210" height="40" rx="8" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.5"/>
    <text x="435" y="315" font-size="12" text-anchor="middle" fill="#854d0e">特例：箭头函数不走此流程</text>
    <text x="435" y="331" font-size="11" text-anchor="middle" fill="#854d0e">永远 = 定义处外层的 this</text>
    <rect x="40" y="356" width="500" height="32" rx="8" fill="#f8fafc" stroke="#94a3b8" stroke-width="1" stroke-dasharray="5 4"/>
    <text x="290" y="376" font-size="12" text-anchor="middle" fill="#475569">按 ① → ④ 顺序提问，第一条命中的规则就是答案；优先级：new &gt; 显式 &gt; 隐式 &gt; 默认</text>
  </svg>
  <figcaption>this 判定流程：new、显式、隐式依次提问，全部为否则回落默认绑定；箭头函数是唯一例外。</figcaption>
</figure>

- **误区一：this 指向函数自己。** 不对，函数名也只是变量，this 与函数自身没有必然关系。
- **误区二：箭头函数处处都好用。** 对象方法里要用 `this.name` 指向对象本身时，恰恰不能用箭头函数（它会把 this 变成外层的全局），对象方法请用普通函数/方法简写。
- **误区三：bind 绑过一次就一劳永逸。** 对，被 bind 返回的新函数 this 已焊死，再 call 也改不了——这正是有些代码"call 不动"的原因。

## 生活类比

**类比一：快递的"签收人"。** this 像"这一单快递最终归谁"——不看面单在哪家印的（定义处），只看最后是谁签收的（调用方式）：没人签收就退回物业（默认绑定 window）；写着"某某代收"就归代收点（隐式绑定，点号前那个人）；你打电话指定"放丰巢"就是显式绑定（call/apply/bind）；而 new 相当于快递员干脆给收件人新盖了个收件地址，其他规则全靠边站。箭头函数则像出生时就登记死了收件人的挂号信，中途谁也改不了。

**类比二：外包员工的工位。** 默认绑定：没有工牌，坐公共大厅（window）；隐式绑定：今天在哪个部门门口刷卡进楼（`obj.fn()`），就临时算哪个部门的人；显式绑定：领导一句话"今天去 A 部门办公"（call）或"以后常驻 A 部门"（bind）；new 绑定：公司直接给他新开一个专属工位，谁也挪不动；箭头函数：他入职合同上写死了工位，人事（call/apply/bind）都改不了。

## 交互动画

演示器上半部分可以切换五种调用方式：默认、隐式、显式、new、箭头函数。每选一种点「触发」，会展示对应的代码片段、高亮调用位置，并画出 this 的箭头最终指向谁。建议按优先级从低到高的顺序逐个切换，对照每个 case 的结论把四条规则 + 箭头函数特例串成一条判断链。

::anim this-binding-viz
```json
{"cases":[{"name":"默认绑定","code":"function show() {\n  console.log(this)\n}\nshow()","pointsTo":"window（严格模式下是 undefined）","note":"孤零零直接调用，没有归属者，回落到全局"},{"name":"隐式绑定","code":"const dog = {\n  name: '旺财',\n  say() { console.log(this.name) }\n}\ndog.say()","pointsTo":"点号前的调用者 dog","note":"谁点出来的，this 就指向谁"},{"name":"显式绑定","code":"function say() {\n  console.log(this.name)\n}\nconst cat = { name: '咪咪' }\nsay.call(cat)","pointsTo":"call 手动指定的 cat","note":"call/apply 立即调用，bind 返回 this 焊死的新函数"},{"name":"new 绑定","code":"function Dog(name) {\n  this.name = name\n}\nconst d = new Dog('旺财')","pointsTo":"new 刚创建的新对象 d","note":"优先级最高，this 被锁定为新实例"},{"name":"箭头函数","code":"const timer = {\n  seconds: 0,\n  start() {\n    setInterval(() => {\n      this.seconds++\n    }, 1000)\n  }\n}","pointsTo":"定义处外层的 this（继承 start 的 this，即 timer）","note":"箭头函数没有自己的 this，call/apply/bind 都改不动"}]}
```

## 动手检验

学完就练，三道小题检验你是不是真能一眼判断 this（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[作用域与闭包](#/t/s1-js-scope-closure) 与 [原型链](#/t/s1-js-prototype) —— 必须先分清"作用域认出生地、this 认调用地"这条对照线，再搞懂 new 四步里 this 被绑给新对象，判断指向才有依据。
- **后置知识**：[异步与事件循环](#/t/s1-js-event-loop) —— 异步回调是 this 丢失的重灾区：定时器、事件回调里的普通函数会掉进默认绑定，本页规则在那边天天用到。
- **横向联系**（跨阶段）：[Vue3 组合式 API](#/t/s3-vue-composition) —— Vue 老的 options 写法里 methods 不得不反复操心 this，组合式 API 直接用 setup 干掉了 this，等于官方承认"this 太容易错"。

## 记忆锚点

> 🧠 **口诀**：new 显隐默认排优先，箭头函数看外层
>
> 🃏 **复习卡片**
> **问**：箭头函数的 this 由什么决定？
> **答**：由定义处外层作用域的 this 决定，词法绑定且不可被 call/apply/bind 改变；普通函数由调用方式决定，遵循默认/隐式/显式/new 的优先级。
