---
id: s4-git
title: Git 工作流
stage: 4
deps: []
tags: [git, 分支, rebase, 工作流]
anchor: rebase 线性美，merge 保真实
card_q: merge 与 rebase 的区别与选用？
card_a: merge 保留分叉历史产生合并提交，安全但历史交错；rebase 把提交搬到目标分支顶部形成线性历史，整洁但改写了提交；公共分支禁止 rebase 以免打乱协作者。
related: [s7-unit-test]
---

# Git 工作流

## 小白讲解

想象五个人同时改一份Word文档，用微信互相传文件：`方案-最终版.docx`、`方案-最终版2-真的最终.docx`……必然有人覆盖别人的修改。写代码更是如此。**Git** 就是一个**分布式版本控制系统**：它给项目拍一张张"快照"（叫**提交 / commit**），每一张快照可以随时回退；每个成员在本地都有完整的仓库副本，离线也能记录历史，再与团队的"总仓库"（远程仓库，如 GitHub 上的仓库）同步。

### 第一次提交：工作区、暂存区与仓库

Git 内部有三层"货架"，理解它们是理解一切命令的前提：

- **工作区**：你眼前正在编辑的文件夹，改动还没被 Git 记录。
- **暂存区（staging area）**：改动被"选中待提交"的中转站——像购物车，你挑哪些改动进下一次快照。
- **本地仓库**：`git commit` 后快照正式入库存档，带一个不可篡改的唯一编号，**只存在于你的电脑上**。

于是第一次提交的完整动线是三步：

```bash
git status                    # 查看哪些文件被改了、哪些在暂存区
git add index.html style.css  # 把选中的改动放进暂存区（购物车）
git commit -m "feat: 新增首页结构"  # 把暂存区内容打包成一次提交（只存在本地）
```

新手最常见的困惑就在这："我改了文件直接 commit，为什么提交是空的？"——因为 **commit 只打包暂存区里的内容**，忘了 `git add`，购物车是空的。

<figure>
  <svg width="100%" viewBox="0 0 560 170" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Git 三区与远程仓库流转示意">
    <defs>
      <marker id="arrow-git" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b"/>
      </marker>
    </defs>
    <rect x="16" y="56" width="110" height="56" rx="10" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.8"/>
    <text x="71" y="80" font-size="13" text-anchor="middle" fill="#854d0e" font-weight="bold">工作区</text>
    <text x="71" y="98" font-size="10" text-anchor="middle" fill="#a16207">你正在编辑的文件</text>
    <rect x="170" y="56" width="110" height="56" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="1.8"/>
    <text x="225" y="80" font-size="13" text-anchor="middle" fill="#1e40af" font-weight="bold">暂存区</text>
    <text x="225" y="98" font-size="10" text-anchor="middle" fill="#3b82f6">下次提交的购物车</text>
    <rect x="324" y="56" width="110" height="56" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="1.8"/>
    <text x="379" y="80" font-size="13" text-anchor="middle" fill="#166534" font-weight="bold">本地仓库</text>
    <text x="379" y="98" font-size="10" text-anchor="middle" fill="#16a34a">commit 后的快照链</text>
    <rect x="470" y="56" width="76" height="56" rx="10" fill="#f3e8ff" stroke="#9333ea" stroke-width="1.8"/>
    <text x="508" y="80" font-size="13" text-anchor="middle" fill="#6b21a8" font-weight="bold">远程仓库</text>
    <text x="508" y="98" font-size="10" text-anchor="middle" fill="#a855f7">GitHub 等总仓库</text>
    <line x1="126" y1="76" x2="166" y2="76" stroke="#64748b" stroke-width="1.6" marker-end="url(#arrow-git)"/>
    <text x="146" y="66" font-size="11" text-anchor="middle" fill="#475569">git add</text>
    <line x1="280" y1="76" x2="320" y2="76" stroke="#64748b" stroke-width="1.6" marker-end="url(#arrow-git)"/>
    <text x="300" y="66" font-size="11" text-anchor="middle" fill="#475569">git commit</text>
    <line x1="434" y1="76" x2="466" y2="76" stroke="#64748b" stroke-width="1.6" marker-end="url(#arrow-git)"/>
    <text x="450" y="66" font-size="11" text-anchor="middle" fill="#475569">git push</text>
    <line x1="470" y1="126" x2="390" y2="126" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="5 4" marker-end="url(#arrow-git)"/>
    <text x="430" y="146" font-size="11" text-anchor="middle" fill="#64748b">git pull：拉取并合并同事的提交</text>
  </svg>
  <figcaption>改动流转：工作区 --git add--> 暂存区 --git commit--> 本地仓库 --git push--> 远程仓库；git pull 反向拉取同事的提交。</figcaption>
</figure>

### 分支：给主线开一个平行世界

**分支（branch）**本质上只是一个"指向某次提交、可以移动的标签"。默认分支（通常叫 `main` 或 `master`）存放随时可交付的稳定代码。开发新功能时，从最新主线分出一条自己的分支：

```bash
git switch -c feat-search   # 创建并切换到新分支 feat-search（-c 表示 create）
```

在新分支上随便折腾都不会弄脏主干；写完后把分支"合体"回主线。团队里每个人、每个功能各占一条分支，互不干扰地并行开发——这就是分支的核心价值。

### 同步与协作：push、pull 与 Pull Request

远程仓库是团队的"总服务器"。`git push` 把你本地的提交上传；`git pull` 把同事的提交拉下来合并进本地。团队协作的标准动线（第一次协作照着走）：

