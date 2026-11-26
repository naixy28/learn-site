---
title: 第 13 章 子技能（五）沟通与写作：让 agent 说人话
short: 13 沟通与写作
order: 13
part: 第三部分 子技能
summary: 八个管「说」和「写」的 skill。in-your-own-words、sharpen、reframe 帮你在动手前把任务想清楚；bro、ketchup、ketchup-video 帮你看懂 agent 已经做了什么；unslop 和 technical-writing 是写作标准，被别的 skill 反复引用。
sources:
  - skills/in-your-own-words/SKILL.md
  - skills/sharpen/SKILL.md
  - skills/reframe/SKILL.md
  - skills/bro/SKILL.md
  - skills/ketchup/SKILL.md
  - skills/ketchup-video/SKILL.md
  - skills/unslop/SKILL.md
  - skills/technical-writing/SKILL.md
---

## 先看结论

按时间分成两头：

| 时机 | skill | 一句话 |
| --- | --- | --- |
| 动手前 | in-your-own-words | 让 agent 复述它以为你要什么 |
| 动手前 | sharpen | 把任务做深，不做大，再改写提示词 |
| 动手前 | reframe | 教你行家的术语，再用它们改写你的描述 |
| 做完后 | bro | 把上一条消息用大白话再说一遍 |
| 做完后 | ketchup | 汇报你上次发言后发生了什么，列出等你拍板的事 |
| 做完后 | ketchup-video | 同 ketchup，但用带字幕的幻灯片视频 |
| 一直 | unslop | 删掉 AI 腔 |
| 一直 | technical-writing | 分层的技术写作标准 |

前四个短得出奇。bro 的正文只有三句，in-your-own-words 只有一句。它们更像是存好的提示词，方便你用一个斜杠命令调出来。

## in-your-own-words：先对齐目标

> [en] skills/in-your-own-words/SKILL.md
> Restate in your own words what you think the user's goals are and what problem they're trying to solve.
>
> [zh] 用你自己的话复述：你认为用户的目标是什么，他们想解决什么问题。

整个 skill 就这一句。用处是在 agent 动手之前，先看它理解得对不对。poteto-help 的提示词参考（references/prompting.md）也建议：报告很杂乱时，先让 agent 用自己的话、用大白话复述根本问题，再做别的。误读在写代码之前就能暴露出来。

## sharpen：做深，不做大

| 项 | 内容 |
| --- | --- |
| 做什么 | 回答四个问题，然后把你的提示词改写成要求「更深的版本」 |
| 输出 | 改写后的提示词 |

四个问题：

1. 这个领域的顶尖从业者在这里会做什么你没要求的事。
2. 他们会从什么最原始的材料入手，而不是别人已经消化好喂给你的东西。
3. 他们会用哪些具体的方法和工具。
4. 除了你我之外，有什么能证明结果是对的。

改写后的提示词要让 agent：能用实验解决的选择先做原型，按观察到的结果推荐；实验解决不了的产品或偏好选择，留给你决定。

## reframe：学会行家的词

| 项 | 内容 |
| --- | --- |
| 做什么 | 教你正在做的东西在行家口中叫什么，借邻近领域的词，再用这些词改写你的描述 |
| 起点 | 你自己的文件、代码和描述，不是摘要 |

你的描述可能对应多个问题时，先列出两三种可能，每种给一个命名它的术语和一个区分它的迹象，再挑最可能的那个讲，并说明为什么。

1. 给 8 到 12 个术语，按「对要做的东西改变多大」排序。每个包括：一句大白话含义、它对应你描述里的哪部分、一个这样用它的真实项目、论文或系统（附链接）、它让你能向 agent 提什么要求。
2. 挑 2 到 3 个解决过同样形状问题的邻近领域。说清哪些能搬过来、类比在哪里失效、带回哪些术语。
3. 指出你没提到但该关心的事。
4. 用新词改写你的描述。

每个链接都要打开确认它确实这样用这个词，确认不了就删掉。

## bro：说人话

> [en] skills/bro/SKILL.md
> Restate your last message. Stop using jargon and speak coherently. State it more simply and concisely, like one human talking to another.
>
> [zh] 重说你的上一条消息。别用行话，说得连贯些。更简单、更简洁，像一个人跟另一个人说话那样。

## ketchup：你不在时发生了什么

名字是 catch up（赶上进度）的谐音。<span class="mark guess">推断</span>

| 项 | 内容 |
| --- | --- |
| 做什么 | 汇报你在 `/ketchup` 之前写的最后一条消息之后，这个对话里变了什么；列出每件等你决定的事，让你只看回复就能决定 |
| 规矩 | 这一轮只读：不改代码，不启动应用或任务，不发布任何东西 |
| 口吻 | 借 bro 的口吻，不借它的任务。说「测试通过了」，不说「CI 绿了」 |
| 输出 | 一句开头、图、每件你要的事一行总结、行动项 |

关键概念是行动项（[[pb-action-item]]）：只有你能做的决定或步骤，比如产品选择、批准、不可撤销的操作、agent 没有的权限。agent 自己还能做的工作不算。绝不为了凑数编一个行动项。

### 回复长什么样

1. 一句短话，点明有什么在等你，或者说没有。
2. 先放图：工作产生的截图和视频，再放解释改动的图。图最多六个框，每框最多八个字。Markdown 表格不算图。
3. 每件你要求的事一条短句：结果是什么，是完成、还在跑、失败还是没检查。发现并修好的 bug 也要说。用说话的方式写，比如「搜索慢是因为缺了一个索引」，而不是「搜索评审：完成」。
4. 最多三行改变你认知的事，再用一行说 agent 自己还能做的剩余工作。
5. 行动项：问你要做的决定，给出它的推荐，附上链接、对用户的改变、推荐依据和风险。风险低也要写，比如「低风险：只改颜色」。

