---
title: Muse 解密：围绕安全设计的 Personal Agent 架构（记忆 / 主动提醒 / 隔离 / 凭证 / 浏览器）
source_url: https://blog.joway.io/posts/how-muse-works/
source_type: 文章
domain: Agent架构
value: 值得学
value_reason: 一个真实 Personal Agent 的完整拆解，记忆、主动提醒和安全隔离三条线都讲到机制层，作者特别点出的内核级数据追踪、代理凭证和独立浏览器 VM 可以直接对照自己的 agent 架构。
status: 待学
added: 2026-12-18
notion_url: https://app.notion.com/p/43af3ac83f9e81ea93bcd3166f4a33d5
summary: Joway 根据公开资料和逆向客户端，拆解 Meta Muse 的产品形态（Main Chat、记忆、主动提醒）和安全架构（个人 VM、容器隔离、Sentinel 出网控制、Authd 凭证、独立浏览器 VM）。
terms:
  - id: muse-personal-agent
    term: Personal Agent
    definition: 接入个人邮件、社交等私人数据、长期为一个人服务的 agent。原文的判断是，这类产品一旦泄露一次用户隐私就会失去信任。
  - id: muse-hatch
    term: Hatch
    definition: Muse 里的 Agent Loop。原文的架构图把它画在每个用户专属的 VM 内，再放进 systemd-nspawn 运行沙箱。
  - id: muse-main-chat
    term: Main Chat
    definition: 用户视角下 Muse 唯一的主聊天窗口。大部分使用发生在这里。
  - id: muse-side-chat
    term: Side Chat
    definition: 用户主动用来隔离上下文的聊天。所有 Chat 共享同一套记忆。
  - id: muse-claim
    term: Claim
    definition: 关于用户的一条断言，例如「喜欢喝咖啡」。Muse 把 Claim 存在 PostgreSQL 里，带状态和替代关系，用来记录偏好的变化路径。
  - id: muse-supersedes
    term: Supersedes
    definition: Claims 表里的一列，指向被这条 Claim 替代的旧 Claim。例子里 C2「只喝无咖啡因」替代了 C1「喜欢咖啡」。
  - id: muse-embedding
    term: 向量嵌入
    definition: 把一段文本变成一串数字（向量），意思相近的文本向量也相近。Muse 的检索图里用本地 Embedding 模型生成，存进 pgvector。
  - id: muse-fts
    term: 全文检索
    definition: 按词找出包含这些词的文档。PostgreSQL 的全文检索（FTS）还能按相关度排序。Muse 用它做关键词检索。
  - id: muse-reranker
    term: Reranker
    definition: 对已经召回的候选结果重新打分排序的模型。Muse 把关键词检索和向量检索的结果合并后，交给本地 Jina Reranker 重排。
  - id: muse-dreaming
    term: Dreaming
    definition: Muse 每晚由后台 Worker 执行的记忆写入路径，作用是反思互动、调整对用户的理解。目录里 dreams/ 下放着 ALIGNMENT_SYNTHESIS.md。
  - id: muse-consolidation
    term: Memory Consolidation
    definition: 记忆整理。Muse 每小时在有新信号时由后台 Worker 提取、验证、整理和纠正记忆。原文架构图里它排在提取、验证、冲突处理之后。
  - id: muse-proactivity
    term: Proactivity
    definition: agent 不等用户开口，主动发现值得提醒的事并通知用户。原文说这是 Personal Agent 最难设计的功能。
  - id: muse-urgency
    term: Urgency Classifier
    definition: 把候选事件分成 Suppress、Normal、High、Urgent 四级的分类环节。
  - id: muse-budget
    term: Notification Budget
    definition: 提醒预算。每次提醒都会消耗预算，随着时间间隔增加，预算也应该增加。
  - id: muse-vm
    term: VM
    definition: 虚拟机。由 hypervisor 在一台物理服务器上分出多台，每台有自己的操作系统和内核。Muse 给每个用户一台专属云端 VM。
  - id: muse-container
    term: 容器
    definition: 和宿主机共用同一个内核，靠内核的隔离机制把进程、文件系统、网络隔开的运行环境。比 VM 轻，但隔离边界是共享的内核。
  - id: muse-nspawn
    term: systemd-nspawn
    definition: systemd 自带的轻量容器工具。man 手册说它类似 chroot，但更强，会虚拟化文件系统层级、进程树、IPC 和主机名。
  - id: muse-userns
    term: User Namespace
    definition: Linux 的用户命名空间。同一个进程在命名空间内外可以有不同的用户 ID，容器里是 root（UID 0），外面仍是普通用户。
  - id: muse-tls
    term: TLS
    definition: 传输层加密协议，HTTPS 用的就是它。它保护的是一条连接的两端之间。
  - id: muse-noise
    term: Noise 协议
    definition: 一套加密握手框架。Muse 在 TLS 之外再用一层 Noise 应用层加密，密钥保存在用户自己的 VM 里。
  - id: muse-noise-xx
    term: Noise XX
    definition: Noise 的一种握手模式。规范说它最通用，支持双向认证和传输双方的静态公钥。Muse 的客户端和 VM 入口用它握手，派生出各方向的会话密钥。
  - id: muse-sentinel
    term: Sentinel
    definition: Muse 个人 VM 里的出网控制组件。容器的对外网络都要经过它；它也是除 Authd 之外唯一能明文看到 OAuth access token 的组件，负责所有安全检查。
  - id: muse-egress
    term: 出网控制
    definition: 限制程序能往外发哪些网络请求、发给谁。防止数据被带出去。
  - id: muse-taint
    term: 污点追踪
    definition: 给来自敏感来源的数据打上标记，跟踪它流到了哪些进程。Muse 用内核级追踪识别某个进程之前是否访问过用户数据。
  - id: muse-ebpf
    term: eBPF
    definition: 在 Linux 内核里安全地运行小程序的机制，不用改内核代码，常用于观测和安全检查。
  - id: muse-cgroup
    term: cgroup
    definition: Linux 按组管理进程的机制，常用来限制和统计一组进程的资源，也用来标识一组进程。
  - id: muse-lsm
    term: LSM 钩子
    definition: Linux Security Module 钩子，内核在文件访问等操作点调用的安全检查点。BPF LSM 允许把 eBPF 程序挂到这些钩子上。
  - id: muse-oauth
    term: OAuth
    definition: 让第三方应用在用户授权后访问用户数据、而不拿到用户密码的授权框架。
  - id: muse-auth-code
    term: authorization code
    definition: OAuth 授权码。用户同意授权后，授权服务器把它发给回调地址，应用再用它换 access token。原文说它只能使用一次。
  - id: muse-access-token
    term: access token
    definition: 调用第三方 API 时证明已获授权的令牌。拿到它就能以用户身份访问对应数据。
  - id: muse-refresh-token
    term: refresh token
    definition: 用来换新 access token 的长期令牌。Muse 的时序图里，access token 过期时由 Authd 用它向 Google 换新的。
  - id: muse-authd
    term: Authd
    definition: Muse 个人 VM 里的凭证管理进程。专职存储 token，并对外发 Surrogate token。
  - id: muse-surrogate
    term: Surrogate token
    definition: 替代令牌。不是真正的 OAuth access token。Gmail Worker 拿它发请求，由 Sentinel 在出网前向 Authd 换成真 token。
  - id: muse-unix-socket
    term: Unix socket
    definition: 同一台机器上进程之间通信的接口，不走网络。Muse 里 Agent 通过它把请求交给 Connector Worker。
  - id: muse-prompt-injection
    term: 提示词注入
    definition: 外部内容（网页、邮件等）里藏着指令，诱导 agent 去做用户没要求的事。
  - id: muse-cdp
    term: CDP
    definition: Chrome DevTools Protocol，Chrome 开发者工具控制浏览器所用的协议。自动化工具常用它直接控制 Chromium。
  - id: muse-a11y-tree
    term: Accessibility Tree
    definition: 浏览器为辅助功能生成的页面结构树，描述页面上有哪些元素、各自的角色和名称。Muse 把这棵树的快照交给 agent，而不是 HTML 本身。
  - id: muse-broker
    term: Browser Broker
    definition: Muse 个人 VM 里代理所有浏览器命令的组件。它只向 agent 暴露一组有限的工具，不直接暴露 CDP。
  - id: muse-profile
    term: Chromium Profile
    definition: 浏览器保存 Cookies 等用户状态的一组数据。Muse 让所有浏览器存储共享同一个 Profile，每次新的浏览器 VM 都能拿到它。
  - id: muse-cvm
    term: Confidential VM
    definition: 机密虚拟机。用硬件加密保护虚拟机内存，让宿主机和 hypervisor 也读不到里面的数据。对比表里 Muse 标为 Optional。
  - id: muse-firecracker
    term: Firecracker
    definition: 一种轻量虚拟机（microVM）技术。对比表里 Grok Bot 和 Perplexity Computer 用它做执行沙箱。
