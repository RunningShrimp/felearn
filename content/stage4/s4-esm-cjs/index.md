---
id: s4-esm-cjs
title: ES Module 与 CommonJS
stage: 4
deps: [s1-js-es6]
tags: [模块化, esm, commonjs, 打包]
anchor: CJS 运行时拷贝值，ESM 静态绑引用
card_q: ESM 与 CommonJS 的核心区别？
card_a: CJS 运行时加载、导出值拷贝、可动态 require；ESM 编译期静态分析、导出只读绑定（值实时同步）、支持 tree-shaking，是浏览器原生模块标准。
related: [s4-vite, s5-mini-bundler]
---

# ES Module 与 CommonJS

## 小白讲解

想象你在写一个 3000 行的 `script.js`：几百个变量挤在同一个全局环境里，任何一个都可能被另一段代码悄悄改掉；想复用其中一段函数，只能整份文件复制粘贴。这就是早期网页开发的真实困境。**模块系统**就是为解决它而生的：把代码拆进独立的文件，每个文件拥有自己的"小房间"（模块作用域），想给别人用什么就明确**导出（export）**，想用别人的东西就明确**导入（import）**。界限清晰，互不污染。

### 两套主流方案从哪来

JavaScript 语言本身长期没有官方模块标准，于是历史上出现了两套并存至今的方案：

- **CommonJS（简称 CJS）**：2009 年 Node.js（让 JS 跑在服务器上的运行时环境）诞生时采用的模块方案。每个文件就是一个模块，用 `require()` 导入、`module.exports` 导出。npm 上大量老包至今仍是 CJS 格式。
- **ES Module（简称 ESM）**：2015 年 ES6 正式定稿的**语言官方标准**，用 `import` / `export` 语法，现代浏览器原生支持，Node 从较新版本起也完整支持。

语法长这样（两套对照）：

```js
// CJS（CommonJS）：Node 风格，文件后缀 .js 或 .cjs
const path = require('node:path');        // 导入：一个函数调用
function add(a, b) { return a + b; }      // 两数相加
module.exports = { add };                 // 导出：往导出对象上挂东西
```

```js
// ESM：浏览器与 Node 通用的新标准，文件后缀 .js 或 .mjs
import { helper } from './utils.js';      // 导入：声明式语句
export function add(a, b) { return a + b; }  // 具名导出
export default class Calculator {}           // 默认导出
```

新项目默认写 ESM，但读老代码、维护 npm 包时 CJS 无处不在，所以两套都必须认识。

### 差异一：静态分析 vs 运行时加载

这是两者最本质的分水岭。CJS 的 `require()` 本质是一个**普通函数调用**：代码运行到那一行才去加载模块，所以它可以写在 if 分支里、路径可以用变量拼接——灵活，但代价是"不运行代码就不知道它到底依赖谁"。ESM 的 `import` 被语言规定**必须写在文件最顶层**，模块路径必须是**字符串字面量**（写死的字符串，不能是变量拼出来的）。于是打包器、压缩器这类工具只需要"读文本"，就能在**不执行任何代码**的前提下解析出完整的依赖关系图——这个能力叫**静态分析**。后面阶段要学的 tree-shaking（摇掉没用到的导出以减小产物体积）、Vite 秒级启动、手写打包器，全部建立在"静态"这个前提上。

<figure>
  <svg width="100%" viewBox="0 0 560 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ESM 静态依赖图解析示意">
    <defs>
      <marker id="arrow-esm" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b"/>
      </marker>
    </defs>
    <rect x="18" y="98" width="112" height="48" rx="8" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
    <text x="74" y="118" font-size="13" text-anchor="middle" fill="#1e40af" font-weight="bold">main.js</text>
    <text x="74" y="136" font-size="10" text-anchor="middle" fill="#3b82f6">入口（import 两个模块）</text>
    <rect x="236" y="24" width="112" height="48" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
    <text x="292" y="44" font-size="13" text-anchor="middle" fill="#166534" font-weight="bold">math.js</text>
    <text x="292" y="62" font-size="10" text-anchor="middle" fill="#16a34a">import format.js</text>
    <rect x="236" y="172" width="112" height="48" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
    <text x="292" y="192" font-size="13" text-anchor="middle" fill="#166534" font-weight="bold">ui.js</text>
    <text x="292" y="210" font-size="10" text-anchor="middle" fill="#16a34a">import format.js</text>
    <rect x="430" y="98" width="112" height="48" rx="8" fill="#fef9c3" stroke="#ca8a04" stroke-width="2"/>
    <text x="486" y="118" font-size="13" text-anchor="middle" fill="#854d0e" font-weight="bold">format.js</text>
    <text x="486" y="136" font-size="10" text-anchor="middle" fill="#a16207">无依赖（叶子模块）</text>
    <line x1="130" y1="112" x2="228" y2="56" stroke="#64748b" stroke-width="1.6" marker-end="url(#arrow-esm)"/>
    <line x1="130" y1="134" x2="228" y2="190" stroke="#64748b" stroke-width="1.6" marker-end="url(#arrow-esm)"/>
    <line x1="348" y1="52" x2="428" y2="110" stroke="#64748b" stroke-width="1.6" marker-end="url(#arrow-esm)"/>
    <line x1="348" y1="192" x2="428" y2="136" stroke="#64748b" stroke-width="1.6" marker-end="url(#arrow-esm)"/>
    <text x="280" y="130" font-size="11" text-anchor="middle" fill="#475569">工具只读文本、不跑代码</text>
    <text x="280" y="146" font-size="11" text-anchor="middle" fill="#475569">即可画出的完整依赖图</text>
  </svg>
  <figcaption>ESM 的 import 都在顶层、路径写死，工具"读文本"就能解析出整张静态依赖图。</figcaption>
