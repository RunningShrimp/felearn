---
id: s1-css-box-model
title: CSS 盒模型
stage: 1
deps: [s1-html-semantic]
tags: [css, 布局, 盒模型, box-sizing]
anchor: 内容内边距边框外边距，四层套娃缺一不可
card_q: 盒模型由哪四层组成？box-sizing: border-box 改变了什么？
card_a: content/padding/border/margin 四层；border-box 让 width 一路算到 border，改 padding 不再撑大盒子。
related: [s1-flex-grid, s2-browser-render]
---

# CSS 盒模型

## 小白讲解

浏览器里的每个元素——一个段落、一张图片、一个按钮——在 CSS 眼里都不是"一片薄薄的东西"，而是一个**矩形的盒子**，并且这个盒子是分层的。这套分层规则就叫**盒模型（Box Model）**，它是整个 CSS 布局的地基：你以后学的 flex 布局、定位、间距调整，本质上都是在操纵这个盒子的某一层。

### 它是什么：从内到外四层套娃

把一个元素从里到外剖开，一共四层：

1. **content（内容区）**：真正装东西的地方。文字、图片就摆在这里。你写的 `width` 和 `height`，默认描述的就是这一层的大小。
2. **padding（内边距）**：内容区与边框之间的"留白"。它属于盒子内部，会显示元素的背景色（background 会延伸到 padding）。
3. **border（边框）**：盒子的一圈描边，有粗细（`border-width`）、样式（`border-style`，比如 solid 实线）、颜色（`border-color`）三个属性。
4. **margin（外边距）**：盒子与"别人"之间的距离。它是透明的，不属于盒子本身，也不会显示背景。

四层从内到外像俄罗斯套娃一样依次包裹，**缺一不可**——哪怕你不写，每一层也都存在，只是宽度为 0。

<figure>
  <svg width="100%" viewBox="0 0 560 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="盒模型四层结构示意图">
    <rect x="20" y="20" width="520" height="260" rx="10" fill="#fef3c7" stroke="#f59e0b" stroke-width="2" stroke-dasharray="6 4"/>
    <text x="36" y="44" font-size="14" fill="#b45309">margin 外边距（透明，与外界的距离）</text>
    <rect x="60" y="58" width="440" height="200" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="4"/>
    <text x="76" y="82" font-size="14" fill="#1d4ed8">border 边框（描边，有粗细/样式/颜色）</text>
    <rect x="120" y="96" width="320" height="134" rx="6" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
    <text x="136" y="120" font-size="14" fill="#15803d">padding 内边距（属于盒子内部，显示背景）</text>
    <rect x="200" y="136" width="160" height="56" rx="4" fill="#fff" stroke="#64748b" stroke-width="1.5"/>
    <text x="280" y="160" font-size="13" text-anchor="middle" fill="#334155">content 内容区</text>
    <text x="280" y="178" font-size="11" text-anchor="middle" fill="#64748b">width / height 默认描述这里</text>
  </svg>
  <figcaption>盒模型四层结构：content → padding → border → margin，从内到外依次包裹。</figcaption>
</figure>

### 为什么需要它

因为**浏览器排版时占多宽、占多高，从来不是只看 width 和 height**。一个元素实际占用的横向空间是：

`总宽 = content宽 + 左右padding + 左右border + 左右margin`

新手最经典的翻车现场：给两个各 `width: 50%` 的元素加个 `padding: 10px`，本想并排，结果换行了——因为 50% + 50% 再加上 padding 早就超过 100% 了。看不懂盒模型，这种问题就只能靠瞎改样式碰运气；看懂了，一眼就能算出"超了多少"。

### 两种盒模型：width 到底算到哪

CSS 提供一个属性 `box-sizing` 来切换 width 的"计算口径"，这直接决定你改 padding 时页面会不会变大：

- **content-box（默认）**：`width` 只描述 content 那一层。你改 padding 或 border，**盒子会被撑大**。
- **border-box**：`width` 一路算到 border 的外侧，也就是说 padding 和 border **向内挤压 content**。你改 padding，盒子总大小**不变**，只是内容区变小。

实际项目中，大家几乎都会写一句全局规则：

```css
*,
*::before,
*::after {
  box-sizing: border-box;
}
```

原因是 border-box 符合直觉：你声明"这个盒子 200 宽"，它就真的是 200 宽，不会因为你加了内边距就悄悄变胖。

### 常见误区与排查

- **误区一：margin 会撑大盒子。** 不会。margin 在盒子外面，它影响的只是"和别人的距离"，盒子本身的宽高不包含 margin。但要注意它在父容器里仍然占据位置，可能把父容器撑出滚动条。
- **误区二：背景色只涂在 content 上。** 背景默认会延伸到 padding（`background-clip` 默认值是 `border-box`，即延伸到边框内侧）。
- **排查方法**：打开开发者工具（F12），选中元素看右下角的盒模型图——蓝色是 content、绿色是 padding、黄色是 border、橙色是 margin，哪一层多了多少，一目了然。

## 生活类比

**类比一：寄快递。** 你要寄一个花瓶：花瓶本身是 **content**；花瓶和纸箱之间塞的泡沫填充是 **padding**（属于箱子内部，防磕碰）；纸箱那一层硬纸板是 **border**；而你家快递箱和邻居家快递箱之间要留出的"别挤在一起"的空隙，就是 **margin**。泡沫塞得再厚，纸箱外面的尺寸也会跟着变大——这就像默认的 content-box：改 padding，盒子变大。

**类比二：装裱油画。** 画芯是 content，画芯和玻璃之间垫的卡纸是 padding，木质画框是 border，两幅挂在墙上的画之间留的墙面距离是 margin。画廊老板决定"这幅画整体占多大墙面"时，必须把四层全部加起来算——浏览器排版也是这么算的。

## 交互动画

下面这个实验台就是一台"盒模型计算器"：先拖动四个滑块分别调 content、padding、border、margin 的大小，观察右边盒子每一层的变化和底部"总尺寸"公式的计算结果；然后把 `box-sizing` 切换成 border-box，再回头调 padding 滑块——注意看，这时盒子总大小不再变，变的是里面内容区的宽度。建议先把 margin 拉到最大，感受它"只隔开别人、不撑大自己"的特点。

::anim box-model-lab
```json
{"content": 200, "padding": 16, "border": 6, "margin": 14, "boxSizing": "content-box"}
```

## 动手检验

学完就练，三道小题检验你是不是真的分清了四层结构（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[HTML 语义化](#/t/s1-html-semantic) —— 先知道"每个标签默认就是块级/行级的盒子"，再学盒模型才有操作对象。
- **后置知识**：[Flex 与 Grid 布局](#/t/s1-flex-grid) —— Flex 容器分配空间时算的正是每个子项的盒模型，box-sizing 不对整排布局全乱。
- **横向联系**（跨阶段）：[浏览器渲染原理](#/t/s2-browser-render) —— 改动盒模型的 padding/border 会改变几何信息，从而触发浏览器渲染流水线中的"回流"，理解它才能做性能优化。

## 记忆锚点

> 🧠 **口诀**：内容内边距边框外边距，四层套娃缺一不可
>
> 🃏 **复习卡片**
> **问**：盒模型由哪四层组成？box-sizing: border-box 改变了什么？
> **答**：content/padding/border/margin 四层；border-box 让 width 一路算到 border，改 padding 不再撑大盒子。
