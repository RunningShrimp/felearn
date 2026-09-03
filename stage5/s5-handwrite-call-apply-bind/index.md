---
id: s5-handwrite-call-apply-bind
title: 手写 call/apply/bind
stage: 5
deps: [s1-js-this]
tags: [手写, this, call, bind]
anchor: 临时挂属性调用后删，bind 返回新函数记 this
card_q: 手写 bind 要考虑哪些细节？
card_a: 返回新函数并绑定 this 与预设参数；兼容 new 调用时 new 优先（this 指向新实例）且需保留原型链接；还要处理参数拼接与返回值透传。
related: [s5-handwrite-deep-clone]
---

# 手写 call/apply/bind

## 小白讲解

### 要解决什么痛点：this 会丢，方法要借

先看两个真实翻车现场。第一幕：小张把对象的方法抽出来当回调用——

```js
const user = { name: '阿珍', say() { console.log(this.name) } }
setTimeout(user.say)  // 打印 undefined：setTimeout 里没有调用者，this 不再指向 user
```

`this.name` 变成了 undefined，因为 this 的指向由调用方式决定（这就是"this 丢失"）。第二幕：你想把 `Math.max` 用在一个类数组对象（长得像数组但没有数组方法的对象，比如 arguments）上，可它并没有 `max` 方法。这两个问题，都指向同一组工具：**call / apply / bind**——它们能手动指定函数运行时的 this，让"丢了的 this"找回来，让"别人的方法"借来用。

### 三兄弟分别做什么

- **`fn.call(thisArg, 参数1, 参数2)`**：立刻执行 fn，把 this 换成 thisArg，参数一个一个传。
- **`fn.apply(thisArg, [参数数组])`**：与 call 唯一的区别是参数装进数组里一次性传。
- **`fn.bind(thisArg, 预设参数)`**：**不执行**，而是返回一个永久绑定了 this 的新函数，之后调用这个新函数，this 永远是绑定的那个。

一句话分工：call/apply 是"立刻去指定的地方执行"，只差传参姿势；bind 是"先签一份永久合同，以后不管谁调用，this 都不变"。

<figure>
  <svg width="100%" viewBox="0 0 560 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="手写 call 的临时挂载原理示意图">
    <rect x="30" y="40" width="150" height="52" rx="10" fill="#ede9fe" stroke="#8b5cf6" stroke-width="2"/>
    <text x="105" y="62" font-size="13" text-anchor="middle" fill="#5b21b6">函数 fn</text>
    <text x="105" y="80" font-size="11" text-anchor="middle" fill="#6d28d9">this 暂时无主</text>
    <rect x="390" y="40" width="150" height="52" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
    <text x="465" y="62" font-size="13" text-anchor="middle" fill="#166534">目标对象 obj</text>
    <text x="465" y="80" font-size="11" text-anchor="middle" fill="#15803d">this 应该指向它</text>
    <line x1="185" y1="66" x2="385" y2="66" stroke="#475569" stroke-width="2" stroke-dasharray="6 4" marker-end="url(#ar2)"/>
    <text x="285" y="52" font-size="12" text-anchor="middle" fill="#475569">① 临时挂载 obj[key] = fn</text>
    <rect x="230" y="128" width="110" height="44" rx="10" fill="#fef9c3" stroke="#ca8a04" stroke-width="2"/>
    <text x="285" y="148" font-size="13" text-anchor="middle" fill="#854d0e">② obj[key]()</text>
    <text x="285" y="165" font-size="11" text-anchor="middle" fill="#a16207">隐式绑定：this → obj</text>
    <line x1="105" y1="96" x2="240" y2="126" stroke="#475569" stroke-width="2" marker-end="url(#ar2)"/>
    <line x1="465" y1="96" x2="330" y2="126" stroke="#475569" stroke-width="2" marker-end="url(#ar2)"/>
    <rect x="230" y="200" width="110" height="34" rx="10" fill="#fee2e2" stroke="#dc2626" stroke-width="1.5"/>
    <text x="285" y="222" font-size="13" text-anchor="middle" fill="#991b1b">③ delete 挂载</text>
    <text x="285" y="245" font-size="11" text-anchor="middle" fill="#64748b">用完即删，对象恢复原样，只留返回值</text>
    <defs>
      <marker id="ar2" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
        <path d="M0,0 L8,4 L0,8 z" fill="#475569"/>
      </marker>
    </defs>
  </svg>
  <figcaption>手写 call 的全部秘密：把函数临时挂到目标对象上，借用"谁调用 this 就是谁"的隐式绑定，执行完删掉。</figcaption>
