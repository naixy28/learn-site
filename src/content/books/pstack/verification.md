---
title: 第 12 章 子技能（四）验证：给项目造一个能自证的工具
short: 12 验证
order: 12
part: 第三部分 子技能
summary: 五个和「证明代码真的能用」有关的 skill。create-verification-skill 为你的项目生成一个能像用户一样驱动应用的验证 skill，maintain-verification-skill 定期校正它；create-formal-verification-skill 用模型检查器等工具证明一条关键性质，maintain-formal-verification-skill 在代码变了之后把模型拉回一致；statechart 把 TLA+ 模型画成状态图。
sources:
  - skills/create-verification-skill/SKILL.md
  - skills/maintain-verification-skill/SKILL.md
  - skills/create-formal-verification-skill/SKILL.md
  - skills/maintain-formal-verification-skill/SKILL.md
  - skills/statechart/SKILL.md
---

## 先看结论

这一组 skill 不直接验证你的代码，而是生成一个「项目自己的」验证 skill，留在仓库里给之后的 agent 用。两条线各有一对「创建」和「维护」：

| 线 | 创建 | 维护 | 回答的问题 |
| --- | --- | --- | --- |
| 实测 | create-verification-skill | maintain-verification-skill | 这个功能像用户那样点一遍，能用吗 |
| 形式化 | create-formal-verification-skill | maintain-formal-verification-skill | 在规定范围内的每一种情况下，这条性质都成立吗 |

指南第 1 页（docs/guide/01-setup.md）说，在整本指南里，验证 skill 的回报最大：能检查自己工作的 agent 会一直干到检查通过，不能的 agent 会把每个结果都推回给你手工检查。

## create-verification-skill：生成一个会开你的应用的 skill

| 项 | 内容 |
| --- | --- |
| 做什么 | 为项目生成 `.cursor/skills/verify-<app>/`，让 agent 能启动真实应用、像用户一样操作、留下证据 |
| 什么时候用 | 项目没有脚本化的方式证明 UI、CLI 或服务的行为；setup-pstack 最后会主动提议 |
| 读者 | 下一个 agent，它会在任务中途冷启动地读这份 skill，从没见过这个应用 |

### 五步

1. **问仓库，不问你。** 从代码库回答：用户实际接触的是什么界面（网页、命令行、桌面、API、移动端、库）；应用怎么在本地启动（优先用仓库文档里的命令）；agent 怎么用程序驱动它（先找已有的 Playwright、expect 脚本、调试端口，再选通用方案）；能抓到什么证据；两个实例能不能并排跑。仓库现在就起不来，先修好或精确报告，别在坏的基础上写 skill。
2. **生成 skill。** 必须有 YAML 头，否则 skill 不会注册。正文六节：Launch（确切的启动命令、怎么判断已就绪、怎么关闭）、Doctor（一个只读的体检，[[pb-doctor]]）、Drive（用仓库里真实的选择器和命令）、Evidence（抓什么、放哪、证明标准）、Cleanup（只关自己启动的，绝不按进程名杀；清理不能删掉证据）、Helpers（附带的脚本要可执行，用法写在正文里）。
3. **播种功能地图**（[[pb-feature-map]]）。建 `features/README.md` 加每个用户可见功能一个文件，先挑最重要的 3 到 5 个。每个文件四个二级标题：`Sub-features`、`How to get to it (user POV)`、`Driving it with <harness>`、`Gotchas`。种子数据缺某个前提时，这条旅程就报失败，原因写进 Gotchas，绝不为了通过而削弱旅程。
4. **交付前自己跑一遍。** 按它自己的说明端到端跑一次：启动、体检、驱动一个功能、抓证据、清理。清理后确认证据还在。没执行过的 skill 是草稿，不是交付物。在替身环境（比如用容器代替全新虚拟机）里验证的，要列出替身做了而真实目标不会做的每个步骤。
5. 提示你之后用 maintain-verification-skill 保持地图诚实。

> [en] skills/create-verification-skill/SKILL.md
> exercise the real user path, not internal setters or test-only endpoints; capture the action and the resulting state, not just the final screen; verify side effects … alongside what's visible
>
> [zh] 证据标准的几条：走真实的用户路径，不走内部 setter 或只给测试用的接口；抓下动作和结果状态，不只是最后一屏；除了看得见的，也验证副作用（写了文件、插了行、发了消息）。

## maintain-verification-skill：功能地图一改代码就会烂

| 项 | 内容 |
| --- | --- |
| 做什么 | 定期巡检验证 skill 和功能地图：每个功能派一个读源码的子 agent，一次实机会话驱动每个功能，最多一个 PR 提交被证明的修正 |
| 结果三选一 | clean（全覆盖、无需改动，不开 PR）；changed（一个 PR）；blocked（说清卡在哪） |
| 编辑范围 | 只改验证 skill 自己的目录，永不改产品代码 |