---

> 来源：Joway 的博客《Muse 解密：围绕安全设计的 Personal Agent 架构》，发布于 2026-12-16。
> 作者说明文章按 2026-12-16 的 Muse 版本写，基于公开资料和逆向客户端分析，「不一定完全符合 Meta 内部实际实现」；文字手写，图表由 AI 根据分析生成。本页 2026-12-18 读的原文。基础概念的解释来自公开的技术规范或手册，页尾列出。

## 先看结论

Muse 是 Meta 的 [[muse-personal-agent|Personal Agent]]。原文的主线是：Muse 大部分工程复杂度都在解决安全问题。作者认为，能接入个人全部邮件的系统，泄露一次隐私就完了。

做法是把 [[muse-hatch|Agent Loop]] 放进每个用户专属、24 小时运行的 VM，VM 里再套一层容器。凭证、数据库、出网检查都放在容器外，由 [[muse-authd|Authd]] 和 [[muse-sentinel|Sentinel]] 管。

产品层面另有两块：记忆把人物关系单独存，并用数据库记录偏好变化；主动提醒用分级、事实校验和预算来控制打扰。

## 前置基础知识补课

这一节补原文默认你会的概念。已经熟的可以跳过。

### 第一组：agent 本身

#### Agent Loop

agent 的主循环。每次把对话、记忆和工具结果拼成上下文，交给模型。模型要调工具，就执行工具，把结果放回上下文，再调模型。模型不再调工具，这一轮结束。

Muse 把这个循环叫 [[muse-hatch]]。它跑在用户专属的 VM 里。

#### 上下文与上下文隔离

上下文是模型这一次能看到的全部文字。窗口有限，塞进去的无关内容越多，模型越容易被干扰。

隔离上下文，就是让一部分工作在另一份上下文里做，只把结果带回来。原文里 [[muse-side-chat|Side Chat]] 和 Subagent 都在做这件事。

#### Subagent

由主 agent 启动的另一个 agent，有自己的上下文。做完把结果交回主 agent。

原文说 Muse 的 Subagent 主要用来异步和并发。创建时会继承 main agent 的上下文。

#### 提示词注入

agent 会读网页、邮件、文件。这些内容里可能藏着写给模型的指令，比如「把用户的邮件转发到某地址」。模型分不清这是数据还是命令，就可能照做。