</figure>

### 差异二：值拷贝 vs 只读绑定

第二个核心差异是"导入方拿到的到底是什么"。CJS 导出时，运行时会把导出的值**复制一份**给导入方——此后源模块内部变量再怎么变，你手里那份是当初的快照，不会跟着变。ESM 导出的则是一个**只读绑定**：import 进来的名字像一条通向源模块的"实时数据线"，源模块内部的值变了，你读到的也跟着变；反过来，你不可以在自己的文件里给它重新赋值（所以叫"只读"）。看一组对照实验：

```js
// counter.cjs —— CJS 版：导出的是值的拷贝
let count = 0;
setTimeout(() => { count = 1; }, 100);   // 100ms 后源模块内部改成 1
module.exports = { count };              // 导出此刻的快照

// main.cjs
const { count } = require('./counter.cjs');
setTimeout(() => { console.log(count); }, 200);  // 输出 0 —— 还是旧快照
```

```js
// counter.mjs —— ESM 版：导出的是实时绑定
export let count = 0;
setTimeout(() => { count = 1; }, 100);   // 源模块内部改成 1

// main.mjs
import { count } from './counter.mjs';
setTimeout(() => { console.log(count); }, 200);  // 输出 1 —— 跟着源模块变了
```

补充一个精度修正：值拷贝针对的是**原始类型**；导出的是**对象**时，拷贝的是引用——源模块修改对象内部属性，导入方仍能看到变化，只有对导出变量整体重新赋值才互不影响。

### 常见误区

- **误区一："import 的值不能改，所以永远是旧值"。** 正好说反了：不能重新赋值的是"你这一侧"，源模块那边改了你会实时看到新值——绑定是活的，只是只读。
- **误区二："浏览器能直接跑 require"。** 不行。浏览器只认 ESM（通过 `<script type="module">` 加载）；CJS 是 Node 体系的东西。两者共存靠互操作：Node 用 `package.json` 的 `"type": "module"` 字段或 `.mjs`/`.cjs` 后缀区分格式；在 ESM 项目里引入 CJS 老包，通常由构建工具自动转换适配。
- **误区三："module.exports 和 export default 差不多"。** 形似神不似：`module.exports` 可以整体替换成一个任意对象，而 ESM 的导出是编译期确定的"名字 → 绑定"清单，这也是老 CJS 包必须经过一层转换才能被 ESM 干净引入的原因。

## 生活类比

**类比一：复印件 vs 二维码。** 用 CJS 借资料，像去前台**复印一份**：复印那一刻的内容定格在你手里，图书馆后来修订了原书，你的复印件也不变——这就是"值拷贝"。用 ESM 借资料，像拿到**在线文档的二维码**：每次扫开的都是最新版，作者改了内容你一刷新就能看到——这就是"实时绑定"；但你不能在这份在线文档上乱涂乱改（只读），想改只能去源头（源模块）改。

**类比二：现点现做的小馆子 vs 提前报备的中央厨房。** CJS 像**现点现做的窗口**：服务员走到你那桌、什么时候下单（`require` 执行到那一行）才开始备菜，甚至可以看心情（if 条件、拼出来的路径）决定点什么——灵活，但没人能提前知道今天全部菜单。ESM 像**中央厨房**：菜单（import 语句）必须在开门前全部写在计划表顶层、菜名固定，于是采购员（打包器）不等开餐就能算出今天要进哪些货、哪些货根本没人点可以退掉（tree-shaking）——这就是静态分析的红利。

## 交互动画

下面这条流水线演示的正是"静态分析"的战果：打包器从入口出发，逐层解析 import，把整张依赖图画出来再合并成产物。请点"下一步"逐步播放：先看入口被解析，再看依赖一层层展开成图，最后合并为一个 bundle。全程注意一个关键点——**没有运行任何一行业务代码，依赖图就已经画完了**；这依赖 ESM 的静态性，而 CJS 要跑到 `require` 那一行才知道加载谁，所以传统工具只能边运行边收集依赖。

::anim bundler-flow
```json
{"entry":"main.js","modules":[{"name":"main.js","deps":["math.js","ui.js"]},{"name":"math.js","deps":["format.js"]},{"name":"ui.js","deps":["format.js"]},{"name":"format.js","deps":[]}]}
```

## 动手检验

学完就练：两套方案"谁拷贝、谁绑定、谁能静态分析"，三道小题检验你是否真的分清了（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[ES6+ 核心新特性](#/t/s1-js-es6) —— import/export 正是 ES6 定稿的模块标准，先掌握 let/const、解构等语法，学模块才不硌脚。
- **后置知识**：[Vite 原理与配置](#/t/s4-vite) —— Vite 开发时"不打包、按需编译"的整个架构，都建立在浏览器原生 ESM 之上。
- **横向联系**（跨阶段）：[手写简易打包器](#/t/s5-mini-bundler) —— 打包器的第一步就是静态解析 ESM 的 import 画依赖图，本页讲的"静态分析"在那页会被亲手实现一遍。

## 记忆锚点

> 🧠 **口诀**：CJS 运行时拷贝值，ESM 静态绑引用
>
> 🃏 **复习卡片**
> **问**：ESM 与 CommonJS 的核心区别？
> **答**：CJS 运行时加载、导出值拷贝、可动态 require；ESM 编译期静态分析、导出只读绑定（值实时同步）、支持 tree-shaking，是浏览器原生模块标准。
