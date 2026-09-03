---
id: s1-css-animation
title: CSS 动画
stage: 1
deps: [s1-css-cascade]
tags: [css, 动画, transition, keyframes, 性能]
anchor: 过渡要触发，关键帧自转；transform 上合成层最丝滑
card_q: 为什么推荐用 transform/opacity 做动画？
card_a: 它们可由合成器线程处理，不触发布局与绘制，只需合成层重绘，帧率更稳；而改 width/top 等属性会一路引发重排重绘，开销大且易掉帧。
related: [s1-css-box-model]
---

# CSS 动画

## 小白讲解

页面"会动"有两种典型需求：一种是**状态之间的平滑衔接**——鼠标悬停按钮时背景色 0.3 秒内慢慢变深，这叫**过渡（transition）**；另一种是**不需要谁触发、自己按剧本循环播放**——加载转圈的 spinner、无限滚动的跑马灯，这叫**关键帧动画（animation + @keyframes）**。两套工具解决两类问题，本页把它们一次讲清。

### 过渡 transition：状态变化时的"调光器"

`transition` 本身不会让元素动起来，它只是声明"**当某个属性的值发生变化时，不要瞬间切换，而是花一段时间渐变过去**"。变化的"开关"必须由别人来扳：最常见的触发方式是伪类 `:hover`（鼠标悬停）、`:focus`（获得焦点），或者用 JS 给元素加/删一个 class（例如 `.open` 类控制抽屉展开）。没人扳开关，transition 写了也白写。

它由四件套组成：`transition-property`（监听哪个属性，`all` 表示全部）、`transition-duration`（时长）、`transition-timing-function`（节奏曲线，如 `linear` 匀速、`ease` 先快后慢、`ease-in-out` 两头慢中间快）、`transition-delay`（延迟多久才开始）。通常合并简写成一行：`transition: background-color 0.3s ease;`。

**关键细节**：transition 要写在元素的**常态规则**里，而不是只写在 `:hover` 里。只写在 `:hover` 里会出现"悬停时有过渡、移开时瞬间复原"的半吊子效果，因为移开鼠标后元素套用的是常态规则，那时它身上根本没有 transition。

### 关键帧动画：给浏览器一本"分镜剧本"

`@keyframes`（关键帧，即动画过程中几个时间点上的样式快照）让你像写分镜一样定义动画：

```css
@keyframes pulse {
  0%   { transform: scale(1); opacity: 1; }
  50%  { transform: scale(1.2); opacity: 0.6; }
  100% { transform: scale(1); opacity: 1; }
}
```

然后用 `animation` 属性把剧本交给元素：`animation: pulse 1.5s ease-in-out infinite;`（动画名、时长、节奏、`infinite` 表示无限循环）。与 transition 的本质区别：**keyframes 动画声明即播放**，页面一加载就能自动跑，还能循环、能往复（`alternate`）、能中途暂停（`animation-play-state: paused`），不需要任何状态变化来触发。

<figure>
  <svg width="100%" viewBox="0 0 560 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="transition 与 keyframes 对比示意图">
    <text x="40" y="30" font-size="14" font-weight="bold" fill="#1d4ed8">transition：两状态间渐变（要触发）</text>
    <circle cx="70" cy="80" r="16" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>
    <text x="70" y="120" font-size="11" text-anchor="middle" fill="#1d4ed8">常态</text>
    <line x1="100" y1="80" x2="240" y2="80" stroke="#f59e0b" stroke-width="2" stroke-dasharray="6 4"/>
    <polygon points="240,75 252,80 240,85" fill="#f59e0b"/>
    <text x="176" y="66" font-size="11" text-anchor="middle" fill="#b45309">hover 触发 → 0.3s 渐变</text>
    <circle cx="270" cy="80" r="20" fill="#3b82f6" stroke="#1d4ed8" stroke-width="2"/>
    <text x="270" y="120" font-size="11" text-anchor="middle" fill="#1d4ed8">悬停态</text>
    <text x="400" y="30" font-size="14" font-weight="bold" fill="#7e22ce">animation：关键帧自转（免触发）</text>
    <line x1="340" y1="80" x2="530" y2="80" stroke="#a855f7" stroke-width="2"/>
    <circle cx="340" cy="80" r="10" fill="#f3e8ff" stroke="#a855f7" stroke-width="2"/>
    <circle cx="435" cy="80" r="14" fill="#7e22ce" stroke="#a855f7" stroke-width="2"/>
    <circle cx="530" cy="80" r="10" fill="#f3e8ff" stroke="#a855f7" stroke-width="2"/>
    <text x="340" y="110" font-size="11" text-anchor="middle" fill="#7e22ce">0%</text>
    <text x="435" y="110" font-size="11" text-anchor="middle" fill="#7e22ce">50% 放大</text>
    <text x="530" y="110" font-size="11" text-anchor="middle" fill="#7e22ce">100%</text>
    <path d="M 530 130 C 500 160, 370 160, 340 130" fill="none" stroke="#a855f7" stroke-width="2" stroke-dasharray="5 3"/>
    <polygon points="342,125 330,127 340,136" fill="#a855f7"/>
    <text x="435" y="172" font-size="11" text-anchor="middle" fill="#6b21a8">infinite：播完从头再来</text>
    <text x="60" y="210" font-size="12" fill="#475569">一句话区分：transition 管「怎么变过去」，animation 管「按剧本自己演」。</text>
  </svg>
  <figcaption>左：transition 在两个状态之间架桥，桥要等人扳开关；右：animation 沿关键帧时间轴循环自转。</figcaption>
