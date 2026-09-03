---
id: s1-js-prototype
title: 原型链
stage: 1
deps: [s1-js-types]
tags: [javascript, 原型链, 继承, 面向对象]
anchor: 实例找属性顺藤摸瓜，摸到 Object.prototype 才罢休
card_q: new 一个函数时发生了什么？
card_a: 四步：创建空对象并把它的 __proto__ 指向构造函数的 prototype；把 this 绑定为新对象执行函数；若函数返回对象则用返回值，否则返回新对象。
related: [s1-js-this, s3-react-jsx-vdom]
---

# 原型链

## 小白讲解

你写 `const list = [1, 2, 3]` 时有没有奇怪过：`list` 里明明只有三个数字，凭什么 `list.map(...)` 能用、`list.length` 能读？这些能力没人往 `list` 里塞过，它们来自本页的主角——**原型链（prototype chain，JS 对象"找帮手"的一条固定线路）**。它是 JS 面向对象体系的全部地基，也是 `class`、继承这些高级写法的底层真相。

### 它是什么：对象之间共享方法与属性的机制

JS 是基于**对象（object，属性和值的集合，类似一张登记表）**的语言。问题来了：如果创建了 1000 个狗对象，每个都要带一份自己的 `bark` 方法（方法是能被执行的函数属性），内存就浪费了 1000 份相同代码。JS 的解法是：**把公共方法放进一个共享的仓库，所有实例按需来取**——这个仓库就叫**原型（prototype）**。

两个容易混的名字，各记一句话：

- **prototype**：函数身上的属性（`Dog.prototype`）。只有函数才有，它是"给未来实例准备的公共仓库"。普通函数叫函数，用来配合 `new` 生成对象的函数叫**构造函数（constructor function，首字母大写是约定，如 `Dog`）**。
- **__proto__**：对象身上的属性。每个对象都有，指向"创建自己的那个构造函数的 prototype"。实例就是靠它连上公共仓库的。

### 属性查找：顺藤摸瓜

当你访问 `dog.bark` 时，引擎按固定顺序查找：

1. 先看 `dog` 自己身上有没有；
2. 没有就顺着 `dog.__proto__` 去构造函数的 `Dog.prototype` 上找；
3. 还没有就继续顺着 `Dog.prototype.__proto__` 向上，普通函数构造的对象这一站是 `Object.prototype`（所有对象的"总仓库"，`toString`、`hasOwnProperty` 都住这里）；
4. `Object.prototype.__proto__` 是 `null`（表示"到此为止"），还没找到就返回 `undefined`。

这一整条 `实例 → 构造函数.prototype → Object.prototype → null` 的查找线路就是**原型链**。想知道某属性是"自己的"还是"继承来的"，用 `obj.hasOwnProperty('属性名')`：自有属性返回 true，从原型上借来的返回 false。

<figure>
  <svg width="100%" viewBox="0 0 560 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="原型链逐级查找示意">
    <rect x="150" y="18" width="260" height="46" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
    <text x="280" y="38" font-size="13" text-anchor="middle" fill="#166534">实例 dog（自有属性 name = '旺财'）</text>
    <text x="280" y="56" font-size="11" text-anchor="middle" fill="#15803d">第 1 站：先找自己</text>
    <line x1="280" y1="64" x2="280" y2="92" stroke="#64748b" stroke-width="2"/>
    <polygon points="280,92 275,82 285,82" fill="#64748b"/>
    <text x="292" y="84" font-size="11" fill="#64748b">__proto__</text>
    <rect x="150" y="94" width="260" height="46" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>
    <text x="280" y="114" font-size="13" text-anchor="middle" fill="#1d4ed8">Dog.prototype（bark 住在这里）</text>
    <text x="280" y="132" font-size="11" text-anchor="middle" fill="#1d4ed8">第 2 站：构造函数的公共仓库</text>
    <line x1="280" y1="140" x2="280" y2="168" stroke="#64748b" stroke-width="2"/>
    <polygon points="280,168 275,158 285,158" fill="#64748b"/>
    <text x="292" y="160" font-size="11" fill="#64748b">__proto__</text>
    <rect x="150" y="170" width="260" height="46" rx="8" fill="#fef9c3" stroke="#ca8a04" stroke-width="2"/>
    <text x="280" y="190" font-size="13" text-anchor="middle" fill="#854d0e">Object.prototype（toString / hasOwnProperty）</text>
    <text x="280" y="208" font-size="11" text-anchor="middle" fill="#854d0e">第 3 站：所有对象的"总仓库"</text>
    <line x1="280" y1="216" x2="280" y2="244" stroke="#64748b" stroke-width="2"/>
    <polygon points="280,244 275,234 285,234" fill="#64748b"/>
    <rect x="215" y="246" width="130" height="36" rx="8" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.5"/>
    <text x="280" y="269" font-size="13" text-anchor="middle" fill="#475569">null（查找终点）</text>
  </svg>
  <figcaption>访问 dog.bark 时沿 __proto__ 逐站向上查找，命中 Dog.prototype；摸到 null 还没找到就返回 undefined。</figcaption>
