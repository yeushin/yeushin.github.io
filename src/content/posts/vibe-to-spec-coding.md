---
title: "从 Vibe Coding 到规范驱动开发：Vue 3 前端接口 Spec 模板与实战"
description: "以管理后台与移动端 H5 两条业务线为例，围绕登录、订单两个典型模块，给出一份可直接落地的接口文档（Spec）模板、字段填写规范、完整示例与从初始化到交付的操作流程。"
publishDate: 2026-03-12
tags: ["AI", "前端", "Vue 3", "Spec Coding", "工程化"]
---

去年年底，我在一个 Vue 3 后台项目里加「订单列表导出」。

我打开 AI 面板，写了一句：帮我写一个订单列表页，能按状态筛选、分页、导出。

它给了我一整套东西：`<script setup>`、`el-table`、`axios` 调用、分页器、导出按钮。代码很漂亮，我贴进去跑起来，页面出来了。

然后联调开始，问题一个接一个：

- 后端返回的分页字段叫 `list` 和 `total_count`，AI 写的是 `data.records` 和 `total`
- 金额是「分」，AI 当「元」直接渲染，页面上显示 `19990`
- 时间返回 `2026-03-01T16:30:00Z`，运营看到的是「昨天 08:30 的单」
- 状态枚举是 `1/2/3`，AI 自己编了一套 `pending/paid/shipped`，映射全错
- loading 只有一种，接口 401 时页面白屏，没有跳登录

这些问题没有一个是因为 AI「不会写 Vue」。它们全都是因为：**我没告诉它接口长什么样。**

这篇文章讲的就是怎么把「告诉它接口长什么样」这件事标准化。核心交付物是一份可以直接复制使用的接口文档模板，以及把它跑通的完整流程。示例全部用 Vue 3，覆盖 B 端管理后台和 C 端 H5 两条线，模块选最容易踩坑的登录和订单。

---

## 一、Vibe Coding 在前端项目里的真实成本

### 1.1 它擅长的部分

先说清楚，我并不是要否定 Vibe Coding。下面这些场景它依然是我首选：

- 一个详情页的静态布局
- 把设计稿转成 `<template>`
- 写一个纯函数：金额格式化、时间格式化、树形结构转换
- 一次性脚本：批量改 mock 数据
- 探索某个组件的 API 怎么用

判断标准很简单：**产出物是否依赖「只有你知道的接口契约」**。不依赖，随便 Vibe；依赖，就必须先把契约写下来。

### 1.2 它的三种失败方式

前端调用接口，本质是「用别人定义的数据结构拼页面」。只要契约不在提示词里，AI 只能猜，而猜测会以三种方式翻车：

| 失败方式 | 典型表现 | 排查成本 |
| --- | --- | --- |
| 字段猜错 | `records` / `list`、`total` / `total_count` | 低，但每接一个接口都要改一次 |
| 语义猜错 | 分/元、UTC/本地时间、枚举值含义 | 高，往往上线后才发现 |
| 边界缺失 | 401、403、429、空列表、超时 | 极高，出现在异常路径上 |

第三种最要命。因为开发时你只测正常路径，异常路径要等真实用户撞上来。我见过一个 H5 页面，订单状态是 `null` 时整页崩溃——AI 写的是 `statusMap[order.status].text`，没做兜底。

### 1.3 一个更隐蔽的问题：状态散落

Vibe 模式下，AI 通常会这样写：

```vue
<script setup>
const list = ref([])
const loading = ref(false)
const page = ref(1)

async function fetchList() {
  loading.value = true
  const { data } = await axios.get('/api/orders', { params: { page: page.value } })
  list.value = data.records
  loading.value = false
}
</script>
```

单看没问题。但当你第十次让 AI「再加一个筛选条件」，它会顺手再写一个 `fetchList2`；加个下拉刷新，又一套 loading 变量。三个月后这个文件里有四种 loading 状态、三种错误处理，没人敢动。

**根因不是 AI，是缺少一份规定「这个模块只能有一个数据入口」的规范。**

### 1.4 Vue 3 项目里几个高频翻车点

除了字段猜错，Vue 3 + AI 还有几个我反复见到的组合问题，它们本质上都是「没有约定」：

- **乱建依赖**：你说「加个日期选择」，它给你装 dayjs；项目里明明已经在用 `@vueuse/core` 的 `useDateFormat`
- **混用 API 风格**：项目全是 `<script setup>`，它偶尔给你来一段 `export default { data() {} }`
- **组件通信随手写**：明明该用 props/emit，它给你挂到 `window` 上，或者塞进一个没人维护的全局 reactive
- **请求写在组件里**：`onMounted` 里直接 `axios.get`，接口路径硬编码，换环境就废

这些问题单次看都很小，但它们的共同点是：**只要你写过一次规范，它们就再也不会出现。** 因为规范里那句「所有请求走 src/api/client.ts」，本身就是给 AI 的约束。

---

## 二、Spec Coding：把接口文档变成契约

### 2.1 三段式

规范驱动开发在接口这个场景下，可以压成一句话：**先把接口写成可校验的文档，再让 AI 按文档写代码。**

推进顺序固定为三段：

```
Spec（接口是什么） → Plan（前端怎么接） → Tasks（分几步做）
```

- **Spec**：只描述接口契约和页面必须表现出的行为，与实现无关
- **Plan**：技术方案——store 怎么设计、请求怎么封装、状态怎么管理
- **Tasks**：切成能独立验收的块，比如「登录接口 + 错误码映射」「订单列表 + 无限滚动」

