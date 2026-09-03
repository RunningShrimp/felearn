---
id: s4-npm-pnpm
title: npm 与 pnpm 依赖管理
stage: 4
deps: [s4-esm-cjs]
tags: [npm, pnpm, 依赖管理, 语义化版本]
anchor: pnpm 链接省磁盘，幽灵依赖无处躲
card_q: pnpm 为什么快且省空间？解决了什么问题？
card_a: 全局 store 硬链接复用包文件，项目内符号链接组织结构；嵌套结构让代码只能访问直接声明的依赖，根治 npm 扁平化的幽灵依赖与多版本重复安装。
related: [s4-vite]
---

# npm 与 pnpm 依赖管理

## 小白讲解

写项目不可能每个轮子都自己造：日期格式化、请求库、UI 组件……这些别人写好发布的代码叫**包（package）**，而帮你"下载、安装、记录、更新"这些包的工具就是**包管理器**。**npm** 是装 Node 时自带的原生包管理器；**pnpm**（performant npm，"高性能 npm"）是新一代替代品，用不同的依赖组织方式解决了 npm 的两个历史包袱。

### package.json：项目的身份证

每个项目的根目录都有一个 `package.json`，它是依赖的"登记册"：

```json
{
  "name": "my-app",
  "version": "1.0.0",
  "scripts": { "dev": "vite" },
  "dependencies": {
    "vue": "^3.4.0"
  },
  "devDependencies": {
    "vite": "^5.4.8"
  }
}
```

- `dependencies`：**运行时**需要的包，会被打包进最终产物（如 vue）。
- `devDependencies`：只在**开发、构建阶段**用的工具（如 vite、eslint），不进产物。
- `scripts`：定义 `npm run dev` 这类快捷命令。

### semver：版本号也是一门语言

版本号 `4.17.21` 的三段叫**语义化版本（semver）**：**主版本.次版本.修订号**（major.minor.patch）。它自带兼容承诺：主版本变化 = 有破坏性改动；次版本 = 向后兼容的新功能；修订号 = 只修 bug。所以 `package.json` 里通常不写死版本，而是写范围：

- `^4.17.20`（插入符）：不跨主版本地往上升级——装 4.17.21、4.18.0 都行，5.0.0 不行。
- `~4.17.20`（波浪号）：更保守，只允许修订号变化——4.17.21 行，4.18.0 不行。

正因为写的是"范围"，两个人在不同时间安装，可能装出**不同版本**的依赖树。于是有了**锁文件**：npm 的 `package-lock.json`、pnpm 的 `pnpm-lock.yaml`。它记录"这次实际解析到的每个包的精确版本"，必须提交进仓库，保证团队成员和 CI 服务器装出**完全一致**的依赖。

### node_modules 的三代进化

第一代（npm 早期）：严格**嵌套**——每个包的依赖装在它自己的目录里。同一个包被不同项目层依赖时反复安装，目录深不见底，Windows 还常报"路径超长"。

第二代（npm v3+ / yarn）：**扁平化（hoisting，依赖提升）**——尽量把所有包都拍平提升到 `node_modules` 顶层。磁盘省了，但埋下著名的**幽灵依赖（phantom dependency）**问题：你没在 `package.json` 里声明 lodash，但某个第三方包依赖它、于是它被提升到了顶层，你 `import _ from 'lodash'` 居然能跑！哪天上游包升级后不再依赖 lodash，你的代码突然全线报错——因为它从来就不是"你的"依赖。

