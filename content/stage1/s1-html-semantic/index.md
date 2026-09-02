---
id: s1-html-semantic
title: HTML 语义化
stage: 1
deps: []
tags: [html, 语义化, seo, 可访问性, 入门]
anchor: 语义标签是骨架，见名知意利于搜索与读屏
card_q: "为什么推荐用 <article>/<nav> 而不是到处堆 div？"
card_a: 语义标签自带结构与含义：搜索引擎能更好理解页面权重分布，读屏器可按地标导航；代码可读性和维护性也更高，div+class 只有人看得懂。
related: [s1-css-box-model]
---

# HTML 语义化

## 小白讲解

HTML（超文本标记语言）是写网页用的"积木语言"：你写一个一个的**标签（tag）**，浏览器就把它们拼成你看到的页面。所谓**语义化（semantic）**，就是"选标签时按它本身的含义来选"——页头就用 `header`，导航就用 `nav`，正文就用 `main`——而不是随手抓一个没有含义的 `div`（division，"分隔块"，一个什么意思都没有的通用盒子）到处堆。

### 它是什么：标签自带"说明书"

HTML 标签分两大类。一类是**语义标签**，名字就说明了这块内容是干嘛的：`header`（页头）、`nav`（导航navigation的缩写）、`main`（主内容，整个页面只应出现一次）、`article`（一篇可以独立拿出来看的内容，比如一篇文章、一条评论）、`section`（一个章节/区块）、`aside`（与主内容关系不大的侧边内容，比如相关推荐）、`footer`（页脚）。

另一类是**无语义标签**，最典型就是 `div` 和 `span`：它们只是"一个块状容器"和"一段行内小片段"，本身不表达任何含义，全靠你起个 class 名（class 是给标签贴的自定义标记，方便 CSS 选中它）来补充说明。

关键点在于：**对浏览器来说，`<div class="header">` 和 `<header>` 渲染出来的样子几乎一样**（都是独占一行的块）。语义化改变的不是"长什么样"，而是"这块东西**是什么**"。

<figure>
  <svg width="100%" viewBox="0 0 560 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="div 堆砌与语义化结构对比图">
    <text x="40" y="28" font-size="15" font-weight="bold" fill="#64748b">div 满天飞：只有人猜得懂</text>
    <rect x="40" y="40" width="200" height="34" rx="4" fill="#f1f5f9" stroke="#94a3b8"/>
    <text x="140" y="62" font-size="12" text-anchor="middle" fill="#475569">&lt;div class="top"&gt;</text>
    <rect x="40" y="80" width="200" height="34" rx="4" fill="#f1f5f9" stroke="#94a3b8"/>
    <text x="140" y="102" font-size="12" text-anchor="middle" fill="#475569">&lt;div class="menu"&gt;</text>
    <rect x="40" y="120" width="200" height="60" rx="4" fill="#f1f5f9" stroke="#94a3b8"/>
    <text x="140" y="146" font-size="12" text-anchor="middle" fill="#475569">&lt;div class="content"&gt;</text>
    <text x="140" y="166" font-size="11" text-anchor="middle" fill="#94a3b8">还有一堆 div…</text>
    <rect x="40" y="186" width="200" height="34" rx="4" fill="#f1f5f9" stroke="#94a3b8"/>
    <text x="140" y="208" font-size="12" text-anchor="middle" fill="#475569">&lt;div class="bottom"&gt;</text>
    <line x1="270" y1="140" x2="320" y2="140" stroke="#f59e0b" stroke-width="2"/>
    <polygon points="320,135 332,140 320,145" fill="#f59e0b"/>
    <text x="295" y="126" font-size="13" text-anchor="middle" fill="#b45309">重构</text>
    <text x="340" y="28" font-size="15" font-weight="bold" fill="#16a34a">语义化结构：机器也读得懂</text>
    <rect x="340" y="40" width="200" height="34" rx="4" fill="#dcfce7" stroke="#16a34a"/>
    <text x="440" y="62" font-size="12" text-anchor="middle" fill="#166534">&lt;header&gt; 地标：横幅</text>
    <rect x="340" y="80" width="200" height="34" rx="4" fill="#dbeafe" stroke="#3b82f6"/>
    <text x="440" y="102" font-size="12" text-anchor="middle" fill="#1d4ed8">&lt;nav&gt; 地标：导航</text>
    <rect x="340" y="120" width="200" height="60" rx="4" fill="#fef9c3" stroke="#ca8a04"/>
    <text x="440" y="146" font-size="12" text-anchor="middle" fill="#854d0e">&lt;main&gt; 地标：主内容</text>
    <text x="440" y="166" font-size="11" text-anchor="middle" fill="#a16207">article / section…</text>
    <rect x="340" y="186" width="200" height="34" rx="4" fill="#fae8ff" stroke="#a855f7"/>
    <text x="440" y="208" font-size="12" text-anchor="middle" fill="#7e22ce">&lt;footer&gt; 地标：页脚</text>
  </svg>
  <figcaption>同样的页面骨架，左边只有 class 名供人猜，右边每个标签都是机器可识别的"地标"。</figcaption>
