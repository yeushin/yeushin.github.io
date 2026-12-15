---
title: "从 Vibe Coding 到 Spec Coding：使用 AI 从零构建一个 Vue3 移动端 H5 项目（上篇）"
description: "从 Vibe Coding 的失控信号讲起，厘清 Spec Coding、Agent Skills 与 AGENTS.md / CLAUDE.md / SKILL.md 的分工，并以领券 H5 为例完成工程目录设计与前四个阶段：Spec、Plan、Tasks、Skills。"
publishDate: 2026-03-12
tags: ["AI", "前端", "Vue 3", "Spec Coding", "工程化"]
---

> **这是一篇技术学习记录，不是官方文档。**
>
> 我用一个完整的实战项目，把「Vibe Coding」和「Spec Coding」两种方式放在同一条链路上对比：
> 先写 Spec，再做技术方案 Plan，再拆 Tasks，再沉淀 Agent Skills，最后才让 AI 按图施工写代码，
> 并用 Code Review、测试与验收收口。
>
> 本篇为**上篇**，覆盖概念澄清、项目设计与前四个阶段（Spec / Plan / Tasks / Skills）；
> 代码实现、Code Review 与验收在[下篇](/blog/vibe-to-spec-coding-part2/)。
>
> **前置声明（请务必先读）**
>
> 1. 文中所有命令与结果，凡标注「已执行」的，都是我在本机实际运行过的；未运行的（真机、E2E、真实后端）
>    一律显式标注「未执行」，并给出复现命令。**我不会用推测冒充结论。**
> 2. 示例项目 `h5-coupon-campaign` 是教学演示项目，**没有真实后端**，接口由 Mock 提供；
>    Mock 字段与接口契约一致，但不代表后端已确认。
> 3. 文中出现的「我」的判断与踩坑，都是学习过程中的真实记录，包含我做错后被修正的部分
>    （例如超时不展示「结果确认中」的问题，就是在整合本篇时发现的）。
> 4. 代码块里出现路径时，均为项目内真实存在的路径。

---

## 目录

| 章节 | 内容 |
| --- | --- |
| 1 | 前言：为什么要学习 Spec Coding |
| 2 | Vibe Coding 是什么 |
| 3 | Spec Coding 是什么 |
| 4 | Vibe Coding 和 Spec Coding 的区别 |
| 5 | Agent Skills 是什么 |
| 6 | AGENTS.md、CLAUDE.md、SKILL.md 的区别 |
| 7 | 实战项目介绍 |
| 8 | 项目工程目录设计 |
| 9 | 第一阶段：AI 需求分析与 Spec 编写 |
| 10 | 第二阶段：技术方案 Plan |
| 11 | 第三阶段：Tasks 任务拆分 |
| 12 | 第四阶段：Agent Skills 设计 |

---

## 1. 前言：为什么要学习 Spec Coding

### 1.1 我遇到的困境

过去一年我用 AI 写前端代码的频率越来越高，方式基本是「说一句需求 → AI 出一段代码 → 我贴进项目 →
跑一下 → 不对再说一句」。这种方式很快，但用得越久，越容易撞上几堵墙：

- **意图漂移**：聊到第 20 轮，AI 已经忘了第 3 轮定下的约定，开始自己发明字段名和状态。
- **上下文蒸发**：换一个会话，之前说过的规则全部消失，我只能重新描述一遍，而描述往往和上次不一样。
- **质量靠运气**：同一个需求，不同的人用不同的说法，得到的代码质量差一个档次；我甚至无法解释
  为什么这次比上次好。
- **改动成本高**：一旦需求变化，AI 会在几十个文件里"顺手"改东西，改完也说不清改了哪些、为什么。
- **责任边界模糊**：出了线上问题，我无法回答"当初为什么这么设计"，因为没有留下任何决策痕迹。

这些问题的共同根源是：**我的意图只存在于对话里，而对话是不可追溯、不可评审、不可对照的。**

### 1.2 Vibe Coding 的能力与天花板

Vibe Coding（暂且把它理解为"凭感觉驱动 AI 写代码"）在原型、Demo、一次性脚本上非常好用。
它的天花板出现在三处：

1. **多人协作**：别人无法复用你的那串 prompt，也无法校验它是否被正确执行。
2. **中长期维护**：三个月后回来改需求，代码里的约定没有任何文档支撑。
3. **质量下限不可控**：AI 的发挥取决于你当次的表达，而不是团队统一的工程标准。

所以我想验证的问题是：**能不能在保留 AI 效率的前提下，把"意图"和"约束"先固化成文档，
让 AI 去执行文档，而不是执行我的临时发挥？** 这就是 Spec Coding 的思路。

### 1.3 Spec Coding 试图解决什么

Spec Coding 的核心动作是：**先写规格，再写代码**。规格不是一句需求描述，而是一组可评审、
可对照的工件（artifact），每份工件都有明确的输入、产出和负责人。

我在这次实战中使用的工件链是：

```text
需求  →  spec.md（做什么、验收标准是什么）
      →  plan.md（怎么做、技术选型与风险）
      →  tasks.md（分几步做、每步的完成条件）
      →  SKILL.md（把可复用的工作方式固化成技能）
      →  代码
      →  测试 / Review / acceptance.md（对照 spec 逐条验收）
```

每一步都遵循同一个原则：**AI 的输出必须能被下一个人（或下一次会话的 AI）对照上一份工件校验。**
这样"意图"就不再只存在于对话里。

### 1.4 本篇的完整链路

本篇按 7 个阶段展开，每个阶段我都会给出：

- 为什么需要这一步；
- 一条可以直接复制给 AI 的 Prompt；
- AI 应该先读哪些文档；
- AI 应该输出什么；
- 我作为开发者如何审核；
- 这一步做完之后，下一步该执行什么；
- 遇到过的问题和修正方式。

### 1.5 阅读前提

读者最好有 Vue2/Vue3 + TypeScript 的实际开发经验，做过 H5 或组件化项目。文中不会解释
`ref`/`computed` 这类基础语法，但会解释**为什么这样组织工程**，以及**怎样指挥 AI 这样组织**。

---

## 2. Vibe Coding 是什么

### 2.1 它不是什么

先澄清：Vibe Coding 不是某个框架或官方术语，而是一种**工作方式的俗称**——开发者用自然语言
描述想法，让 AI 直接生成可运行代码，然后靠运行结果和直觉不断微调。

### 2.2 典型工作流

```text
我：「帮我做一个领券页面，橙色的，要有倒计时」
AI：（生成 3 个文件）
我：（贴进去，跑起来，截个图）「按钮太小了，而且倒计时没动」
AI：（改）
我：「领取的时候要弹登录」
AI：（改）
...
```

### 2.3 它真正擅长的场景

| 场景 | 为什么适合 |
| --- | --- |
| 原型 / Demo / 一次性活动页 | 交付周期以小时计，不需要长期维护 |
| 探索新技术 | 让 AI 快速铺一遍 API 用法，我再读文档筛选 |
| 机械性代码 | 类型定义、样板代码、正则、格式化函数 |
| 单点问题排查 | 把报错丢给它，快速拿到可能原因 |

### 2.4 它在什么情况下会失控

我在实践中总结出 6 类信号，出现任意一类就该考虑切换到 Spec 驱动：

1. **需求超过 3 个页面**：AI 开始重复造轮子，同一套状态逻辑在不同页面写法不同。
2. **存在明确的状态机**：比如"可领取 / 已领取 / 已抢光 / 已过期"，AI 会用 `boolean` 凑。
3. **涉及前后端契约**：字段名、错误码、金额单位，口头约定一定会漂移。
4. **有幂等、并发、超时等边界**：这些是最容易"看起来能跑、上线就出事"的地方。
5. **需要长期维护**：半年后还要有人改。
6. **多人协作**：需要让其他人（或其他 AI）按同一套约定继续干。

本项目（领券 H5）恰好同时命中 1~6，很适合用来做对比实验。

---

## 3. Spec Coding 是什么

### 3.1 一句话定义

Spec Coding（Spec-Driven Development）= **把"要做什么"和"怎么验收"先写成结构化文档，
让 AI 在文档约束下实现，并用文档逐条验收。**

注意它不是"写一份 PRD 然后丢给 AI"。区别在于：Spec 里的验收标准必须是**可判定的**
（Given/When/Then），而不是一句"体验要好"。

### 3.2 四层工件

| 工件 | 回答的问题 | 粒度 | 谁负责 |
| --- | --- | --- | --- |
| `spec.md` | 做什么？什么算做完？ | 业务规则 + 验收标准 | 人主导，AI 辅助推导 |
| `plan.md` | 用什么技术做？风险在哪？ | 架构、目录、契约、状态机 | 人决策，AI 出方案 |
| `tasks.md` | 分几步做？每步的完成条件？ | 任务级，含依赖 | 人确认，AI 拆分 |
| `SKILL.md` | 某类工作以后怎么重复做？ | 流程级 | 人抽象，AI 固化 |

这四层是**逐级细化**的关系：spec 不改，plan 就不能换技术方案；plan 不改，tasks 就不能加需求。

### 3.3 与传统开发的对应关系

| 传统环节 | Spec Coding 中的对应物 | 关键差异 |
| --- | --- | --- |
| 需求评审 | 评审 `spec.md`（重点看 AC 是否可判定） | 评审对象是验收标准，不是方案 |
| 技术方案设计 | `plan.md` | 必须写清"不引入什么"和风险 |
| 排期 / 拆解 | `tasks.md` | 每个任务自带完成条件，可直接执行 |
| 代码规范 | `AGENTS.md` + ESLint 硬规则 | 规范由工具强制，不靠自觉 |
| 测试用例 | 测试文件 + `acceptance.md` | 用例编号回链到 AC |
| 验收 | 对照 `spec.md` 逐条签核 | 验收不看"像不像"，只看 AC |

### 3.4 它的代价

也要诚实：Spec Coding 前期更慢。写一份 18 条 AC 的 spec 加上 plan 和 tasks，
比我直接开写要多花数倍时间。**它换来的不是"写得快"，而是"改得准、查得到、交得出去"。**

---

## 4. Vibe Coding 和 Spec Coding 的区别

### 4.1 对比表

| 维度 | Vibe Coding | Spec Coding |
| --- | --- | --- |
| 意图载体 | 对话消息 | `spec.md` / `plan.md` / `tasks.md` |
| 上下文来源 | 当前会话 | 仓库里的工件 + `AGENTS.md` |
| 变更方式 | 追加一句"再改一下" | 修订工件版本，再改代码 |
| 质量下限 | 取决于当次表达 | 由 AC 和硬规则决定 |
| AI 自由度 | 高（它会自己选结构） | 低（结构、命名、目录都被约束） |
| 开发者角色 | 对话者、试错者 | 定义者、评审者 |
| 适合规模 | 小、短命 | 中大型、长期维护 |
| 可追溯性 | 几乎为零 | 每条代码都能回链 AC / 任务 |

### 4.2 一个直观的对照

同样是"实现领券"：

**Vibe 式的说法**

> 「帮我在首页加一个领券按钮，点了就领取，成功显示已领取。」

这句话里有 4 个没有定义的词：领取失败怎么办？重复点怎么办？没登录怎么办？抢光了怎么办？
AI 会替你决定，而它的决定未必是你想要的。

**Spec 式的说法**（摘自本项目的 AC-006 / AC-009 / AC-012）

> **AC-006**：Given 用户已登录、券为 `AVAILABLE`，When 用户在 1 秒内连续点击「立即领取」5 次，
> Then 仅产生 **1 次**有效领取请求，请求期间按钮禁用并展示 loading。
>
> **AC-009**：Given 领取请求已发出、网络中断，When 请求超时（>10s），Then 释放 loading，
> 展示「网络异常」与「重试」入口，**不产生第二次请求**。
>
> **AC-012**：Given 服务端扣券成功但客户端超时未收到响应，When 客户端超时触发，
> Then 领取过程置为 `FAILED`（原因 `TIMEOUT`），展示「结果确认中」并给出「我的优惠券」入口，
> **前端不本地记账**。

后者没有给 AI 留下自由发挥的空间，也没有给验收留下模糊空间。

### 4.3 结论

两者不是替代关系。正确的姿势是：**用 Spec Coding 管理"要做什么和不许做什么"，
用 Vibe Coding 处理"具体怎么写"。** 第 17 节会给出具体的结合方法。

---

## 5. Agent Skills 是什么

### 5.1 定义

Agent Skill（技能）是一份**可被 AI 自动发现并按需加载的结构化指令文件**。它本质上是一个
带 YAML frontmatter 的 Markdown 文件，通常放在固定目录下。

最小结构：

```markdown
---
name: spec-authoring
description: 指导如何把模糊需求转化为可评审的 spec.md
---

# 正文：给 AI 的逐步指令
```

- `name`：目录名与 `name` 一致；
- `description`：AI 用这句话判断"现在该不该用这个技能"，所以要写清**适用场景**而不是
  "这是一个好技能"。

### 5.2 发现机制（目录约定）

我核对过 Claude Code 与 Codex 的目录约定，本项目采用同一份内容、两处可用的方式：

| 目录 | 作用方 | 说明 |
| --- | --- | --- |
| `.agents/skills/<name>/SKILL.md` | Codex / 通用约定 | 内容的**唯一事实源** |
| `.claude/skills/<name>` | Claude Code | 指向 `.agents/skills/<name>` 的**软链接** |

这样做的原因：AI 换工具时不必维护两份内容，也就不会出现"Claude 版改了、Codex 版没改"。

### 5.3 什么时候值得写成 Skill

不是所有流程都值得写成 Skill。我的判断标准是同时满足：

1. **会重复发生**（这个项目做完，下个 H5 还会用到）；
2. **有固定步骤**（不是"看着办"）；
3. **有明确的禁止行为**（否则 AI 一定会跑偏）；
4. **有可检查的产出**（能写出完成检查清单）。

本项目沉淀了 4 个 Skill：`spec-authoring`、`vue3-h5-implementation`、`mobile-h5-review`、
`frontend-verification`。第 12 节给出全文。

### 5.4 Skill 与 AGENTS.md 的区别

| 维度 | `AGENTS.md` | `SKILL.md` |
| --- | --- | --- |
| 加载时机 | 每次会话常驻 | 命中场景才加载 |
| 内容性质 | 项目级硬约束（目录、命名、禁令） | 某类任务的执行步骤 |
| 变更频率 | 很少 | 随经验迭代 |
| 数量 | 通常 1 份 | 可以多个 |

一句话：**AGENTS.md 管"永远不能做什么"，SKILL.md 管"这类事应该怎么做"。**

---

## 6. AGENTS.md、CLAUDE.md、SKILL.md 的区别

### 6.1 三者分工

| 文件 | 回答的问题 | 长度 | 内容举例 |
| --- | --- | --- | --- |
| `AGENTS.md` | 这个项目的工程宪法是什么 | 长（100+ 行） | 目录规则、依赖方向、状态归属、AI 禁令 |
| `CLAUDE.md` | Claude Code 该怎么上手这个项目 | 短（30 行左右） | 常用命令、与 AGENTS.md 的关系、特有约定 |
| `SKILL.md` | 某类任务的具体做法 | 中 | 触发条件、执行步骤、禁止行为、检查清单 |