1. `git pull` 拉最新主干 → 2. 开功能分支 → 3. 写代码、`git add` + `git commit`（小步多次）→ 4. `git push` 分支到远程 → 5. 在 GitHub 上发起 **Pull Request（PR，合并请求）**，请同事审查代码 → 6. 审查通过后合并进主干 → 7. 删掉功能分支。

### 合并：merge、冲突与 rebase

**merge（合并）**把两条分支的历史汇成一条，产生一个"合并提交"：它**忠实保留**分叉的事实，安全可靠。但如果两个人改了**同一行**代码，Git 无法替你做主，会报**冲突（conflict）**，文件里出现标记：

```
<<<<<<< HEAD
你写的版本
=======
同事写的版本
>>>>>>> feat-search
```

你需要人工决定保留谁（或融合两者），然后 `git add` 冲突文件并提交，冲突即解决。

**rebase（变基）**是另一种合并思路：把你分支上的提交"摘下来"，重新搬到目标分支最新提交的**后面**，历史变成一条直线，干净好看。但代价是**改写了提交**——同样的改动拿到了新的编号。本页口诀由此而来：**rebase 线性美，merge 保真实**。铁律：**已经被 push、别人可能已经拉取的公共分支，绝不要 rebase**，否则队友的历史会错乱；rebase 只用于整理自己还没分享出去的本地提交。

### 常见误区

- **误区一："commit 了同事就能看到"。** 不能。commit 只进本地仓库，必须 push 才上传。
- **误区二："改错了就删文件重来"。** Git 的价值正是可回退：`git restore` 撤销工作区改动，`git revert` 生成一条"反向提交"安全撤销已推送的提交，各有分工。
- **误区三："rebase 随便用，历史越直线越好"。** 对公共分支 rebase + 强推是团队大忌，宁可历史交错，也不能改写协作者依赖的提交。

## 生活类比

**类比一：论文的装订存档流程。** 工作区 = 你摊在桌上的**草稿纸**，随便涂改；`git add` = 把定稿章节放进**待装订托盘**（暂存区），你可以挑着放；`git commit` = 托盘内容**装订成册、盖章编号**入库，这一册永不改变、随时可查；`git push` = 把新册子**寄给学校图书馆**（远程仓库）供全班借阅；`git pull` = 去图书馆把同学新交的册子**复印带回家**。

**类比二：影视剧的双版本与誊写。** 开分支 = 从主线剧情某一集**分叉拍摄一个平行结局**，主线照常播出不受影响；merge = 拍完后把两条线**剪成一部"两条时间线"的合集**，分叉的痕迹都保留（历史真实）；rebase = 把你的支线剧情**重新誊写**成"从最新主线直接延续下来的样子"，成片看起来一气呵成（线性美），但原始拍摄素材被替换了——如果同事手里还存着旧素材（已拉取的旧提交），对不上号就乱套了。

## 交互动画

下面这个步骤播放器按"初学者第一次团队协作"的完整动线展开：从拿到仓库、暂存、提交，到开分支开发，最后 push 并通过 PR 合入主干。请点"下一步"逐步走一遍，每一步都留意"这一步作用在哪个货架（工作区/暂存区/本地/远程）"——把动线记熟，你就敢在真实项目里动手了。

::anim steps-player
```json
{"steps":[{"title":"第 1 步：clone 拿到仓库","html":"<code>git clone 仓库地址</code> 把远程仓库完整复制到本地，连同全部历史","note":"此后你拥有一份可以离线工作的完整副本"},{"title":"第 2 步：改动入购物车","html":"编辑文件后 <code>git status</code> 查看改动，<code>git add 文件名</code> 把选中改动放进暂存区","note":"commit 只打包暂存区内容，别忘了 add"},{"title":"第 3 步：commit 打快照","html":"<code>git commit -m \"feat: 新增搜索框\"</code> 生成一次不可变的提交","note":"快照只存在本地，同事还看不到"},{"title":"第 4 步：开分支开发","html":"<code>git switch -c feat-search</code> 从最新主干切出功能分支，在新分支上继续开发","note":"分支只是指向提交的可移动标签，不弄脏主干"},{"title":"第 5 步：push 与 PR 合入","html":"<code>git push</code> 上传分支，在平台上发起 Pull Request，同事 review 后 merge 进主干","note":"merge 保留分叉历史；自己的私有提交可用 rebase 整理成线性"}]}
```

## 动手检验

学完就练：三区流转、公共分支禁忌与第一次协作的完整动线，三道小题检验你是否真的走通了（答错没关系，每道题都有逐项解析）。

::quiz

## 知识联系

- **前置知识**：无强制前置——Git 管理的对象就是文件夹里的文件，零基础可直接上手；若已学过 [ES6+ 核心新特性](#/t/s1-js-es6)，对"代码是怎么被写出来"有体感后，学版本管理会更有代入感。
- **后置知识**：[前端单元测试](#/t/s7-unit-test) —— 会用分支协作后，把 lint 与测试挂进提交钩子和 CI，才能形成"不合格代码合不进主干"的质量门禁。
- **横向联系**（跨阶段）：[工程化与浏览器高频面试题精讲](#/t/s8-interview-engineering) —— merge 与 rebase 的取舍、分支模型是工程化面试的高频题，本页的选用原则直接对应那里的答题框架。

## 记忆锚点

> 🧠 **口诀**：rebase 线性美，merge 保真实
>
> 🃏 **复习卡片**
> **问**：merge 与 rebase 的区别与选用？
> **答**：merge 保留分叉历史产生合并提交，安全但历史交错；rebase 把提交搬到目标分支顶部形成线性历史，整洁但改写了提交；公共分支禁止 rebase 以免打乱协作者。
