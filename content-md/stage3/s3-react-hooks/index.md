---
id: s3-react-hooks
title: React Hooks 体系
stage: 3
deps: [s3-react-jsx-vdom, s1-js-scope-closure]
tags: [react, hooks, useeffect, 自定义hook]
anchor: 依赖数组定时机，闭包旧值要当心
card_q: useEffect 依赖数组为空意味着什么？
card_a: 仅在组件挂载后执行一次、卸载时执行清理，类似'只订阅一次'；但闭包会捕获首帧的 props/state，需要最新值时应正确声明依赖或用 ref。
related: [s5-react-hooks-source]
---

# React Hooks 体系

> 本文示例基于 React 18+，统一使用函数组件 + Hooks 写法。

## 小白讲解

### 它是什么：给函数组件装上"记忆"和"手脚"

上一页说过，组件本质是"接收 props、返回虚拟 DOM"的函数。但只会计算的函数是不够的：页面需要**记住数据**（输入框内容、弹窗开关），也需要在恰当时机**做渲染之外的事**（进页面发请求、监听窗口缩放、改标题栏）。Hooks（钩子，一批以 use 开头的函数）就是 React 提供的"外挂接口"：useState 钩住**状态**，useEffect 钩住**副作用**（effect，指渲染过程之外的动手操作，如请求、订阅、定时器）。名字以 use 开头是硬性约定，工具链靠它识别"这是一个 Hook"。

### useState：每次渲染都是一张快照

```jsx
const [count, setCount] = useState(0)
```

useState(0) 声明一个初始值为 0 的状态，返回一对值：当前值和修改函数（这里用数组解构分别取名为 count 和 setCount）。最重要的心智模型是：**每次渲染 = 组件函数重新执行一遍，count 是那一轮渲染的快照**。调用 setCount(1) 不是"当场改变量"，而是"预约一次重新渲染"，下一轮渲染时 useState 才会返回新值。由此有两个经典推论：一是同一轮渲染里 count 永远不会中途变化；二是 setCount(count + 1) 连点两次只加 1——两次读到的都是同一张快照。要连续累加，请用**函数式更新** setCount(c => c + 1)，让 React 基于最新的值计算。

### useEffect：依赖数组是"什么时候跑"的说明书

副作用不该混进渲染过程（渲染要求"纯"：同样的输入算出同样的输出），所以 React 给它安排了专门的处理时机：

```jsx
useEffect(() => {
  const timer = setInterval(tick, 1000)
  return () => clearInterval(timer) // 清理函数：取消上一轮的订阅
}, [tick])
```

第二个参数**依赖数组**决定执行时机，一共三种写法：

- **不写**第二个参数：每次渲染完成后都执行。
- **空数组 []**：只在**挂载**（mount，组件第一次出现在页面上）后执行一次；若写了清理函数，则在**卸载**（unmount，组件从页面移除）时执行——相当于"只订阅一次"。
- **[a, b]**：挂载后执行一次；之后每轮渲染，React 用 Object.is 逐个比较依赖，任何一个变了，就**先执行上一轮的清理函数，再重新执行 effect**。

清理函数（return 出去的那个函数）是"退订出口"：解绑事件、清定时器、断开连接。漏写它，轻则重复订阅，重则内存泄漏（组件已经移除，定时器还在跑）。

### 闭包陷阱：定时器里为什么读到旧值

