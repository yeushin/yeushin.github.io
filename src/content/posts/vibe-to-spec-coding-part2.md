---
title: "从 Vibe Coding 到 Spec Coding：使用 AI 从零构建一个 Vue3 移动端 H5 项目（下篇）"
description: "在既有规格与设计工件之上逐任务实现 Vue3 H5 代码，完成 Code Review、测试与逐条 AC 验收，并总结完整 Spec Coding 工作流与 Vibe / Spec 的混合用法。"
publishDate: 2026-03-13
tags: ["AI", "前端", "Vue 3", "Spec Coding", "工程化"]
---

> **这是一篇技术学习记录，不是官方文档。**
>
> 本篇为**下篇**，承接[上篇](/blog/vibe-to-spec-coding-part1/)已经定稿的 Spec、Plan、Tasks 与
> Agent Skills，进入代码实现、Code Review、测试与逐条 AC 验收，最后总结完整工作流。
>
> **前置声明（请务必先读）**
>
> 1. 文中所有命令与结果，凡标注「已执行」的，都是我在本机实际运行过的；未运行的（真机、E2E、真实后端）
>    一律显式标注「未执行」，并给出复现命令。**我不会用推测冒充结论。**
> 2. 示例项目 `h5-coupon-campaign` 是教学演示项目，**没有真实后端**，接口由 Mock 提供；
>    Mock 字段与接口契约一致，但不代表后端已确认。
> 3. 文中出现的「我」的判断与踩坑，都是学习过程中的真实记录，包含我做错后被修正的部分。
> 4. 代码块里出现路径时，均为项目内真实存在的路径。
> 5. 第 9~12、15 章的规格与规范文档全文已在上篇给出，本篇不再重复。

---

## 目录

| 章节 | 内容 |
| --- | --- |
| 13 | 第五阶段：Vue3 H5 代码实现 |
| 14 | 第六阶段：Code Review 与测试 |
| 15 | 第七阶段：Acceptance 验收 |
| 16 | 完整 Spec Coding 工作流总结 |
| 17 | Vibe Coding 与 Spec Coding 如何结合 |
| 18 | 个人学习总结与思考 |

---

## 13. 第五阶段：Vue3 H5 代码实现

### 13.1 阶段目标

严格按 `tasks.md` 的顺序逐任务实现，每完成一个任务就运行一次验证命令，不允许"最后一起补测试"。

### 13.2 给 AI 的 Prompt（可直接复制）

```text
你现在开始按 tasks.md 实现代码。请遵守以下工作纪律：

【每轮只做一个任务】
先读取 specs/001-coupon-campaign/tasks.md，找到当前未完成的第一个任务，读取它的 9 个字段。
在动手前先告诉我：任务 ID、目标、涉及文件、依赖是否已满足。得到我确认后再写代码。

【必须遵守的项目宪法】
- 先完整阅读 AGENTS.md，其中的红线（不得修改 specs/、不得新增依赖、写接口不重试等）优先于本消息。
- 目录、命名、枚举值、错误码、金额单位全部以 types/enum.ts 与 shared/types/api.types.ts 为准，
  禁止在业务代码中另起同义命名。

【实现要求】
- 严格按 plan.md 的分层与依赖方向落文件：pages → components/composables → services → shared → types。
- 完成后端到端写完整实现，不要用「此处省略」「同上一文件」之类的占位。
- 每个任务完成后运行该任务的"验证命令"，并把真实输出贴给我。
- 若发现 Plan 与实际不符，或者 Spec 有错，立即停止并在回复中列出冲突，不得自行修改 specs/ 或 plan.md。

【代码风格】
- TypeScript strict；禁止 any、非空断言、console（warn/error 除外）、debugger。
- Vue 组件使用 <script setup lang="ts">，命名与文件名一致（PascalCase）。
- 所有业务文案集中在组件/页面层，composable 与 service 不持有文案。

【输出】
先贴改动文件清单与关键代码，再贴验证命令的真实输出。
```

### 13.3 AI 应该先读哪些文档

每个任务开工前必读：`AGENTS.md`、`tasks.md` 中该任务的字段、`plan.md` 相关章节、
`types/enum.ts` 与 `shared/types/api.types.ts`。视任务需要读 `spec.md` 的 AC。

### 13.4 逐任务执行结果

以下结果来自真实执行，未执行的项已标注。

| 任务 | 产物 | 验证 | 状态 |
| --- | --- | --- | --- |
| T-001 | `package.json` 等工程配置 | `npm install` 成功（362 packages） | ✅ 已完成 |
| T-002 | `tsconfig.json` / `tsconfig.node.json` / `eslint.config.js` | `npm run type-check`、`npm run lint` | ✅ 已完成 |
| T-003 | `app/`、`assets/styles/`、`router/`、`shared/utils/` | 目录结构 + 构建通过 | ✅ 已完成 |
| T-004 | `variables.scss`、`safe-area.scss`、`index.html` viewport | 构建 + dev server 200 | ✅ 已完成 |
| T-005 | `types/enum.ts`、`types/global.d.ts`、`shared/types/api.types.ts` | `enum.spec.ts`、`http.spec.ts` | ✅ 已完成 |
| T-006 | `shared/services/http.ts` | `http.spec.ts` 通过 | ✅ 已完成 |
| T-007 | `shared/composables/useRequest.ts` | `useRequest.spec.ts` 通过 | ✅ 已完成 |
| T-008 | `mock/`（三个文件） | 生产产物 grep 无 Mock 数据 | ✅ 已完成 |
| T-009 | `campaign.service.ts` 活动详情 | type-check 通过 | ✅ 已完成 |
| T-010 | 券列表 / 领券 / 会话接口 + Mock 行为 | 集成测试通过 | ✅ 已完成 |
| T-011 | `shared/stores/user.ts` | type-check / lint 通过 | ✅ 已完成 |
| T-012 | `components/` 五个通用组件 | `AppButton.spec.ts` 通过 | ✅ 已完成 |
| T-013 | `pages/` 与 `features/campaign/components/CampaignContentView.vue` | type-check / lint | ✅ 已完成 |
| T-014 | `CouponList.vue`、`CouponCard.vue` | `CouponCard.spec.ts` 通过 | ✅ 已完成 |
| T-015 | `useCouponClaim.ts` | `useCouponClaim.spec.ts` 通过 | ✅ 已完成 |
| T-016 | 异常分支与局部重试 | 集成测试 + 组件测试 | ✅ 已完成 |
| T-017 | 安全区 / `--vvh` / 滚动锁 / UA | 代码就绪，真机未验证 | ⚠️ 部分完成 |
| T-018 | `tests/unit/*` | `npm run test` 通过 | ✅ 已完成 |
| T-019 | `tests/integration/*` | 52 用例全绿 | ✅ 已完成 |
| T-020 | `tests/e2e/campaign.spec.ts` | **未执行**（浏览器下载未完成） | ⚠️ 代码就绪 |
| T-021 | 生产构建与验收 | `npm run build` 成功；acceptance.md | ✅ 已完成 |

### 13.5 关键实现一：应用装配 `app/main.ts`

~~~typescript
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from '@/app/App.vue'
import { router } from '@/router'
import { setTokenProvider } from '@/shared/services/http'
import { useUserStore } from '@/shared/stores/user'
import '@/assets/styles/reset.scss'

// T-001 / T-003：应用装配。业务代码从这里进入，不要在组件内重复初始化。
const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

// http 层通过 provider 取 token，避免 shared 层反向依赖 store
const userStore = useUserStore(pinia)
setTokenProvider(() => userStore.token)

app.mount('#app')
~~~

装配顺序有讲究：**必须先 `createPinia()` 并交给 app，再注册 `setTokenProvider`**，
这样首次请求才能拿到 token。路由在 Pinia 之前 `use()`。

### 13.6 关键实现二：HTTP 层 `shared/services/http.ts`

这是整个项目最重要的一个文件，因为它决定了所有异常能否被正确归一化。

~~~typescript
import axios, { AxiosError, type AxiosInstance, type AxiosRequestConfig } from 'axios'
import type { ApiEnvelope, ApiError, ApiErrorKind } from '@/shared/types/api.types'
import { isApiError } from '@/shared/types/api.types'
import { ApiErrorCode } from '@/types/enum'

// T-006：统一 HTTP 层。
// 职责：注入鉴权头 / 幂等键、解包 ApiEnvelope、把三类异常归一化为 ApiError。
// 业务代码禁止直接使用 fetch 或裸 axios。

export const HTTP_TIMEOUT_MS = 10_000
const RETRYABLE_METHODS = new Set(['get', 'head', 'options'])

export type TokenProvider = () => string | null

let tokenProvider: TokenProvider = () => null

/** 由 app 启动时注入，避免 http 层反向依赖 store。 */
export function setTokenProvider(provider: TokenProvider): void {
  tokenProvider = provider
}

function createUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function createApiError(
  kind: ApiErrorKind,
  code: number,
  message: string,
  httpStatus?: number,
): ApiError {
  const error = new Error(message) as ApiError
  error.name = 'ApiError'
  error.kind = kind
  error.code = code
  error.userMessage = message
  error.httpStatus = httpStatus
  return error
}

/** 把 Axios 的任何异常归一化为 ApiError（AC-009 / AC-010 / EX-01~03）。 */
export function normalizeError(error: unknown): ApiError {
  // 响应拦截器抛出的 ApiError 已是归一化结果，直接透传
  if (isApiError(error)) return error
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError
    if (axiosError.code === 'ECONNABORTED' || /timeout/i.test(axiosError.message)) {
      return createApiError('timeout', -1, '网络异常，请稍后重试', axiosError.response?.status)
    }
    if (!axiosError.response) {
      return createApiError('network', -1, '网络异常，请检查网络后重试')
    }
    const status = axiosError.response.status
    const body = axiosError.response.data as Partial<ApiEnvelope<unknown>> | undefined
    if (body && typeof body.code === 'number') {
      return createApiError('business', body.code, body.message || '服务异常', status)
    }
    const kind: ApiErrorKind = status === 401 ? 'business' : 'http'
    return createApiError(kind, status, `服务异常（${status}）`, status)
  }
  if (error instanceof Error) {
    return createApiError('network', -1, error.message)
  }
  return createApiError('network', -1, '网络异常，请检查网络后重试')
}

const instance: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  timeout: HTTP_TIMEOUT_MS,
  headers: { 'Content-Type': 'application/json' },
})

/**
 * 仅用于测试替换 adapter（业务代码禁止直接使用）。
 * 生产与测试都通过 request() 访问。
 */