### 6.2 为什么不把 AGENTS.md 复制成 CLAUDE.md

我一开始的做法是把 `AGENTS.md` 内容复制一份到 `CLAUDE.md`，结果两次修改不同步，出现了
两份互相矛盾的规范。后来改成：

- `AGENTS.md` 是**唯一事实源**，包含所有工程约束；
- `CLAUDE.md` 只做三件事：指向 `AGENTS.md`、列出常用命令、记录 Claude Code 特有的约定
  （比如 `/command` 映射、软链技能目录）。

这样任何修改只有一处，不会漂移。

### 6.3 三者的加载边界

- `AGENTS.md` / `CLAUDE.md`：进入项目即加载，因此**必须精简**，太长会挤占上下文。
- `SKILL.md`：按需加载，因此可以写得很细，把推导过程、反例、检查清单都放进去。

这也是为什么我把"如何从 Spec 推导 Plan"这种长教程放进 Skill，而不是放进 AGENTS.md。

---

## 7. 实战项目介绍

### 7.1 为什么选"领券 H5"作为练手项目

我需要一个同时具备以下特征的项目，才能把 Spec Coding 的价值逼出来：

- 有明确的业务状态机（活动三态 × 券五态）；
- 有前后端契约（字段、错误码、金额单位）；
- 有幂等 / 并发 / 超时等真正的工程难点；
- 有移动端适配的真实约束（安全区、`100vh`、微信 WebView）；
- 规模适中（3 个页面），能在一次练习里走完整个链路。

领券活动页刚好全部命中，而且是运营最高频的需求之一，学完可以直接复用。

### 7.2 功能范围

**范围内**：活动首页、活动详情、我的优惠券三个页面；活动三态与券五态展示；登录校验与
Mock 登录；领券与防重复提交；三类异常兜底（网络/5xx/登录失效）；Mock API；移动端适配；
单元测试与 E2E；工程规范与 Spec/Plan/Tasks/Skills。

**明确不做**（写在 spec 的范围外清单里，防止 AI 自行扩展）：运营后台、支付/下单/核销、
真实 OAuth 与微信 JSSDK、分享裂变、真实埋点上报、多活动聚合、券转赠、风控、手机号授权。

这份"不做什么"的清单非常重要——**AI 最容易犯的错就是热情过度，顺手帮你加功能。**

### 7.3 三组状态（整个项目的核心）

| 状态组 | 取值 | 归属 |
| --- | --- | --- |
| 活动状态 | `NOT_STARTED` / `ACTIVE` / `ENDED` | 服务端权威 |
| 券状态 | `AVAILABLE` / `CLAIMED` / `SOLD_OUT` / `EXPIRED` / `DISABLED` | 服务端权威 |
| 领取过程状态 | `IDLE` / `PENDING` / `SUCCESS` / `FAILED` | 前端临时，刷新即消失 |

外加两个派生概念：页面视图态（`LOADING` / `READY` / `EMPTY` / `ERROR`）和失败原因
（`NETWORK` / `TIMEOUT` / `BUSINESS` / `UNAUTHORIZED`）。

**最容易出错的地方**是把"领取过程状态"当成服务端状态去做本地推断，比如在客户端本地把券标记成
"已领取"。我在 Spec 里明确规定：**服务端成功但客户端超时未收到响应时，前端不本地记账**，
只提示"结果确认中"并给出查询入口。这条规则后来成了我代码审查的重点。

券状态还有一个优先级规则（多状态同时成立时）：

```text
DISABLED > SOLD_OUT > EXPIRED > CLAIMED > AVAILABLE
```

它被写成纯函数 `resolveCouponStatus()` 并有单测覆盖，避免散落在各组件里各写一套。

### 7.4 技术栈

| 技术 | 版本 | 用途 |
| --- | --- | --- |
| Vue | ^3.5 | 视图层，Composition API |
| TypeScript | ~5.6 | 全量 strict |
| Vite | ^5 | 开发与构建 |
| Vue Router | ^4 | 3 个页面 |
| Pinia | ^2 | 只有 `useUserStore` |
| Axios | ^1.7 | HTTP 客户端 |
| Vitest / @vue/test-utils / jsdom | ^2 / ^2 | 单测与组件测试 |
| Playwright | ^1 | E2E |
| Sass | ^1 | vw 换算与安全区 mixin |
| ESLint 9（flat config）+ eslint-plugin-boundaries | ^9 / ^4 | 规范与目录依赖硬规则 |
| Prettier | ^3 | 格式化 |

环境说明：本机默认 `node -v` 是 v16，跑不动这套工具链，所有命令都在
`/Users/yeusheen/.nvm/versions/node/v22.21.1/bin`（Node v22.21.1）下执行。

### 7.5 项目最终产物与验证状态

| 项目 | 命令 | 真实结果 |
| --- | --- | --- |
| 依赖安装 | `npm install` | ✅ 成功（362 packages） |
| 类型检查 | `npm run type-check` | ✅ 0 error |
| Lint | `npm run lint` | ✅ 0 error / 0 warning |
| 测试 | `npm run test` | ✅ 8 个测试文件 / 52 用例全绿 |
| 生产构建 | `npm run build` | ✅ 144 模块，vendor 165.58 kB（gzip 63.91 kB） |
| 开发服务器 | `npm run dev` + `curl` | ✅ HTTP 200，viewport meta 正确 |
| Skill 校验 | `npm run check:skills` | ✅ 4 个 Skill 通过 |
| Mock 不入生产包 | `grep -R "coupon_5001\|mockControl" dist` | ✅ 无匹配 |
| E2E | `npm run test:e2e` | ⚠️ **未执行**（浏览器下载未完成） |
| 真机移动端 | iOS / Android / 微信 | ⚠️ **未执行**（无真机环境） |
| 真实后端联调 | —— | ⚠️ 无真实后端 |

以上结果的完整验收表在第 15 节。

---

## 8. 项目工程目录设计

### 8.1 完整目录树（项目中的真实结构）

```text
h5-coupon-campaign/
├── app/                                  # 应用装配层（与业务无关）
│   ├── main.ts                           # 入口：挂载 router / pinia / 全局样式 / setTokenProvider
│   └── App.vue                           # 根组件：RouterView + 全局 Toast
│
├── assets/styles/                        # 全局样式
│   ├── reset.scss
│   ├── variables.scss                    # 颜色/间距/字号 + vw() / font-size() 函数
│   └── safe-area.scss                    # 安全区 mixin（只含 mixin，需在 SFC 内显式 @use）
│
├── components/                           # 通用组件（无业务语义）
│   ├── AppButton.vue
│   ├── AppToast.vue
│   ├── LoadingState.vue
│   ├── EmptyState.vue
│   └── ErrorState.vue
│
├── features/campaign/                    # 活动业务域（组件/composable/service/类型都内聚在这里）
│   ├── components/
│   │   ├── CampaignHeader.vue
│   │   ├── CampaignStatusBanner.vue
│   │   ├── CouponList.vue
│   │   ├── CouponCard.vue
│   │   └── CampaignContentView.vue       # 实现期补充：首页与详情页共用的内容编排层
│   ├── pages/
│   │   ├── CouponCampaignPage.vue
│   │   ├── CampaignDetailPage.vue
│   │   └── MyCouponsPage.vue
│   ├── composables/
│   │   ├── useCampaign.ts
│   │   ├── useCouponList.ts
│   │   └── useCouponClaim.ts             # 领取状态机（核心）
│   ├── services/
│   │   └── campaign.service.ts           # 活动域接口 + Mock/Http 双实现
│   └── types/
│       └── campaign.types.ts
│
├── router/index.ts                       # 3 条路由 + 兜底重定向
│
├── shared/                               # 跨特性技术设施（无业务语义）
│   ├── composables/
│   │   ├── useRequest.ts                 # 通用请求态（含竞态丢弃）
│   │   ├── usePageVisible.ts
│   │   ├── useSafeArea.ts
│   │   └── useToast.ts
│   ├── services/http.ts                  # Axios 实例 + 拦截器 + 错误归一化 + 重试
│   ├── stores/user.ts                    # 唯一的 Pinia store
│   ├── types/api.types.ts                # ApiEnvelope / ApiError
│   └── utils/
│       ├── format.ts                     # 金额（分→元）/ 日期 / 倒计时
│       ├── storage.ts
│       ├── ua.ts
│       └── scrollLock.ts
│
├── types/                                # 全局业务类型唯一事实源
│   ├── enum.ts                           # ActivityStatus / CouponStatus / ClaimProcessStatus / PageStatus / ApiErrorCode
│   └── global.d.ts
│
├── mock/                                 # Mock 层（仅开发/测试环境）
│   ├── index.ts
│   ├── campaign.mock.ts                  # Mock 数据 + mockControl 控制开关
│   └── campaign.mock.prod.ts             # 生产占位实现（构造即抛错）
│
├── tests/
│   ├── unit/                             # format / enum / ua / http
│   ├── component/                        # CouponCard / AppButton
│   ├── integration/                      # useRequest / useCouponClaim
│   └── e2e/                              # Playwright（代码就绪，未执行）
│
├── specs/001-coupon-campaign/            # 需求与设计文档（唯一事实源）
│   ├── spec.md
│   ├── api-contract.md                   # 接口契约（Draft，需后端确认）
│   ├── plan.md
│   ├── tasks.md
│   └── acceptance.md
│
├── scripts/check-skills.mjs              # 校验 Skill 软链与 frontmatter
├── .agents/skills/<name>/SKILL.md        # 4 个 Skill（唯一事实源）
├── .claude/skills/<name>                 # 指向 .agents/skills 的软链接
├── index.html
├── package.json / tsconfig.json / tsconfig.node.json
├── vite.config.ts / vitest.config.ts / playwright.config.ts
├── eslint.config.js / .prettierrc
├── .env.example / .env.development / .env.production
├── AGENTS.md
└── CLAUDE.md
```

### 8.2 各层职责

| 层 | 目录 | 职责 | 禁止 |
| --- | --- | --- | --- |
| 装配层 | `app/` | 组装 router/pinia/全局样式 | 不写业务逻辑 |
| 页面层 | `features/*/pages/` | 路由目标、编排、页面级状态 | 不直接调 Axios |
| 组件层 | `components/`、`features/*/components/` | 只接 Props、派 Emits | 不发请求、不读全局 store（通用组件） |
| Composable 层 | `features/*/composables/`、`shared/composables/` | 组合式逻辑、请求态、副作用 | 不持有业务文案 |
| Service 层 | `features/*/services/`、`shared/services/` | 定义 URL、组装参数、返回领域类型 | 不处理 UI 状态、不静默吞错 |
| 类型层 | `types/`、`shared/types/`、`features/*/types/` | 类型唯一事实源 | 不允许组件内重复定义同义类型 |
| 工具层 | `shared/utils/` | 纯函数 | 不允许副作用（storage 除外） |

### 8.3 依赖方向的硬规则

依赖只能从上到下：

```text
pages → components / composables → services → shared → types/utils
```

并且有四条禁止项，我用 `eslint-plugin-boundaries` 写成静态规则，**不允许用注释关闭**：

1. `shared/` 禁止 import `features/`；
2. `types/` 禁止 import 任何业务模块；
3. `components/`（通用）禁止 import `features/`；
4. `assets/` 禁止 import 业务模块。

这一条是 AI 协作的关键保障：**与其在 prompt 里反复叮嘱，不如让工具直接报错。**

### 8.4 三个关键取舍

| 取舍 | 选择 | 理由 |
| --- | --- | --- |
| 目录风格 | `features/` 聚合，不用 `views/ + api/` 扁平结构 | 改一个功能只动一个目录；删功能即删目录 |
| 是否有 `src/` | 无 `src/`，`@` 指向项目根 | 目录层级更浅，别名更直观（代价是要在配置里写清楚） |
| 状态管理 | Pinia 只保留 `useUserStore` | 活动/券状态是服务端的，用 composable 拉取即可，多一个 store 只是负担 |

> **一个必须记录的冲突**：`spec.md` 早期草稿里写的是「Mock 实现位于 `src/mock/`」，而最终
> 目录没有 `src/`。这是 Spec 草稿沿用 Vite 模板导致的口径漂移。按 `AGENTS.md` 的规定，
> AI 不得修改 `specs/` 下的文件，所以这条冲突被**显式记录下来等待人工确认**，而不是偷偷改掉。
> 第 15 节会给出完整清单。

## 9. 第一阶段：AI 需求分析与 Spec 编写

### 9.1 阶段目标

把一句模糊的业务愿望变成一份**可评审、可对照、可验收**的规格文档 `spec.md`。

这一阶段唯一的产出是文档，不写代码。判断标准只有一个：**任何一条验收标准，别人都能用它
判断"做完了没有"，而不会产生第二种理解。**

### 9.2 给 AI 的 Prompt（可直接复制）

```text
你是一名资深前端架构师，同时具备业务分析能力。现在我们要启动一个移动端 H5 项目，请你协助我把
需求整理成一份 spec.md。

【项目背景】
电商/零售运营需要在大促、节假日快速上线「领券」活动。相比 App 内活动页，H5 无需发版、可多渠道
投放（微信、短信、二维码、App WebView），开发成本低。核心问题是：让运营以最低成本投放一次领券
活动，让用户在最短时间内完成「看到 → 领取 → 去使用」的转化。

【功能范围】
1. 活动首页：展示活动状态与优惠券列表，提供领取入口
2. 活动详情：展示活动规则与使用指引
3. 我的优惠券：展示当前用户已领取的券
4. 登录校验：浏览不需要登录，点击领取时才要求登录
5. 领券交互：一键领取、防重复提交、成功/失败反馈
6. 异常兜底：网络异常、接口 5xx、登录态失效三类场景必须有可恢复出口
7. 移动端适配：iOS / Android / 微信 WebView
8. Mock API：本项目不包含真实后端，所有接口由 Mock 提供

【硬性要求】
- 输出文件路径固定为 specs/001-coupon-campaign/spec.md，使用中文，使用 Markdown。
- 必须包含以下小节：项目背景、项目目标、用户故事、功能范围（范围内/范围外）、非功能需求、
  页面组成、业务流程、页面状态、优惠券状态、业务规则、异常处理、接口需求、移动端适配要求、
  验收标准、待确认问题。
- 验收标准必须使用 Given/When/Then 格式，每条都要能被判定通过或不通过，禁止出现「体验良好」
  「性能较优」这类不可判定的表述。数量不少于 15 条。
- 用户故事用表格给出，字段为：ID、作为、希望、以便、优先级。
- 必须显式区分「服务端权威状态」和「前端临时状态」，并说明各自在什么情况下失效。
- 必须给出券状态的优先级规则（多个状态同时成立时展示哪一个）。
- 必须包含一份「范围外清单」，明确写出这次不做什么以及原因。
- 必须包含一份「待确认问题清单」，字段为：编号、问题、影响、当前教学决策、需谁确认。
- 重要约束：禁止在 spec 中出现具体技术选型（Vue/Vite/目录结构），那是下一阶段的事。
- 重要约束：Mock 实现不等于后端契约，必须在文档中显式声明这一点。

【你的工作方式】
先向我提出澄清问题（最多 10 个），等我回答后再输出完整 spec。若我不回答，就按「当前教学决策」
列的默认值继续推进，并在文档中标注该决策尚未被业务方确认。

【输出】
只输出 spec.md 的完整内容，不要额外解释。
```

