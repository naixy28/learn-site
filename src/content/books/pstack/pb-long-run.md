---
title: 第 8 章 Playbook（五）长跑与收尾：Autonomous run、Autopilot、交接、暂停、清理
short: 8 长跑与收尾
order: 8
part: 第二部分 22 个 playbook
summary: 你不在场时 agent 怎么干活。Autonomous run 盯着一个可判定的完成条件一直跑；Autopilot-full 和 Autopilot-stack 让一队 PR 各有负责人、由不写代码的 swarm 验证；Session pickup、Pause safely 负责交接；Worktree cleanup 是唯一会删你东西的 playbook。
sources:
  - skills/poteto-mode/playbooks/autonomous-run.md
  - skills/poteto-mode/playbooks/autopilot-full.md
  - skills/poteto-mode/playbooks/autopilot-stack.md
  - skills/poteto-mode/playbooks/session-pickup.md
  - skills/poteto-mode/playbooks/pause-safely.md
  - skills/poteto-mode/playbooks/worktree-cleanup.md
  - docs/guide/07-overnight.md
---

## 先看结论

长跑的前提是一个能判对错的完成条件（[[pb-predicate]]）。「干一晚上」不是条件，「零个旧调用方、所有解析器测试通过、旧 API 删除」才是。

Autopilot 系列把「写代码的人」和「下结论的人」彻底分开：每个 PR 一个负责人从头干到尾，但能不能合由一个从没写过这段代码的 swarm 决定。

## Autonomous run：定义完成，然后不停

### 一张卡片看懂

| 项 | 内容 |
| --- | --- |
| 做什么 | 把一个长任务一直推到完成，中途不停 |
| 主 agent 负责 | 退出条件。先定义完成，再一路开到那里 |
| 输出 | 退出条件、跑了几轮、落地了什么、丢弃了什么、最终条件状态 |
| 连到 | Cursor 的 `/loop`、show-me-your-work、sequence-verifiable-units 原则 |

### 六步

1. 第一轮之前，把退出条件写成可检查的判断：测试全绿、复现修好、N 个 PR 全合、像素差为零。
2. 选唤醒方式（[[pb-heartbeat]]），用 Cursor 的 [[pb-loop]]。有事件可等（CI、合并、分支前进）就派一个盯事件的子 agent 叫醒你，再配一个长间隔的定时心跳兜底；没有事件就按固定间隔醒，间隔按「结果值得重查的时间」定。
3. 每轮做证据支持的最小改动，对照条件验证，有进展就提交，没帮助就丢弃。「可能有用」的双保险要撤回，不许留着搭车。
4. 中途发现的、和目标有关的问题归你：坏掉的 skill、相关 bug、不稳定的验证器、评审噪音、工具故障、没人管的后续事项、能修的漂移，都自己用 poteto-mode 修，带外修复单独开 PR。不许把可逆的工作留给人，不许用 AskQuestion。只在不可逆动作、实验解决不了的产品或偏好决定、或真正的死胡同时才上报。修完支线回到主线。
5. 每轮用 show-me-your-work 记一行：改了什么，条件有没有前进。
6. 条件满足就停。平台期不是停的理由，要换方法推过去。真走进死胡同就说出来，别空转；永远不许放宽条件来宣布胜利。

### 一份过夜交接

指南第 7 页给了一个完整例子，每一句都对应上面的某一步：

```text
/poteto-mode im going to bed. migrate every caller to the new parser in a fresh worktree off <base>.
done means zero old callers, all parser fixtures pass, old api deleted.
keep a decision log. don't ask me before committing.
/loop until done. if you're truly stuck after a few hours, stop and write up why.
```

「im going to bed」是 poteto-mode 里的会话覆盖口令；「done means」是退出条件；「fresh worktree」是隔离；「don't ask me before committing」预先回答了它会卡住的权限问题；最后一句是逃生口，让它在死胡同时写清原因而不是「创造性地重新解读目标」。

## Autopilot-full：一队 PR，各有负责人，swarm 下结论

### 一张卡片看懂

