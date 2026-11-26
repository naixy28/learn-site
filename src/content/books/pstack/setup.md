---
title: 第 16 章 setup-pstack：给每个角色选模型
short: 16 配置
order: 16
part: 第五部分 配置
summary: setup-pstack 是整个包里唯一能被你的话自动加载的 skill。它检测你能用哪些模型，问你要一个推理预算，把每个角色映射到一个模型，写成 ~/.cursor/rules/pstack-models.mdc，最后各提议一次生成验证 skill 和形式化验证 skill。本章也讲在 Claude Code 里怎么用 pstack。
sources:
  - skills/setup-pstack/SKILL.md
  - docs/harness/claude-code.md
  - skills/poteto-help/SKILL.md
---

## 先看结论

| 项 | 内容 |
| --- | --- |
| 做什么 | 写 `~/.cursor/rules/pstack-models.mdc`（[[pb-models-rule]]），一个始终生效的规则，按角色（[[pb-role]]）设定模型 |
| 什么时候用 | `/setup-pstack`、「配置 pstack 的模型」「pstack budget」、想改 pstack 的模型选择 |
| 特殊之处 | 头部没有 `disable-model-invocation`，所以你说相关的话它就会被加载（见第 1 章） |
| 生效时间 | 只对新对话生效。重跑会更新它 |

没跑过它也能用 pstack，每个角色会用 skill 里写的默认模型。poteto-help 在你是新用户、问到设置或成本、或答案取决于跑哪些模型时，才会问你要不要现在配置。

```mermaid
%% 图：setup-pstack 的八步
flowchart TD
  A[1 检测可用模型] --> B[2 读现有规则并迁移旧默认值]
  B --> C[3 选预算 映射 确认]
  C --> D[4 校验]
  D --> E[5 整个覆盖写规则]
  E --> F[6 告诉你只对新对话生效]
  F --> G[7 提议生成验证 skill]
  G --> H[8 提议生成形式化验证 skill]
```

## 八步

### 1. 检测可用模型

列出本次会话里能传给 `Task` 子 agent 的模型名，这是可靠的来源。Cursor 如果还提供能列出你有权使用的模型的 API 或命令行，优先用它。都检测不到就请你贴出来。没确认可用的真实模型名，绝不写进去。`inherit-parent` 和 `auto` 这两个别名永远有效（[[pb-inherit]]）。

### 2. 读当前状态，清理旧值

已有规则文件时，把里面的 `# budget` 行和各角色的值当作当前选择；否则从第 5 步的默认值开始。不在第 5 步里的角色行（比如 `hardest tasks`、`architect runners`、`reflect tooling`、`why investigators`）来自已退役的角色，删掉。

旧版本的默认值要换成新的：

| 旧值 | 换成 | 条件 |
| --- | --- | --- |
| 评审席（[[pb-panel]]）里的 `gemini-4-neon-high`，或任何不是 `gemini-4-neon-*` 的 `gemini-4-*` | `gemini-4-neon-xhigh` | 只限 arena runners、arena cross-judge pool、interrogate reviewers 三个评审角色 |
| 恰好是一个 Fable、一个 Opus、一个 Gemini 的 `arena cross-judge pool` | 第 5 步的列表 | 规则里没有 `# defaults: 3` 行。原因：Fable 和 Opus 同属一家厂商（[[pb-vendor]]），Fable 能当评委的场合 Opus 也能 |
| `# budget: unlimited` | `large` | 同上。因为没有角色会跑到 `xhigh` 以上 |
| `grok-*` 这类旧模型名 | 按角色换成默认值或 `claude-opus-5-5-high-fast` | 规则里连 `# defaults: 2` 行也没有 |

其他值都算你的选择，保留，包括所有 `inherit-parent` 和 `auto`。换了哪些要告诉你。

