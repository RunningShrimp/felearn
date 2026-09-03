---
id: s6-cross-adaptation
title: 跨端适配方案（rpx/rem/vw/安全区）
stage: 6
deps: [s1-flex-grid, s1-css-box-model]
tags: [适配, rpx, rem, 安全区, viewport]
anchor: rem 随根变，vw 按屏算，safe-area 让出边
card_q: rem 适配方案的原理？
card_a: 按屏宽动态设置 html 的 font-size，元素用 rem 相对根字号缩放，实现等比适配；区别于 vw 直接按视口百分比，两者可结合，注意极端屏的上下限。
related: [s6-cross-perf]
---

# 跨端适配方案（rpx/rem/vw/安全区）

## 小白讲解

设计师给你的稿子是按某一台"标准手机"画的，可用户的手机宽度五花八门：320、360、375、390、414 逻辑像素（px，CSS 里写的那种像素）都有。如果所有尺寸写死 px，稿子在别的手机上就会"要么放不下、要么留一圈白边"。**跨端适配**要解决的就是一件事：让同一份界面在不同宽度的屏幕上**按比例伸缩，长得依然协调**。做到这一点，靠的是几把"会伸缩的尺子"。

### 先认清三把尺子

- **px**：固定尺。写 100px 就是 100px，屏幕再大它也不变。
- **rem**（root em）：相对 html 根元素字号 的单位。1rem 等于根字号，根字号变了，所有 rem 一起变——这是它能"带动全局缩放"的开关。
- **vw**（viewport width，视口宽度）：视口（viewport，即可视区域）宽度的 1%。1vw = 屏宽的 1/100，天生跟屏幕宽度挂钩。

### rpx：小程序的等比单位

小程序规定：**任何屏幕的宽度一律视为 750rpx**。所以换算公式是：

`实际 px = rpx 值 ÷ 750 × 屏幕宽度`

动手算一算：设计师给了 750 宽的设计稿，上面量得一张卡片宽 300px，你直接写 `300rpx`。在 375px 宽的手机上，实际渲染 `300 ÷ 750 × 375 = 150px`；换到 414px 宽的手机上，就是 `300 ÷ 750 × 414 ≈ 165.6px`。这就是"设计稿宽恰好 750"最舒服的原因：**稿子上量出来是多少，代码里就写多少 rpx**，缩放交给公式。

### rem：跟随根字号等比缩放

rem 方案的核心动作是：**用 JS（或 CSS）按屏幕宽度动态设置 html 的 font-size**。常见套路是"屏宽 ÷ 10"：375 宽的屏幕根字号设为 37.5px。然后所有尺寸按 `rem 值 = 设计稿 px ÷ 基准字号` 换算。例题：基准 37.5px，设计稿上一个按钮 75px，就写 `75 ÷ 37.5 = 2rem`。换到 414 宽的屏幕，根字号自动变 41.4px，这个按钮就成了 `2 × 41.4 = 82.8px`——全页面跟着等比放大，一步到位。

### vw：纯 CSS 的百分比尺子

vw 不需要 JS 参与，换算公式是 `vw 值 = 设计稿 px ÷ 设计稿宽度 × 100`。例题：375 设计稿上 75px 的元素，`75 ÷ 375 × 100 = 20vw`。验证一下：375 屏上 1vw = 3.75px，20vw = 20 × 3.75 = 75px，吻合。vw 与动态 rem 本质同源（1vw 逐屏变化 ≈ 根字号逐屏变化），实际项目里常用 `html { font-size: 10vw }` 来实现 rem 方案，再对极端屏幕加最小/最大字号兜底。

<figure>
  <svg width="100%" viewBox="0 0 620 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="屏幕分区与三种单位换算示意">
    <rect x="20" y="20" width="170" height="280" rx="16" fill="#f8fafc" stroke="#334155" stroke-width="3"/>
    <rect x="20" y="20" width="170" height="36" rx="16" fill="#fecaca" stroke="none"/>
    <rect x="95" y="26" width="20" height="10" rx="5" fill="#334155"/>
    <text x="105" y="46" font-size="10" text-anchor="middle" fill="#b91c1c">safe-area-inset-top（刘海）</text>
    <rect x="20" y="264" width="170" height="36" rx="16" fill="#fecaca" stroke="none"/>
    <rect x="75" y="276" width="60" height="5" rx="2.5" fill="#334155"/>
    <text x="105" y="292" font-size="10" text-anchor="middle" fill="#b91c1c">inset-bottom（小横条）</text>
    <text x="105" y="150" font-size="12" text-anchor="middle" fill="#334155">屏幕宽度</text>
    <text x="105" y="170" font-size="16" text-anchor="middle" fill="#0f172a" font-weight="bold">375px = 750rpx = 100vw</text>
    <text x="105" y="192" font-size="11" text-anchor="middle" fill="#64748b">内容要画在安全区内</text>
    <line x1="220" y1="60" x2="420" y2="60" stroke="#94a3b8" stroke-width="1.5"/>
    <text x="430" y="64" font-size="13" fill="#334155"><tspan font-weight="bold">rpx</tspan>：全屏均分 750 份</text>
    <text x="430" y="84" font-size="12" fill="#64748b">1rpx = 375÷750 = 0.5px，稿上量多少写多少</text>
    <line x1="220" y1="140" x2="420" y2="140" stroke="#94a3b8" stroke-width="1.5"/>
    <text x="430" y="144" font-size="13" fill="#334155"><tspan font-weight="bold">rem</tspan>：1rem = 根字号</text>
    <text x="430" y="164" font-size="12" fill="#64748b">根字号设 37.5px 时，2rem = 75px，随根缩放</text>
    <line x1="220" y1="220" x2="420" y2="220" stroke="#94a3b8" stroke-width="1.5"/>
    <text x="430" y="224" font-size="13" fill="#334155"><tspan font-weight="bold">vw</tspan>：1vw = 屏宽 1%</text>
    <text x="430" y="244" font-size="12" fill="#64748b">375 屏上 1vw = 3.75px，20vw = 75px</text>
  </svg>
  <figcaption>同一块 375px 屏幕：750rpx、100vw 与动态根字号是同一条宽度的三种刻度，安全区是必须让出的边缘。</figcaption>