<figure>
  <svg width="100%" viewBox="0 0 560 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="npm 扁平化与 pnpm 链接结构对比">
    <rect x="14" y="18" width="256" height="216" rx="10" fill="#fef2f2" stroke="#dc2626" stroke-width="1.6"/>
    <text x="142" y="40" font-size="13" text-anchor="middle" fill="#991b1b" font-weight="bold">npm 扁平化</text>
    <rect x="34" y="54" width="216" height="160" rx="6" fill="#fff" stroke="#94a3b8" stroke-width="1.4"/>
    <text x="46" y="74" font-size="11" fill="#475569">node_modules/</text>
    <rect x="48" y="84" width="60" height="30" rx="4" fill="#dbeafe" stroke="#2563eb" stroke-width="1.2"/>
    <text x="78" y="103" font-size="11" text-anchor="middle" fill="#1e40af">你声明的 A</text>
    <rect x="116" y="84" width="60" height="30" rx="4" fill="#dbeafe" stroke="#2563eb" stroke-width="1.2"/>
    <text x="146" y="103" font-size="11" text-anchor="middle" fill="#1e40af">你声明的 B</text>
    <rect x="48" y="122" width="60" height="30" rx="4" fill="#fee2e2" stroke="#dc2626" stroke-width="1.2" stroke-dasharray="4 3"/>
    <text x="78" y="141" font-size="11" text-anchor="middle" fill="#991b1b">C（幽灵）</text>
    <rect x="116" y="122" width="60" height="30" rx="4" fill="#fee2e2" stroke="#dc2626" stroke-width="1.2" stroke-dasharray="4 3"/>
    <text x="146" y="141" font-size="11" text-anchor="middle" fill="#991b1b">D（幽灵）</text>
    <text x="46" y="176" font-size="10" fill="#b91c1c">传递依赖被提升到顶层，</text>
    <text x="46" y="192" font-size="10" fill="#b91c1c">没声明的 C/D 也能 import —— 随时会塌</text>
    <rect x="290" y="18" width="256" height="216" rx="10" fill="#f0fdf4" stroke="#16a34a" stroke-width="1.6"/>
    <text x="418" y="40" font-size="13" text-anchor="middle" fill="#166534" font-weight="bold">pnpm 链接结构</text>
    <rect x="310" y="54" width="216" height="160" rx="6" fill="#fff" stroke="#94a3b8" stroke-width="1.4"/>
    <text x="322" y="74" font-size="11" fill="#475569">node_modules/（顶层只放直接依赖）</text>
    <rect x="324" y="84" width="60" height="30" rx="4" fill="#dcfce7" stroke="#16a34a" stroke-width="1.2"/>
    <text x="354" y="103" font-size="11" text-anchor="middle" fill="#166534">A（链接）</text>
    <rect x="392" y="84" width="60" height="30" rx="4" fill="#dcfce7" stroke="#16a34a" stroke-width="1.2"/>
    <text x="422" y="103" font-size="11" text-anchor="middle" fill="#166534">B（链接）</text>
    <rect x="324" y="122" width="168" height="30" rx="4" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.2"/>
    <text x="408" y="141" font-size="11" text-anchor="middle" fill="#854d0e">.pnpm/（真实的包 + 各自的依赖）</text>
    <line x1="354" y1="114" x2="380" y2="122" stroke="#16a34a" stroke-width="1.2" stroke-dasharray="3 3"/>
    <line x1="422" y1="114" x2="440" y2="122" stroke="#16a34a" stroke-width="1.2" stroke-dasharray="3 3"/>
    <text x="322" y="176" font-size="10" fill="#15803d">顶层是符号链接（快捷方式），真实文件</text>
    <text x="322" y="192" font-size="10" fill="#15803d">藏在 .pnpm —— 未声明的包 import 不到</text>
  </svg>
  <figcaption>结构对比：npm 扁平化把传递依赖提到顶层造成幽灵依赖；pnpm 顶层只放直接依赖的符号链接，真实文件隔离在 .pnpm。</figcaption>
</figure>

### pnpm 的两大招

第三代 pnpm 用"链接"重构了整个依赖结构：

- **全局 store + 硬链接（hard link）**：pnpm 把所有下载过的包统一存进一个全局仓库（store，按文件内容寻址去重）。项目 `node_modules` 里的文件不是复制品，而是指向 store 的**硬链接**——同一份文件数据的另一个"名字"，不占额外磁盘。所以装 100 个项目都用同一个 vue，磁盘上只有一份。
- **符号链接（symlink，快捷方式）+ 严格结构**：`node_modules` 顶层**只出现 `package.json` 声明过的直接依赖**，它们是指向 `node_modules/.pnpm` 里真实文件的符号链接；未声明的传递依赖被隔离在 `.pnpm` 深处，你的代码根本 import 不到——幽灵依赖从目录结构上就无处躲藏。

一句话总结：pnpm **快**（依赖已缓存在 store，安装主要是建链接）、**省**（硬链接全局去重）、**严**（结构上禁止幽灵依赖）。

### 常见误区

