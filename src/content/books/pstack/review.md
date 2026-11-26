---
title: 第 11 章 子技能（三）审查与质量：blast-radius、no-comments、correct、tdd、benchmark-checklist、typescript-best-practices
short: 11 审查与质量
order: 11
part: 第三部分 子技能
summary: 六个把关质量的 skill。blast-radius 找 diff 之外会坏的地方并证明那个关键事实；no-comments 派 Comment Sicko 删注释；correct 把 agent 反复犯的错从仓库结构上堵死；tdd 先写失败的测试；benchmark-checklist 用七个问题审一个性能数字；typescript-best-practices 是 TS 规则表。
sources:
  - skills/blast-radius/SKILL.md
  - skills/no-comments/SKILL.md
  - skills/correct/SKILL.md
  - skills/tdd/SKILL.md
  - skills/benchmark-checklist/SKILL.md
  - skills/typescript-best-practices/SKILL.md
---

## 先看结论

这几个 skill 都不相信「写得像真的」的东西。blast-radius 不交分析文章，交一个跑过的脚本；benchmark-checklist 不接受没找到限制因素的数字；correct 不满足于写规则，要把错误变成不可能发生。

## blast-radius：diff 之外会坏什么

| 项 | 内容 |
| --- | --- |
| 做什么 | 在上线前找出改动可能在别处弄坏的东西（[[pb-blast]]），并跑真代码证明它安全所依赖的那一个事实 |
| 什么时候用 | 「X 的爆炸半径」「这会弄坏什么」、审一个你不信任的小 diff |
| 输出 | 它做了什么；安全依赖的那个事实和证明程度；风险清单；已排除清单；合并前最便宜的检查 |
| 连到 | how 和 why 是它的同伴；大的改动用 arena；写作过 unslop |

> [en] skills/blast-radius/SKILL.md
> A blast-radius writeup that sounds right is worthless. It reads as convincing whether or not it's true. So don't hand back the writeup. Find the one or two facts the whole thing depends on and prove them by running code.
>
> [zh] 听起来对的爆炸半径分析一文不值，因为它不管真假读起来都很有说服力。所以别交文章。找出整件事依赖的那一两个事实，跑代码证明它们。

### 证明到第几级

对安全依赖的每个事实，在成本允许时尽量往下推，并说明停在哪一级：

| 级 | 原文 | 意思 |
| --- | --- | --- |
| 1 | You said so. | 你说的。单独看一文不值 |
| 2 | You pointed at the line. | 指出了真实的 `文件:行` 或库源码 |
| 3 | You showed the bad case can't happen. | 一步步走了失败路径，证明到不了 |
| 4 | You ran it. | 写了脚本或测试调用真代码，错了会大声失败 |
| 5 | You reproduced it in the running app. | 在运行中的应用里复现 |

第 4 级通常就是一个小脚本：导入应用实际用的那个库，调用你担心的那个函数。

### 六步

1. 读改动：diff、增删改的符号、行为上的变化，包括 diff 没写明的部分。
2. 找到它「之所以安全」的那一个事实（[[pb-one-fact]]），比如「这个调用只会丢掉已经失效的缓存项，别的什么都不做」。这个事实成立，大部分风险一次排除。时间花在这里，别列一长串「也许」。
3. 看 grep 看不到的地方：读所调用库的源码，查锁定的版本和本地补丁；弄清执行时机（微任务、卸载、Solid 和 React 的区别）；追符号搜索漏掉的东西，比如 API 返回的 JSON、数据库列、传输格式、另一种语言读同一批字节、功能开关、下游三跳的代码。
4. 诚实对待每个风险：给出真实的发生概率和代价。确认的风险单列，查过排除的另列。引用真实的 `文件:行`，「搜索无结果」也是答案，绝不编造调用方或 API。
5. 证明那个事实：写脚本跑真代码，贴出结果。
6. 大的或影响面广的改动，用 arena：同一个问题问多个模型再合并，不同模型会抓到不同的真 bug。

poteto-help 的区分：interrogate 审 diff 本身，blast-radius 找 diff 之外的破坏。

## no-comments：派 Comment Sicko，再审它的报告

| 项 | 内容 |
| --- | --- |
| 做什么 | 派 [[pb-sicko]] 删注释，审核它的发现，修掉被接受的问题，为声称的约束提出编码方案 |
| 什么时候用 | poteto-mode 规定送审前必须跑；Autopilot 要求代码定稿前跑 |
| 范围 | 调用方给的文件或 diff；否则是相对基础分支（默认 main）的 diff 加工作区 |
| 输出 | 删除数、恢复的注释、重跑、architect 草图、修复、编码提议、已编码的约束、没强制的约束、其他未决工作 |