</figure>

### 为什么动得"丝滑"很重要：渲染的代价

浏览器把页面变成画面大致分三步：**布局**（算出每个盒子的位置尺寸）→ **绘制**（把盒子画成图层上的像素）→ **合成**（把各图层叠成最终画面，由专门的合成器线程处理）。改 `width`、`top` 这类**几何属性**做动画，每一帧都要从头跑布局和绘制，开销巨大，页面一复杂就"掉帧"（每秒画面数不足 60，人眼能感到卡顿）；而 `transform`（位移/缩放/旋转）和 `opacity`（透明度）可以**提升到独立的合成层**（compositing layer，单独交给合成器线程处理的一张"图层贴片"），动画时只动这张贴片，完全跳过布局与绘制，所以最丝滑。这就是"动画优先用 transform/opacity"这条铁律的由来。

### 常见误区

- **误区一：transition 能过渡一切属性。** 不能。只有"数值可以连续变化"的属性才能渐变（颜色、长度、透明度都行）；`display: none → block` 这种"有无"突变没有中间值，无法产生过渡，通常用 `opacity` + `visibility` 组合替代。
- **误区二：transition 只写在 :hover 里。** 如前所述，会导致"有去无回"的过渡。常态写 transition，`:hover` 只改属性值。
- **误区三：动画随便挑属性。** 图省事用 `top`/`left`/`width` 做动画是性能事故高发区，能用 `transform: translate()`/`scale()` 替代的一律替代。

## 生活类比

**类比一：transition 是装了调光器的灯。** 没装调光器时，按开关灯"啪"地一下就亮（属性瞬间跳变）；装上调光器（transition）后，扳动开关灯光会在半秒内缓缓亮起。但注意——调光器自己不会开灯，**必须有人扳开关**（hover、加 class 等触发），而且调光器要常驻在灯座上（写在常态规则里），不能只在"要亮的那一瞬间"才装上去。

**类比二：animation 是舞蹈彩排。** 编舞老师（@keyframes）提前把 0%、50%、100% 三个节拍的动作定格写成舞谱，演员（浏览器）拿到谱子就按时长、按节奏自动开跳，还能无限循环（infinite）或跳完往回跳（alternate）。观众（用户）不需要在旁边喊"现在开始跳"——这与"必须有人扳开关"的调光器形成鲜明对比。

## 交互动画

下面这台动画参数实验台里有一枚小球：**先用下拉框切换 timing（节奏曲线），再拖动 duration（时长）和 delay（延迟）滑块，最后点"播放"看效果**。重点对比 `linear`（全程匀速、机械感强）和 `ease`（起步加速、接近终点减速、更有生命感）的观感差异；把 delay 拉大后点播放，观察"点击之后先等待、再起跑"的延迟效果。

::anim css-anim-lab
```json
{"duration": 1.2, "delay": 0.2, "timing": "ease-in-out", "target": "translateX(160px)"}
```

## 动手检验

学完就练，三道小题检验你是不是真懂了 transition 与 animation 的分工（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[CSS 选择器与层叠](#/t/s1-css-cascade) —— transition/animation 规则本身也是普通 CSS 规则，参与层叠与权重竞争；:hover 这类伪类选择器更是触发过渡的主角。
- **后置知识**：[浏览器渲染原理](#/t/s2-browser-render) —— 「为什么 transform 动画不卡」的完整答案藏在渲染流水线里：布局、绘制、合成三步各自的成本决定了动画属性的选择。
- **横向联系**（跨阶段）：[Core Web Vitals 核心指标](#/t/s7-core-web-vitals) —— 掉帧的动画直接拖累 INP 等核心体验指标，动画性能优化是性能打分体系里最贴近用户手感的一环。

## 记忆锚点

> 🧠 **口诀**：过渡要触发，关键帧自转；transform 上合成层最丝滑
>
> 🃏 **复习卡片**
> **问**：为什么推荐用 transform/opacity 做动画？
> **答**：它们可由合成器线程处理，不触发布局与绘制，只需合成层重绘，帧率更稳；而改 width/top 等属性会一路引发重排重绘，开销大且易掉帧。
