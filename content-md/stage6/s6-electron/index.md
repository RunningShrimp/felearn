---
id: s6-electron
title: Electron 基础
stage: 6
deps: [s2-security-xss-csrf]
tags: [electron, 桌面端, ipc, 进程]
anchor: 主进程管窗口，预加载开白名单
card_q: Electron 中 preload 脚本的作用？
card_a: 在渲染进程加载页面前运行、拥有受限 Node 能力，通过 contextBridge 向页面暴露安全 API，避免直接开启 nodeIntegration 造成 XSS 提权风险。
related: [s6-hybrid-webview]
---

# Electron 基础

## 小白讲解

你平时用 HTML/CSS/JS 写的页面只能躺在浏览器里跑，怎么做出一个能双击图标、离线运行、还能读写本地文件的桌面软件呢？**Electron** 给出的答案可以浓缩成一句话：**Electron = 浏览器壳 + Node 后端**。它把 Chromium（Chrome 浏览器的开源内核，负责把网页画出来）和 Node.js（让 JS 脱离浏览器、直接在操作系统上运行的技术，能读写文件、发起网络请求）打包进同一个程序。于是你用一套网页技术，就能写出 VS Code、钉钉桌面版这样的跨平台桌面应用。

### 两种进程：一个管家，多个窗口

先解释**进程（process）**：操作系统里一个正在运行的程序实例，每个进程有自己独立的一块内存，彼此不能直接访问。Electron 应用启动时，先出现**唯一的主进程（main process）**——它运行 `package.json` 里 `main` 字段指向的那个 JS 文件，相当于全应用的"大管家"：创建窗口、管理应用菜单和托盘、执行所有需要系统权限的事。主进程每创建一个 `BrowserWindow`（Electron 提供的"窗口"类），就随之诞生一个**渲染进程（renderer process）**：里面跑的正是你熟悉的网页，但它默认**没有任何 Node 权限**，就是个普通浏览器环境。

为什么要分家？两个原因。一是**稳定**：进程之间互不拖累，某个页面崩了，主进程和其他窗口还活着。二是**安全**：页面代码来源复杂，不能让它直接碰操作系统——这正是把"有权限的管家"和"无权限的访客"隔开的意义。

<figure>
  <svg width="100%" viewBox="0 0 620 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Electron 主进程、渲染进程与 IPC 通信示意图">
    <defs>
      <marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
        <path d="M0,0 L6,3 L0,6 Z" fill="#64748b"/>
      </marker>
    </defs>
    <rect x="16" y="36" width="184" height="220" rx="12" fill="#eff6ff" stroke="#3b82f6" stroke-width="2"/>
    <text x="108" y="62" font-size="14" text-anchor="middle" fill="#1d4ed8" font-weight="bold">渲染进程（页面）</text>
    <text x="108" y="84" font-size="12" text-anchor="middle" fill="#334155">HTML / CSS / JS</text>
    <text x="108" y="104" font-size="12" text-anchor="middle" fill="#dc2626">无 Node 权限</text>
    <rect x="36" y="120" width="144" height="120" rx="8" fill="#fff7ed" stroke="#f59e0b" stroke-width="2" stroke-dasharray="5 3"/>
    <text x="108" y="146" font-size="12" text-anchor="middle" fill="#b45309">preload 预加载脚本</text>
    <text x="108" y="168" font-size="11" text-anchor="middle" fill="#92400e">contextBridge 挂白名单 API</text>
    <text x="108" y="188" font-size="11" text-anchor="middle" fill="#92400e">先于页面执行</text>
    <text x="108" y="226" font-size="11" text-anchor="middle" fill="#64748b">每个窗口各一个，可崩可换</text>
    <path d="M 204 116 L 416 116" stroke="#64748b" stroke-width="2" marker-end="url(#arrow)"/>
    <text x="310" y="108" font-size="12" text-anchor="middle" fill="#334155">ipcRenderer.invoke('read-file')</text>
    <path d="M 416 256 L 204 256" stroke="#64748b" stroke-width="2" marker-end="url(#arrow)"/>
    <text x="310" y="248" font-size="12" text-anchor="middle" fill="#334155">处理结果按 Promise 返回</text>
    <rect x="420" y="36" width="184" height="220" rx="12" fill="#f0fdf4" stroke="#16a34a" stroke-width="2"/>
    <text x="512" y="62" font-size="14" text-anchor="middle" fill="#15803d" font-weight="bold">主进程（管家）</text>
    <text x="512" y="84" font-size="12" text-anchor="middle" fill="#334155">全应用唯一，最先启动</text>
    <text x="512" y="106" font-size="12" text-anchor="middle" fill="#15803d">完整 Node 能力：fs / 窗口 / 菜单</text>
    <text x="512" y="128" font-size="12" text-anchor="middle" fill="#475569">ipcMain.handle 接单干活</text>
    <text x="512" y="150" font-size="12" text-anchor="middle" fill="#475569">创建 BrowserWindow 开窗口</text>
    <text x="512" y="172" font-size="12" text-anchor="middle" fill="#475569">危险能力全部留在这里</text>
    <text x="310" y="36" font-size="12" text-anchor="middle" fill="#64748b">IPC：跨进程传消息（内存隔离，只能捎话）</text>
  </svg>
  <figcaption>Electron 进程模型：无权限的渲染进程经 preload 白名单与 IPC，请有权限的主进程代办危险操作。</figcaption>
