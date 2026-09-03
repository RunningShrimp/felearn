---
id: s5-mini-vue-vdom-diff
title: mini-Vue 虚拟 DOM 与 diff
stage: 5
deps: [s5-mini-vue-reactivity, s3-react-jsx-vdom]
tags: [vue, 虚拟dom, diff, 最长递增子序列]
anchor: 头尾互比定复用，最长递增少移动
card_q: Vue3 的 diff 为什么用最长递增子序列？
card_a: 预处理首尾相同节点后，对中间乱序部分求 LIS 找出无需移动的最长稳定序列，只移动其余节点，把 DOM 移动次数降到最低。
related: [s6-taro-uniapp]
---

# mini-Vue 虚拟 DOM 与 diff

## 小白讲解

上一页我们解决了"数据变了谁先知道"（effect 自动重跑）。但 effect 重跑之后还有一个问题：**怎么把新状态高效地刷到页面上？** 最粗暴的办法是把容器 innerHTML 整个重写，但这样连没变的按钮、输入框都要推倒重建，输入框里用户刚打了一半的字都会丢。本页就来实现 Vue 的第二个核心引擎——**虚拟 DOM 与 diff**，也就是"更新页面"那半边黑盒。建议先确保你已经看过 [React JSX 与虚拟 DOM](#/t/s3-react-jsx-vdom) 里对虚拟 DOM 的概念介绍，本页直接动手造。

### 什么是虚拟 DOM：用 JS 对象给页面"拍照"

**虚拟 DOM（Virtual DOM，vdom）**就是用普通 JS 对象描述页面结构：标签名、属性、子节点，仅此而已。**h 函数**（ hyperscript 的缩写，Vue/React 里创建 vnode 的工厂）做得很简单：

```js
const h = (tag, props = {}, children = []) => ({ tag, props, children, el: null })
h('ul', {}, [h('li', { key: 'a' }, 'A'), h('li', { key: 'b' }, 'B')])
```

为什么要多此一举？因为**改 JS 对象便宜，改真实 DOM 贵**——改 DOM 可能触发重排重绘（几何计算与像素绘制），而改对象只是内存里的赋值。于是策略变成：更新时先在对象世界里算出"最小改动清单"，再一次性操作真实 DOM。`el` 字段是用来记住"我这个 vnode 对应哪个真实元素"的，patch 全靠它复用。

### mount：第一次全量挂载

**mount** 把 vnode 变成真实 DOM 并放进容器：建元素、拷属性、递归处理子节点、追加进父容器。本页为了让代码能在 Node 里直接跑通，用一个普通对象模拟 DOM（`el = { tag, props, children, textContent, parent }`）；在浏览器里只需把这 4 个小函数换成 `document.createElement / appendChild / removeChild / insertBefore`，其余逻辑一个字不用改——这也是 Taro 这类跨端框架"自定义渲染器"的雏形。

### patch：三规则决定"复用还是重建"

数据变了，effect 重跑生成一棵**新 vnode 树**，**patch（打补丁）**负责比较新旧两棵树。它只有三条规则：

1. **类型不同 → 销毁重建。** `<div>` 永远变不成 `<span>`（DOM 元素的标签名是只读的），跨类型复用毫无意义，直接删旧挂新。这就是"止损"。
2. **类型相同 → 复用元素，只打补丁。** 同类型节点大概率只是属性或文本变了，把旧 vnode 身上的真实元素借给新 vnode 继续用，只更新变化的部分。
3. **子节点是数组 → key diff。** 这是重头戏，单独展开。

<figure>
  <svg width="100%" viewBox="0 0 660 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="key diff 四种操作示意图">
    <defs>
      <marker id="ar2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b"/>
      </marker>
    </defs>
    <text x="60" y="28" font-size="14" font-weight="bold" fill="#334155">旧子节点（有 key）</text>
    <text x="470" y="28" font-size="14" font-weight="bold" fill="#334155">新子节点（有 key）</text>
    <rect x="40" y="44" width="150" height="44" rx="8" fill="#e2e8f0" stroke="#64748b" stroke-width="1.5"/>
    <text x="115" y="71" text-anchor="middle" font-size="13">li key="a" 老A</text>
    <rect x="40" y="104" width="150" height="44" rx="8" fill="#e2e8f0" stroke="#64748b" stroke-width="1.5"/>
    <text x="115" y="131" text-anchor="middle" font-size="13">li key="b" 老B</text>
    <rect x="40" y="164" width="150" height="44" rx="8" fill="#e2e8f0" stroke="#64748b" stroke-width="1.5"/>
    <text x="115" y="191" text-anchor="middle" font-size="13">li key="c" 老C</text>
    <rect x="450" y="44" width="150" height="44" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="525" y="71" text-anchor="middle" font-size="13">li key="c" 老C</text>
    <rect x="450" y="104" width="150" height="44" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="525" y="131" text-anchor="middle" font-size="13">li key="a" 改A</text>
    <rect x="450" y="164" width="150" height="44" rx="8" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.5"/>
    <text x="525" y="191" text-anchor="middle" font-size="13">li key="d" 新D</text>
    <line x1="194" y1="186" x2="446" y2="66" stroke="#16a34a" stroke-width="2" marker-end="url(#ar2)"/>
    <text x="310" y="102" text-anchor="middle" font-size="12" fill="#16a34a">key 对上 → 复用并移动到首位</text>
    <line x1="194" y1="126" x2="446" y2="126" stroke="#ca8a04" stroke-width="2" marker-end="url(#ar2)"/>
    <text x="320" y="118" text-anchor="middle" font-size="12" fill="#a16207">key 对上 → 复用元素，只改文本</text>
    <line x1="500" y1="212" x2="500" y2="242" stroke="#64748b" stroke-width="0" />
    <rect x="40" y="252" width="560" height="64" rx="8" fill="#f8fafc" stroke="#cbd5e1"/>
    <text x="60" y="276" font-size="12" fill="#334155">处理顺序：① 建 key→vnode 索引 ② 遍历新列表：对上 key 的复用递归 patch，对不上的新挂载（d）</text>
    <text x="60" y="298" font-size="12" fill="#334155">③ 旧列表没被复用的卸载（b 不在新列表）④ 从后往前校位，把不在正确位置的节点插到锚点前</text>
    <text x="60" y="336" font-size="11" fill="#64748b">全程不需要"把 c、a、d 推倒重建"——key 让 diff 认出了它们是同一批节点</text>
  </svg>
  <figcaption>key diff 的四种结果：复用移动、复用更新、新增挂载、旧节点卸载——key 就是节点的身份证。</figcaption>
</figure>

### key diff 四步：建索引 → 复用/新增 → 卸载 → 校位

新旧的子节点数组怎么比？核心思路是给每个孩子发一张"身份证"（key）：

```js
function patchChildren(el, oldCh, newCh) {
  const oldMap = new Map(oldCh.map((v) => [v.props.key, v])) // ① 索引
  newCh.forEach((nv) => {                                    // ② 复用/新增
    const ov = oldMap.get(nv.props.key)
    if (ov) { patch(ov, nv); oldMap.delete(nv.props.key) }
    else mount(nv, el)
  })
  ;[...oldMap.values()].forEach((ov) => removeEl(el, ov.el)) // ③ 卸载
  // ④ 从后往前校位，把不在正确位置的移动到锚点前
  for (let i = newCh.length - 1; i >= 0; i--) {
    const cur = newCh[i].el
    const anchor = i + 1 < newCh.length ? newCh[i + 1].el : null
    if (el.children.indexOf(cur) !== (anchor ? el.children.indexOf(anchor) - 1 : el.children.length - 1)) {
      insertEl(el, cur, anchor)
    }
  }
}
```

第 ④ 步"从后往前"有个讲究：先把尾部处理有序，后面的元素就变成了稳定锚点，前面的节点只需要插到"它后面那个"之前，一遍扫完。真实 Vue 在这一步还做了进一步的优化：**双端比较**（先快速跳过新旧首尾相同的部分，见下方动画）与**最长递增子序列（LIS）**（算出哪些节点本来就相对有序、不必移动，只动剩下的，把移动次数压到最低）。严格说双端比较是 Vue2 的 diff 策略，Vue3 的快速 diff 是头尾预处理 + LIS，两代算法思想相通但不要混为一谈。

### 常见误区

- **误区一：key 用数组下标 index 也行。** 在头部插入一条数据时，后面所有项的 index 全部错位，Vue 会认为"每个位置都换人了"，要么大量销毁重建、要么张冠李戴地复用，组件内部状态（比如输入框已输入的文字）会串位。key 必须用稳定唯一的业务 id。
- **误区二：diff 会跨层比较。** 不会。diff 只在**同一层**的孩子之间进行（同层比较）：父节点类型都不同了，子树直接整体重建，根本不比较孙子。这条约束把 diff 复杂度从 O(n³) 降到 O(n)。
- **误区三：diff 发生在数据变化时。** 数据变化只负责"通知"（上一页的 effect）；effect 重跑生成新 vnode 后，diff 才登场。响应式与 vdom 是上下游关系。

## 生活类比

**类比一：搬家按身份证搬家具。** 你要从旧户型（旧 vnode 树）搬到新户型（新 vnode 树），专业搬家公司不会把全部家具扔了重买，而是给每件家具贴名字（key）：沙发还在、只是从客厅挪到阳台（复用 + 移动）；旧床垫不要了（卸载）；新买的餐桌直接搬进来（新增挂载）；最后按新户型图摆位置（校位）。对比"全扔重买"（innerHTML 重写），省下的钱就是性能。

**类比二：老师改作文不让你整篇重抄。** 你交了一版作文（旧树），老师批注后你交修改稿（新树）。负责任的老师只会说"第三段第二句改成××"（patch 打补丁），而不是"全文重写一遍"（innerHTML 重建）；只有当你把记叙文换成了议论文（节点类型不同），老师才会说"这没法改，重写"（销毁重建）。diff 就是这位只改必要句子的老师。

## 交互动画

下面的 diff 演示器内置了三个场景，建议按顺序看：第一个是**同类型复用更新**（注意旧元素被保留、只改内容）；第二个是**类型不同销毁重建**（整棵子树换人）；第三个是**列表 key 精准复用**（盯住带 key 的节点如何跨位置被认出来并移动）。每个场景都可以单步播放，对照上文四步流程看每一步发生了什么。

::anim vd-diff-viz

## 动手检验

三道小题检验 diff 思维是否真的建立了，尤其是 key 的那道——它是面试与实战的双重高频（每道题都有解析）。

::quiz

## 知识联系

- **前置知识**：[React JSX 与虚拟 DOM](#/t/s3-react-jsx-vdom) 与 [mini-Vue 响应式（effect/ref）](#/t/s5-mini-vue-reactivity) —— 前者建立了"vnode 是什么、key 为什么需要"的概念；后者提供了"数据变了谁来调用 patch"的答案（effect 重跑触发重新渲染）。
- **后置知识**：[Taro/uni-app 编译原理概览](#/t/s6-taro-uniapp) —— Taro 正是把本页 diff 产出的"最小 DOM 操作清单"翻译成小程序指令，让 Vue/React 代码跑在小程序上。
- **横向联系**（跨阶段）：[浏览器渲染原理与重排重绘](#/t/s2-browser-render) —— vdom diff 的全部意义就在于减少真实 DOM 操作，从而减少重排重绘；理解渲染管线才知道省的到底是哪一段开销。

## 记忆锚点

> 🧠 **口诀**：头尾互比定复用，最长递增少移动
>
> 🃏 **复习卡片**
> **问**：Vue3 的 diff 为什么用最长递增子序列？
> **答**：预处理首尾相同节点后，对中间乱序部分求 LIS 找出无需移动的最长稳定序列，只移动其余节点，把 DOM 移动次数降到最低。

## 参考实现

以下实现已用 Node 跑通（DOM 用简化对象模拟，浏览器中换成 `document` 的四个 API 即可）。存为 `mini-vdom.mjs`，运行 `node mini-vdom.mjs` 可看到"旧树 → 新树 → patch 后 DOM 结构"。

```js
// ===== mini-vue 虚拟 DOM 与 diff：h / mount / patch（含 key diff）=====
// 本例用普通对象模拟 DOM（el = { tag, props, children, textContent, parent }）；
// 浏览器里把 createEl 换成 document.createElement、appendEl/removeEl/insertEl
// 换成 appendChild/removeChild/insertBefore，其余逻辑一字不用改。

// ---------- 简化 DOM 模拟层 ----------
const createEl = (tag) => ({ tag, props: {}, children: [], textContent: '', parent: null })
const appendEl = (parent, child) => { child.parent = parent; parent.children.push(child) }
const removeEl = (parent, child) => { child.parent = null; parent.children = parent.children.filter((c) => c !== child) }
function insertEl(parent, child, anchor) { // 把 child 移到 anchor 之前（anchor 为空则插到末尾）
  removeEl(parent, child)
  const i = anchor ? parent.children.indexOf(anchor) : parent.children.length
  parent.children.splice(i, 0, child)
  child.parent = parent
}
function printTree(el, indent = '') { // 打印模拟 DOM 树，用来观察 patch 结果
  const attrs = Object.keys(el.props).map((k) => `${k}="${el.props[k]}"`).join(' ')
  let line = indent + '<' + el.tag + (attrs ? ' ' + attrs : '') + '>'
  if (el.textContent) return line + el.textContent + '</' + el.tag + '>'
  const inner = el.children.map((c) => printTree(c, indent + '  '))
  return line + (inner.length ? '\n' + inner.join('\n') + '\n' + indent : '') + '</' + el.tag + '>'
}

// ---------- 虚拟 DOM ----------
const h = (tag, props = {}, children = []) => ({ tag, props, children, el: null })

function mount(vnode, container) { // 虚拟节点 → 真实 DOM，并挂进容器
  const el = createEl(vnode.tag)
  vnode.el = el // 在 vnode 上记住对应的真实元素，patch 时靠它复用
  for (const k in vnode.props) el.props[k] = vnode.props[k]
  if (typeof vnode.children === 'string') el.textContent = vnode.children // 文本直接放
  else vnode.children.forEach((child) => mount(child, el)) // 子节点递归挂载
  appendEl(container, el)
}

function patch(n1, n2) { // 比较新旧两个 vnode，用最少的 DOM 操作追上新树
  if (n1.tag !== n2.tag) { // 规则 1：类型不同 → 无可复用，销毁重建
    const parent = n1.el.parent
    mount(n2, parent) // 先挂新节点（暂时排在末尾）
    insertEl(parent, n2.el, n1.el) // 移到旧节点原来的位置前面
    removeEl(parent, n1.el) // 再删掉旧节点
    return
  }
  const el = (n2.el = n1.el) // 规则 2：类型相同 → 复用真实元素，只打补丁
  el.props = { ...n2.props } // 简化：属性整体替换（真实 Vue 会逐个增删改）
  const c1 = n1.children, c2 = n2.children
  if (typeof c2 === 'string') { // 新内容是文本
    if (typeof c1 !== 'string') c1.forEach((v) => removeEl(el, v.el)) // 原来是子节点：先清空
    el.textContent = c2
    return
  }
  if (typeof c1 === 'string') { // 文本 → 子节点数组
    el.textContent = ''
    c2.forEach((v) => mount(v, el))
    return
  }
  patchChildren(el, c1, c2) // 数组 → 数组：走 key diff
}

function patchChildren(el, oldCh, newCh) { // 同层比较：只比自己的孩子，不跨层
  // ① 建索引：旧子节点的 key -> vnode（key 就是节点的"身份证"）
  const oldMap = new Map()
  oldCh.forEach((v) => oldMap.set(v.props.key, v))
  // ② 遍历新列表：key 对得上的复用并递归 patch，对不上的新挂载
  newCh.forEach((nv) => {
    const ov = oldMap.get(nv.props.key)
    if (ov) { patch(ov, nv); oldMap.delete(nv.props.key) }
    else mount(nv, el)
  })
  // ③ 旧列表里剩下的（新列表不要的）→ 卸载
  ;[...oldMap.values()].forEach((ov) => removeEl(el, ov.el))
  // ④ 校位：从后往前，让每个元素都排到"它后面那个元素"前面
  for (let i = newCh.length - 1; i >= 0; i--) {
    const cur = newCh[i].el
    const anchor = i + 1 < newCh.length ? newCh[i + 1].el : null
    const idx = el.children.indexOf(cur)
    const want = anchor ? el.children.indexOf(anchor) - 1 : el.children.length - 1
    if (idx !== want) insertEl(el, cur, anchor) // 位置不对才移动（真实 Vue 用最长递增子序列算出"谁不用动"）
  }
}

/* ================= 使用示例 ================= */
const container = createEl('#app') // 浏览器里：document.querySelector('#app')

// 旧树：ul > li(a) + li(b) + li(c)
const oldTree = h('ul', {}, [
  h('li', { key: 'a' }, '老A'),
  h('li', { key: 'b' }, '老B'),
  h('li', { key: 'c' }, '老C'),
])
mount(oldTree, container)
console.log('初次挂载：\n' + printTree(container))

// 新树：c 移到最前，b 改文本，新增 d，a 挪到最后 → 目标顺序 [c, b, d, a]
const newTree = h('ul', {}, [
  h('li', { key: 'c' }, '老C'),
  h('li', { key: 'b' }, '新B'),
  h('li', { key: 'd' }, '新D'),
  h('li', { key: 'a' }, '老A'),
])
patch(oldTree, newTree)
console.log('patch 后：\n' + printTree(container))
// 预期输出（顺序、文本与新树一致；a/b/c 三个元素被复用而非重建，只有 d 是新建的）：
// <ul>
//   <li key="c">老C</li>
//   <li key="b">新B</li>
//   <li key="d">新D</li>
//   <li key="a">老A</li>
// </ul>

// 再演示"类型不同 → 重建"：把整个 ul 换成 div
patch(newTree, h('div', { key: 'wrap' }, '整棵换了'))
console.log('换类型后：\n' + printTree(container))
// 预期输出：<div key="wrap">整棵换了</div>
```

:::derive 从零推导：手写虚拟 DOM 与 diff
### 第 1 步：空白文件第一行——先定义"页面描述对象"
真实 DOM 操作贵（可能引发重排重绘），JS 对象操作便宜。那就在文件开头写下 vnode 工厂：
```js
const h = (tag, props = {}, children = []) => ({ tag, props, children, el: null })
```
**为什么这么写**：先把"页面 = 数据"这条转换钉死；`el` 先留空，挂载时用来反查真实元素——patch 的复用全靠这个字段牵线。

### 第 2 步：先能"挂"——mount 与简化 DOM 层
```js
function mount(vnode, container) {
  const el = document.createElement(vnode.tag) // 教学版用对象模拟
  vnode.el = el
  vnode.children.forEach((c) => mount(c, el))
  container.appendChild(el)
}
```
**为什么这么写**：没有挂载就没有更新。把 DOM 操作收口成建/插/删/移四个小函数，将来想跑在任何宿主（浏览器、小程序、canvas）上，只换这四个函数——这正是自定义渲染器的入口。

### 第 3 步：最笨的更新也要能跑——类型不同就销毁重建
```js
function patch(n1, n2) {
  if (n1.tag !== n2.tag) { /* 删旧、挂新 */ }
}
```
**为什么这么写**：DOM 元素的标签名是只读的，`<div>` 变不成 `<span>`，跨类型复用没有意义。Vue/React 都选择止损重建，这是 diff 的第一铁律。

### 第 4 步：类型相同——复用元素，只改属性与内容
```js
const el = (n2.el = n1.el) // 复用！
el.props = { ...n2.props }
```
**为什么这么写**：同类型节点十有八九只是文本或属性变了。复用真实元素、只改必要内容，把"重建整个子树"降为"改几个字段"——这就是 vdom 省性能的来源。

### 第 5 步：列表更新——没有 key 只能瞎猜，于是建索引
子节点按下标逐位比，`[A,B,C]` → `[B,C,D]` 时 A 会拿 B 的新内容打补丁，全是无用功。给每个孩子发身份证再对暗号：
```js
const oldMap = new Map(oldCh.map((v) => [v.props.key, v]))
newCh.forEach((nv) => {
  const ov = oldMap.get(nv.props.key)
  if (ov) { patch(ov, nv); oldMap.delete(nv.props.key) } // 复用并递归
  else mount(nv, el) // 新增
})
```
**为什么这么写**：key 让"同一个节点"跨位置被认出来；`delete` 之后 Map 里剩下的恰好就是该卸载的节点，一举两得。

### 第 6 步：校位移动——从后往前锚点插入
复用不等于顺序正确。从最后一个孩子往前扫，把不在正确位置的插到"它后面那个"之前：
```js
for (let i = newCh.length - 1; i >= 0; i--) {
  const anchor = newCh[i + 1]?.el ?? null
  if (位置不对(newCh[i].el, anchor, el)) insertEl(el, newCh[i].el, anchor)
}
```
**为什么这么写**：从后往前（尾插法）保证已处理的后缀永远有序、锚点稳定，一遍扫完即可；真实 Vue 再用最长递增子序列算出"哪些节点本来就相对有序、不必动"，把移动次数压到最低。

### 第 7 步：收尾对照——我们的版本离真实 Vue 还差什么
参考实现没有双端比较（先跳过新旧首尾相同部分）、没有 LIS 移动优化，属性也只是整体替换而非逐个增删改。
**为什么这么写**：先让最小闭环跑通，再叠优化——将来读 Vue 源码里上百行的 `patchKeyedChildren` 时才不会迷路，因为每一段你都能在自己这版里找到雏形。
:::
