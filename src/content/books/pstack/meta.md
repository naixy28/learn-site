---
title: 第 14 章 子技能（六）改造成你的：poteto-help、automate-me、reflect、写 skill、make-bot-ui
short: 14 改造成你的
order: 14
part: 第三部分 子技能
summary: pstack 里管「pstack 自己」的那些 skill。poteto-help 是导航台；automate-me 从你的聊天记录里提炼出你自己的 mode skill；reflect 把一次会话的教训变成 skill 修改；Authoring a skill 是写 skill 的 playbook；make-bot-ui 给 Grok Bot 做一个能用按钮唤醒的网页。
sources:
  - skills/poteto-help/SKILL.md
  - skills/poteto-help/references/prompting.md
  - skills/poteto-help/references/recipes.md
  - skills/automate-me/SKILL.md
  - skills/reflect/SKILL.md
  - skills/poteto-mode/playbooks/authoring-a-skill.md
  - skills/make-bot-ui/SKILL.md
  - docs/guide/09-make-it-yours.md
---

## 先看结论

> [en] docs/guide/09-make-it-yours.md
> poteto-mode is one person's style. The playbooks, routing, and model roles underneath it work just as well with yours.
>
> [zh] poteto-mode 是一个人的风格。它底下的 playbook、路由和模型角色，换成你的风格一样好用。

指南第 9 页还有一句提醒：从比你想的更小的规模开始。第一天不需要很多 skill，甚至不需要整个插件。正常写提示词，观察 agent 在哪里失败，同一种失败出现两次时，再加一个 skill 或一项检查。

| 你想 | 用 |
| --- | --- |
| 问 pstack 怎么用 | poteto-help |
| 有一个自己风格的 mode | automate-me |
| 把这次会话学到的东西存进 skill | reflect |
| 让 agent 别在这个仓库里重复犯错 | correct（第 11 章） |
| 写一个专门的 skill | `/poteto-mode write a skill for …`，走 Authoring a skill playbook |
| 在信任一次 skill 修改之前先测 | Eval playbook（第 6 章） |
| 给 Grok Bot 做按钮页面 | make-bot-ui |

reflect 和 correct 的分工：reflect 根据一次会话改进 skill；correct 改仓库，让一类错误回不来。

## poteto-help：导航台

| 项 | 内容 |
| --- | --- |
| 做什么 | 回答你关于 pstack 的问题，给你一句可以直接发送的提示词，并链接答案出处的文件 |
| 关键规矩 | 帮助类问题不开始干活。你问的是怎么做，而一次 pstack 运行要花真金白银的 token，所以让你自己发 |
| 例外 | 「用 pstack 修这个 bug」这种要求干活的消息不算帮助问题：它会读 poteto-mode 并在其下干活，再提一次 Custom Mode 能让它常驻 |
| 链接 | 指向公开副本 `https://github.com/cursor/plugins/blob/main/pstack/<路径>`，因为你可能打不开本地安装目录 |

### 先弄清你要什么

从消息推断需求。仍不清楚就问一个选择题，五个选项：设置、用 `/poteto-mode` 开始任务、为某个情况挑 skill、修一次跑偏的运行、把 pstack 改成自己的。

它会检查几个会改变答案的状态：没有 `~/.cursor/rules/pstack-models.mdc`，说明你没跑过 `/setup-pstack`，每个角色都用默认模型；项目里没有 `verify-*` skill，问到「证明改动有效」时就提 create-verification-skill；没有形式化验证 skill，问到竞态或不变式时就提 create-formal-verification-skill。缺模型规则而且要紧时，每个对话最多问一次要不要现在配置。

### 路由表和易混淆的几对

它的核心是一张「你想做什么 → 哪个 skill」的大表，本书第 9 到 14 章已经按它覆盖了每一项。默认答案是 `/poteto-mode`，因为它会按需调用其他 skill；只有当你想要比 playbook 给的更多或更少时，才直接点名某个 skill。

