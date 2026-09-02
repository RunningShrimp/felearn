# ANIM-CONTRACT — 动画组件契约 v1.0

> 本文档是 `::anim` 占位符使用的**唯一依据**。lesson-writer 写作时按此选择组件名与 config；
> qa-reviewer 按此验收；site-builder 保证实现与本文一致。
>
> 通用规则：
> 1. 组件名必须在下方「注册名单」内，构建期校验，写错名字 = P0。
> 2. config 是一个 JSON 对象，**所有字段都有默认值，可以整体省略**（`::anim 组件名` 合法）。
>    构建期/运行期对非法 config 只告警不崩（缺字段回退默认、类型不对忽略该字段）。
> 3. config 两种写法（二选一，与 CONTENT-SPEC 第 4 节一致）：
>    - 行内：`::anim flex-lab {"count": 6}`
>    - 紧跟一行（不能有空行）放 ```json 围栏块（推荐，适合长配置，见金样例）。
> 4. 一页 ≥1 个 `::anim`；动画必须服务于本页核心机制；`::anim` 前先写 2~3 句操作引导语。

## 注册名单（20 个）

steps-player / box-model-lab / cascade-lab / flex-lab / position-lab / css-anim-lab /
type-coerce-lab / scope-chain-viz / proto-chain-viz / this-binding-viz / event-loop-sim /
promise-machine / render-pipeline / http-cache-flow / reactivity-viz / vd-diff-viz /
scheduler-viz / bundler-flow / layout-unit-lab / debounce-throttle-lab

---

## 1. steps-player — 通用步骤播放器（万能兜底）

上一步/下一步/重播，逐步展示任意流程。**找不到更合适的组件时用它**。

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| steps | array | `[]`（必给才有内容） | 步骤数组 |
| steps[n].title | string | `''` | 步骤标题（支持 HTML 片段） |
| steps[n].html | string | `''` | 步骤正文（支持 HTML/内联代码） |
| steps[n].note | string | `''` | 补充说明（灰色小字） |

```json
{"steps":[{"title":"入栈","html":"<code>main()</code> 进入调用栈","note":"最先执行的排最上面"}]}
```

## 2. box-model-lab — 盒模型实验台

滑块调 content/padding/border/margin，实时显示总尺寸公式与 box-sizing 对比。

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| content | number | `200` | 初始内容区宽度 px |
| padding | number | `16` | 初始内边距 px |
| border | number | `6` | 初始边框宽度 px |
| margin | number | `14` | 初始外边距 px |
| boxSizing | string | `'content-box'` | `'content-box'` 或 `'border-box'` |

```json
{"content": 200, "padding": 16, "border": 6, "margin": 14, "boxSizing": "content-box"}
```

## 3. cascade-lab — 选择器权重实验

给两条规则加减 内联/id/class/标签 数量，实时算优先级并高亮谁生效。

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| rules | array | 内置两条示例规则 | 恰好取前 2 条 |
| rules[n].name | string | `'规则 A/B'` | 规则名（如 `'规则 A（后代选择器）'`） |
| rules[n].inline | number | `0` | 内联样式数量（0~3） |
| rules[n].id | number | `0` | id 选择器数量 |
| rules[n].cls | number | `0` | class/属性/伪类数量 |
| rules[n].tag | number | `0` | 标签/伪元素数量 |

```json
{"rules":[{"name":"规则 A","id":1,"cls":0,"tag":1},{"name":"规则 B","id":0,"cls":2,"tag":1}]}
```

## 4. flex-lab — Flex 属性实验台

下拉+滑块实时重排容器内编号盒子，并回显等价 CSS。

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| direction | string | `'row'` | `'row'` / `'column'` |
| justify | string | `'flex-start'` | justify-content 合法值 |
| align | string | `'stretch'` | align-items 合法值 |
| wrap | string | `'nowrap'` | `'nowrap'` / `'wrap'` |
| gap | number | `8` | 初始间距 px |
| count | number | `4` | 子项数量 1~10 |

```json
{"justify": "space-between", "align": "center", "gap": 12, "count": 6}
```

## 5. position-lab — 定位演示

切换 static/relative/absolute/fixed/sticky，滑块或拖动小方块看行为差异。

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| mode | string | `'relative'` | 五种定位任一 |
| top | number | `24` | 初始 top px（0~260） |
| left | number | `24` | 初始 left px（0~260） |

```json
{"mode": "sticky", "top": 8, "left": 12}
```

## 6. css-anim-lab — 动画参数实验

duration/delay/timing-function 滑块+下拉，播放按钮观察过渡曲线。

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| duration | number | `1` | 时长秒（0~3） |
| delay | number | `0` | 延迟秒（0~1.5） |
| timing | string | `'ease'` | linear/ease/ease-in/ease-out/ease-in-out/cubic-bezier(...) |
| target | string | `'translateX(160px)'` | `'translateX(160px)'` / `'scale(1.6)'` / `'rotate(180deg)'` |

```json
{"duration": 1.5, "delay": 0.5, "timing": "cubic-bezier(.68,-0.55,.27,1.55)"}
```

## 7. type-coerce-lab — 类型转换演示

`==` 表达式逐步展示 ToNumber/ToPrimitive 步骤与结果。内置 6 个经典表达式。

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| expressions | array | 内置 6 例 | 整组替换（不是追加） |
| expressions[n].code | string | — | 表达式字符串，如 `'[] == false'` |
| expressions[n].steps | array | — | 字符串数组，每步一句转换说明 |
| expressions[n].result | boolean | — | 最终结果 |

```json
{"expressions":[{"code":"'5' - 3","steps":["减号只做数学运算：ToNumber('5') = 5","5 - 3 = 2"],"result":true}]}
```

## 8. scope-chain-viz — 作用域链查找

嵌套作用域气球图，点「查找」由内向外逐层高亮，命中绿色。

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| chain | array | 全局/outer/inner 三层 | 从外到内**依次**给出（数组第 0 项是最外层） |
| chain[n].name | string | `'第 N 层作用域'` | 层名，如 `'bar() 函数作用域'` |
| chain[n].vars | array | `[]` | 变量声明字符串，如 `'var x = 10'` |
| lookup | string | `'x'` | 默认查找的变量名（页面上可切换） |

```json
{"chain":[{"name":"全局作用域","vars":["var x = 1"]},{"name":"foo() 作用域","vars":["let y = 2"]}],"lookup":"y"}
```

## 9. proto-chain-viz — 原型链查找

沿 `__proto__` 逐环向上找属性，命中/未找到均有结论动画。

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| chain | array | obj → Object.prototype → null | 从实例到 null 依次给出 |
| chain[n].name | string | `'第 N 环'` | 环名 |
| chain[n].props | array | `[]` | 自有属性名字符串数组 |
| lookup | string | `'toString'` | 默认查找的属性名 |

```json
{"chain":[{"name":"cat","props":["meow"]},{"name":"Cat.prototype","props":["purr"]},{"name":"Object.prototype","props":["toString"]}],"lookup":"purr"}
```

## 10. this-binding-viz — this 指向演示

默认/隐式/显式/new 四种调用方式切换，动画显示 this 指向谁。

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| cases | array | 内置 4 种绑定 | 整组替换 |
| cases[n].name | string | — | 绑定方式名 |
| cases[n].code | string | — | 代码片段（换行用 `\n`） |
| cases[n].pointsTo | string | — | this 指向谁（一句话） |
| cases[n].note | string | — | 讲解 |

```json
{"cases":[{"name":"箭头函数","code":"const f = () => this","pointsTo":"定义时外层的 this","note":"箭头函数没有自己的 this"}]}
```

## 11. event-loop-sim — 事件循环模拟器 ★重点

调用栈 + 宏任务队列 + 微任务队列三栏，逐步/自动播放一段"代码"的执行顺序与控制台输出。

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| program | array | 经典 log/setTimeout/then 例子 | 按源码出现顺序列出 |
| program[n].kind | string | — | `'sync'` / `'macro'` / `'micro'` |
| program[n].label | string | — | 该行"代码"的展示文字 |
| program[n].out | string | — | 它执行时控制台打印的内容 |
| speed | number | `1` | 自动播放倍速（≥0.3） |

```json
{"program":[{"kind":"sync","label":"console.log('A')","out":"A"},{"kind":"macro","label":"setTimeout(fn,0)","out":"C"},{"kind":"micro","label":"Promise.then(fn)","out":"B"},{"kind":"sync","label":"console.log('END')","out":"END"}],"speed":1.5}
```

## 12. promise-machine — Promise 状态机

点 resolve/reject 触发 pending→fulfilled/rejected 流转，then 链逐环点亮（reject 时跳到 catch）。

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| chain | array | 2 个 then | 每个 then 的一句话职责 |
| catch | string | `'catch：兜底处理'` | catch 节点文案 |

```json
{"chain":["then：解析 JSON","then：写入页面"],"catch":"catch：请求失败弹提示"}
```

## 13. render-pipeline — 浏览器渲染流水线

6 个阶段节点：首次加载全流程 / 只改颜色（重绘）/ 改尺寸（回流）三场景逐步高亮。

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| stages | array | 6 个内置阶段名 | 必须恰好 6 个字符串，否则整体忽略 |

```json
{}
```

## 14. http-cache-flow — HTTP 缓存决策流程

读者当浏览器：在每个岔路口点选"有缓存/没缓存、新鲜/过期、304/200"，走完强缓存与协商缓存路径。

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| cacheControl | string | `'max-age=31536000'` | 展示用的 Cache-Control 头 |
| etag | string | `'"abc123"'` | 展示用的 ETag 值 |
| steps | array | 内置决策流 | 高级替换：`[{id,title,html,choices:[{label,goto}],end}]` |

```json
{"cacheControl": "max-age=600", "etag": "\"v3-xyz\""}
```

## 15. reactivity-viz — 响应式依赖收集

每个属性可「读取（收集依赖）」「修改（触发更新）」，右侧实时展示依赖仓库。

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| state | object | `{count:0, message:'hello'}` | 2~4 个属性；number 属性修改时 +1，string 属性追加 `!` |

```json
{"state": {"count": 0, "price": 100}}
```

## 16. vd-diff-viz — 虚拟 DOM diff

三个内置场景逐步 patch：同类型复用更新 / 类型不同销毁重建 / 列表 key 精准复用。

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| （无必填） | — | — | 全部内置；config 可整体省略 |

```json
{}
```

## 17. scheduler-viz — 调度与时间切片

任务按优先级进队，在一帧 16.6ms 时间片内执行/让出/续接，时间轴逐段播放。

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| frameMs | number | `16.6` | 一帧时长 ms（8~50） |
| tasks | array | 3 个内置任务 | 任务列表 |
| tasks[n].name | string | — | 任务名 |
| tasks[n].cost | number | `5` | 耗时 ms（大任务才能演示切片，建议有一个 >16.6） |
| tasks[n].priority | number | `1` | 3=紧急 2=普通 1=可推迟 |

```json
{"tasks":[{"name":"输入响应","cost":4,"priority":3},{"name":"渲染长任务","cost":35,"priority":1}]}
```

## 18. bundler-flow — 打包流程

入口 → AST 解析 → 依赖图 → 合并 chunk → 产物，逐步高亮模块依赖图。

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| entry | string | `'main.js'` | 入口模块名（必须在 modules 中） |
| modules | array | main/math/ui/format 四模块 | 依赖图节点 |
| modules[n].name | string | — | 模块文件名 |
| modules[n].deps | array | `[]` | 它 import 的模块名数组 |

```json
{"entry":"app.js","modules":[{"name":"app.js","deps":["router.js"]},{"name":"router.js","deps":[]}]}
```

## 19. layout-unit-lab — rpx/rem/vw 换算实验

拖动屏幕宽度与根字号，手机框与换算表实时更新。

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| designWidth | number | `375` | 设计稿宽度（用于说明 750rpx 体系） |
| viewport | number | `375` | 初始屏幕宽度 px（280~900） |
| rootFontSize | number | `16` | 初始根字号 px（12~24） |

```json
{"designWidth": 750, "rootFontSize": 20}
```

## 20. debounce-throttle-lab — 防抖节流对比

连点按钮，三列（原始/防抖/节流）实时记录触发时间点与次数，真实计时器驱动。

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| debounceWait | number | `800` | 防抖等待 ms（300~2000，页面上可调） |
| throttleInterval | number | `1000` | 节流间隔 ms（300~2000，页面上可调） |

```json
{"debounceWait": 500, "throttleInterval": 800}
```

---

## 附：写法正误对照

```markdown
✅ 正确（行内）：
::anim flex-lab {"count": 6}

✅ 正确（围栏，紧跟、无空行）：
::anim event-loop-sim
```json
{"speed": 1.5}
```

✅ 正确（全部用默认）：
::anim vd-diff-viz

❌ 错误：组件名拼错（box-model-Lab / boxmodel-lab）
❌ 错误：围栏与 ::anim 之间隔了空行
❌ 错误：config 写成数组或字符串（必须是 JSON 对象）
```
