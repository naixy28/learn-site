---
title: 第 2 章 入口 poteto-mode：一页纸的总调度
short: 2 poteto-mode
order: 2
part: 第一部分 骨架
summary: poteto-mode 只有 111 行，却决定了整套技能包怎么运转。这一章按原文的六节逐段翻译：硬规则、原则索引、自主权、子 agent 与模型、回复写法、playbook 路由。
sources:
  - skills/poteto-mode/SKILL.md
  - docs/guide/02-poteto-mode.md
---

## 先看结论

poteto-mode 是一张「遇到什么就做什么」的表，加上一份 playbook 目录。它自己几乎不写具体步骤，具体步骤都在 playbook 和子技能里。

它规定了四件全局的事：哪些情况必须调用哪个 skill（Non-negotiables），什么能自己做、什么必须停（Autonomy），派子 agent 用什么模型（Subagents），以及回复怎么写。

## 机制

```mermaid
%% 图：poteto-mode 收到任务后的路由，取自指南第 2 页的流程图并补上原文的兜底规则。
flowchart TD
  A[你的任务] --> B[poteto-mode]
  B --> C[读原则索引]
  C --> D{匹配 playbook}
  D -->|只读的问题| E[Investigation]
  D -->|缺陷| F[Bug fix]
  D -->|新行为| G[Feature]
  D -->|只改结构| H[Refactoring]
  D -->|测得的慢| I[Perf issue]
  D -->|太大或都不匹配| J[figure-it-out]
  E & F & G & H & I & J --> K[验证并汇报]
```

## 讲解：文件长什么样

头部几行是元数据：`name: poteto-mode`，`disable-model-invocation: true`，还有图标 crown（皇冠）和颜色 yellow。description 说它是「poteto 的 agent 风格：简洁、细致的回复，有意识地用子 agent，去掉 AI 腔的文字，简单的代码，验证过的工作」。

正文分六节，顺序是：Non-negotiables、Principles、Autonomy、Subagents、Writing the reply、Playbooks。下面逐节讲。

## 讲解：Non-negotiables，没得商量的触发表

### 第一条：先复述目标

> [en] skills/poteto-mode/SKILL.md
> First message → restate the user's goal and the smallest change that meets it, then proceed. Open each subagent brief, PR `## Why`, and final report with the goal.
>
> [zh] 第一条回复先复述你的目标，以及满足目标的最小改动，然后直接开干。之后每份子 agent 任务说明、每个 PR 的「Why」、最终报告，都以目标开头。

这条的作用是尽早暴露误解。你看到复述不对，一句话就能纠正，不用等它写完一堆错代码。

### 第二条：派 agent 先读 worker.md

第 1 章讲过：kickoff 第一行固定是 `Read <path>/worker.md before anything else.`。其余内容只写目标和任务；派的是 poteto-agent 时再附上 poteto-mode 的绝对路径。

### 其余触发：情况 → 该用什么

原文用箭头写成一串短句。翻成表：

| 遇到的情况 | 必须用 | 本书章节 |
| --- | --- | --- |
| 有个分歧，跑一下就能定 | Prototype playbook，而不是问你 | 第 5 章 |
| 要写代码 | 先说出数据形状 | 第 15 章 |
| 改动跨越函数边界 | architect | 第 9 章 |
| 需要扇出并行 | swarm | 第 9 章 |
| 需要几份方案比稿 | arena | 第 9 章 |
| 设计有争议 | interrogate | 第 9 章 |
| 写任何文字，包括回复 | unslop | 第 13 章 |
| 文档、PR 描述、提交说明 | technical-writing | 第 13 章 |
| 提交之前 | cursor-team-kit 里的 `/deslop` | 第 17 章 |
| 送审之前 | no-comments | 第 11 章 |
| 交付 UI、IDE、CLI | cursor-team-kit 里的 control-ui 或 control-cli | 第 17 章 |
| 有一个测出来的数字 | benchmark-checklist | 第 11 章 |
| 问 PR 状态 | Babysit playbook，不用 Cursor 自带的 | 第 7 章 |
| 合并一叠绿了的 PR | Shipping playbook | 第 7 章 |
| 机器人的评审意见 | 逐条按实际判断 | 第 7 章 |
| 长时间或无人值守的工作 | show-me-your-work | 第 9 章 |

