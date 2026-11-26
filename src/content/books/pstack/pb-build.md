---
title: 第 5 章 Playbook（二）写代码：Bug fix、Feature、Refactoring、Prototype、Visual parity
short: 5 写代码
order: 5
part: 第二部分 22 个 playbook
summary: 五个会改代码的 playbook。它们共享同一套纪律：主 agent 负责设计和验证，实现交给子 agent；每一行上线的代码都要有运行时证据；在和问题对应的真实界面上验证。
sources:
  - skills/poteto-mode/playbooks/bug-fix.md
  - skills/poteto-mode/playbooks/feature.md
  - skills/poteto-mode/playbooks/refactoring.md
  - skills/poteto-mode/playbooks/prototype.md
  - skills/poteto-mode/playbooks/visual-parity.md
---

## 先看结论

五份 playbook 对应五种写代码的意图：修行为（Bug fix）、加行为（Feature）、只改结构不改行为（Refactoring）、用一次性原型做决定（Prototype）、像素级等价迁移（Visual parity）。

它们反复出现三个要求。第一，在 [[pb-surface]] 上验证，「不确定」或在别处验证都不算通过。第二，「可能有用」的双保险改动不上线（[[pb-belt]]）。第三，结尾都跑 Opening a PR。

## 机制

```mermaid
%% 图：五个写代码 playbook 之间的交接关系，箭头都来自各 playbook 原文里的「转交」句子。
flowchart LR
  P[Prototype 定方向] -->|选中的方向| F[Feature]
  R[Refactoring] -->|发现缺功能| F
  R -->|发现真 bug| B[Bug fix]
  B --> O[Opening a PR]
  F --> O
  R --> O
  V[Visual parity] --> O
```

## Bug fix：先复现，再二分，再修

### 一张卡片看懂

| 项 | 内容 |
| --- | --- |
| 做什么 | 复现一个缺陷，找到根因，用运行时证据修好 |
| 主 agent 负责 | 计划、审查、验证。调查和实现交给子 agent |
| 输入 | 症状描述，最好带复现步骤 |
| 输出 | 坏在哪、根因、修复、怎么验证的；原样贴出修复前失败、修复后通过的复现输出 |
| 连到 | control skill、why、architect、interrogate、tdd、sequence-verifiable-units 原则 |

> [en] skills/poteto-mode/playbooks/bug-fix.md
> Be scientific. Every shipped line traces to runtime evidence. Belt-and-suspenders that "might help" is a hypothesis, not a fix. It does not ship. When evidence refutes a hypothesis, revert what it motivated.
>
> [zh] 要讲科学。每一行上线的代码都能追溯到运行时证据。「可能有用」的双保险只是假设，不是修复，不上线。证据推翻了某个假设，就把因它而做的改动全部撤回。

### 六步

1. **自己复现。** 用 control skill 在对应界面上复现，哪怕某个调试流程说「让用户复现」。只有当控制界面确实到不了目标、并且已经推到尽头时，才带着具体理由问你。复现不出来，就人工合成触发条件、收紧条件、加探针，直到它出现。
2. **二分查找原因。** 列出候选假设，逐个排除到只剩一个。用受影响子系统的 trace 和 why skill 的回归历史给假设播种。每一轮挑能砍掉最多剩余可能的那一刀，拿运行时证据排除。状态不清楚就加日志看。长时间的追查可以交给 Cursor 的 `/loop`。在调 architect 或 interrogate 之前，先用运行时证据确认存活下来的「机制」。
3. **计划修复。** 跨函数边界就先 architect。实现交给子 agent，用 bug-fix 角色的模型，范围写具体。
4. **在同一个界面上验证。** 原来的复现现在通过。单元测试只说明分支行为，不说明 bug 不存在。
5. **安排提交顺序。** 让「失败的复现」在 git 历史里先于「修复」落地。有便宜的本地测试路径时，按 tdd skill 先写失败的测试；测试昂贵、重集成或不清楚时跳过。
6. 跑 Opening a PR。