关键分辨：地图描述的行为应用不再有了，要么是文档漂移（[[pb-drift]]），修地图；要么是产品回归，报告给你，别在文档里掩盖。

### 七步

0. 找目标：一个有启动、驱动两节和功能地图的项目 skill，通常在 `.cursor/skills/verify-*/`。有多个就问；一个都没有就停，指向 create-verification-skill。
1. 索引卫生：读 README，对照目录修正缺失、多余、重复或失效的条目。
2. 源码波：每个功能文件一个只读子 agent，并发跑。各自从源码解释功能，标出可能的漂移并附引用，交回一个实测配方。子 agent 不驱动应用，不改文件。
3. 对账：每个功能都要有返回。把重叠的配方合并成尽量少的应用状态；抽查引用的漂移；扫最近的改动，找地图里缺的用户界面，必须有具体源码路径才算缺。
4. 实机过一遍：即使源码看着没问题也必须做。全程由协调者亲自驱动，每个功能至少跑一次，并守住三条不变式：没体检过的实例不驱动，出了意外要重新体检；已抓的证据在每次清理后都还在；任何驱动启动的东西都不比它有用的时间活得更久。
5. 分诊：用户视角描述错了或缺了，是文档漂移，修；功能正常但工具驱动不了，是工具缺口，修；应用真坏了，是产品缺口，记给你，不进这个 PR。
6. 交付或停：changed 就开一个 PR，开之前重读每个改过的文件；clean 或 blocked 不开 PR，如实报告覆盖情况。

## create-formal-verification-skill：证明一条性质在每种情况下都成立

| 项 | 内容 |
| --- | --- |
| 做什么 | 找到仓库里「bug 代价最高、测试最难覆盖」的地方，形式化验证它的一条性质，留下一个项目本地的 verify skill |
| 什么时候用 | 「对这个竞态做模型检查」「证明这个不变式」；并发、重试、状态机、解析器、unsafe 代码需要比测试更多的东西时 |
| 读者 | 会在改动中途冷启动读它的 agent，以及不懂验证语言也要能信任结果的你 |

> [en] skills/create-formal-verification-skill/SKILL.md
> A test checks the cases that someone thought to write. Formal verification checks every case in a stated scope: every order of steps in a model, every input up to a bound, or every input.
>
> [zh] 测试只检查有人想到去写的情况。形式化验证检查规定范围内的每一种情况：模型里步骤的每一种顺序、某个上限以内的每一个输入，或者所有输入。

### 怎么选目标和工具

好目标是代码做出的一个承诺：打破它会伤到用户，而测试很少走到打破它的那种情况。选仓库里最强的那个目标，不选最容易验证的那个。

工具由问题决定。「事件会不会以坏的顺序发生」通常适合对设计的小模型做模型检查，不管什么语言，默认用 TLA+（[[pb-tla]]）。「代码本身对每个输入都正确吗」（内存安全、溢出、数据结构不变式）适合直接在代码上跑的验证器。这个语言没有验证器，就直说，并用生成的输入测试真代码，而不是手写一个函数模型。要求「任何规模都成立」、有上限不够的性质，可能需要证明。优先选仓库开发者能装能跑的工具。

### 好的验证长什么样

- **忠于代码。** 模型或证明的每个部分都指向审阅者能打开的代码；代码里的一个不可分步骤，模型里也是一步；名字来自这个仓库。
- **能失败。** 从没见它失败过的检查什么也证明不了。在一个故意弄坏的版本上（删一个检查、调换一步顺序）展示每条性质会失败。
- **发现就是发现。** 当前代码违反性质，就用代码的语言报告反例。不许削弱性质或模型直到通过，用户没要求就不改产品代码。
- **范围诚实。** 说清验证了什么、在什么上限和假设下、漏了什么。
- **不懂工具也能读。** 性质和危害各用一句大白话；反例讲成代码里的一串步骤。
- **重跑便宜。** 一条命令，版本可复现，跑得快到下个 agent 每次相关改动都愿意跑。
- **和代码同步。** 记录每个检查覆盖哪些文件和函数，以及最后一次确认验证仍描述代码时的提交号（[[pb-sync-commit]]）。

交付前，像下一个 agent 那样照着生成的 skill 跑一次，在真代码上做一个打破性质的临时改动，它必须抓到；再撤掉改动，确认检查回到原状。模型是 TLA+ 的，生成的 skill 要让下个 agent 用 `/statechart` 读结果，但只按名字引用，不复制它的命令和路径，因为这些会随版本和机器变。

## maintain-formal-verification-skill：代码变了，模型还对吗