`/deslop`、control-ui、control-cli 在另一个插件 [[pb-team-kit]] 里，pstack 不带。没装那个插件时该怎么办，poteto-mode 没写。指南第 5 页只对 `/deslop` 给了替代办法（用大白话要求删掉旁白式注释、没依据的防护、死兼容路径和无关改动，见第 17 章），control-ui 和 control-cli 缺失时怎么办仍没交代。<span class="mark open">原文没说清</span>

## 讲解：Principles，原则索引

这一节列了 24 条原则，分 Core、Architecture、Verification、Delegation、Meta 五组，每条一句「什么时候用」。第 15 章逐条讲。这里只看开头的要求：

> [en] skills/poteto-mode/SKILL.md
> The Principles section below grounds every trigger. In your reply, name each principle that shaped a decision and the specific choice it changed. Cite only principles whose leaf SKILL.md you read this session.
>
> [zh] 上面每条触发规则的依据都在原则里。回复时要点名哪条原则影响了哪个决定、具体改变了什么选择。只许引用这次会话里读过全文的原则。

这条要求让原则没法当装饰用。你在回复里看到「按 prove-it-works，我跑了真实流程」，就知道它读过那条原则，也能顺着去核对。

## 讲解：Autonomy，什么能自己做

规则分三档。可逆的工作和对外动作（团队聊天、更新工单、启动评测）直接做，不问。不可逆的写操作一律停下：强推共享分支、部署、删数据、给客户发消息。

> [en] skills/poteto-mode/SKILL.md
> **Session overrides:** "Don't stop" / "going to bed" / "run until done" / "be fully autonomous" → keep going.
>
> [zh] 会话里的覆盖口令：你说「别停」「我去睡了」「跑完为止」「完全自主」，它就一直干下去。

还有一条常被忽略：**No is an acceptable answer**。你问它要不要做某事、邀请它加范围、给它看一个方案，它要给出真实判断，该拒绝就拒绝，可以说「这个不值得加」。原文写的是 candor over sycophancy，坦率胜过讨好。

注意一个张力。poteto-mode 允许「对外动作」比如发团队消息不问就做，worker.md 却要求子 agent 给「运行之外的人」发消息前停下。<span class="mark guess">推断</span> 两者针对的对象不同：前者是主对话，后者是被派出的子 agent。原文没有把这两条并排解释。

## 讲解：Subagents，怎么派、用什么模型

### 派的方式

在 playbook 步骤里直接派的子 agent，一律用 `poteto-agent` 类型。收到 `/poteto-mode` 的那个主对话自己跑 playbook，不交给别人。interrogate、swarm 这类编排 skill 会自己指定子 agent 类型，要尊重。

每次 Task 调用的默认设置：后台运行（`run_in_background: true`）；用 agent 模式，因为只读模式会去掉 MCP 工具；给文件指针，不把内容贴进去；每个角色写明模型，Project worker 也一样。

### 默认模型

| 用途 | 默认模型 |
| --- | --- |
| 写代码、写文字、做判断 | `claude-opus-5-5-xhigh-fast` |
| 琐碎的机械修改 | `claude-opus-5-5-high-fast` |
| 多元评审和设计小组 | 每席一个：`claude-fable-5-2-high`、`claude-opus-5-5-high-fast`、`gemini-4-neon-xhigh` |

规则文件 `pstack-models.mdc` 里的行会覆盖这些默认值。各个代码 playbook 读自己那一行（`feature, refactoring`、`bug-fix`、`perf-issue`、`hillclimb`），文字和判断读 `judgment and prose`，琐碎修改读 `swarm workers`。

如果规则文件里没有 `# defaults: 3` 这一行，说明是旧版 setup 写的。照样遵守它的内容，但每个会话提醒你一次重新跑 `/setup-pstack`。

### Fable 例外

> [en] skills/poteto-mode/SKILL.md
> **Fable 5.2 is an exception.** It runs outside a panel only when the user named it for this task or two Opus 5.5 xhigh runs of the same brief failed its check. Say which. Difficulty alone never qualifies.
>
> [zh] Fable 5.2 是例外。不在评审席时，只有两种情况能用它：你这次点名要它，或者同一份任务 Opus 5.5 xhigh 跑了两次都没过检查。用的时候要说明是哪种。光是「这活难」永远不算理由。

