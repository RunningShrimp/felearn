---
id: s5-mini-bundler
title: 手写简易打包器
stage: 5
deps: [s4-esm-cjs, s4-vite]
tags: [打包器, ast, 依赖图, 构建原理]
anchor: 解析依赖画图，包装模块串联执行
card_q: 打包器的核心流程是什么？
card_a: 从入口解析 AST 收集 import 依赖→递归构建依赖图→把每个模块包装成函数（用缓存实现单例）→拼接 runtime 按依赖图加载执行，生成 bundle。
related: [s7-lazyload-codesplit]
---

# 手写简易打包器

## 小白讲解

阶段 4 我们天天和 Vite、webpack 打交道：敲一行 `npm run build`，几十个源码文件就变成了一个（或几个）能直接给浏览器用的 `bundle`（捆，指打包产物文件）。这中间发生了什么？这一页我们亲手写一个**不到百行的迷你打包器**，把流程从头到尾跑通——写完你会发现，webpack 和 Rollup 的主干逻辑和它一模一样，只是每个环节都做得精细一万倍。

### 为什么需要打包器：浏览器"吃不下"散装模块

现代项目动辄几百个模块文件。浏览器虽然原生支持 ES Module（阶段 4 讲过：`import`/`export` 语句），但一个模块一次请求，几百个模块就是几百次网络往返，加载慢、瀑布深。打包器做的事一句话概括：**把散装模块按依赖关系压成一个文件，让浏览器一次拿完**。开发阶段 Vite 反其道而行（按需请求单个模块换快启动，见[Vite 原理与配置](#/t/s4-vite)），但生产构建仍然要打包——所以理解打包，就是理解构建工具的核心。

### 四步主线：读入口 → 解析依赖 → 依赖图 → 拼接

第一步，**读入口**：你配置里写的 `entry`（如 `main.js`）是唯一的起点。第二步，**解析依赖**：读出入口代码后，找出它 `import` 了哪些模块。认真做要先把代码字符串解析成 **AST（抽象语法树，把代码解析成树状结构的对象，`import` 语句会成为树上一个节点）**——webpack 内置解析器基于 acorn（babel-loader 转译链里才用 `@babel/parser`），Rollup 3 及以前用 acorn、Rollup 4 起换成基于 SWC 的原生解析器；我们的教学版用两条正则应付演示，本文会说明这么做差在哪。第三步，**递归构建依赖图**：对每个被 import 的模块重复第二步，直到不再出现新模块，得到一张**模块依赖图**（module graph，"谁依赖谁"的有向图）。第四步，**拼接 bundle**：把每个模块的代码包装成一个函数、统一收进一个大对象，再配一小段"引导代码"（**runtime**，运行时引导器，负责按依赖图调度执行），写进一个文件。

<figure>
  <svg width="100%" viewBox="0 0 560 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="打包器四步流程示意图">
    <defs>
      <marker id="ar4" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0,0 L7,3 L0,6" fill="#475569"/></marker>
    </defs>
    <rect x="20" y="30" width="96" height="46" rx="8" fill="#e0e7ff" stroke="#6366f1" stroke-width="1.5"/>
    <text x="68" y="50" font-size="11" text-anchor="middle" fill="#3730a3">① 读入口</text>
    <text x="68" y="66" font-size="10" text-anchor="middle" fill="#64748b">main.js</text>
    <line x1="116" y1="53" x2="152" y2="53" stroke="#475569" stroke-width="1.5" marker-end="url(#ar4)"/>
    <rect x="154" y="30" width="110" height="46" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="209" y="50" font-size="11" text-anchor="middle" fill="#166534">② 解析 import</text>
    <text x="209" y="66" font-size="10" text-anchor="middle" fill="#4d7c0f">真实工具用 AST</text>
    <line x1="264" y1="53" x2="300" y2="53" stroke="#475569" stroke-width="1.5" marker-end="url(#ar4)"/>
    <rect x="302" y="30" width="110" height="46" rx="8" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.5"/>
    <text x="357" y="50" font-size="11" text-anchor="middle" fill="#854d0e">③ 递归建依赖图</text>
    <text x="357" y="66" font-size="10" text-anchor="middle" fill="#a16207">谁依赖谁，画成图</text>
    <line x1="412" y1="53" x2="448" y2="53" stroke="#475569" stroke-width="1.5" marker-end="url(#ar4)"/>
    <rect x="450" y="30" width="96" height="46" rx="8" fill="#dbeafe" stroke="#2563eb" stroke-width="1.5"/>
    <text x="498" y="50" font-size="11" text-anchor="middle" fill="#1e40af">④ 拼接 bundle</text>
    <text x="498" y="66" font-size="10" text-anchor="middle" fill="#1d4ed8">函数包装 + runtime</text>
    <text x="20" y="106" font-size="13" font-weight="bold" fill="#334155">第③步展开：本例的依赖图</text>
    <rect x="60" y="124" width="84" height="32" rx="6" fill="#fee2e2" stroke="#dc2626" stroke-width="1.5"/>
    <text x="102" y="145" font-size="11" text-anchor="middle" fill="#991b1b">main.js</text>
    <rect x="250" y="112" width="84" height="32" rx="6" fill="#f1f5f9" stroke="#64748b" stroke-width="1.5"/>
    <text x="292" y="133" font-size="11" text-anchor="middle" fill="#475569">math.js</text>
    <rect x="250" y="162" width="84" height="32" rx="6" fill="#f1f5f9" stroke="#64748b" stroke-width="1.5"/>
    <text x="292" y="183" font-size="11" text-anchor="middle" fill="#475569">format.js</text>
    <path d="M 144 136 C 190 130, 210 126, 248 128" fill="none" stroke="#94a3b8" stroke-width="1.4" marker-end="url(#ar4)"/>
    <path d="M 144 152 C 190 162, 210 172, 248 178" fill="none" stroke="#94a3b8" stroke-width="1.4" marker-end="url(#ar4)"/>
    <path d="M 334 170 C 372 162, 380 140, 336 130" fill="none" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="5 3" marker-end="url(#ar4)"/>
    <text x="190" y="118" font-size="10" fill="#64748b">import math</text>
    <text x="176" y="176" font-size="10" fill="#64748b">import format</text>
    <text x="360" y="152" font-size="10" fill="#64748b">import math（重复依赖，只收一份）</text>
    <text x="20" y="226" font-size="13" font-weight="bold" fill="#334155">第④步展开：产物的骨架</text>
    <rect x="20" y="238" width="520" height="50" rx="6" fill="#0f172a"/>
    <text x="36" y="258" font-size="10" fill="#7dd3fc">var __modules = { "main.js": fn, "math.js": fn, "format.js": fn }   ← 每个模块包成函数</text>
    <text x="36" y="276" font-size="10" fill="#86efac">function __require(id){ 缓存判断 → 执行模块函数 → 返回 exports }   ← runtime</text>
  </svg>
  <figcaption>打包四步：读入口、解析 import、递归建依赖图、包装拼接；重复依赖只进图一次。</figcaption>
</figure>

### 模块包装与 require 缓存：单例是怎么来的

产物里每个模块被包成 `function (exports, require) { ... }`：**包装**解决了两大问题。其一，模块顶层的 `import/export` 语句浏览器混合加载时不认，包装时顺手改写——`import { add } from './math.js'` 改成 `const { add } = require('math.js')`，`export const PI` 改成 `exports.PI =`（真实工具会做更完整的转换）。其二，包装成函数后，模块顶层代码**从"全局作用域裸跑"变成"函数内私跑"**，变量不再互相污染。而 runtime 里的 `__cache`（缓存表）保证一个模块只执行一次、导出对象全局唯一——这就是**单例**：`math.js` 被 main 和 format 同时依赖，但它的顶层代码只跑一遍，两边拿到的 `exports` 是同一个对象。回忆[ES Module 与 CommonJS](#/t/s4-esm-cjs)：这套"require + exports + 缓存"正是 CommonJS 的执行模型，打包器把浏览器不认的 ESM 翻译成了它。

### 真实工具在这条路上加了什么

只提三句，知道方向即可：**loader**（加载器）在"读文件"和"解析"之间插入翻译层，让 ts、jsx、图片都能变成 JS；**插件钩子**在四步的每个环节开放介入点，上面几页讲的框架插件都长在这里；生产构建还会做摇树优化与按需拆包——它们分别属于压缩死代码和代码分割的课题，进阶内容见[懒加载与代码分割](#/t/s7-lazyload-codesplit)。

### 常见误区

- **误区一：打包器会执行代码。** 它只"读、改、拼"，运行发生在产物被加载时。所以解析阶段只关心语法结构，不关心变量当时的值。
- **误区二：依赖图遍历不会停。** A import B、B import A 的循环依赖很常见，遍历时必须标记"已处理"（我们的 `if (graph[id]) return` 就是在防死循环）。
- **误区三：正则解析够用了。** 演示可以，生产不行：字符串里出现 `import` 字样、多行 import、`export default` 等都会让正则误伤或漏抓——这就是真实工具坚持先建 AST 的原因：AST 精确到"这是一个 import 声明节点"，而不是"长这样的文本"。

## 生活类比

**类比一：旅行社组团出发。** 游客分散在城市各处（散装模块），航班只认整团名单（浏览器要一个文件）。旅行社从发起人（入口 main.js）开始登记："你还约了谁？"（解析 import）——发起人说约了数学老师和翻译；再分别去问数学老师和翻译，翻译又说她和数学老师搭伴（递归建依赖图）。重复报名的人只登记一次（缓存单例），最后全团发一辆大巴（bundle）出发，导游（runtime）手里那份座位表决定谁先谁后上车。

**类比二：编辑部出版套装书。** 读者（浏览器）只想买一本书，不想东拼西凑买散页。编辑部（打包器）收齐原稿后先画"章节引用关系图"（依赖图）防漏防重，然后统一术语和格式（把 import/export 改写成产物内的调用），再按引用关系排好阅读顺序，最后装订成一本带目录页（runtime）的书——读者翻到正文时，目录页负责"要读第 3 章先确保第 1 章已读过"的调度。

## 交互动画

下面的动画就是打包器的"施工直播"：点「下一步」，从入口 main.js 开始，看依赖图一格格被点亮（main 指向 math 和 format，format 又指向 math，math 被两个模块依赖但只画一次）；依赖图完整后继续点，看到所有模块被收拢合并成单个 bundle 产物。建议数一数模块节点和连线，对上图中的依赖关系。

::anim bundler-flow
```json
{"entry": "main.js", "modules": [{"name": "main.js", "deps": ["math.js", "format.js"]}, {"name": "math.js", "deps": []}, {"name": "format.js", "deps": ["math.js"]}]}
```

## 动手检验

学完就练，三道小题检验你是否吃透了打包器四步主线（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[ES Module 与 CommonJS](#/t/s4-esm-cjs) —— import 能被静态分析、依赖能被翻译成 require，靠的是两大模块体系语义，先修它才能看懂改写逻辑。
- **后置知识**：[懒加载与代码分割](#/t/s7-lazyload-codesplit) —— 本页打出"一个大包"，下一页讲怎么按需拆成多个 chunk，理解拆包先要懂合包。
- **横向联系**（跨阶段）：[npm 与 pnpm 依赖管理](#/t/s4-npm-pnpm) —— "从入口出发递归解析依赖、已处理的不重复处理"，正是包管理器安装依赖时遍历 node_modules 的同一套算法，一个用在构建期一个用在安装期。

## 记忆锚点

> 🧠 **口诀**：解析依赖画图，包装模块串联执行
>
> 🃏 **复习卡片**
> **问**：打包器的核心流程是什么？
> **答**：从入口解析 AST 收集 import 依赖→递归构建依赖图→把每个模块包装成函数（用缓存实现单例）→拼接 runtime 按依赖图加载执行，生成 bundle。

## 参考实现

下面是一个真正可运行的迷你打包器：三个虚拟模块（main → math + format，format → math）被打成一个 bundle，并用 `eval` 直接执行验证。运行后先打印生成的 bundle 源码，再打印 bundle 执行的输出。教学简化点：① 用正则解析 import/export（真实工具用 AST，理由见"常见误区"）；② 只支持命名导入导出，不含 `export default` 与动态 `import()`。

```js
// ===== mini-bundler：读入口 → 解析 import → 依赖图 → 拼接 bundle（教学简化版）=====
const files = {   // 虚拟文件系统：main.js 依赖 math.js 和 format.js，format.js 又依赖 math.js
  'main.js': `
    import { add } from './math.js'
    import { greet } from './format.js'
    console.log(greet('小白') + '，1+2=' + add(1, 2))
  `,
  'math.js': `
    export function add(a, b) { return a + b }
    export const PI = 3.14
  `,
  'format.js': `
    import { PI } from './math.js'
    export function greet(name) { return '你好 ' + name + '（π=' + PI + '）' }
  `,
}

// ① 解析：把 ESM 语法改写成模块函数内可执行的形式，顺便收集依赖
function transform(code) {
  const deps = []
  const out = code
    .replace(/import\s*\{([^}]*)\}\s*from\s*['"]\.\/([^'"]+)['"];?/g, (_, names, path) => {
      deps.push(path)                       // 记录依赖（真实工具在 AST 的 ImportDeclaration 节点收集）
      return `const {${names}} = require("${path}");`
    })
    .replace(/export\s+function\s+(\w+)/g, 'exports.$1 = function $1')
    .replace(/export\s+const\s+(\w+)\s*=/g, 'exports.$1 =')
  return { deps, out }
}

// ② 从入口递归构建依赖图
const graph = {}
function build(id) {
  if (graph[id]) return                     // 已处理过：防重复、也防循环依赖死循环
  const { deps, out } = transform(files[id])
  graph[id] = { deps, code: out }
  deps.forEach(build)                       // 深度优先：依赖的模块也要进图
}

// ③ 拼接：每个模块包成函数 + 一个带缓存的 require（runtime）
function bundle(entry) {
  build(entry)
  const modules = Object.entries(graph).map(([id, m]) =>
    `  "${id}": function (exports, require) {\n${m.code}\n  },`).join('\n')
  return `var __modules = {
${modules}
};
var __cache = {};
function __require(id) {
  if (__cache[id]) return __cache[id].exports   // 缓存命中：模块只执行一次，导出是单例
  var module = { exports: {} }
  __cache[id] = module
  __modules[id](module.exports, __require)      // 把 require 传进去，模块内部才能加载自己的依赖
  return module.exports
}
__require("${entry}");
`
}

// ===== 使用示例：两个模块的 import 关系被打成一个可执行 bundle =====
const code = bundle('main.js')
console.log('===== 生成的 bundle =====\n' + code)
console.log('===== 执行 bundle 的输出 =====')
eval(code)   // 也可 writeFileSync('bundle.js', code) 后用 node bundle.js 运行
// 预期输出：
// ===== 生成的 bundle =====
// var __modules = {
//   "main.js": function (exports, require) { const { add } = require("math.js"); ... },
//   "math.js": function (exports, require) { exports.add = function add(a, b) { return a + b } ... },
//   "format.js": function (exports, require) { const { PI } = require("math.js"); ... },
// };
// ...（__require 带缓存的 runtime）...
// ===== 执行 bundle 的输出 =====
// 你好 小白（π=3.14），1+2=3     ← format.js 成功通过依赖图拿到了 math.js 的 PI
```

:::derive 从零推导：手写简易打包器
### 第 1 步：从需求出发——浏览器只想要一个文件
空白文件第一行之前，把目标写成一句话：**输入一个入口文件，输出一个能直接执行的 JS 文件**。倒推需要回答三个问题：入口还依赖谁？依赖的代码怎么塞进一个文件？塞进去之后按什么顺序执行？
**为什么这么写**：先把"输入/输出"钉死，四个步骤都是从这三问里长出来的，写代码时每一步都有判据，不会写着写着跑偏。
### 第 2 步：读文件，先"看见"import
写一个虚拟文件系统（对象模拟 `files`）和入口 `main.js`，第一版只做一件事：用正则把 `import {...} from './x.js'` 找出来，打印依赖列表。找的同时顺手把这条 import **改写**成 `const {...} = require("x.js")`——反正要动它，一次遍历做两件事。
**为什么这么写**：解析和改写合并，产出的文本已经是"模块函数里能跑"的形态；同时明确这是教学取巧，正则认的是文本不是语法，生产必须换成 AST。
### 第 3 步：递归建依赖图——不见新模块不罢休
对每个依赖递归调用 `build`，用 `graph` 对象兼做"已访问标记"：进过的模块直接 return。跑完打印 graph，你会看到 main → math/format、format → math 的图，math 虽被依赖两次只处理一次。
**为什么这么写**：递归 + 访问标记是图遍历的标准姿势，既保证"不漏"（依赖都会进图）又保证"不重、不死循环"（循环依赖到标记处就停）。
### 第 4 步：包装——每个模块关进函数里
把改写后的代码包成 `function (exports, require) { ... }`，以模块路径为键放进 `__modules` 大对象。这一步顺手解决了变量污染：模块顶层从此有了自己的函数作用域。
**为什么这么写**：① 顶层 import 已改写成 require，require 必须作为参数传进来模块才够得着；② exports 作参数，模块向外部"交作业"有了统一出口——这正是 CommonJS 执行模型的形状。
### 第 5 步：runtime——一个带缓存的 require
写 `__require(id)`：查缓存 → 没有就建 `{ exports: {} }`、**先登记缓存再执行模块** → 执行完返回 exports。最后一句 `__require("main.js")` 点火。
**为什么这么写**："先登记再执行"是循环依赖不崩的关键（A 执行中途要 B，B 执行中途又要 A 时，A 的半成品 exports 已在缓存里，拿到的是未填充完的对象而不是无限递归）；而单例语义（math.js 只跑一次、format 和 main 拿同一个 exports）全靠这张缓存表。
### 第 6 步：拼接产物并执行验证
把 `__modules` 对象和 runtime 拼成一个大字符串，`eval` 或写盘执行。看到输出"你好 小白（π=3.14），1+2=3"的那一刻，验证了整条链路：format.js 通过依赖图成功拿到 math.js 的 PI——**两个模块的 import 关系，真的被打进了一个自包含的文件**。
**为什么这么写**：产物必须"能跑"才算数，拼接器最容易错在引号转义和换行，用真实执行当测试，比肉眼检查可靠得多。
### 第 7 步：对齐真实工具——每一步都对应一个工业级零件
webpack 把正则换成 acorn 这样的内置解析器建 AST（精确识别 import/export/动态 import，还能摇树）；"读文件改内容"一层抽成 loader（ts/jsx/图片都能变 JS）；四步的关键节点开放成 plugin 钩子；"一个大包"按动态 import 切成多个 chunk（这是代码分割的课题）。骨架未变：**解析 → 依赖图 → 包装 → 拼接**，你写的这 50 行就是它们的骨架简笔画。
**为什么这么写**：工业工具的复杂度几乎都花在"边界情况"与"扩展点"上；先手握最小闭环，再去看它们时，每个配置项都能对号入座到四步中的某一步。
:::