顺序反了会怎样？先写 Plan，很容易做出「过度封装」：明明一个页面，非要建三层 store。先有 Spec，Plan 里每个决策都要回答「它服务于哪条验收标准」，答不上来的就是多余。

### 2.2 前端接口 Spec 的六要素

我把接口文档拆成六个部分，缺一个就会留一处模糊：

| 要素 | 回答什么问题 | 缺失后果 |
| --- | --- | --- |
| 1. 场景与角色 | 谁在什么页面用它 | 不知道该传哪些参数 |
| 2. 接口清单 | 有几个接口、什么顺序 | 时序错乱、重复请求 |
| 3. 请求契约 | 方法、路径、参数、格式 | 参数名和类型靠猜 |
| 4. 响应契约 | 字段、类型、单位、空值语义 | 渲染错、精度错 |
| 5. 状态与错误 | 状态机、错误码、异常分支 | 异常路径裸奔 |
| 6. 交互验收 | loading、空态、失败态怎么表现 | 一个 loading 打天下 |

第 4 和第 6 是前端特有、也最容易被忽略的。后端文档通常只写到响应字段，至于「字段为空时页面显示什么」，没人写——那正好是前端要填的部分。

### 2.3 一份合格的 Spec 长什么样

判断标准有三条，我拿它当评审门槛：

1. **可复现**：一个没参与过需求评审的同事，只看这份文档能独立写完页面
2. **可测试**：每条验收标准都能翻译成一条测试或一次手工验证步骤
3. **可反驳**：每句话都能被某个具体实现证明为错。凡是「体验要好」这类形容词，一律删掉

---

## 三、模板：目录结构与完整骨架

### 3.1 目录结构

每个业务模块一个目录，不要把所有接口堆在一个大文件里：

```
.spec/
├── constitution.md                # 全局约定：技术栈、请求封装、错误处理
├── templates/
│   └── api-spec-template.md       # 模板本身，复制即用
└── features/
    ├── admin-login/               # B 端登录
    │   ├── spec.md
    │   ├── api.yaml               # OpenAPI 片段，供 mock 与类型生成
    │   ├── plan.md
    │   ├── tasks.md
    │   └── constraints.yml
    └── h5-order/                  # C 端订单
        ├── spec.md
        ├── api.yaml
        ├── plan.md
        ├── tasks.md
        └── constraints.yml
```

`constitution.md` 是常驻上下文，写一次，所有模块共享：

```markdown
# 前端接口规范（Constitution）

## 技术栈
- Vue 3.5 + TypeScript 5.6 + Vite 6
- 状态管理 Pinia，请求 axios 1.7
- B 端 UI 库 Element Plus，C 端自研组件 + Vant 按需

## 请求约定
- 所有请求走 src/api/client.ts 的实例，禁止直接 import axios
- 统一响应包：{ code, message, data, requestId }
- 业务成功 code === 0；HTTP 层错误由拦截器统一处理

## 字段约定
- JSON 字段一律 camelCase
- 金额一律「分」为整数，展示层转元，保留两位小数
- 时间一律 ISO 8601 带时区，展示层按用户时区转换
- 枚举一律字符串，禁止用数字

## 禁止
- 在组件内直接拼接口路径
- 在组件内处理 401/403，一律交给拦截器
- 引入新的请求库（如 fetch 封装）
```

### 3.2 spec.md 完整模板

下面这份模板可以直接复制，方括号里是填写指引：

```markdown
# [模块名] 接口 Spec

> 版本：v1.0 ｜ 状态：草稿 / 评审中 / 已定稿
> 负责人：[@前端] [@后端]
> 关联需求：[需求链接]
> 最后更新：YYYY-MM-DD

## 1. 场景说明
- 端：B 端管理后台 / C 端 H5
- 页面路径：[/order/list]
- 使用者与目标：[运营需要按状态筛选并导出对账单]
- 前置条件：[需登录且具备 order:list 权限]

## 2. 接口清单

| # | 用途 | 方法 | 路径 | 触发时机 |
| --- | --- | --- | --- | --- |
| 1 | 登录 | POST | /api/admin/auth/login | 点击登录 |
| 2 | 获取当前用户 | GET | /api/admin/auth/me | 路由守卫 |
| 3 | 订单列表 | GET | /api/admin/orders | 进入页面 / 筛选变更 |

## 3. 请求契约

### 3.1 POST /api/admin/auth/login
| 参数 | 位置 | 类型 | 必填 | 约束 | 示例 |
| --- | --- | --- | --- | --- | --- |
| username | body | string | 是 | 4–32 字符 | admin |
| password | body | string | 是 | 8–64 字符 | ******** |
| remember | body | boolean | 否 | 默认 false | true |

### 3.2 GET /api/admin/orders
| 参数 | 位置 | 类型 | 必填 | 约束 | 示例 |
| --- | --- | --- | --- | --- | --- |
| status | query | string | 否 | 枚举见 4.2 | paid |
| page | query | number | 否 | ≥1，默认 1 | 2 |
| pageSize | query | number | 否 | 10/20/50，默认 20 | 20 |

## 4. 响应契约

### 4.1 统一响应包
| 字段 | 类型 | 必有 | 说明 |
| --- | --- | --- | --- |
| code | number | 是 | 0 成功，非 0 为业务错误 |
| message | string | 是 | 可直接展示的提示语 |
| data | object \| null | 是 | 失败时为 null |
| requestId | string | 是 | 排查用，需打进日志 |

### 4.2 业务字段
| 字段 | 类型 | 必有 | 单位/格式 | 空值语义 |
| --- | --- | --- | --- | --- |
| orderNo | string | 是 | 18 位数字串 | 不会为空 |
| status | string | 是 | 枚举 | 不会有未知值 |
| paidAmount | number | 是 | 分 | 未支付时为 0 |
| createdAt | string | 是 | ISO 8601 带时区 | 不会为空 |

## 5. 状态与错误

### 5.1 状态机
| 当前状态 | 允许操作 | 目标状态 | 不允许时的错误码 |
| --- | --- | --- | --- |
| pending_payment | 取消 | canceled | ORDER_CANNOT_CANCEL |

### 5.2 错误码
| code | 场景 | 前端处理 |
| --- | --- | --- |
| 40101 | 未登录/登录过期 | 跳登录，带 redirect |
| 40301 | 无权限 | 展示 403 空态，不跳转 |
| 42901 | 频率限制 | 提示 N 秒后重试 |

## 6. 交互与验收
| 状态 | 触发条件 | 页面表现 |
| --- | --- | --- |
| loading | 请求中 | 表格骨架屏，按钮禁用 |
| empty | 200 且列表为空 | 空态插画 + 「暂无订单」 |
| error | code ≠ 0 或网络错误 | 错误文案 + 重试按钮 |

## 7. 变更记录
| 版本 | 日期 | 变更内容 | 影响范围 |
| --- | --- | --- | --- |
| v1.0 | 2026-03-10 | 初版 | - |
```

