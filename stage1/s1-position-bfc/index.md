---
id: s1-position-bfc
title: 定位与 BFC
stage: 1
deps: [s1-css-box-model, s1-css-cascade]
tags: [css, 定位, bfc, 布局]
anchor: 相对原地跑，绝对找最近；BFC 一开，折叠塌陷消
card_q: BFC 是什么？怎么触发？能解决什么问题？
card_a: BFC 是独立的格式化上下文，内部布局不影响外界；用 overflow:hidden、float、flex 根元素等方式触发；可阻止 margin 折叠、包裹浮动清除塌陷、隔离文字环绕。
related: [s1-flex-grid]
---

# 定位与 BFC

## 小白讲解

Flex/Grid 管"常规排队"，但总有一些元素要"脱离队伍"：右下角悬浮的回到顶部按钮、盖在图片上的角标、滚动时钉在顶部的导航条。这些都靠**定位（position）**实现。而本页的另一半主角 **BFC**，则是解决"间距莫名合并、父元素高度莫名变 0"这类灵异现象的钥匙。

### 它是什么：position 的五档位

`position` 属性有五个常用值，按"是否离队"排序：

1. **static（默认）**：所有元素的初始值，规规矩矩排在文档流里，`top`/`left` 等偏移属性对它无效。**文档流（normal flow）**指元素按书写顺序正常排队占位的那条"默认轨道"。
2. **relative（相对定位）**：元素**留在原位**，但可以相对"自己原来的位置"偏移（`top: 10px` 表示从原位置向下挪 10px）。原位置仍然被它占着，别人不会补位。它还常被用作绝对定位子元素的"参照物"。
3. **absolute（绝对定位）**：**脱离文档流**——从排队中抽走，不再占据原来的空间；然后**相对"最近的非 static 祖先元素"**的边框内侧定位。如果祖祖辈辈都是 static，就一直向外找，最后相对**初始包含块**（可视区域对应的根参照物）定位。
4. **fixed（固定定位）**：同样脱离文档流，但参照物固定为**浏览器视口**（viewport，指浏览器里实际显示网页的那块可视区域，不含地址栏和书签栏）——滚动时它纹丝不动，回到顶部按钮就是这么做的。
5. **sticky（粘性定位）**：平时像 relative 留在队里，滚动到指定阈值（如 `top: 0`）时"粘"在那个位置不再跟滚动，像吸在锅底的磁铁。

<figure>
  <svg width="100%" viewBox="0 0 560 280" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="绝对定位参照物示意图">
    <rect x="30" y="30" width="500" height="220" rx="8" fill="#f8fafc" stroke="#94a3b8" stroke-dasharray="6 4"/>
    <text x="46" y="54" font-size="13" fill="#64748b">body（都是 static，当不了参照物）</text>
    <rect x="70" y="70" width="420" height="150" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>
    <text x="86" y="94" font-size="13" fill="#1d4ed8">#card：position: relative ✓ 最近的非 static 祖先</text>
    <rect x="110" y="110" width="200" height="70" rx="6" fill="#f1f5f9" stroke="#94a3b8"/>
    <text x="210" y="140" font-size="12" text-anchor="middle" fill="#475569">普通子元素（static）</text>
    <text x="210" y="160" font-size="11" text-anchor="middle" fill="#94a3b8">当不了参照物</text>
    <rect x="330" y="120" width="110" height="60" rx="6" fill="#fee2e2" stroke="#ef4444" stroke-width="2"/>
    <text x="385" y="146" font-size="12" text-anchor="middle" fill="#b91c1c">.badge</text>
    <text x="385" y="164" font-size="11" text-anchor="middle" fill="#ef4444">position: absolute</text>
    <line x1="330" y1="150" x2="300" y2="150" stroke="#16a34a" stroke-width="2" stroke-dasharray="5 3"/>
    <polygon points="300,145 290,150 300,155" fill="#16a34a"/>
    <text x="285" y="230" font-size="12" fill="#166534">.badge 的 top/left 以 #card 为原点，跳过了中间的 static 父级</text>
  </svg>
  <figcaption>绝对定位找参照物的规则：沿祖先链向上找到第一个非 static 元素为止，与"亲爹"是谁无关。</figcaption>
</figure>

### 灵异现象之一：margin 折叠

按盒模型的知识，上下两个兄弟元素的 `margin-bottom: 20px` 和 `margin-top: 30px`，你猜间距是多少？答案是 **30px**——两个竖直方向的外边距会**合并取较大者**，这叫 **margin 折叠（collapsing margins）**。更坑的是父子之间也会折叠：子元素的 `margin-top` 会"穿透"到父元素外面，把父元素一起往下顶。

### 灵异现象之二：高度塌陷