</figure>

### 手写 call 的核心思路：借用隐式绑定

this 的四条绑定规则里有一条**隐式绑定**（对象的方法被"点"出来调用时，this 指向那个对象）。手写 call 就是对它的逆向利用：我不改函数本身，而是把函数**临时挂到目标对象上**，变成它的一次性方法再调用——此时 this 自然而然就是目标对象。三个细节不能少：用 Symbol 当属性名（避免覆盖对象上已有的同名属性）、执行完 `delete`（不污染对象）、把函数的返回值带回去。

### bind 难在哪：三个"多想一步"

bind 不是"延时的 call"，手写它要连闯三关。**第一关**：返回一个新函数，用闭包（函数记住定义时所在作用域变量的能力）把 thisArg 和预设参数存起来，等将来调用时再拼上后来的参数。**第二关**：如果新函数被 `new` 调用怎么办？规范规定 **new 优先**——此时 this 应该是新创建的实例，而不是绑定的 thisArg；经典判断手法是 `this instanceof bound`。**第三关**：既然要兼容 new，就得让 `new bound()` 造出来的对象仍然是原函数的实例，所以要把 bound 的原型接到原函数的原型链上。

### 常见误区

- **误区一：bind 会执行函数。** 不会，bind 只返回新函数，必须再调用一次才执行——新手最常犯"绑完忘调用"的错。
- **误区二：call 传 null 就安全了。** 非严格模式下 null/undefined 会被替换成全局对象，所以手写时要显式兜底。
- **误区三：`thisArg.fn = fn` 挂完不删没关系。** 残留属性会污染对象，还可能与业务属性冲突，甚至死循环；用完必须删，且优先用 Symbol 避开冲突。

## 生活类比

**类比一：借厨房做菜。** 你家厨房（原本的 this）停水了，但菜谱（函数）不变，于是你借邻居家的厨房（目标对象）做同一道菜。**call** 就是"现在立刻去邻居家做"，食材一样样递过去（参数逐个传）；**apply** 也是去邻居家做，只是食材装在一个整箱里一次性搬过去（参数数组）；**bind** 则是写一张新菜谱，封面注明"本菜永远在邻居家厨房操作"——菜谱本身不会自动做菜（不执行），但你以后照着它做（调用新函数），永远都在邻居家（this 不变）。你做完还得把借来的锅铲归位（delete 挂载），不然邻居家的厨房就多了你的东西（对象被污染）。

**类比二：给外请顾问发临时工牌。** 公司（对象）临时请了一位外部顾问（函数）来开会。行政给他发一张**临时工牌**（把函数挂到对象上），刷这张牌他就能以"本公司员工"的身份进出（隐式绑定生效，this 指向对象）。会议结束，工牌必须**回收注销**（delete），否则他将永久拥有公司权限——这既是安全问题也是"对象污染"。而 **bind** 相当于直接跟他签正式合同：以后不管他人在哪、谁叫他开会（哪怕用 new 开新项目），他的身份都已写死在合同里。

## 交互动画

下面这块演示板把 this 的几种绑定方式摆在一起。先点选"隐式绑定"看"谁调用指向谁"；再切到"显式绑定（myCall 原理）"，观察函数被临时挂到目标对象后 this 的落点；最后看"bind / new 优先"这一项——注意提示文字里 this 最终指向的是 new 创建的新实例而不是绑定对象，这正是手写 bind 里 `this instanceof bound` 判断存在的意义。

::anim this-binding-viz
```json
{"cases": [{"name": "默认绑定", "code": "const f = user.say\nf()", "pointsTo": "全局对象（非严格模式）", "note": "抽出来后没有调用者，this 兜底到全局——this 丢失的根源"}, {"name": "隐式绑定", "code": "user.say()", "pointsTo": "user", "note": "谁点出来调用，this 就指向谁"}, {"name": "显式绑定（myCall 原理）", "code": "obj[key] = fn   // 临时挂载\nobj[key]()      // 借隐式绑定改 this", "pointsTo": "obj（即传入的 thisArg）", "note": "手写 call 的全部秘密：挂载→调用→删除"}, {"name": "bind / new 优先", "code": "const b = fn.myBind(obj)\nnew b()", "pointsTo": "new 创建的新实例（忽略 obj）", "note": "new 优先级更高，所以手写 bind 要用 this instanceof bound 判断"}]}
```