### 3.3 每个字段的填写规范

模板里最容易敷衍的是「约束」和「空值语义」两列，而它们恰恰最有用。

| 字段 | 必须写清 | 反例 | 正例 |
| --- | --- | --- | --- |
| 类型 | 具体到 number/string/boolean | `object` | `number`（单位：分） |
| 必有 | 是/否/条件必有 | 空着 | 「否，status=paid 时必有」 |
| 单位 | 金额、时长、尺寸必须标 | `paidAmount: number` | `paidAmount: number，单位分` |
| 格式 | 时间、ID、手机号 | `createdAt: string` | `ISO 8601，带 +08:00` |
| 枚举 | 列出全部值 | `status: string` | `pending_payment / paid / shipped` |
| 空值语义 | 为空表示什么 | 空着 | `null 表示未评价，不是 0 分` |
| 默认值 | 不传时后端怎么处理 | 空着 | `pageSize 不传默认 20` |

这份表格我贴在团队 wiki 上，评审时逐列过。规则很朴素：**凡是能用一个具体值回答的，就不要用形容词。**

### 3.4 场景说明怎么写才不空

「场景说明」这一节最容易被写成废话，比如「本模块用于登录」。写的时候逼自己回答四个问题：

1. **谁在用**：运营、财务、普通消费者，他们的操作习惯完全不同
2. **在什么设备上**：后台是 1440px 宽屏 + 鼠标；H5 是 375px 窄屏 + 单手 + 弱网
3. **失败时能接受什么**：后台可以弹错误码详情，C 端用户看不懂错误码
4. **前置条件是什么**：是否必须登录、是否需要权限、是否依赖上一步的结果

B 端和 C 端的差异，我整理成一张对照表，填 spec 时直接看：

| 维度 | B 端管理后台 | C 端 H5 |
| --- | --- | --- |
| 登录方式 | 账号密码 + 图形验证码 | 手机号验证码 / 微信授权 |
| 会话时长 | 2 小时，可「记住我」 | 30 天，静默续期 |
| 权限模型 | 角色 + 权限码，控制菜单与按钮 | 只有登录态，无细粒度权限 |
| 列表形态 | 表格 + 分页器 + 批量操作 | 卡片流 + 上拉加载 |
| 错误提示 | 明确错误码与原因 | 一句人话 + 重试 |
| 数据量 | 单页 20–50 条 | 单页 10 条，滚动加载 |
| 弱网处理 | 较少考虑 | 必须考虑：骨架屏、失败重试、离线提示 |

这张表最大的价值是**防止把 C 端的交互习惯抄到 B 端**。我见过后台表格做成无限滚动的——运营要导出第 7 页的数据，滚了三分钟。

### 3.5 请求契约的细节约定

参数表除了「名称、类型、必填」，还有五个容易漏的点，建议固定在模板里：

- **位置**：query / path / header / body，写错位置接口直接 404
- **数组怎么传**：`ids=1&ids=2` 还是 `ids=1,2`，两种后端都可能
- **时间参数格式**：`2026-03-01` 还是 `2026-03-01T00:00:00+08:00`，跨时区时差别巨大
- **空字符串算不算传值**：`keyword=` 是「搜索空串」还是「不筛选」
- **默认值**：不传时后端用什么，前端要不要显式补

举个真实例子。订单列表的日期筛选，前端传 `2026-03-01`，后端按 UTC 解析成 `2026-03-01T00:00:00Z`，也就是北京时间 3 月 1 日 08:00。运营筛「3 月 1 日」的第一单，恰好漏掉了零点到八点之间的数据。这种问题只能在 spec 里写清楚：

```text
startDate: string，格式 YYYY-MM-DD，按服务端 Asia/Shanghai 时区解释，
表示当日 00:00:00（含）；与 endDate 组合为左闭右开区间 [start, end+1天)
```

### 3.6 配套的 api.yaml 与类型生成