### 9.3 AI 应该先读哪些文档

这个阶段项目还没建立，所以答案是：**只读我提供的需求，不要读任何已有代码。**

如果是在已有项目里追加功能，则应读：`AGENTS.md`、现有的 `specs/` 目录、相关的既有类型定义。
**不要读业务代码**——否则 AI 会被现有实现带偏，把"现在是什么样"写成"应该是什么样"。

### 9.4 AI 应该输出什么

一份 `spec.md`，本项目的实际结构如下（摘要，全文见 9.6）：

| 小节 | 内容 |
| --- | --- |
| 1 项目背景 | 为什么做、解决什么问题、Mock 声明 |
| 2 项目目标 | 5 条目标 + 非目标指向 4.2 |
| 3 用户故事 | US-001 ~ US-014 |
| 4 功能范围 | 范围内清单 + 范围外清单（含原因） |
| 5 非功能需求 | NFR-01 ~ NFR-06，每条带验证方式 |
| 6 页面组成 | 3 个页面 × 路由 × 职责 × 数据依赖 |
| 7 业务流程 | 主流程伪代码 + 领取流程状态机 |
| 8 页面状态 | 视图态 4 态 + 局部错误 + 重新可见 |
| 9 优惠券状态 | 活动三态、券五态、优先级、领取过程四态、状态归属 |
| 10 业务规则 | BR-01 ~ BR-10 |
| 11 异常处理 | EX-01 ~ EX-12（含责任层） |
| 12 接口需求 | 5 个接口 + 契约边界（字段在 api-contract.md） |
| 13 移动端适配 | MA-01 ~ MA-07 |
| 14 验收标准 | **AC-001 ~ AC-018**（Given/When/Then） |
| 15 待确认问题 | Q-01 ~ Q-07 |

其中第 14 节是全篇的核心，后面所有阶段都要回链到它。

### 9.5 我如何审核

我用 7 条清单逐项检查：

| 检查项 | 判断标准 |
| --- | --- |
| AC 可判定 | 每条 AC 能否用"是/否"判断通过？有没有形容词式表述？ |
| 编号唯一 | AC / BR / EX / NFR / MA / US / Q 是否各自连号、无重复？ |
| 范围外清单 | 是否写了"不做什么"？AI 会不会顺手加功能？ |
| 状态归属 | 是否明确区分服务端状态与前端临时状态？ |
| 前后端职责 | 幂等、限领、库存这些裁决权是否都归服务端？ |
| 技术中立 | spec 里有没有混入框架/目录/命名等技术决策？ |
| 未决问题 | 模糊处是否被列为 Q，而不是被 AI 悄悄拍板？ |

任何一条不满足，我会让 AI 出**修订版**，而不是自己改文件——因为让 AI 改可以留下推理痕迹。

### 9.6 产出文档全文：`specs/001-coupon-campaign/spec.md`

~~~markdown
#### Spec: h5-coupon-campaign

| 项 | 内容 |
| --- | --- |
| 项目名称 | h5-coupon-campaign |
| 文档版本 | v1.0 |
| 状态 | Approved |
| 负责人 | 前端技术负责人 |
| 关联目录 | specs/001-coupon-campaign/ |
| 上游依赖 | 无 |
| 下游产物 | api-contract.md / plan.md / tasks.md |

---

### 1. 项目背景

电商/零售运营需要在大促、节假日快速上线"领券"活动。相比 App 内活动页，H5 具有
无需发版、可多渠道投放（微信、短信、二维码、App WebView）、开发成本低的优势。

本项目要解决的核心问题：让运营以最低成本投放一次领券活动，让用户在最短时间内完成
"看到 → 领取 → 去使用"的转化。

**重要声明**：本项目为教学与工程方法演示项目，**不包含真实后端实现**。所有接口通过
Mock 提供。Mock 实现与真实后端接口契约严格分离：
- Mock 实现位于 `src/mock/`，仅开发环境生效，不参与生产构建；
- 真实接口契约定义在 `api-contract.md`，Mock 必须与该契约保持一致，但**不代表**
  契约已被后端确认。

### 2. 项目目标

1. 提供活动首页、活动详情、我的优惠券三个 C 端页面。
2. 支持活动三态与券五态的正确展示与互转。
3. 支持登录校验、领券、防重复提交、异常兜底。
4. 适配 iOS / Android 移动端与微信 WebView。
5. 建立可复用的工程规范与 Spec 驱动开发流程。

**非目标**：见第 4.2 节范围外清单。

### 3. 用户故事

| ID | 作为 | 希望 | 以便 | 优先级 |
| --- | --- | --- | --- | --- |
| US-001 | 访客（未登录） | 不登录也能浏览活动首页与券列表 | 在决定参与前了解活动力度 | P0 |
| US-002 | 访客 | 点击领取时才被要求登录 | 先看到权益再登录，减少流失 | P0 |
| US-003 | 已登录用户 | 看到每张券的当前状态 | 一眼知道哪张还能领 | P0 |
| US-004 | 已登录用户 | 一键领取可领取的券并立即得到反馈 | 快速完成领取 | P0 |
| US-005 | 已登录用户 | 重复点击不会重复提交 | 避免误操作与重复扣券 | P0 |
| US-006 | 已登录用户 | 库存不足时明确知道"已抢光" | 不反复尝试 | P0 |
| US-007 | 已登录用户 | 网络异常时看到提示和重试入口 | 网络恢复后能继续 | P0 |
| US-008 | 登录态已过期的用户 | 操作时感知失效并重新登录 | 不丢失当前浏览上下文 | P0 |
| US-009 | 用户 | 在详情页看到规则与使用指引 | 知道券怎么用 | P1 |
| US-010 | 用户 | 在"我的优惠券"查看已领的券 | 确认结果并去使用 | P1 |
| US-011 | 用户 | 活动未开始/已结束看到对应状态 | 不浪费时间 | P0 |
| US-012 | 用户 | 加载中有骨架屏反馈 | 知道页面在加载 | P1 |
| US-013 | 用户 | 空券包看到空态引导 | 知道下一步做什么 | P1 |
| US-014 | 用户 | 微信/Safari/App 内体验一致 | 任何入口都能参与 | P0 |

### 4. 功能范围

#### 4.1 范围内（In Scope）

- 活动首页、活动详情、我的优惠券三个页面
- 活动状态与券状态的展示与互转
- 领券交互与状态流转（含防重复提交）
- 登录态判断与登录引导（Mock 登录）
- 请求层封装与三类异常处理（网络异常 / 业务失败 / 登录失效）
- Mock API（与接口契约分离）
- 移动端适配与微信 WebView 兼容
- 单元测试与端到端测试
- 工程规范、Spec、Plan、Tasks、Agent Skills

#### 4.2 范围外（Out of Scope）

| 明确不做 | 原因 |
| --- | --- |
| 运营后台 / 活动配置系统 | 独立系统，本项目只消费配置结果 |
| 支付、下单、核销 | 属于交易链路 |
| 真实 OAuth / 微信 JSSDK 授权 | 本项目用 Mock 登录，真实方案见第 15 节 Q-05 |
| 分享裂变 / 邀请助力 | 玩法独立，规则复杂 |
| 埋点真实上报 | 只保留埋点函数占位 |
| 多活动聚合列表 | 本次只做单活动 |
| 券转赠 / 赠券 | 涉及账户体系 |
| 风控 / 反作弊 | 由服务端负责，前端只透出结果 |
| 手机号授权 / 隐私合规流程 | 本项目不涉及，见第 15 节 Q-07 |

### 5. 非功能需求

| 编号 | 类别 | 要求 | 验证方式 |
| --- | --- | --- | --- |
| NFR-01 | 性能 | 在 4G 网络模拟（下行 4Mbps，RTT 100ms）下，首页关键内容可见时间 ≤ 2.5s（P75） | 性能面板实测 |
| NFR-02 | 兼容性 | 支持 iOS 13+ 的 Safari、Android 8+ 的 Chrome、近两年主流版本微信 WebView | 真机/云真机回归 |
| NFR-03 | 稳定性 | 单次领券请求超时时间上限 10s，超时后释放 loading | 代码审查 + 单测 |
| NFR-04 | 可用性 | 任何接口失败都必须有可恢复的出口（重试 / 引导），不允许出现无出口的空白态 | 走查 + E2E |
| NFR-05 | 可观测 | 关键操作（曝光、点击领取、领取成功/失败）提供埋点函数占位，不接真实 SDK | 代码审查 |
| NFR-06 | 可维护 | 首屏相关逻辑与状态视图通过单测覆盖 | 覆盖率报告 |

### 6. 页面组成

| 页面 | 路由 | 职责 | 数据依赖 |
| --- | --- | --- | --- |
| 活动首页 | `/` | 活动状态、券列表、领取入口 | 活动详情、券列表 |
| 活动详情 | `/campaign/:id` | 活动规则、使用指引 | 活动详情 |
| 我的优惠券 | `/my-coupons` | 已领券列表 | 我的券列表 |

### 7. 业务流程

#### 7.1 主流程

```text
进入首页 → 拉取活动状态
  ├─ NOT_STARTED → 展示倒计时 + 敬请期待（领取禁用）
  ├─ ENDED       → 展示活动已结束（领取禁用）
  └─ ACTIVE      → 展示券列表
        │
        ├─ 点击「领取」
        │     ├─ 未登录 → 登录引导 → 登录成功 → 回跳当前页（不自动重试）
        │     └─ 已登录 → 进入领取流程
        │           ├─ 成功 → 成功反馈 → 按钮变「已领取」/「去使用」
        │           ├─ 库存不足 → 提示已抢光 → 按钮禁用
        │           ├─ 已达限领 → 提示限领 → 按钮变「已领取」
        │           ├─ 登录失效 → 中断流程 → 登录引导
        │           └─ 网络异常 → 提示 + 重试入口
        │
        └─ 进入详情 / 我的券包
```

#### 7.2 领取流程（前端交互态）

```text
IDLE ──点击──▶ PENDING ──成功──▶ SUCCESS
                    ├──失败(可重试)──▶ FAILED ──重试──▶ PENDING
                    └──失败(终态:抢光/限领/失效)──▶ 服务端状态更新
```

`SUCCESS` / `FAILED` 为一次性交互态，页面重新可见时必须重新拉取服务端状态。

### 8. 页面状态

#### 8.1 视图态（前端）

| 视图态 | 触发条件 | 表现 |
| --- | --- | --- |
| `LOADING` | 首屏数据请求中 | 骨架屏 |
| `READY` | 请求成功且有内容 | 正常内容 |
| `EMPTY` | 请求成功但无内容 | 空态插画 + 引导 |
| `ERROR` | 请求失败 | 错误插画 + 原因 + 重试按钮 |

#### 8.2 局部错误

页面框架已渲染、但单个模块（如券列表）加载失败时，展示**模块级错误 + 局部重试**，
不整页报错。

#### 8.3 页面重新可见

页面从后台切回前台时，必须刷新活动状态与我的券状态（E12）。

### 9. 优惠券状态

#### 9.1 活动状态（服务端权威）

| 状态 | 含义 | 前端行为 |
| --- | --- | --- |
| `NOT_STARTED` | 未开始 | 倒计时 + 敬请期待，领取禁用 |
| `ACTIVE` | 进行中 | 正常领取 |
| `ENDED` | 已结束 | 活动已结束，领取禁用 |

#### 9.2 券状态（服务端权威）

| 状态 | 含义 | 前端行为 |
| --- | --- | --- |
| `AVAILABLE` | 可领取 | 「立即领取」 |
| `CLAIMED` | 当前用户已领取 | 「已领取」/「去使用」 |
| `SOLD_OUT` | 库存为 0 | 「已抢光」，禁用 |
| `EXPIRED` | 超过有效期 | 「已过期」，禁用 |
| `DISABLED` | 运营下架 / 风控回收 / 活动结束联动 | 「已失效」，禁用 |

#### 9.3 状态优先级（多状态同时成立时）

```text
DISABLED > SOLD_OUT > EXPIRED > CLAIMED > AVAILABLE
```

#### 9.4 领取过程状态（前端临时）

| 状态 | 含义 | 存活周期 |
| --- | --- | --- |
| `IDLE` | 未发起 | 页面初始 |
| `PENDING` | 请求中 | 发出 → 收到响应或超时 |
| `SUCCESS` | 成功 | 一次性，刷新即失效 |
| `FAILED` | 失败 | 一次性，重试后进入 PENDING |

#### 9.5 状态归属

| 状态 | 归属 | 说明 |
| --- | --- | --- |
| 活动状态、券状态 | 服务端 | 前端不做本地推断 |
| 领取过程状态、视图态 | 前端 | 刷新即消失 |

### 10. 业务规则

| 编号 | 规则 | 说明 |
| --- | --- | --- |
| BR-01 | 领取必须登录，浏览不需登录 | 降低漏斗门槛 |
| BR-02 | 每人每张券限领 1 张（按券维度） | 服务端下发 `claimLimit`，前端展示 |
| BR-03 | 活动状态优先于券状态 | 活动 `ENDED` 时所有券一律不可领取 |
| BR-04 | 库存不足与已达限领使用不同文案 | 「已抢光」vs「已达限领」 |
| BR-05 | 前端防重复提交 | PENDING 期间按钮禁用 + 请求锁 |
| BR-06 | 服务端幂等 + 库存校验 | 前端防重不替代服务端幂等 |
| BR-07 | 登录后回跳当前页，不自动重试领取 | 避免用户未确认即扣券 |
| BR-08 | 服务端成功但客户端未收到响应时，不做本地乐观记账 | 领取过程进入 `FAILED`，失败原因标记为 `TIMEOUT`；展示"结果确认中"文案 + 我的券包入口，**不新增状态** |
| BR-09 | 服务端时间为准 | 前端不做本地时间判断 |
| BR-10 | 已领取过的券展示「已领取」，不重复提交 | —— |

### 11. 异常处理

| 编号 | 场景 | 前端处理 | 责任层 |
| --- | --- | --- | --- |
| EX-01 | 网络异常 / 断网 | 错误页 + 重试；释放 loading | 前端 |
| EX-02 | 接口 5xx | 错误页 + 重试，不暴露技术细节 | 前端 |
| EX-03 | 请求超时（>10s） | 释放 loading，提示重试 | 前端 |
| EX-04 | 未登录点击领取 | 登录引导，登录后回跳 | 前端 |
| EX-05 | 登录态失效 | 中断当前流程，引导重新登录，保留页面上下文 | 前端 |
| EX-06 | 库存不足 | 「已抢光」，按钮禁用 | 服务端裁决，前端展示 |
| EX-07 | 已达限领 | 「已达限领」，按钮变「已领取」 | 服务端裁决，前端展示 |
| EX-08 | 重复点击 | 按钮禁用 + 请求锁 | 前端 |
| EX-09 | 并发领取 | 以服务端最终结果为准，前端展示最终状态 | 服务端 |
| EX-10 | 服务端成功客户端超时 | 领取过程置为 `FAILED`（原因 `TIMEOUT`），展示「结果确认中」+ 我的券包入口 | 前端 + 服务端 |
| EX-11 | 页面切回后台再回来 | 刷新活动与券状态 | 前端 |
| EX-12 | 活动未开始/已结束 | 按活动状态收敛展示 | 服务端裁决，前端展示 |