## 动手检验

学完就练，三道小题检验你是否真的掌握了三兄弟的行为差异与手写细节（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[this 的指向规则](#/t/s1-js-this) —— call/apply/bind 本质是"显式绑定"这条规则，不先懂默认/隐式/显式/new 的优先级，就看不懂手写代码里的每一道判断。
- **后置知识**：[JS 与 CSS 高频面试题精讲](#/t/s8-interview-js-css) —— 手写 call/apply/bind 是高频手写题，本页参考实现可直接作为答题模板。
- **横向联系**（跨阶段）：[React JSX 与虚拟 DOM](#/t/s3-react-jsx-vdom) —— 类组件构造器里 `this.handleClick = this.handleClick.bind(this)` 的历史写法，正是 bind 的"new 之外的最常见用法"。

## 记忆锚点

> 🧠 **口诀**：临时挂属性调用后删，bind 返回新函数记 this
>
> 🃏 **复习卡片**
> **问**：手写 bind 要考虑哪些细节？
> **答**：返回新函数并绑定 this 与预设参数；兼容 new 调用时 new 优先（this 指向新实例）且需保留原型链接；还要处理参数拼接与返回值透传。

## 参考实现

下面是手写三件套的完整实现（约 45 行）。call 借隐式绑定，apply 转调 call，bind 处理了预设参数、new 优先与原型链。复制到 Node 运行，末尾注释即预期输出。

```js
// 手写 call：把函数临时挂到目标对象上，借隐式绑定改 this，用完即删
Function.prototype.myCall = function (thisArg, ...args) {
  // null/undefined 指向全局；基础值（数字/字符串等）用 Object() 包成对象
  thisArg = thisArg === null || thisArg === undefined ? globalThis : Object(thisArg)
  const key = Symbol('fn')             // Symbol 保证不会覆盖对象已有属性
  thisArg[key] = this                  // 挂载：此时函数成了 thisArg 的方法
  const result = thisArg[key](...args) // 调用：this 隐式绑定到 thisArg
  delete thisArg[key]                  // 卸载：不留痕迹
  return result
}

// 手写 apply：与 call 只差参数形式（数组），转调 call 即可
Function.prototype.myApply = function (thisArg, args = []) {
  return this.myCall(thisArg, ...args)
}

// 手写 bind：返回一个永久绑定了 this 的新函数（不立即执行），支持预设参数与 new
Function.prototype.myBind = function (thisArg, ...presetArgs) {
  const fn = this                      // 闭包保存原函数
  function bound(...laterArgs) {
    // new 优先：用 new 调 bound 时 this 是新实例，忽略绑定的 thisArg
    return fn.apply(this instanceof bound ? this : thisArg, [...presetArgs, ...laterArgs])
  }
  bound.prototype = Object.create(fn.prototype) // 保持原型链：new bound() 仍是 fn 的实例
  return bound
}

/* ===== 使用示例与预期输出 ===== */
function greet(greeting, punctuation) {
  return `${greeting}，${this.name}${punctuation}`
}
const obj = { name: '小明' }

console.log(greet.myCall(obj, '你好', '！'))         // 预期：你好，小明！
console.log(greet.myApply(obj, ['早上好', '。']))     // 预期：早上好，小明。

const boundGreet = greet.myBind(obj, '晚上好')        // 预设第一个参数
console.log(boundGreet('~'))                         // 预期：晚上好，小明~

console.log(greet.myCall(123, '嘿', ''))             // 预期：嘿，undefined（this 被包成 Number 对象，没有 name 属性）

// new 优先：new 调用时忽略 bind 的 thisArg，且原型链保持
function Animal(name) { this.name = name }
const BoundAnimal = Animal.myBind({ name: '被忽略' })
const a = new BoundAnimal('旺财')
console.log(a.name, a instanceof Animal)             // 预期：旺财 true（thisArg 被忽略）
```

:::derive 从零推导：手写 call/apply/bind

### 第 1 步：从需求出发——用最朴素的办法换 this

空白文件第一行写什么？先不追求完美，用最笨但最直观的办法解决问题：想让 `fn` 执行时 this 指向 `obj`，就把 fn 变成 obj 的方法再调用——`obj.fn()` 时 this 天然是 obj。

```js
function myCallDemo(fn, obj) {
  obj.tempFn = fn   // 挂上去
  obj.tempFn()      // this → obj
  delete obj.tempFn // 删掉
}
```

**为什么这么写**：隐式绑定是 JS 里唯一能"指定 this"的天然机制，其他一切手段（call/bind）都是对它的封装。想通了这一步，手写 call 就只剩工程细节。

### 第 2 步：补齐工程细节——属性名冲突、执行时机与返回值

朴素版有三个漏洞：`tempFn` 可能覆盖对象已有属性（换成 `Symbol` 就绝对安全）；函数执行后必须 `delete`（不留污染）；原函数可能有返回值，必须接住并带回去。再加上 thisArg 为 null/undefined 时兜底到全局对象、为数字/字符串等基础值时用 `Object()` 包一层（隐式绑定要求"属性挂在对象上"），call 就完整了。

```js
Function.prototype.myCall = function (thisArg, ...args) {
  thisArg = thisArg === null || thisArg === undefined ? globalThis : Object(thisArg)
  const key = Symbol('fn')
  thisArg[key] = this
  const result = thisArg[key](...args)
  delete thisArg[key]
  return result
}
```

**为什么这么写**：`this` 在 myCall 里指向被调用的函数本身（`greet.myCall(...)` 中 this === greet），这正是把方法挂到 `Function.prototype` 上的意义；`...args` 用剩余参数收集逐个传入的实参，与 call 的签名一致。

### 第 3 步：apply 只是换了传参姿势

apply 与 call 唯一区别是第二个参数是数组。它没有任何新逻辑，直接转调 call——把数组展开成逐个参数即可，还要给 args 一个默认空数组兜底。

```js
Function.prototype.myApply = function (thisArg, args = []) {
  return this.myCall(thisArg, ...args)
}
```

**为什么这么写**：识别出"两个 API 共享同一内核、只差外壳"就绝不写两遍核心逻辑——这也是面试时的加分表达："apply 复用 call，差别仅在参数展开"。

### 第 4 步：bind 第一步——返回新函数，闭包记住一切

bind 与 call 的本质不同：**不立即执行**。所以需要造一个新函数 bound 返回出去，用闭包把 thisArg 和预设参数存进它的"随身记忆"，等将来调用时再取出，与调用时新传的参数拼接后转调 apply。

```js
Function.prototype.myBind = function (thisArg, ...presetArgs) {
  const fn = this
  return function bound(...laterArgs) {
    return fn.apply(thisArg, [...presetArgs, ...laterArgs])
  }
}
```

**为什么这么写**：闭包是 bind 的存储介质——bound 被返回后，原本的 thisArg/presetArgs 依然可达；参数顺序"预设在前、后传在后"，这决定了 `bind(obj, '杭州')` 后再传参会排在第二位。

### 第 5 步：处理 new——new 优先与原型链接

如果有人 `new bound()` 呢？new 的规则是创建新实例并把 this 指向它，优先级高于显式绑定。判断手法：`this instanceof bound`——如果当前 this 能沿着 bound 的原型链查到，说明这是 new 调用，就把 this 交给原函数；否则才用绑定的 thisArg。同时必须把 bound.prototype 接回 fn.prototype，否则 new 出来的对象不是原函数的实例。

```js
function bound(...laterArgs) {
  return fn.apply(this instanceof bound ? this : thisArg, [...presetArgs, ...laterArgs])
}
bound.prototype = Object.create(fn.prototype)
```

**为什么这么写**：`Object.create(fn.prototype)` 创建一个原型指向 fn.prototype 的空对象作为 bound.prototype，既保留了原型链（instanceof 判定成立），又不会让 new 误改 fn.prototype 本身；不接原型链的话，`new BoundAnimal() instanceof Animal` 会是 false，类型体系就断了。

### 第 6 步：组装并用四个用例验收

把三件套拼起来，写四个用例逐一验收：call 换 this、apply 数组传参、bind 预设参数 + 后补参数、new 调用时 thisArg 被忽略且 `instanceof` 成立。四条输出与原生行为完全一致，手写完成。回看整个过程：call 是"挂载—调用—删除"三拍子，apply 是 call 的换皮，bind 是"闭包存状态 + new 兼容"的进阶版。

**为什么这么写**：手写类知识点的验收标准不是"看着对"，而是和原生行为逐条对拍——预期输出写在注释里，谁运行谁知道。这三份实现合计不到 50 行，却覆盖了隐式绑定、闭包、原型链、new 四个阶段 1 的核心概念，是检验基础是否扎实的绝佳试金石。

:::