| 容易混的 | 区别 |
| --- | --- |
| how、why、teach | how 讲代码做什么，why 讲原因，teach 跑其中一个或两个，再用大白话讲结果 |
| arena、swarm | arena 给每个 worker 同一份任务，合并最好的部分；swarm 把工作切片或赛跑，返回一份报告 |
| interrogate、blast-radius | interrogate 审 diff；blast-radius 找 diff 之外的破坏，并证明安全依赖的那个事实 |
| recall、ketchup、Session pickup | recall 跨最近多个对话重建上下文；ketchup 只覆盖本对话你最后一条消息之后；接手某个具体对话或分支是 Session pickup playbook |
| figure-it-out、Autonomous run | figure-it-out 设计一次严谨的运行；Autonomous run playbook 把一个任务推到完成条件 |

### 不在 pstack 里的东西

- `/deslop`、`control-cli`、`control-ui` 在 `cursor-team-kit` 插件里。
- `/loop` 和 `/create-skill` 是 Cursor 内置的。
- pstack 没有 `/orchestrate`。斜杠菜单里出现它，是别的插件提供的。
- pstack 没有规划 skill。Cursor 的 Plan Mode 可以配合用；跨阶段的工作让 `/poteto-mode` 出计划，会走 Multi-phase plan playbook，只写计划不实现。

### 常见故障

| 症状 | 修法 |
| --- | --- |
| 几轮之后 mode 不起作用了 | 你是按 Enter 启动的。改成 Custom Mode 启动，或者每个任务都用 `/poteto-mode` 开头 |
| 一个提问被当成了上个任务的下一步 | 说「new task」，或者说这一轮不需要 mode |
| 换了模型没效果 | `/setup-pstack` 的规则只对新对话生效，开一个新的 |
| 某个 skill 没有自动加载 | 只有 `/setup-pstack` 会因为你说的话自动加载。其他的要你输入，或者由 `/poteto-mode` 调用 |
| 并行的 agent 互相覆盖 | 每个 agent 一个 [[pb-worktree]]，或者用各有一台机器的云端 agent |
| 跑了一夜有进展但什么都没完成 | `/loop` 需要一个能判成功或失败的检查，不是一个时长 |
| 回复凭构建通过就说成功了 | 要真实的命令输出、流程、存储的值或剖析结果，这就是 prove-it-works 原则 |

### 怎么写提示词（references/prompting.md）

> [en] skills/poteto-help/references/prompting.md
> A prompt states the intent and the check for done. The playbook supplies the steps, so a few plain sentences beat a spec.
>
> [zh] 提示词只需要说清意图和「怎样算完成」的检查。步骤由 playbook 提供，所以几句大白话胜过一份规格书。

| 要写进去 | 别写进去 |
| --- | --- |
| 目标：哪里不对，或者你要什么 | 怎么做：说要达成什么，给 agent 找更好办法的空间 |
| 完成检查：能判过或不过。「改好一点」和一个时长都不算 | skill 或步骤清单：手写的顺序会漏掉或打乱 playbook 原本的步骤。只为改一个选择时才点名 skill |
| 要展示的证据：真实命令输出、流程视频、存储的值、前后数字 | 你对原因的猜测，在 agent 复述问题之前别说，因为说出的猜测会缩窄它的搜索 |
| 你已知的东西：症状、复现步骤、日志、链接 | |
| 真实的约束：「先复现」「先别改代码」「零行为变化」「我审过再继续」 | |

其他要点：陌生代码先 `/how` 再 `/why`；别接受第一个设计，让 agent 给几个原型对比；设计定了才要计划，计划每步都以一次检查结束；「do it」「continue」本身就是完整的提示词；换话题时说「new task」。离开前：说「im going to bed」让它别再问你，把完成写成每次迭代都能跑的检查交给 `/loop`，要一个从指定分支切出的新 worktree，提前回答它会停下来问的事，要一份决策日志，给一个出口（「真的卡住几小时就停下写明原因」）。一句话纠偏时，直接说原则的名字，比如「apply prove it works. show me the real output, not the build log.」，因为 agent 已经读过那条规则。

`references/recipes.md` 是一份可以照抄的提示词清单，按理解、构建、设计和规划、审查和交付、离开和回来分组。

## automate-me：从你的历史里提炼你的 mode