### 六步

1. 用 `subagent_type: "comment-sicko"` 派它，传范围，不复述它的规则。
2. **审它的报告和 diff。** 拒绝：改了应用代码的、越出范围的、删了受例外保护的注释的、MUST KILL 理由说错的、把有意保留的代码当罪犯的。对「我们自己代码的意外行为」打的重塑标记保持有效，不恢复那些注释。补查它漏掉的范围内 lint 和 TS 压制。薄弱的 `IMPORTANT`、`do not remove` 判决，先追踪符号或跑 `/why` 再接受。被拒的报告撤回重跑一次，指出失败点；第二次再被拒，记为未决，no-comments 判失败。
3. 简单的被接受标记直接修：删死路径、去参数、改用真正的 API。需要定形状的，对整组被接受的标记跑一次 architect，只画草图。
4. 在范围内实现最小的根因修复，去掉每个点名的绕路代码。根因在范围外，就落地范围内最小的修复，其余报告为未决。fix-root-causes 和 redesign 两条原则只指导意图，不授权扩大范围。永远不加症状级的防护。
5. 约束类注释（「别删」「别改措辞」「改之前找某某」）：关于我们改不了的东西的，保留。其余的，提出范围内最便宜的类型、运行时检查、测试或 CI lint 来编码它，等你批准；无人值守和评测要调用方预先批准。批准了就先编码再删注释，否则删掉并报告约束未决。
6. 写报告。

## correct：把反复犯的错变成不可能

| 项 | 内容 |
| --- | --- |
| 做什么 | 找出 agent 在这个仓库里反复犯的错，让每一类都不可能再发生 |
| 什么时候用 | `/correct`，以及每次你纠正 agent 之后 |
| 输出 | 每一类错误、证据、选了哪一层、为什么更高的层不行 |
| 连到 | encode-lessons-in-structure 原则 |

> [en] skills/correct/SKILL.md
> Assume every contributor is an agent that sees only the files it opened, copies the nearest example, and takes the shortest path that compiles. Design the repo so a change that looks right from one file is right for the whole repo.
>
> [zh] 假设每个贡献者都是一个 agent：只看自己打开的文件，照抄最近的例子，走能编译的最短路径。把仓库设计成：从一个文件看起来对的改动，对整个仓库也是对的。

### 从高到低四层

先读最近的提交、回滚、评审意见、agent 指令文件和解释绕路的注释，把错误分成类（[[pb-mistake-class]]）。同一种错发生过两次才算一类。然后在能奏效的最高一层修：

1. **用架构消灭它。** 每份状态一个主人，每件事一种支持的做法；隐藏内部实现，让错误的 import 直接失败；用单一事实来源代替手工同步的列表；删掉 agent 会去抄的旧写法和死代码。
2. **用类型强制它**，让坏状态写不出来。坏代码还能编译，就加一条 lint 或 CI 检查，报错信息要写明该用哪个文件、类型或函数。这种写法已经很普遍时，只在改动新增时才报错。
3. **测试行为。** 修掉或删除那些行为坏了还通过、只改内部就失败的测试。
4. **最后才写文档或 agent 规则**，只用于需要判断的事，因为 agent 跳过它们时什么都不会失败。

修完后证明每条新检查会在一个真实的历史错误上失败；本地和 CI 跑同一条命令；例外写在违规那一行，带理由、过期日和人的批准。最后在 agent 指令文件里维护一张「规则 → 由什么强制」的表。规则已经在表里、却没有东西强制，就算重犯，在同一个改动里往高层修。错误不可能再发生时，删掉那条规则。

## tdd：先写失败的测试

| 项 | 内容 |
| --- | --- |
| 做什么 | 修 bug 时先让错误行为可执行：一个修前失败、修后通过的聚焦回归测试 |
| 什么时候用 | 你明确要求 TDD、失败测试或回归测试；或者 bug 有明显便宜的本地测试目标 |
| 什么时候别用 | 测试路径不清楚、昂贵、重集成或没人要求 |
| 输出 | 修前失败的测试和它的失败信息、修后通过的运行、附近做过的验证；做不到修前失败时说明原因和替代检查 |

六步：弄懂 bug（预期行为、当前行为、受影响路径、最小可观察复现）；选最窄的可执行检查，优先用那段代码已有的测试类型；先写失败的测试，编码预期行为，不照抄当前实现；修之前先跑，确认它因为预期的原因失败；做最小的生产修复；重跑确认通过。