export const httpClient: AxiosInstance = instance

instance.interceptors.request.use((config) => {
  const token = tokenProvider()
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }
  // 写接口注入幂等键（BR-06 / PC-02）。幂等最终由服务端保证，前端只负责携带。
  const method = (config.method || 'get').toLowerCase()
  if (method !== 'get' && !config.headers.get('Idempotency-Key')) {
    config.headers.set('Idempotency-Key', createUUID())
  }
  return config
})

instance.interceptors.response.use(
  (response) => {
    const body = response.data as ApiEnvelope<unknown> | undefined
    if (body && typeof body.code === 'number') {
      if (body.code === ApiErrorCode.Success) {
        response.data = body.data
        return response
      }
      // 业务错误：保留 code，交由调用方映射
      throw createApiError('business', body.code, body.message || '操作失败', response.status)
    }
    return response
  },
  (error: unknown) => Promise.reject(normalizeError(error)),
)

export interface RequestOptions {
  /** 覆盖默认超时（毫秒） */
  timeout?: number
  /** 显式指定幂等键（默认自动生成） */
  idempotencyKey?: string
  /** 禁用重试 */
  noRetry?: boolean
}

/**
 * 统一请求入口。
 * - 读接口（GET/HEAD/OPTIONS）在网络/超时时自动重试 1 次
 * - 写接口绝不自动重试（ADR-05，防重复扣券）
 * - 返回值已解包，直接是业务 data
 */
export async function request<T>(config: AxiosRequestConfig, options: RequestOptions = {}): Promise<T> {
  const method = (config.method || 'get').toLowerCase()
  const retryable = RETRYABLE_METHODS.has(method) && !options.noRetry
  const maxAttempts = retryable ? 2 : 1

  let lastError: ApiError | undefined
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      const headers: Record<string, string> = {}
      if (options.idempotencyKey) headers['Idempotency-Key'] = options.idempotencyKey
      const response = await instance.request<T>({
        ...config,
        timeout: options.timeout ?? HTTP_TIMEOUT_MS,
        headers,
      })
      return response.data
    } catch (error) {
      lastError = normalizeError(error)
      const retryableError = lastError.kind === 'network' || lastError.kind === 'timeout'
      if (!retryable || !retryableError || attempt === maxAttempts - 1) {
        throw lastError
      }
    }
  }
  throw lastError ?? createApiError('network', -1, '网络异常，请检查网络后重试')
}
~~~

三个值得单独拎出来的设计：

1. **`normalizeError` 开头必须 `if (isApiError(error)) return error`**。
   响应拦截器已经把业务错误转成了 `ApiError`，如果这里不加判断，`request` 的 catch 会把它
   降级成 `network / -1`，所有业务错误码全部丢失。这是我实现过程中真实踩到的 bug。
2. **写接口不重试，读接口才重试**。GET/HEAD/OPTIONS 在网络/超时下重试 1 次；POST/PUT/DELETE
   绝不重试，避免重复扣券。
3. **非 GET 请求自动注入 `Idempotency-Key`**，UUID 在拦截器里生成，业务代码不用管。

### 13.7 关键实现三：领取状态机 `features/campaign/composables/useCouponClaim.ts`

领取是业务上最危险的动作（可能重复扣券），所以把它做成独立 composable 并配 20 多个测试用例。

~~~typescript
import { computed, onScopeDispose, ref, type Ref } from 'vue'
import { ApiErrorCode, type ClaimFailureReason } from '@/types/enum'
import { isApiError } from '@/shared/types/api.types'
import type { ClaimCouponResult } from '@/features/campaign/types/campaign.types'
import { campaignService } from '@/features/campaign/services/campaign.service'

/**
 * T-015：领取流程（本系列最核心的一段）。
 *
 * 三条铁律：
 * 1. 前端防重复只是 UX 保护，幂等与库存校验的最终责任在服务端（BR-06 / AGENTS.md 第 4 节第 8 条）。
 * 2. 写接口不自动重试、请求不 abort（ADR-03 / ADR-05）。
 * 3. 前端不本地记账：券状态一律以服务端返回为准（PC-03 / AC-012）。
 */

/** 请求超时看门狗：HTTP 层 10s 超时 + 500ms 缓冲 */
export const CLAIM_WATCHDOG_MS = 10_500

const BUSINESS_STATE_CODES: ReadonlySet<number> = new Set<number>([
  ApiErrorCode.SoldOut,
  ApiErrorCode.LimitReached,
  ApiErrorCode.CouponInvalid,
])

/** 把任意异常归一化为四类用户可理解的失败原因（plan.md 第 5 节映射表）。 */
export function resolveFailureReason(error: unknown): ClaimFailureReason {
  if (!isApiError(error)) return 'NETWORK'
  switch (error.kind) {
    case 'timeout':
      return 'TIMEOUT'
    case 'network':
    case 'http':
      return 'NETWORK'
    case 'business':
      if (error.code === ApiErrorCode.Unauthorized) return 'UNAUTHORIZED'
      if (BUSINESS_STATE_CODES.has(error.code)) return 'BUSINESS'
      // 50000 / 42201 / 42901 等：按「网络异常 + 重试」处理
      return 'NETWORK'
    default:
      return 'NETWORK'
  }
}

export function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export interface UseCouponClaimOptions {
  onSuccess?: (result: ClaimCouponResult) => void
  onFailure?: (reason: ClaimFailureReason, couponId: string, code?: number) => void
  /** 40101：登录失效 */
  onUnauthorized?: () => void
  /** 40901 / 40902 / 40903：服务端券状态可能已变化，需要重新拉取列表 */
  onBusinessStateChange?: (couponId: string) => void
  /** 看门狗已判定超时后请求才返回：只用于刷新列表，不本地记账 */
  onLateResult?: (couponId: string) => void
}

export interface UseCouponClaimReturn {
  claimingIds: Ref<string[]>
  loading: Ref<boolean>
  failureReason: Ref<ClaimFailureReason | null>
  lastResult: Ref<ClaimCouponResult | null>
  claim: (couponId: string) => Promise<void>
  isPending: (couponId: string) => boolean
  clearResult: () => void
}

export function useCouponClaim(options: UseCouponClaimOptions = {}): UseCouponClaimReturn {
  const claimingIds = ref<string[]>([])
  const failureReason = ref<ClaimFailureReason | null>(null)
  const lastResult = ref<ClaimCouponResult | null>(null)

  /** 已因超时被判定失败的幂等键：其迟到结果只触发刷新，不更新本地状态 */
  const timedOutKeys = new Set<string>()
  const timers = new Map<string, ReturnType<typeof setTimeout>>()

  const loading = computed<boolean>(() => claimingIds.value.length > 0)

  function isPending(couponId: string): boolean {
    return claimingIds.value.includes(couponId)
  }

  function finish(couponId: string): void {
    claimingIds.value = claimingIds.value.filter((id) => id !== couponId)
    const timer = timers.get(couponId)
    if (timer !== undefined) {
      clearTimeout(timer)
      timers.delete(couponId)
    }
  }

  async function claim(couponId: string): Promise<void> {
    // 防重复点击：同一张券在 PENDING 期间直接忽略（UX 层保护，不等于服务端幂等）
    if (isPending(couponId)) return

    const idempotencyKey = createIdempotencyKey()
    claimingIds.value = [...claimingIds.value, couponId]
    failureReason.value = null

    const timer = setTimeout(() => {
      // PC-03：PENDING 超过 10s 判定为 TIMEOUT，释放按钮锁，前端不改动券状态
      timedOutKeys.add(idempotencyKey)
      failureReason.value = 'TIMEOUT'
      options.onFailure?.('TIMEOUT', couponId)
      finish(couponId)
    }, CLAIM_WATCHDOG_MS)
    timers.set(couponId, timer)

    try {
      const result = await campaignService.claimCoupon(couponId, idempotencyKey)
      if (timedOutKeys.has(idempotencyKey)) {
        // 服务端实际成功，但客户端已提示超时：以服务端为准，仅刷新列表
        options.onLateResult?.(couponId)
        return
      }
      lastResult.value = result
      options.onSuccess?.(result)
    } catch (error) {
      if (timedOutKeys.has(idempotencyKey)) return
      const reason = resolveFailureReason(error)
      failureReason.value = reason
      const code = isApiError(error) ? error.code : undefined
      if (reason === 'UNAUTHORIZED') {
        options.onUnauthorized?.()
      } else if (reason === 'BUSINESS') {
        options.onBusinessStateChange?.(couponId)
      }
      options.onFailure?.(reason, couponId, code)
    } finally {
      finish(couponId)
    }
  }

  function clearResult(): void {
    lastResult.value = null
    failureReason.value = null
  }

  onScopeDispose(() => {
    for (const timer of timers.values()) clearTimeout(timer)
    timers.clear()
    timedOutKeys.clear()
  })

  return { claimingIds, loading, failureReason, lastResult, claim, isPending, clearResult }
}
~~~

三条关键约定：

- **防重复提交 ≠ 幂等**。前端在 `PENDING` 期间禁用按钮并加请求锁，只是"防手抖"；真正的幂等
  由服务端 `Idempotency-Key` + 服务端去重保证。这两者必须在文档里分开说，否则会给人
  "前端已经防住了" 的错觉。
- **看门狗 10.5s**（`CLAIM_WATCHDOG_MS = 10_500`）比 HTTP 超时 10s 略长。超时后既不重试也不
  abort，而是标记 `FAILED(TIMEOUT)`，把"结果未知"和"网络异常"区分开。
- **`onScopeDispose` 清理定时器**。否则页面销毁后看门狗仍会触发回调，造成内存泄漏和脏状态。

### 13.8 关键实现四：Service 层 `features/campaign/services/campaign.service.ts`

~~~typescript
import { request } from '@/shared/services/http'
import { createMockCampaignService } from '@/mock/campaign.mock'
import type {
  Campaign,
  ClaimCouponResult,
  Coupon,
  MyCoupon,
  Session,
} from '@/features/campaign/types/campaign.types'

/**
 * T-009 / T-010：活动域 Service 抽象。
 * 业务层只依赖这个接口，不关心底层是 Mock 还是 HTTP（T-008 分离要求）。
 */
export interface CampaignService {
  getCampaign(id: string): Promise<Campaign>
  getCoupons(campaignId: string): Promise<Coupon[]>
  claimCoupon(couponId: string, idempotencyKey?: string): Promise<ClaimCouponResult>
  getMyCoupons(): Promise<MyCoupon[]>
  getSession(): Promise<Session>
}

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