</figure>

### 安全区：给刘海和小横条让路

全面屏手机的顶部有刘海/挖孔，底部有操作横条，四角是圆角——这些区域系统不允许内容随便压上去。想让页面铺满整块屏幕（状态栏也染色），先声明 `viewport-fit=cover`，页面就延伸进了这些危险区；再用 **`env(safe-area-inset-*)`** 取回系统量好的安全距离，它有四个方向：`top`（刘海）、`bottom`（小横条）、`left`、`right`（曲面边）。例：底部工具栏写 `padding-bottom: calc(env(safe-area-inset-bottom) + 12px)`——没有横条的设备该值为 0，自动退化为普通 12px，一劳永逸。旧版 iOS 需要补一份 `constant(safe-area-inset-bottom)` 兼容写法。

### 1px 问题：为什么线画不细

手机屏幕的**物理像素**比 CSS 的逻辑像素多（这个倍率叫 dpr，devicePixelRatio，设备像素比）。dpr=2 的屏幕上，你写 `border: 1px`，实际占了 2 个物理像素宽，看起来偏粗，和设计稿的"细线"对不上。直接写 `0.5px` 行不行？部分设备会渲染成 0（线消失）或粗细不均，不可靠。主流解法是：用一个伪元素画 1px 边框再 `transform: scale(0.5)` 压扁；小程序里也常用 `1rpx`（375 屏上恰约 0.5px）；另有按 dpr 动态设置缩放比等方案。要点是**理解病因（物理像素与逻辑像素的倍率差）**，解法可以按项目选型。

### 常见误区

- **把 rpx 当固定 px 用**：rpx 每台机器都在变，测试时务必多换几个机型看。
- **rem 方案只写死一次根字号**：不再随屏宽调整的 rem 等于没适配，"动态"二字才是灵魂。
- **以为所有机型都有安全距离**：env() 在无刘海设备上是 0，用 calc 叠加固定值兜底才是稳的写法。

## 生活类比

**类比一：裁缝改衣。** 设计稿是按"标准身材"打的样衣：肩宽是身高的四分之一、袖长是身高的三分之二——rpx/rem 记住的是这些**比例**，顾客身高 160 还是 185，都按同一比例放大缩小，成衣依旧合身。用死 px 相当于给人人缝 40cm 的肩宽：瘦子晃荡、壮汉绷裂，总有人翻车。动态 rem 尤其像"先量身高（设根字号）、再按比例裁布（写 rem）"这两步走。

**类比二：影院的应急通道。** 安全区就像影院座位图上标注的"禁坐区"：疏散通道、柱子附近的座位不许卖票。`viewport-fit=cover` 是你把海报贴到了整个影厅墙面（内容铺满全屏），而 `env(safe-area-inset-*)` 就是影院在每个厅门口挂的那块牌子，告诉你"这个方向让出 1.2 米"；没有柱子的厅牌子上写 0，你按牌子让位即可——排版时先让出通道，观众（内容）才坐得安稳。

## 交互动画

下面这台换算实验台左边是一部可以调节宽度的手机：先左右拖动「屏幕宽度」滑块，观察 px 元素纹丝不动，而 rpx / rem / vw 元素跟着屏幕等比伸缩；再拖动「根字号」滑块，单独看 rem 元素如何只听根字号的话。把屏幕拉到 414 后，先心算一下 400rpx 应该多宽，再对照换算表验证：400 ÷ 750 × 414 ≈ 220.8px。

::anim layout-unit-lab
```json
{"designWidth": 750, "viewport": 375, "rootFontSize": 16}
```

## 动手检验

学完就练：三道小题，从 rpx 换算、安全区到 1px 问题各考一处（答错没关系，每道题都有解析）。

::quiz

## 知识联系

- **前置知识**：[CSS 盒模型](#/t/s1-css-box-model) —— rpx/rem/vw 说到底都是在决定盒子每一层用多大的尺寸，先懂盒子的尺寸构成，换算才有落点。
- **后置知识**：[跨端场景下的性能优化](#/t/s6-cross-perf) —— 单位选错、频繁触发缩放重排也会拖慢页面，学完换算原理正好去看跨端性能的瓶颈清单。
- **横向联系**（跨阶段）：[浏览器渲染原理与重排重绘](#/t/s2-browser-render) —— 单位换算发生在浏览器的样式计算与布局阶段，改动根字号会引发整页重排，理解管线才能预判代价。

## 记忆锚点

> 🧠 **口诀**：rem 随根变，vw 按屏算，safe-area 让出边
>
> 🃏 **复习卡片**
> **问**：rem 适配方案的原理？
> **答**：按屏宽动态设置 html 的 font-size，元素用 rem 相对根字号缩放，实现等比适配；区别于 vw 直接按视口百分比，两者可结合，注意极端屏的上下限。