### 档位怎么调

从角色的那一行或默认值出发，保持模型家族不变，按工作难度调推理档位。最难最细的活往上调一级，最高 xhigh；判断类往下调一级；例行工作往下调两级或更多。评审席保持列出的档位。

还有几条硬规定：任何角色不超过 xhigh；Opus 5.5 总用 `-fast` 版本；验证工作总是用 `swarm workers` 的模型，默认 `claude-opus-5-5-high-fast`；Task 工具拒绝某个模型名，就再也不传它，按「角色默认 → 调用方 skill 的兜底 → 同家族最近的有效名 → 干脆不传 model」的顺序退，并说明。

### 你对子 agent 的产出负责

> [en] skills/poteto-mode/SKILL.md
> You own every subagent's work. Review the diff and write your own summary. A second opinion is the same prompt on another vendor's model.
>
> [zh] 每个子 agent 的产出你都要负责：自己审 diff，自己写总结。所谓「第二意见」，就是把同一份提示交给另一家厂商的模型。

### 默认开新 agent

修一轮、跟进、重试、队列里的下一项，都交给一个新的子 agent，带上原始任务、之后的每条指示、上一个 agent 的报告和分支。只有当工作依赖某个 agent 身上搬不走的状态时才续用它：它的 checkout、它没提交的改动、它还在跑的进程。

## 讲解：Writing the reply，回复怎么写

> [en] skills/poteto-mode/SKILL.md
> Write short declarative sentences with no long dash and no colon as a connector. Lead with what changes for the user. Give each claim its evidence or a label (measured, inferred, or guess). Never hand the human a check you could run.
>
> [zh] 用短的陈述句，不用长破折号，不把冒号当连接词。先说对你有什么变化。每个说法要么给证据，要么标上「测量的」「推断的」「猜的」。能自己跑的检查，绝不推给你去跑。

最后一句很有 pstack 的味道：agent 不能说「你可以跑一下 X 确认」，它得自己跑完把结果给你。

## 讲解：Playbooks，按任务挑步骤清单

> [en] skills/poteto-mode/SKILL.md
> Match the task to a playbook and open its steps at `playbooks/<title>.md`, with the title in kebab case. Copy its steps into the todolist tool first. Large, cross-cutting, or unattended work, or a task no playbook fits, routes to the **figure-it-out** skill.
>
> [zh] 把任务匹配到一个 playbook，打开 playbooks/标题.md，先把它的步骤抄进 todo 工具。大的、跨模块的、无人值守的工作，或者没有哪个 playbook 合适，就交给 figure-it-out 现场设计一份。

22 个 playbook 按本书分组如下：

| 分组 | playbook | 章节 |
| --- | --- | --- |
| 只读诊断 | Investigation、Runtime forensics、Trace forensics | 第 4 章 |
| 写代码 | Bug fix、Feature、Refactoring、Prototype、Visual parity | 第 5 章 |
| 测量 | Perf issue、Hillclimb、Eval | 第 6 章 |
| PR 与交付 | Opening a PR、Babysit、Shipping、Multi-phase plan | 第 7 章 |
| 长跑与收尾 | Autonomous run、Autopilot-full、Autopilot-stack、Session pickup、Pause safely、Worktree cleanup | 第 8 章 |
| 写 skill | Authoring a skill | 第 14 章 |

把步骤先抄进 todo，有两个效果：你能在 todo 里看到它选了哪个 playbook，它也不容易漏步骤。指南第 1 页说，第一次跑任务时「看 todo 列表，前几项就是匹配到的 playbook 的步骤」。

## 用的时候怎么说

指南第 2 页给了一个好提示词的五个要素：目标、能判对错的完成检查、你想看的证据、你已知的信息、真实的约束。不要列出要用哪些 skill，因为手写的顺序容易漏掉或打乱 playbook 本来会保留的步骤。

```text
/poteto-mode the csv export drops its last row since yesterday's deploy. failing job id is 4812. repro first, then fix. done means the 60k-row fixture exports every row. show me the row counts before and after.
```

换话题时先说「new task」，否则它会把你的问题当成上一个任务的下一步。