> [en] skills/maintain-formal-verification-skill/SKILL.md
> When the code changes and the verification does not, the check can keep passing while it describes code that no longer exists. That pass is the dangerous case, because it looks like a proof.
>
> [zh] 代码变了而验证没变，检查可能一直通过，描述的却是已经不存在的代码。这种通过才最危险，因为它看起来像证明。

每个检查给一个结论：

| 结论 | 含义 |
| --- | --- |
| in sync | 上次同步后没有改动影响它所描述的东西，检查通过 |
| updated | 代码变了，验证已改成描述新代码，检查通过 |
| bug | 验证描述的是当前代码，而代码违反了性质。这是代码的问题，不是漂移 |
| blocked | 拉不回一致或跑不了，说清原因 |

一个检查可以同时是 updated 和 bug。

### 六步

1. **找检查。** verify skill 没有固定名字，按它做的事找：一个对具名代码跑模型检查器、证明器或其他验证器的项目 skill。收集每个检查的性质、覆盖的代码、上限和假设、运行命令、同步提交。一个都没有就停，指向 create-formal-verification-skill。
2. **原样跑一次**，记结果。这时的通过只说明旧描述仍成立，不说明代码正确；失败可能是漂移也可能是 bug，第 5 步再判。
3. **读每个改动。** 从同步提交 diff 到现在，读每条提交说明。也找被改名、拆分、移走的覆盖代码，以及写同一批字段的新代码。每个改动归为四类之一：无影响；验证不再描述代码（原来一步的变成两步、加了分支、新路径能到达受保护状态）；承诺被有意改变（要引用文档注释、测试、changelog 或提交说明作证据）；承诺可能被打破（代码变了，没证据说是有意的）。
4. **从代码更新，不从结果更新。** 重跑之前就按代码写好更新，不许按「怎样能通过」来塑造它。只有被有意改变的承诺才改性质，并写下旧措辞、新措辞和证据。
5. **重跑并判断。** 通过了：故意弄坏新代码，确认检查能抓到，再撤掉。失败了：把反例一步步对照真代码重放，某一步在代码里不可能发生，就是验证错了，修验证；每一步都能发生，就是 bug，指出引入它的提交，用代码的语言讲反例，一句话说危害。
6. **更新 verify skill**：覆盖范围、命令、上限、假设、同步提交。blocked 的检查不移动同步提交。

验证的更新单独成一个改动，和任何产品修复分开。

## statechart：把状态机画出来给人看

| 项 | 内容 |
| --- | --- |
| 做什么 | 检查一个 TLA+ 模型，画成 Mermaid 状态图（[[pb-statechart]]），报告走到每个违规状态的最短路径 |
| 什么时候用 | 产品流程、协议、服务这类在状态间移动的系统；想把一个 bug 展示成一条状态路径；poteto-help 说它适合给 PM 或设计师看 |
| 输出 | `chart.mmd` 状态图、每个 bug 一行（规则、读者能懂的那句话、报告里编号的路径）、模型没覆盖什么、重新生成的命令 |
| 运行 | `<skill dir>/scripts/statechart SPEC.tla [--config FILE] [--view FILE] [--out DIR]`，第一次运行会用 mise 安装 TLC 和 Java |

### 分工：命令做检查，你做措辞

> [en] skills/statechart/SKILL.md
> The chart shows how a system moves between states, in the words of the person who reads it. That person, the reader, decides whether the behavior is right.
>
> [zh] 这张图用读者的话展示系统怎么在状态之间移动。由读者来判断行为对不对。

写规格时：读者认可的每条规则写成一条 [[pb-invariant]]，模型里没有对应变量就加变量，绝不为了成立而削弱规则；`Next` 写成各个动作的析取，否则每一步都叫 `Next`；没有出口的状态会违反 `NoDeadlock`，正确的终止状态也一样，要加一个只在终止状态为真、什么都不改的动作。

需要判断的部分放在一个 view 模块里：`state(vars)` 决定每个状态显示成什么（字符串是平面图，数组是父子状态，对象是并行区域）；`step(action, from, to)` 决定每条箭头的标签，要写成用户看到发生的事，比如「你按下播放」，不写代码名或 TLA+ 动作名。

### 读报告

违规的状态带 `breaks` 标记；只有部分底层状态违规的带 `mayBreak`。TLC 会越过违规状态继续走，所以图里会出现 bug 之后的状态。箭头最好控制在 20 条左右，太多就先合并标签，再隐藏读者不需要的步骤，但要保证每个状态仍可达、每个有出口的状态至少保留一条出箭头，并在交接时说明隐藏了哪些。

模型描述的是代码时，交接前要把每条 bug 路径对照真代码重放，写成测试或实机复现，一个动作一步。复现不出来，先假定模型错了，直到证明不是。

渲染用 `pele@1.9.0` 这个 npm 包输出 SVG，细节在 `references/render.md`。