字数有约束：「发生了什么」控制在 100 字以内（不算图），每个行动项约 30 字。但行动项再多也不许为了字数压缩或合并。

> [en] skills/ketchup/SKILL.md
> Assume the user remembers their last message and nothing after it.
>
> [zh] 假定用户只记得自己的最后一条消息，之后的事一概不记得。

## ketchup-video：把汇报做成短视频

和 ketchup 一样，只是把「发生了什么」换成一段带字幕的幻灯片视频，行动项仍用文字放在下面。它的时间窗从你在 `/ketchup-video` 之前的最后一条消息算起，不从更早的 `/ketchup` 算。渲染视频（在仓库外）是对 ketchup「只读」规则的唯一例外。

- **幻灯片**：用工作产生的截图、录屏、diff 和数据，不用聊天里的描述。先写下你想让用户带走的那一句话，再每张幻灯片写一行。最多 10 张，越少越好。每张只讲一点，最好在同一张图上逐步变化，不要跳到不相干的图。幻灯片永远不能是列表、状态表或不相连的方框。
- **字幕**：每张一行，大约十个词，放在幻灯片下方等高的字幕条里，不遮挡内容。
- **渲染**：一个无声横版视频（比如 mp4），帧由幻灯片生成，不录屏。每张停留时间至少按「每三个新词一秒」算。
- **自检**：嵌入前每张取一帧在聊天尺寸下看字幕是否可读；按帧匹配测量停留时长，不用静帧检测器（它会把淡入淡出的尾巴也算成静止）。

渲染失败就用一行说明，只给出行动项。

## unslop：删掉 AI 腔

| 项 | 内容 |
| --- | --- |
| 做什么 | 编辑文字，去掉 AI 写作的痕迹（[[pb-ai-tells]]），保留意思和语气 |
| 谁在用 | poteto-mode 要求所有文字（包括回复）都过一遍；technical-writing、automate-me、blast-radius、recall、teach、show-me-your-work 也都点名用它 |

规则编号是固定的 id，别的 skill 会按编号引用，所以删掉的规则会留下空号。现在的编号从 3 跳到 33，中间缺 1、2、4、6、21。下面挑出主要几条：

| 编号 | 规则 |
| --- | --- |
| 3 | 句尾不要加没有事实的「-ing」短语（highlighting…、ensuring…） |
| 5 | 不要模糊的出处（「专家认为」），写明来源或删掉 |
| 7 | 不用 AI 词汇：additionally、crucial、delve、enhance、foster、landscape、pivotal、showcase、testament、underscore、vibrant |
| 9 | 不写「不只是 X，而是 Y」，直接说重点 |
| 10 | 别硬凑三点 |
| 11 | 一个东西一个名字，重复用 |
| 13 | 不用破折号，也不用括号代替，用句号或逗号 |
| 19 | 用直引号 |
| 20、22 | 不说聊天机器人套话（「希望对你有帮助」），不以夸奖或附和开头 |
| 24 | 最多一个模糊词：may |
| 26 | 不用抽象的比喻名词：substrate、wedge、vector、harness、surface、scaffolding、north star、flywheel 等，换成具体的词 |
| 27 | 说它做了什么，不说它给人什么感觉。给出机制或数字；删掉原封不动搬到别的项目文档里也成立的句子 |
| 29 | 用主动语态 |
| 32 | 有直白说法时，不用比喻、格言、拟人化的代码或比喻性动词 |

有意思的是第 26 条点名禁用 harness 和 surface，而 pstack 自己在 playbook 里大量使用这两个词（本书术语表里也收了它们）。<span class="mark open">原文没说清</span> 原文没解释这个矛盾。也许这条只针对「抽象的比喻用法」，而 pstack 里的 harness 指具体的测量或驱动脚本。<span class="mark guess">推断</span>

## technical-writing：分层的写作标准

> [en] skills/technical-writing/SKILL.md
> Write so a tired engineer understands on the first read.
>
> [zh] 写到一个疲惫的工程师读一遍就能懂。

它把四套已有的标准叠成四层：

| 层 | 来源 | 管什么 |
| --- | --- | --- |
| 先选模式 | Diátaxis | 一篇文档只用一种模式：教程（边做边学）、操作指南（达成目标的步骤）、参考（供查阅的事实）、解释（理解为什么）。只有解释可以带观点 |
| 对读者写句子 | Google 开发者风格 | 用「你」和现在时；说清谁做什么；指令用祈使句，条件放前面；标题用句子式大小写，每页一个 h1；顺序用编号列表，其他用圆点 |
| 一次装载一个陈述 | STE（简化技术英语） | 一句一个指令；指令超过约 20 词、其他句子超过约 25 词就拆；警告放在它保护的步骤之前；一个词一个意思 |
| 不留两种读法 | Global English | only、not 紧贴它修饰的词；每个 it、this 指向一个明确的东西；用句号，不用分号或破折号；不用习语和拉丁缩写 |

最后一节是仓库约定：每篇它碰过的文档都要过 unslop；PR 描述和提交信息也是写作，除 Diátaxis 外各层都适用；PR 正文是审阅者一分钟内能读完的简报，不贴日志、SHA 列表或指标表，改用链接；产品界面文字不算文档，按产品的文案规范；代码片段用 tab 缩进，任何数量或目录树的说法都要在落地的那个提交上为真，并附重新生成它的命令。
