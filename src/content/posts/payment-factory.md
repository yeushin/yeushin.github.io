---
title: "多渠道支付的工厂模式设计：iOS、H5 与小程序"
description: "用工厂模式统一微信、支付宝、银联、银行卡等多渠道支付：抽象支付接口、后台配置驱动、幂等与回调校验，以及 iOS 与 Web 的落地差异。"
publishDate: 2025-03-16
tags: ["iOS", "前端", "支付"]
---

## 问题

同一个业务需要支持多种支付方式：

- App 内：微信、支付宝、银联、银行卡
- 小程序内：微信支付、支付宝小程序支付
- H5：微信 JSAPI、支付宝 WAP、银联 H5

如果每个页面都写一遍 `if (channel === 'wechat') ... else if ...`，代码会迅速失控。更麻烦的是，新增一个渠道要改所有调用点。

## 抽象一层支付接口

先定义统一的行为，不关心具体渠道：

```ts
export interface PaymentRequest {
  orderId: string;
  amount: number;
  channel: PaymentChannel;
  extra?: Record<string, unknown>;
}

export interface PaymentResult {
  success: boolean;
  tradeNo?: string;
  message?: string;
}

export interface PaymentProvider {
  readonly channel: PaymentChannel;
  isAvailable(): boolean;
  pay(request: PaymentRequest): Promise<PaymentResult>;
}
```

调用方只知道 `PaymentRequest` 和 `PaymentResult`，不需要 import 任何具体渠道的 SDK。

## 工厂负责选择实现

工厂的输入不是写死的枚举，而是后台下发的配置：

```ts
export class PaymentFactory {
  private providers = new Map<PaymentChannel, PaymentProvider>();

  register(provider: PaymentProvider) {
    this.providers.set(provider.channel, provider);
  }

  create(channel: PaymentChannel): PaymentProvider {
    const provider = this.providers.get(channel);
    if (!provider) {
      throw new Error(`payment channel not supported: ${channel}`);
    }
    if (!provider.isAvailable()) {
      throw new Error(`payment channel unavailable: ${channel}`);
    }
    return provider;
  }
}
```

启动时把可用渠道注册进来。后台可以根据端类型、版本号、地区决定返回哪些渠道，前端只渲染配置里有的选项。

## iOS 侧的实现

Swift 里用协议同样组织：

```swift
protocol PaymentProvider {
    var channel: String { get }
    func isAvailable() -> Bool
    func pay(orderId: String, amount: Int, completion: @escaping (Result<String, Error>) -> Void)
}

final class PaymentFactory {
    private var providers: [String: PaymentProvider] = [:]

    func register(_ provider: PaymentProvider) {
        providers[provider.channel] = provider
    }

    func provider(for channel: String) -> PaymentProvider? {
        guard let p = providers[channel], p.isAvailable() else { return nil }
        return p
    }
}
```

微信、支付宝、银联各自实现协议，内部处理 SDK 初始化、回调、错误码映射。业务层只拿 `channel` 字符串。

## 幂等与回调校验

支付链路最怕重复扣款和伪造回调：

- 客户端发起支付前，先用 `orderId` 向服务端申请支付单
- 服务端保证同一订单同一渠道幂等
- 支付回调必须验签，并在服务端二次查询渠道订单状态
- 客户端的结果只用于 UI 提示，最终状态以服务端为准

## 降级与监控

- 某个渠道不可用时，从配置里摘除，不影响其他渠道
- 支付失败要区分「用户取消」「渠道失败」「参数错误」
- 记录每个渠道的发起量、成功率、耗时，接入监控
- 关键错误码映射成可读文案，避免用户看到一串数字

## 小程序与 H5 的差异

小程序支付依赖 `wx.requestPayment` / `my.tradePay`，参数由服务端签名后下发；H5 则涉及跳转和回跳，必须处理「支付完成但没有回跳」的情况：

- 页面重新获得焦点时主动查询订单状态
- 用轮询或 WebSocket 补偿
- 不要仅依赖回跳参数判断成功

## 小结

工厂模式解决的是「选择哪个实现」的问题，真正的稳定性来自幂等、验签、查询补偿和监控。把渠道差异关在实现类里，业务代码才能保持干净。