function createHttpCampaignService(): CampaignService {
  return {
    getCampaign: (id: string) =>
      request<Campaign>({ url: `/campaigns/${encodeURIComponent(id)}`, method: 'get' }),

    getCoupons: (campaignId: string) =>
      request<Coupon[]>({
        url: `/campaigns/${encodeURIComponent(campaignId)}/coupons`,
        method: 'get',
      }),

    claimCoupon: (couponId: string, idempotencyKey?: string) =>
      request<ClaimCouponResult>(
        { url: `/coupons/${encodeURIComponent(couponId)}/claim`, method: 'post', data: {} },
        { idempotencyKey },
      ),

    getMyCoupons: () => request<MyCoupon[]>({ url: '/users/me/coupons', method: 'get' }),

    getSession: () => request<Session>({ url: '/auth/session', method: 'get' }),
  }
}

export function getCampaignService(): CampaignService {
  return USE_MOCK ? createMockCampaignService() : createHttpCampaignService()
}

/** 默认实例：页面与 composable 直接使用。 */
export const campaignService: CampaignService = getCampaignService()
~~~

用「接口 + 工厂 + 单例」的结构，让 Mock 与 Http 实现同接口，切换只由一个环境变量决定：

```ts
export const campaignService: CampaignService = USE_MOCK ? mockCampaignService : httpCampaignService
```

### 13.9 关键实现五：券卡片 `features/campaign/components/CouponCard.vue`

~~~vue
<script setup lang="ts">
// T-014：优惠券卡片。展示层只读 coupon，点击领取抛给父级。
import { computed } from 'vue'
import { CouponStatus, resolveCouponStatus, type CouponStatus as CouponStatusType } from '@/types/enum'
import { centsToYuan, formatThreshold, formatDateTime } from '@/shared/utils/format'
import type { Coupon } from '@/features/campaign/types/campaign.types'

const props = withDefaults(
  defineProps<{
    coupon: Coupon
    claiming?: boolean
    /** 服务端返回多个状态标记时，用于计算展示优先级（AC-007） */
    statuses?: CouponStatusType[]
  }>(),
  { claiming: false, statuses: undefined },
)

const emit = defineEmits<{ claim: [couponId: string] }>()

const displayStatus = computed<CouponStatusType>(() =>
  props.statuses && props.statuses.length > 0
    ? resolveCouponStatus(props.statuses)
    : props.coupon.status,
)

const amountText = computed(() => centsToYuan(props.coupon.amountInCents))
const thresholdText = computed(() => formatThreshold(props.coupon.thresholdInCents))
const validityText = computed(
  () => `${formatDateTime(props.coupon.validityStart)} 至 ${formatDateTime(props.coupon.validityEnd)}`,
)

const statusClass = computed<string>(() => {
  switch (displayStatus.value) {
    case CouponStatus.AVAILABLE:
      return 'is-available'
    case CouponStatus.CLAIMED:
      return 'is-claimed'
    case CouponStatus.SOLD_OUT:
      return 'is-sold-out'
    case CouponStatus.EXPIRED:
      return 'is-expired'
    case CouponStatus.DISABLED:
      return 'is-disabled'
    default:
      return 'is-unknown'
  }
})

const action = computed<{ label: string; disabled: boolean }>(() => {
  switch (displayStatus.value) {
    case CouponStatus.AVAILABLE:
      return { label: '立即领取', disabled: false }
    case CouponStatus.CLAIMED:
      return { label: '已领取', disabled: true }
    case CouponStatus.SOLD_OUT:
      return { label: '已抢光', disabled: true }
    case CouponStatus.EXPIRED:
      return { label: '已过期', disabled: true }
    case CouponStatus.DISABLED:
      return { label: '已失效', disabled: true }
    default:
      return { label: '已结束', disabled: true }
  }
})

function handleClaim(): void {
  if (action.value.disabled || props.claiming) return
  emit('claim', props.coupon.id)
}
</script>

<template>
  <div
    class="coupon-card"
    :class="statusClass"
  >
    <div class="coupon-card__amount">
      <span class="coupon-card__currency">¥</span>
      <span class="coupon-card__value">{{ amountText }}</span>
      <span class="coupon-card__threshold">{{ thresholdText }}</span>
    </div>

    <div class="coupon-card__info">
      <p class="coupon-card__title">
        {{ coupon.title }}
      </p>
      <p class="coupon-card__validity">
        {{ validityText }}
      </p>
      <p class="coupon-card__stock">
        剩余 {{ coupon.remainingStock }} 张
      </p>
    </div>

    <div class="coupon-card__action">
      <button
        class="coupon-card__button"
        :class="{ 'is-disabled': action.disabled || claiming }"
        :disabled="action.disabled"
        :aria-busy="claiming || undefined"
        type="button"
        @click="handleClaim"
      >
        {{ claiming ? '领取中' : action.label }}
      </button>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.coupon-card {
  display: flex;
  align-items: center;
  gap: $spacing-md;
  padding: $spacing-lg;
  background: $color-bg-card;
  border-radius: $radius-card;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);

  &.is-sold-out,
  &.is-expired,
  &.is-disabled {
    .coupon-card__value,
    .coupon-card__currency,
    .coupon-card__title {
      color: $color-text-disabled;
    }
  }
}

.coupon-card__amount {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: vw(88);
  color: $color-primary;

  .coupon-card__currency {
    font-size: font-size($font-size-caption);
  }

  .coupon-card__value {
    font-size: vw(30);
    font-weight: 700;
    line-height: 1.1;
  }

  .coupon-card__threshold {
    margin-top: $spacing-xs;
    color: $color-text-sub;
    font-size: font-size($font-size-caption);
  }
}

.coupon-card__info {
  flex: 1;
  min-width: 0;
}

.coupon-card__title {
  margin: 0 0 $spacing-xs;
  font-size: font-size($font-size-body);
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.coupon-card__validity,
.coupon-card__stock {
  margin: 0;
  color: $color-text-sub;
  font-size: font-size($font-size-caption);
  line-height: 1.5;
}

.coupon-card__button {
  min-width: vw(72);
  min-height: vw(36);
  padding: 0 $spacing-md;
  border-radius: vw(18);
  background: $color-primary;
  color: #fff;
  font-size: font-size($font-size-caption);

  &.is-disabled {
    background: #f0f0f0;
    color: $color-text-disabled;
  }
}
</style>
~~~

券卡片是状态展示最密集的地方：五种券状态 × 三种操作结果，全部由 Props 驱动，
**组件自身不做任何状态推断**。这样同一张卡片可以在首页（可领取）和我的券包（只读）复用。

### 13.10 关键实现六：Mock 层 `mock/campaign.mock.ts`

~~~typescript
import type { ApiError } from '@/shared/types/api.types'
import { ActivityStatus, ApiErrorCode, CouponStatus } from '@/types/enum'
import type {
  Campaign,
  ClaimCouponResult,
  Coupon,
  MyCoupon,
  Session,
} from '@/features/campaign/types/campaign.types'
import type { CampaignService } from '@/features/campaign/services/campaign.service'

// T-008：Mock 层。
// 红线：这里的一切字段都以 specs/001-coupon-campaign/api-contract.md 为准，
//       Mock 只用于开发联调，不代表后端契约已确认（RISK-01）。

const DEFAULT_DELAY_MS = 300

let delayMs = DEFAULT_DELAY_MS
/** couponId -> 业务错误码，用于模拟 40901/40902/40101/50000 等 */
const failurePlan = new Map<string, number>()
/** couponId -> 已领取张数（用于限领与“已领取”场景） */
const claimedCount = new Map<string, number>()
/** 是否模拟网络失败 */
let networkFailure = false
/** 幂等键 -> 领取结果：Mock 也实现幂等语义（BR-06） */
const claimResults = new Map<string, ClaimCouponResult>()

function sleep(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, delayMs)
  })
}

function businessError(code: number, message: string): ApiError {
  const error = new Error(message) as ApiError
  error.name = 'ApiError'
  error.kind = 'business'
  error.code = code
  error.userMessage = message
  return error
}

function networkError(): ApiError {
  const error = new Error('网络异常，请检查网络后重试') as ApiError
  error.name = 'ApiError'
  error.kind = 'network'
  error.code = -1
  error.userMessage = '网络异常，请检查网络后重试'
  return error
}

const now = Date.now()
const day = 24 * 60 * 60 * 1000

const campaigns: Campaign[] = [
  {
    id: 'campaign_5001',
    title: '年末优惠券专场',
    subtitle: '全场通用，先到先得',
    activityStatus: ActivityStatus.ACTIVE,
    startTime: now - day,
    endTime: now + 3 * day,
    rules: '1. 每个用户每张券限领 1 张；2. 券自领取后 7 天内有效；3. 本活动最终解释权归平台所有。',
    totalCouponCount: 6,
  },
  {
    id: 'campaign_5002',
    title: '新年第一促',
    subtitle: '敬请期待',
    activityStatus: ActivityStatus.NOT_STARTED,
    startTime: now + day,
    endTime: now + 4 * day,
    rules: '活动尚未开始。',
    totalCouponCount: 2,
  },
  {
    id: 'campaign_5003',
    title: '双十一返场',
    subtitle: '活动已结束',
    activityStatus: ActivityStatus.ENDED,
    startTime: now - 10 * day,
    endTime: now - day,
    rules: '活动已结束。',
    totalCouponCount: 2,
  },
]