### 12. 接口需求

#### 12.1 接口清单

| 接口 | 用途 |
| --- | --- |
| 活动详情查询 | 获取活动状态、基础信息、规则 |
| 券列表查询 | 获取活动下券列表与当前用户领取状态 |
| 领券 | 提交领取意图 |
| 我的券列表查询 | 获取当前用户已领券 |
| 登录态查询 | 判断当前是否登录 |

#### 12.2 契约边界

- 接口字段、错误码、幂等键定义在 `api-contract.md`，本文件不重复。
- **Mock 实现不是后端契约**。Mock 只保证与契约字段一致，不代表后端已实现。
- 真实后端接入前，必须由后端确认 `api-contract.md`。

### 13. 移动端适配要求

| 编号 | 要求 |
| --- | --- |
| MA-01 | 使用 viewport 进行宽度适配，禁止用户手动缩放 |
| MA-02 | 处理 iOS 底部安全区（Home Indicator），避免按钮被遮挡 |
| MA-03 | 避免使用 `100vh` 表示可视区域，改用安全方案 |
| MA-04 | 处理 iOS 弹性滚动与输入框聚焦时的可视区域 |
| MA-05 | 通过 UA 判断微信 WebView，提供差异化的返回与分享行为 |
| MA-06 | 正文字号不小于 12px，关键操作按钮点击热区不小于 44×44px |
| MA-07 | 图片与券卡片使用响应式尺寸，避免固定 px 导致的错位 |

### 14. Acceptance Criteria

| 编号 | Given | When | Then | 关联 |
| --- | --- | --- | --- | --- |
| AC-001 | 活动状态为 `ACTIVE`，券列表非空 | 已登录用户打开活动首页 | 展示券列表，每张券展示面额、门槛、有效期与状态 | US-003 |
| AC-002 | 活动状态为 `NOT_STARTED` | 用户打开活动首页 | 展示倒计时与「敬请期待」，领取入口禁用 | US-011 |
| AC-003 | 活动状态为 `ENDED` | 用户打开活动首页 | 展示「活动已结束」，所有券不可领取，提供「我的优惠券」入口 | US-011 |
| AC-004 | 用户未登录，活动 `ACTIVE`，券 `AVAILABLE` | 用户点击「立即领取」 | 进入登录引导；登录成功后回跳当前页，**不自动重试领取** | US-002 |
| AC-005 | 用户已登录，券 `AVAILABLE` | 用户点击「立即领取」且服务端返回成功 | 展示成功反馈，按钮变为「已领取」/「去使用」，状态以服务端响应为准 | US-004 |
| AC-006 | 用户已登录，券 `AVAILABLE` | 用户在 1 秒内连续点击「立即领取」5 次 | 仅产生 **1 次**有效领取请求；请求期间按钮禁用且展示 loading | US-005 |
| AC-007 | 用户已登录，券 `SOLD_OUT` | 用户点击领取区域 | 展示「已抢光」，按钮禁用，不产生领取请求 | US-006 |
| AC-008 | 用户已登录，服务端返回"已达限领" | 领取请求返回后 | 展示「已达限领」，按钮变为「已领取」 | BR-04 |
| AC-009 | 领取请求已发出，网络中断 | 请求超时（>10s） | 释放 loading，展示「网络异常」与「重试」入口，不产生第二次请求 | US-007 |
| AC-010 | 领取请求返回 5xx | 前端收到响应 | 展示通用错误页与「重试」，不向用户暴露错误码或堆栈 | EX-02 |
| AC-011 | 用户曾登录，登录态已失效 | 用户点击「立即领取」 | 中断当前流程，引导重新登录；登录后回跳当前页，保留活动上下文 | US-008 |
| AC-012 | 服务端扣券成功但客户端超时未收到响应 | 客户端超时触发 | 领取过程置为 `FAILED`（原因 `TIMEOUT`），展示「结果确认中」并给出「我的优惠券」入口；前端不本地记账 | BR-08 / EX-10 |
| AC-013 | 券列表接口失败，活动详情接口成功 | 用户打开首页 | 页面框架正常展示（活动状态可见），券列表区域展示模块级错误与局部「重试」 | NFR-04 |
| AC-014 | 首屏数据请求中 | 用户打开任一页面 | 展示骨架屏，不出现白屏或无反馈的长时间等待 | US-012 |
| AC-015 | 用户已领取 0 张券 | 用户打开「我的优惠券」 | 展示空态插画与引导文案，不展示空白页 | US-013 |
| AC-016 | 用户已领取若干券 | 用户打开「我的优惠券」 | 展示已领券列表，每张券展示状态（`CLAIMED`/`EXPIRED`/`DISABLED`） | US-010 |
| AC-017 | 用户在微信 iOS 客户端打开活动首页 | 完成一次领取 | 布局无错位、领取结果正确、页面返回行为符合微信内预期 | US-014 / MA-05 |
| AC-018 | 页面处于后台后切回前台 | 切回瞬间 | 活动状态与券状态被重新拉取，不展示过期状态 | EX-11 |

### 15. 待确认问题

| 编号 | 问题 | 影响 | 当前教学决策 | 需谁确认 |
| --- | --- | --- | --- | --- |
| Q-01 | 限领维度：按活动还是按券？ | 限领文案与按钮态 | 按券维度，服务端下发 `claimLimit` | 业务方 |
| Q-02 | 活动结束瞬间的请求是否有效？ | 领取结果判定 | 以服务端时间为准 | 后端 |
| Q-03 | 库存扣减时机（预扣 / 领取时扣）？ | 超卖与回补 | 服务端决策，前端只感知结果码 | 后端 |
| Q-04 | 服务端成功客户端超时的自助核实方式？ | 客诉风险 | 我的券包入口 + 结果确认中 | 产品 |
| Q-05 | 微信内是否需要 JSSDK 静默授权？ | 登录转化率 | 本项目 Mock，真实方案待确认 | 客户端 + 产品 |
| Q-06 | 埋点事件清单与口径？ | 数据可用性 | 本次只留占位函数 | 数据/产品 |
| Q-07 | 是否涉及手机号授权（合规）？ | 隐私合规 | 本项目不涉及，真实项目必须过合规评审 | 法务/合规 |

> **注意**：上述问题在真实项目中必须先闭环再进入实现。教学项目为了继续推进，采用
> "当前教学决策"列的默认值，并在代码与文档中显式标注。
~~~

### 9.7 这一步最容易踩的坑

| 坑 | 表现 | 我的处理 |
| --- | --- | --- |
| AC 写成"支持领取" | 无法判定是否通过 | 强制改成 Given/When/Then，并写清次数、文案、是否发请求 |
| 状态混用 | 用前端 `PENDING` 去推断服务端状态 | 增加第 9.5 节"状态归属表" |
| 悄悄做技术决策 | spec 里出现 Vue、Axios、目录名 | 一律删除，留给 Plan 阶段 |
| 需求膨胀 | AI 主动加"分享""助力" | 增加"范围外清单"并逐条写原因 |
| 契约幻觉 | 把 Mock 当成后端已实现 | 文档头部显式声明 Mock ≠ 契约 |

---

## 10. 第二阶段：技术方案 Plan

### 10.1 阶段目标

把"做什么"翻译成"怎么做"：确定技术栈、目录结构、分层职责、组件树、API 契约、状态机、
异常归一化策略、测试策略，并**显式记录取舍与风险**。

这一阶段仍然不写业务代码。它的产出是 `plan.md`，也是 Tasks 的唯一依据。

### 10.2 给 AI 的 Prompt（可直接复制）

```text
你是一名前端架构师。请基于已经批准的 spec.md 输出技术方案 plan.md。

【输入文档】
- specs/001-coupon-campaign/spec.md （已批准，v1.0）
- 项目根目录约定：使用 @ 作为项目根别名（没有 src/ 目录）

【输出】
写入 specs/001-coupon-campaign/plan.md，中文，Markdown。必须包含以下小节：
1. 技术栈与版本（含 Node 版本要求）
2. 目录结构（完整目录树，并对每一层的职责作说明）
3. 分层职责与依赖规则（明确禁止 import 的方向，并要求用 ESLint 落地）
4. 模块调用关系（用文本或 mermaid 表达）
5. 组件树与组件契约（Props / Emits / 使用位置）
6. 状态机设计（活动状态、券状态、领取过程状态、失败原因的取值与转换条件）
7. 请求层设计（统一信封、错误分类、重试策略、超时时间、幂等键注入规则）
8. API 契约（接口清单、关键 DTO、错误码表）
9. 移动端方案（vw 换算、安全区、100vh 替代方案、滚动锁、UA 判断）
10. 测试策略（单元/组件/集成/E2E 各自覆盖哪些 AC）
11. 风险清单 RISK-xx（含应对措施）
12. 架构决策记录 ADR-xx（每个决策写「背景/选项/结论/代价」）
13. 与 Spec 的冲突处理 PC-xx（若发现 spec 有误，先列出建议，不得擅改 spec）

【硬性约束】
- 不得引入超出 Spec 范围的库。允许的最小集：vue / vue-router / pinia / axios / vite /
  typescript / vitest / @vue/test-utils / jsdom / sass / eslint / prettier / playwright。
- 金额一律使用整数分（cents），禁止使用浮点数元。
- 写接口（领券）不允许自动重试；读接口在网络/超时下允许重试 1 次。
- 领取请求不得中途 abort；客户端超时通过看门狗处理，不本地记账。
- Mock 实现不得进入生产构建产物。
- 必须显式写出「不引入什么」（例如不引入 UI 库、不引入 dayjs、不引入多 store）。
- 若发现 spec.md 存在错误或口径不一致，不要修改 spec.md，而是在 PC-xx 中列出冲突、
  影响和建议修订，等待人工确认。

【输出要求】
只输出 plan.md 的完整内容。
```

### 10.3 AI 应该先读哪些文档

`spec.md` 是唯一必读输入。**不要读任何已有实现代码**，理由和上一阶段相同：Plan 应该从需求
推导，而不是从现状反推。

### 10.4 AI 应该输出什么

`plan.md`，本项目的实际骨架：

| 小节 | 关键内容 |
| --- | --- |
| 技术栈 | Vue3.5 / TS5.6 / Vite5 / Router4 / Pinia2 / Axios / Vitest2 / Playwright / Sass |
| 目录结构 | `app/` `assets/` `components/` `features/` `router/` `shared/` `types/` `mock/` `tests/` `specs/` |
| 依赖规则 | 4 条禁止 import，用 `eslint-plugin-boundaries` 强制 |
| 组件树 | `CouponCampaignPage → CampaignHeader / CouponList → CouponCard`；`MyCouponsPage → CouponList`（readonly） |
| 状态机 | 领取四态 + 失败四因 + 活动三态 + 券五态 |
| 请求层 | `{code,message,data}` 信封；`ApiError` 四分类；写不重试、读重试 1 次；超时 10s；非 GET 注入 `Idempotency-Key` |
| API 契约 | 5 个接口 + 10 个错误码，独立成 `api-contract.md`（字段、幂等语义、裁决顺序） |
| 移动端 | 375 设计稿 vw + `max(px, vw)` 字号下限；`100dvh` + `--vvh`；`env(safe-area-inset-bottom)`；44×44 热区；滚动锁 |
| 测试策略 | 每条 AC 至少映射一层测试 |
| RISK | RISK-01 ~ RISK-06 |
| ADR | ADR-01 ~ ADR-06 |
| PC | PC-01 ~ PC-06（记录与 Spec 的冲突与建议） |

### 10.5 我如何审核

重点审三类东西：

1. **决策是否有代价说明**：只写"我们选用 X"不算 ADR，必须写"不选 Y 是因为什么"。
2. **禁止项是否真的被工具强制**：写在文档里的禁令等于没有禁令，必须落到 ESLint 规则或构建期替换。
3. **是否越权改了 Spec**：一旦 Plan 里出现"因此我们把 AC-009 改成……"就是红线。正确做法是记为 PC-xx。

### 10.6 产出文档全文：`specs/001-coupon-campaign/api-contract.md`

Spec 第 12.2 节约定"接口字段、错误码、幂等键定义在 `api-contract.md`"，因此这份契约文档
必须真实存在，否则 Mock 就没有对齐依据。以下是它的完整内容（状态为 Draft，真实项目接入前
必须由后端确认）：

~~~markdown
#### API Contract: h5-coupon-campaign

| 项 | 内容 |
| --- | --- |
| 文档版本 | v1.0（草案，未经后端确认） |
| 关联 Spec | specs/001-coupon-campaign/spec.md v1.0 |
| 状态 | **Draft** —— 真实后端接入前必须由后端确认 |

> **重要声明**
>
> 本文档定义的是"前端期望的接口契约"，**不代表后端已经实现**。
> Mock 实现与本契约字段一致，但 Mock 只用于开发自测，不能作为后端已完成承诺的依据。
> 真实项目接入前，本文件必须经后端评审并升为 Approved。

---

### 1. 通用约定

| 项 | 约定 |
| --- | --- |
| Base URL | 由环境变量 `VITE_API_BASE_URL` 配置（默认 `/api/v1`） |
| 请求格式 | JSON，`Content-Type: application/json; charset=utf-8` |
| 响应格式 | 统一信封 `{ code, message, data }` |
| 成功判定 | `code === 0`，此时 `data` 为业务数据 |
| 失败判定 | `code !== 0`，`message` 可直接展示（后端保证不含技术细节） |
| 时间格式 | Unix 秒级时间戳（`number`），前端展示时转换 |
| 金额单位 | **整数分**（cents），禁止使用浮点数元 |
| 鉴权 | 请求头 `Authorization: Bearer <token>` |
| 幂等键 | 非 GET 请求自动注入请求头 `Idempotency-Key`（UUID） |
| 超时 | 单次请求 10s；写接口不重试、不 abort |

### 2. 统一响应信封

```typescript
interface ApiEnvelope<T> {
  code: number
  message: string
  data: T
}
```

### 3. 错误码

| code | 含义 | 前端处理 |
| --- | --- | --- |
| 0 | 成功 | 正常渲染 |
| 40101 | 登录态失效 / 未登录 | 中断当前流程，引导重新登录，保留页面上下文 |
| 40301 | 活动未开始 | 按活动状态收敛展示 |
| 40302 | 活动已结束 | 按活动状态收敛展示 |
| 40901 | 库存不足 | 展示「已抢光」，按钮禁用 |
| 40902 | 已达限领 | 展示「已达限领」，按钮变「已领取」 |
| 40903 | 券不可用（状态非法） | 展示「已失效」，按钮禁用 |
| 42201 | 参数非法 | 提示通用错误，可重试 |
| 42901 | 请求过于频繁 | 提示稍后重试 |
| 50000 | 服务内部错误 | 通用错误页 + 重试，不暴露错误码 |