每次渲染，effect 的回调都是"那一轮"新建的函数，它通过**闭包**捕获了当时的 count 和 props——这正是[作用域与闭包](#/t/s1-js-scope-closure)里"函数记住出生地"在组件场景的头号实战。如果依赖数组写 [] 而回调里读 count，读到的永远是首帧的 0，哪怕界面早已显示 3。三种修法：把依赖写全，让 effect 重跑换一个新闭包；用 **useRef**（一个带 .current 的可变盒子，改它不触发重渲染）保存最新值；或者直接用函数式更新 setCount(c => c + 1)，绕开对旧值的引用。

<figure>
  <svg width="100%" viewBox="0 0 640 280" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Hooks 按调用顺序记账的示意图">
    <text x="14" y="46" font-size="14" font-weight="bold" fill="#0f172a">第 1 次渲染（挂载）</text>
    <rect x="150" y="24" width="110" height="54" rx="8" fill="#dbeafe" stroke="#2563eb" stroke-width="1.5"/>
    <text x="205" y="46" font-size="12" text-anchor="middle" fill="#1e40af">useState</text>
    <text x="205" y="66" font-size="11" text-anchor="middle" fill="#1d4ed8">count = 0</text>
    <rect x="272" y="24" width="110" height="54" rx="8" fill="#dbeafe" stroke="#2563eb" stroke-width="1.5"/>
    <text x="327" y="46" font-size="12" text-anchor="middle" fill="#1e40af">useState</text>
    <text x="327" y="66" font-size="11" text-anchor="middle" fill="#1d4ed8">name = 'React'</text>
    <rect x="394" y="24" width="110" height="54" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="449" y="46" font-size="12" text-anchor="middle" fill="#14532d">useEffect</text>
    <text x="449" y="66" font-size="11" text-anchor="middle" fill="#166534">建立事件订阅</text>
    <rect x="516" y="24" width="110" height="54" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="571" y="46" font-size="12" text-anchor="middle" fill="#14532d">useEffect</text>
    <text x="571" y="66" font-size="11" text-anchor="middle" fill="#166534">启动定时器</text>
    <line x1="205" y1="82" x2="205" y2="192" stroke="#94a3b8" stroke-width="2" stroke-dasharray="5 4"/>
    <text x="211" y="142" font-size="13" fill="#475569">①</text>
    <line x1="327" y1="82" x2="327" y2="192" stroke="#94a3b8" stroke-width="2" stroke-dasharray="5 4"/>
    <text x="333" y="142" font-size="13" fill="#475569">②</text>
    <line x1="449" y1="82" x2="449" y2="192" stroke="#94a3b8" stroke-width="2" stroke-dasharray="5 4"/>
    <text x="455" y="142" font-size="13" fill="#475569">③</text>
    <line x1="571" y1="82" x2="571" y2="192" stroke="#94a3b8" stroke-width="2" stroke-dasharray="5 4"/>
    <text x="577" y="142" font-size="13" fill="#475569">④</text>
    <text x="14" y="218" font-size="14" font-weight="bold" fill="#0f172a">第 2 次渲染（更新后）</text>
    <rect x="150" y="196" width="110" height="54" rx="8" fill="#dbeafe" stroke="#2563eb" stroke-width="1.5"/>
    <text x="205" y="218" font-size="12" text-anchor="middle" fill="#1e40af">useState</text>
    <text x="205" y="238" font-size="11" text-anchor="middle" fill="#1d4ed8">count = 1（新快照）</text>
    <rect x="272" y="196" width="110" height="54" rx="8" fill="#dbeafe" stroke="#2563eb" stroke-width="1.5"/>
    <text x="327" y="218" font-size="12" text-anchor="middle" fill="#1e40af">useState</text>
    <text x="327" y="238" font-size="11" text-anchor="middle" fill="#1d4ed8">name = 'React'</text>
    <rect x="394" y="196" width="110" height="54" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="449" y="218" font-size="12" text-anchor="middle" fill="#14532d">useEffect</text>
    <text x="449" y="238" font-size="11" text-anchor="middle" fill="#166534">依赖未变，跳过</text>
    <rect x="516" y="196" width="110" height="54" rx="8" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.5"/>
    <text x="571" y="218" font-size="12" text-anchor="middle" fill="#713f12">useEffect</text>
    <text x="571" y="238" font-size="11" text-anchor="middle" fill="#854d0e">闭包仍握着 count=0</text>
    <text x="14" y="272" font-size="12" fill="#b45309">两次渲染按相同顺序逐位对齐；若中途少调用一个 Hook，后面全部错位 —— React 直接报错。</text>
  </svg>
  <figcaption>React 像记账本一样按调用顺序给 Hooks 记账：两次渲染必须一一对应，这就是"Hooks 不能写在 if 里"的原因。</figcaption>
</figure>

### 常用 Hook 与常见误区

- **useRef**：存"变了但不想触发渲染"的值，或获取 DOM 节点。
- **useMemo / useCallback**：分别缓存计算结果和函数引用，配合子组件的 memo，减少无意义的重渲染。
- **自定义 Hook**：把"状态 + 副作用"抽成 use 开头的函数给多个组件复用——逻辑复用，状态各归各（比如 useFetch 封装请求）。
- **误区一：把 Hooks 写进 if/for。** React 按**调用顺序**给每个 Hook 记账，条件调用会让账本错位，直接报错（记账本如何实现，见 Hooks 源码导读页）。正确做法是每次渲染都按相同顺序调用所有 Hooks，把条件写进逻辑内部。
- **误区二：依赖数组里放对象。** React 用 Object.is 逐项比较依赖（只比引用、不比内容），`{}` 这种字面量每轮渲染都是新引用，写了等于每次都跑——要么依赖具体字段，要么用 useMemo 把引用稳定下来。

## 生活类比

**类比一：证件照与白板。** 每次渲染就像给组件拍一张证件照：count 是照片上定格的数字，effect 闭包是照片背面当时写下的备注。你盯着三个月前的照片，永远读不到今天的体重——想让信息更新，要么重新拍一张（依赖变化、effect 重跑），要么在墙上挂一块永远写着当下数字的白板（ref），拍照时只拍白板，不拍体重秤。

**类比二：办健身卡。** 挂载时执行 effect = 办卡开始享受服务；卸载时执行清理 = 退卡；依赖数组是续约条件——条件里任何一项变化，就先退旧卡再办新卡（先清理后重跑）；不写条件等于每天退了重办一次（白白折腾）；写空数组等于办终身卡（只办一次）。最怕的是办了卡从不退（忘写清理函数），健身房照常每月扣费——那就是还在后台跑的定时器和订阅。

## 交互动画

下面的步骤播放器把一个组件的一生摆上时间轴：请依次点击"下一步"，先看挂载时两个 effect 按声明顺序执行；再看状态更新时"先清理、后重跑"的交替；然后重点盯住第 4 步——依赖写成空数组后，定时器回调如何死死握住首帧的旧值；最后看依赖未变时 effect 如何被跳过、卸载时清理函数如何收尾。

::anim steps-player
```json
{"steps":[
  {"title":"① 首次渲染（挂载）","html":"组件函数执行：<code>useState</code> 返回初始值，React 生成虚拟 DOM 并提交上屏","note":"组件第一次出现在页面上叫挂载（mount）"},
  {"title":"② 副作用登场","html":"浏览器绘制完成后，<code>useEffect</code> 按声明顺序执行：A 建立事件订阅、B 启动每秒定时器","note":"两个 effect 都会执行，顺序 = 书写顺序"},
  {"title":"③ 点击按钮更新","html":"<code>setCount(count + 1)</code> 触发重渲染；依赖数组 [count] 变了 → 先执行 B 的清理（clearInterval），再启动新定时器","note":"先清理、后重跑，永远只会剩一个定时器"},
  {"title":"④ 闭包陷阱现场","html":"若把 B 的依赖写成 []：重渲染后 B 不再重跑，旧定时器回调里读到的永远是首帧的 <code>count = 0</code>","note":"回调闭包捕获的是创建那一刻的快照——这就是旧值的来源"},
  {"title":"⑤ 依赖没变就跳过","html":"某次渲染只有 keyword 变了，[count] 没变 → React 用 Object.is 逐个比较后跳过 effect B","note":"浅比较：依赖里放对象或数组字面量，几乎每轮都算「变了」"},
  {"title":"⑥ 卸载收尾","html":"组件从页面移除 → 依次执行两个 effect 的清理函数：退订事件、clearInterval","note":"忘写清理 = 内存泄漏 + 幽灵定时器"}
]}
```

## 动手检验

学完就练：三道小题，专治"依赖数组想当然"（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[React JSX 与虚拟 DOM](#/t/s3-react-jsx-vdom) —— 先知道"渲染 = 生成虚拟 DOM 再提交"，才能理解 effect 为什么被安排在提交之后执行。
- **前置知识**：[作用域与闭包](#/t/s1-js-scope-closure) —— "回调读到旧值"的根源就是闭包记住出生地，本页是这个知识点在组件里的头号实战。
- **后置知识**：[React Hooks 链表实现源码导读](#/t/s5-react-hooks-source) —— "Hooks 为什么不能写在 if 里"，去看 hook 链表如何在两次渲染间按序对齐，一目了然。
- **横向联系**（跨阶段）：[mini-React 简化 Fiber reconcile](#/t/s5-mini-react-fiber) —— Hooks 挂在 fiber 节点上、effect 在提交阶段之后执行，亲手实现一遍 mini-React 能把本页所有"规定"变成"必然"。
- **横向联系**（双栈对照）：[Vue3 组合式 API](#/t/s3-vue-composition) —— 同样是组织"状态 + 副作用"：Vue 的 setup 里响应式值永远是"活的"引用，React 每轮渲染是快照、要靠依赖数组重跑换新值——这是双栈最值得对照的思维差异。

## 记忆锚点

> 🧠 **口诀**：依赖数组定时机，闭包旧值要当心
>
> 🃏 **复习卡片**
> **问**：useEffect 依赖数组为空意味着什么？
> **答**：仅在组件挂载后执行一次、卸载时执行清理，类似'只订阅一次'；但闭包会捕获首帧的 props/state，需要最新值时应正确声明依赖或用 ref。
