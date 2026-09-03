---
id: s4-eslint-prettier
title: ESLint 与 Prettier 代码规范
stage: 4
deps: [s4-npm-pnpm]
tags: [eslint, prettier, 代码规范, lint]
anchor: ESLint 管质量，Prettier 管长相
card_q: ESLint 和 Prettier 为什么要配合使用？
card_a: ESLint 侧重代码质量规则（未用变量/错误逻辑）兼有格式规则，Prettier 专注统一格式化；关闭两者重叠的格式规则、配合 lint-staged 只处理改动文件，效率与规范兼得。
related: [s2-security-xss-csrf]
---

# ESLint 与 Prettier 代码规范

## 小白讲解

团队协作里有两类低级损耗：一是风格混战——你的代码用双引号加缩进，同事用单引号不缩进，每次 code review（代码审查）一半口水花在"引号该用哪个"上；二是隐性问题——有人留了个没用到的变量、把 `=` 写成 `==`、忘了 `await`，这类毛病肉眼 review 很难抓全。**代码规范工具**就是让机器替人盯住这些事的自动化流水线，它分两个工种。

### ESLint：管质量的"质检员"

**ESLint** 是 JavaScript 的**代码检查工具（linter）**：它解析你的代码成语法树，然后按一条条**规则（rule）**找问题。它的主场是**代码质量**——找出真正的隐患：

- `no-unused-vars`：声明了却没用的变量（垃圾代码的信号）；
- `no-undef`：使用了未定义的变量（八成是拼错名字）；
- `eqeqeq`：强制用 `===` 代替 `==`（防隐式转换的坑）；
- `no-eval`：禁用能执行任意字符串代码的 `eval`（安全红线）。

规则可以配置为 error（报错）或 warn（警告），很多规则还支持 `--fix` 自动修复。配置文件是项目根目录的 `eslint.config.js`：

```js
// eslint.config.js —— ESLint 的规则配置（新版扁平配置）
import js from '@eslint/js'

export default [
  js.configs.recommended,          // 先继承官方推荐规则集
  {
    rules: {
      'no-unused-vars': 'error',   // 未使用变量：报错
      eqeqeq: ['error', 'always'], // 必须 ===：报错
    },
  },
]
```

### Prettier：管长相的"排版员"

**Prettier** 是**代码格式化工具（formatter）**：它完全不关心你的代码逻辑对不对，只负责把排版统一——缩进几格、单双引号、要不要分号、一行最长多少字符、在哪里换行。它的设计哲学是"少配置、少争论"（opinionated）：可调的选项很少，大家别吵，机器说了算。配置写在 `.prettierrc`：

```json
{
  "semi": true,
  "singleQuote": true,
  "printWidth": 100,
  "trailingComma": "all"
}
```

同样的代码，保存瞬间就被改写成风格完全统一的模样——review 里的"风格意见"从此清零。

### 分工与"打架"问题

看了上面你可能会问：ESLint 不是也有缩进、引号这类**格式规则**吗？没错——这正是两者搭配的经典冲突点：ESLint 的格式规则和 Prettier 的输出可能互相打架，你改完它又改回来。业界标准解法很简单：**格式全部交给 Prettier，用 `eslint-config-prettier` 这份配置把 ESLint 里所有与格式重叠的规则关掉**，ESLint 只留质量规则。一句话记住分工：**ESLint 管质量，Prettier 管长相**。

<figure>
  <svg width="100%" viewBox="0 0 560 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ESLint 与 Prettier 分工流水线示意">
    <defs>
      <marker id="arrow-lint" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b"/>
      </marker>
    </defs>
    <rect x="16" y="72" width="104" height="64" rx="10" fill="#f1f5f9" stroke="#64748b" stroke-width="1.8"/>
    <text x="68" y="98" font-size="13" text-anchor="middle" fill="#334155" font-weight="bold">源代码</text>
    <text x="68" y="116" font-size="10" text-anchor="middle" fill="#64748b">风格混乱 + 隐患</text>
    <rect x="160" y="56" width="130" height="96" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="1.8"/>
    <text x="225" y="80" font-size="13" text-anchor="middle" fill="#1e40af" font-weight="bold">ESLint</text>
    <text x="225" y="100" font-size="10" text-anchor="middle" fill="#3b82f6">质量检查</text>
    <text x="225" y="118" font-size="10" text-anchor="middle" fill="#3b82f6">未用变量 / == / eval</text>
    <text x="225" y="136" font-size="10" text-anchor="middle" fill="#93c5fd">（格式规则已关闭）</text>
    <rect x="330" y="56" width="130" height="96" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="1.8"/>
    <text x="395" y="80" font-size="13" text-anchor="middle" fill="#166534" font-weight="bold">Prettier</text>
    <text x="395" y="100" font-size="10" text-anchor="middle" fill="#16a34a">统一格式</text>
    <text x="395" y="118" font-size="10" text-anchor="middle" fill="#16a34a">缩进 / 引号 / 分号</text>
    <text x="395" y="136" font-size="10" text-anchor="middle" fill="#86efac">（只管排版不管逻辑）</text>
    <rect x="492" y="72" width="56" height="64" rx="10" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.8"/>
    <text x="520" y="98" font-size="13" text-anchor="middle" fill="#854d0e" font-weight="bold">仓库</text>
    <text x="520" y="116" font-size="10" text-anchor="middle" fill="#a16207">合格代码</text>
    <line x1="120" y1="104" x2="156" y2="104" stroke="#64748b" stroke-width="1.6" marker-end="url(#arrow-lint)"/>
    <line x1="290" y1="104" x2="326" y2="104" stroke="#64748b" stroke-width="1.6" marker-end="url(#arrow-lint)"/>
    <line x1="460" y1="104" x2="488" y2="104" stroke="#64748b" stroke-width="1.6" marker-end="url(#arrow-lint)"/>
    <text x="280" y="184" font-size="11" text-anchor="middle" fill="#64748b">闸门：编辑器保存时执行一次；git commit 前由 husky + lint-staged 再拦一道</text>
  </svg>
  <figcaption>分工流水线：ESLint 拦质量问题，Prettier 统一格式，两道闸门保证进仓库的代码又干净又整齐。</figcaption>