`spec.md` 给人看，`api.yaml` 给工具看。两者内容重复没关系，因为用途不同：md 写「为什么」和「页面怎么表现」，yaml 写机器可校验的结构。

```yaml
openapi: 3.1.0
info:
  title: 订单模块
  version: 1.0.0
paths:
  /api/h5/orders:
    get:
      summary: 订单列表
      parameters:
        - name: status
          in: query
          schema:
            type: string
            enum: [all, pending_payment, paid, shipped, completed]
            default: all
        - name: page
          in: query
          schema: { type: integer, minimum: 1, default: 1 }
      responses:
        '200':
          content:
            application/json:
              schema:
                type: object
                required: [code, message, data, requestId]
                properties:
                  code: { type: integer, example: 0 }
                  message: { type: string }
                  requestId: { type: string }
                  data:
                    type: object
                    required: [list, page, pageSize, total, hasMore]
                    properties:
                      list:
                        type: array
                        items: { $ref: '#/components/schemas/OrderItem' }
                      page: { type: integer }
                      pageSize: { type: integer }
                      total: { type: integer }
                      hasMore: { type: boolean }
components:
  schemas:
    OrderItem:
      type: object
      required: [orderNo, status, statusText, totalAmount, createdAt]
      properties:
        orderNo: { type: string, example: '202603120001234567' }
        status: { type: string, enum: [pending_payment, paid, shipped, completed, canceled] }
        statusText: { type: string, example: 待支付 }
        totalAmount: { type: integer, description: 单位：分 }
        createdAt: { type: string, format: date-time }
```

有了 yaml，类型就不用再手写：

```bash
npx openapi-typescript .spec/features/h5-order/api.yaml -o src/types/h5-order.d.ts
```

生成之后，页面里用的 `OrderItem` 就是契约本身。后端加字段，重新生成就有；后端改字段名，编译期直接报错——**这是 spec 带来的最直接收益：把联调期的口头确认，变成了编译期的报错。**

一个提醒：不要让 AI「顺手」手写一份 `OrderItem` 接口。两套类型并存时，AI 会挑一个用，而你永远不知道它挑了哪个。

---

## 四、示例一：B 端管理后台登录模块

### 4.1 场景

运营和财务共用一个管理后台，登录后按角色区分菜单；token 有效期 2 小时，支持「记住我」7 天；连续 5 次密码错误锁定 15 分钟。

### 4.2 填写后的 Spec（节选）

```markdown
## 1. 场景说明
- 端：B 端管理后台
- 页面路径：/login
- 使用者：运营、财务、管理员
- 目标：登录后进入工作台，按角色展示菜单
- 前置条件：无（未登录状态）

## 2. 接口清单
| # | 用途 | 方法 | 路径 | 触发时机 |
| --- | --- | --- | --- | --- |
| 1 | 账号密码登录 | POST | /api/admin/auth/login | 点击登录 |
| 2 | 拉取当前用户 | GET | /api/admin/auth/me | 路由守卫 |
| 3 | 退出登录 | POST | /api/admin/auth/logout | 点击退出 |

## 3. 请求契约
### 3.1 POST /api/admin/auth/login
| 参数 | 类型 | 必填 | 约束 | 示例 |
| --- | --- | --- | --- | --- |
| username | string | 是 | 4–32 位，字母数字下划线 | ops_zhang |
| password | string | 是 | 8–64 位 | ******** |
| remember | boolean | 否 | 默认 false，true 时 token 有效期 7 天 | true |

## 4. 响应契约
### 4.1 data 字段
| 字段 | 类型 | 必有 | 说明 |
| --- | --- | --- | --- |
| token | string | 是 | JWT，放 Authorization: Bearer |
| expiresIn | number | 是 | 秒，2 小时为 7200，记住我时 604800 |
| user.id | string | 是 | 用户 ID |
| user.name | string | 是 | 展示名 |
| user.roles | string[] | 是 | 角色码，如 ["ops"] |
| user.permissions | string[] | 是 | 权限码，如 ["order:list","order:export"] |

## 5. 状态与错误
| code | 含义 | 前端处理 |
| --- | --- | --- |
| 0 | 成功 | 存 token，跳 redirect 或 /dashboard |
| 40101 | 用户名或密码错误 | 表单下方红字，不弹 toast |
| 40102 | 账号被锁定 | 提示「账号已锁定，请 15 分钟后重试」 |
| 40103 | 账号已禁用 | 提示联系管理员 |
| 42901 | 登录过于频繁 | 按钮进入 60s 倒计时 |

## 6. 交互与验收
- 点击登录后按钮 loading，禁止重复提交
- 密码错误时清空密码框并聚焦
- 登录成功后写入 pinia 与 localStorage（记住我）或 sessionStorage
- 已登录访问 /login 时直接重定向到 /dashboard
```

注意这里没有一句写「用 axios 还是 fetch」「store 叫什么」。那些属于 Plan。

### 4.4 两个容易忽略的分支

**分支一：token 过期怎么续。** 后台挂着看数据，两小时后 token 失效，此时用户可能正在填一个表单。spec 必须定义：

- 接口返回 40100 时，保留表单草稿（存 sessionStorage）
- 跳登录后带 `redirect`，登录成功回到原路径
- 同一时刻多个请求 401，只跳一次（用标志位去重）

**分支二：权限为空是什么体验。** `permissions: []` 表示「登录成功但没有任何权限」。这时候不能跳 dashboard，也不该报错，正确表现是显示一个「暂未分配权限，请联系管理员」的提示页。这条不写，AI 大概率给你一个空白屏幕。

