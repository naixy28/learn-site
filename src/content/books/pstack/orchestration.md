---
title: 第 9 章 子技能（一）编排：architect、arena、swarm、interrogate、figure-it-out、show-me-your-work
short: 9 编排
order: 9
part: 第三部分 子技能
summary: 六个负责「怎么组织多个 agent 干活」的 skill。architect 先画形状；arena 让几个模型做同一件事再嫁接；swarm 把活切片或让人比赛；interrogate 派对手来搞坏你的改动；figure-it-out 为没有现成 playbook 的大任务现场设计流程；show-me-your-work 留下可审计的决策日志。
sources:
  - skills/architect/SKILL.md
  - skills/arena/SKILL.md
  - skills/swarm/SKILL.md
  - skills/interrogate/SKILL.md
  - skills/figure-it-out/SKILL.md
  - skills/show-me-your-work/SKILL.md
---

## 先看结论

arena、swarm、interrogate 最容易混。poteto-help 给的区分是：arena 给每个人同一份任务，然后把最好的部分合并成一份；swarm 把工作切成片或者让人比赛，返回一份报告；interrogate 审 diff，只保留跑出来证明了的问题。

| skill | 每人拿到的任务 | 最后得到 | 评判方式 |
| --- | --- | --- | --- |
| arena | 完全相同 | 一份嫁接后的产物 | 你按评分表逐条打分，加一个异厂商评委 |
| swarm | 切片各不同，或比赛时相同 | 一份汇总报告 | 预先声明的规则 |
| interrogate | 相同：「搞坏它」 | 一份已验证问题清单 | 重跑每个问题的命令 |

## architect：先画形状再写代码

| 项 | 内容 |
| --- | --- |
| 做什么 | 写代码之前，先勾出类型、函数签名和模块结构 |
| 什么时候用 | `/architect`，或者直接写代码会锁死错误形状的非小改动；poteto-mode 规定跨函数边界就要用 |
| 输出 | 选定的形状 |
| 连到 | 大的或有争议的设计改用 arena |

全文只有三句话：

> [en] skills/architect/SKILL.md
> Before writing code, trace every system the change touches, then sketch two different shapes for it (types, signatures, module boundaries) and pick the one where each piece of state has one owner, each task has one way to do it, and callers need to know least. Redesign instead of patching if workarounds repeat.
>
> [zh] 写代码前，追踪改动碰到的每个系统，勾出两种不同的形状（类型、签名、模块边界），挑那个「每份状态只有一个主人、每件事只有一种做法、调用方需要知道得最少」的。绕路的写法反复出现，就重新设计，别打补丁。

三条选择标准值得记住：状态单一归属、做法唯一、调用方知道最少。

## arena：几个模型做同一件事，挑底稿再嫁接

| 项 | 内容 |
| --- | --- |
| 做什么 | 派 N 个候选做同一个任务，选一个当底稿，把落选者最好的部分嫁接进去 |
| 什么时候用 | 一次尝试可能锁死错误形状的非小产物；Feature 里实现有多种合理形状时强制使用 |
| 输出 | 一份合成产物，加一段说明：底稿是谁和为什么、评委结论、每处嫁接来自谁、否决了什么、收敛或掉队情况、验证结果 |
| 连到 | separate-before-serializing、redesign-from-first-principles、prove-it-works 原则；被 interrogate、Eval、blast-radius 复用 |

### 六个阶段

```mermaid
%% 图：arena 的六个阶段，以及 Phase F 发现问题时往回走的两条路。
flowchart LR
  A[A 定框架] --> B[B 扇出]
  B --> C[C 交叉评委]
  C --> D[D 选底稿]
  D --> E[E 嫁接]
  E --> F[F 验证]
  F -.框架错了.-> A
  F -.漏嫁接.-> E
```

**A 定框架。** 每个候选拿到同一份提示，所以提示就是契约。说清产物是什么；写 3 到 6 条可打分的评分表，只给自己用；从规则文件的 `arena runners` 行挑参赛模型，默认 Fable 5.2、Opus 5.5、Gemini 4 Neon 各一席；每个候选一个独立输出位置，能用 worktree 就用。

**B 扇出。** 一条消息里同时派出全部 N 个，后台运行。每份任务包括：任务、共享资料的路径、自己的输出路径，并要求附一段短说明，写出考虑过和否掉的备选。某个候选没产出，就按 N-1 继续并注明。

**C 交叉评委**（[[pb-cross-judge]]）。候选都完成后，派一个只读评委，从 `arena cross-judge pool` 里挑。评委绝不能和主 agent 同一厂商，Fable 也算 Claude。评委按评分表逐条给每个候选打分并推荐底稿。

**D 选底稿。** 自己把每个候选从头读到尾，逐条按评分表打分，不凭整体感觉，再和评委对比。一致就确认；不一致说明有人有偏见或评分表有歧义。选「未来维护者最容易扩展又不破坏不变式」的那个；打平时选边界更干净、API 更小的。