> [en] skills/setup-pstack/SKILL.md
> A rule without the `# defaults: 3` line comes from an older setup. That setup wrote a line for every role, so some of its values are old defaults, not choices.
>
> [zh] 没有 `# defaults: 3` 这一行的规则来自旧版本的设置。旧版会为每个角色都写一行，所以有些值其实是旧的默认值，不是你选的。

本站的 pstack-skill-design 条目里写的是「gemini 4 carbon」，那是 0.15.43 时的情况。本书依据的 0.15.48 里，评审席的 Gemini 是 `gemini-4-neon-xhigh`。

### 3. 选预算、映射、确认

**(a) 问预算**（[[pb-budget]]）。用选择题，三个选项，标签固定：

| 预算 | 对应 |
| --- | --- |
| `large — xhigh reasoning` | 和 skill 默认值一致 |
| `medium — high reasoning` | 每个角色降一档 |
| `small — medium reasoning` | 每个角色降两档 |

**(b) 套用。** 推理档位（[[pb-effort]]）的阶梯是 `xhigh` > `high` > `medium` > `low`，到底了就停在底部。没有角色跑在 `xhigh` 以上。档位是模型名的最后一个词，或者末尾 `fast` 前面那个词。换档后的名字不在检测到的列表里，就用同一家族里不高于目标档位的最高档；还找不到，就标为需要你选。

几条硬规定：

- Opus 5.5 永远用 `-fast` 版本（[[pb-fast]]），所以每个 Opus 5.5 的值都以 `-fast` 结尾。
- Fable 5.2 和 Gemini 没有 fast 版本，绝不写。
- Gemini 4 Neon 从 `low` 到 `xhigh`，没有 `max` 或 `fast`。所以 large 用 `gemini-4-neon-xhigh`，medium 用 `gemini-4-neon-high`，small 用 `gemini-4-neon-medium`。
- `inherit-parent` 和 `auto` 不受预算影响。

例子：medium 把 `claude-opus-5-5-xhigh-fast` 变成 `claude-opus-5-5-high-fast`，把 `claude-opus-5-5-high-fast` 变成 `claude-opus-5-5-medium-fast`。

**(c) 展示并确认。** 列出每个角色和它的模型，以及第 2 步删掉的行，问你是全部接受还是改某几个。可选项是检测到的 `xhigh` 及以下模型，加上 `inherit-parent` 和 `auto`。

| 角色类型 | 规则 |
| --- | --- |
| 评审席（arena runners、interrogate reviewers） | 值是列表，每一项派一个子 agent（别名也算），所以列表长度决定派几个 |
| arena cross-judge pool | 也是列表，但 arena 只用一个评委（[[pb-cross-judge]]）。它按列表顺序，只尝试和主对话不同厂商的值，所以按偏好排序。Fable 和其他 Claude 是同一家。别名永远不当评委 |
| swarm workers | 每个 worker 的默认模型，除非赛跑或对比给每个分支另配模型 |

### 4. 校验

写入的每个真实模型名都必须在检测到的列表里，并且不高于 `xhigh`。不可用就停下重新问。

### 5. 写规则

整个覆盖写入，这样重跑是幂等的。文件包含 `alwaysApply: true`、`# defaults: 3`、`# budget` 行，以及每个角色一行。默认内容如下：

```text
# defaults: 3
# budget: large (xhigh)
feature, refactoring: claude-opus-5-5-xhigh-fast
bug-fix: claude-opus-5-5-xhigh-fast
perf-issue: claude-opus-5-5-xhigh-fast
hillclimb: claude-opus-5-5-xhigh-fast
judgment and prose: claude-opus-5-5-xhigh-fast
arena runners: claude-fable-5-2-high, claude-opus-5-5-high-fast, gemini-4-neon-xhigh
arena cross-judge pool: claude-opus-5-5-high-fast, gemini-4-neon-xhigh
swarm workers: claude-opus-5-5-high-fast
interrogate reviewers: claude-fable-5-2-high, claude-opus-5-5-high-fast, gemini-4-neon-xhigh
```

