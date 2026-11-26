---
title: 第 10 章 子技能（二）弄懂代码和上下文：how、why、teach、recall
short: 10 理解与回忆
order: 10
part: 第三部分 子技能
summary: 四个帮你和 agent「先弄懂再动手」的 skill。how 讲代码现在怎么运作，why 从提交和讨论里查为什么这么做，teach 把两者揉成一段讲给人听的话，recall 从聊天记录和团队记录里重建你最近的工作上下文。
sources:
  - skills/how/SKILL.md
  - skills/why/SKILL.md
  - skills/teach/SKILL.md
  - skills/recall/SKILL.md
---

## 先看结论

how 读代码，why 读历史记录，teach 站在两者之上讲给人听。recall 和它们不同：它不看代码，看的是你自己的聊天记录和团队的共享记录，回答「我上次做到哪了」。

poteto-help 的一句话区分：how 解释代码做什么，why 解释原因，teach 跑其中一个或两个，再把结果讲清楚。

## how：代码现在怎么运作

| 项 | 内容 |
| --- | --- |
| 做什么 | 探索代码库，回答「X 怎么工作」，以及「这东西该放哪、哪个包负责、是不是这一层」 |
| 什么时候用 | 改代码之前的走读、架构和运行流程、上手时建立心智模型 |
| 输出 | 子 agent 写的架构解释，主 agent 只做轻微编辑 |
| 连到 | 动机问题用 why；teach 会调用它 |

两步。第一步：派一个 `generalPurpose`、只读的子 agent，一次完成探索和解释。范围不清时先说出自己的理解再去探索，你可以纠正。

> [en] skills/how/SKILL.md
> You are writing an architectural explanation for a senior engineer. Explore the codebase and write an explanation that a senior engineer unfamiliar with this area could read and walk away with a solid mental model.
>
> [zh] 这是交给子 agent 的原话：你在为一位资深工程师写架构解释。探索代码库，写出一份不熟悉这块的资深工程师读完就能建立扎实心智模型的说明，让他有信心开始在这里干活。

第二步：把子 agent 的输出呈现出来。可以为清晰或补上下文做轻微编辑，不许大改。

## why：从记录里查原因

| 项 | 内容 |
| --- | --- |
| 做什么 | 回答「为什么这样」「为什么选 Y」，设计理由、回归、事故复盘、有数据支撑的阈值 |
| 输出 | 带引用的结论，区分作者原话和推断 |
| 连到 | Investigation、Bug fix、Comment Sicko 都会用到它 |

全文一段：

> [en] skills/why/SKILL.md
> Answer from the record, not the code: read the commits and PR discussions that introduced the target and each later change, and other sources if the trail is thin. Cite what the authors wrote, mark your own inferences as inferences, and say what the record does not answer.
>
> [zh] 从记录回答，不从代码回答：读引入这段代码的提交和 PR 讨论，以及之后每次修改；记录太少再找别的来源。引用作者写下的话，把自己的推断标成推断，并说清记录回答不了什么。

这里的关键区分是「记录」和「代码」。代码只能告诉你现在是什么样，为什么这样要看当时的人怎么说。

## teach：讲到你真的懂

| 项 | 内容 |
| --- | --- |
| 做什么 | 把一块工作讲清楚：是什么、怎么运作、为什么这么建，目标是你懂，不是改东西 |
| 什么时候用 | 「教我这个」「帮我真正理解 X」「给我讲讲这个改动或子系统」 |
| 输出 | 讲解本身，不是「我做了什么」的报告 |
| 连到 | 内部并行调用 how 和 why；写作过 unslop |

### 五条做法

1. **先决定你该带走哪几点。** 根据你为什么问（要改它、要审它、在调试、刚接触）和你已经知道什么来选，从对话里读，不靠考你。你明显知道的跳过。
2. **让 how 和 why 干活，别重做。** 自己先读代码定方向，再并行跑 how 和 why，合并结果。小改动可能只要一个。
3. **从朴素的定义开始。** 先用资深工程师会说出口的话说它是什么、通用名叫什么，再接到眼前的例子，然后才是怎么运作、深层原因、边界情况。先给最小的完整答案，一两句话，然后停。你问再加层次。不许打印「核心要点」「TL;DR」这类框架标签。
4. **保持对话，不是讲座也不是表演。** 主动提出可以深入或换话题，跟着你走。不出题，不让你复述，不说「这里是难点」。该停顿的时候直接停，让你回应。
5. **边画边讲，一张图加一块。** 三个以上部件的东西，不许一张图画全。画一个系列，每张重画上一张再加一块，让你看着系统组装起来。空间类的概念（布局、重叠、滚动位置、前后对比）用图像生成工具画成白板马克笔风格，标签要短。

