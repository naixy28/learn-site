---
title: 第 1 章 总体架构：skill 是怎么被加载的
short: 1 加载机制
order: 1
part: 第一部分 骨架
summary: pstack 的 skill 几乎全都关掉了「模型自动加载」，只能靠斜杠命令或文件路径拉进来。这一章讲清这套加载机制，以及 worker.md、poteto-agent、模型规则文件各自在里面扮演什么角色。
sources:
  - .cursor-plugin/plugin.json
  - skills/poteto-mode/SKILL.md
  - skills/poteto-help/SKILL.md
  - skills/poteto-mode/worker.md
  - agents/poteto-agent.md
---

## 先看结论

pstack 里 59 个 skill，只有 `setup-pstack` 能被模型根据你的话自动加载。其余 58 个都写了 [[pb-dmi]]，只有两种方式能进入上下文：你亲手打斜杠命令，或者某个已经在上下文里的文件写出了它的路径或名字。

所以 `/poteto-mode` 是总开关。它的正文里写着「其他 skill 在 `../<name>/SKILL.md`」，于是 agent 读到哪一步需要哪个 skill，就顺着路径去读那个文件。

子 agent 看不到你打的斜杠命令，所以每次派 agent，kickoff 第一行都要它先读 `worker.md`。规则就这样一层层传下去。

## 机制

```mermaid
%% 图：一次 /poteto-mode 运行里，规则文件是怎么一层层被读进来的。
flowchart TD
  U[你输入 /poteto-mode 和任务] --> M[poteto-mode SKILL.md 进入上下文]
  M --> P[按路径打开 playbooks/某某.md]
  M --> S[按名字读 ../arena/SKILL.md 等子技能]
  M --> R[按名字读 principle-*/SKILL.md]
  M --> K[派子 agent]
  K --> W[kickoff 第一行：先读 worker.md]
  K --> A[poteto-agent：先读 poteto-mode 全文]
  C[~/.cursor/rules/pstack-models.mdc] -.始终生效.-> M
```

## 讲解：为什么 skill 不会自己跑出来

### disable-model-invocation 是什么

Cursor 的 skill 是一个文件夹，里面一份 `SKILL.md`，头部有几行 YAML。平时模型会扫一眼所有 skill 的 description，觉得相关就自己加载。

`disable-model-invocation: true` 把这条路关掉了。设了它的 skill 只在你点名时加载。pstack 除了 setup-pstack 之外全都这么设。

> [en] skills/poteto-help/SKILL.md
> Installing changes nothing until the user invokes a skill. Only `/setup-pstack` loads from the user's words.
>
> [zh] 装上插件本身什么都不改变，直到你调用某个 skill。只有 /setup-pstack 会因为你说了相关的话被自动加载。

> [en] skills/poteto-help/SKILL.md
> A skill didn't load on its own | Only `/setup-pstack` loads from the user's words. The others load when the user types them or when `/poteto-mode` runs them, and it doesn't run every skill.
>
> [zh] 这是 poteto-help 故障表里的一行：「某个 skill 没有自己加载」不是故障，是设计。其他 skill 只有两种加载方式：你打出命令，或 /poteto-mode 运行时用到它。而且它不会把每个 skill 都跑一遍。

为什么要这么设计？原文没有直接给理由。<span class="mark guess">推断</span> 从 poteto-help 的说法看，目的是让行为可预测：一个 skill 只在被明确点名时生效，不会在你随口聊天时混进来改变 agent 的做法。

### 斜杠命令的两种挂法

同样是 `/poteto-mode`，按回车和按 Option+Enter 效果不同。普通回车把 skill 挂在这一条消息上，聊久了会淡出。Option+Enter（Windows 是 Alt+Enter）把它变成 [[pb-custom-mode]]，每一轮都在上下文里，直到你退出。

> [en] skills/poteto-help/SKILL.md
> Enter on `/poteto-mode` attaches the skill to one message. It fades as the chat moves on.
>
> [zh] 普通回车只挂一条消息，对话往后走它的影响就淡了。

poteto-help 的故障表也写了对应症状：「mode 过几轮就不生效了」，原因是用回车启动的，解决办法是改成 Custom Mode，或者每个新任务都重新打 `/poteto-mode`。

### poteto-mode 怎么把别的 skill 拉进来

poteto-mode 的第一句话就是一个路径约定：

> [en] skills/poteto-mode/SKILL.md
> Bundled skills live at `../<name>/SKILL.md` from this file, so put this file's absolute path in every `poteto-agent` prompt.
>
> [zh] 随包的 skill 都在「本文件所在目录的上一级 / 名字 / SKILL.md」。所以每次给 poteto-agent 写提示，都要附上本文件的绝对路径，对方才能顺藤摸瓜找到别的 skill。

之后正文里写到 **architect**、**arena**、**unslop** 这些粗体名字时，agent 就按这个约定去读对应文件。playbook 也一样，约定是 `playbooks/<标题的 kebab-case>.md`。原则是 `principle-<标题>`。

这就是全书最关键的一点：pstack 没有任何「自动路由引擎」。路由靠的是 agent 读文字、按文字里的路径再去读文件。

### 原则只放索引，正文按需读

poteto-mode 内联了 24 条原则，每条只有一两句「什么时候用」和要点。完整规则在各自的叶子文件里。它要求 agent 用到哪条就去读哪条的全文，并且回复里只能引用这次会话真读过的原则。

> [en] skills/poteto-mode/SKILL.md
> Read the leaf skill in full for any principle you apply.
>
> [zh] 应用哪条原则，就把那条的叶子 skill 全文读一遍。

## 讲解：规则怎么传给子 agent

### 子 agent 看不到你的斜杠命令