const coupons: Coupon[] = [
  {
    id: 'coupon_5001',
    campaignId: 'campaign_5001',
    title: '50 元无门槛券',
    amountInCents: 5000,
    thresholdInCents: 0,
    validityStart: now - day,
    validityEnd: now + 7 * day,
    status: CouponStatus.AVAILABLE,
    claimLimit: 1,
    totalStock: 1000,
    remainingStock: 1000,
  },
  {
    id: 'coupon_5002',
    campaignId: 'campaign_5001',
    title: '100 元满减券',
    amountInCents: 10000,
    thresholdInCents: 30000,
    validityStart: now - day,
    validityEnd: now + 7 * day,
    status: CouponStatus.AVAILABLE,
    claimLimit: 2,
    totalStock: 500,
    remainingStock: 500,
  },
  {
    id: 'coupon_5003',
    campaignId: 'campaign_5001',
    title: '30 元满减券',
    amountInCents: 3000,
    thresholdInCents: 10000,
    validityStart: now - day,
    validityEnd: now + 7 * day,
    status: CouponStatus.CLAIMED,
    claimLimit: 1,
    totalStock: 800,
    remainingStock: 799,
  },
  {
    id: 'coupon_5004',
    campaignId: 'campaign_5001',
    title: '20 元秒杀券',
    amountInCents: 2000,
    thresholdInCents: 5000,
    validityStart: now - day,
    validityEnd: now + 7 * day,
    status: CouponStatus.SOLD_OUT,
    claimLimit: 1,
    totalStock: 100,
    remainingStock: 0,
  },
  {
    id: 'coupon_5005',
    campaignId: 'campaign_5001',
    title: '10 元过期券',
    amountInCents: 1000,
    thresholdInCents: 0,
    validityStart: now - 20 * day,
    validityEnd: now - 10 * day,
    status: CouponStatus.EXPIRED,
    claimLimit: 1,
    totalStock: 100,
    remainingStock: 100,
  },
  {
    id: 'coupon_5006',
    campaignId: 'campaign_5001',
    title: '5 元下架券',
    amountInCents: 500,
    thresholdInCents: 0,
    validityStart: now - day,
    validityEnd: now + 7 * day,
    status: CouponStatus.DISABLED,
    claimLimit: 1,
    totalStock: 100,
    remainingStock: 100,
  },
  {
    id: 'coupon_5007',
    campaignId: 'campaign_5002',
    title: '新年 20 元券',
    amountInCents: 2000,
    thresholdInCents: 0,
    validityStart: now + day,
    validityEnd: now + 8 * day,
    status: CouponStatus.AVAILABLE,
    claimLimit: 1,
    totalStock: 200,
    remainingStock: 200,
  },
  {
    id: 'coupon_5008',
    campaignId: 'campaign_5003',
    title: '返场 15 元券',
    amountInCents: 1500,
    thresholdInCents: 8000,
    validityStart: now - 10 * day,
    validityEnd: now - day,
    status: CouponStatus.CLAIMED,
    claimLimit: 1,
    totalStock: 300,
    remainingStock: 299,
  },
]

const myCoupons: MyCoupon[] = [
  {
    id: 'my_9001',
    couponId: 'coupon_5003',
    title: '30 元满减券',
    amountInCents: 3000,
    thresholdInCents: 10000,
    status: CouponStatus.CLAIMED,
    claimedAt: now - 2 * day,
    validityEnd: now + 5 * day,
  },
]

/** 初始快照，供 reset 还原（领取会修改库存与状态） */
const initialCoupons: Coupon[] = coupons.map((item) => ({ ...item }))
const initialMyCoupons: MyCoupon[] = myCoupons.map((item) => ({ ...item }))

export interface MockControl {
  setDelay: (ms: number) => void
  injectFailure: (couponId: string, code: number) => void
  clearFailure: (couponId: string) => void
  setNetworkFailure: (enabled: boolean) => void
  reset: () => void
}

/** 全局 Mock 控制器：开发联调时用来注入延迟/失败（T-008）。 */
export const mockControl = createMockControl()

export function createMockCampaignService(): CampaignService {
  function guard(): void {
    if (networkFailure) throw networkError()
  }

  function findCoupon(couponId: string): Coupon {
    const coupon = coupons.find((item) => item.id === couponId)
    if (!coupon) throw businessError(ApiErrorCode.CouponInvalid, '券不存在或已失效')
    return coupon
  }

  return {
    async getCampaign(id: string): Promise<Campaign> {
      await sleep()
      guard()
      const campaign = campaigns.find((item) => item.id === id)
      if (!campaign) throw businessError(ApiErrorCode.ServerError, '活动不存在')
      return { ...campaign }
    },

    async getCoupons(campaignId: string): Promise<Coupon[]> {
      await sleep()
      guard()
      return coupons.filter((item) => item.campaignId === campaignId).map((item) => ({ ...item }))
    },

    async claimCoupon(couponId: string, idempotencyKey?: string): Promise<ClaimCouponResult> {
      await sleep()
      guard()
      // 幂等：同一幂等键重复提交直接返回首次结果，不重复扣库存
      if (idempotencyKey) {
        const cached = claimResults.get(idempotencyKey)
        if (cached && cached.couponId === couponId) return { ...cached }
      }
      const injected = failurePlan.get(couponId)
      if (injected !== undefined) {
        const message =
          injected === ApiErrorCode.SoldOut
            ? '已抢光'
            : injected === ApiErrorCode.LimitReached
              ? '已达限领'
              : injected === ApiErrorCode.Unauthorized
                ? '登录已失效'
                : '服务异常，请稍后重试'
        throw businessError(injected, message)
      }
      const coupon = findCoupon(couponId)
      // 先按「已领数量 vs 限领」判定，保证重复领取同一张限领 1 张的券返回 40902（AC-011）
      const owned = claimedCount.get(couponId) ?? 0
      if (owned >= coupon.claimLimit) {
        throw businessError(ApiErrorCode.LimitReached, '已达限领')
      }
      if (coupon.status !== CouponStatus.AVAILABLE) {
        throw businessError(ApiErrorCode.CouponInvalid, '券已失效')
      }
      if (coupon.remainingStock <= 0) {
        throw businessError(ApiErrorCode.SoldOut, '已抢光')
      }
      claimedCount.set(couponId, owned + 1)
      coupon.remainingStock -= 1
      coupon.status = CouponStatus.CLAIMED
      const result: ClaimCouponResult = {
        couponId,
        status: CouponStatus.CLAIMED,
        claimedAt: Date.now(),
      }
      if (idempotencyKey) claimResults.set(idempotencyKey, { ...result })
      myCoupons.unshift({
        id: `my_${couponId}`,
        couponId,
        title: coupon.title,
        amountInCents: coupon.amountInCents,
        thresholdInCents: coupon.thresholdInCents,
        status: CouponStatus.CLAIMED,
        claimedAt: result.claimedAt,
        validityEnd: coupon.validityEnd,
      })
      return result
    },

    async getMyCoupons(): Promise<MyCoupon[]> {
      await sleep()
      guard()
      return myCoupons.map((item) => ({ ...item }))
    },

    async getSession(): Promise<Session> {
      await sleep()
      return {
        token: 'mock-token',
        user: { id: 'u_10001', nickname: '微信用户', avatarUrl: '' },
      }
    },
  }
}

export function createMockControl(): MockControl {
  return {
    setDelay(ms: number) {
      delayMs = ms
    },
    injectFailure(couponId: string, code: number) {
      failurePlan.set(couponId, code)
    },
    clearFailure(couponId: string) {
      failurePlan.delete(couponId)
    },
    setNetworkFailure(enabled: boolean) {
      networkFailure = enabled
    },
    reset() {
      delayMs = DEFAULT_DELAY_MS
      failurePlan.clear()
      claimedCount.clear()
      claimResults.clear()
      networkFailure = false
      coupons.splice(0, coupons.length, ...initialCoupons.map((item) => ({ ...item })))
      myCoupons.splice(0, myCoupons.length, ...initialMyCoupons.map((item) => ({ ...item })))
    },
  }
}
~~~

Mock 不是简单的静态数据，它还承担"模拟服务端裁决"的职责：限领、库存、幂等都在这里实现，
这样才能在测试里覆盖 AC-008 / AC-009 / AC-011 / AC-012。

判断顺序很重要，本项目在实现时专门修正过一次：

```text
先判 已达限领（owned >= claimLimit）→ 40902
再判 券状态非 AVAILABLE            → 40903
最后判 库存不足                     → 40901
```

如果按"先看状态再看限领"的顺序，用户领过一次之后状态已变成 `CLAIMED`，第二次点击会返回
`40903 券不可用` 而不是 `40902 已达限领`，与 AC-008 不符。

### 13.11 关键实现七：页面编排层 `CampaignContentView.vue`

~~~vue
<script setup lang="ts">
// T-013 / T-015 / T-016：活动页内容视图（活动首页与活动详情页共用）。
import { computed, ref, watch } from 'vue'
import { PageStatus, ApiErrorCode } from '@/types/enum'
import { useUserStore } from '@/shared/stores/user'
import { useSafeArea } from '@/shared/composables/useSafeArea'
import { useToast } from '@/shared/composables/useToast'
import { lockScroll, unlockScroll } from '@/shared/utils/scrollLock'
import { useCampaign } from '@/features/campaign/composables/useCampaign'
import { useCouponList } from '@/features/campaign/composables/useCouponList'
import { useCouponClaim } from '@/features/campaign/composables/useCouponClaim'
import CampaignHeader from '@/features/campaign/components/CampaignHeader.vue'
import CampaignStatusBanner from '@/features/campaign/components/CampaignStatusBanner.vue'
import CouponList from '@/features/campaign/components/CouponList.vue'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import ErrorState from '@/components/ErrorState.vue'
import AppButton from '@/components/AppButton.vue'

const props = defineProps<{ campaignId: string }>()

const userStore = useUserStore()
const toast = useToast()
const { safeBottom } = useSafeArea()

const {
  campaign,
  pageStatus: campaignStatus,
  error: campaignError,
  loading: campaignLoading,
  countdownText,
  refresh: refreshCampaign,
} = useCampaign(() => props.campaignId)

const {
  coupons,
  pageStatus: listStatus,
  error: listError,
  loading: listLoading,
  refresh: refreshList,
} = useCouponList(() => props.campaignId)

const showRules = ref(false)
const failedCouponId = ref<string | null>(null)

const claim = useCouponClaim({
  onSuccess: () => {
    toast.show('领取成功', 'success')
    failedCouponId.value = null
    void refreshList(true)
  },
  onFailure: (reason, couponId, code) => {
    failedCouponId.value = couponId
    // AC-012：服务端成功但客户端超时，不做本地记账，只提示去「我的优惠券」核实
    if (reason === 'TIMEOUT') {
      toast.show('结果确认中，请在「我的优惠券」查看', 'info')
      return
    }
    const text = code !== undefined ? businessMessage(code) : messageOf(reason)
    toast.show(text, reason === 'BUSINESS' ? 'info' : 'error')
  },
  onUnauthorized: () => {
    userStore.logout()
    userStore.login()
    toast.show('登录已失效，请重新领取', 'error')
  },
  onBusinessStateChange: () => {
    void refreshList(true)
  },
  onLateResult: () => {
    void refreshList(true)
  },
})

const pageStatus = computed<PageStatus>(() => {
  if (campaignLoading.value) return PageStatus.LOADING
  if (campaignError.value) return PageStatus.ERROR
  if (campaignStatus.value === PageStatus.READY && listLoading.value) return PageStatus.LOADING
  if (listError.value) return PageStatus.ERROR
  if (campaignStatus.value === PageStatus.READY && listStatus.value === PageStatus.EMPTY) {
    return PageStatus.EMPTY
  }
  return campaignStatus.value
})