</figure>

### 预加载脚本：窗口与管家之间的传达室

新的问题来了：页面想用"读文件"这类能力怎么办？最省事的做法是把 Node 权限整个开给页面（把 `nodeIntegration` 设为 `true`），但这是**著名的反模式**：一旦页面被 XSS 攻击（跨站脚本攻击，指攻击者把恶意 JS 注入你的页面执行，阶段 2 的安全页详细讲过）得手，恶意代码就继承了全部 Node 权限，可以删文件、偷数据、装后门。

正确做法是**预加载脚本（preload）**：一段在页面加载**之前**先执行的 JS。它运行在受限环境里，自带一小部分能力，其中最关键的是 `contextBridge`——用它执行 `contextBridge.exposeInMainWorld('electronAPI', { readFile: ... })`，就等于在传达室的窗口上开了一排编号按钮，页面**只能按这几个按钮**，其他什么都够不着。配套的安全开关有三个：`contextIsolation: true`（默认开启，把页面 JS 和 preload 隔离在两个上下文里，防止页面偷改白名单方法）、`nodeIntegration: false`、`sandbox`。一句话总结这张安全网：**权限不发给页面，只发给白名单**。

### IPC：两个进程怎么说话

进程内存隔离，不能直接调用对方函数，只能靠 **IPC（Inter-Process Communication，进程间通信）**捎消息。Electron 里最常用的一对搭子是 `ipcRenderer.invoke('频道名', 参数)`（渲染进程发出请求）和 `ipcMain.handle('频道名', 处理函数)`（主进程接单处理并把结果返回，以 Promise 形式送回页面）。于是整条链路是：页面点按钮 → 调 preload 暴露的白名单方法 → IPC 到主进程 → 主进程用 Node 干活 → 结果原路带回。权限的边界始终清晰：**页面无权限，主进程有权限，preload 是两者之间唯一合法的传话口**。

### 常见误区与排查

- **误区一：为省事开 `nodeIntegration`。** 等于把家门钥匙塞给所有网页代码，安全评审一票否决。
- **误区二：把重活全塞进主进程。** 主进程还负责窗口生命周期，被大计算堵住会让整个应用发闷；耗时任务应另开子进程处理。
- **误区三：以为 preload 里为所欲为。** 新版默认开启 sandbox 后，preload 也只能用 `ipcRenderer`、`contextBridge` 等少数模块——它本来就是"受限传达室"，不是后门。

## 生活类比