第 5 步被原文称为 sequence-verifiable-units 原则的「标准示范」：失败的测试在前，修复在上。

## Feature：先定数据形状，再交给子 agent 写

### 一张卡片看懂

| 项 | 内容 |
| --- | --- |
| 做什么 | 新增或改变行为，从一个有名字的数据形状出发去建 |
| 主 agent 负责 | 设计。计划、审查、验证，实现交出去 |
| 输出 | 做了什么、选了什么和为什么、吞吐检查点、未决问题；设计备选用表格 |
| 连到 | architect、arena、interrogate、model-the-domain 与 separate-before-serializing 原则 |

### 八步

1. 追踪受影响的子系统。
2. 用 architect 定形状。
3. 写 [[pb-throughput]]，作为四条 todo：阻塞的前置步骤先跑；互不相交的文件、服务、层可以并行，共享写入要串行；共享可变状态默认拆开；最小的安全拆法，如果一个 worker 最好就说明为什么。某一项真的不适用，保留它并写 `n/a: <原因>`，不许删。
4. 把写代码交给子 agent。范围要具体：文件路径、有名字的数据形状和组织结构（状态机胜过散落的布尔值，表或注册表胜过分支，类型化模型胜过重复的形状假设），以及成功标准。实现有多种合理形状时（错误处理、抽象层、测试结构），改用 arena 委派。
5. 在对应界面上验证。
6. rebase 成小而有序的提交，后续改动叠上去。
7. 设计有争议，上线前跑 interrogate。
8. 跑 Opening a PR。

第 4 步里有一句很硬的话：改用 arena 是强制的，不许找理由跳过，Laziness Protocol 也不能推翻它，因为收益是「评审分离」，不是省代码。

> [en] skills/poteto-mode/playbooks/feature.md
> Code-coupled work (one feature, one migration) goes to a single owner with the checkpoint inline. That owner fans out internally after the blocking phase. Parent-level fan-out is for slices that produce independent artifacts (audits, cross-subsystem investigations, competing experiments).
>
> [zh] 代码耦合在一起的工作（一个功能、一次迁移）交给单一负责人，检查点写在任务里，它在阻塞阶段之后自己再扇出。父级扇出只用于能产出独立成果的切片，比如审计、跨子系统调查、互相竞争的实验。

## Refactoring：结构变，行为不变

### 一张卡片看懂

| 项 | 内容 |
| --- | --- |
| 做什么 | 保持行为的结构改动 |
| 主 agent 负责 | 契约。结构可以变，行为不许变 |
| 输出 | 改了什么结构、拿什么钉住行为、等价证明、[[pb-reader-load]] 的变化、上线和撤回了什么 |
| 连到 | architect、figure-it-out，以及 7 条原则 |

> [en] skills/poteto-mode/playbooks/refactoring.md
> Pin the behavior contract first. … If the area has no coverage, write the pin before touching structure. Type check and lint are not a pin.
>
> [zh] 先钉住行为契约。这块代码没有测试覆盖，就在动结构之前先写一个「钉子」。类型检查和 lint 不算钉子。

### 八步

1. **钉住行为**（[[pb-pin]]）。追踪子系统弄清契约，写表征测试、快照或等价脚本，记录现在的行为。
2. **说出代码缺的结构**（model-the-domain 原则）。形状已经清楚又局部的无聊代码就留着。重塑必须删掉分支或非法状态，不能加一层间接。
3. **说出目标形状**：今天从零写会是什么模块布局、类型和调用图（foundational-thinking、redesign-from-first-principles 原则）。跨函数边界就先 architect。
4. **先减后加**：删死代码、合并只有一个调用方的包装、去掉多余校验、清理孤立引用，再引入新形状（subtract-before-you-add、laziness-protocol 原则）。
5. **小步走**，每步都让钉子保持绿。API 重塑时，迁移所有调用方并在同一波删掉旧 API（migrate-callers 原则）。不留兼容层。每个改名都要对实际文件抽查，因为字符串、文档和反向引用里的用法会被悄悄漏掉。
6. **在真实产物上证明行为没变**。大的重塑跑等价检查：比较新旧输出的脚本、回放录制的基线、或在对应界面上冒烟跑一遍。
7. **确认值得保留。** 成功的标准是读者负担降低。diff 没在任何地方降低读者负担，就撤回。
8. rebase 成小而有序的提交：先一个删减提交，再重塑，再后续清理。跑 Opening a PR。