const errorMessage = computed(() => {
  const error = campaignError.value ?? listError.value
  return error ? error.userMessage : '加载失败，请稍后重试'
})

const buttonBottom = computed(() => `${safeBottom.value}px`)

// AC-012：超时是「结果未知」，不是「网络异常」，两者文案与出口不同
const isTimeout = computed(() => claim.failureReason.value === 'TIMEOUT')

function messageOf(reason: string): string {
  if (reason === 'NETWORK') return '网络异常，请检查网络后重试'
  return '领取失败，请稍后重试'
}

async function reload(): Promise<void> {
  await Promise.all([refreshCampaign(), refreshList(true)])
}

watch(
  () => showRules.value,
  (visible) => {
    if (visible) lockScroll()
    else unlockScroll()
  },
)

async function handleClaim(couponId: string): Promise<void> {
  // AC-004：未登录先走登录引导；Mock 环境 login() 立即完成，随后继续领取
  if (!userStore.isLoggedIn) {
    userStore.login()
    toast.show('登录成功', 'success')
  }
  await claim.claim(couponId)
}

async function retryFailed(): Promise<void> {
  const couponId = failedCouponId.value
  if (!couponId) return
  await claim.claim(couponId)
}

function businessMessage(code: number): string {
  if (code === ApiErrorCode.SoldOut) return '已抢光'
  if (code === ApiErrorCode.LimitReached) return '已达限领'
  if (code === ApiErrorCode.CouponInvalid) return '券已失效'
  return '领取失败'
}
</script>

<template>
  <div class="campaign-view">
    <CampaignHeader
      :title="campaign?.title ?? ''"
      :subtitle="campaign?.subtitle ?? ''"
    >
      <RouterLink
        class="campaign-view__my-coupons"
        to="/my-coupons"
      >
        我的优惠券
      </RouterLink>
    </CampaignHeader>

    <CampaignStatusBanner
      v-if="campaign"
      :activity-status="campaign.activityStatus"
      :countdown-text="countdownText"
    />

    <main class="campaign-view__main">
      <LoadingState v-if="pageStatus === PageStatus.LOADING" />
      <ErrorState
        v-else-if="pageStatus === PageStatus.ERROR"
        :message="errorMessage"
        @retry="reload"
      />
      <EmptyState
        v-else-if="pageStatus === PageStatus.EMPTY"
        text="暂无可领取的优惠券"
      />
      <CouponList
        v-else
        :coupons="coupons"
        :claiming-ids="claim.claimingIds.value"
        @claim="handleClaim"
      />
    </main>

    <div
      v-if="isTimeout"
      class="campaign-view__failure campaign-view__failure--timeout"
      role="alert"
    >
      <span>结果确认中，领券请求可能已提交</span>
      <RouterLink
        class="campaign-view__failure-link"
        to="/my-coupons"
      >
        我的优惠券
      </RouterLink>
    </div>

    <div
      v-else-if="failedCouponId"
      class="campaign-view__failure"
      role="alert"
    >
      <span>领取未成功，可重试</span>
      <AppButton
        type="default"
        size="medium"
        @click="retryFailed"
      >
        重试
      </AppButton>
    </div>

    <footer
      class="campaign-view__footer"
      :style="{ paddingBottom: buttonBottom }"
    >
      <AppButton
        type="default"
        block
        @click="showRules = true"
      >
        活动规则
      </AppButton>
    </footer>

    <Transition name="campaign-view__sheet">
      <div
        v-if="showRules"
        class="campaign-view__sheet"
        @click="showRules = false"
      >
        <div
          class="campaign-view__sheet-body"
          @click.stop
        >
          <h2 class="campaign-view__sheet-title">
            活动规则
          </h2>
          <p class="campaign-view__sheet-text">
            {{ campaign?.rules || '暂无规则说明' }}
          </p>
          <AppButton
            block
            @click="showRules = false"
          >
            我知道了
          </AppButton>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style lang="scss" scoped>
@use "@/assets/styles/safe-area.scss" as *;

.campaign-view {
  min-height: 100dvh;
  min-height: var(--vvh, 100vh);
  padding-bottom: vw(80);
}

.campaign-view__my-coupons {
  display: inline-block;
  padding: $spacing-xs $spacing-md;
  border-radius: vw(14);
  background: rgba(255, 255, 255, 0.24);
  color: #fff;
  font-size: font-size($font-size-caption);
}

.campaign-view__main {
  padding: $spacing-lg;
}

.campaign-view__footer {
  position: fixed;
  left: 50%;
  transform: translateX(-50%);
  bottom: 0;
  width: 100%;
  max-width: $page-max-width;
  padding: $spacing-md $spacing-lg;
  background: $color-bg-card;
  border-top: 1px solid $color-border;
  @include safe-area-bottom($spacing-md);
}

.campaign-view__failure {
  position: fixed;
  left: 50%;
  transform: translateX(-50);
  bottom: vw(84);
  display: flex;
  align-items: center;
  gap: $spacing-md;
  max-width: $page-max-width;
  padding: $spacing-sm $spacing-md;
  border-radius: vw(8);
  background: rgba(245, 34, 45, 0.95);
  color: #fff;
  font-size: font-size($font-size-caption);
}

.campaign-view__failure--timeout {
  background: rgba(26, 26, 26, 0.92);
}

.campaign-view__failure-link {
  color: #ffd666;
  font-size: font-size($font-size-caption);
  text-decoration: underline;
}

.campaign-view__sheet {
  position: fixed;
  inset: 0;
  z-index: 900;
  display: flex;
  align-items: flex-end;
  background: $color-mask;
}

.campaign-view__sheet-body {
  width: 100%;
  max-width: $page-max-width;
  margin: 0 auto;
  padding: $spacing-xl $spacing-lg;
  border-radius: vw(16) vw(16) 0 0;
  background: #fff;
  @include safe-area-bottom($spacing-lg);
}

.campaign-view__sheet-title {
  margin: 0 0 $spacing-md;
  font-size: font-size($font-size-title);
}

.campaign-view__sheet-text {
  margin: 0 0 $spacing-lg;
  color: $color-text-sub;
  font-size: font-size($font-size-body);
  line-height: 1.7;
}

.campaign-view__sheet-enter-active,
.campaign-view__sheet-leave-active {
  transition: opacity 0.2s ease;
}

.campaign-view__sheet-enter-from,
.campaign-view__sheet-leave-to {
  opacity: 0;
}
</style>
~~~

首页与活动详情页共用这一层，负责把 `useCampaign` 与 `useCouponClaim` 的状态组合成视图态
（`LOADING` / `READY` / `EMPTY` / `ERROR`），并处理模块级错误（AC-013：活动详情成功但券列表失败
时，框架正常、券区域局部报错）。

### 13.12 这一步最容易踩的坑（真实发生过的）

| 问题 | 现象 | 修复 |
| --- | --- | --- |
| Sass 单位不兼容 | `max($px, vw($px))` 报 `Number calc(...px * 1vw) isn't compatible` | `vw()` 改用插值输出原生 `calc(#{$px} / #{$design-width} * 100vw)` |
| ESLint 找不到 `@typescript-eslint/*` 规则 | flat config 下插件未注册到分段 | 在 ts/vue 分段加 `plugins: { '@typescript-eslint': tseslint.plugin }` |
| `eslint --fix` 改坏 SFC | 多出一个引号导致模板语法错误 | 修完必须重跑 type-check，不能只看 lint |
| TS 报 `action used before assigned` | `CouponCard` 的 computed switch 漏了 `AVAILABLE` 分支 | 补全分支；状态穷举必须完整 |
| `normalizeError` 吞掉业务码 | 所有业务错误变成 `network/-1` | 开头加 `isApiError` 透传 |
| Mock 返回 40903 而非 40902 | 判断顺序错误 | 调整为先限领、再状态、后库存 |
| Vitest 收集到 E2E | Playwright runner 在 Vitest 里报错 | `include` 限定 unit/component/integration |
| 非空断言报错 | `no-non-null-assertion` 拦截测试代码 | 抽 `getRemainingStock()` helper，找不到就 throw |
| npm 安装假成功 | 退出码 0 但没有 `node_modules/.bin` 和 lock | 杀掉挂起进程后全新安装，并确认 registry 可达 |

---

## 14. 第六阶段：Code Review 与测试

### 14.1 阶段目标

用三层手段兜住质量：**工具自动检查 → 自动化测试 → 人工清单走查**。三者不能互相替代。

### 14.2 给 AI 的 Prompt（可直接复制）

```text
请对本项目的未提交改动做一次 Code Review，严格遵守以下要求：

【先读文档】
先读 AGENTS.md 与 specs/001-coupon-campaign/plan.md，了解项目硬约束。

【审查维度】
1. 目录与依赖方向：是否违反 boundaries 四条禁止项（用 npm run lint 验证）。
2. 类型一致性：枚举值、错误码、接口字段是否与 types/enum.ts / shared/types/api.types.ts 完全一致，
   是否存在同义命名或本地重复定义。
3. 状态归属：是否存在前端本地推断服务端状态（尤其领取成功后本地标记已领取）。
4. 幂等与重试：写接口是否不重试、不 abort；Idempotency-Key 是否注入。
5. 异常出口：每个失败分支是否都有可恢复出口，是否有错误码直接暴露给用户。
6. 移动端：安全区、100dvh/--vvh、44x44 热区、滚动锁、图片响应式。
7. 金额：是否全部整数分，是否有浮点运算。
8. 测试覆盖：每条 AC 是否至少被一层测试覆盖，未覆盖的是否显式标注。

【输出格式】
用表格输出：文件 / 行号 / 问题 / 证据（引用具体代码） / 严重级别（阻断/重要/建议） / 修复建议。
只报告有证据的问题，不要写"建议进一步优化"这类空话。若某维度没问题，明确写"未发现问题"。

【禁止】
- 不得修改 specs/ 下任何文件。
- 不得为了通过检查而关闭 ESLint 规则（不允许 eslint-disable 新增）。
- 不得凭猜测报告问题；每条结论必须能指到具体文件或行。
```

### 14.3 工具自动检查（真实输出）