### 4.3 Plan 与实现

`plan.md` 只写技术决策：

```markdown
## 关键决策
1. token 存 sessionStorage，勾选记住我时改存 localStorage
2. 请求拦截器统一注入 Authorization，响应拦截器统一处理 401
3. 权限用 v-permission 指令 + route.meta.permission 双重校验
4. 菜单由 permissions 计算，不从后端拉菜单树
```

对应的 Vue 3 实现：

```ts
// src/api/client.ts
import axios from 'axios'

export const client = axios.create({ baseURL: '/api', timeout: 10000 })

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token') ?? sessionStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

client.interceptors.response.use(
  (res) => {
    const { code, message, data } = res.data
    if (code === 0) return data
    if (code === 40101) throw new BizError(code, message, { silent: true })
    if (code === 40100) {
      clearAuth()
      location.replace(`/login?redirect=${encodeURIComponent(location.pathname)}`)
    }
    throw new BizError(code, message)
  },
  (err) => {
    if (err.response?.status === 401) {
      clearAuth()
      location.replace(`/login?redirect=${encodeURIComponent(location.pathname)}`)
    }
    throw err
  }
)
```

登录页只关心「拿到 token 后去哪」，异常分支已经由规范定义过了：

```vue
<script setup lang="ts">
const form = reactive({ username: '', password: '', remember: false })
const loading = ref(false)

async function onSubmit() {
  loading.value = true
  try {
    const data = await login(form)
    setToken(data.token, form.remember, data.expiresIn)
    router.replace(String(route.query.redirect || '/dashboard'))
  } catch (e) {
    // 40101 静默错误由表单展示，其余走全局 toast
    if (e instanceof BizError && e.silent) fieldError.value = e.message
    else ElMessage.error((e as Error).message)
  } finally {
    loading.value = false
  }
}
</script>
```

---

## 五、示例二：C 端 H5 订单模块

### 5.1 场景

H5 商城订单列表：下拉刷新、上拉加载、按状态切换 tab、点击进详情、待支付可取消。用户未登录时接口返回 401，需要带上当前路径跳登录。

### 5.2 填写后的 Spec（节选）

```markdown
## 2. 接口清单
| # | 用途 | 方法 | 路径 | 触发时机 |
| --- | --- | --- | --- | --- |
| 1 | 订单列表 | GET | /api/h5/orders | 首屏 / 下拉 / 上拉 / 切 tab |
| 2 | 订单详情 | GET | /api/h5/orders/{orderNo} | 点击卡片 |
| 3 | 取消订单 | POST | /api/h5/orders/{orderNo}/cancel | 待支付状态点击取消 |

## 3. 请求契约
### 3.1 GET /api/h5/orders
| 参数 | 类型 | 必填 | 约束 | 说明 |
| --- | --- | --- | --- | --- |
| status | string | 否 | all / pending_payment / paid / shipped / completed | 默认 all |
| page | number | 否 | ≥1，默认 1 | 页码 |
| pageSize | number | 否 | 固定 10 | 与 H5 一屏条数对齐 |

### 3.2 POST /api/h5/orders/{orderNo}/cancel
| 参数 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| orderNo | path | string | 是 | 订单号 |
| reason | body | string | 否 | 取消原因，≤50 字 |
| Idempotency-Key | header | string | 是 | 前端生成的 uuid，防重复提交 |

## 4. 响应契约
### 4.1 列表项
| 字段 | 类型 | 单位/格式 | 空值语义 |
| --- | --- | --- | --- |
| orderNo | string | 18 位 | 不为空 |
| status | string | 枚举 | 不为空 |
| statusText | string | 中文文案 | 不为空，前端不再自己映射 |
| totalAmount | number | 分 | 不为空，最小 0 |
| itemCount | number | 件 | 不为空 |
| coverImage | string | URL | 可能为空，空时显示占位图 |
| createdAt | string | ISO 8601 +08:00 | 不为空 |

### 4.2 分页
| 字段 | 类型 | 说明 |
| --- | --- | --- |
| list | array | 当前页数据，可能为空数组 |
| page | number | 当前页 |
| pageSize | number | 每页条数 |
| total | number | 总条数，仅用于展示 |
| hasMore | boolean | 是否还有下一页，以它为准，不要用 total 推算 |

## 5. 状态机与错误
| 当前 | 操作 | 目标 | 失败错误码 |
| --- | --- | --- | --- |
| pending_payment | 取消 | canceled | ORDER_CANNOT_CANCEL |
| paid | 申请退款 | refunding | ORDER_CANNOT_REFUND |

| code | 含义 | 前端处理 |
| --- | --- | --- |
| 40100 | 未登录 | 跳登录并携带当前路径 |
| 40401 | 订单不存在 | 详情页展示「订单不存在」空态 |
| 40901 | 状态已变更 | 提示后刷新列表 |

## 6. 交互与验收
- 首屏：骨架屏 3 条
- 空列表：插画 + 「暂无相关订单」
- 上拉到底：显示「没有更多了」，不再发请求
- 取消成功：列表项状态就地更新为「已取消」，不整页刷新
- 网络失败：保留已加载数据，底部显示「加载失败，点击重试」
```

### 5.3 用组合式函数收敛状态

规范里「只有一个数据入口」这条约束，落到代码就是这样：