**E 嫁接**（[[pb-graft]]）。把每个落选者再过一遍，找值得搬进底稿的东西，通常每个一两处。手工融入，让结果在一个心智模型下保持一致，别机械粘贴。候选都收敛到同一形状，说明共识很强，直接用；分歧巨大，说明 A 阶段没说清，重新定框架再跑，别取平均。

**F 验证。** 像验证任何产出一样验证合成结果。验证发现了 arena 漏掉的问题，要么是 A 错了（重来），要么是某个候选其实抓到了而你漏嫁接（回 E）。别掩盖。

### 模型挑选的细节

家族按前缀判断，最长匹配优先：`claude-fable-*`、`claude-*`、`gemini-*`，开头的 `cursor-` 先去掉。规则里写 `auto` 或 `inherit-parent` 的席位用父模型，不传 model，用 generalPurpose 派。Task 拒绝某个模型名，就用同家族最近的有效名或撤掉这一席，至少保留两个参赛者，并说明。工作是生成量大、对判断不敏感时，可以重复同一个模型。

## swarm：扇出、收回、一份报告

| 项 | 内容 |
| --- | --- |
| 做什么 | 派 N 个并行 worker，收回结果，返回一份报告 |
| 什么时候用 | 并行覆盖、比赛、连环关卡、探索；Autopilot 用它验证 PR |
| 输出 | 一份对话内的汇总报告：结果表、问题一行一条、缺口或掉队、比赛规则 |
| 连到 | 默认用云端 agent；worker 模型读 `swarm workers` 行 |

### 四个阶段

**A 定框架。** 写出完成条件和要交回的产物；选形状：切片、N 人同题比赛，或混合（[[pb-slice-race]]）。比赛或混合要在派出前声明规则：`first pass`、`rank all` 或 `best-of`（[[pb-race-rule]]）。worker 模型默认 `claude-opus-5-5-high-fast`。会写文件的 worker 各有自己的输出位置。验证或测量提交时，任务要写明确切的提交号；测量任务还要写明方法：采样次数、一次采样是什么、顺序。

**B 扇出。** 一条消息派出全部，`subagent_type: generalPurpose`、`environment: "cloud"`、后台运行。只有需要访问你电脑上的东西时才用 local。每份任务独立完整：目标、范围、确切的切片或赛道、怎么验证、报什么。报告用 `PASS`、`ISSUES`、`BLOCKED` 加证据。能证明缺陷的 worker 要列出它能证明的全部问题，不只第一个。

**C 汇总。** 读最终结果。没记录任务要求的提交号和方法的结果作废，重派一次；第二次还缺就记为缺口。缺口不算通过。覆盖型任务每个切片都得有结果；比赛按预先声明的规则判。不许把 worker 原始输出直接贴出来。

**D 报告。** 一份汇总报告。

## interrogate：派对手来搞坏你的改动

| 项 | 内容 |
| --- | --- |
| 做什么 | 让几个对手（[[pb-adversary]]）试图搞坏一个改动或设计，只有被运行证明的发现才保留 |
| 什么时候用 | 「对抗性评审」「多模型评审」「挑战一下」「压力测试」「找盲点」；Feature 里设计有争议时 |
| 输出 | 意图复述、已验证的问题（命令、输出、怎么违背意图、哪些对手发现的）、每个对手被丢掉的发现数和原因 |
| 不做 | 不修。只报告 |

> [en] skills/interrogate/SKILL.md
> Adversaries try to break a change or a design. A finding survives only when a run proves it. Report the findings. Do not apply fixes.
>
> [zh] 对手们试图搞坏一个改动或设计。一个发现只有被运行证明才能留下。只报告，不修。

### 三步

1. **定框架。** 范围是你指定的；没指定就是当前分支相对基础分支合并点的 diff，加上工作区未提交的改动。用 in-your-own-words 复述意图，依据你的消息、提交和 PR 描述。意图不清就问你。
2. **扇出。** 复用 arena 的 A 阶段第 3、4 步和 B 阶段，改四处：读 `interrogate reviewers` 行代替 `arena runners`；把未提交的改动复制进每个 worktree；每个对手用 generalPurpose 派；任务换成下面这段「搞坏它」的说明。
3. **验证。** 重跑每个发现的命令。输出显示了失败、并且失败违背意图，才保留。共享根因的合并。

> [en] skills/interrogate/SKILL.md
> Leave out anything you did not run. That covers style, naming, structure, and risks that need a future change to matter. No findings is a valid result.
>
> [zh] 没跑过的一律不报。这包括风格、命名、结构，以及要等未来某个改动才会成真的风险。「没有发现」是有效结果。

arena 的 C、D、E 阶段跳过，因为对手们找的是不同的失败，结论要保留每个验证过的发现，而不是选一个对手的清单当底稿。

## figure-it-out：没有现成 playbook 就现场设计一份