</figure>

### new 的四步：实例与原型是怎么连上的

`const dog = new Dog('旺财')` 这一行，引擎在幕后做了四件事：

```js
// new Dog('旺财') 大致等价于：
const dog = {}                      // 1. 创建一个空对象
dog.__proto__ = Dog.prototype       // 2. 把它连到构造函数的公共仓库
Dog.call(dog, '旺财')               // 3. 把 this 指向新对象，执行函数体（name 挂到它身上）
// 4. 函数若没返回对象，就把这个新对象交出去
```

第 2 步是原型机制的开关：从此 `dog` 才能顺着 `__proto__` 摸到 `Dog.prototype`。第 3 步的 `this` 规则下一页细讲。

### 继承的演进与 class

想让"猫科动物"继承"动物"的方法，早期 JS 全靠手工摆弄原型链（原型链继承 → 借用构造函数 → 组合继承），写法绕、坑多。ES6 的 **class（类）**把这些动作打包成 `class Dog extends Animal` 的清爽语法——它是**语法糖（syntax sugar，新写法更甜更好读，但底层机制完全不变）**：class 底层仍然是构造函数 + 原型。学原型不是为了天天手写它，而是为了看穿 class、内置数组方法、甚至框架组件对象的真身。

### 常见误区

- **误区一：__proto__ 和 prototype 是同一个东西。** 不是。prototype 挂在函数上（仓库本体），__proto__ 挂在对象上（通往仓库的指针），方向是 `实例.__proto__ === 构造函数.prototype`。
- **误区二：往内置原型上加方法是好用法。** 给 `Array.prototype` 随便塞方法可能污染所有数组、与未来标准冲突，工程上禁止。
- **误区三：只有对象才有原型。** 函数本身也是对象（见[类型](#/t/s1-js-types)页的引用类型），所以函数既有自己的 prototype（给实例用），也有自己的 `__proto__`（指向 `Function.prototype`）。

## 生活类比

**类比一：家谱与祖传手艺。** 实例像家里的小辈：自己不会的技能就"问爸妈"（构造函数的 prototype），爸妈不会问爷爷奶奶（Object.prototype 这一支的总源头），一代代问上去，问到"祖宗十八代以上"（null）还没人会，才承认"这门手艺我们家没有"。改一位长辈的技能（改 prototype），所有晚辈自动都会——这就是继承；小辈自己学的技能（自有属性）则别人带不走。

**类比二：公司模板文档与共享盘。** 行政在共享盘放了一份"周报模板"（prototype），每个员工新建的周报（实例）都从模板衍生：填的内容是自己的（自有属性），格式规范来自模板。某天行政把模板里的 logo 换了（修改 prototype），之后新建的所有周报自动带新 logo，但已经发出去的旧周报不受影响——属性查找是"用时去取"，不是"复制进自己家"。

## 交互动画

图里每一环就是原型链上的一站，从实例 dog 一路排到 null。点击「查找」按钮，观察 bark 这个属性如何从 dog 出发、沿 __proto__ 一环环向上查找，在哪一站命中就亮哪站；再把查找目标换成 `meow`（链上不存在的属性）点一次，看它一路摸到 null 才给出"undefined"的结论——这就是"顺藤摸瓜，摸到 null 才罢休"。

::anim proto-chain-viz
```json
{"chain":[{"name":"实例 dog（new Dog('旺财')）","props":["name = '旺财'"]},{"name":"Dog.prototype","props":["bark","constructor: Dog"]},{"name":"Object.prototype","props":["toString","hasOwnProperty"]},{"name":"null（链的尽头）","props":[]}],"lookup":"bark"}
```

## 动手检验

学完就练，三道小题检验你是不是真的会"顺藤摸瓜"（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[JS 类型与隐式转换](#/t/s1-js-types) —— 先建立"对象是引用类型、函数也是对象"的认知，理解原型才有落点：原型本质上是对象之间共享属性的机制。
- **后置知识**：[this 的指向规则](#/t/s1-js-this) —— new 绑定的第 3 步"把 this 指向新对象执行函数"正是 this 四大规则之一，两页连读才能拼出完整的对象创建流程。
- **横向联系**（跨阶段）：[React JSX 与虚拟 DOM](#/t/s3-react-jsx-vdom) —— React 的 class 组件靠 extends 继承基类方法，createElement 生成的元素对象也带原型；框架对象模型的每一层都踩在原型机制上。

## 记忆锚点

> 🧠 **口诀**：实例找属性顺藤摸瓜，摸到 Object.prototype 才罢休
>
> 🃏 **复习卡片**
> **问**：new 一个函数时发生了什么？
> **答**：四步：创建空对象并把它的 __proto__ 指向构造函数的 prototype；把 this 绑定为新对象执行函数；若函数返回对象则用返回值，否则返回新对象。
