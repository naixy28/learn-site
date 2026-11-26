---
title: 第 6 章 Playbook（三）用数字说话：Perf issue、Hillclimb、Eval
short: 6 测量
order: 6
part: 第二部分 22 个 playbook
summary: 三个以测量为核心的 playbook。Perf issue 修一次测出来的慢；Hillclimb 围绕一个指标反复实验、一次一改、不进步就撤；Eval 用盲测检验一个 skill 或提示的改动到底有没有用。
sources:
  - skills/poteto-mode/playbooks/perf-issue.md
  - skills/poteto-mode/playbooks/hillclimb.md
  - skills/poteto-mode/playbooks/eval.md
---

## 先看结论

三份 playbook 的共同点是：数字说了算，读代码不算。Perf issue 和 Hillclimb 都要先有 [[pb-baseline]]，每个数字都过 benchmark-checklist。Eval 的重点是盲测，候选不能知道自己在被评测。

Perf issue 是一次性修复；同一个指标要持续往上推，就用 Hillclimb。

## Perf issue：一次测得的慢

### 一张卡片看懂

| 项 | 内容 |
| --- | --- |
| 做什么 | 追踪一个测出来的慢，对照基线把它改快 |
| 主 agent 负责 | 测量的来龙去脉。每个修复都绑定一次测量 |
| 输出 | 基线数字、修复后数字、差值、证据文件路径 |
| 连到 | control skill、benchmark-checklist、architect；持续优化转 Hillclimb |

### 六步

1. 用 control skill 抓一份基线 trace。基线和之后的每个数字都用 benchmark-checklist 审一遍。
2. 追踪代码，为假设打底。没跑过就不许宣称「这是性能上限」。按下面的口诀从便宜到贵试。
3. 根据 trace 计划修复，跨函数边界就先 architect。实现交给子 agent，审 diff，再抓一份修复后的 trace。每次尝试验证后再试下一个。
4. 解析并对比两份文件（比如 JSON 倒进 sqlite 再 diff）。不确定或在错的界面上测的，不算通过。
5. PR 里引用测量结果。
6. 跑 Opening a PR。

### 七句性能口诀

原文第 2 步列了七条 [[pb-mantras]]，从最便宜的开始，前面某条已经达标就停：

| 原文 | 意思 |
| --- | --- |
| Don't do it. | 不做。结果没人用的工作直接停掉，别去优化它 |
| Do it, but don't do it again. | 做，但别重复做 |
| Do it less. | 少做 |
| Do it later. | 晚点做 |
| Do it when they're not looking. | 趁用户不注意的时候做 |
| Do it concurrently. | 并发做 |
| Do it cheaper. | 做得更便宜 |

注意顺序：「做得更便宜」排在最后。先问能不能不做，再问能不能少做，最后才去优化代码本身。

## Hillclimb：一次一改，不进步就撤

### 一张卡片看懂

| 项 | 内容 |
| --- | --- |
| 做什么 | 围绕一个可测量的指标，对着目标持续科学改进 |
| 主 agent 负责 | 指标和实验的诚实。监督、审查，把尝试交给子 agent |
| 输出 | 指标和目标、基线到最终值和百分比、迭代次数（保留对撤回）、每个保留的修复一行、decision.tsv 路径、如果继续会试的下一个点子 |
| 连到 | benchmark-checklist、show-me-your-work、build-the-lever 等原则 |

> [en] skills/poteto-mode/playbooks/hillclimb.md
> Core discipline: one change, one measurement, keep or revert. Never stack untested changes, and never claim a win from code inspection.
>
> [zh] 核心纪律：一个改动，一次测量，要么保留要么撤回。不许把没测过的改动叠在一起，也不许靠读代码宣称赢了。

### 八步