> 401 且无业务信封时，前端归一化为"业务失败 + HTTP 状态码"，仍走登录失效分支。

### 4. 接口清单

#### 4.1 活动详情

- `GET /campaigns/{id}`
- 返回 `Campaign`

```typescript
interface Campaign {
  id: string
  title: string
  subtitle: string
  activityStatus: 'NOT_STARTED' | 'ACTIVE' | 'ENDED'
  startTime: number
  endTime: number
  rules: string
  totalCouponCount: number
}
```

#### 4.2 券列表

- `GET /campaigns/{id}/coupons`
- 返回 `Coupon[]`

```typescript
interface Coupon {
  id: string
  campaignId: string
  title: string
  amountInCents: number          // 面额，单位：分
  thresholdInCents: number       // 使用门槛，单位：分
  validityStart: number
  validityEnd: number
  status: 'AVAILABLE' | 'CLAIMED' | 'SOLD_OUT' | 'EXPIRED' | 'DISABLED'
  claimLimit: number             // 每人限领张数
  totalStock: number
  remainingStock: number
}
```

#### 4.3 领券

- `POST /coupons/{id}/claim`
- 请求头：`Authorization`、`Idempotency-Key`
- 请求体：空对象（券 ID 在路径中）
- 返回 `ClaimCouponResult`

```typescript
interface ClaimCouponResult {
  couponId: string
  status: 'CLAIMED'
  claimedAt: number
}
```

**幂等语义**：相同 `Idempotency-Key` 的重复请求返回同一结果，不重复扣减库存与限领计数。
**裁决顺序**（服务端）：① 限领校验 → ② 券状态校验 → ③ 库存校验。

#### 4.4 我的优惠券

- `GET /users/me/coupons`
- 返回 `MyCoupon[]`

```typescript
interface MyCoupon {
  id: string
  couponId: string
  title: string
  amountInCents: number
  thresholdInCents: number
  status: 'CLAIMED' | 'EXPIRED' | 'DISABLED'
  claimedAt: number
  validityEnd: number
}
```

#### 4.5 登录态查询

- `GET /auth/session`
- 返回 `Session`

```typescript
interface Session {
  token: string
  user: { id: string; nickname: string; avatarUrl: string }
}
```

### 5. 前端不承担的裁决

以下内容**一律由服务端裁决**，前端不做本地推断：

- 限领是否达成（前端只展示服务端下发的 `claimLimit` 与最终状态）；
- 库存是否充足；
- 活动是否在进行中（以服务端时间为准）；
- 服务端成功、客户端超时时，是否真的发放成功（前端只展示「结果确认中」）。
~~~

### 10.7 产出文档全文：`specs/001-coupon-campaign/plan.md`

~~~markdown
#### Plan: h5-coupon-campaign

| 项 | 内容 |
| --- | --- |
| 关联 Spec | specs/001-coupon-campaign/spec.md v1.1 |
| 文档版本 | v1.0 |
| 状态 | Approved |
| 负责人 | 前端技术负责人 |
| 下游产物 | tasks.md |

---

### 0. 设计约束与 Spec 一致性声明

本 Plan 严格遵循 Spec v1.1，未擅自变更任何业务规则。若实现中发现 Spec 问题，
必须先记录冲突并修订 Spec，再更新本文件。

**已识别并处理的 Spec 冲突**：见第 0.1 节。

#### 0.1 Spec 冲突与处理

| 编号 | Spec 位置 | 冲突描述 | 处理 |
| --- | --- | --- | --- |
| PC-01 | 13 MA-01 | "禁止用户手动缩放"与无障碍要求（iOS 允许放大字体）冲突 | 修订 Spec 为"禁止双击缩放，保留用户手动缩放能力" |
| PC-02 | 12.1 | 未定义幂等键，与 BR-06"服务端幂等"要求存在落地缺口 | 不修改业务规则，在 api-contract 增加 `Idempotency-Key`（技术补充） |
| PC-03 | 11 EX-10 / 9.4 | 切回前台时 PENDING 中的领取请求如何处理未定义 | 补充技术规则：PENDING 超过 10s 自动 `FAILED(TIMEOUT)`，状态不变 |
| PC-04 | 6 页面组成 | 未说明"我的优惠券"页展示的券状态范围 | 补充：该页只展示 `CLAIMED / EXPIRED / DISABLED`，不展示 `AVAILABLE / SOLD_OUT`（新增 Q-08） |

### 1. 技术选型

| 技术 | 版本 | 职责 |
| --- | --- | --- |
| Vue 3 | ^3.4 | 视图层 |
| TypeScript | ~5.5 | 类型契约层 |
| Vite | ^5 | 开发与构建 |
| Vue Router | ^4.3 | 3 个页面路由与返回行为 |
| Pinia | ^2.1 | 仅 `useUserStore`（登录态） |
| Axios | ^1.7 | HTTP 客户端与错误归一化 |
| Vitest + VTU | ^2 / ^2.4 | 单测与组件测试 |
| Playwright | ^1.45 | E2E |
| Sass | ^1.77 | 变量、mixin、安全区 |

**不引入**：Vuex、VueUse、Tailwind、Storybook、MSW、微前端。理由见系列文章第 2 篇第 1.4 节。

### 2. 目录结构

（详细推导见本系列文章第 2 篇第 2.1 节；实施以本文档为准）

### 3. 分层职责与依赖规则

