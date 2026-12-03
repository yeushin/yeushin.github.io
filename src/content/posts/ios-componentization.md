---
title: "iOS 组件化与模块化：从 CocoaPods 拆分到路由解耦"
description: "记录一次 iOS 客户端组件化改造：如何按基础库、网络层、UI 组件和业务模块拆分，并用协议注册与 Router 降低模块间依赖。"
publishDate: 2022-07-16
tags: ["iOS", "组件化", "架构"]
---

## 为什么要组件化

项目早期一切都很顺：一个 target、几十个文件，改哪里都清楚。等到业务线变多、团队从 3 个人变成 10 个人，问题开始集中出现：

- 编译一次要十几分钟，改一行代码也要全量构建
- 所有人共享一个巨大的 `Podfile`，依赖版本互相牵制
- 业务之间直接 `import`，删一个功能要全局搜索
- 资源命名冲突，`Assets.xcassets` 里一堆同名图片

组件化不是目的，**让模块边界清晰、让团队能并行开发**才是。

## 拆分原则

我们按「依赖只能向下」的原则分了四层：

1. **基础库**：日志、存储、网络、工具方法
2. **通用 UI**：按钮、弹窗、空状态、列表基类
3. **业务组件**：支付、分享、地址、图片选择
4. **业务模块**：商城、订单、会员、内容

上层可以依赖下层，下层不能反向依赖上层。业务模块之间也不直接依赖，只通过协议或路由通信。

## 用 CocoaPods 管理本地组件

每个组件一个独立目录，通过 `path` 引入：

```ruby
# Podfile
pod 'QLFoundation', :path => './Modules/QLFoundation'
pod 'QLNetwork', :path => './Modules/QLNetwork'
pod 'QLPayment', :path => './Modules/QLPayment'
pod 'QLMall', :path => './Modules/QLMall'
```

组件内部的 `podspec` 只声明自己真正需要的依赖，避免把整个工程的能力透传到每一个业务里。

## 协议注册：让业务依赖抽象

以支付为例，订单模块需要发起支付，但不应该知道微信、支付宝的存在：

```swift
public protocol PaymentService {
    func pay(orderId: String, channel: String, completion: @escaping (Result<Void, Error>) -> Void)
}

public final class ServiceRegistry {
    private static var services: [String: Any] = [:]
    private static let lock = NSLock()

    public static func register<T>(_ type: T.Type, instance: T) {
        lock.lock(); defer { lock.unlock() }
        services[String(describing: type)] = instance
    }

    public static func resolve<T>(_ type: T.Type) -> T? {
        lock.lock(); defer { lock.unlock() }
        return services[String(describing: type)] as? T
    }
}
```

支付组件在启动时注册实现，订单模块只 `resolve(PaymentService.self)`。这样替换支付实现、做灰度或做测试替身，都不需要改调用方。

## Router 解耦页面跳转

页面跳转是另一个强耦合点。我们维护了一张路由表：

```swift
public struct Router {
    private static var routes: [String: (RouteContext) -> UIViewController?] = [:]

    public static func register(_ path: String, handler: @escaping (RouteContext) -> UIViewController?) {
        routes[path] = handler
    }

    public static func open(_ url: String, from: UIViewController?) {
        let context = RouteContext(url: url)
        guard let path = context.path, let handler = routes[path],
              let vc = handler(context) else { return }
        from?.navigationController?.pushViewController(vc, animated: true)
    }
}
```

业务模块各自注册自己的页面，跨模块跳转只传 URL 和参数。URL 协议还顺带复用到 H5、推送和运营后台。

## 踩过的坑

- **资源冲突**：每个组件用独立的 bundle，图片、storyboard 都放在自己的 bundle 里
- **编译时间**：拆完后单模块编译变快，但全量链接变慢，需要配合二进制化
- **版本管理**：本地 `path` 开发方便，发布时要切到私有源，最好一开始就统一版本号策略
- **循环依赖**：靠 Code Review 和依赖图脚本在 CI 里卡住

## 结果

组件化落地后，业务模块可以独立编译、独立测试、独立发版；新人只需要理解自己负责的模块和少量基础库。代价是前期拆分和治理成本不低，但如果团队和业务在持续增长，这笔投入是值得的。