```ts
// src/composables/useOrderList.ts
export function useOrderList(initialStatus: OrderStatus = 'all') {
  const list = ref<OrderItem[]>([])
  const status = ref(initialStatus)
  const page = ref(1)
  const hasMore = ref(true)
  const loading = ref(false)
  const error = ref<string | null>(null)

  const isEmpty = computed(() => !loading.value && !error.value && list.value.length === 0)

  async function load(reset = false) {
    if (loading.value) return
    if (!reset && !hasMore.value) return

    loading.value = true
    error.value = null
    try {
      const data = await fetchOrders({ status: status.value, page: reset ? 1 : page.value })
      list.value = reset ? data.list : [...list.value, ...data.list]
      page.value = data.page
      hasMore.value = data.hasMore
    } catch (e) {
      error.value = (e as Error).message
    } finally {
      loading.value = false
    }
  }

  watch(status, () => {
    page.value = 1
    hasMore.value = true
    load(true)
  })

  return { list, status, loading, error, isEmpty, hasMore, load }
}
```

页面里只剩渲染，不再有第二种 loading：

```vue
<script setup lang="ts">
const { list, status, loading, error, isEmpty, hasMore, load } = useOrderList()
onMounted(() => load(true))
</script>

<template>
  <van-pull-refresh v-model="refreshing" @refresh="load(true)">
    <van-list v-model:loading="loading" :finished="!hasMore" @load="load()">
      <OrderCard v-for="o in list" :key="o.orderNo" :order="o" />
    </van-list>
    <EmptyState v-if="isEmpty" text="暂无相关订单" />
    <RetryBar v-if="error" :text="error" @retry="load(true)" />
  </van-pull-refresh>
</template>
```

### 5.4 订单模块必须写进 spec 的四个坑

**坑一：tab 切换的竞态。** 用户从「全部」快速切到「待支付」，两个请求同时在飞，慢的那个后回来，列表就串了。spec 里要写：切换 tab 时取消上一个请求，或给请求打上 `status` 标记，回来时比对当前 tab 再决定是否渲染。

**坑二：取消订单的幂等。** 用户手抖点两下，或者网络抖动重发，第二次会返回 `ORDER_CANNOT_CANCEL`。这时不能弹「取消失败」，因为订单其实已经取消了。正确写法是：服务端对同一 `Idempotency-Key` 返回首次结果，前端拿到 `40901` 时刷新状态而不是报错。

**坑三：列表就地更新。** 取消成功后整页刷新会很卡（H5 弱网尤其明显）。规范里明确：用返回的最新订单对象替换列表里对应 `orderNo` 的项，同时更新 tab 计数。

**坑四：状态文案谁负责。** 后端返回 `statusText` 就不要再让前端写一份 `statusMap`。两套映射必然会有一天对不上——后端加了 `refunding`，前端显示 `undefined`。

这四条写进 spec 的「交互与验收」，比写在代码注释里有效得多：AI 读到约束，你也能拿它当验收清单。

### 5.5 同一个订单，B 端要补哪些

同一条订单业务线，管理后台的订单表格和 H5 的订单流，字段一样但用法不同。很多人直接把 H5 的 spec 复制到后台，结果漏掉一半功能：

| 能力 | H5 | B 端后台 | spec 里要额外写清的内容 |
| --- | --- | --- | --- |
| 数据范围 | 只看自己的订单 | 看全部，可按商户/渠道筛选 | 筛选参数、默认时间范围 |
| 操作 | 取消、申请退款 | 改价、备注、批量发货、导出 | 权限码、二次确认、操作日志 |
| 展示 | 卡片流 | 表格 + 固定列 + 合计行 | 列宽、空列渲染、合计口径 |
| 分页 | 上拉加载 | 分页器，支持跳页与切换页大小 | 页码越界处理、切换时是否重置 |
| 导出 | 无 | 按当前筛选条件导出 | 上限条数、超限提示、异步任务 |

一个具体例子：后台要显示「列表合计金额」。这个数字谁来算？

- 前端算当前页：翻页后数字会变，运营会以为数据错了
- 后端给全量合计：需要一个额外字段 `summary.totalAmount`
- 后端给筛选条件合计：需要再调一个汇总接口

三种方案体验完全不同，但代码量差不多。**这种事必须在 spec 里定下来**，否则 AI 会选最容易实现的那种（前端算当前页），然后在演示会上被质疑。

写法也很简单：

```text
summary.totalAmount: number，单位分，表示「当前筛选条件下全部订单」的合计，
不受分页影响。前端在表格右上角展示，与列表同时请求，同一响应返回。
```

---

## 六、从初始化到交付的完整流程

下面是可照着做的八步，每步都有明确产出。

### 第 0 步：前置准备

确认三件事，缺一件就先补齐：

- 后端有接口定义（Swagger / Apifox / 口头都行，能拿到字段就够）
- 有一个真实的测试环境地址，或者能造 mock 的 JSON 样例
- 明确这个模块的验收人是谁（产品？后端？测试？）

### 第 1 步：初始化规范目录

```bash
gh spec init                     # 生成 .spec/ 与 constitution 模板
gh spec new admin-login          # 生成 feature 目录骨架
```

如果不用平台，手工也行：

```bash
mkdir -p .spec/features/admin-login && cp .spec/templates/api-spec-template.md .spec/features/admin-login/spec.md
```

### 第 2 步：抓取真实响应

**这一步不能省。** 不要凭记忆填字段，直接抓一次真实响应：

```bash
curl -s -H "Authorization: Bearer $TOKEN" \
  "https://api.example.com/api/admin/orders?page=1&pageSize=20" | jq .
```