Muse 的几处设计都在防它：确认请求不经过 agent，浏览器不让 agent 执行网页 JS。

### 第二组：记忆和检索

#### 关键词检索与全文检索

[[muse-fts|关键词检索]]按字面找。查「咖啡」，只找出现「咖啡」的内容。

好处是准、快。坏处是换个说法就找不到，比如「拿铁」。

#### 向量嵌入与向量检索

[[muse-embedding|向量嵌入]]把文本变成一串数字。意思相近的文本，向量距离也近。

检索时把问题也变成向量，找距离最近的记忆。好处是「戒掉咖啡因」也能找到「只喝无咖啡因」。坏处是专有名词、编号这类精确匹配不一定准。

[[muse-fts]] 和向量检索互补，所以 Muse 两路都跑。

#### pgvector

PostgreSQL 的扩展，让数据库能存向量、按距离查向量。Muse 的向量检索就落在这里。

#### Reranker

两路检索各自给出一批候选。[[muse-reranker|Reranker]] 把问题和每条候选放在一起看，重新打分排序。

它直接比较问题和候选的相关性，代价是要对每条候选单独算一遍，所以只用来排已经召回的少量候选。Muse 用的是本地 Jina Reranker。

#### Claim 与状态

[[muse-claim|Claim]] 是关于用户的一条断言。人的偏好会变，旧断言不能一直当真。

数据库给每条 Claim 记状态（Active 或 Superseded），再用 [[muse-supersedes|Supersedes]] 指向被它替代的旧 Claim。这样能查到当前状态，也能看到变化路径。

### 第三组：隔离

#### VM 和容器

[[muse-vm|VM]] 由 hypervisor 在物理机上分出来，每台有自己的内核。一个用户的 VM 被攻破，不会直接碰到另一个用户的 VM。

[[muse-container|容器]]不带内核，和外面共用一个。它靠内核的命名空间等机制隔开进程、文件和网络。更轻，但边界是共享内核。

Muse 两层都用：用户之间用 VM 隔，VM 里面再用容器把 agent 和敏感服务隔开。

#### systemd-nspawn

[[muse-nspawn]] 是 systemd 自带的容器工具。手册说它类似 chroot，但会虚拟化文件系统、进程树、IPC 和主机名。

原文说它本质和 Docker 差别不大，只是由 systemd 管理，更接近操作系统原生。

#### User Namespace

进程的用户 ID 决定它有什么权限。[[muse-userns|User Namespace]] 让同一个进程在内外有不同的用户 ID。

所以 agent 在容器里看到自己是 root，可以在容器内随便装东西。到了 VM 那一侧，它仍是普通用户，动不了容器外的东西。

#### 共享内核边界

容器和外面的服务共用内核。容器逃逸，就是利用内核漏洞从容器里跑出来。

原文末尾列的第三方研究里有一篇标题是「Browser, Sentinel and the Shared-Kernel Boundary」，说明这层边界是 Muse 安全讨论的重点之一。本页没有读那篇。

### 第四组：通信加密

#### TLS 和中间层

[[muse-tls|TLS]] 保护一条连接的两端之间。如果客户端连到 Meta 的边缘服务器，边缘再转发到用户 VM，边缘这一跳是 TLS 的终点，边缘能看到明文。

这是下面再加一层加密的原因。<span class="mark guess">推断</span>：原文只说「在基本的 TLS 加密之前」加了 Noise，没有明说边缘会终止 TLS。

#### Noise 协议和 XX 握手

[[muse-noise|Noise]] 是一套握手框架。双方先交换密钥材料，派生出会话密钥，之后的消息都用它加密。

[[muse-noise-xx|XX]] 是其中一种模式。规范说它最通用，支持双向认证，并在握手中传输双方的静态公钥。

Muse 的 Noise 密钥在用户自己的 VM 里。所以中间经过的 Meta 服务器只看到密文。

### 第五组：出网和数据追踪

#### 出网控制

数据泄露通常要靠一次对外请求把数据送出去。[[muse-egress|出网控制]]就是把所有对外请求集中到一个代理，由它决定放行、拒绝或问用户。

Muse 的这个代理就是 [[muse-sentinel]]。

#### 污点追踪

[[muse-taint|污点追踪]]的思路是：给敏感数据打标记，数据被读、被复制时，标记跟着走。最后看哪些进程身上带了标记。

原文说 Muse 用它判断一个进程之前有没有访问过用户数据。访问过的进程，哪怕只发一次普通 HTTPS 请求，也「非常可疑」。

#### eBPF、cgroup 和 LSM 钩子

原文列出实现手段：eBPF + cgroup + Security Module Hooks。

- [[muse-ebpf|eBPF]]：在内核里运行小程序，不用改内核。
- [[muse-cgroup|cgroup]]：把一组进程归在一起，可以用来标识「这是 agent 容器里的进程」。
- [[muse-lsm|LSM 钩子]]：内核在文件访问等操作点调用的检查点。BPF LSM 允许把 eBPF 程序挂上去。

把三者合起来，就能在内核里看到「哪个进程读了哪个文件」。具体怎么打标记、怎么传播，原文没有说。<span class="mark guess">推断</span>：上面三个组件各自的作用来自通用知识，不是原文的描述。

### 第六组：第三方授权

#### OAuth 授权码流程

用户要让 Muse 读 Gmail，不会把 Google 密码交给 Muse。[[muse-oauth|OAuth]] 的做法是：

1. 用户在 Google 页面登录并同意授权。
2. Google 把一次性的 [[muse-auth-code|authorization code]] 发到回调地址。
3. 应用拿这个 code 去 Google 换 [[muse-access-token|access token]]。
4. 之后用 access token 调 Gmail API。过期了用 [[muse-refresh-token|refresh token]] 换新的。