你在主对话里打的 `/poteto-mode`，只有主对话的 agent 读到。它派出去的子 agent 是一个新的会话，上下文里没有 poteto-mode。而 pstack 的 skill 又不会自动加载，所以子 agent 默认对这套规则一无所知。

pstack 的解法写在 Non-negotiables 里：

> [en] skills/poteto-mode/SKILL.md
> Starting any agent, whether a Task subagent or a Project worker → the first line of its kickoff is `Read <path>/worker.md before anything else.`, with `<path>` the absolute path of this skill's folder. The operator's rules live in skills that only load from a slash command, so they reach another agent no other way.
>
> [zh] 只要派 agent，不管是普通子 agent 还是 Cursor Project 里的工作 agent，开工指令的第一行都得是「先读某某路径下的 worker.md」。原因写得很直白：你的规则放在只能靠斜杠命令加载的 skill 里，除此之外没有别的办法传过去。

举个例子。主 agent 派一个子 agent 修 bug，kickoff 大概长这样（示意，路径按实际安装位置）：

```text
Read /Users/you/.cursor/plugins/.../skills/poteto-mode/worker.md before anything else.
目标：导出 CSV 时最后一行丢失。修好它，并用 60k 行的样例证明行数一致。
poteto-mode 路径：/Users/you/.cursor/plugins/.../skills/poteto-mode/SKILL.md
```

子 agent 读到第一行，就去读 worker.md，拿到「你为谁工作、什么时候能停、PR 怎么写」这些规则。worker.md 里又写着「你再派 agent，也照此办理」，所以规则会一层层往下传。第 3 章逐条讲 worker.md。

### poteto-agent：会自己找 poteto-mode 的子 agent

除了 worker.md，pstack 还定义了一种子 agent 类型 [[pb-poteto-agent]]。它的定义文件要求开工前先把 poteto-mode 全文读一遍，包括原则索引。

> [en] agents/poteto-agent.md
> Read the `poteto-mode` skill's `SKILL.md` in full before doing any work, including its inline Principles index. Use the absolute path your parent gave you.
>
> [zh] 开工前把 poteto-mode 的 SKILL.md 全文读完，包括内联的原则索引。用父 agent 给的绝对路径。

如果父 agent 没给路径，它会去 `~/.cursor/plugins/` 下搜一个以 `skills/poteto-mode/SKILL.md` 结尾的文件，有多份就挑版本号最高的。它还专门提醒：你的 skill 目录里看不到 poteto-mode，不代表没装，因为这个 skill 对它是隐藏的。

所以在 playbook 步骤里直接派的子 agent，poteto-mode 要求用 `subagent_type: "poteto-agent"`。worker.md 管「工作纪律」，poteto-agent 管「拿到完整的 poteto-mode 风格」。两者叠加使用。

## 讲解：模型配置是一个始终生效的规则文件

`/setup-pstack` 会写一个文件 `~/.cursor/rules/pstack-models.mdc`，头部是 `alwaysApply: true`。Cursor 的 rule 和 skill 不同，always-apply 的 rule 每个会话都会自动加载。

所以模型配置不需要 skill 去「读」，它天然在上下文里。文件里一行一个 [[pb-role]]，比如 `bug-fix: claude-opus-5-5-xhigh-fast`。poteto-mode、arena、swarm、interrogate 在派子 agent 时查这几行；没有这一行就用 skill 里写的默认值。第 16 章细讲。

> [en] README.md
> it detects the models you have access to and writes a small always-applied rule mapping each role (code, judgment, the review panels) to a model. every skill reads it and falls back to sensible defaults when the rule is absent, so you override only what you want.
>
> [zh] setup-pstack 检测你能用哪些模型，写一条始终生效的小规则，把每个角色映射到一个模型。每个 skill 都读它，没有这条规则就用默认值，所以你只需要改你在乎的那几行。

## 参考：四种加载方式对照

| 文件 | 怎么进入上下文 | 谁读 |
| --- | --- | --- |
| `skills/setup-pstack/SKILL.md` | 你打命令，或你的话被模型判断相关 | 主对话 |
| 其他 `skills/*/SKILL.md` | 你打斜杠命令，或别的文件点名它 | 主对话、子 agent |
| `skills/poteto-mode/playbooks/*.md` | poteto-mode 匹配任务后按路径打开 | 主对话 |
| `skills/poteto-mode/worker.md` | 每个 kickoff 的第一行要求先读 | 每个被派出的 agent |
| `agents/poteto-agent.md` | 用 `subagent_type: "poteto-agent"` 派出时 | 子 agent |
| `~/.cursor/rules/pstack-models.mdc` | always-apply 规则，每个新会话自动加载 | 所有会话 |

## 在 Claude Code 里

pstack 也能装进 Claude Code，命令前要加 `pstack:` 前缀，比如 `/pstack:poteto-mode`。仓库里有一份适配说明 `docs/harness/claude-code.md`，把 Cursor 的工具名一一映射过去：Task 对应 Agent，AskQuestion 对应 AskUserQuestion，模型规则写到 `~/.claude/rules/pstack-models.md`。

适配说明里有一句很能说明加载机制：在 Claude Code 里「运行另一个 pstack skill」就等于用 Read 工具读它的 SKILL.md 并照做，因为 Skill 工具会拒绝大多数 pstack skill。

> [en] docs/harness/claude-code.md
> `Read` `<pstack>/skills/<name>/SKILL.md` and follow it. The `Skill` tool refuses most pstack skills.
>
> [zh] 读那个 skill 的文件，照着做。Skill 工具会拒绝大多数 pstack skill。也就是说，「调用一个 skill」本质上就是「读一个文件」。

Cursor 独有的功能，比如 Bugbot、Automations、云端 agent，在 Claude Code 里遇到就写一行「Skipped in Claude Code」然后跳过，不停下也不问人。