把返回贴进 spec 的「响应契约」表，逐个字段标类型和单位。凡是拿不准单位的，去问后端，不要猜。

### 第 3 步：填 spec

按模板顺序填：场景 → 清单 → 请求 → 响应 → 状态与错误 → 交互验收。三个经验：

- **先填错误码表**，它最容易漏，也最影响体验
- **枚举必须列全**，只写「状态」等于没写
- **空值语义单独一列**，`null`、`0`、`""`、`[]` 含义完全不同

字段信息只有三个来源，按可靠程度排：

1. **真实抓包**：最准，连空值长什么样都能看到
2. **后端 Swagger / Apifox**：准，但经常滞后于代码
3. **问后端同事**：最不准，因为他会凭记忆回答「应该是字符串」

永远别用第四种——「我觉得应该是」。那正是 AI 会替你做的事，也正是你要避免的。

### 第 4 步：跑一致性检查

```bash
gh spec clarify admin-login
```

它会指出类似问题：

```
⚠ 3 处需确认：
  1. 接口 2「获取当前用户」未定义 401 时的行为
  2. 字段 permissions 未说明为空数组的含义
  3. 未定义重复点击登录的处理（是否防重）
```

这三条全是真实会出问题的地方。自查清单也可以直接用：

- [ ] 每个接口都有成功响应示例
- [ ] 每个可能失败的接口都有错误码
- [ ] 每个枚举都列全取值
- [ ] 每个金额字段都标了单位
- [ ] 每个时间字段都标了格式与时区
- [ ] 每个列表都有空态定义
- [ ] 每个按钮都有 loading 与防重

### 第 4.5 步：开一场二十分钟的评审

规范写完之后，一定要拉后端和产品过一遍，二十分钟足够。别自己埋头写完就开工——你一个人想不全「后端为什么这么设计」。

评审只做三件事，按顺序：

1. **对齐字段**：逐个念响应字段，让后端确认类型、单位、是否可能为空
2. **对齐错误码**：把前端需要区分的分支列出来，问「这个场景返回什么码」
3. **对齐变更**：问一句「这几个接口最近有改动计划吗」，有就顺便写进 spec 的变更记录

会议产出一个结论就够了：**spec 定稿，版本号 +1**。定稿之后的任何改动都要走变更记录，这样三个月后有人问「为什么分页字段叫 list」，你能翻到那一行。

### 第 5 步：生成 plan 与 tasks

```bash
gh spec plan admin-login
gh spec tasks admin-login
```

产出大致是：

```
T1 封装 client.ts 与 BizError，补拦截器单测
T2 实现 login / me / logout 三个 api 函数与类型
T3 登录页表单校验 + 错误码分支
T4 路由守卫与权限指令
T5 补 E2E：登录成功、密码错误、token 过期
```

### 第 6 步：按 task 让 AI 实现

每个 task 单独开会话，提示词带上契约，而不是带上「帮我想」：

```text
【上下文】Vue 3 + TS，请求走 src/api/client.ts，错误码见 .spec/features/admin-login/spec.md 第 5 节
【任务】实现 T3：登录页表单校验与错误码分支
【必须】40101 用表单红字、40102/40103 用 toast、42901 触发 60s 倒计时
【禁止】修改拦截器、新增请求库、改动其他页面
【输出】先复述验收标准，再列改动文件，确认后实现
```

给 H5 订单模块写提示词时，只需要换掉任务段，约束段几乎不动：

```text
【任务】实现 T2：useOrderList 组合式函数
【必须】沿用 spec 4.2 的分页字段，以 hasMore 判断是否继续加载；
        切换 status 时丢弃上一次请求的响应
【禁止】在组件内 new 一个 axios 实例；用 total 推算 hasMore
【输出】先说明请求竞态怎么处理，再给出实现
```

如果同一个 task 连续失败三次，停下来改 spec，不要继续换提示词重试。重试是在赌运气，改 spec 才是消除不确定性——因为三次都错，通常说明这句话本身有歧义。

### 第 7 步：联调与自测

联调阶段最重要的是**别等后端**。spec 里的响应契约写完，就可以用本地 mock 把页面跑完：

```ts
// vite.config.ts —— 仅开发环境
server: {
  proxy: {
    '/api': {
      target: 'http://localhost:4010',   // mock 服务
      changeOrigin: true,
    },
  },
},
```

mock 数据直接取自 spec 的 `samples/`，保证和真实字段一致。这样后端接口还没好，页面已经能交付验收了。

用 spec 里的验收表逐条走：正常路径 + 至少两条异常路径。异常路径可以这样造：

```bash
# 造 401：清掉 token
localStorage.removeItem('token')
# 造 429：连续快速点击 6 次
# 造 409：两个标签页同时取消同一订单
```

### 第 8 步：交付与归档

交付物不是「代码写完」，而是：spec 定稿 + 变更记录 + PR 里附验收结论。

```markdown
## Spec
- Feature: admin-login
- 版本: v1.1（新增 42901 倒计时）
- 验收: 6/6 passed

## 例外说明
后端暂未返回 permissions，前端临时用 roles 推导，已在 spec 中标注 TODO
```

---

## 七、常见问题

**Q1：后端没有接口文档，只有口头约定怎么办？**

先抓包。用真实账号走一遍页面，把每个请求的 URL、参数、响应存成 JSON，放进 `.spec/features/<feature>/samples/`。这份样例就是事实来源，比口头靠谱。