| 层 | 目录 | 职责 |
| --- | --- | --- |
| 装配层 | app/ | 组装 router/pinia/样式 |
| 页面层 | features/*/pages/ | 编排，页面级状态 |
| 组件层 | components/、features/*/components/ | Props in / Emits out |
| Composable 层 | features/*/composables/、shared/composables/ | 逻辑与副作用 |
| Service 层 | features/*/services/、shared/services/ | 接口定义与调用 |
| 类型层 | types/、shared/types/、features/*/types/ | 类型唯一事实源 |
| 工具层 | shared/utils/ | 纯函数 |

**依赖规则**：

1. 只能 pages → components/composables → services → shared → types/utils
2. shared/ 禁止 import features/
3. types/ 禁止 import 任何业务模块
4. components/ 禁止 import features/
5. 用 ESLint boundaries 固化

### 4. 组件设计

#### 4.1 组件树

（详见本系列文章第 2 篇第 3.1 节）

#### 4.2 组件契约

| 组件 | Props | Emits | 复用 |
| --- | --- | --- | --- |
| CouponCard | coupon, mode, claiming?, disabled? | claim | 是 |
| CouponList | pageStatus, coupons, claimingIds | claim, retry | 是 |
| CampaignHeader | title, startTime, endTime, activityStatus | —— | 是 |
| CampaignStatusBanner | activityStatus, countdownText | —— | 否 |
| LoadingState | text? | —— | 是 |
| EmptyState | title, description?, actionText? | action | 是 |
| ErrorState | title, description?, actionText? | action | 是 |
| AppButton | type?, loading?, disabled? | click | 是 |
| AppToast | —— | —— | 是 |

### 5. Composable 设计

| Composable | 职责 | 输出 |
| --- | --- | --- |
| useCampaign | 活动拉取、倒计时、刷新 | campaign, pageStatus, refresh |
| useCouponList | 券列表拉取、排序、视图模型 | coupons, pageStatus, refresh |
| useCouponClaim | 领取状态机、防重、失败恢复 | claimingIds, claim, clearResult, failureReason |
| useRequest | 通用请求态、过期响应丢弃 | data, loading, error, execute, reset |
| usePageVisible | 切回前台回调 | —— |
| useSafeArea | 安全区高度 | safeBottom |

### 6. 状态机

#### 6.1 领取状态

（详见本系列文章第 2 篇第 7.1 节）

```text
IDLE → PENDING → SUCCESS
                 ↘ FAILED(reason) → 重试 → PENDING
```

#### 6.2 失败原因

| reason | 触发 | 用户可见 |
| --- | --- | --- |
| NETWORK | 无响应 / 5xx | 网络异常 + 重试 |
| TIMEOUT | 超过 10s | 结果确认中 + 我的券包 |
| BUSINESS | 40901/40902/40903 | 已抢光 / 已达限领 / 已失效 |
| UNAUTHORIZED | 40101 | 登录引导 |

### 7. API 契约

#### 7.1 统一信封

```typescript
interface ApiEnvelope<T> {
  code: number
  message: string
  data: T
}
```

**金额一律整数分**：`amountInCents` / `thresholdInCents`，展示层用 `format.ts` 转换。

#### 7.2 接口清单

| # | Method | Path | 用途 |
| --- | --- | --- | --- |
| 1 | GET | /api/v1/campaigns/:id | 活动详情 |
| 2 | GET | /api/v1/campaigns/:id/coupons | 券列表 |
| 3 | POST | /api/v1/coupons/:id/claim | 领取 |
| 4 | GET | /api/v1/users/me/coupons | 我的券 |
| 5 | GET | /api/v1/auth/session | 登录态 |

#### 7.3 领取接口

```http
POST /api/v1/coupons/coupon_5001/claim
Authorization: Bearer <token>
Idempotency-Key: <uuid>
```

Response：`{ "code": 0, "message": "ok", "data": { "couponId": "...", "status": "CLAIMED", "claimedAt": 1734679000000 } }`

#### 7.4 错误码

| code | 含义 | 处理 |
| --- | --- | --- |
| 0 | 成功 | —— |
| 40101 | 未登录/失效 | 登录引导 |
| 40301/40302 | 未开始/已结束 | 状态收敛 |
| 40901 | 库存不足 | 已抢光 |
| 40902 | 已达限领 | 已达限领 |
| 40903 | 券失效 | 已失效 |
| 42201 | 参数错误 | 通用错误 |
| 42901 | 请求频繁 | 稍后重试 |
| 50000 | 服务错误 | 通用错误 |

#### 7.5 类型定义（关键）

```typescript
// types/enum.ts
export enum ActivityStatus {
  NOT_STARTED = 'NOT_STARTED',
  ACTIVE = 'ACTIVE',
  ENDED = 'ENDED',
}

export enum CouponStatus {
  AVAILABLE = 'AVAILABLE',
  CLAIMED = 'CLAIMED',
  SOLD_OUT = 'SOLD_OUT',
  EXPIRED = 'EXPIRED',
  DISABLED = 'DISABLED',
}

export enum ClaimProcessStatus {
  IDLE = 'IDLE',
  PENDING = 'PENDING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
}

export enum PageStatus {
  LOADING = 'LOADING',
  READY = 'READY',
  EMPTY = 'EMPTY',
  ERROR = 'ERROR',
}

export type ClaimFailureReason = 'NETWORK' | 'TIMEOUT' | 'BUSINESS' | 'UNAUTHORIZED'

// 状态优先级（Spec 9.3）
export const COUPON_STATUS_PRIORITY: CouponStatus[] = [
  CouponStatus.DISABLED,
  CouponStatus.SOLD_OUT,
  CouponStatus.EXPIRED,
  CouponStatus.CLAIMED,
  CouponStatus.AVAILABLE,
]
```

```typescript
// features/campaign/types/campaign.types.ts
export interface Campaign {
  id: string
  title: string
  subtitle: string
  activityStatus: ActivityStatus
  startTime: number
  endTime: number
  rules: string
  totalCouponCount: number
}

export interface Coupon {
  id: string
  campaignId: string
  title: string
  amountInCents: number
  thresholdInCents: number
  validityStart: number
  validityEnd: number
  status: CouponStatus
  claimLimit: number
  totalStock: number
  remainingStock: number
}

export interface MyCoupon {
  id: string
  couponId: string
  title: string
  amountInCents: number
  thresholdInCents: number
  status: CouponStatus
  claimedAt: number
  validityEnd: number
}
```

### 8. H5 适配

| 项 | 方案 |
| --- | --- |
| 布局 | vw（375 设计稿）+ max-width 430px 限宽 |
| 小屏 | `max(12px, 3.2vw)` 等下限 |
| viewport | `viewport-fit=cover` |
| 安全区 | `env(safe-area-inset-bottom)` mixin |
| 视口高度 | `100dvh` + `--vvh` 兜底 |
| 热区 | `min-width/height: 44px` |
| 滚动锁 | `position: fixed` + 记录 scrollTop |
| 微信 | UA 判断 + 返回策略 |
| 弱网 | 超时 10s、读接口重试 1 次、30s 缓存 |

### 9. Mock 策略

| 项 | 说明 |
| --- | --- |
| 开关 | `VITE_USE_MOCK=true` |
| 位置 | src/mock/ |
| 排除 | 生产构建不打包（`import.meta.env` 判断 + 构建配置） |
| 失败注入 | 支持 40901/50000/延迟 |
| 红线 | Mock 不代表后端契约已确认 |

### 10. 测试策略

（AC 映射矩阵详见本系列文章第 2 篇第 8 节）

### 11. 技术决策记录（ADR 摘要）

| 编号 | 决策 | 原因 | 备选 |
| --- | --- | --- | --- |
| ADR-01 | 用 features/ 聚合而非 views/api 扁平 | 内聚性高，删功能成本低 | views/ + api/ |
| ADR-02 | 引入 Pinia 仅 user | 登录态跨页共享 + 持久化 | 手写 singleton |
| ADR-03 | 领取请求不做 abort | 避免"服务端成功客户端超时" | AbortController |
| ADR-04 | vw + max-width | 纯 CSS、首屏稳定 | rem / 纯 vw |
| ADR-05 | 写接口不自动重试 | 防重复扣券 | 统一重试 |
| ADR-06 | 金额用整数分 | 避免浮点误差 | 元 + toFixed |

### 12. 风险与缓解

| 编号 | 风险 | 影响 | 缓解 |
| --- | --- | --- | --- |
| RISK-01 | 真实后端契约与 Mock 不一致 | 联调返工 | 契约冻结 + Mock 字段校验 |
| RISK-02 | 幂等键方案后端不支持 | 重复领取 | 提前与后端确认；前端锁只是体验优化 |
| RISK-03 | iOS 安全区在不同机型表现差异 | 底部遮挡 | 真机矩阵验证 + `env()` 检测 |
| RISK-04 | 微信 WebView UA 判断失效 | 返回/登录异常 | 不依赖 UA 做核心逻辑，仅做体验优化 |
| RISK-05 | 弱网下状态不一致 | 客诉 | 缓存 + 刷新 + 我的券包兜底 |
| RISK-06 | Spec 变更未同步到 Plan | 实现偏离 | 变更走 Spec → Plan → Tasks 顺序 |

### 13. 交付清单

- 完整可运行工程（含 Mock）
- 类型定义（唯一事实源）
- 单测 + 组件测试 + 集成测试 + E2E
- 手工移动端验证清单
- `AGENTS.md` / `CLAUDE.md`
- `tasks.md`

---
~~~

### 10.8 这一步最容易踩的坑

| 坑 | 我的处理 |
| --- | --- |
| 过度设计：引入 UI 库 / 时间库 / 多 store | 明确列入"不引入清单"，并说明原因 |
| 口头约定幂等：只在文档里写"要幂等" | 落到机制：`Idempotency-Key` + 写接口不重试 + 领取不 abort |
| Mock 泄漏进生产包 | 构建期 alias 把 `@/mock/campaign.mock` 指向抛错的占位实现，并用 grep 验证产物 |
| 金额用浮点 | 全链路整数分，格式化层统一转元 |

---

## 11. 第三阶段：Tasks 任务拆分

### 11.1 阶段目标

把 Plan 拆成**可独立执行、可独立验证**的任务卡片。它存在的意义是：AI 每轮只做一件事，做完就能对照
完成条件自检，我也能随时知道进度卡在哪。

### 11.2 给 AI 的 Prompt（可直接复制）

```text
你是项目经理兼前端架构师。请基于 spec.md 与 plan.md 输出 tasks.md。

【输入】
- specs/001-coupon-campaign/spec.md
- specs/001-coupon-campaign/plan.md

【输出】
写入 specs/001-coupon-campaign/tasks.md，中文，Markdown。每个任务一个小节，字段固定为 9 个：
1. 任务 ID（T-xxx）
2. 目标（一句话，动词开头）
3. 涉及文件（新增/修改的真实路径）
4. 实现要点（3~6 条，写清关键机制）
5. 完成条件（可被命令或测试判定的硬指标）
6. 依赖（前置任务 ID，无则写"无"）
7. 关联 AC（AC 编号，可多个）
8. 关联 plan 章节（ADR / RISK / PC / 小节号）
9. 验证命令（真实可执行的命令）

【硬性要求】
- 任务数量控制在 20~24 个，粒度是"一轮对话能做完并验证"。
- 必须包含工程初始化、目录规范、样式基座、类型层、HTTP 层、Mock 层、各业务 API、
  通用组件、页面、领取功能、异常处理、移动端适配、单测、集成测试、E2E、
  生产构建与最终验收。
- 依赖关系必须构成有向无环图；若发现循环，先指出再调整。
- 每个任务必须标注关联的 AC 编号，且所有 AC 都必须被至少一个任务覆盖。
- 最后一个任务必须是"最终验收"，其完成条件引用 acceptance.md。
- 不要写实现代码，tasks.md 只描述"做什么"和"怎样算做完"。

【输出要求】
先输出一张依赖关系总表（任务 ID / 依赖 / 关联 AC），再逐个小节展开。
```

### 11.3 AI 应该先读哪些文档

`spec.md` + `plan.md`。可以不读代码——Tasks 阶段代码还没写。

### 11.4 AI 应该输出什么

`tasks.md`，本项目共 **T-001 ~ T-021**：

| 任务 | 目标 | 依赖 |
| --- | --- | --- |
| T-001 | 初始化项目骨架与 npm scripts | 无 |
| T-002 | 落地 TypeScript strict + ESLint + 目录边界规则 | T-001 |
| T-003 | 建立工程目录结构与全局样式基座 | T-001 |
| T-004 | 移动端样式方案（vw / 安全区 mixin） | T-003 |
| T-005 | 全局业务枚举与类型唯一事实源 | T-002 |
| T-006 | HTTP 层（信封、错误归一化、重试、幂等键、超时） | T-005 |
| T-007 | `useRequest` 通用请求态 | T-006 |
| T-008 | Mock 层 + 生产构建排除 | T-006 |
| T-009 | 活动详情接口 | T-008 |
| T-010 | 券列表 / 领券 / 会话接口 | T-008 |
| T-011 | `useUserStore` 登录态 | T-009 / T-010 |
| T-012 | 通用组件（Button/Toast/Loading/Empty/Error） | T-003 |
| T-013 | 活动页面骨架 | T-009 / T-012 |
| T-014 | 券列表与券卡片组件 | T-004 / T-012 |
| T-015 | 领取功能 composable（状态机 + 看门狗） | T-010 / T-013 / T-014 |
| T-016 | 异常处理（三类兜底 + 局部重试） | T-015 |
| T-017 | 移动端适配收口 | T-004 |
| T-018 | 单元测试 | T-016 |
| T-019 | 集成测试 | T-015 / T-016 |
| T-020 | E2E 测试 | T-017 |
| T-021 | 生产构建与最终验收 | T-019 / T-020 |

### 11.5 我如何审核

- **覆盖性**：把 tasks 里的 AC 编号去重后，是否恰好等于 spec 的 AC 集合？少一条都不行。
- **可验证性**：完成条件里有没有"代码整洁"这种无法判定的话？
- **依赖无环**：有没有 A 依赖 B、B 依赖 A？
- **粒度**：单个任务能不能在一轮对话里做完？做完写不完的，就是拆得不够细。

### 11.6 产出文档全文：`specs/001-coupon-campaign/tasks.md`

~~~markdown
#### Tasks: h5-coupon-campaign

| 项 | 内容 |
| --- | --- |
| 关联 Spec | specs/001-coupon-campaign/spec.md v1.1 |
| 关联 Plan | specs/001-coupon-campaign/plan.md v1.0 |
| 任务总数 | 21 |
| 状态 | Ready |

### 任务总览

| ID | 标题 | 依赖 | 关联 AC | 状态 |
| --- | --- | --- | --- | --- |
| T-001 | 初始化项目 | — | — | ☐ |
| T-002 | TypeScript 与开发规范配置 | T-001 | — | ☐ |
| T-003 | 基础工程结构 | T-002 | — | ☐ |
| T-004 | 移动端基础样式 | T-003 | MA-01~07 | ☐ |
| T-005 | 业务类型定义 | T-003 | 9.1~9.5 | ☐ |
| T-006 | HTTP 请求层 | T-005 | EX-01~03 | ☐ |
| T-007 | useRequest 通用请求态 | T-006 | AC-009/012 | ☐ |
| T-008 | Mock 层 | T-005 | — | ☐ |
| T-009 | 活动详情 API | T-008 | AC-001~003 | ☐ |
| T-010 | 券列表/领取/会话 API | T-008 | AC-004~008 | ☐ |
| T-011 | 登录态 store | T-009, T-010 | AC-004/011 | ☐ |
| T-012 | 通用组件 | T-003 | AC-013~015 | ☐ |
| T-013 | 活动页面 | T-009, T-012 | AC-001~003 | ☐ |
| T-014 | 优惠券组件 | T-004, T-012 | AC-005/007/008、AC-013、AC-016 | ☐ |
| T-015 | 领取功能 | T-010, T-013, T-014 | AC-005/006/008 | ☐ |
| T-016 | 异常处理 | T-015 | AC-009~013 | ☐ |
| T-017 | 移动端适配 | T-004 | AC-017/018 | ☐ |
| T-018 | 单元测试 | T-016 | AC-002/003/007/008 | ☐ |
| T-019 | 集成测试 | T-015, T-016 | AC-005/006/009/012 | ☐ |
| T-020 | E2E 测试 | T-017 | AC-001/004/005/017 | ☐ |
| T-021 | 生产构建与最终验收 | T-018~T-020 | 全部 AC | ☐ |

---

#### T-001 初始化项目

- **目标**：建立可运行的 Vite + Vue3 + TS 工程骨架
- **描述**：使用 Vite 脚手架创建项目，安装核心依赖
- **前置依赖**：无
- **预计修改/新增文件**：`package.json`、`vite.config.ts`、`index.html`、`tsconfig.json`、`app/main.ts`
- **关联 Spec**：1（项目背景）、4.1（范围内）
- **关联 AC**：—（工程任务）
- **完成条件**：`npm run dev` 可启动，页面显示 Hello
- **测试要求**：无

#### T-002 TypeScript 与开发规范配置

- **目标**：建立类型检查与代码规范基线
- **描述**：配置 `tsconfig.json`（strict）、ESLint（vue + ts）、Prettier、`eslint-plugin-boundaries`（固化 plan.md 第 3 节依赖规则）
- **前置依赖**：T-001
- **预计修改/新增文件**：`tsconfig.json`、`.eslintrc.cjs`、`.prettierrc`、`package.json`
- **关联 Spec**：4.1、13（适配要求不含）
- **关联 AC**：—
- **完成条件**：`npm run lint` 通过；boundaries 规则能拦截 `shared/ → features/` 的反向引用
- **测试要求**：故意写一个反向 import，验证 lint 报错

#### T-003 基础工程结构

- **目标**：按 plan.md 目录树建立骨架
- **描述**：创建 `app/ assets/ components/ features/ router/ shared/ types/ mock/ tests/` 目录与占位文件；配置 `@/` 别名；`App.vue` 挂载 `RouterView` 与 `AppToast`
- **前置依赖**：T-002
- **预计修改/新增文件**：`app/main.ts`、`app/App.vue`、`router/index.ts`、各目录占位文件
- **关联 Spec**：6（页面组成）
- **关联 AC**：—
- **完成条件**：路由 3 条可跳转，空页面正常渲染
- **测试要求**：无

#### T-004 移动端基础样式

- **目标**：建立移动端布局基座
- **描述**：`reset.scss`、`variables.scss`（颜色/间距/字号下限）、`safe-area.scss`（安全区 mixin）、viewport meta（`viewport-fit=cover`）、`--vvh` 兜底方案、`postcss-px-to-viewport` 配置
- **前置依赖**：T-003
- **预计修改/新增文件**：`assets/styles/*`、`index.html`、`vite.config.ts`、`shared/composables/useSafeArea.ts`
- **关联 Spec**：13（MA-01~07）、NFR-01
- **关联 AC**：AC-017
- **完成条件**：320px 与 430px 宽度下布局正常；底部固定元素不被安全区遮挡
- **测试要求**：手工验证（后续 T-020 补充 E2E）

#### T-005 业务类型定义

- **目标**：建立类型唯一事实源
- **描述**：`types/enum.ts`（ActivityStatus / CouponStatus / ClaimProcessStatus / PageStatus / ClaimFailureReason / COUPON_STATUS_PRIORITY）、`features/campaign/types/campaign.types.ts`、`shared/types/api.types.ts`（ApiEnvelope + ApiError）
- **前置依赖**：T-003
- **预计修改/新增文件**：`types/enum.ts`、`features/campaign/types/campaign.types.ts`、`shared/types/api.types.ts`
- **关联 Spec**：9.1~9.5、10（BR-01~10）
- **关联 AC**：AC-007/008（状态优先级）
- **完成条件**：`npm run type-check` 通过；枚举值与 Spec 完全一致
- **测试要求**：单测覆盖状态优先级（T-018 实现）

#### T-006 HTTP 请求层

- **目标**：统一请求、错误归一化、超时与重试
- **描述**：`shared/services/http.ts`：Axios 实例、请求拦截（注入 token / Idempotency-Key）、响应拦截（解包 ApiEnvelope、401 归一化）、超时 10s、仅 GET 重试 1 次、`ApiError`（kind: http/network/timeout/business）
- **前置依赖**：T-005
- **预计修改/新增文件**：`shared/services/http.ts`
- **关联 Spec**：11（EX-01~03）、5 NFR-03、BR-06
- **关联 AC**：AC-009/010/012
- **完成条件**：三类异常可被区分；写接口不重试
- **测试要求**：单测覆盖超时/网络/HTTP 错误归一化

#### T-007 useRequest 通用请求态

- **目标**：可复用的请求态封装
- **描述**：`data / loading / error / lastError / execute / reset`，序号机制丢弃过期响应
- **前置依赖**：T-006
- **预计修改/新增文件**：`shared/composables/useRequest.ts`
- **关联 Spec**：9.4（领取过程状态）
- **关联 AC**：AC-009/012
- **完成条件**：连续两次请求，先发的后返回不会覆盖新状态
- **测试要求**：集成测试覆盖竞态

#### T-008 Mock 层

- **目标**：提供可开关、可注入失败的 Mock
- **描述**：`mock/campaign.mock.ts`（活动/券/领取/我的券/会话数据，含 SOLD_OUT、CLAIMED 示例）、`mock/index.ts`（`VITE_USE_MOCK` 开关、延迟注入、失败注入）
- **前置依赖**：T-005
- **预计修改/新增文件**：`mock/*`
- **关联 Spec**：12.2（契约边界）、5.10（Mock 策略）
- **关联 AC**：全部 AC 的验证基础
- **完成条件**：字段与 `api-contract.md` 一致；生产构建不打包 Mock
- **测试要求**：单测校验 Mock 响应结构符合契约

#### T-009 活动详情 API

- **目标**：实现活动详情 Service
- **描述**：`features/campaign/services/campaign.service.ts` 的 `getCampaign(id)`，类型化返回 `Campaign`
- **前置依赖**：T-008
- **预计修改/新增文件**：`features/campaign/services/campaign.service.ts`
- **关联 Spec**：12.1（接口 1）
- **关联 AC**：AC-001/002/003
- **完成条件**：Mock 下可返回三态活动数据
- **测试要求**：单测覆盖三态数据映射

#### T-010 券列表/领取/会话 API

- **目标**：实现券相关 Service
- **描述**：`getCoupons(campaignId)`、`claimCoupon({ couponId, idempotencyKey })`、`getMyCoupons()`、`getSession()`
- **前置依赖**：T-008
- **预计修改/新增文件**：`features/campaign/services/campaign.service.ts`
- **关联 Spec**：12.1（接口 2~5）、10 BR-06
- **关联 AC**：AC-004~008
- **完成条件**：领取成功返回 `status: CLAIMED`；Mock 支持 40901/40902/40101 注入
- **测试要求**：单测覆盖错误码映射

#### T-011 登录态 store

- **目标**：跨页面共享登录态
- **描述**：`shared/stores/user.ts`（Pinia）：`isLoggedIn`、`user`、`login()`、`logout()`、sessionStorage 持久化；Axios 请求拦截读取 token
- **前置依赖**：T-009、T-010
- **预计修改/新增文件**：`shared/stores/user.ts`、`shared/services/http.ts`
- **关联 Spec**：9.5、10 BR-01
- **关联 AC**：AC-004/011
- **完成条件**：登录态在 3 个页面间同步；刷新后保持
- **测试要求**：单测覆盖持久化与登出清理

#### T-012 通用组件

- **目标**：实现无业务语义的通用组件
- **描述**：`AppButton`（44px 热区、loading、disabled）、`AppToast`（provide/inject）、`LoadingState`、`EmptyState`、`ErrorState`
- **前置依赖**：T-003
- **预计修改/新增文件**：`components/*.vue`
- **关联 Spec**：13 MA-06、8.1（视图态）
- **关联 AC**：AC-013/014/015
- **完成条件**：三态组件可在任意页面复用
- **测试要求**：组件测试覆盖 action 事件

#### T-013 活动页面

- **目标**：实现活动首页
- **描述**：`features/campaign/pages/CouponCampaignPage.vue` + `components/CampaignHeader.vue` + `components/CampaignStatusBanner.vue`；接入 `useCampaign`
- **前置依赖**：T-009、T-012
- **预计修改/新增文件**：`features/campaign/pages/CouponCampaignPage.vue`、`features/campaign/components/CampaignHeader.vue`、`features/campaign/components/CampaignStatusBanner.vue`
- **关联 Spec**：6、7.1、9.1
- **关联 AC**：AC-001/002/003
- **完成条件**：三态活动展示正确；未开始有倒计时；已结束有我的券入口
- **测试要求**：组件测试覆盖三态渲染

#### T-014 优惠券组件

- **目标**：实现券卡片与列表
- **描述**：`CouponCard.vue`（状态映射、mode: claimable/readonly）、`CouponList.vue`（组合三态组件）
- **前置依赖**：T-004、T-012
- **预计修改/新增文件**：`features/campaign/components/CouponCard.vue`、`features/campaign/components/CouponList.vue`
- **关联 Spec**：9.2、9.3（优先级）、8.2（局部错误）
- **关联 AC**：AC-005/007/008、AC-013、AC-016（readonly 模式展示已领券状态）
- **完成条件**：五态展示与文案正确；金额以分展示为元
- **测试要求**：组件测试覆盖五态与优先级

#### T-015 领取功能

- **目标**：实现完整领取链路
- **描述**：`useCampaign.ts`、`useCouponList.ts`、`useCouponClaim.ts`（PENDING 锁、幂等键生成与复用、失败原因映射）；首页接入领取；新增 `CampaignDetailPage`、`MyCouponsPage`
- **前置依赖**：T-010、T-013、T-014
- **预计修改/新增文件**：`features/campaign/composables/*.ts`、`features/campaign/pages/CampaignDetailPage.vue`、`features/campaign/pages/MyCouponsPage.vue`
- **关联 Spec**：10 BR-01~10、9.4
- **关联 AC**：AC-005/006/008
- **完成条件**：连续点击只产生 1 次请求；成功后列表刷新
- **测试要求**：集成测试覆盖防重与结果处理

#### T-016 异常处理

- **目标**：补齐异常闭环
- **描述**：整页/模块错误与重试、超时释放 loading、登录失效引导、`usePageVisible` 切回刷新
- **前置依赖**：T-015
- **预计修改/新增文件**：`features/campaign/pages/*.vue`、`shared/composables/usePageVisible.ts`、`shared/composables/useRequest.ts`
- **关联 Spec**：11（EX-01~12）、8.2、8.3
- **关联 AC**：AC-009~013、AC-018
- **完成条件**：每个失败场景都有可恢复出口
- **测试要求**：集成测试覆盖超时/网络/登录失效

#### T-017 移动端适配

- **目标**：完成端侧适配与弱网策略
- **描述**：安全区接入、触摸热区、滚动锁（`shared/utils/scrollLock.ts`）、UA 判断（`shared/utils/ua.ts`）、微信返回策略、30s 缓存 + 读接口重试
- **前置依赖**：T-004
- **预计修改/新增文件**：`shared/utils/ua.ts`、`shared/utils/scrollLock.ts`、`shared/utils/storage.ts`、`features/campaign/pages/*.vue`
- **关联 Spec**：13（MA-01~07）
- **关联 AC**：AC-017、AC-018
- **完成条件**：iOS/Android/微信手工验证通过
- **测试要求**：手工验证清单

#### T-018 单元测试

- **目标**：覆盖纯函数与状态映射
- **描述**：`format.ts`、`COUPON_STATUS_PRIORITY`、`resolveFailureReason`、`ua.ts`
- **前置依赖**：T-016
- **预计修改/新增文件**：`tests/unit/**`
- **关联 Spec**：8.1、9.3
- **关联 AC**：AC-002/003/007/008
- **完成条件**：`npm run test` 通过
- **测试要求**：覆盖率目标 80%

#### T-019 集成测试

- **目标**：覆盖 composable 链路与竞态
- **描述**：`useCouponClaim` 全流程（成功/40901/40902/40101/超时）、`useRequest` 竞态丢弃
- **前置依赖**：T-015、T-016
- **预计修改/新增文件**：`tests/integration/**`
- **关联 Spec**：9.4、11
- **关联 AC**：AC-005/006/009/012
- **完成条件**：关键路径覆盖完整
- **测试要求**：见 plan.md 第 8 节用例

#### T-020 E2E 测试

- **目标**：真实浏览器验证关键链路
- **描述**：`playwright.config.ts` + 3 条链路：进入首页→领券成功、未登录拦截、接口异常兜底；含微信 UA 模拟
- **前置依赖**：T-017
- **预计修改/新增文件**：`playwright.config.ts`、`tests/e2e/**`
- **关联 Spec**：14
- **关联 AC**：AC-001/004/005/017
- **完成条件**：`npm run test:e2e` 通过
- **测试要求**：——

#### T-021 生产构建与最终验收

- **目标**：交付前完整验收
- **描述**：生产构建（确认 Mock 被排除）、`npm run type-check`、`npm run lint`、全部测试、逐条核对 AC
- **前置依赖**：T-018、T-019、T-020
- **预计修改/新增文件**：`vite.config.ts`、`package.json`、`README.md`
- **关联 Spec**：14（全部 AC）
- **关联 AC**：全部
- **完成条件**：验收清单全部勾选；Mock 未进入生产包
- **测试要求**：验收报告

---

#### 2.1 一致性检查（tasks.md 内置）

| 检查项 | 结果 |
| --- | --- |
| 任务覆盖 Spec 全部 AC（AC-001~018） | ✅ 每条 AC 至少被 1 个任务覆盖 |
| 任务未引入 Spec 外的业务状态 | ✅ 未新增状态 |
| 任务未引入 Plan 外的技术选型 | ✅ 未引入 VueUse/Tailwind 等 |
| 任务产出的文件均在 plan.md 目录树内 | ⚠️ 见 PC-05 |
| 任务依赖无环 | ✅ 见 1.3 依赖图 |
| 每个任务 ≤ 3 条 AC | ✅ |

##### PC-05：composable 命名重叠（Plan 内部不一致）

- **问题**：plan.md 第 5 节列出 `useSafeArea`，但第 6.4 节代码文件名是 `useViewportHeight.ts`
- **处置**：**合并为一个 `shared/composables/useSafeArea.ts`**，同时负责安全区高度与 `--vvh` 兜底
- **影响**：plan.md 需同步修订（第 5 节与 6.4 节）；Spec 无影响（不涉及实现命名）
- **状态**：本tasks.md 已按合并后的口径编写

##### PC-06：登录态实现方式

- **问题**：plan.md 未定义 `useLogin` composable，只提到 `useUserStore`
- **处置**：不引入 `useLogin`，登录态统一由 `useUserStore` 承担
- **状态**：T-011 已按此编写
~~~

### 11.7 这一步最容易踩的坑

| 坑 | 我的处理 |
| --- | --- |
| 任务写成"优化代码质量" | 必须改成可被命令判定的完成条件 |
| AC 漏挂 | 交付前做一次 AC 覆盖性 diff |
| 顺序错误 | 用依赖总表提前排好，再按序执行 |
| 一口气派 5 个任务 | 一轮一个任务，做完验收再下一个 |

---

## 12. 第四阶段：Agent Skills 设计

### 12.1 阶段目标

把"这次我是怎么把事情做对的"沉淀成可复用的技能，让下一次（换个会话、换个人、换个 Agent）
不用从头再踩一遍。同时建立 `AGENTS.md` 作为项目宪法，明确 **AI 不许做什么**。

### 12.2 给 AI 的 Prompt（可直接复制）

```text
你是一名工程效能专家。请为这个项目建立 Agent 协作规范与技能体系。

【输入】
- specs/001-coupon-campaign/spec.md
- specs/001-coupon-campaign/plan.md
- specs/001-coupon-campaign/tasks.md

【产出 1：AGENTS.md（项目根目录）】
这是项目工程宪法，必须包含：
1. 项目简介与真实验证状态
2. 常用命令表（dev / build / type-check / lint / test / test:e2e / check:skills）
3. 目录职责表与依赖方向硬规则（禁止 import 的方向逐条列出）
4. 类型唯一事实源约定（枚举、错误码、金额单位）
5. 状态归属约定（服务端状态 vs 前端临时状态）
6. 请求层约定（信封、重试、幂等键、超时、不 abort 写请求）
7. 移动端约定（vw、安全区、100vh 替代、热区尺寸、滚动锁）
8. 测试约定（环境变量 VITE_USE_MOCK、目录分层、覆盖率阈值）
9. 编码风格（no-console、no-debugger、no-explicit-any、no-non-null-assertion）
10. 提交与分支约定
11. 【红线】AI 不得修改 specs/ 下的任何文件；发现冲突必须先报告，不得擅改
12. 【红线】不得引入 Spec/Plan 之外的依赖
13. 完成定义（DoD）：type-check + lint + test 全绿，Mock 不入产物

【产出 2：CLAUDE.md（项目根目录，薄索引）】
只做三件事：指向 AGENTS.md、列出常用命令、记录 Claude Code 特有约定。
禁止复制 AGENTS.md 的内容（避免两份规范漂移）。

【产出 3：四个 SKILL.md】
放在 .agents/skills/<name>/SKILL.md，YAML frontmatter 必须含 name 与 description：
- spec-authoring：如何把模糊需求写成可评审的 spec.md
- vue3-h5-implementation：如何按 Plan 实现 Vue3 移动端 H5
- mobile-h5-review：移动端 H5 代码审查清单
- frontend-verification：如何验证前端改动（type-check/lint/test/build/产物检查）
每个 Skill 必须包含：触发时机、执行步骤、禁止行为、完成检查清单、常见反例。

【产出 4：复用机制】
- 在 .claude/skills/<name> 建立指向 ../../.agents/skills/<name> 的软链接，保证一份内容两处可用。
- 写一个 scripts/check-skills.mjs 校验：每个 Skill 的 frontmatter 合法、软链接有效。

【硬性要求】
- AGENTS.md 中必须显式写出"AI 不得修改 specs/**，发现冲突先报告"。
- 所有规则必须可被工具校验，不能只是文字叮嘱。
- 不要在 Skill 里复制 AGENTS.md 的内容，只写 AGENTS.md 没写的执行细节。

【输出】
依次输出 5 个文件的完整内容与软链接命令。
```

### 12.3 AI 应该先读哪些文档

`spec.md` + `plan.md` + `tasks.md`。这三份是所有规范的事实来源。

### 12.4 AI 应该输出什么

| 文件 | 作用 |
| --- | --- |
| `AGENTS.md` | 项目宪法，113 行，含目录红线、依赖禁令、状态归属、Mock 红线、AI 禁令 |
| `CLAUDE.md` | 33 行薄索引，指向 AGENTS.md |
| `.agents/skills/spec-authoring/SKILL.md` | Spec 写作技能 |
| `.agents/skills/vue3-h5-implementation/SKILL.md` | 按 Plan 实现 H5 的技能 |
| `.agents/skills/mobile-h5-review/SKILL.md` | 移动端审查清单 |
| `.agents/skills/frontend-verification/SKILL.md` | 验证技能 |
| `scripts/check-skills.mjs` | 校验脚本 |

### 12.5 我如何审核

- **AGENTS.md 有没有"必须能被执行"**：每条约束是否都有对应工具校验？没有的话就是废话。
- **红线是否真的拦得住**：比如"不得修改 specs/"，单靠一句话不够，还要配合 Skill 里的检查清单。
- **Skill 是不是 AGENTS.md 的复制粘贴**：如果是，说明抽象失败，应该删掉。
- **description 写得好不好**：AI 靠 description 决定是否加载，写成"这是一个好技能"等于没写。

### 12.6 产出文档全文：`AGENTS.md`

~~~markdown
#### AGENTS.md — h5-coupon-campaign

### 1. 项目基本情况

- 项目：h5-coupon-campaign（移动端优惠券活动 H5）
- 类型：C 端营销活动页，运行在微信 / Safari / Chrome / App WebView
- 文档：`specs/001-coupon-campaign/` 下的 spec.md / plan.md / tasks.md 是唯一事实源
- 契约：Mock 仅用于开发，**不代表后端已确认接口契约**

### 2. 技术栈

| 技术 | 版本 | 用途 |
| --- | --- | --- |
| Vue | ^3.4 | 视图层，Composition API |
| TypeScript | ~5.5 | 全量 strict |
| Vite | ^5 | 开发与构建 |
| Vue Router | ^4.3 | 3 个页面 |
| Pinia | ^2.1 | 仅 useUserStore |
| Axios | ^1.7 | HTTP 客户端 |
| Vitest / VTU | ^2 / ^2.4 | 单测与组件测试 |
| Playwright | ^1.45 | E2E |
| Sass | ^1.77 | 样式 |

**禁止引入**：Vuex、VueUse、Tailwind、Storybook、MSW、微前端、任何未在 plan.md 列出的库。

### 3. 目录结构

（见 plan.md 第 2 节目录树。新增文件必须落在该树内，禁止新增顶层目录。）

### 4. 工程约束（硬规则）

1. **依赖方向单向**：`pages → components/composables → services → shared → types/utils`
2. `shared/` 禁止 import `features/`
3. `types/` 禁止 import 任何业务模块
4. `components/`（通用）禁止 import `features/`
5. 依赖规则由 `eslint-plugin-boundaries` 强制，**不得通过注释关闭**
6. 金额一律整数最小货币单位（`xxxInCents`），展示层才格式化
7. 业务状态（活动/券）**只允许**来自服务端响应，禁止前端推断
8. 领取请求**不做 abort**，写接口**不自动重试**
9. Mock 不得进入生产构建
10. 每个任务完成后必须运行 lint + type-check

### 5. 代码规范

- ESLint + Prettier，提交前必须通过
- 组件文件名 PascalCase；composable 为 `useXxx.ts`；service 为 `xxx.service.ts`；页面为 `XxxPage.vue`
- 禁止 `any`；确实需要时用 `unknown` + 类型守卫，并在注释说明原因
- 禁止 `console.log` 进入提交（允许 `console.warn` 用于异常告警）
- 单个文件不超过 300 行，超过则拆分
- 组件只接收 Props、派发 Emits，不发请求、不读全局 store（通用组件）

### 6. TypeScript 规范

- `tsconfig.json` 开启 `strict: true`
- 类型唯一事实源：`types/enum.ts`、`shared/types/api.types.ts`、`features/*/types/`
- 不允许在组件内重复定义已在事实源中的类型
- 函数返回值必须显式标注（尤其是导出的函数）
- 禁止 `as` 断言绕过类型错误，除非有注释说明

### 7. 组件规范

- 通用组件放 `components/`，业务组件放 `features/<domain>/components/`
- Props 必须定义接口类型并注释用途；Emits 使用具名事件
- 组件内部不持有业务状态；加载/错误/空态由 `features/*/components` 或页面编排
- 点击热区不小于 44×44px

### 8. API 请求规范

- 所有请求必须通过 `shared/services/http.ts`，禁止直接使用 `fetch` 或裸 `axios`
- 接口定义集中在 `features/<domain>/services/`
- 返回类型必须显式标注，响应必须经 `ApiEnvelope` 解包
- 错误统一为 `ApiError`，禁止在业务代码里判断 `error.response.status`

### 9. H5 移动端规范

- 禁止 `100vh` 单独使用，必须配合 `100dvh` 与 `--vvh` 兜底
- 底部固定元素必须使用 `safe-area.scss` 的 mixin
- 字号下限：正文 ≥ 12px，标题 ≥ 16px
- 禁止单独依赖 UA 判断处理核心业务逻辑
- 弱网：读接口可重试 1 次，写接口不重试

### 10. 测试规范

- 单测：`tests/unit/`（纯函数）、`tests/component/`（组件）
- 集成：`tests/integration/`（composable 链路）
- E2E：`tests/e2e/`（关键链路）
- 每条测试用例必须能关联到 spec.md 的 AC 编号（写在测试文件头注释）
- 不允许写"永远通过"的测试（如只断言 `expect(true).toBe(true)`）

### 11. AI 编码约束（最重要）

1. **不得修改 `specs/` 下的任何文件**（spec.md / plan.md / tasks.md / api-contract.md）
2. 发现 Spec 与实现冲突时，**先停止实现，输出冲突说明与建议**，等待人工确认
3. 不得引入 Spec/Plan 中未定义的业务状态、接口字段或技术选型
4. 不得为了"让代码跑起来"而绕过类型约束或删除校验
5. 不得一次性实现多个任务，除非用户明确要求
6. 修改文件前，先说明将要改什么、为什么

### 12. Git 修改约束

- 不提交 `node_modules/`、`dist/`、`.env*`
- 不在未确认的情况下执行 `git commit` / `git push` / `git reset`
- 不修改或删除 `AGENTS.md`、`CLAUDE.md`、`specs/**`，除非用户明确要求
- 提交前必须通过 lint + type-check + test

### 13. 完成任务后的反馈要求

每完成一个任务，必须输出：

1. **产出文件清单**（新增 / 修改）
2. **关联任务 ID**（T-00X）与**关联 AC 编号**
3. **如何验证**：给出需要执行的命令
4. **未完成 / 存疑项**：明确列出，不要隐藏
5. **是否修改了 Spec/Plan/Tasks**：如果修改了，必须显式说明并给出理由
~~~

### 12.7 产出文档全文：`CLAUDE.md`

~~~markdown
#### CLAUDE.md

本项目的完整工程规范见 `AGENTS.md`，请先读它。本文件只补充 Claude Code 特有的偏好。

### 工作方式

- 默认使用 `npm`（本项目未使用 pnpm/yarn）
- 修改代码前先读 `AGENTS.md` 与对应的 `specs/001-coupon-campaign/tasks.md` 任务卡
- 每完成一个任务，按 `AGENTS.md` 第 13 节格式输出反馈

### 常用命令

```bash
npm run dev          # 启动开发服务器
npm run build        # 生产构建
npm run lint         # ESLint
npm run type-check   # vue-tsc 类型检查
npm run test         # Vitest（单测 + 组件 + 集成）
npm run test:e2e     # Playwright
```

### Claude Code 特有约定

- 使用 Skill：`/spec-authoring`、`/vue3-h5-implementation`、`/mobile-h5-review`、`/frontend-verification`
- 发现 Spec 冲突时**停止并反馈**，不要自行改 `specs/`
- 不主动执行 `git commit`，除非用户明确要求
- 长任务开始前，先用一句话复述你理解的**任务目标与验收标准**，确认后再动手

### 不要做的事

- 不要复制 `AGENTS.md` 全文到本文件
- 不要在未确认的情况下重构 `shared/` 与 `types/`
- 不要跳过测试直接改业务逻辑
~~~

### 12.8 产出文档全文：`SKILL.md` × 4

**`.agents/skills/spec-authoring/SKILL.md`**

~~~markdown
---
name: spec-authoring
description: 需求分析、编写与审查 Spec、生成可验证的验收标准。当用户需要把业务想法整理成 Spec、补全用户故事、设计 Given/When/Then 验收标准、或评审已有 Spec 时使用。
---

#### spec-authoring

### 适用场景

- 从业务描述 / PRD 草稿生成 Spec
- 为已有功能补写 Spec
- 评审 Spec：查模糊需求、状态遗漏、规则冲突、不可验收描述
- 把模糊自然语言转成 Given/When/Then

### 触发条件

用户提到："写 Spec""需求评审""验收标准""这个需求有没有漏洞""帮我把这段需求整理一下"。

### 所需上下文

1. 业务描述或 PRD
2. 相关接口/字段（如有）
3. 目标用户与端（iOS/Android/微信）
4. 明确的范围边界（做什么、不做什么）

### 执行步骤

1. **划范围**：先输出 In Scope / Out of Scope 两张表，Out Scope 比 In Scope 更重要
2. **不确定性三分类**：把规则分为「已确定 / 合理假设 / 待确认」，待确认项必须标注需谁确认
3. **状态盘点**：列出所有业务状态与状态归属（服务端 / 前端），画出互转关系
4. **用户故事**：每条按「作为…希望…以便…」输出，标注优先级 P0/P1/P2
5. **写业务规则**：编号（BR-01…），每条规则必须能映射到至少一条 AC
6. **写 AC**：全部使用 Given/When/Then，每条可观测、可验证，分配唯一编号
7. **自审**：按下述清单逐条扫描，输出审查报告
8. **修订**：按审查报告修订，并输出修订后的完整 Spec

### 输出要求

| 产物 | 格式 |
| --- | --- |
| Spec 主体 | Markdown，含 15 节（背景/目标/故事/范围/非功能/页面/流程/状态/规则/异常/接口/适配/AC/待确认） |
| 审查报告 | 表格：编号 \| 问题 | 位置 | 严重程度 | 处置 |
| AC | Given/When/Then 表格，编号 AC-001 起 |

### 禁止行为

- 不写实现细节（框架、目录、组件名、接口字段）
- 不把技术选型写进 Spec
- 不使用"友好/合理/快速/完善"等不可验证词汇
- 不自行决定待确认问题的答案（必须标注"待确认"）
- 不新增未与用户确认的业务状态

### 完成检查清单

- [ ] Out Scope 表存在且非空
- [ ] 待确认问题表存在，且每项标注"需谁确认"
- [ ] 所有状态有明确的归属（服务端/前端）
- [ ] 每条 BR 至少映射 1 条 AC
- [ ] 所有 AC 均为 Given/When/Then，且无形容词
- [ ] 已输出审查报告并完成修订
~~~

**`.agents/skills/vue3-h5-implementation/SKILL.md`**

~~~markdown
---
name: vue3-h5-implementation
description: 按 Spec 与 Plan 实现 Vue3 移动端 H5 页面、组件、Composable 与 API 接入。当用户要求开发某个任务（T-00X）、新增页面/组件、接入接口、或实现领取等交互逻辑时使用。
---

#### vue3-h5-implementation

### 适用场景

- 执行 `tasks.md` 中的某个任务
- 新增页面 / 组件 / composable / service
- 接入 Mock 或真实接口
- 按 AC 实现交互逻辑

### 触发条件

用户提到："实现 T-014""新增优惠券组件""接入领取接口""按 Spec 实现这个页面"。

### 所需上下文

1. `AGENTS.md`（工程规范）
2. `specs/001-coupon-campaign/spec.md`（业务规则）
3. `specs/001-coupon-campaign/plan.md`（技术方案与目录树）
4. 当前任务的**任务卡全文**（9 个字段）
5. 涉及的 AC 编号

### 执行步骤

1. **复述任务**：一句话说明目标、产出文件、验收标准，等用户确认
2. **读上下文**：读 AGENTS.md + 任务卡 + 相关 Plan 章节 + 涉及的 AC
3. **检查依赖**：确认前置任务已完成，若未完成先说明
4. **按层实现**：
   - 类型（`types/` / `features/*/types/`）→ Service → Composable → 组件 → 页面
   - 单向依赖，禁止反向 import
5. **接入异常处理**：所有请求走 `http.ts`，错误用 `ApiError` 判断
6. **自查**：对照任务卡的"完成条件"逐条检查
7. **验证**：运行 lint + type-check + 相关测试

### 输出要求

- 代码文件（含必要注释，注释语言与项目一致）
- 任务反馈：产出文件清单 / 关联任务 ID / 关联 AC / 验证命令 / 存疑项

### 禁止行为

- **不得修改 `specs/**`**
- 不得引入 Plan 外的库或目录
- 不得在组件内发请求或读全局 store（通用组件）
- 不得用 `any` / `as` 绕过类型
- 不得使用浮点数表示金额
- 不得用 `100vh` 表示可视高度
- 不得实现任务卡之外的"顺手优化"

### 完成检查清单

- [ ] 产出文件全部落在 plan.md 目录树内
- [ ] 无反向依赖（boundaries lint 通过）
- [ ] 所有请求经 `http.ts`
- [ ] 金额字段为 `xxxInCents`
- [ ] 组件为受控（Props in / Emits out）
- [ ] `npm run lint` 与 `npm run type-check` 通过
- [ ] 已输出任务反馈（5 项）
~~~

**`.agents/skills/mobile-h5-review/SKILL.md`**

~~~markdown
---
name: mobile-h5-review
description: 审查移动端 H5 的适配质量：iOS/Android 差异、安全区、WebView 兼容、滚动、触摸热区与布局。当用户要求走查移动端适配、排查机型兼容问题、或在新页面完成后做端侧检查时使用。
---

#### mobile-h5-review

### 适用场景

- 新页面/新组件上线前的移动端走查
- 排查具体机型的布局/滚动/点击问题
- 微信 WebView / App WebView 兼容性审查
- 弱网与异常场景体验走查

### 触发条件

用户提到："移动端走查""iOS 上按钮被挡住了""微信里布局错乱""检查一下适配"。

### 所需上下文

1. 待审查的页面/组件清单
2. 目标机型与容器（iOS Safari / Android Chrome / 微信 / App WebView）
3. 相关 AC（通常含 AC-017、AC-018）
4. `plan.md` 第 8 节（H5 适配方案）

### 执行步骤

1. **静态检查**：扫描代码中的禁用模式（`100vh`、固定 px 字号、缺安全区、缺热区）
2. **布局检查**：320px / 375px / 430px 三档宽度
3. **安全区检查**：底部固定元素在 iPhone 刘海屏/Home Indicator 下是否被遮挡
4. **滚动检查**：页面滚动、弹层滚动锁、iOS 弹性滚动
5. **触摸检查**：热区 ≥ 44×44px、点击态、连点防护
6. **容器检查**：微信返回行为、UA 判断是否只做体验优化
7. **弱网检查**：超时、重试策略、缓存展示
8. **输出报告**：按严重程度排序

### 输出要求

| 编号 | 位置（文件:行） | 问题 | 严重程度 | 建议方案 | 关联 AC |
| --- | --- | --- | --- | --- | --- |

### 禁止行为

- 不凭空报告"可能有问题"，必须给出文件与行号
- 不把 UA 判断当成核心业务逻辑的替代方案
- 不建议引入新的兼容库（优先 CSS/原生方案）
- 不修改代码，只输出报告（除非用户要求修复）

### 完成检查清单

- [ ] 三档宽度均已检查
- [ ] 底部固定元素已做安全区检查
- [ ] 弹层滚动锁已检查
- [ ] 热区与点击态已检查
- [ ] 微信与 App WebView 差异已检查
- [ ] 每条问题都有文件行号与建议方案
- [ ] 报告已按严重程度排序
~~~

**`.agents/skills/frontend-verification/SKILL.md`**

~~~markdown
---
name: frontend-verification
description: 前端交付前的完整验证：类型检查、Lint、单元/组件/集成测试、E2E、生产构建，并逐条核对 Acceptance Criteria。当用户要求跑测试、做交付验收、验证构建、或确认 AC 是否全部满足时使用。
---

#### frontend-verification

### 适用场景

- 任务完成后的自检
- 交付前的最终验收（T-021）
- AC 逐条核对
- 生产构建验证（Mock 是否被排除）

### 触发条件

用户提到："跑一下验证""交付验收""这些 AC 都满足了吗""构建一下看看"。

### 所需上下文

1. `AGENTS.md`
2. `spec.md`（AC 清单）
3. `tasks.md`（任务与 AC 映射）
4. 代码仓库当前状态

### 执行步骤

1. **静态检查**：`npm run type-check` → `npm run lint`
2. **单测**：`npm run test`（记录通过/失败数）
3. **E2E**：`npm run test:e2e`
4. **生产构建**：`npm run build`，确认：
   - 构建成功
   - `dist/` 中不含 Mock 代码（grep `VITE_USE_MOCK` 相关逻辑）
   - 产物体积在合理范围
5. **AC 逐条核对**：从 spec.md 读取全部 AC，逐条给出"满足 / 不满足 / 无法验证"与证据
6. **输出报告**

### 输出要求
~~~

### 12.9 产出文档全文：`scripts/check-skills.mjs`

~~~javascript
// T-001：Skill 目录一致性校验（方案 A + 方案 C 兜底）。
// 源目录：.agents/skills/<name>/SKILL.md
// 使用方：.claude/skills/<name> → ../../.agents/skills/<name>（软链）
// 若软链缺失或指向错误，脚本报错并提示修复命令。
import { readdirSync, readFileSync, existsSync, realpathSync, symlinkSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const sourceDir = join(root, '.agents', 'skills')
const targetDir = join(root, '.claude', 'skills')

function fail(message) {
  console.error(`[check-skills] ${message}`)
  process.exitCode = 1
}

if (!existsSync(sourceDir)) {
  fail(`.agents/skills 不存在：${sourceDir}`)
}

const names = readdirSync(sourceDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)

if (names.length === 0) {
  fail('.agents/skills 下没有 Skill 目录')
}

mkdirSync(targetDir, { recursive: true })

for (const name of names) {
  const sourceSkill = join(sourceDir, name, 'SKILL.md')
  if (!existsSync(sourceSkill)) {
    fail(`${name}: 缺少 SKILL.md`)
    continue
  }

  const targetLink = join(targetDir, name)
  const expected = join('..', '..', '.agents', 'skills', name)

  if (!existsSync(targetLink)) {
    symlinkSync(expected, targetLink, 'dir')
    console.log(`[check-skills] 已补建软链 .claude/skills/${name}`)
  }

  let actual = ''
  try {
    actual = realpathSync(targetLink)
  } catch {
    fail(`${name}: .claude/skills/${name} 无法解析`)
    continue
  }

  if (actual !== realpathSync(join(sourceDir, name))) {
    fail(`${name}: 软链指向 ${actual}，期望 ${realpathSync(join(sourceDir, name))}`)
  }
}

// 校验 frontmatter 必备字段
for (const name of names) {
  const content = readFileSync(join(sourceDir, name, 'SKILL.md'), 'utf8')
  if (!content.startsWith('---')) {
    fail(`${name}: SKILL.md 缺少 YAML frontmatter`)
    continue
  }
  const frontmatter = content.split('---')[1] ?? ''
  if (!/^\s*description\s*:/m.test(frontmatter)) {
    fail(`${name}: frontmatter 缺少 description 字段`)
  }
}

if (process.exitCode === 1) {
  console.error('[check-skills] 校验失败，请检查上方问题')
} else {
  console.log(`[check-skills] 通过：${names.length} 个 Skill，软链与 frontmatter 均正常`)
}
~~~

### 12.10 这一步最容易踩的坑

| 坑 | 我的处理 |
| --- | --- |
| AGENTS.md 写成几万字的说明书 | 只留硬约束，长教程放进 Skill |
| CLAUDE.md 复制 AGENTS.md | 改成薄索引，避免双份漂移 |
| 规则靠自觉 | 用 ESLint boundaries + check:skills 脚本强制 |
| Skill 内容空泛 | 必须含反例与检查清单，否则等于没写 |