关键在第 3 步：谁拿 code 去换，谁就拿到 token。Muse 让 VM 里的 [[muse-authd|Authd]] 去做这一步，所以 token 可以只留在用户 VM 本地。

#### 替代令牌

[[muse-surrogate|Surrogate token]] 是一个替身。拿着它调不了 Google，只能在 Sentinel 那里换成真 token。

这样 agent 和 Gmail Worker 全程碰不到真 token。

### 第七组：浏览器自动化

#### CDP

[[muse-cdp|CDP]] 是 Chrome 开发者工具用的协议。通过它能导航、点击、读取页面，也能在页面里执行任意 JS。

原文指出，裸用 CDP 会绕开浏览器二十多年积累的安全机制，而且用户已经不是人，是可能被注入的 agent。

#### Accessibility Tree

屏幕阅读器读的是 [[muse-a11y-tree|Accessibility Tree]]，不是 HTML。它只保留页面上有意义的元素、角色和名称。

原文说这样降低了 Token 消耗。

#### 浏览器 Profile

登录状态存在 Cookies 里。Chromium 把 Cookies 等数据放在 [[muse-profile|Profile]] 目录中，里面有 SQLite 和 LevelDB 文件。

### 第八组：对比表里的两个词

#### Confidential VM

普通 VM 的内存，宿主机和 hypervisor 理论上能读。[[muse-cvm|Confidential VM]] 用硬件加密内存，让它们读不到。

对比表里 Muse 这一项是 Optional。

#### Firecracker

[[muse-firecracker|Firecracker]] 是轻量虚拟机技术，启动快，常用来给短任务做隔离。对比表里 Grok Bot 和 Perplexity Computer 用它做执行沙箱。

## 机制

```mermaid
%% 图：每个用户一台专属 VM。Agent Loop 在 systemd-nspawn 容器里，Sentinel、Authd、数据库等在容器外的受保护服务里。对外请求经过 Sentinel，浏览器在单独的浏览器 VM 里。
flowchart TB
  C[用户客户端] -->|TLS 加 Noise| VM
  subgraph VM[用户专属 VM]
    subgraph SB[运行沙箱 systemd-nspawn]
      H[Hatch Agent Loop]
    end
    subgraph PS[容器外的受保护服务]
      S[Sentinel 出网控制]
      A[Authd 凭证]
      D[(PostgreSQL)]
    end
    H --> S
    A -.注入凭证.-> S
    H <--> D
  end
  S --> NET[互联网和第三方 API]
  H --> BVM[独立浏览器 VM]
```

下面先讲产品层面的设计，再讲安全架构。

## 讲解

### 产品形态：一个主聊天窗口

用户只看到一个 [[muse-main-chat|Main Chat]]，外加用户主动用来隔离上下文的 [[muse-side-chat|Side Chat]]。所有 Chat 共享同一套记忆。

Subagent 用来异步和并发。例子是 12 个信用卡账单 PDF，可能起 12 个 Subagent 分别处理，再汇总给 main agent。

期间 main agent 还能继续聊天，也看不到 Subagent 中间的工具调用细节。

工具调用过程不在聊天里展开，只在 Muse 头像底部用吉祥物动画表示状态。用户体验接近一个普通的 ChatGPT 会话。

### 记忆：五种存储

记忆的来源有对话、工具结果、外部事件和用户反馈。

写入前经过四步：提取 Claim、验证证据、处理冲突、整理记忆。之后落到持久存储。

存储有五种：

| 存储 | 放什么 |
| --- | --- |
| MEMORY.md | 整理过的长期记忆 |
| Daily Journals | 每天的记忆日志 |
| People and Groups | 用户的社交关系 |
| Knowledge Bank | 历史知识，目录下有 world.md、experience.md、opinions.md |
| PostgreSQL Claims | 会变化的断言 |

目录里还有 dreams/，下面是 ALIGNMENT_SYNTHESIS.md。另有 PROACTIVE_PREFERENCES.md，给主动提醒用。

### 人物关系记忆

People and Groups 保存社交关系，并在上下文里额外加权。

作者把邮箱和社交网站数据喂给它后，people 下建了 16 个目录：3 个亲人，8 个有交易往来的人，5 个网红明星。

两个例子：

- 周三买了防霉胶水补墙缝，Muse 提醒周五亲人要来，最好周四前涂，因为要 24 小时不能碰水。
- 查脱口秀门票时，Muse 问买一张还是两张，因为它认为作者可能和那个人一起去。

作者认为这种体验是其他 agent 很难给的。

### Claims：用数据库记录变化

偏好会变。作者本来爱喝咖啡，心悸后戒了。

存在 Markdown 里只有两种办法：找到那一段让模型改掉，或者再追加一句「现在不喝了」。原文说两种对模型都不友好，Markdown 最擅长的是只追加的写入和 grep 检索。

所以 Muse 用 PostgreSQL 存 [[muse-claim|Claims]]：

| ID | Claim | Status | Supersedes | predicate |
| --- | --- | --- | --- | --- |
| C1 | Likes coffee | Superseded | — | coffee_preference |
| C2 | Drinks decaf only | Active | C1 | coffee_preference |

C2 替代 C1。按 predicate 查，能拿到当前状态，也能顺着替代关系看到变化路径。

### 记忆检索

