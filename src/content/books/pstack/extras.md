---
title: 第 17 章 包里的其他东西：benny、脚本，以及不在 pstack 里的东西
short: 17 其他
order: 17
part: 第六部分 附加
summary: pstack 的 automations/benny 目录是一套休眠的 Slack 问题处理自动化，不会出现在斜杠菜单里。本章介绍它的两个自动化和安装方式，列出包里附带的脚本，并说明哪些常被提到的命令其实不属于 pstack。
sources:
  - automations/benny/README.md
  - automations/benny/FOR_AGENTS.md
  - automations/benny/skills/setup-benny/SKILL.md
  - automations/benny/skills/triage-issue-reports/SKILL.md
  - automations/benny/skills/reproduce-and-fix-issues/SKILL.md
  - skills/poteto-help/SKILL.md
---

## 先看结论

插件清单 `plugin.json` 只声明了 `skills/` 和 `agents/` 两个目录（见第 1 章）。所以 `automations/benny/` 下面虽然也有 `SKILL.md` 文件，它们不会注册成斜杠命令。

> [en] automations/benny/README.md
> the files in this directory are dormant setup and automation sources. they do not appear as slash skills.
>
> [zh] 这个目录里的文件是休眠的安装和自动化源文件，不会作为斜杠 skill 出现。

本章对 benny 只读了 README、FOR_AGENTS 和三个 skill 的开头、标题和安全规则，没有逐节读完。<span class="mark open">原文没说清</span> 这里写的都来自这些部分，更细的流程请看源文件。

## benny：两个处理 Slack 问题报告的自动化

| 自动化 | 触发 | 做什么 | 结果 |
| --- | --- | --- | --- |
| triage-issue-reports（分诊） | 有人在配置好的 Slack 频道发了一条新的顶层报告 | 读整个线程和附件，分类为 bug 或性能问题、功能请求、问题或反馈、或转给别人；路由前先追踪可能负责的层；在问题追踪系统里查重 | 在原线程里恰好一条回复，附 `[benny:bug]`、`[benny:performance]` 或 `[benny:other]` 标记。只有明确的新 bug 才建工单 |
| reproduce-and-fix-issues（复现和修复） | 同一条新报告（或安装时选的其他触发），然后等原线程里出现可信的分诊标记 | 用配置的应用控制适配器和功能地图，通过真实界面把那个症状复现两次，抓截图、视频，再做一次只读的状态交叉检查 | 证据和结论回到线程里；复现确认后可以尝试一次有边界的根因修复，前后对比证明通过后才开草稿 PR |

```mermaid
%% 图：一条 Slack 报告在 benny 里怎么走
flowchart LR
  R[Slack 新报告] --> T[分诊：分类 查重]
  T -->|线程里贴标记| F[复现：真实界面两次]
  F -->|已有 PR 或提交| V[改为验证模式]
  F -->|复现确认| X[有边界的修复]
  X -->|前后证明通过| D[草稿 PR]
```

### 两边共同的安全规则

- 源频道和根线程的坐标在整次运行中不可变。
- 永远不在源频道发根消息，只在原线程里回复。分诊还禁止发到别的频道、广播、私信或另开线程。
- 只有协调者能往 Slack 发消息。子 agent 只返回发现，必须只读，拿不到 Slack 凭据，每个子 agent 的提示都要明确禁止 `SendSlackMessage`、`PostToSlack`、`chat.postMessage` 等所有 Slack 写操作。
- 工具类和调试类 bot 只是证据来源，不算有人认领了修复。
- 配置、频道坐标、追踪系统权限、控制适配器或功能地图缺失或不确定时，失败关闭：什么都不写。
- 只开草稿 PR，不合并，不部署。

分诊特有的：宁可不建工单，也不建一个猜测的或重复的工单；建不了能链回源线程的工单就不建。复现特有的：那个能区分问题的症状必须通过真实界面操作出现两次；状态检查只能确认观察，不能注入或强制制造症状；没有确认的复现就不写修复；已有 PR 或提交就切换成验证模式，不在它上面另写。

两个 skill 都点名套用 pstack 的原则：分诊用 separate-before-serializing-shared-state（对源坐标）、minimize-reader-load 和 unslop（对最终结论）；复现用 guard-the-context-window（对委派分析），以及 sequence-verifiable-units、fix-root-causes、prove-it-works（贯穿复现、修复和验证）。

### 怎么装