</figure>

### 为什么需要它：三批"读者"在看你的 HTML

第一批读者是**搜索引擎的爬虫**（自动抓取网页的程序）。搜索引擎靠理解页面结构来判断"哪块是标题、哪块是正文、权重多高"，`<article>` 里的内容会被当作正文重点，`<nav>` 会被理解为站内导航。全是 div 的页面，爬虫只能靠 class 名去猜，猜错就影响排名——这就是常说的对 **SEO**（Search Engine Optimization，搜索引擎优化）友好。

第二批读者是**读屏器用户**。读屏器（screen reader）是把页面内容念出来或转成盲文的辅助工具，供视力障碍者使用。它支持"按地标跳转"：按一个快捷键直接跳到 `main` 开始听正文，再按一下跳到 `nav`。满屏 div 时这些快捷入口全部失效，视障用户只能从头到尾硬听。

第三批读者是**三个月后的你自己**。语义化结构清晰的代码，一眼就能看出"这是页头、这是侧栏"；div 套 div 套 div 的代码，改一行都要先花十分钟理清层级。

### 怎么用：从页面骨架入手

一个典型页面的语义化骨架长这样：

```html
<body>
  <header>网站标志、站名</header>
  <nav>站内导航链接</nav>
  <main>本页唯一的主内容
    <article>一篇可独立阅读的文章</article>
    <aside>相关推荐等侧边内容</aside>
  </main>
  <footer>版权信息、备案号</footer>
</body>
```

选择顺序很简单：**先问"这块内容是什么"，有对口的语义标签就用它，实在没有再用 div 兜底**。比如一列商品里每一项是独立内容，可以用 `article`；仅仅是把两段话分组，用 `div` 完全合理。

### 常见误区

- **误区一：`<header>` 就是 `<head>`。** 完全不同：`<head>` 是存放页面元信息（标题、编码、样式表引用）的不可见容器，一个页面只有一个；`<header>` 是可见的页头区块，页面里可以有很多个（每篇文章也能有自己的 header）。
- **误区二：语义化就是不用 div。** 不是。div 是合法且必要的兜底，语义化的要求是"别用 div 冒充有含义的块"，而不是赶尽杀绝。
- **误区三：语义化会自动让页面变好看。** 不会，外观是 CSS 的事。语义化改善的是结构、可访问性（accessibility，让所有人都能使用的特性）和 SEO。

## 生活类比

**类比一：超市与仓库。** 走进规范的大超市，头顶挂着"生鲜区""日配区""收银区"的牌子，你闭着眼都能找到牛奶；而语义化差的页面像一个把货堆在一起、只靠便利贴写字的仓库——店员（写代码的人）自己知道，顾客（搜索引擎、读屏器）一进门就懵。`header`、`nav`、`main` 就是挂在页面各区的"正式招牌"，`div class="xxx"` 只是手写便利贴，风一吹（重构一次）就不知道贴的是什么了。