**类比一：酒店客房与前台。** 渲染进程是客房：客人（网页代码）住得舒服，但房间互相独立，一间漏水不影响别栋楼（进程隔离带来稳定）；主进程是前台兼工程部：握着万能钥匙和总电闸，客人不能自己进去乱动（页面无 Node 权限）；preload 是客房电话机上预设的几个快捷键——只能打给前台、客房服务这几个白名单号码，打不了外线（contextBridge 只暴露有限方法）；IPC 就是打电话：你说"帮我取一下 3 号柜的包裹"（invoke），前台办完送回来（handle 返回结果）。

**类比二：公司访客登记。** 外部合作方（页面代码）想进机房拿一份资料，按规定不能自己刷开门禁（不给 Node 权限），只能在前台（preload）登记并从有限的接待项目里选一项；前台把申请单递给 IT 管理员（主进程），管理员进机房取了资料再交回访客手里。哪怕访客名单里混进来一个坏人（XSS 注入），他手里也只有一张"参观大厅"的通行证，而不是机房钥匙——这就是白名单思路的价值。

## 交互动画

下面这台步骤播放器把一次完整的"页面请求读文件"走了一遍：点「下一步」，按顺序观察主进程启动 → 创建窗口 → preload 抢先挂白名单 → 页面发 IPC 请求 → 主进程干活回信；重点看每一步里"谁有权限、谁没权限"。看完点「重播」，试着不看提示回答：页面为什么始终碰不到 Node？

::anim steps-player
```json
{"steps":[{"title":"① 主进程启动","html":"应用启动，先运行 <code>package.json</code> 里 <code>main</code> 字段指向的脚本——<b>主进程</b>登场，手握完整 Node 能力","note":"全应用只有这一个主进程"},{"title":"② 创建窗口","html":"主进程 <code>new BrowserWindow()</code> 创建窗口，每个窗口对应一个独立的<b>渲染进程</b>，里面跑的就是普通网页","note":"渲染进程默认没有任何 Node 权限"},{"title":"③ preload 抢先执行","html":"页面加载之前，<b>预加载脚本</b>先跑：用 <code>contextBridge.exposeInMainWorld('electronAPI', {...})</code> 把挑选过的几个方法挂到 window 上","note":"配置 contextIsolation: true，页面改不了这些白名单方法"},{"title":"④ 页面发起请求","html":"用户点按钮，页面调用 <code>window.electronAPI.readFile('笔记.txt')</code>，内部走 <code>ipcRenderer.invoke('read-file')</code> 向主进程捎话","note":"页面自己依然碰不到文件系统"},{"title":"⑤ 主进程干活回信","html":"主进程 <code>ipcMain.handle('read-file')</code> 接单，用 <code>fs</code> 读出文件，结果以 Promise 原路返回页面","note":"危险能力全部留在主进程，权限边界清晰"}]}
```

## 动手检验

学完就练：三道小题检验你是不是真的搞清了进程分工、preload 白名单和 IPC 链路（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：[XSS/CSRF 安全基础](#/t/s2-security-xss-csrf) —— 先知道"页面里的恶意脚本能干什么"，才能真正理解为什么绝不能把 Node 权限直接开给渲染进程。
- **后置知识**：[Hybrid 与 WebView 通信](#/t/s6-hybrid-webview) —— 学完本页你会发现：WebView 里的 JSBridge 与 Electron 的 IPC 是同一类"页面与容器通话"的设计，只是宿主从桌面换到了手机。
- **横向联系**（跨阶段）：[Vite 原理与配置](#/t/s4-vite) —— electron-vite 等脚手架复用 Vite 同时构建主进程与渲染进程两套代码，一套工程化体系服务双端。

## 记忆锚点

> 🧠 **口诀**：主进程管窗口，预加载开白名单
>
> 🃏 **复习卡片**
> **问**：Electron 中 preload 脚本的作用？
> **答**：在渲染进程加载页面前运行、拥有受限 Node 能力，通过 contextBridge 向页面暴露安全 API，避免直接开启 nodeIntegration 造成 XSS 提权风险。