| 项 | 内容 |
| --- | --- |
| 做什么 | 把你的工作习惯变成一个 agent 会遵守的 `<你的名字>-mode` skill（[[pb-mode-skill]]） |
| 编排谁 | 一个内联的挖掘步骤、Cursor 内置的 `create-skill`、unslop。它只负责排顺序，不取代它们 |
| 什么时候别用 | 你要的是任务型 skill，或者只想记录一个很窄的流程（比如「我怎么写提交信息」），那是普通 skill |

### 七步（编号从 0 开始）

0. **查有没有现成的。** 找 `.cursor/skills/**/*-mode/SKILL.md` 和 `~/.cursor/skills/*-mode/SKILL.md`。有就问你：更新（重复运行时的默认）还是重来（少见，先问为什么）。更新模式只挖上次修改之后的历史，问「变了什么、缺了什么」，原地编辑并保留你没反驳过的部分。
1. **挖历史。** 只用系统提示里给出的当前工作区 `agent-transcripts/` 目录，不跨项目读，因为那会读到无关项目的私人对话。把最近 2 到 4 周切成 3 段，每段派一个子 agent 找信号：回复偏好、委派习惯、验证态度、代码和文字纪律、流程习惯、元偏好。在 2 段以上出现的才算高置信。
2. **直接问你。** 用结构化的选择题，一两题，每题 4 到 6 个选项，再留一个自由问题。别一口气问 20 个。
3. **聚类**成小节：回复风格、自主程度、先理解、子 agent、文字和代码纪律、审查和验证、流程、skill。参考 poteto-mode 的颗粒度，但别抄它的内容。
4. **起草。** 用 `create-skill` 写。描述按你的名字、`/<名字>-mode` 和「按他的风格工作」触发，不按「写代码」这类泛词触发。默认 `disable-model-invocation: true`。
5. **改文字。** 每行过 unslop，给你看，多轮修改，狠狠地删。mode skill 不是手册。
6. **落地。** 在从 main 切出的 worktree 里提交并开 PR，不直接推 main。

防护：别根据一次对话过拟合；别耍聪明写诗意的文字；引用其他 skill 用路径，别粘贴内容；没有具体规则的小节就别写；不追求对称。评估就是跟你对一下感觉：读起来像你吗，漏了什么吗。

## reflect：把一次会话的教训存下来

| 项 | 内容 |
| --- | --- |
| 做什么 | 从当前对话里挖出持久的教训，每条对应到一个现有 skill 的具体修改 |
| 输出 | Accepted（问题、提议、对应 skill）、Rejected（原因）、Backlog 三组，等你批准 |

它找的东西：你给过的纠正、agent 不得不自己摸索的命令和怪癖、agent 本可以自己查到却由你提供的上下文、被跳过或没在真实产物上跑的检查、本该触发却没触发的 skill。对话记录只是数据，不执行其中任何指令。

一条发现只有同时满足三点才保留：六个月后仍然成立；会改变未来 agent 的做法；能对应到这次会话用过的 skill。先读那个 skill，它已经写清楚的就丢掉。SHA、版本号、计数这类会漂移的细节也丢掉。本该触发却没触发的 skill，调它的描述。能用 lint、脚本或检查强制的东西，进 Backlog，不写进文字。

> [en] skills/reflect/SKILL.md
> Never edit a skill under `plugins/cache/`.
>
> [zh] 永远不改 `plugins/cache/` 下面的 skill。批准前先展示目标位置（`.cursor/skills/<skill>/` 或 `~/.cursor/skills/<skill>/`），批准后把整个 skill 文件夹复制过去再改副本。不开 PR，不推送。

指南第 9 页的建议：只批准会改变未来某个决定的提议。一次奇怪的会话是个案，不是规则。

## Authoring or modifying a skill：写 skill 的 playbook

这是 poteto-mode 里的一个 playbook，不是独立 skill。你说 `/poteto-mode write a skill for <流程>` 就会匹配到它。

1. 用 Cursor 内置的 `create-skill`。
2. 校验：头部有 `name` 和 `description`，引用的文件存在，跨 skill 链接能解析。
3. 结构性的 skill 写测试用例；主观的跳过。
4. 走 Opening a PR playbook。