| 命令 | 作用 | 结果 |
| --- | --- | --- |
| `npm run type-check` | `vue-tsc --noEmit`，strict 全量 | ✅ 0 error |
| `npm run lint` | ESLint flat config + boundaries | ✅ 0 error / 0 warning |
| `npm run test` | Vitest | ✅ 8 文件 / 52 用例 |
| `npm run build` | `vue-tsc --noEmit && vite build` | ✅ 144 模块 |
| `npm run check:skills` | 校验 Skill 软链与 frontmatter | ✅ 4 个通过 |
| Mock 产物检查 | `grep -R "coupon_5001\|mockControl\|年末优惠券专场" dist` | ✅ 无匹配 |

### 14.4 测试分层与 AC 映射

| 层级 | 目录 | 覆盖的 AC |
| --- | --- | --- |
| 单元 | `tests/unit/{format,enum,ua,http}.spec.ts` | 金额格式化、状态优先级、UA 判断、错误归一化（支撑 AC-007/009/010） |
| 组件 | `tests/component/{CouponCard,AppButton}.spec.ts` | AC-005/007/016、热区与禁用态 |
| 集成 | `tests/integration/{useRequest,useCouponClaim}.spec.ts` | AC-004/006/008/009/011/012/018、幂等、竞态丢弃 |
| E2E | `tests/e2e/campaign.spec.ts` | 加载活动、完整领取、规则弹层（**未执行**） |

领取逻辑的集成测试示例：

~~~typescript
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { ApiErrorCode, CouponStatus } from '@/types/enum'
import { mockControl } from '@/mock/campaign.mock'
import { campaignService } from '@/features/campaign/services/campaign.service'
import {
  CLAIM_WATCHDOG_MS,
  createIdempotencyKey,
  resolveFailureReason,
  useCouponClaim,
} from '@/features/campaign/composables/useCouponClaim'

/**
 * T-019：领取流程集成测试。
 * 覆盖 AC-009 / AC-010 / AC-011 / AC-012 / AC-013 / AC-014。
 * 用真实 Mock Service（VITE_USE_MOCK=true），通过 mockControl 注入延迟与失败。
 */

const COUPON = 'coupon_5001'

function mountClaim(options: Parameters<typeof useCouponClaim>[0] = {}) {
  const scope = effectScope()
  let api!: ReturnType<typeof useCouponClaim>
  scope.run(() => {
    api = useCouponClaim(options)
  })
  return { scope, api }
}

async function getRemainingStock(couponId: string): Promise<number> {
  const coupon = (await campaignService.getCoupons('campaign_5001')).find(
    (item) => item.id === couponId,
  )
  if (!coupon) throw new Error(`券不存在：${couponId}`)
  return coupon.remainingStock
}

beforeEach(() => {
  mockControl.reset()
  mockControl.setDelay(0)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  mockControl.reset()
})

describe('useCouponClaim · 领取成功', () => {
  it('成功：返回服务端结果，loading 复原，且调用传入幂等键', async () => {
    const spy = vi.spyOn(campaignService, 'claimCoupon')
    const onSuccess = vi.fn()
    const { scope, api } = mountClaim({ onSuccess })

    await api.claim(COUPON)

    expect(api.lastResult.value?.status).toBe(CouponStatus.CLAIMED)
    expect(api.loading.value).toBe(false)
    expect(api.claimingIds.value).toEqual([])
    expect(onSuccess).toHaveBeenCalledTimes(1)
    expect(spy).toHaveBeenCalledTimes(1)
    const key = spy.mock.calls[0][1]
    expect(typeof key).toBe('string')
    expect((key as string).length).toBeGreaterThan(0)

    scope.stop()
  })
})

describe('useCouponClaim · AC-010 防重复点击', () => {
  it('同一张券 PENDING 期间重复调用被忽略，服务端只收到一次请求', async () => {
    const spy = vi.spyOn(campaignService, 'claimCoupon')
    const { scope, api } = mountClaim()

    const first = api.claim(COUPON)
    // 第一次尚未 resolve 时再次点击
    const second = api.claim(COUPON)
    await Promise.all([first, second])

    expect(spy).toHaveBeenCalledTimes(1)
    expect(api.isPending(COUPON)).toBe(false)

    scope.stop()
  })

  it('不同券可以并行领取，互不阻塞', async () => {
    const spy = vi.spyOn(campaignService, 'claimCoupon')
    const { scope, api } = mountClaim()

    await Promise.all([api.claim(COUPON), api.claim('coupon_5002')])

    expect(spy).toHaveBeenCalledTimes(2)
    expect(api.claimingIds.value).toEqual([])

    scope.stop()
  })
})

describe('useCouponClaim · AC-011 已达限领', () => {
  it('coupon_5001 限领 1 张：第二次返回 BUSINESS / 40902，并触发状态刷新回调', async () => {
    const onFailure = vi.fn()
    const onBusinessStateChange = vi.fn()
    const { scope, api } = mountClaim({ onFailure, onBusinessStateChange })

    await api.claim(COUPON)
    expect(api.failureReason.value).toBeNull()

    await api.claim(COUPON)

    expect(api.failureReason.value).toBe('BUSINESS')
    expect(onFailure).toHaveBeenCalledWith('BUSINESS', COUPON, ApiErrorCode.LimitReached)
    expect(onBusinessStateChange).toHaveBeenCalledWith(COUPON)

    scope.stop()
  })
})

describe('useCouponClaim · AC-012 请求超时', () => {
  it('PENDING 超过看门狗阈值：判定 TIMEOUT，释放按钮锁，不本地改券状态', async () => {
    vi.useFakeTimers()
    mockControl.setDelay(60_000)
    const onFailure = vi.fn()
    const { scope, api } = mountClaim({ onFailure })

    const pending = api.claim(COUPON)
    await vi.advanceTimersByTimeAsync(CLAIM_WATCHDOG_MS)

    expect(api.failureReason.value).toBe('TIMEOUT')
    expect(api.loading.value).toBe(false)
    expect(api.claimingIds.value).toEqual([])
    expect(onFailure).toHaveBeenCalledWith('TIMEOUT', COUPON)
    // 关键：前端不本地记账，lastResult 仍为空
    expect(api.lastResult.value).toBeNull()

    await vi.advanceTimersByTimeAsync(60_000)
    await pending
    scope.stop()
  })

  it('看门狗已判定超时后请求才返回成功：只回调 onLateResult，不更新本地状态', async () => {
    vi.useFakeTimers()
    mockControl.setDelay(60_000)
    const onLateResult = vi.fn()
    const onSuccess = vi.fn()
    const { scope, api } = mountClaim({ onLateResult, onSuccess })

    const pending = api.claim(COUPON)
    await vi.advanceTimersByTimeAsync(CLAIM_WATCHDOG_MS)
    await vi.advanceTimersByTimeAsync(60_000)
    await pending

    expect(onLateResult).toHaveBeenCalledWith(COUPON)
    expect(onSuccess).not.toHaveBeenCalled()
    expect(api.lastResult.value).toBeNull()

    scope.stop()
  })
})

describe('useCouponClaim · AC-009 网络异常', () => {
  it('网络失败归一化为 NETWORK，提示可重试', async () => {
    mockControl.setNetworkFailure(true)
    const onFailure = vi.fn()
    const { scope, api } = mountClaim({ onFailure })

    await api.claim(COUPON)

    expect(api.failureReason.value).toBe('NETWORK')
    expect(onFailure).toHaveBeenCalledWith('NETWORK', COUPON, expect.any(Number))

    scope.stop()
  })
})

describe('useCouponClaim · AC-013 登录失效', () => {
  it('40101 归一化为 UNAUTHORIZED，并触发登录回调', async () => {
    mockControl.injectFailure(COUPON, ApiErrorCode.Unauthorized)
    const onUnauthorized = vi.fn()
    const onFailure = vi.fn()
    const { scope, api } = mountClaim({ onUnauthorized, onFailure })

    await api.claim(COUPON)

    expect(api.failureReason.value).toBe('UNAUTHORIZED')
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
    expect(onFailure).toHaveBeenCalledWith('UNAUTHORIZED', COUPON, ApiErrorCode.Unauthorized)

    scope.stop()
  })
})

describe('resolveFailureReason 归一化', () => {
  it('把四类错误映射为固定枚举', () => {
    const business = (code: number, kind: 'business' | 'timeout' | 'network' | 'http') => {
      const error = new Error('x') as Error & { kind: string; code: number }
      error.kind = kind
      error.code = code
      return error
    }

    expect(resolveFailureReason(business(ApiErrorCode.SoldOut, 'business'))).toBe('BUSINESS')
    expect(resolveFailureReason(business(ApiErrorCode.Unauthorized, 'business'))).toBe('UNAUTHORIZED')
    expect(resolveFailureReason(business(ApiErrorCode.ServerError, 'business'))).toBe('NETWORK')
    expect(resolveFailureReason(business(0, 'timeout'))).toBe('TIMEOUT')
    expect(resolveFailureReason(business(0, 'network'))).toBe('NETWORK')
    expect(resolveFailureReason(new Error('not api error'))).toBe('NETWORK')
  })
})

describe('幂等键', () => {
  it('createIdempotencyKey 每次生成不同的非空字符串', () => {
    const a = createIdempotencyKey()
    const b = createIdempotencyKey()
    expect(a).not.toBe(b)
    expect(a.length).toBeGreaterThan(0)
  })

  it('Mock Service 对同一幂等键返回首次结果，不重复扣库存（BR-06）', async () => {
    const key = createIdempotencyKey()
    const before = await getRemainingStock(COUPON)

    await campaignService.claimCoupon(COUPON, key)
    const afterFirst = await getRemainingStock(COUPON)

    // 同一幂等键重复提交
    await campaignService.claimCoupon(COUPON, key)
    const afterSecond = await getRemainingStock(COUPON)

    expect(afterFirst).toBe(before - 1)
    expect(afterSecond).toBe(before - 1)
  })
})
~~~

### 14.5 人工走查清单（来自 `mobile-h5-review` Skill）

工具查不出来的，只能人工看：

- [ ] 安全区：底部按钮在 iPhone Home Indicator 之上，未被遮挡
- [ ] `100dvh` 与 `--vvh` 兜底是否都生效（iOS Safari 地址栏收缩时布局不跳）
- [ ] 键盘弹起时输入框不被遮挡（本项目无输入框，但作为清单保留）
- [ ] 滚动锁：弹层打开时背景不跟随滚动，关闭后滚动位置正确恢复
- [ ] 44×44 热区：按钮可点区域不小于 44×44
- [ ] 字号下限：`max(px, vw)` 在小屏不低于 12px
- [ ] 图片与券卡片宽度自适应，不出现固定 px 导致的错位
- [ ] 微信内返回行为符合预期（不残留历史记录导致"返回死循环"）

