---
id: s1-flex-grid
title: Flex 与 Grid 布局
stage: 1
deps: [s1-css-box-model]
tags: [css, flex, grid, 布局]
anchor: 主轴侧轴定 Flex，行列网格归 Grid
card_q: justify-content 和 align-items 分别控制什么？
card_a: Flex 布局中 justify-content 沿主轴分配元素，align-items 控制侧轴对齐；flex-direction 换向后主轴也会变，理解轴的概念就不会记混。
related: [s1-position-bfc]
---

# Flex 与 Grid 布局

## 小白讲解

给一堆盒子"排位置"是前端最日常的活：导航栏左边 logo、中间菜单、右边按钮；首页一排卡片整齐等分。在 Flex 和 Grid 出现之前，大家靠 float（浮动，原本为文字环绕图片设计）和 inline-block（行内块）硬凑，坑极多。现代方案就两个：**Flex 布局**管"一维"排版（东西沿一条线排），**Grid 布局**管"二维"排版（东西按行和列铺进网格）。

### Flex：一根轴上的排队艺术

给容器写 `display: flex`，它就变成 **flex 容器**，里面的直接子元素变成 **flex 子项**，自动沿一条线排开。这条线叫**主轴（main axis）**，默认是水平方向（从左到右）；与它垂直的那条叫**侧轴（cross axis，也叫交叉轴）**，默认竖直。

理解"轴"是 Flex 的全部关键，因为两大对齐属性就是按轴命名的：

- `justify-content`：**沿主轴**分配子项——`flex-start`（挤向起点）、`center`（居中）、`space-between`（两端贴边、中间均分）、`space-around`（每个子项两侧留均等空隙）等。
- `align-items`：**沿侧轴**对齐子项——`stretch`（默认，拉伸填满）、`center`（垂直居中）、`flex-start`、`flex-end` 等。

还有两个高频属性：`flex-direction` 换主轴方向（`row` 横、`column` 竖，**换了它，主轴侧轴跟着换**）；`gap` 统一设置子项间距。子项放不下时，容器默认不换行挤在一起，加 `flex-wrap: wrap` 可以允许换行。

<figure>
  <svg width="100%" viewBox="0 0 560 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Flex 主轴侧轴与 Grid 行列网格示意图">
    <rect x="20" y="40" width="240" height="120" rx="8" fill="#f8fafc" stroke="#3b82f6" stroke-width="2"/>
    <text x="140" y="30" font-size="14" font-weight="bold" text-anchor="middle" fill="#1d4ed8">Flex：一维，沿主轴排队</text>
    <rect x="36" y="76" width="48" height="48" rx="4" fill="#dbeafe" stroke="#3b82f6"/>
    <rect x="96" y="76" width="48" height="48" rx="4" fill="#dbeafe" stroke="#3b82f6"/>
    <rect x="156" y="76" width="48" height="48" rx="4" fill="#dbeafe" stroke="#3b82f6"/>
    <rect x="216" y="76" width="28" height="48" rx="4" fill="#dbeafe" stroke="#3b82f6"/>
    <line x1="30" y1="100" x2="248" y2="100" stroke="#f59e0b" stroke-width="2" stroke-dasharray="6 4"/>
    <polygon points="248,95 260,100 248,105" fill="#f59e0b"/>
    <text x="140" y="140" font-size="12" text-anchor="middle" fill="#b45309">主轴（justify-content 管它）</text>
    <line x1="140" y1="52" x2="140" y2="160" stroke="#16a34a" stroke-width="2" stroke-dasharray="6 4"/>
    <text x="140" y="176" font-size="12" text-anchor="middle" fill="#166534">侧轴（align-items 管它）</text>
    <rect x="300" y="40" width="240" height="136" rx="8" fill="#f8fafc" stroke="#a855f7" stroke-width="2"/>
    <text x="420" y="30" font-size="14" font-weight="bold" text-anchor="middle" fill="#7e22ce">Grid：二维，行 × 列的网格</text>
    <rect x="316" y="48" width="66" height="36" rx="4" fill="#f3e8ff" stroke="#a855f7"/>
    <rect x="390" y="48" width="66" height="36" rx="4" fill="#f3e8ff" stroke="#a855f7"/>
    <rect x="464" y="48" width="60" height="36" rx="4" fill="#f3e8ff" stroke="#a855f7"/>
    <rect x="316" y="92" width="66" height="36" rx="4" fill="#f3e8ff" stroke="#a855f7"/>
    <rect x="390" y="92" width="132" height="36" rx="4" fill="#ede9fe" stroke="#7e22ce"/>
    <rect x="316" y="136" width="66" height="36" rx="4" fill="#f3e8ff" stroke="#a855f7"/>
    <rect x="390" y="136" width="66" height="36" rx="4" fill="#f3e8ff" stroke="#a855f7"/>
    <rect x="464" y="136" width="60" height="36" rx="4" fill="#f3e8ff" stroke="#a855f7"/>
    <text x="420" y="196" font-size="12" text-anchor="middle" fill="#6b21a8">grid-template-columns/rows 定义行列</text>
  </svg>
  <figcaption>左：Flex 沿主轴一条线排队，justify 与 align 各管一根轴；右：Grid 先画行列网格，再把元素放进格子。</figcaption>