（省略了头部和两行注释。）注释里写明：删掉一行就回到 skill 默认值；值写 `inherit-parent` 或 `auto` 时，这个角色跟着主对话的模型跑，评审列表里的别名项仍然算一个席位。

### 6 到 8. 收尾和两次提议

告诉你规则已写好、只对新会话生效。然后检查项目里有没有驱动真实应用的办法（`verify-*` skill 或现成的工具），没有就提议一次生成验证 skill；再检查有没有形式化验证 skill，没有就提议一次生成。你拒绝就继续，不纠缠。两者都在第 12 章。

## 想省钱怎么办

poteto-help 给的说法：pstack 多花的 token 主要在子 agent 和评审席上。

- 重跑 `/setup-pstack`，选更小的预算或更便宜的模型。
- 角色设成 `auto` 或 `inherit-parent`，它就跟着对话的模型跑。对话用的是 Auto 或便宜模型时能省钱。
- 评审列表短一点，就少派几个子 agent，因为每一项一个。
- 只在需要严谨的工作上用 `/poteto-mode`。

## 在 Claude Code 里用 pstack

pstack 是为 Cursor 写的，但也能装进 Claude Code：

```text
/plugin marketplace add cursor/plugins
/plugin install pstack@cursor-plugins
```

在那里每个命令都要加 `pstack:` 前缀，比如 `/pstack:poteto-mode`。`docs/harness/claude-code.md` 是一张对照表，Claude Code 里的 agent 每次会话读一次，然后把 skill 里的 Cursor 名字换掉。

| Cursor | Claude Code |
| --- | --- |
| `Task` | `Agent` |
| `AskQuestion` | `AskUserQuestion`；`-p` 模式下没有，就用文字问 |
| 调用另一个 pstack skill | 直接 `Read` 它的 `SKILL.md` 并照做，因为 `Skill` 工具会拒绝大多数 pstack skill |
| `poteto-agent`、`comment-sicko` | `pstack:poteto-agent`、`pstack:comment-sicko` |
| `readonly: true` | `subagent_type: "Explore"`。它仍有 `Bash`，所以任务里要写「不要改文件」，事后查 `git status` |
| `environment: "cloud"` | `isolation: "worktree"` |
| `claude-opus-5-5-xhigh` 这类模型名 | `model: "opus"` 加 `effort: "xhigh"`，去掉 `-fast` |
| `gemini-*` 等非 Claude 模型 | 不传 `model`，用会话模型，并说明这一点 |
| `~/.cursor/rules/pstack-models.mdc` | `~/.claude/rules/pstack-models.md`，没有头部，每个角色写成 `opus xhigh` 这样 |
| `.cursor/rules/*.mdc` | `CLAUDE.md`，没有时用 `AGENTS.md` |

默认值的换算：`claude-opus-5-5-xhigh-fast` 是 `opus xhigh`，`claude-opus-5-5-high-fast` 是 `opus high`，`claude-fable-5-2-high` 是 `fable high`，`gemini-4-neon-xhigh` 变成 `inherit-parent`。

Cursor 独有的功能（Automations、Bugbot、云端 agent、内置 PR 工具）在 Claude Code 里没有。碰到需要它们的步骤，就在回复里写一行 `Skipped in Claude Code: <步骤>. <原因>.` 然后继续下一步，不停、不问、不重试。例外：PR 工具用步骤给的 forge 命令（比如 `gh pr create`）代替，不算跳过；GitHub 上的 Bugbot 评论就是普通的评审线程，照常处理。

poteto-help 还提醒：其他工具也能读这些 skill，因为它们用的是 Agent Skills 格式。但 `/poteto-mode`、`/how`、`/teach` 等大多数流程 skill 要派 Cursor 子 agent，而 Custom Mode 和 `/loop` 是 Cursor 的功能，这些部分在别处可能用不了。