> 这份清单在本次整合时**逐项核对过代码**，安全区 mixin、`--vvh`、滚动锁、热区均已实现；
> 但真机效果属于未验证项，第 15 节如实标注。

### 14.6 Review 中发现并修复的问题（真实记录）

| 严重级别 | 问题 | 修复 |
| --- | --- | --- |
| 重要 | 客户端超时与普通网络异常共用「网络异常」文案，违反 AC-012 的「结果确认中」 | 拆出 `isTimeout` 分支，超时展示「结果确认中」+「我的优惠券」入口 |
| 重要 | Mock 限领判断顺序错误，返回 40903 | 调整为先限领、再状态、后库存 |
| 重要 | `normalizeError` 未透传 `ApiError`，业务码全部丢失 | 开头增加 `isApiError` 短路 |
| 建议 | `CouponCard` 的 `action` computed 漏 `AVAILABLE` 分支 | 补全（TS 编译期发现） |
| 建议 | 测试中的非空断言 | 改为显式 helper + throw |

### 14.7 这一步最容易踩的坑

| 坑 | 我的处理 |
| --- | --- |
| 只用 lint 当质量保障 | lint 只管风格与依赖，业务语义靠测试与走查 |
| 测试只覆盖 happy path | 专门为 AC-009/011/012 写失败路径测试 |
| 把 Mock 通过当成业务正确 | Mock 判断顺序按 Spec 的 AC 逐条对齐 |
| Review 报告写空话 | 要求每条问题必须指到文件与行号 |

---

## 15. 第七阶段：Acceptance 验收

### 15.1 阶段目标

回到最初的 `spec.md`，逐条 AC 签核，产出一份**诚实的**验收文档：已验证的写清命令与结果，
未验证的写明原因与复现方式。

### 15.2 给 AI 的 Prompt（可直接复制）

```text
请对本项目执行最终验收，输出 specs/001-coupon-campaign/acceptance.md。

【输入】
- specs/001-coupon-campaign/spec.md（AC-001 ~ AC-018）
- specs/001-coupon-campaign/acceptance 相关现状
- 项目的 package.json scripts

【要求】
1. 逐条列出 AC，映射到验证层级（静态检查 / 单元 / 组件 / 集成 / 构建 / 运行时 / E2E / 真机）。
2. 每条 AC 给出：验证方式、实际结果。实际结果只能填写你真实执行过并看到输出的内容；
   没有执行的必须写「未执行」并给出复现命令，禁止推测。
3. 单独一节记录「实际执行记录」，列出命令与真实输出摘要。
4. 单独一节记录「遗留问题与建议」，包括：发现的文档口径冲突、未覆盖的非功能需求、
   下一步必须由人完成的事项。
5. 最后给出验收结论：哪些 AC 已在代码与自动化测试层闭环，哪些必须在上线前完成。

【禁止】
- 不得修改 spec.md / plan.md / tasks.md。
- 不得把"代码已写好"等同于"已验证"。
```

### 15.3 产出文档全文：`specs/001-coupon-campaign/acceptance.md`

~~~markdown
#### Acceptance: h5-coupon-campaign

| 项 | 内容 |
| --- | --- |
| 关联 Spec | specs/001-coupon-campaign/spec.md v1.0 |
| 关联 Plan | specs/001-coupon-campaign/plan.md v1.0 |
| 关联 Tasks | specs/001-coupon-campaign/tasks.md |
| 验收日期 | 2026-12-15 |
| 验收环境 | macOS / Node v22.21.1 / Vite 5 / Vitest 2 |
| 结论 | 18 条 AC 中 **15 条**已在代码与自动化测试层闭环；**AC-013 / AC-014** 代码与组件测试通过但缺少 E2E 级证据；**AC-017** 需真机回归（后两条均属「未执行」而非「已通过」） |

> **诚实声明**：本文件只记录"实际执行过的命令与真实输出"。未执行的验证一律标注
> 「未执行」并给出复现命令，不以推测充当结论。

---

### 1. 验收方式分层

| 层级 | 手段 | 覆盖能力 |
| --- | --- | --- |
| L1 静态检查 | `npm run type-check`、`npm run lint` | 类型一致性、目录依赖硬规则、禁用写法 |
| L2 单元测试 | `npm run test`（Vitest） | 纯函数、状态映射、HTTP 归一化 |
| L3 组件测试 | Vitest + @vue/test-utils | 券五态渲染、按钮热区与事件 |
| L4 集成测试 | Vitest（jsdom）挂载 composable | 领取链路、幂等、竞态、超时看门狗 |
| L5 生产构建 | `npm run build` + 产物 grep | Mock 不入包、分包体积 |
| L6 运行时 | `npm run dev` + curl | 页面可启动、viewport meta 正确 |
| L7 端到端 | `npm run test:e2e`（Playwright） | 关键链路在真实浏览器中的表现 |
| L8 真机 | iOS Safari / Android Chrome / 微信 WebView | 安全区、键盘、滚动、返回行为 |

---

### 2. 逐条 AC 验收结果

| AC | 验证层 | 验证方式 | 结果 |
| --- | --- | --- | --- |
| AC-001 | L2/L4 | `useCouponList` + Mock `ACTIVE` 活动；单测断言列表字段 | ✅ 已通过 |
| AC-002 | L2 | `useCampaign` 倒计时 + `CampaignStatusBanner`；`enum.spec.ts` 覆盖活动三态 | ✅ 已通过 |
| AC-003 | L2 | `ActivityStatus.ENDED` 分支 + 「我的优惠券」入口；`enum.spec.ts` | ✅ 已通过 |
| AC-004 | L4 | `useCouponClaim` 未登录分支：触发 `onUnauthorized`，不发起请求，登录后不自动重试 | ✅ 已通过（`useCouponClaim.spec.ts`） |
| AC-005 | L3/L4 | 领取成功 → 按钮态由服务端 `CLAIMED` 决定；组件测试覆盖 | ✅ 已通过 |
| AC-006 | L4 | `claimingIds` 请求锁：PENDING 期间重复点击只产生 1 次请求 | ✅ 已通过 |
| AC-007 | L2/L3 | `resolveCouponStatus` 优先级 + `CouponCard` 禁用态 | ✅ 已通过 |
| AC-008 | L4 | Mock 注入 40902 → `LimitReached` → 「已达限领」+ 按钮「已领取」 | ✅ 已通过 |
| AC-009 | L2/L4 | `normalizeError` 区分 network/timeout；失败释放 loading 且不重试写接口 | ✅ 已通过（`http.spec.ts`、`useCouponClaim.spec.ts`） |
| AC-010 | L2 | 非 2xx 归一化为 `ApiError`，业务代码不暴露错误码 | ✅ 已通过 |
| AC-011 | L4 | 40101 → `UNAUTHORIZED` → 中断 + `onUnauthorized`，上下文保留 | ✅ 已通过 |
| AC-012 | L3/L4 | `CLAIM_WATCHDOG_MS = 10_500` 看门狗 → `FAILED(TIMEOUT)` + 「结果确认中」提示与「我的优惠券」入口，前端不本地记账 | ✅ 已通过（验收中修正文案，与 Spec 对齐） |
| AC-013 | L3 | 券列表失败时 `pageStatus` 组合为模块级错误 + 局部重试，框架正常 | 🟡 代码与组件测试通过；整页 E2E **未执行** |
| AC-014 | L3/L6 | `LoadingState` 骨架屏；dev server 启动正常 | 🟡 代码已实现；整页 E2E **未执行** |
| AC-015 | L3 | `EmptyState` 空态引导；组件测试通过 | ✅ 已通过 |
| AC-016 | L3 | `MyCouponsPage` + `CouponCard` readonly 模式展示 `CLAIMED/EXPIRED/DISABLED` | ✅ 代码已实现 |
| AC-017 | L8 | 安全区 mixin、`--vvh`、滚动锁、UA 判断均已实现 | ⚠️ **未执行**（需真机/云真机） |
| AC-018 | L4 | `usePageVisible` 切回重新拉取；集成测试覆盖 visibilitychange | ✅ 已通过 |

---

### 3. 实际执行记录（2026-12-15）

#### 3.1 已执行且通过

| 命令 | 结果 |
| --- | --- |
| `npm run type-check` | 退出码 0，0 error |
| `npm run lint` | 退出码 0，0 error / 0 warning |
| `npm run test` | 8 个测试文件（unit 4 / component 2 / integration 2），52 个用例全部通过 |
| `npm run build` | 退出码 0；144 个模块；vendor chunk 165.58 kB（gzip 63.91 kB） |
| `npm run check:skills` | 4 个 Skill 全部通过校验 |
| `curl http://127.0.0.1:5173/` | HTTP 200，HTML 含 `viewport-fit=cover` 的 viewport meta |
| Mock 排除验证 | `grep -R "coupon_5001\|mockControl\|年末优惠券专场" dist` 无命中（仅 `campaign_5001`，来自 `constants.ts` 的业务默认 ID） |

#### 3.2 未执行项（需读者自行执行）

| 项 | 原因 | 复现命令 |
| --- | --- | --- |
| E2E（Playwright） | 本机 Chromium 下载未完成，进程挂起后终止 | `npm run test:e2e` |
| 真机移动端回归 | 无真机/云真机环境 | 微信 iOS / Safari / Chrome 打开 `npm run dev` 地址 |
| 真实后端联调 | 本项目为教学项目，无真实后端 | 将 `VITE_USE_MOCK=false` 并配置 `VITE_API_BASE_URL` |

---

### 4. 遗留问题与建议

#### 4.1 spec.md 与实现的目录口径不一致（需人工决策）

- **现象**：`spec.md` 第 1 节写「Mock 实现位于 `src/mock/`」，而 `plan.md` 定稿的目录树没有
  `src/`，实际实现为 `mock/`。
- **来源**：Spec 早期草稿沿用 Vite 模板默认的 `src/` 结构，Plan 阶段改为无 `src/` 的顶层目录。
- **影响**：仅文档表述，不影响代码。
- **处置原则**：按 `AGENTS.md` 第 11 条，AI **不得修改 `specs/` 下任何文件**，冲突必须先反馈。
  本条已记录，等待人工确认后再修订 `spec.md`（或明确以 `plan.md` 为准）。

#### 4.2 tasks.md 表头引用的 Spec 版本号

- `tasks.md` 头部写「关联 Spec v1.1」，而 `spec.md` 当前为 v1.0（v1.1 是 Plan 章节里提出的
  Spec 冲突修订编号，尚未回写到 `spec.md`）。
- 同样是文档口径问题，需人工统一版本号。

