---
title: 前言：pstack 是什么，这本书怎么读
short: 前言
order: 0
part: 开篇
summary: pstack 是 poteto（Lauren Tan）把自己每天用的 agent 工作法写成的 Cursor 插件。这一章说清它装了什么、作者想解决什么问题，以及这本书的分章和读法。
sources:
  - README.md
  - .cursor-plugin/plugin.json
  - docs/guide/README.md
---

> 来源：cursor/plugins 仓库 main 分支的 `pstack/` 目录，版本 0.15.48，2026-11-26（东京时间）的快照。本机插件缓存和公开仓库逐字一致。
> 全书的说法都来自原文文件。我自己的归纳会标 <span class="mark guess">推断</span>，原文说得不清楚的地方标 <span class="mark open">原文没说清</span>。

## 一句话说清 pstack

pstack 是一个 Cursor 插件，作者是 poteto，本名 Lauren Tan，React 核心团队成员，在 Cursor 工作。它不是一个功能，而是一整套「让 agent 像严谨的工程师一样干活」的说明书。

装上之后你会得到 59 个 skill、2 个子 agent 定义、一本 10 页的英文指南，外加一个默认不启用的自动化包。日常只需要记住一个入口：`/poteto-mode`。

> [en] README.md
> there's a growing sense that ai writes too much slop code. i agree. i don't want to ship like a team of twenty slop artists. throughput without quality is not a goal i aspire to. if you want to go fast, go deep first.
>
> [zh] 作者的出发点：大家都觉得 AI 写了太多「凑数代码」（slop），作者也同意。作者不追求产量，追求的是「想快，先深」：先把一件事做扎实，才敢放手并行。

> [en] README.md
> pstack gives you fearless parallelism. when you can go deep on one agent and trust it to write good, verifiable code, you can truly parallelize with confidence.
>
> [zh] 这是第二个卖点。只有当你相信单个 agent 交回来的东西是验证过的，你才敢同时开好几个 agent。所以整套技能的重心都在「验证」和「留证据」上。

## 装了什么

按 `.cursor-plugin/plugin.json`，插件只向 Cursor 声明两个目录：`skills/` 和 `agents/`。其余的指南、脚本和自动化包都是随包带的文件。

| 类别 | 数量 | 在哪 | 本书哪章讲 |
| --- | --- | --- | --- |
| 入口 skill poteto-mode | 1 | `skills/poteto-mode/` | 第 2 章 |
| playbook（步骤清单） | 22 | `skills/poteto-mode/playbooks/` | 第 4 到 8 章 |
| 其他功能 skill | 34 | `skills/<名字>/` | 第 9 到 14 章、第 16 章 |
| 原则 skill | 24 | `skills/principle-*/` | 第 15 章 |
| 子 agent 定义 | 2 | `agents/` | 第 3 章 |
| 指南 | 10 页 | `docs/guide/` | 各章引用 |
| benny 自动化包 | 1 套 | `automations/benny/` | 第 17 章 |

59 个 skill 等于 1 个入口、34 个功能 skill 和 24 个原则。playbook 不算 skill，下一章会讲为什么。

## 这本书按什么顺序排

书的结构照搬 pstack 自己的层次：先是入口怎么把别的文件拉进来，再是入口挑选的 playbook，然后是 playbook 步骤里点名调用的子技能，最后是所有决定背后的原则和模型配置。

```mermaid
%% 图：全书的分章顺序，就是一次 /poteto-mode 运行从外到里会碰到的文件顺序。
flowchart LR
  A[第 1 章 加载机制] --> B[第 2 章 poteto-mode]
  B --> C[第 3 章 子 agent]
  B --> D[第 4-8 章 playbook]
  D --> E[第 9-14 章 子技能]
  E --> F[第 15 章 原则]
  F --> G[第 16 章 模型配置]
```

每讲一个 skill，都回答五件事：它做什么，什么时候用，具体分几步，输入输出是什么，和谁连在一起。关键句先给英文原文，再给中文。页面顶上的「对照方式」可以切成只看中文。

## 黑话怎么处理

pstack 的英文很短，满是自造词：operator、kickoff、babysit、graft、meat、MUST KILL、ceiling……第一次出现时我会在句子里把意思讲完，之后用带下划线的词，点开就能复习，比如 [[pb-operator]] 和 [[pb-playbook]]。全部词条在最后的「黑话词表」附录里，按英文字母排，标了出现在哪章。

模型名照抄原文，比如 `claude-opus-5-5-xhigh-fast`、`gemini-4-neon-xhigh`。这些是 Cursor 里的模型标识，本书不评价模型本身。

## 怎么读

想知道「它到底怎么跑起来的」，按顺序读第 1 到 3 章，这是全书的骨架。想查某个命令，直接从左边目录跳到对应章节。读完一章，章节页底部有上一章和下一章。

本机会记住每章读到哪里，目录页会显示进度。这只存在这台浏览器里。
