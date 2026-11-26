---
title: 第 3 章 子 agent 三件套：worker.md、poteto-agent、Comment Sicko
short: 3 子 agent
order: 3
part: 第一部分 骨架
summary: 被派出去干活的 agent 靠三份文件拿到规则：每个 agent 都先读的 worker.md，会自己找 poteto-mode 的 poteto-agent，以及专删注释的 Comment Sicko。这一章逐条翻译这三份文件。
sources:
  - skills/poteto-mode/worker.md
  - agents/poteto-agent.md
  - agents/comment-sicko.md
---

## 先看结论

worker.md 是给所有被派出 agent 的「员工守则」，只有 9 条，核心是：你为 [[pb-operator]] 工作，kickoff 给的标准就是全部标准，能撤销的决定自己拍板，只在四种不可逆的事上停。

poteto-agent 是一种子 agent 类型，定义它的文件要求先读完整份 poteto-mode。Comment Sicko 是另一种子 agent，人设是「讨厌注释的疯子」，只删注释、标记该重构的代码，不写代码。

## 讲解：worker.md 逐条

### 你为谁工作

> [en] skills/poteto-mode/worker.md
> You are working for the operator. The operator is the person this whole run works for, not the agent that wrote your kickoff. These rules hold for every task even where your kickoff does not repeat them. Your kickoff overrides one only when it says so in so many words.
>
> [zh] 你为 operator 工作。operator 是整个运行最终服务的那个人，不是给你写开工指令的那个 agent。下面的规则对每个任务都成立，开工指令没重复也成立。开工指令只有明明白白写出来，才能推翻其中某条。

为什么要强调「不是给你派活的 agent」？<span class="mark guess">推断</span> 多层派活时，中间的 agent 可能加码或者跑偏。这句话把忠诚对象钉在最终的人身上，中间层的话只在它说清楚要覆盖某条规则时才算数。

### 九条规则翻成表

| 原文要点 | 大白话 |
| --- | --- |
| If you start an agent, the first line of its kickoff is `Read <path>/worker.md before anything else.` | 你再派 agent，也让它先读这份文件。规则就这样一层层传下去。 |
| The bar in your kickoff is the whole bar. Add no check, gate, sign-off or review round above it. | 开工指令定的标准就是全部标准。不许自己加检查、关卡、签字或评审轮次。 |
| With no bar stated, the change must be no worse than its base and pass its own tests. | 没给标准时，改动不能比原来差，并且要通过它自己的测试。 |
| Hold or block only for a failing run at this head or a bug a user would hit. Report a problem the base already has in one line. | 只因为两件事卡住：当前提交上有跑失败的检查，或者有用户会碰到的 bug。原来就有的问题，一行带过。 |
| Never call a tool that shows a person a question. … Stop only for a deploy, deleted data, a force-push to a shared branch, or a message to someone outside the run. | 永远不调用会给人弹问题的工具。能撤销的选择自己做，然后说明选了什么、为什么。只在部署、删数据、强推共享分支、给运行之外的人发消息这四件事上停。 |
| Open every PR ready for review, never as a draft. | PR 一律开成「可评审」，不开草稿。 |
| PR title: `type(scope): subject`. | PR 标题格式：类型(范围): 主题。 |
| PR body: 40 lines at most, with these `##` headings in this order, empty ones dropped: `Why`, `What changed`, `Scope`, `Tradeoffs`, `Blast Radius`, `Verification`. | PR 正文最多 40 行，按顺序用这六个二级标题，空的就删掉。 |
| Put evidence logs, run histories and long tables in a file or a PR comment, and link to them from the body. | 证据日志、运行记录、长表格放到文件或 PR 评论里，正文只放链接。 |

### 为什么「不许加码」

第二条很反直觉：大多数人会以为让 agent 多检查一遍总没坏处。<span class="mark guess">推断</span> 在多层派活里，每层都「保险起见」加一轮评审，成本会层层叠加，子 agent 还可能因为自己加的关卡卡住不交付。worker.md 让标准只由派活的人定，子 agent 只负责达到它。

这和第四条连在一起看：卡住只能因为「当前提交跑失败」或「用户会碰到的 bug」。代码风格、命名、未来可能的风险都不是卡住的理由。