1. **先打底再定指标。** 追踪目标代码，说出能影响结果的真实负载维度（数据量、历史、状态、并发），挑一个能复现你抱怨的场景。复现不出来就先修复现，别爬坡。然后定一个指标、什么方向算更好，以及一个可检查的停止条件。停止条件要把「目标」和「最少尝试次数」配对，免得早期一次运气好就收工，比如「比基线好至少 50%，并且至少迭代 10 次」。
2. **搭测量工具，证明它灵敏，然后冻结**（build-the-lever 原则）。跑几种对比鲜明的真实负载，确认目标场景能复现症状、简单场景能区分开。区分不开就改负载或指标。冻结前用 benchmark-checklist 审一遍，并让它打印错误数和完成的工作量。冻结后，一条可重复的命令就能输出指标，采样足够多以压过噪声（取 N 次中位数，不是单次）。改动前记录基线和回归测试的一次全绿。
3. **开决策日志**（show-me-your-work）：一个 `decision.tsv`，每次尝试一行，列是编号、假设、改动、之前、之后、差值、测试、结论（保留或撤回）、备注。每次尝试前先读它。放在仓库外（gitignore）。
4. **每个假设都要基于第 1 步的架构理解**，说出具体机制，比如「把 X 移出启动路径，因为它阻塞首次绘制」，而不是「试试加个缓存」。性能指标按 Perf issue 的口诀顺序排假设，只借顺序，不借那里的停止规则。
5. **循环，每轮一个假设：** 交给子 agent 改，范围要紧；用冻结的工具测前后，跑回归测试；指标越过噪声且测试保持绿才接受，否则完整撤回；每个接受的修复一个提交，只 `git add` 改过的文件，绝不用 `-A`；无论保留还是撤回都记一行。几个独立假设可以各开一个 worktree 并行。
6. **推过第一个平台期**（[[pb-plateau]]）。停滞了、连续几次被拒，就换类别、组合几个差一点的、重读源码、或试更激进的。正确性和简洁优先于数字：破坏行为的胜利要撤回，保持数字不变的简化要保留。
7. **停止**：满足停止条件，或者剩下的点子边际收益不值成本。不许放宽条件来达标；还有便宜的没试过就不许收工；卡住了就说出来，别空转。
8. 跑 Opening a PR，接受的提交按落地顺序叠放。

## Eval：盲测一个 skill 或提示的改动

### 一张卡片看懂

| 项 | 内容 |
| --- | --- |
| 做什么 | 测一个 skill 或提示的改动会怎样影响 agent 行为，盲测 |
| 主 agent 负责 | 实验设计。计划、设盲、运行、综合 |
| 输出 | 被测的变体、评分表、每个候选的笔记、评委结论、你的综合判断、是否推广这个变体的建议 |
| 连到 | arena 的 Phase B（扇出）和 Phase C（交叉评委） |

### 盲测的七条硬规定

| 原文要点 | 大白话 |
| --- | --- |
| No `eval`, `test`, `judge`, `experiment`, `rubric`, `score`, `compare`, `benchmark`, `candidate`, or `arena` in any directory, file, or prompt the candidate sees. | 候选能看到的目录、文件、提示里不许出现这些词 |
| The candidate prompt looks like an organic user request. | 候选收到的提示要像真实用户随口提的需求，说目标，不说元信息 |
| No chain-eliciting cues. | 不许诱导它列出自己用了哪些 skill、原则或文件。从代码形状判断它有没有照链路走，不信自我汇报 |
| Sanitize directory and slug names. | 目录名和标识都改成用户会起的项目名 |
| Don't tell the candidate other candidates exist. | 不告诉候选还有别的候选 |
| The judge … sees outputs by sanitized label only, never by model name. | 评委可以知道自己在评，但只看到匿名标签，看不到模型名 |
| Comparing two variants: one judge scores both sets in a single pass on one scale. | 比较两个变体，由同一个评委一次性用同一把尺子打分，不知道哪组来自哪个变体 |

### 七步

1. **定框架。** 说清测哪个变体、什么行为算成功。写 3 到 6 条具体的评分表（[[pb-rubric]]），只给评委。
2. **搭干净的环境。** 每个候选一个工作目录，放好变体。种下真实任务会有的上下文：项目骨架、候选自然会读的 skill。
3. **写一份自然的提示**，就是用户会打的那种话，不泄露在测什么。
4. **并行派 N 个候选**，用不同模型，按 arena 的 Phase B。只负责派发、轮询、打包结果的 agent 用 `claude-opus-5-5-medium-fast`。
5. **派一个盲评委**，用另一个模型家族，按 arena 的 Phase C。
6. **从对话记录验证链路，不从自我汇报。** 读每个候选在当前工作区 `agent-transcripts/` 下的本地记录，看它实际打开了哪些文件。原文明确禁止跨 `~/.cursor/projects/*/` 去读，因为那会跨工作区读到无关项目的私人对话。
7. **自己把每个候选的产出从头读到尾**，和评委结论对比。不一致说明某个模型有偏见或评分表有歧义。综合判断。

Eval 是第 14 章「改 skill」的配套：Authoring a skill 写，Eval 测。