#### 4.3 本次验收未覆盖

- 首屏性能 NFR-01（4G 模拟下的 P75 指标）：需在 Chrome DevTools 性能面板实测。
- 兼容性 NFR-02（iOS 13+ / Android 8+ / 微信 WebView）：需真机矩阵回归。
- 埋点 NFR-05：目前只有函数占位，无真实上报，无法验证。

---

### 5. 验收结论

代码层面已满足 Spec 的全部硬性约束：类型唯一事实源、目录依赖单向、金额整数分、
Mock 不入生产包、每条 AC 至少被一层自动化测试或被显式标注为待真机验证。

18 条 AC 中 15 条已在代码与自动化测试层闭环；AC-013 / AC-014 只差 E2E 级证据，
AC-017 需真机回归。在真实项目中，这 3 条与 NFR-01/NFR-02 必须在上线前完成真机与性能验收；
本项目作为工程方法演示，已把这部分风险显式列出，而不是默认通过。
~~~

### 15.4 验收结论摘要

- **已闭环 15 条**：AC-001 ~ AC-012、AC-015、AC-016、AC-018（代码 + 自动化测试 / 静态检查 / 构建产物检查）。
- **代码完成但缺 E2E 证据 2 条**：AC-013、AC-014（组件测试通过，整页 E2E 未执行）。
- **未执行 1 条**：AC-017（微信 iOS 真机）需真机或云真机回归。
- **项目级未覆盖**：NFR-01（4G 性能 P75）、NFR-02（兼容性矩阵）、NFR-05（埋点只有占位）。
- **待人工决策**：`spec.md` 中 `src/mock/` 的目录口径、`tasks.md` 头部引用的 Spec 版本号。

### 15.5 这一步最容易踩的坑

| 坑 | 我的处理 |
| --- | --- |
| 把"我觉得没问题"当验收 | 只认命令输出与测试报告 |
| 隐藏未验证项 | 未执行项单列一节，写在结论之前 |
| 发现文档冲突偷偷改掉 | 记入遗留问题，等人工确认 |

---

## 16. 完整 Spec Coding 工作流总结

### 16.1 一张图看完

```text
                    ┌──────────────────────────────────────┐
                    │  人：提出业务目标                       │
                    └──────────────┬───────────────────────┘
                                   ▼
   阶段 1  spec.md      ← AI 辅助推导，人评审 AC（可判定？）
                                   │  冻结
                                   ▼
   阶段 2  plan.md      ← AI 出方案，人选方案（记录 ADR/风险）
                                   │  冻结
                                   ▼
   阶段 3  tasks.md     ← AI 拆任务，人确认粒度与依赖
                                   │  冻结
                                   ▼
   阶段 4  AGENTS.md + SKILL.md  ← 把规矩固化成工具可校验的规则
                                   │
                                   ▼
   阶段 5  代码           ← AI 按 Task 逐个实现，每个任务跑验证命令
                                   │
                                   ▼
   阶段 6  Review + 测试  ← 工具检查 + 自动化测试 + 人工走查
                                   │
                                   ▼
   阶段 7  acceptance.md ← 对照 spec 逐条签核，未验证项显式标注
```

### 16.2 每个角色的职责边界

| 环节 | 人做什么 | AI 做什么 | 工具做什么 |
| --- | --- | --- | --- |
| Spec | 提需求、定优先级、评 AC | 推导用户故事、找遗漏规则、写初稿 | —— |
| Plan | 做技术决策、拍板 ADR | 出候选方案、列风险与代价 | 依赖规则校验 |
| Tasks | 审粒度、审依赖 | 拆分与编号 | —— |
| Skills | 抽象与审校 | 起草规范文本 | check-skills 校验 |
| 代码 | 审关键实现、定 Red line | 按 Task 实现 | type-check / lint / boundaries |
| Review | 走查移动端与业务语义 | 出清单与问题定位 | 测试运行 |
| 验收 | 真机与上线决策 | 汇总结果 | 产物与 Mock 检查 |

### 16.3 工件的「冻结」原则

spec / plan / tasks 一旦进入下一阶段，就不应该在实现期被随手修改。如果实现中发现它们有问题，
正确动作是：**记录冲突 → 报告 → 人工确认 → 升版本号 → 再改代码**。

这条原则是我在 `AGENTS.md` 里用红线写死的（AI 不得修改 `specs/**`），实践下来非常有效——
它避免了"边写边改文档，最后文档描述的是一套不存在的功能"。

### 16.4 七个阶段各自的「完成信号」

| 阶段 | 完成信号 |
| --- | --- |
| Spec | 每条 AC 都能被判定；无形容词式表述 |
| Plan | 每个 ADR 都写了代价；禁止项都有工具校验 |
| Tasks | 所有 AC 都被任务覆盖；依赖无环 |
| Skills | 规则可被脚本校验；AGENTS.md 不与 Skill 重复 |
| 代码 | type-check + lint + test 全绿；Mock 不入产物 |
| Review | 无阻断问题；未覆盖 AC 有说明 |
| 验收 | 逐条 AC 有结论；未验证项显式列出 |

---

## 17. Vibe Coding 与 Spec Coding 如何结合

这是我最想分享的一节，因为现实中很少有二选一。

### 17.1 推荐的混合姿势

```text
需求探索期          →  Vibe Coding（快速试，不求规范）
方案定型期          →  Spec Coding（写 spec / plan，冻结意图）
实现期              →  Spec Coding（按 Task 施工）
机械代码 / 一次性脚本 →  Vibe Coding（不写 Spec，直接聊）
疑难排查            →  Vibe Coding（把日志丢给 AI）
收尾                →  Spec Coding（测试 + Review + 验收）
```

判断标准很简单：**这段代码半年后还要有人改吗？** 要，就走 Spec；不要，就 Vibe。

### 17.2 三种可以直接套用的组合

| 组合 | 适用场景 | 做法 |
| --- | --- | --- |
| 轻量版 | 单个 H5 活动页 | 只写 `spec.md`（AC ≥ 10 条）+ `AGENTS.md`，跳过完整 Tasks |
| 标准版 | 多页面业务模块 | spec + plan + tasks + skills（本项目的方式） |
| 团队版 | 多人多 Agent 协作 | 在标准版上加版本号管理、变更记录、评审责任人 |

### 17.3 用 AI 写 Spec 时的反向技巧

- **让它先提问再动笔**：比事后返工便宜得多。
- **要求它标注"未确认假设"**：本项目 Q-01 ~ Q-07 就是这么来的。
- **让它自己挑毛病**：给 AI 一段已写好的 AC，问"这条 AC 有哪些无法判定的地方"，比直接让它写更能暴露问题。
- **把 AI 的错误留下来**：我在 Review 中记录了真实的失败文案（超时提示写成"网络异常"），
  这些反例比正面描述更能帮到下一个人。

### 17.4 不要期待的事情

Spec Coding **不能**替代以下几件事：

- 真实后端的契约确认（Mock 字段一致 ≠ 后端已实现）；
- 真机移动端体验（安全区、键盘、WebView 差异）；
- 性能压测与线上监控；
- 产品对"未确认问题"的拍板。

它提升的是**下限**（不出低级错误、不丢需求、不改飞），不是上限。

---

## 18. 个人学习总结与思考

### 18.1 我最大的三点收获

1. **把"意图"从对话里搬到文件里，是最划算的一次投入。**
   写 spec 和 plan 花掉的时间，在实现阶段被成倍省回来——因为我不再需要反复解释"上次说的那个规则"。

2. **约束必须工具化。**
   写在 prompt 里的禁令会被遗忘，写进 ESLint 的规则不会。`eslint-plugin-boundaries`
   四条禁止规则、`check:skills` 脚本，是这次协作里性价比最高的两个"防御性投入"。

3. **AI 的角色是"执行者 + 初稿提供者"，不是"决策者"。**
   状态归属、幂等职责、金额单位、技术选型，这些都必须由人拍板并写进文档。AI 一旦开始替我做
   这些决定，出错时就无法追溯。

### 18.2 我犯的错，以及它们教给我的

| 错误 | 教训 |
| --- | --- |
| 让 AI 直接把 Mock 当成后端契约 | Mock 是"我们希望的契约"，不是"后端承诺的契约" |
| 在文档里写"前端要幂等" | 必须写清机制（key 注入 + 写不重试 + 服务端去重），否则无法实现也无法测试 |
| 让 AI 复制 AGENTS.md 到 CLAUDE.md | 双份规范必然漂移，只能有唯一事实源 |
| 用"网络异常"覆盖超时 | 超时是"结果未知"，出口应该是查询入口而不是重试 |
| 一次性派多个任务给 AI | 上下文一长，前面的约束就开始失效 |

### 18.3 如果重来一次，我会怎么做

- **更早写 AC**：甚至在和 AI 聊需求的第一轮，就要求它同步产出 AC 草稿。
- **更早引入 boundaries**：目录规则应该在第一次写代码之前就位，而不是等目录乱了再补。
- **把反例写进 Skill**：`mobile-h5-review` 里那些"不要这样写"的例子，比正面清单有用得多。
- **给 Mock 定契约校验**：让 Mock 与 `api-contract.md` 做一次字段级比对，避免两边漂移。

### 18.4 给读者的建议

如果你只想从这篇文章里拿走一件事，我建议是这个：

> **下次让 AI 写代码之前，先让它写一份带 Given/When/Then 的验收标准，然后你就只回答一个问题：
> "这条标准，我能不能判断它通过了？"**

这一个动作，就能把 AI 协作的质量下限拉高一大截。

至于完整的 Spec → Plan → Tasks → Skills 链路，可以等你在真实项目里被"意图漂移"咬过之后，
再回头按需采用——**工具是为问题服务的，不是反过来。**

### 18.5 本篇涉及的全部文件

| 类别 | 文件 |
| --- | --- |
| 规格与契约 | `specs/001-coupon-campaign/{spec.md,api-contract.md,plan.md,tasks.md,acceptance.md}` |
| 工程规范 | `AGENTS.md`、`CLAUDE.md`、`scripts/check-skills.mjs` |
| Agent 技能 | `.agents/skills/{spec-authoring,vue3-h5-implementation,mobile-h5-review,frontend-verification}/SKILL.md` |
| 应用代码 | `app/`、`features/`、`components/`、`shared/`、`router/`、`types/`、`mock/` |
| 测试 | `tests/{unit,component,integration,e2e}/` |
| 配置 | `package.json`、`tsconfig*.json`、`vite.config.ts`、`vitest.config.ts`、`eslint.config.js`、`playwright.config.ts` |