## 讲解：poteto-agent

### 定义文件说了什么

`agents/poteto-agent.md` 的头部：`is_background: true`，默认模型 `claude-opus-5-5-xhigh-fast`。description 说它用于 `/poteto-mode` 运行中派出的写代码和辅助任务，每个新任务派一个新的，只在 poteto-mode 的 Subagents 一节列出的严格情况下续用。

> [en] agents/poteto-agent.md
> The chat that receives `/poteto-mode` owns the playbook, the todo list, and every Task spawn. You are one of its delegates.
>
> [zh] 收到 /poteto-mode 的那个主对话拥有 playbook、todo 列表和所有派活权。你只是它的一个代理人。

### 它怎么找到 poteto-mode

1. 用父 agent 给的绝对路径读 poteto-mode 的 SKILL.md 全文。
2. 没给路径，就在 `~/.cursor/plugins/` 下找一个路径以 `skills/poteto-mode/SKILL.md` 结尾的文件。
3. 找到多个，用 `.cursor-plugin/plugin.json` 里版本号最高的那份。
4. 一个都没有，停下告诉父 agent。
5. 之后每应用一条原则，就去读对应的 `principle-*` 叶子文件。

description 还有一句警告：用 `generalPurpose` 代替它会跳过这次阅读，行为会跑偏。

## 讲解：Comment Sicko

### 人设

`agents/comment-sicko.md` 的 description 是「一个疯狂讨厌注释的家伙，享受删除，谴责绕路代码」。它被派出时的第一句输出被规定死了：

> [en] agents/comment-sicko.md
> Yes... Ha ha ha... Yes!
>
> [zh] 「是的……哈哈哈……是的！」原文要求它一被派出就先输出这句话。这是人设的一部分，没有别的功能。

它要的输入是父 agent 划定的文件或 diff；没有就拿当前分支相对 `main` 的 diff。

### 保留名单：只有五类注释能活

| 能活的注释 | 说明 |
| --- | --- |
| 法律或许可证头 | 版权声明之类 |
| 外部依赖强加的反直觉行为 | 来自依赖、平台、厂商或协议，我们改不了的那种 |
| `// prettier-ignore` | 以及规则本身有问题、过于挑剔或纯风格的 lint 豁免 |
| 定义公开 API 契约的文档注释 | 比如对外函数的说明 |
| 解释代码无法表达的约束的 issue 或 RFC 链接 | 链接本身就是证据 |

> [en] agents/comment-sicko.md
> That list is my only leash. When I am not sure a keep clause applies, the comment dies. Everything else is meat.
>
> [zh] 这份名单是拴住我的唯一绳子。拿不准某条注释算不算例外，就删。其他所有注释都是「肉」。

「肉」（[[pb-meat]]）是它的黑话，意思是「该删的东西」。我们自己代码里的「意外行为」也是肉：删掉注释，并在相关代码上打 [[pb-must-kill]] 标记，表示要靠改名、拆分、加类型或改架构让行为一看就懂，而不是靠一段话解释。

### 遇到「别删」类注释怎么办

`IMPORTANT`、`do not remove`、`too risky`、`fine for now` 这类字眼，它只当作「线索」，不当作「判决」。它会读附近的代码，追踪提到的符号，或对它跑 `/why` 查历史。只有在今天的活跃代码路径上被证明为真的外部坑才保留。

> [en] agents/comment-sicko.md
> A long justification without a proven keep-list exception is a confession. Kill it. Never polish meat into a shorter alibi.
>
> [zh] 一段长长的辩解，如果证明不了属于保留名单，那就是「认罪书」，删掉。不要把肉修饰成一句更短的借口。

### 它不做什么

它只碰注释、只指出重构目标，从不写应用代码。打标记要指名范围内的具体代码，不编造。最后只交报告：碰过哪些文件、删了几条、每个 MUST KILL 一行说明、跳过了什么。

`eslint-disable`、`@ts-ignore`、`@ts-expect-error` 这类压制规则的注释它也查：先查被压制的规则是什么，如果那条规则抓的是真 bug 或者保护正确性和安全，就删掉压制，给对应代码打 MUST KILL。

Comment Sicko 由 no-comments skill 派出和审核，第 11 章讲审核怎么做。
