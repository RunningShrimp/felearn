---
id: s3-react-state
title: React 状态管理（Redux/Zustand）
stage: 3
deps: [s3-react-hooks]
tags: [react, redux, zustand, 状态管理]
anchor: 单向流 dispatch 派，reducer 纯函数换新态
card_q: 为什么 Redux 要求 reducer 是纯函数且不可变更新？
card_a: 纯函数保证同输入同输出、可测试可回放（时间旅行）；不可变更新让新旧状态引用不同，便于浅比较判断是否变化、避免隐式副作用。
related: [s3-pinia, s5-handwrite-deep-clone]
---

# React 状态管理（Redux/Zustand）

> 本文示例基于 React 18+，统一使用函数组件 + Hooks 写法。

## 小白讲解

### 为什么需要"状态管理"这件事

组件里的 useState 只管"自己家的数据"。可一旦数据要**跨组件共享**——比如登录用户信息、购物车、主题色——props 一层层往下传（层层透传，术语叫 prop drilling，属性钻探）就会变得又臭又长：中间五层组件明明不用这个数据，却要负责传递它；兄弟组件之间传数据更是要绕道共同的父组件。状态管理库的思路：把共享状态从组件树里**拎出来**，放进一个全局的"仓库"（store），谁需要谁订阅，仓库更新时通知订阅者。

### Redux：一条不许逆行的"单向流水线"

Redux 是最经典的状态管理方案，核心是一条严格**单向**的数据流：

1. 组件里发生交互，**dispatch（派发）**一个 action——一个带 type 字段的普通对象，描述"发生了什么"，如 `{ type: 'cart/add', payload: 商品 }`。注意它不写"怎么改"，只描述事实。
2. action 先经过 **middleware（中间件）**（可选环节）：副作用都在这里处理，比如 redux-thunk 在这一步发异步请求，拿到结果再放行。
3. **reducer** 接收 `(旧state, action)`，返回**全新 state**。它是**纯函数**（同样输入永远得到同样输出、不修改入参、没有任何副作用）。
4. store 保存新 state，**通知所有订阅者**；组件里用 useSelector 订阅了对应数据的，拿到新值触发重渲染。

整条链路只能这样走：组件**不能**直接改仓库里的数据。好处是数据怎么变的每一步都有迹可循——出了 bug 沿流水线一查便知，这就是所谓"可预测"。

### 不可变更新：换个新的，不翻旧账