第 7 步说明了一件事：重构不是「整理一下」，必须有可度量的收益，否则撤回。

## Prototype：用一次性代码做决定

### 一张卡片看懂

| 项 | 内容 |
| --- | --- |
| 做什么 | 用便宜的草稿做出一个设计或行为上的决定 |
| 主 agent 负责 | 决定本身，不是代码。原型是用完就扔的工具 |
| 输出 | 探索的变体、证据（截图或观察到的输出）、取舍、推荐、草稿目录路径，并明说原型是一次性的 |
| 连到 | exhaust-the-design-space 原则；结果交给 Feature 或 architect |

> [en] skills/poteto-mode/playbooks/prototype.md
> The one playbook where the Laziness Protocol's "smallest change" and the verification bar invert. Speed over polish, code quality does not matter, no planning.
>
> [zh] 这是唯一一个把「最小改动」和验证标准反过来的 playbook。速度优先于打磨，代码质量无所谓，不做计划。严谨体现在「便宜地选对设计」上。

### 六步

1. 先说清原型要做的决定：哪个布局、哪种交互、多密，或者对一个实证分歧，选哪种行为、时机或做法。没有要做的决定，就不做原型，转 Feature。
2. 设计空间开放时先收集参考：搜前人做法，整理一个情绪板，让你先挑方向。方向已定就跳过。
3. 在独立的草稿目录里搭一次性代码，和生产代码隔开。视觉问题用原生 HTML/CSS/JS 或最轻的能渲染的技术；行为或时机问题用最小的脚本。不用生产框架，不写测试，不做抽象。
4. 比较多个方案时，把它们放在同一个切换器后面（按钮或按键），每个变体有标签。
5. 在对应界面上验证。视觉问题用 control skill 给每个变体截图并操作交互；行为问题就记录时机、打印输出、看渲染。这里「观察」就是测试，不需要断言。
6. 给出备选、取舍和推荐。产出是决定加上一次性草稿，不是可上线代码。

poteto-mode 的 Non-negotiables 里有一条和它呼应：一个跑一下就能定的分歧，要按 Prototype 去跑，而不是问你。

## Visual parity：像素级等价

### 一张卡片看懂

| 项 | 内容 |
| --- | --- |
| 做什么 | 两套实现之间做到像素完全一致，常见于组件迁移 |
| 主 agent 负责 | 像素级等价。基线就是规格，不许碰 |
| 输出 | 迁移了哪些组件、每个的 diff 结果、基线工具的位置、还剩什么 |

> [en] skills/poteto-mode/playbooks/visual-parity.md
> Anti-shortcut clauses, stated and held: no harness modifications, no baseline tampering, no component restructuring to make a diff pass. If the baseline looks wrong, stop and ask, don't edit it.
>
> [zh] 防走捷径条款，要写明并守住：不许改截图工具，不许篡改基线，不许为了让 diff 通过而重组组件。基线看着不对，停下问，别去改它。

### 五步

1. 迁移之前先建立基线：一个视觉回归工具，截下当前组件的各种状态；如果是对齐两套实现，也截目标。没有基线就不能宣称等价。这是阻塞的前置条件，不是后续事项。
2. 写明并遵守上面的防走捷径条款。
3. 一次迁移一个组件。跨 worktree 并行，每个组件一个负责人。共享的基础组件作为阻塞阶段先迁。
4. 每个组件用图像 diff 对比基线。diff 不为零就是失败，查清像素差在哪。每个组件用 `/loop` 一直跑到 diff 为零。
5. 按组件或按安全的批次跑 Opening a PR。

这是全书里少见的「主 agent 可以停下来问你」的情形之一：基线看起来错了的时候。