| 项 | 内容 |
| --- | --- |
| 做什么 | 把一队互相独立的 PR 各自跑到合并 |
| 主 agent 负责 | 结论，永远不负责 PR 本身 |
| 输出 | 用 ketchup 的方式向你汇报每个 PR 的状态和结论、合了什么、会签和理由、还在等你的关卡、搁置的后续，附 PR 和日志链接 |
| 连到 | Opening a PR、Babysit、Shipping 的 patch-id 规则、swarm、show-me-your-work、ketchup |

> [en] skills/poteto-mode/playbooks/autopilot-full.md
> **You own the verdicts, never the PRs. One owner carries each PR from build to merge, and nothing merges until your swarm, which never wrote the code, has proven the code that lands.**
>
> [zh] 你负责结论，永远不负责 PR。每个 PR 一个负责人，从构建一直带到合并。在一个从没写过这段代码的 swarm 证明要落地的代码之前，什么都不许合。

### 七条

1. **你的关卡优先。** 授权（[[pb-grant]]）只覆盖队列里的条目。你说是你自己的条目、或队列外的 PR，停在可合并。「说说计划」不等于开工。
2. **每个 PR 派一个负责人**（[[pb-owner]]），并把它的工作放在替补能找到的地方。负责人是 Cursor 云端 agent：构建、按 Opening a PR 开 PR、在真实产物上证明改动、按 Babysit 推到绿、等第 4、5 步放行后合并。PR 早开，让 CI 和机器人同步跑。代码要先过 `/deslop` 和 `/no-comments` 才算定稿，然后 rebase 到最新主干，报告 [[pb-code-ready]]。「假设虚拟机会死」：尽早推送，在根 agent 的存储里开一份决策日志，每完成一个单元就推送。派子 agent 的人要记下它的 id、状态和一个「超过多久算卡住」的时长。
3. **负责人们并行，都从主干分出，不叠放**，让每个 PR 能单独落地。
4. **swarm 只验一次。** 全量 swarm 只在 code-ready 那个提交上跑一次；只有新行为、重新设计或大的新 diff 才再跑全量。rebase、解冲突、小修只派一个验证者；纯文字改动不验。验证者重跑检查、用 control skill 在真实界面上证明关键行为、审 diff。没有实测这一路（[[pb-lane]]），结论不算干净。只为能展示出来的问题卡 PR：当前提交上跑失败的检查，或 PR 写错的文档。base 本来就有的问题不卡。
5. **负责人只合你验证过的、在它将落地的主干上测过的东西。** 光是 CI 绿永远不授权合并。合并前拉取主干，判断主干的变化会不会影响补丁：有冲突、双方都改了同一文件、或改了要跑的检查，就 rebase 等 CI；主干改了补丁的调用方或依赖，就在合并结果上跑补丁的检查；其余直接合。要是主干逼着第三次 rebase，停下报告根 agent。
6. **跑根这一层。** 任何放松关卡的东西（提高预算、加白名单）要验证者证明，再由你重新会签（[[pb-countersign]]），因为想要绿灯的是负责人自己。被关掉或软失败的检查一律恢复。永远不替平台强制的审批签字，也不绕过它。你说开工后，用 `/loop 1h` 每小时巡查一次：从主干重读本 playbook，修正漂移，探查每个 agent 直到最末端，按副作用判断它是否卡住。卡住的立刻替换。有变化的巡查用 ketchup 向你汇报，没变化就安静。
7. **你说停，立刻停。** 暂停命令以「零写入」传到每个负责人，各自报告进度，保留任务，等你放行。

第 6 步里「按副作用判断」很关键：状态文字和总结可能掩盖一个卡住的子 agent，所以要看它有没有推送、有没有写日志。

## Autopilot-stack：同上，但不合并

两处改动。第一，第 5 步换成「停在验证通过」：每个 PR 在当前提交上验证通过且 CI 绿，就交给你；交接后没有你的许可谁也不许推送。每次巡查的提示都要写明这份文件，保证每次巡查都看到「不合并」。

第二，只有当一个 PR 建立在另一个 PR 之上时才叠放，这是对第 3 步的唯一例外。叠放的 PR 各自 rebase 到父 PR 的分支，栈底 rebase 到主干。下层出新提交会让上层重新叠放，patch-id 没变的 PR 保留原结论。