</figure>

### 接入日常工作：编辑器 + git 钩子

规范要"无感落地"才有人遵守，标配是两层自动化：

- **编辑器层**：装 ESLint / Prettier 插件，配置"保存时自动格式化 + 自动修复"，问题在你按保存键的瞬间消失。
- **提交层**：用 **husky**（一个管理 git 钩子的工具，能在 `git commit` 等动作前后自动执行脚本）挂上 pre-commit（提交前）钩子，配合 **lint-staged**（只对本次改动的文件跑检查，避免全仓库扫描拖慢提交）。不合规的代码直接被挡在仓库门外。

```json
{
  "lint-staged": {
    "*.{js,vue}": ["eslint --fix", "prettier --write"]
  }
}
```

### 常见误区

- **误区一："装了 Prettier 就不用 ESLint"。** Prettier 只管排版，查不出未使用变量、`==` 误用这些质量隐患——两件武器缺一不可。
- **误区二："规范工具拖慢开发"。** 恰相反：`--fix` 自动修复和保存即格式化，省掉的是 review 里的来回拉扯和线上低级 bug。
- **误区三："规则越多越严越好"。** 新团队从推荐规则集起步、逐步收紧即可，一上来几百条自订规则只会逼人绕过工具。

## 生活类比

**类比一：出版社的两道工序。** ESLint 是**审校编辑**：挑出病句、错别字、前后矛盾（未使用变量、逻辑隐患），管的是"内容对不对"；Prettier 是**排版师傅**：统一字号、行距、页边距（缩进、引号、换行），管的是"版式好不好看"。审校不该插手版式、排版也不该改动内容——如果让排版师傅顺手改内容（ESLint 格式规则全开），两道工序就会互相打架、来回覆盖。`eslint-config-prettier` 就是给审校编辑的那句"版式的事你别管"。

**类比二：食堂餐具回收线。** 用过的餐盘先过**检查员**（ESLint）：有残羹没倒干净、餐具有破损的直接拦下返工（质量问题，可修复的现场修复，即 `--fix`）；通过后进入**整理机器**（Prettier）：所有盘子按同一方向、同一间距码放整齐（格式统一）。最后在出口还有一道**闸门**（husky 钩子）：没过这两关的餐盘根本进不了消毒柜（仓库）。

## 交互动画

下面这个步骤播放器演示"一段凌乱代码如何被流水线加工成合格代码"：从原始混乱写法出发，看 ESLint 扫出哪些质量问题、Prettier 把格式改成什么样，再看到编辑器保存与 git 提交两道闸门如何自动兜底。请点"下一步"逐步观看，体会"人只管写逻辑，风格与隐患全交给机器"的体验。

::anim steps-player
```json
{"steps":[{"title":"第 1 步：原始凌乱代码","html":"一段能跑但混乱的代码：留有没用到的变量、== 误用、分号忽有忽无、单双引号混用","note":"人眼 review 这种代码很累"},{"title":"第 2 步：ESLint 扫描","html":"报出 no-unused-vars、eqeqeq 等质量错误，可修复项用 --fix 自动改掉","note":"质量规则是 ESLint 的主场"},{"title":"第 3 步：Prettier 格式化","html":"统一缩进、单引号、分号与换行，输出风格一致的代码","note":"格式之争交给机器裁决"},{"title":"第 4 步：编辑器保存即修复","html":"VSCode 配置保存时自动执行 ESLint --fix + Prettier，问题在按保存的瞬间消失","note":"规范落地成无感习惯"},{"title":"第 5 步：husky 提交前兜底","html":"git commit 触发 pre-commit 钩子，lint-staged 只对本次改动文件跑检查，不合格直接拦截","note":"不合规的代码进不了仓库"}]}
```

## 动手检验

学完就练：两件武器的分工、常见误配与提交闸门的正确姿势，三道小题检验你是否真的会搭这套流水线（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[npm 与 pnpm 依赖管理](#/t/s4-npm-pnpm) —— ESLint、Prettier、husky 本身就是装进 devDependencies 的 npm 包，先懂依赖与 scripts 才会装、会配。
- **后置知识**：[前端单元测试](#/t/s7-unit-test) —— 规范检查通过只是底线，测试接入提交钩子与 CI 后，才算完整的质量门禁。
- **横向联系**（跨阶段）：[XSS/CSRF 安全基础](#/t/s2-security-xss-csrf) —— no-eval 等安全类 lint 规则是防注入的第一道闸门，代码规范工具也在替安全底线站岗。

## 记忆锚点

> 🧠 **口诀**：ESLint 管质量，Prettier 管长相
>
> 🃏 **复习卡片**
> **问**：ESLint 和 Prettier 为什么要配合使用？
> **答**：ESLint 侧重代码质量规则（未用变量/错误逻辑）兼有格式规则，Prettier 专注统一格式化；关闭两者重叠的格式规则、配合 lint-staged 只处理改动文件，效率与规范兼得。