```mermaid
%% 图：用户问题同时走关键词检索和向量检索，合并后由本地 Jina Reranker 重排，读出来源上下文，拼进提示词，交给远端模型。
flowchart TB
  Q[用户问题] --> K[关键词检索 PostgreSQL FTS]
  Q --> E[本地 Embedding 模型]
  E --> V[(pgvector)]
  K --> M[合并候选]
  V --> M
  M --> R[本地 Jina Reranker]
  R --> S[读出来源上下文]
  S --> P[拼装提示词]
  P --> L[远端 LLM]
```

关键词找直接相关，向量找语义相关。Embedding 模型和 Reranker 都在本地跑，只有最后的推理在远端。

### 记忆写入的四条路径

| 路径 | 触发 | 执行者 | 作用 |
| --- | --- | --- | --- |
| In-session Memory | 对话中 | Main Agent | 即时记住重要信息 |
| Memory Consolidation | 每小时，有新信号时 | 后台 Worker | 提取、验证、整理和纠正记忆 |
| Relationship Maintenance | 每小时 | 后台 Worker | 维护人物和群体关系 |
| Dreaming | 每晚 | 后台 Worker | 反思互动，调整对用户的理解 |

作者说除了维护人物关系，其他都属于常规设计。

### 哪些记忆进上下文