容器里的子元素如果全部 `float: left`（浮动，让元素脱队并向一侧靠拢、文字环绕排版的老机制），浮动元素不再撑起父容器的高度，父元素高度塌成 0，后面的内容直接顶上来叠在一起。

### BFC：一块"布局隔离区"

**BFC（Block Formatting Context，块级格式化上下文）**可以理解为一块**布局上的独立王国**：王国内部的元素怎么排、边距怎么折叠，都不会影响王国外的任何东西；反过来外界的布局也影响不进它。给元素触发 BFC，常用方式有：设 `overflow: hidden` 或 `overflow: auto`、设 `float`（值不是 none）、设 `position: absolute/fixed`、让元素成为 flex 子项或网格项，以及根元素 `<html>` 本身天生就是一个 BFC。

BFC 一开，两大灵异现象都能治：**父元素触发 BFC 后会把自己的浮动子元素包进去**（高度不再塌陷，术语叫"清除浮动"）；**相邻元素的 margin 折叠**也会被 BFC 边界隔断（把两个元素分别包进两个 BFC 即可）。此外 BFC 区域不会与浮动元素重叠，还能用来实现"文字绕开浮动图片"的隔离排版。

### 常见误区

- **误区一：absolute 一定相对 body 定位。** 不对，它相对**最近的非 static 祖先**。想让角标贴在卡片上，就给卡片加 `position: relative`，而不是到处写死坐标。
- **误区二：z-index 随便写就生效。** `z-index`（控制叠放层次的属性，数字越大越靠上）只对**定位元素**（非 static）或 flex 子项等生效；给普通 static 元素写 z-index 是无效的。
- **误区三：`overflow: hidden` 是免费午餐。** 它确实能触发 BFC 清浮动，但副作用是**把超出容器的部分裁掉**——下拉菜单、气泡提示如果超出这个容器，会被无情剪断，选它之前先想想有没有会伸出去的内容。

## 生活类比

**类比一：absolute 是"背着班主任租房"。** 班级同学按名单排队站好（文档流），有个人离队了（脱离文档流），他租的房子在哪？要看他"最近的一位管事的家长"——父母（祖先）里谁有"监护权"（非 static 定位），就以谁家为坐标原点；要是全家长辈都不管（全是 static），就只能以"整个城市"（初始包含块）为坐标。fixed 则更绝：直接把房子焊死在城市广场（视口），城市怎么变化（页面滚动）他都不动。

**类比二：BFC 是带围墙的小区。** 普通块级元素之间没有围墙，你家晾衣杆可以伸到隔壁院子——上下 margin 就这样"串门合并"了；浮动子元素更是直接翻墙跑路，小区外人看着楼是空的（高度塌陷）。给小区砌上围墙（触发 BFC）后：墙内怎么折腾都不影响墙外，翻墙的浮动子元素被拦在墙内撑起了院子，晾衣杆（margin）也只能在各自院墙内折叠，隔壁小区的杆子伸不过来。

## 交互动画

下面这台定位演示台里有一个红色小方块和几个参照容器：**先用顶部切换按钮依次换 static → relative → absolute → fixed → sticky 五种模式，再拖动 top/left 两个滑块**。重点观察三件事：切换 absolute 后方块是否离开了原排队位置（下面的元素有没有补位）；它的偏移以哪个容器为原点（relative 是自己老家、fixed 是整个视口）；sticky 在滚动时什么时候"粘住"。

::anim position-lab
```json
{"mode": "relative", "top": 24, "left": 24}
```

## 动手检验

学完就练，三道小题检验你能不能识破定位与 BFC 的经典陷阱（答错没关系，每道题都有解析）。

::quiz

## 知识联系

- **前置知识**：[CSS 盒模型](#/t/s1-css-box-model) —— 定位的偏移量、margin 折叠、高度塌陷，全都发生在"盒子"身上，先懂盒子才看得懂这些现象。
- **后置知识**：[浏览器渲染原理](#/t/s2-browser-render) —— BFC 划定的排版边界正是渲染流水线中"布局"阶段的计算单元，懂了它再去看重排范围的原理会非常顺。
- **横向联系**（跨阶段）：[Core Web Vitals 核心指标](#/t/s7-core-web-vitals) —— margin 折叠、浮动塌陷造成的意外位移会被浏览器累计成 CLS 布局偏移分数，BFC 是从源头消灭这些位移的手段之一。

## 记忆锚点

> 🧠 **口诀**：相对原地跑，绝对找最近；BFC 一开，折叠塌陷消
>
> 🃏 **复习卡片**
> **问**：BFC 是什么？怎么触发？能解决什么问题？
> **答**：BFC 是独立的格式化上下文，内部布局不影响外界；用 overflow:hidden、float、flex 根元素等方式触发；可阻止 margin 折叠、包裹浮动清除塌陷、隔离文字环绕。