- **误区一："写了 `^` 版本就会一致"。** 不会。范围允许漂移，没有锁文件时各人装到的版本可能不同——锁文件必须提交进仓库。
- **误区二："能 import 到的包就是可用依赖"。** 幽灵依赖是定时炸弹，凡是在代码里 import 的包都必须显式写进 `package.json`。
- **误区三："把 node_modules 拷贝给同事就免安装了"。** 直接拷贝 node_modules 到别的机器不可靠：平台相关二进制对不上、postinstall 安装脚本没跑过、符号链接约定脆弱；正确做法是提交锁文件，在新机器重新 install（pnpm 的 store 只在本机省磁盘，清掉它也不影响已装好的项目）。

## 生活类比

**类比一：药品改版与换药尺度。** 修订号 = 药厂改了说明书的错别字，药本身没变（放心自动升级）；次版本 = 加了新适应症、原有疗效不变（向后兼容，可升级）；主版本 = **换了配方**（可能有新副作用，必须重新评估——升级主版本前要看变更日志改代码）。`^` 是"只试同一配方的新批次"，`~` 是"只拿修过包装的同批次"，两者都是"不乱换配方"的安全承诺。

**类比二：班级书架 vs 学校总书库。** npm 扁平化像把全班借的书全堆在**走廊公共书架**上：谁都能顺手拿一本根本不在自己课表上的书（幽灵依赖），某天图书管理员整理书架把书搬走（上游不再依赖），你的"顺手的书"就消失了。pnpm 像**学校总书库 + 登记制**：同一本《三体》全校只采购一本（store 全局去重），每个班拿到的是取书凭证（硬链接/符号链接），而且只能借你课表（`package.json`）上登记的书——既省钱，又杜绝了"顺手的书突然消失"。

## 交互动画

下面这个步骤播放器按时间线重演 node_modules 的进化史：从嵌套地狱到扁平化，再到幽灵依赖爆雷，最后看 pnpm 如何用 store 硬链接与符号链接结构收尾。请点"下一步"逐段观看，重点观察每一步"省了什么、又引入了什么新问题"——技术的每个折中都有代价。

::anim steps-player
```json
{"steps":[{"title":"第 1 步：嵌套地狱（npm 早期）","html":"每个包的依赖装在包自己目录下，层层嵌套；同一个包被不同版本依赖就重复安装几十份","note":"Windows 报「路径太长」就是那个年代的著名事故"},{"title":"第 2 步：扁平化提升（npm v3+）","html":"尽量把所有包都提升到 node_modules 顶层，磁盘占用骤降","note":"代价：新问题即将登场"},{"title":"第 3 步：幽灵依赖现身","html":"你从没声明 lodash，却因为某个上游包依赖它被提升到顶层，import lodash 居然能跑；上游升级后不再依赖它，你的代码突然全线报错","note":"它从来就不是「你的」依赖"},{"title":"第 4 步：pnpm 全局 store + 硬链接","html":"所有包文件只存一份在全局内容寻址仓库（store），各项目 node_modules 里是指向它的硬链接","note":"100 个项目用同一个 vue，磁盘也只有一份"},{"title":"第 5 步：pnpm 符号链接结构","html":"node_modules 顶层只出现 package.json 声明过的直接依赖（符号链接），真实文件隔离在 .pnpm 深处","note":"代码访问不到未声明的包，幽灵依赖无处躲"}]}
```

## 动手检验

学完就练：semver 范围、锁文件、幽灵依赖与 pnpm 的两大招，三道小题检验你是否真的分清（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[ES Module 与 CommonJS](#/t/s4-esm-cjs) —— 先明白"代码以模块为单位被 import"，才知道装来的包最终如何被你的代码使用。
- **后置知识**：[Vite 原理与配置](#/t/s4-vite) —— Vite 的 esbuild 预构建，加工的正是 node_modules 里这些 CJS 依赖包。
- **横向联系**（跨阶段）：[手写简易打包器](#/t/s5-mini-bundler) —— "从模块名解析出真实文件路径"的依赖解析算法，打包器与包管理器共用同一套思路。

## 记忆锚点

> 🧠 **口诀**：pnpm 链接省磁盘，幽灵依赖无处躲
>
> 🃏 **复习卡片**
> **问**：pnpm 为什么快且省空间？解决了什么问题？
> **答**：全局 store 硬链接复用包文件，项目内符号链接组织结构；嵌套结构让代码只能访问直接声明的依赖，根治 npm 扁平化的幽灵依赖与多版本重复安装。