回复改为列出每个 PR 和它的结论，而不是「合了什么」。

## Session pickup：接手别人的半成品

| 项 | 内容 |
| --- | --- |
| 做什么 | 接上或接管之前某个 agent 进行中的工作 |
| 主 agent 负责 | 续跑点。读前人的记录，别重做 |
| 输出 | 前人停在哪、继承了什么和重做了什么（最好什么都没重做）、续跑点、结果 |

1. 找到之前的记录：本工作区 `agent-transcripts/` 下的对话记录（禁止跨项目读）、云端 agent 链接或已推送的分支。先读元数据和最后几条消息，再往回找决策点。长记录交给子 agent 解析。
2. 重建现场：分支和 worktree、已经落地的（`git log`、对 base 的 `git diff`）、没做完的 todo、做过的决定。前人记录是权威输入，克制住重新推导的冲动。
3. 对比做完和没做的，说出续跑点。不重跑之前的复现，不重做完成的工作。「我从头验证一遍」意味着你把权威记录当成了不可信。
4. 把剩下的工作路由到对应 playbook，选定结论类型：继续执行、交付已完成的建议、认可或推翻之前的结论、或为失败的运行写复盘。到这里 pickup 结束，后面归被路由的 playbook。
5. 在真实产物上对照原始目标验证继承来的说法。前人自称通过，不是证明。

第 3 步和第 5 步看似矛盾，其实分工不同：不重做「工作」，但要验证「结论」。

## Pause safely：干净地停下

只在你明确要求时触发。你说「keep going」「我去睡了继续」「别停」都不会暂停。

1. 停在安全边界：做完当前的原子步骤或退出它，不开新活，取消嵌套的子 agent。
2. 暂停不做任何不可逆动作。原来没有 PR 和推送，现在也不做。
3. 让工作落盘：把没提交的改动做成一个清楚的 `wip:` 提交。代码处于坏的状态，就在提交说明里写一行。
4. 在上下文之外写续跑笔记：意图、在做什么、进度和已验证的、当前状态、下一步、关键文件、坑。压缩触发时写到 `/tmp/<slug>-resume.md` 这类文件。已有 show-me-your-work 日志就指向它，别重复。

回复说明在循环的哪一步、哪些在磁盘上哪些还只在脑子里、做了哪些提交、工作树干不干净、续跑的第一个动作。原文强调：这是暂停，不是最终报告。

## Worktree cleanup：唯一会删你东西的 playbook

> [en] skills/poteto-mode/playbooks/worktree-cleanup.md
> This is the one playbook that deletes user state with no code review to catch a slip, so the gates above are the review.
>
> [zh] 这是唯一一个删除用户状态、又没有代码评审兜底的 playbook，所以上面这些关卡本身就是评审。

1. 快照和审计。记录 `df -h /`，跑 `scripts/worktree-audit.sh`。路径从 `git worktree list` 读，不手打，因为手打的路径会漏掉藏在 `.cursor/worktrees/` 下的那些。脚本按大小、年龄、合并状态、未提交工作、PR 状态、最近碰过它的对话分类，给出建议的分组。
2. 分组只是建议，不是许可。你置顶的和进行中的对话才是真相。原文记录过：脚本曾把你置顶的 worktree 标成 safe，所以置顶集合优先。
3. 删除前核实使用情况。可疑的派子 agent 读对话记录，确认对话是否置顶或进行中、碰过哪些 worktree。置顶对话可能在兄弟 worktree 里跑着 arena 和复现，名字不出现在侧边栏也在用。
4. 不可逆的损失要停。`wip:N` 表示 N 个跟踪中的未提交改动，先给你看 diff 再定；`scratch:N` 是未跟踪的草稿，可以删但要点名。干净、已合并、没人用的直接删；wip 和在用的暂停。
5. 修剪确认过的：`git worktree remove --force`，残留目录 `rm -rf`，再 `git worktree prune`。分支引用还在，提交不丢。
6. 模拟器和其他大户：清 Xcode 模拟器、DerivedData、Cursor 的快照目录、各种包缓存。只清你没说要留的。

回复给出前后的 `df -h /` 和回收空间、删了哪些、每个保留的一行原因。