reducer 里禁止 `state.list.push(item)` 这种"原地改"，必须返回新对象或新数组，比如 `{ ...state, list: [...state.list, item] }`。为什么这么较真？因为 React/Redux 判断"数据变没变"用的是**浅比较**（只比较引用是否相同，不逐字段比内容）。原地改，引用不变 → 框架以为没变 → 界面不更新；返回新引用，才能被识别为"变了"。展开运算符 `...` 只浅拷贝一层，嵌套很深的对象要一层层展开（更深层的拷贝技巧，在[手写深拷贝](#/t/s5-handwrite-deep-clone)里系统训练）。

<figure>
  <svg width="100%" viewBox="0 0 640 256" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Redux 单向数据流闭环示意图">
    <defs>
      <marker id="arw3" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
        <path d="M0,0 L8,4 L0,8 Z" fill="#64748b"/>
      </marker>
    </defs>
    <rect x="20" y="30" width="130" height="58" rx="8" fill="#dbeafe" stroke="#2563eb" stroke-width="1.5"/>
    <text x="85" y="54" font-size="13" text-anchor="middle" fill="#1e40af">View 组件</text>
    <text x="85" y="74" font-size="11" text-anchor="middle" fill="#1d4ed8">useSelector 订阅数据</text>
    <line x1="154" y1="59" x2="184" y2="59" stroke="#64748b" stroke-width="2" marker-end="url(#arw3)"/>
    <rect x="190" y="30" width="140" height="58" rx="8" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.5"/>
    <text x="260" y="54" font-size="13" text-anchor="middle" fill="#713f12">dispatch(action)</text>
    <text x="260" y="74" font-size="11" text-anchor="middle" fill="#854d0e">只描述「发生了什么」</text>
    <line x1="334" y1="59" x2="364" y2="59" stroke="#64748b" stroke-width="2" marker-end="url(#arw3)"/>
    <rect x="370" y="30" width="140" height="58" rx="8" fill="#ede9fe" stroke="#7c3aed" stroke-width="1.5"/>
    <text x="440" y="54" font-size="13" text-anchor="middle" fill="#5b21b6">中间件 Middleware</text>
    <text x="440" y="74" font-size="11" text-anchor="middle" fill="#6d28d9">副作用：异步请求、日志</text>
    <line x1="440" y1="88" x2="440" y2="154" stroke="#64748b" stroke-width="2" marker-end="url(#arw3)"/>
    <rect x="370" y="160" width="140" height="58" rx="8" fill="#fee2e2" stroke="#dc2626" stroke-width="1.5"/>
    <text x="440" y="184" font-size="13" text-anchor="middle" fill="#7f1d1d">Reducer 纯函数</text>
    <text x="440" y="204" font-size="11" text-anchor="middle" fill="#991b1b">(旧state, action) =&gt; 新state</text>
    <line x1="370" y1="189" x2="340" y2="189" stroke="#64748b" stroke-width="2" marker-end="url(#arw3)"/>
    <rect x="190" y="160" width="140" height="58" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
    <text x="260" y="184" font-size="13" text-anchor="middle" fill="#14532d">Store 仓库</text>
    <text x="260" y="204" font-size="11" text-anchor="middle" fill="#166534">保存新 state（换引用）</text>
    <line x1="190" y1="189" x2="160" y2="189" stroke="#64748b" stroke-width="2" marker-end="url(#arw3)"/>
    <rect x="20" y="160" width="130" height="58" rx="8" fill="#cffafe" stroke="#0891b2" stroke-width="1.5"/>
    <text x="85" y="184" font-size="13" text-anchor="middle" fill="#164e63">订阅通知</text>
    <text x="85" y="204" font-size="11" text-anchor="middle" fill="#0e7490">相关组件重渲染</text>
    <line x1="85" y1="156" x2="85" y2="94" stroke="#64748b" stroke-width="2" marker-end="url(#arw3)"/>
    <text x="20" y="246" font-size="12" fill="#b45309">单向流动：任何组件都不能直接改 store；reducer 全程不修改旧 state，只造新的。</text>
  </svg>
  <figcaption>Redux 单向数据流闭环：View → dispatch → 中间件 → reducer → store → 通知视图，数据永远沿这一圈转。</figcaption>
</figure>

### Zustand：把样板代码砍掉一大半

同样实现一个全局计数器，两个方案的代码量对比：

```js
// Redux 经典写法需要的步骤：
// 1. 定义 action type 常量  2. 写 action creator
// 3. 写 reducer             4. 配置 store
// 5. Provider 包裹应用      6. 组件里 useDispatch + useSelector

// Zustand 只需要两步：
const useStore = create((set) => ({
  count: 0,
  inc: () => set((s) => ({ count: s.count + 1 })), // 依旧返回新对象
}))
// 组件里：const count = useStore((s) => s.count)
```

Zustand 不需要 action type 字符串、不需要 Provider、不需要 dispatch——组件里直接调用 `inc()`。但要特别注意：Zustand **同样要求不可变更新**（set 里返回新对象），它的简洁是"仪式感少了"，不是"规矩没了"。选型参考：中小项目用 Zustand 上手快、代码干净；大型团队需要严格规范、成熟中间件生态和时间旅行调试时，Redux（如今一般搭配官方的 Redux Toolkit 来自动生成样板）仍是稳妥选择。

### 常见误区

- **在组件里直接改 store 数据**：破坏单向数据流，更新时序失控，改回 dispatch。
- **在 reducer 里发请求、写日志**：reducer 必须是纯函数，副作用请放到中间件。
- **把所有状态都塞进全局 store**：表单草稿、输入框内容这类纯本地状态留在组件内即可，全局仓库只放真正需要共享的数据。

## 生活类比

**类比一：公司前台转单。** 有需求不能冲进经理办公室拍桌子（直接改数据），必须填工单交给前台（dispatch 一个 action）；前台先送行政审批（middleware，比如先去仓库核实库存 = 异步请求），通过后交到计划部（reducer）；计划部只看工单和现有档案，**重新打印一份新档案**（新 state），绝不在原件上涂改；最后全员收到新档案通知（订阅更新）。每个环节干什么、谁批准的，全都有记录可查。

**类比二：银行改密码。** 改密码不是在存折上手写涂改（原地修改，没法对账），而是系统生成一份新凭证、旧凭证作废留档（不可变更新）。这样任何时候都能回放"哪一天哪笔操作把数据改成了什么"（时间旅行调试），出了纠纷凭证链完整可查——这就是"纯函数 + 不可变"在工程上的价值。

## 交互动画

下面的步骤播放器演示 Redux 处理"点击加入购物车"的完整闭环：请按顺序点击"下一步"，观察 action 如何被派发、中间件在哪里处理副作用、reducer 如何凭旧态算出新态、store 如何通知视图重渲染；看完再回头看一遍，注意每一步里数据的形态——action 是描述、state 永远换新不改旧。

::anim steps-player
```json
{"steps":[
  {"title":"① 用户点击「加入购物车」","html":"组件调用 <code>dispatch({ type: 'cart/add', payload: goods })</code>","note":"action 是普通对象，只描述「发生了什么」"},
  {"title":"② 经过中间件","html":"thunk 等中间件先处理副作用：比如请求库存接口，校验通过才放行","note":"副作用（请求、日志）留在中间件，不进 reducer"},
  {"title":"③ reducer 纯函数计算","html":"<code>(state, action) => ({ ...state, list: [...state.list, goods] })</code>","note":"不改旧 state，复制后返回全新对象"},
  {"title":"④ store 换新","html":"store 保存新 state；新旧引用不同，浅比较判定「变了」","note":"这正是不可变更新的意义"},
  {"title":"⑤ 通知订阅者","html":"所有用 <code>useSelector</code> 订阅购物车的组件拿到新值","note":"没订阅的组件完全不受打扰"},
  {"title":"⑥ 视图重渲染","html":"相关组件以新数据重新渲染，闭环完成","note":"数据只能沿这条单行道流动：可预测、可回放"}
]}
```

## 动手检验

学完就练：三道小题，专查"单向流与不可变更新"有没有真懂（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[React Hooks 体系](#/t/s3-react-hooks) —— 组件是通过 useSelector 这类 Hook（Redux）或 create 工厂函数（Zustand）订阅仓库的，不懂 Hooks 读不了任何示例。
- **后置知识**：[框架双栈高频面试题精讲](#/t/s8-interview-frameworks) —— "Redux 和 Pinia 有何不同""为什么 reducer 要纯函数"是高频面试题，学完本页即可去对照答题。
- **横向联系**（跨阶段）：[手写深拷贝](#/t/s5-handwrite-deep-clone) —— 不可变更新里的 `{...state}` 只展开一层，嵌套对象怎么拷、循环引用怎么办，在深拷贝页系统训练。
- **横向联系**（双栈对照）：[Pinia 状态管理](#/t/s3-pinia) —— 同样解决跨组件共享：Pinia 借 Proxy 响应式可以"直接改 state"，Redux/Zustand 靠"不可变更新 + 浅比较"判定变化，两套思路值得对照体会。

## 记忆锚点

> 🧠 **口诀**：单向流 dispatch 派，reducer 纯函数换新态
>
> 🃏 **复习卡片**
> **问**：为什么 Redux 要求 reducer 是纯函数且不可变更新？
> **答**：纯函数保证同输入同输出、可测试可回放（时间旅行）；不可变更新让新旧状态引用不同，便于浅比较判断是否变化、避免隐式副作用。