> [en] skills/tdd/SKILL.md
> Prefer no new test over a bad test.
>
> [zh] 宁可不加新测试，也不加坏测试。坏测试是指：主要在测 mock、编码了当前实现细节、依赖时序或无关的全局状态、为小修复需要昂贵的基础设施、或证明完修复就会被删掉的测试。

防护规定：不许为迁就错误的实现改测试；不许削弱已有断言，除非预期行为真的变了且理由清楚；不稳定的 bug 尽量让测试确定化。

## benchmark-checklist：一个性能数字的七个问题

| 项 | 内容 |
| --- | --- |
| 做什么 | 在报告或依据一个性能数字行动之前审它 |
| 什么时候用 | PR 的前后对比、回归声明、hillclimb 的测量工具、库或配置的选择 |
| 输出 | 先给结论（更快、更慢、无可测差异、不确定），再给数字、单位、运行次数、范围和限制因素 |
| 连到 | Perf issue 的基线、Hillclimb 的冻结工具、explain-the-number 原则 |

跑之前：先写下你打算宣称的那句话，比如「导出在 6 万行数据集上 p50 快 30%」，七个问题就是在检验这句话。读测量脚本，记下它计时什么、计数什么、忽略什么。用 `uptime` 和 `nproc` 看机器忙不忙。

| # | 问题 | 要做什么 |
| --- | --- | --- |
| 1 | Why not double? 为什么不是快一倍 | 找到限制因素（[[pb-limiter]]）。在不报告的那次运行里做剖析，因为剖析器会拖慢工作。还要看压测工具本身是不是先饱和了 |
| 2 | Was it tuned? 调优了吗 | 每一边都按生产方式跑：发布构建、生产参数、批处理、连接池、缓存冷热、同样的版本和数据。一边用默认值，你比的是配置不是实现 |
| 3 | Did it break limits? 突破极限了吗 | 算算账：吞吐对比磁盘和网络带宽，每秒操作数乘单次成本对比核数。去掉一个占 10% 的部分，整体最多快约 11%。超过极限说明测的是缓存、空操作或 bug |
| 4 | Did it error? 出错了吗 | 数失败和非成功响应，检查输出是否正确。拒绝往往很快，超时和重试很慢 |
| 5 | Does it reproduce? 能复现吗 | 每边至少 5 次，交替跑（A、B、A、B），报中位数和范围。差距小于波动就是没差别 |
| 6 | Does it matter? 重要吗 | 微观结果旁边要测用户真正等待的端到端路径。一个占请求 1% 的函数，再快也最多让请求快 1% |
| 7 | Did it even happen? 工作真的发生了吗 | 确认工作在计时区间内真的跑了。没人迭代的生成器、没人 await 的 promise、被 JIT 丢掉的结果、超时，都会为没发生的工作产出数字 |

用户只要个大概时，跑一次就行，但仍要查第 4 和第 7 问，并说明只跑了一次。在几个选项里做选择永远不算「要个大概」。说不出限制因素、某一边没调优、或没查第 4、7 问时，结论必须写「不确定」，并说明缺什么。

## typescript-best-practices：TS 规则表

| 项 | 内容 |
| --- | --- |
| 做什么 | 读写 `.ts`、`.tsx` 时套用的 TypeScript 规则 |
| 特别之处 | 头部有 `paths: ["**/*.ts", "**/*.tsx"]`，同时也设了 disable-model-invocation |
| 连到 | 先套用 type-system-discipline 原则；例子在 `references/patterns.md` |

规则表的要点：用带 `kind` 字面量的判别联合建模变体，不用一袋可选字段；给语义不同的原始类型打品牌（branded type），品牌只能来自真正验证过的类型守卫，绝不来自 `as`；用构造方式让非法值造不出来，比如非空数组写成 `[T, ...T[]]`；外部数据是 `unknown` 不是 `any`；先用仓库的运行时 schema 库并从 schema 推导类型，再考虑手写守卫；不许 `as`，只在验证后转换；收窄的优先级是判别 switch、`in`、`typeof`/`instanceof`、自定义守卫，`as` 垫底；默认分支写 `const _exhaustive: never = x;` 做穷尽检查；用 `satisfies` 代替 `as`；参数传对象而不是按位置，热路径除外；能跑的就别 mock；发布代码里不许 `console.log`。

`paths` 和 `disable-model-invocation: true` 同时出现，会不会按文件类型自动加载？原文没说两者怎么相互作用。<span class="mark open">原文没说清</span> poteto-help 只说它用于「对 `.ts` 或 `.tsx` 工作套用 TypeScript 规则」。