| 项 | 内容 |
| --- | --- |
| 做什么 | 为大迁移、多部分的大改动、或你离开后再回来审的工作设计一份可审计的流程 |
| 什么时候用 | poteto-mode 匹配不到 playbook，或任务大、跨模块、无人值守 |
| 输出 | 设计的流程、严谨度和理由、决策日志路径、对照完成条件验证了什么、还没解决什么 |

todo 第一项固定是「读 poteto-mode 的原则一节」，然后五个阶段：

**A 定框架。** 先打底再承诺。开跑前必须能说出：可证伪的完成条件；量化的范围（大致单元数、工作量、打底时发现的阻碍）；严谨度（[[pb-rigor]]），默认偏高，[[pb-one-way-door]] 和影响面大的更高，可逆的低风险步骤更低。原文强调：严谨度是关卡和产物，不是「更努力」。长跑之前先把框架和取舍摆出来，可逆的工作照常推进，但多小时的运行值得一个检查点。

**B 设计流程。** 拆成原子的、能单独落地的单元，风险最大的未知先做。先搭验证工具再干活，基线取自改动前，这样检查读起来就是「旧值对新值」。单向门的设计决定跑 architect；形状已经具体的机械工作跳过它，对已定的设计再跑一次 arena 是过度工程。只沿接缝并行，每个 worker 自己的 worktree 或分支，别过度扇出。把设计好的阶段清单写下来，你审的就是这份清单。

**C 跑循环。** 每个单元都是一次实验：陈述假设，做最小改动，在真实产物上对照条件测量，有进展保留，没有就撤回。检查产物本身，不信自我汇报；通过得太容易时先怀疑观察方法。委派的工作配一个评判；worker 钻了关卡的空子就重置并加固契约；关卡本身错了，单独改关卡，别绕过去。结论只有 VERIFIED、NOT VERIFIED、INCONCLUSIVE 三种，不确定不算通过。

**D 留审计记录。** 用 show-me-your-work 记，每落地一步记一行，别攒到最后。这类工作通常值得把日志提交进 PR。

**E 验证并交回。** 在真实产品上对照 A 阶段的条件检查整体。反复出现的纠正编码成关卡、lint、检查或脚本。

## show-me-your-work：一份只追加的决策日志

| 项 | 内容 |
| --- | --- |
| 做什么 | 为长时间或无人值守的工作保留可审阅的决策记录（[[pb-decision-log]]） |
| 什么时候用 | 自主运行、多阶段运行、你离开后再审的工作；很多 playbook 点名用它 |
| 输出 | 一个 TSV 文件；回复末尾的 Attention 段 |

### 格式

一个 TSV 文件，一行一个决定，格子只占一行，证据是指针不是段落。六列：`ts`（ISO8601 时间）、`phase`（阶段）、`decision`（选了或做了什么）、`why`（大白话理由；原则驱动就直说，别贴标签）、`evidence`（提交号、PR 号、`文件:行`、截图路径）、`result`（`tests green`、`reverted`、`pixel-diff 0`、`INCONCLUSIVE`、`open`）。

辅助脚本 `scripts/log.sh` 会自动打时间戳、首次写表头、去掉多余的制表符和换行，还会给以 `=`、`+`、`-`、`@` 开头的格子加单引号前缀。<span class="mark guess">推断</span> 最后这条是防表格公式注入，原文没解释原因。

### 规则

- 只追加。错的决定加一行新的去取代它，永不改写或删除历史。
- 记决策点和检查点，不记每个动作。循环运行每轮一行。
- 默认是工作文件，不提交：放在工作目录的 `decisions.tsv`，或多个任务并行时放 `.audit/<task-slug>.tsv`。工作大到审阅者需要它才能信任结果时再提交。
- 一次「运行」是一个 agent 对话。接手、替补或新对话算新运行，它往已有日志里写的第一行 phase 是 `start`，写明前面哪段时间的行不是它写的。

### 收尾：自查和异厂商审阅

结束前读本次运行的对话记录，逐行核对：每行对应真实的决定或动作吗？证据能打开并显示所说的内容吗？影响了工作却没记的分岔、转向、放弃是缺口，补上。纠正的方式是加新行，永不修改旧行。

然后派一个和干活模型不同厂商的子 agent，读日志和对话记录，找证据薄弱的决定、没证据却声称做过的验证、事后看有风险的选择、你随便扫一眼会漏掉的缺口。

> [en] skills/show-me-your-work/SKILL.md
> Every reply for a run that produced a trail ends with an "Attention" section. Lead with the reviewer's model on its own line (`reviewed by <model>`), then list each flag pointing to specific rows or moments. "No flags" is a valid value.
>
> [zh] 每个产生了日志的运行，回复都以一个 Attention 段结尾。第一行单独写审阅者的模型，然后列出每个提醒，指向具体的行或时刻。「没有提醒」是有效值。

别的 skill 需要审计记录时都引用它，不自己发明格式，也不复述它的列。