最后一点很特别：why 的置信度用语要原样保留。teach 可以自由改写措辞，但 why 说的「可能」「记录里没写」是发现，不是文风。

> [en] skills/teach/SKILL.md
> This is the target density: "Virtualization runs in two parts, one for rendering and one for loading from disk. When an item scrolls out past the buffer, both its DOM node and its in-memory data are evicted."
>
> [zh] 原文给的目标密度示范：「虚拟化分两部分，一部分管渲染，一部分管从磁盘加载。一个条目滚出缓冲区后，它的 DOM 节点和内存里的数据都会被清掉。」直接说机制，不用比喻，不预告。

## recall：重建「我上次做到哪」

| 项 | 内容 |
| --- | --- |
| 做什么 | 从你的聊天记录、现场状态和团队共享记录里重建最近的工作上下文，交回一份紧凑的现状简报 |
| 什么时候用 | 「回忆我在 X 上的工作」「我最近在忙什么」「我停在哪了」，开始或恢复工作之前 |
| 输出 | 胶囊摘要、各线索状态、反复出现的问题、下一步 |
| 不是 | 恢复某一个具体对话是 Session pickup；把习惯沉淀成 skill 是 automate-me |

### 两份记录

> [en] skills/recall/SKILL.md
> Your own chat history holds what you did and decided. The shared record holds everything that happened around the same code under other names: the symptoms users keep reporting, the fixes that shipped and got reverted, the errors still firing in prod.
>
> [zh] 你自己的聊天记录装着你做了什么、定了什么。共享记录（[[pb-shared-record]]）装着同一块代码在别的名义下发生的一切：用户反复报告的症状，上线后又被撤回的修复，生产环境里还在报的错。

对话记录在 `~/.cursor/projects/<slug>/agent-transcripts/<uuid>/<uuid>.jsonl`，一行一条消息。

### 六步

1. **分类再路由。** 恢复一个具体对话转 Session pickup；沉淀习惯转 automate-me。你已经给了完整的现状（路径、分支、改动）就直接用，跳过挖掘。
2. **先锁定范围再搜。** 「最近」默认是过去 7 天；话题有名字就锁话题；工作区默认当前这个，没被要求绝不读别的项目。把范围复述给你。绝不悄悄把「全部」变成「最近 N 条」。
3. **扇出挖聊天记录。** 用快而便宜的模型并行派子 agent，各负责一片。要求按真实修改时间（`ls -t`）排，不按 UUID；先 grep 话题再只读匹配的对话和相关段落；跳过当前对话和明显的噪音（子 agent、评测、测试对话）。每个对话交回同一结构：话题、你的目标、决定、未决线索、遇到的困难和纠正、产物（PR、工单、分支），都带 UUID。
4. **扫共享记录。** 话题涉及功能、文件、子系统、bug 时，这是默认动作，不是可选。每个来源派一个调查子 agent（用 agent 模式，因为只读模式没有 MCP），问「现在什么状态、试过什么没成、用户还在报什么」。空结果也是发现。
5. **对照现场核实。** 挖出来的 PR、分支、工单用 `git` 和 `gh` 查当前状态。
6. **按格式写简报。**

### 输出格式

- **胶囊**：最多 5 条，这块工作是什么、整体在哪。
- **线索**：每条一行，前缀只能是这几种状态之一：`[merged #N]`、`[open PR #N]`、`[in flight <分支>]`、`[verified, uncommitted]`、`[reverted #N]`、`[planned, not started]`。没标签的就是没做完，必须标。
- **问题**：最多 5 条反复出现的，包括用户一直报的症状和上线又撤回的修复，好让下次从上次失败的地方开始。
- **下一步**：唯一一个最有用的具体动作。