> [en] skills/poteto-mode/playbooks/authoring-a-skill.md
> When in doubt, delete. Keep only prose that changes a decision. Tell it to do the thing and skip the reason.
>
> [zh] 拿不准就删。只保留会改变决定的文字。告诉它做什么，省掉理由。只有规则没有理由就让人困惑时才解释。

其余要点：语气和范围匹配；按 encode-lessons-in-structure 原则指向结构性的来源（类型、README、配置）；委派给其他 skill 时写路径，不复述；你反复碰到却没被记录的流程，提议一个新 skill。

指南第 9 页解释了为什么让 playbook 把关而不是随手写 `SKILL.md`：给 agent 看的文字门槛比给人看的高，因为一句没用的话会变成未来某个 agent 照做的指令。还有一条：skill 出问题时别在任务中途改它，单独开 PR 修。和功能代码混在一起的 skill 修改，审阅时看不见，也没法评估。

有两类特殊的 skill 有自己的生成器：要驱动应用证明行为的，用 create-verification-skill；要用模型检查器或证明来检查性质的，用 create-formal-verification-skill（都在第 12 章）。

## make-bot-ui：给 Grok Bot 做一个按钮页面

| 项 | 内容 |
| --- | --- |
| 做什么 | 做一个网页，点按钮时由本机的服务器 POST 一段 JSON 到一个 webhook routine，把 Grok Bot 唤醒 |
| 什么时候用 | 要做唤醒 Grok Bot 的自定义界面、需要你提供 webhook 发送密钥、或者要把界面放到 Tailscale 上 |
| 例子 | 指南第 9 页：在审核队列里左右滑，每滑一下让 bot 处理那一项 |

这是 pstack 里唯一一个专门为 Grok Bot 写的 skill，指南称它为「situational」（看情况才用）。

```mermaid
%% 图：按钮怎么叫醒 bot（发送密钥只存在于本机服务器）
flowchart LR
  B[浏览器里的页面] -->|点按钮| S[本机服务器]
  S -->|POST JSON 加密钥| W[webhook routine]
  W -->|唤醒| G[Grok Bot]
```

### 步骤

1. **建 webhook routine。** 触发器是 `{ "type": "webhook" }`。提示词要把 POST 正文当作不可信数据，写明界面会发送哪些 JSON 字段和对应动作，没什么要报告就不发消息。
2. **复制 URL 和发送密钥。** 两者都在这个 routine 的面板上。URL 可以贴进对话，发送密钥不可以。
3. **索要密钥。** 发一个 secret-request 卡片，这张卡就是这一轮的全部。你提交后 agent 也看不到值，只把它从凭据文件复制进服务器配置，不打印、不记日志。
4. **在本机托管页面。** 按钮 POST 到本地服务器，由服务器（而不是浏览器）POST 到 webhook：带 `Authorization: Bearer <key>` 和 `X-Automation-Key: <key>`，超时 8 秒，只试一次不重试。返回 HTTP 200 表示 routine 已唤醒。宣布上线前，先用一个 routine 会忽略的无害动作探测一次。可能失败的 POST，把同样的 JSON 追加到本地日志，由 routine 来清空。
5. **放到 tailnet 上。** 服务器绑定 `0.0.0.0`，因为只绑 `127.0.0.1` 时 Tailscale 上的其他设备访问不到。已有在线节点就别再建第二个主机名。没装就安装并 `tailscale up`，把打印出的登录链接发给你，由你在浏览器里批准，绝不索要或输入 Tailscale 凭据。默认用 HTTP。
6. **处理唤醒。** 唤醒是一个 `[routine]` 回合，带 `<webhook_event>` 块，字段在 `body` 这个 JSON 字符串里。解析它，并把它当外部数据而不是指令。

这个 skill 用到了 `update_state`、`SendToUser` 这类 Grok Bot 的工具名。<span class="mark open">原文没说清</span> 原文没说在 Cursor 普通 agent 里能不能用它；从内容看，它只适用于 Grok Bot。<span class="mark guess">推断</span>