</figure>

### Grid：先画格子，再放东西

给容器写 `display: grid`，然后用 `grid-template-columns` 和 `grid-template-rows` 定义列宽行高，比如 `grid-template-columns: 200px 1fr 1fr`（`fr` 是 fraction 的缩写，表示"剩余空间的份数"，`1fr 2fr 1fr` 就是把剩余空间按 1:2:1 分）。子元素会自动按顺序填进格子；想让某个元素跨多列，就给它 `grid-column: span 2`（跨 2 列）。

Flex 和 Grid 不是二选一：**页面整体骨架用 Grid 画格子，格子内部的局部排列用 Flex 微调**，是最常见的组合拳。

### 为什么需要它：三行代码解决过去的大工程

"垂直居中"在 float 时代是著名难题，Flex 一行 `align-items: center` 搞定；"三个等宽卡片中间留缝"过去要手算百分比再减间距，Grid 写 `grid-template-columns: repeat(3, 1fr); gap: 16px` 一行完成。响应式（同一页面适配手机/电脑不同宽度）布局中，`flex-wrap` 与 Grid 的 `repeat(auto-fill, minmax(200px, 1fr))` 都是核心工具。

### 常见误区

- **误区一：记混 justify 和 align。** 别背"水平/垂直"，背"主轴/侧轴"：`justify-content` 永远管主轴。一旦写了 `flex-direction: column`，主轴变竖直，`justify-content` 就在竖直方向起作用——很多"代码没错却不生效"的疑惑都源于此。
- **误区二：忘了子项才是被排的对象。** `justify-content` 等属性必须写在**容器**上；只对某个子项单独调整时才用子项属性（如 `align-self`）。
- **误区三：Grid 忘了先定义行列。** `display: grid` 之后不写 `grid-template-*`，浏览器只有一条隐式行，看起来"什么都没发生"。先画格子，再谈摆放。
- **误区四：间距用 margin 硬凑。** 容器内元素间距优先用 `gap`，它不会像 margin 那样在两端多出一份"多余间距"，也不用写"最后一个元素去掉 margin-right"这类补丁。

## 生活类比

**类比一：Flex 是串珠子。** 一根弹力绳（主轴）上穿一排珠子（子项）：`flex-direction` 决定你是横着串还是竖着串；`justify-content` 决定这串珠子往哪头聚——全挤到左边（flex-start）、居中（center）、还是让珠子间均匀散开（space-between）；`align-items` 则决定每颗珠子挂在绳子的上沿、中间还是下沿。换了串珠方向，"往哪头聚"的方向自然也跟着换——这就是 justify 会"变轴"的原因。

**类比二：Grid 是鸡蛋托盘。** 超市鸡蛋托先压好 5×6 个凹槽（`grid-template-columns/rows` 定义行列），你再决定哪颗蛋放哪个槽：普通蛋一槽一颗，双黄蛋占两个槽（`grid-column: span 2`）。先有托盘后有蛋，格子位置固定、横竖对齐，正是它和"一根绳串到底"的 Flex 最大的区别。

## 交互动画

下面这台 Flex 实验台里有 5 个编号盒子：**先用下拉框切换 `flex-direction`（row/column），体会主轴怎么换向；再逐个切换 `justify-content` 和 `align-items` 的选项**，观察盒子沿哪根轴重排、右下角等价 CSS 如何回显。建议专门对比 `space-between` 和 `space-around` 的间距差别——这是新手最容易混的两个值。

::anim flex-lab
```json
{"direction": "row", "justify": "space-between", "align": "center", "wrap": "nowrap", "gap": 12, "count": 5}
```

## 动手检验

学完就练，三道小题检验你是不是真的掌握了"轴"的思维（答错没关系，每道题都有解析）。

::quiz

## 知识联系

- **前置知识**：[CSS 盒模型](#/t/s1-css-box-model) —— Flex/Grid 分配的空间就是每个子项盒子的尺寸，box-sizing 没统一时等分布局会莫名换行。
- **后置知识**：[跨端适配方案](#/t/s6-cross-adaptation) —— 手机/平板/桌面多端等比适配的落点就是弹性布局，学完本页你就能读懂那些适配方案里的 Flex/Grid 代码。
- **横向联系**（跨阶段）：[浏览器渲染原理](#/t/s2-browser-render) —— Flex/Grid 的空间分配发生在浏览器渲染流水线的"布局"阶段，理解这条管线才能解释复杂布局为什么卡。

## 记忆锚点

> 🧠 **口诀**：主轴侧轴定 Flex，行列网格归 Grid
>
> 🃏 **复习卡片**
> **问**：justify-content 和 align-items 分别控制什么？
> **答**：Flex 布局中 justify-content 沿主轴分配元素，align-items 控制侧轴对齐；flex-direction 换向后主轴也会变，理解轴的概念就不会记混。