**Q2：接口字段三天两头变，写 spec 不是白写？**

正是因为会变，才要写。字段变了，改一处 spec、改一处类型定义，编译器会告诉你哪里要跟着改；不写 spec，就靠人肉记住「上周改过 total 的名字」。

**Q3：token 存 localStorage 还是 cookie？**

这不是前端单方面决定的，写进 spec 让后端一起确认。如果要防 XSS，选 httpOnly cookie + CSRF token；如果要跨端复用（H5 + 小程序），选 header。**先定结论，再写代码**，别让 AI 随机选一个。

**Q4：分页到底用 `total` 还是 `hasMore`？**

以 `hasMore` 为准。`total` 在深分页和数据变动时会不准，用它推算「还有没有下一页」迟早出现空白页。

**Q5：金额为什么要用「分」？**

浮点数运算会丢精度，`0.1 + 0.2 !== 0.3`。前端只在展示时 `(fen / 100).toFixed(2)`，输入时反向转换。这条写进 constitution，AI 就不会再自作聪明用元。

**Q6：错误码是前端定还是后端定？**

由后端定义语义，前端定义「拿到这个码后页面怎么表现」。两者都写进 spec，缺一个就会出现「弹了个看不懂的 toast」。

**Q7：老项目没写过 spec，要不要全量补？**

不要。只补「正在改的模块」。下个迭代要动订单，就补订单；不动的一律不补。全量补文档的项目，通常补到一半就停了。

**Q8：spec 写多细算合适？**

一个判据：**换个人能不能不看代码就接完这个页面**。能，就够了；不能，说明还缺交互或错误分支。至于「用什么状态管理」这种，属于 plan，不写进 spec。

**Q9：AI 生成的代码和 spec 不一致，改哪个？**

先判断谁对。如果 spec 对，改代码；如果实现过程中发现 spec 漏了场景，**先改 spec 再改代码**。直接改代码不改 spec，三次之后文档就没人信了。

**Q10：这块要不要用 GitHub Spec Coding 平台？**

一个人或两三个人的项目，模板 + 自查清单就够用。五人以上、需要审计和可追溯时，平台的价值才体现出来——它把「规范有没有被执行」从靠自觉变成了靠检查。

**Q11：一个页面调了 8 个接口，spec 要写多长？**

按「一个页面一份 spec」拆，不要按接口拆。8 个接口各写一份，反而看不出调用时序和依赖关系。页面的时序图比接口列表重要：哪个先调、哪个可以并发、哪个失败会阻塞页面。

**Q12：设计稿改了，spec 要跟着改吗？**

要，但只改「交互与验收」那一节。字段和错误码基本不受设计改版影响，而 loading、空态、按钮位置这些会。把这两类内容分开放，改版时只动一处。

**Q13：AI 写出来的东西和我预期的完全不一样，是提示词的问题吗？**

先看 spec 里有没有写清这件事。如果没有，那是 spec 不够；如果写了但 AI 没照做，才是提示词或模型的问题。这个顺序很重要——大部分人第一反应是换提示词，结果在同一个缺口上反复失手。

**Q14：这份 spec 要跟进代码仓库吗？**

要，而且和代码放在同一个分支里。spec 跟着代码走，才能保证「回滚代码的同时回滚约定」。放在外部文档工具里，半年后必然出现两份互相矛盾的事实。

---

## 八、三种方式对比

| 维度 | 纯 Vibe | 模板 + 自查 | 平台化 Spec |
| --- | --- | --- | --- |
| 上手成本 | 零 | 低 | 中 |
| 首次开发速度 | 最快 | 中 | 中 |
| 联调返工 | 高 | 低 | 很低 |
| 异常路径覆盖 | 差 | 好 | 好 |
| 多人协作 | 差 | 中 | 好 |
| 适合规模 | 1 人 / 1 天 | 1–4 人 | 5 人以上 |

分水岭还是那句话：**这个模块会活过两周吗？** 会，就先写 spec。

---

## 附录：交付前最后一页

把这一页打印出来贴在显示器边上，比任何方法论都管用。

```markdown
## 模块：__________    版本：______    日期：______

### 契约
[ ] 每个接口都有请求参数表（位置/类型/必填/约束）
[ ] 每个响应字段都标了单位与空值语义
[ ] 枚举取值列全，前端不再自建映射
[ ] 时间格式与时区明确
[ ] 金额单位明确，且写明展示层如何转换
[ ] 分页以 hasMore 判断，不靠 total

### 异常
[ ] 401 / 403 / 429 分别怎么表现，写清楚了
[ ] 状态机的非法流转有对应错误码
[ ] 防重复提交有方案（禁用 + 幂等键）

### 交互
[ ] loading、空态、失败态、无权限态，四态齐全
[ ] 弱网与超时有兜底
[ ] 移动端考虑单手操作与 375px 宽度

### 交付
[ ] spec 已评审定稿，版本号已更新
[ ] 类型由 api.yaml 生成，没有手写重复类型
[ ] PR 里附了验收结论与例外说明
```

---

## 结语

回头看那次「订单导出」的翻车，我真正缺的不是一个更强的模型，而是一张纸——上面写清楚 `list` 还是 `records`、金额是分还是元、401 该跳哪。

这份模板的价值不在于它多完整，而在于它逼你在写代码之前回答这些问题。当你把这些答案喂给 AI，它就不再猜；当你把它们交给同事，他们也不用再问。

所以下次开新模块前，先花二十分钟填这张表。**省下的，是后面两周的联调。**