**类比二：公司前台与部门门牌。** 访客进了写字楼，先看一楼大堂指示牌（`header`/`nav`），再按门牌找到"市场部"（`main` 里的 `article`），最后在负一层找到档案室（`footer`）。如果整栋楼每个房间都只写"101 间、102 间"，快递员、消防员、新员工都得挨个敲门问。HTML 语义标签就是给每个房间挂上门牌，让所有"来访的程序"按牌办事。

## 交互动画

下面这台步骤播放器会带你**一步步把一个"div 满天飞"的页面重构成语义化结构**：连点"下一步"，每一步会替换掉一块 div、点亮相对应的地标角色，并告诉你是谁在消费这个标签（爬虫、读屏器还是维护者）。重点观察第三步：为什么 `main` 在整个页面里只能出现一次。

::anim steps-player
```json
{"steps":[{"title":"第 1 步 · 现状：div 满天飞","html":"<code>&lt;div class=\"top\"&gt;…&lt;/div&gt; &lt;div class=\"menu\"&gt;…&lt;/div&gt; &lt;div class=\"content\"&gt;…&lt;/div&gt;</code>","note":"每一块是干什么的，全靠 class 名猜，机器读不懂"},{"title":"第 2 步 · 顶部换成 <header>","html":"<code>&lt;header&gt;站名 + 标语&lt;/header&gt;</code>","note":"读屏器把它识别为 banner 地标；一篇文章内部也可以有自己的 header"},{"title":"第 3 步 · 菜单换成 <nav>","html":"<code>&lt;nav&gt;&lt;a href=\"/shop\"&gt;商城&lt;/a&gt;…&lt;/nav&gt;</code>","note":"读屏器可一键跳到导航；主要导航组才用 nav，页脚小链接不必包"},{"title":"第 4 步 · 正文换成 <main>","html":"<code>&lt;main&gt;本页的核心内容&lt;/main&gt;</code>","note":"整个页面只能有一个 main，且不能嵌在 article/aside 等内部"},{"title":"第 5 步 · 文章块换成 <article>","html":"<code>&lt;article&gt;一篇可独立传播的帖子&lt;/article&gt;</code>","note":"判断标准：把它单独拿到 RSS 里还能不能看懂"},{"title":"第 6 步 · 侧栏与页脚归位","html":"<code>&lt;aside&gt;相关推荐&lt;/aside&gt; &lt;footer&gt;© 2026&lt;/footer&gt;</code>","note":"aside 放和正文相关但非必需的内容；footer 收尾版权信息"},{"title":"重构完成 · 三批读者都满意","html":"爬虫看懂权重分布，读屏器可按地标跳转，三个月后的你一眼读懂","note":"外观没变，变的是结构与含义——这就是语义化"}]}
```

## 动手检验

学完就练，三道小题检验你是不是真的会"按含义选标签"（答错没关系，每道题都有解析）。

::quiz

## 知识联系

- **前置知识**：无 —— 本页是知识地图的第一站，没有任何前置依赖，零基础直接开读即可。
- **后置知识**：[CSS 盒模型](#/t/s1-css-box-model) —— 语义标签搭好页面骨架后，每个标签在 CSS 眼里都是一个"盒子"，下一步就是学会计算盒子的尺寸与间距。
- **横向联系**（跨阶段）：[浏览器渲染原理](#/t/s2-browser-render) —— 语义化 HTML 正是浏览器构建 DOM 树（页面对象模型，渲染的原料）的原料，标签结构直接影响解析与渲染效率。

## 记忆锚点

> 🧠 **口诀**：语义标签是骨架，见名知意利于搜索与读屏
>
> 🃏 **复习卡片**
> **问**：为什么推荐用 <article>/<nav> 而不是到处堆 div？
> **答**：语义标签自带结构与含义：搜索引擎能更好理解页面权重分布，读屏器可按地标导航；代码可读性和维护性也更高，div+class 只有人看得懂。
