---
title: 第 4 章 Playbook（一）只读诊断：Investigation 与两种取证
short: 4 只读诊断
order: 4
part: 第二部分 22 个 playbook
summary: 三个不改代码的 playbook：回答「这是怎么回事」的 Investigation，对着运行中的进程取证的 Runtime forensics，对着已经抓好的性能文件取证的 Trace forensics。它们的产出都是带引用的结论，不是修复。
sources:
  - skills/poteto-mode/playbooks/investigation.md
  - skills/poteto-mode/playbooks/runtime-forensics.md
  - skills/poteto-mode/playbooks/trace-forensics.md
---

## 先看结论

这三份 playbook 只读不写。Investigation 回答问题或给建议；两个 forensics 给出「病因在哪一行」的诊断。病因找到后，交回 Bug fix 或 Perf issue 去修。

三份都把「吞吐检查点」压成一行，说明这里没有并行拆分的需要：

```text
throughput checkpoint: n/a, read-only investigation
throughput checkpoint: n/a, read-only forensics
```

## 先读懂一个格式

每份 playbook 都是同一种写法，读懂一次就都能读：

| 部分 | 长什么样 | 含义 |
| --- | --- | --- |
| 标题 | `### Investigation` | playbook 名，文件名是它的 kebab-case |
| 加粗首句 | **You own the answer. Plan, route, write.** | 主 agent 在这里「负责什么」，一句话定位 |
| 编号步骤 | 1. 2. 3. | 会被原样抄进 todo |
| Reply | **Reply:** … | 最后回复必须包含的内容 |

「You own X」这个句式反复出现。它告诉主 agent 什么必须亲自把关、什么可以交给子 agent。<span class="mark guess">推断</span>

## Investigation：回答「怎么回事」

### 一张卡片看懂

| 项 | 内容 |
| --- | --- |
| 做什么 | 回答只读的问题，或在几个方案里给建议 |
| 什么时候用 | 「X 怎么工作」「Y 为什么这么建」「我们确定吗」 |
| 输入 | 你的问题 |
| 输出 | 带引用的解释，或带取舍表的建议 |
| 连到 | why skill、unslop skill；要改代码时转 Bug fix 或 Feature |

> [en] skills/poteto-mode/playbooks/investigation.md
> Investigation requests are read-only. They produce a cited explanation or a recommendation, not a code change.
>
> [zh] 调查请求只读。产出是带引用的解释或建议，不是代码改动。

### 四步

1. 追踪问题涉及的代码。问的是动机（为什么这么做），还要走 why skill 查历史。
2. 吞吐检查点写一行 n/a。
3. 按「概览 / 关键概念 / 怎么运作 / 东西在哪 / 坑」五段写；如果是在几个方案里选，就给建议加取舍表。
4. 回复过一遍 unslop，去掉 AI 腔。

不开 PR，不看护，不调 architect。调查如果是为改代码做准备，就把控制权交还给你，重新路由到 Bug fix 或 Feature。

回复里遇到「我们确定吗」这种问题，要给真实判断和理由；前提错了就直说。这呼应 poteto-mode 的「No is an acceptable answer」。

## Runtime forensics：对着活进程取证

### 一张卡片看懂

| 项 | 内容 |
| --- | --- |
| 做什么 | 从正在运行的进程里抓证据，诊断泄漏、空转、闪烁这类症状 |
| 什么时候用 | 症状是「现在正在发生」的 |
| 输入 | 一个能复现症状的运行实例 |
| 输出 | 抓到的信号、精简后的发现、机制证明、源码位置、证据文件路径 |
| 连到 | control skill、guard-the-context-window 原则；之后交给 Bug fix 或 Perf issue |

> [en] skills/poteto-mode/playbooks/runtime-forensics.md
> **You own the diagnosis. Instrument the live process, don't theorize from source.**
>
> [zh] 你负责诊断。给活着的进程加探针，别对着源码空想。

### 五步

1. 在对应的界面上，用 control skill 抓真实信号：进程空转就抓 CPU profile，泄漏就抓堆快照，画面闪烁就抓 CDP trace。要真实文件，不要猜。
2. 把文件压缩成「冒烟的枪」：热路径上的那个函数，从泄漏对象到 GC 根的引用链，或者没有输入却一直在跑的循环。大文件交给子 agent 解析，主对话只留结论。
3. 先证明机制再相信它。通过 CDP 在运行中的进程里执行代码注入探针，或者不重载直接热修补，低成本验证假设。
4. 映射回源码：文件、符号、负责分配或调度的那一行。
5. 吞吐检查点写一行 n/a。

除非你要求，不出修复。原因找到后交给 Bug fix 或 Perf issue。

## Trace forensics：对着现成的性能文件取证

### 和 Runtime forensics 的区别

> [en] skills/poteto-mode/playbooks/trace-forensics.md
> Distinct from **Runtime forensics**, which instruments the live process. Here the capture already exists. The artifact is a fixed dataset, read it, don't re-run it.
>
> [zh] 和 Runtime forensics 不同，那个是给活进程加探针。这里证据文件已经存在了，它是一份固定的数据集。读它，别重跑。

常见的文件格式：cpuprofile、`.json.gz` 格式的 trace、spindump（macOS 的进程卡顿采样）、heapsnapshot（堆快照）。工具保持通用：DevTools 或 trace 解析器、文本编辑器、堆分析工具。

### 六步

1. 认出格式，用对的工具加载。大文件交给子 agent 解析。
2. 把原始文件转成能查询的形式：倒进 sqlite，每个采样、帧或节点一行。先变成能查的形状再读。
3. 缩小到病因。查耗时最多的帧，沿调用树走到热路径；泄漏就沿引用链走到 GC 根；spindump 就找卡在 CPU 上或被阻塞的线程和它的等待原因。
4. 对应到源码：用文件自带的符号映射到文件、符号、行。没有源码映射的帧还不算诊断，要么解析出符号，要么直说文件里没带符号。
5. 如果有改动前后成对的抓取，就对比两份文件来确认。没有的话，结论只能标为「这份文件能支持的最强假设」，不是确认的原因。
6. 交回带引用的诊断，不修。

第 5 步是这份 playbook 最严格的地方：只有一份文件时，它不许你说「确认」。

## 三者怎么选

| 你手上有 | 选 |
| --- | --- |
| 一个问题，想知道代码怎么回事 | Investigation |
| 一个正在发生的症状，能复现 | Runtime forensics |
| 一份别人已经抓好的性能文件 | Trace forensics |