1. 让 Cursor 读 `FOR_AGENTS.md`，并告诉它目标仓库。
2. 把整个目录合并到目标仓库的 `.cursor/automations/benny/`，保留目标仓库独有的文件，有冲突就审 diff，不覆盖本地修改。
3. 在目标仓库提交的 `.cursor/settings.json` 里启用 pstack，只为了 `why`、`tdd`、`unslop` 和所需原则这些共享依赖。
4. 你自己的配置放在复制过来的包之外（比如 `.cursor/benny/`），从 `configuration.example.yaml` 和 `feature-map.example.md` 改起，这样刷新包时不会被覆盖。密钥放在密钥管理器或环境变量里。
5. 启用任何一个自动化之前，先提交 `.cursor/settings.json`、`.cursor/automations/benny/` 和不含密钥的配置。
6. 审每个新自动化的草稿，再发一条无害的测试报告，确认所有源频道的回复都留在原线程里。

FOR_AGENTS 还要求：用一个新的、以目标仓库为根的 agent 验证这些 pstack skill 能在项目范围内解析，不能把当前会话或用户级安装加载的算进去；第一次创建时，用 Cursor 内置的 `/automate` 分别建分诊和复现两个自动化，前一个完全交接后再开始第二个；没有你的明确要求，不创建也不更新任何自动化。

`FOR_AGENTS.md` 的写法很特别：全文用第一人称小写的「i want…」来写，像是你本人在对 agent 口述需求。<span class="mark guess">推断</span> 这可能是为了配合 `/automate` 流程，把这段意图直接转述进自动化的草稿里，因为原文要求「paraphrase this intent and the finished configuration into each draft」。

## 包里附带的脚本

| 脚本 | 位置 | 谁用 | 本书出处 |
| --- | --- | --- | --- |
| `watch-pr` | `skills/poteto-mode/scripts/watch-pr/` | Babysit 和 Shipping playbook 在 GitHub 上看 PR 状态 | 第 7 章 |
| `worktree-audit.sh` | `skills/poteto-mode/scripts/` | Worktree cleanup playbook 的第一步审计 | 第 8 章 |
| `log.sh` | `skills/show-me-your-work/scripts/` | show-me-your-work 写决策日志 | 第 9 章 |
| `statechart` 及其流水线 | `skills/statechart/scripts/` | statechart skill 检查模型、生成图 | 第 12 章 |
| `bootstrap.ts` | `skills/poteto-mode/scripts/` | 读到的 skill 文本里没有提到 | 无 |

<span class="mark open">原文没说清</span> 本书没有逐行读这些脚本的源码，也没读 statechart 的测试语料。`bootstrap.ts` 在 SKILL 文本里找不到引用，用途不明。

## 不在 pstack 里的东西

poteto-help 专门列了一份「Not in pstack」，因为这些名字经常和 pstack 一起出现：

| 名字 | 实际来源 | 在 pstack 里的角色 |
| --- | --- | --- |
| `/deslop` | `cursor-team-kit` 插件 | Opening a PR playbook 在每次提交前对 diff 跑它，清理代码里的 AI 腔 |
| `control-cli`、`control-ui` | `cursor-team-kit` 插件 | 驱动命令行或界面的控制工具 |
| `/loop` | Cursor 内置 | 长跑任务按完成条件反复执行 |
| `/create-skill` | Cursor 内置 | automate-me 和 Authoring a skill playbook 用它写 skill |
| `/orchestrate` | 不存在于 pstack | 斜杠菜单里出现它，是别的插件提供的 |
| 规划 skill | pstack 没有 | 用 Cursor 的 Plan Mode，或让 `/poteto-mode` 走 Multi-phase plan playbook |

指南第 5 页给了一句分工：`/deslop` 清理代码里的 AI 腔，`/unslop` 清理文字里的，`/no-comments` 把注释交给一个没写过它们的审阅者。

没装 `cursor-team-kit` 时怎么办？poteto-mode 本身没写，但指南第 5 页对 `/deslop` 给了替代办法：用大白话要求同样的结果，也就是删掉旁白式注释、没有依据的防护、死掉的兼容路径和无关的改动。`control-ui` 和 `control-cli` 缺失时怎么办，原文没有交代。<span class="mark open">原文没说清</span>

## 本书没有用到的部分

- `assets/` 目录里的指南配图。
- `skills/typescript-best-practices/references/patterns.md` 里的示例代码。
- benny 三个 skill 的逐节流程，以及 `templates/` 下的两个自动化提示词模板。