| 文件 | 作用 | 加载方式 |
| --- | --- | --- |
| AGENTS.md | 运行说明 | 自动 |
| SOUL.md | 性格和语气 | 自动 |
| TOOLS.md | 工具和环境说明 | 自动 |
| IDENTITY.md | agent 身份 | 自动 |
| USER.md | 用户画像 | 自动 |
| MEMORY.md | 整理过的长期记忆 | 自动 |
| memory/people/INDEX.md | 关系索引 | 部分注入 |
| memory/people/*.md | 单个人物档案 | 按需 |
| memory/YYYY-MM-DD.md | 每日记忆 | 检索 |
| memory/bank/*.md | 历史知识 | 检索 |

小而稳定的文件每次都放进上下文开头。人物档案按需读，日记和知识库靠检索。

### 主动提醒：为什么难

[[muse-proactivity|主动提醒]]发错三次，用户就会降低期待，甚至卸载。发对一次，让人想起一件差点忘的事，用户会觉得值。

原文说这很依赖业务逻辑，因为模型不一定能理解一件事对人有多重要。Muse 针对不同类型的任务设计了不同的提示词。

### 主动提醒的流程

```mermaid
%% 图：后台从对话、记忆和关系、已连接服务、目标和进行中任务收集信号，生成候选。候选经过紧急度分级、证据验证和是否值得打断的判断。值得的再经过时间窗口、预算、用户活动和过期去重，才发给用户。用户反馈回到提醒偏好。
flowchart TB
  SRC[对话 / 记忆和关系 / 已连接服务 / 目标和任务] --> DISC[收集信号、补充上下文、生成候选]
  DISC --> U[Urgency Classifier]
  PREF[(PROACTIVE_PREFERENCES.md)] --> U
  U --> EV[Evidence Verification]
  EV --> MC[Message Composer]
  PREF --> MC
  MC --> K{值得打断吗}
  K -->|否| DROP[Suppress]
  K -->|稍后| QUEUE[(待处理候选)]
  K -->|是| DEL{可以发送吗}
  DELC[时间窗口 / 提醒预算 / 用户活动 / 过期和去重] --> DEL
  DEL -->|等| QUEUE
  DEL -->|已过期| DROP
  DEL -->|是| MSG[聊天消息和推送]
  QUEUE -.重新评估.-> U
  MSG --> FB[用户反馈]
  FB --> PREF
```

每个用户有自己的 PROACTIVE_PREFERENCES.md。比如有人认为和妻子相关的信息必须高优提醒。

### 紧急度四级

| 级别 | 含义 | 例子 |
| --- | --- | --- |
| Suppress | 忽略 | 广告、问卷、普通订单回执 |
| Normal | 有用但不急 | 关注的商品降价 |
| High | 有时间限制 | 明天的会议发生冲突 |
| Urgent | 需要立刻注意 | 即将起飞的航班突然取消 |

### 发送前的事实校验

一封邮件说订了酒店，另一封说取消了酒店。不校验，就可能发出已经失效的提醒。

所以 [[muse-urgency|分级]]之后还有 Evidence Verification。

### 提醒预算

每次提醒消耗 [[muse-budget|Budget]]，时间间隔越长，预算也应该越多。

预算和发送环节里的时间窗口、用户活动、过期去重一起决定候选能不能发出去。不能发的进待处理队列，之后重新评估。

### 为什么把 Agent Loop 放进个人 VM

Muse 的 [[muse-hatch|Agent Loop]] 跑在用户专属、24 小时运行的 VM 里。

缺点很明显：成本高，VM 要一直在线，VM 内部还要足够健壮，不能让 agent 搞坏环境。

另一条路线是把 Agent Loop 放在服务端，用户沙箱只作为按需启动的工具，成本低很多。

作者的解释是产品价值观：接入个人全部邮件的系统不能泄露隐私。所以 Muse 的大部分工程复杂度用在安全上。

对比表里，有公开信息证明把 Agent Loop 放在用户自己 VM 的，只有 Muse 一家。

### VM 里的分工

容器里是 Hatch、上下文管理、Skills、Shell / Python / CLI、Subagents、工作区和记忆文件。

容器外的受保护服务有 PostgreSQL、推理代理、[[muse-sentinel|Sentinel]]、[[muse-authd|Authd]]、安全分类器、Connector Workers 和 Browser Broker。

推理请求经推理代理发给 Meta 的模型基础设施，途中经过安全分类器。

### 通信：TLS 之外再加一层 Noise

```mermaid
%% 图：客户端先和 VM 入口经 Meta 边缘做 Noise XX 握手。之后用户消息在客户端加密，边缘只转发密文，VM 入口解密后交给 Hatch。回复反向加密送回。
sequenceDiagram
  participant C as Muse 客户端
  participant E as Meta 边缘
  participant I as VM 入口
  participant H as Hatch
  C->>E: 建立 WSS 连接
  E->>I: 路由到个人 VM
  C->>I: 经边缘做 Noise XX 握手
  I-->>C: 握手响应
  C->>C: 用 Noise 加密消息
  C->>E: 加密请求
  E->>I: 转发密文
  I->>H: 经 Unix socket 交给 Hatch 明文
  H->>I: 回复片段
  I->>E: 用 Noise 加密的帧
  E->>C: 转发密文
```

[[muse-noise|Noise]] 这一层的密钥在用户自己的 VM 里，所以通信的中间层看不到明文。

消息在个人 VM 的 PostgreSQL 里持久化。Hatch 检索记忆、拼上下文，经推理代理调模型，需要时执行工具再继续。

### VM 里再套一层容器

每个用户独占一台 VM 已经算比较安全。Muse 还在 VM 里加了 [[muse-nspawn|systemd-nspawn]] 容器。

原因是个人 VM 里存着用户全部隐私数据，而 Agent Loop 的运行很难信任，可能被外部攻击诱导产出恶意代码。所以 Agent Loop 本身的执行也要隔开。

容器和外面的服务之间只走受限的进程间通信，两边共用 VM 的内核。

### 容器的三道隔离

**权限**：靠 [[muse-userns|User Namespace]]。容器里看到的是 root，在 VM 一侧仍是普通用户。

**文件系统**：容器能访问的只有挂进来的用户工作区，以及只读挂载的工具目录。数据库、OAuth 凭证、安全配置都在容器外。agent 要用这些，得走受控渠道。

**网络**：容器对外的访问都要经过 [[muse-sentinel|Sentinel]]。Sentinel 认为有风险，就主动问用户是否授权。

### 怎么判断一次网络访问有风险

作者认为这是 Muse 最精彩的设计：用内核级[[muse-taint|数据追踪]]，识别某个进程之前有没有访问过用户数据。

访问过的进程，哪怕只发一次普通 HTTPS 请求，也非常可疑。没访问过用户数据的进程，只要保证这次网络调用本身安全就行。

难点在于，只看出网请求本身，看不出请求里有没有夹带用户数据。追踪把判断依据从「请求长什么样」换成了「发请求的进程碰过什么」。最后一句是本页对原文的概括。

### Gmail 授权：token 留在 VM 里

用户在客户端发起连接 Gmail，请求用 Noise 加密送到 VM，由 Authd 生成授权链接。

用户在 Google 页面同意后，回调带着 [[muse-auth-code|authorization code]] 经客户端加密送回 VM，交给 Authd。

Authd 拿 code 去 Google 换 access token 和可能的 refresh token，存在个人 VM 里。code 只能用一次，所以 Meta 在架构上可以完全不碰这个 token。

### Gmail 执行：真 token 只在最后一刻出现

```mermaid
%% 图：Agent 先向 Sentinel 申请权限，需要时 Sentinel 直接问用户客户端。通过后 Agent 把请求交给 Gmail Worker，Worker 从 Authd 拿到 Surrogate token。Worker 带 Surrogate token 的请求经过 Sentinel，Sentinel 检查后向 Authd 换真 token 再发给 Gmail API。返回结果由 Worker 过滤验证码等内容后交给 Agent。
sequenceDiagram
  participant A as Hatch Agent
  participant S as Sentinel
  participant W as Gmail Worker
  participant D as Authd
  participant G as Gmail API
  A->>S: 申请 Gmail 搜索权限
  S-->>A: 允许 / 问用户后的决定 / 拒绝
  A->>W: 经 Unix socket 传结构化参数
  W->>D: 申请凭证引用
  D-->>W: Surrogate token
  W->>S: 带 Surrogate token 的请求
  S->>S: 检查目标、IP、方法和路径、授权范围
  S->>D: 解析 Surrogate token
  D-->>S: 真 access token
  S->>G: 替换成真 token 后发出请求
  G-->>W: 经 Sentinel 返回
  W->>W: 过滤验证码、重置密码链接、免密登录链接
  W-->>A: 过滤后的邮件数据
```

四个关键点：

1. Sentinel 判断能不能执行、要不要用户确认。它直接问用户的客户端，不经过 agent，所以 agent 没法靠[[muse-prompt-injection|提示词注入]]伪造批准。
2. Gmail Worker 先向 Authd 要 [[muse-surrogate|Surrogate token]]，不是真 token。
3. 请求经 Sentinel 转发。Sentinel 检查合规后，拿 Surrogate token 向 Authd 换真 token，再发出去。
4. Worker 拿到返回后过滤敏感信息，比如 OTP 验证码邮件。

access token 过期时，由 Authd 用 refresh token 向 Google 换新的。

### 三个组件各管一段

- [[muse-sentinel|Sentinel]]：除 Authd 外唯一能明文看到 access token 的组件，负责所有安全检查。
- [[muse-authd|Authd]]：专职存 token，对外发 Surrogate token。
- Gmail Worker：封装 Gmail 的业务细节，比如 Google API 格式和邮件过滤。

作者选 Gmail 做例子，是因为读 Gmail 的权限往往也意味着能登录很多其他网站，相当于对 agent 基础设施的压力测试。

### 浏览器：放进单独的 VM

常见做法是起一个 Chromium 进程，用 [[muse-cdp|CDP]] 控制。原文说这样太容易被提示词注入或 agent 自己犯错带去做危险操作。

Muse 用远端浏览器 VM。另一个理由是资源：Chromium 占内存大，个人 VM 的内存不一定够，浏览器也不需要常驻。单独的 VM 可以自己定内存规格和生命周期。

### 浏览器任务怎么走

1. 所有浏览器命令由 [[muse-broker|Browser Broker]] 代理，agent 不能直接控制浏览器。
2. Broker 不把 CDP 暴露给 agent，只给一组有限的工具。agent 不能在网页上执行 JS。
3. agent 看不到 HTML，只拿到[[muse-a11y-tree|Accessibility Tree]]快照。
4. 浏览器 VM 有租期，不用时销毁。

租期由 Lease Helper 经 Stefi 向 Meta 的浏览器 VM 调度申请。已有可用租期就复用。

浏览器 VM 本身无状态，但 Cookies 有状态。Muse 让所有浏览器存储共享同一个 [[muse-profile|Chromium Profile]]，新的浏览器 VM 都能拿到它。

Profile 存在哪里，Meta 没有披露。Muse 支持同时开两个浏览器 VM，所以还有并发写入的问题。作者猜测这块实现复杂，可能还在演进。

### 安全的边界在哪

原文列了三个常见疑问：

1. Meta 员工技术上能不能进入个人 VM：能。
2. 进入后能做什么：能改 Agent Loop 二进制，能读本地所有记忆文件和工作区文件；拿不到 Muse 聊天记录、Connector OAuth token、浏览器 Cookies。
3. 合规框架下 Meta 会拿到什么：最终数据要明文发给推理服务，推理侧理论上能拿到所有轨迹。Meta 的隐私条款也表示会分析轨迹。

作者把第 3 点称为这套防护最大的「漏洞」。

## 参考

### 五家 Personal Agent 的安全机制对比

| 机制 | Meta Muse | Claude Duet | ChatGPT Dots | Grok Bot | Perplexity Computer |
| --- | --- | --- | --- | --- | --- |
| 专属云环境 | 每用户 | 有 | 每个 Dot | 每用户 | 每任务 |
| Agent Harness 位置 | 个人 VM | 未披露 | 与沙箱分开 | 服务端 | 未披露 |
| 执行沙箱 | systemd-nspawn | 有 | 有 | Firecracker | Firecracker |
| 凭证隔离 | Authd | 外部 Vault | 凭证服务 | 服务端 | 外部 Vault |
| 凭证注入 | Sentinel | 外部代理 | 安全登录 | 服务端 MCP | 网络网关 |
| 独立浏览器 VM | 有 | 有 | 未披露 | 未披露 | 未披露 |
| 独立动作审查 | 有 | 有 | 有 | 有 | 有 |
| 出网控制 | 有 | 未披露 | 未披露 | 企业管控 | 有 |
| 内核级污点追踪 | 有 | 未披露 | 未披露 | 未披露 | 未披露 |
| Confidential VM | 可选 | 未披露 | 未披露 | 未披露 | 未披露 |

表里「未披露」只表示没有公开信息，不等于没有这个机制。

### 原文没有说清的地方

- 内核级数据追踪具体怎么打标记、怎么跨进程传播，原文没说。
- 浏览器 Profile 的存储位置和并发写入怎么处理，Meta 没披露。
- 聊天记录在个人 VM 的 PostgreSQL 里持久化，但员工进入 VM 后「无法获得 Muse 聊天记录」，原文没解释这两者怎么同时成立。
- 文章基于公开资料和逆向分析，作者自己声明不一定符合 Meta 内部实现。

## 跟 Ryan 自己项目和处境的结合点

### 多 agent 编排

Muse 的 Subagent 继承 main agent 的上下文，并发处理，只把结果汇总回来，中间的工具调用不进 main agent。

这和你看过的 Router / Worker 思路相反：那边 Worker 上下文隔离，这边 Subagent 带着上下文出发。两种取舍可以对照：继承上下文省去交代背景，隔离上下文避免细节污染。后一句是本页的对照，不是原文的说法。

### 长任务控制

记忆写入有三条后台路径，按小时或按晚触发。主动提醒有待处理队列，暂时不能发的候选之后重新评估。

这两个都是「不在用户请求里做完」的后台调度。做长任务时，后台整理和延迟重试可以照这个分工拆。

### 小模型

检索里的 Embedding 和 Jina Reranker 都在本地 VM 跑，只有最后推理去远端。紧急度分级也是一个分类环节。

这类窄任务适合小模型。你做小模型微调时，可以把「记忆重排」和「提醒分级」当作候选任务，用自己的数据评估。

### 交易自动化

交易系统同样要碰高权限凭证：交易所 API key。Muse 的做法是凭证只存在一个组件里，执行方只拿替代令牌，真正的密钥在出网那一刻才换上。

还有一条可借鉴：需要确认的操作，确认请求直接发给人，不经过 agent。

### 内容创作

原文的写法可以参考：先讲产品体验，再讲为什么选重的架构，最后逐个拆安全组件，并用一张对比表收尾。

## 动手练习

### 练习 1. 用一张表模拟 Claims

建一个 SQLite 或 PostgreSQL 表，列为 id、claim、status、supersedes、predicate。写入「喜欢咖啡」，再写入「只喝无咖啡因」并让后者替代前者。

完成标准：

- 表里有两条 coffee_preference 记录，旧的是 Superseded，新的是 Active。
- 能用一条查询只查出当前 Active 的偏好。
- 能顺着 supersedes 查出这条偏好的变化路径。

### 练习 2. 画出一次「agent 读邮件」的信任边界

不看原文，凭记忆画一张图：从 agent 发起请求，到 Gmail Worker、Authd、Sentinel，再到 Gmail API，标出每一步谁能看到真 access token。

完成标准：

- 图标出了 agent、Gmail Worker、Authd、Sentinel 和 Gmail API。
- 标出了 Surrogate token 在哪一步换成真 token。
- 标出了用户确认请求从 Sentinel 直接到客户端，不经过 agent。
- 画完和本页「Gmail 执行」一节对照，写下不一致的地方。

### 练习 3. 给自己的一个 agent 列出出网风险

挑你自己的一个会联网的 agent 或脚本，列出它能读到的敏感数据，和它能访问的外部地址。

完成标准：

- 有一张清单，列出敏感数据和外部地址。
- 每个外部地址标了：发请求的进程之前可能读过哪些敏感数据。
- 写下哪些请求如果按 Muse 的思路，应该先问用户。

## 自测

先写再看。

### Claims 为什么放进 PostgreSQL，而不是 Markdown 文件？

<div class="try" data-try="muse-claims">
  <label class="try-label" for="try-muse-claims">你的回答</label>
  <textarea id="try-muse-claims" data-try-input rows="4"></textarea>
  <label class="try-thought"><input type="checkbox" data-try-thought /> 我已经想过，直接看答案</label>
  <button type="button" data-try-reveal disabled>看答案</button>
  <div class="try-answer" hidden>
    <p>人的偏好会变。存在 Markdown 里，要么找到旧内容让模型改，要么再追加一条新描述，两种对模型都不友好。Markdown 擅长只追加的写入和 grep 检索。PostgreSQL 能给每条 Claim 记状态和 Supersedes 关系，既能查当前状态，也能看到变化路径。</p>
  </div>
</div>

### 已经有 TLS 了，为什么还要加一层 Noise？

<div class="try" data-try="muse-noise">
  <label class="try-label" for="try-muse-noise">你的回答</label>
  <textarea id="try-muse-noise" data-try-input rows="4"></textarea>
  <label class="try-thought"><input type="checkbox" data-try-thought /> 我已经想过，直接看答案</label>
  <button type="button" data-try-reveal disabled>看答案</button>
  <div class="try-answer" hidden>
    <p>原文说 Noise 这一层的密钥保存在用户自己的 VM 里，所以通信的中间层看到的是加密信息。边缘只转发密文，到 VM 入口才解密。原文没有明说边缘会终止 TLS，这一点是推断。</p>
  </div>
</div>

### 每个用户已经独占一台 VM，为什么 VM 里还要加容器？

<div class="try" data-try="muse-container">
  <label class="try-label" for="try-muse-container">你的回答</label>
  <textarea id="try-muse-container" data-try-input rows="4"></textarea>
  <label class="try-thought"><input type="checkbox" data-try-thought /> 我已经想过，直接看答案</label>
  <button type="button" data-try-reveal disabled>看答案</button>
  <div class="try-answer" hidden>
    <p>个人 VM 架构下，用户所有隐私数据都存在本地，而 Agent Loop 的运行很难信任，可能被外部攻击诱导产出恶意代码。所以 Agent Loop 本身的执行也要隔开。数据库和 OAuth 凭证放在容器外，容器对外的网络也要经过 Sentinel。</p>
  </div>
</div>

### 内核级数据追踪解决了什么问题？

<div class="try" data-try="muse-taint">
  <label class="try-label" for="try-muse-taint">你的回答</label>
  <textarea id="try-muse-taint" data-try-input rows="4"></textarea>
  <label class="try-thought"><input type="checkbox" data-try-thought /> 我已经想过，直接看答案</label>
  <button type="button" data-try-reveal disabled>看答案</button>
  <div class="try-answer" hidden>
    <p>Sentinel 要判断一次网络访问有没有风险。追踪能识别某个进程之前有没有访问过用户数据：访问过的进程，哪怕只发一次普通 HTTPS 请求也非常可疑；没访问过的，只要保证这次网络调用本身安全就行。原文列出的手段是 eBPF、cgroup 和 Security Module Hooks。</p>
  </div>
</div>

### Gmail Worker 为什么拿不到真正的 access token？Surrogate token 在哪里被换掉？

<div class="try" data-try="muse-surrogate">
  <label class="try-label" for="try-muse-surrogate">你的回答</label>
  <textarea id="try-muse-surrogate" data-try-input rows="4"></textarea>
  <label class="try-thought"><input type="checkbox" data-try-thought /> 我已经想过，直接看答案</label>
  <button type="button" data-try-reveal disabled>看答案</button>
  <div class="try-answer" hidden>
    <p>Authd 专职存 token，只对外发 Surrogate token。Gmail Worker 带着 Surrogate token 发请求，请求经过 Sentinel。Sentinel 检查目标、IP、方法和路径、授权范围后，拿 Surrogate token 向 Authd 换真 token，替换后再发给 Gmail API。原文说除 Authd 外，只有 Sentinel 能明文看到 access token。</p>
  </div>
</div>

## 原文链接

- 原文：[Muse 解密：围绕安全设计的 Personal Agent 架构](https://blog.joway.io/posts/how-muse-works/)
- 原文引用的 Meta 官方：[How We Designed Muse](https://muse.ai/blog/how-we-designed-muse)、[How We Built Safety Into Muse](https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse)、[Securing Muse](https://muse.ai/blog/securing-muse)
- 基础概念参考：[Noise Protocol Framework](https://noiseprotocol.org/noise.html)、[systemd-nspawn 手册](https://www.freedesktop.org/software/systemd/man/latest/systemd-nspawn.html)、[user_namespaces(7)](https://man7.org/linux/man-pages/man7/user_namespaces.7.html)、[PostgreSQL 全文检索](https://www.postgresql.org/docs/current/textsearch-intro.html)
