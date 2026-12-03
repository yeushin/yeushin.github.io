---
title: "JSBridge 设计：WebView 与原生通信的边界"
description: "梳理 WebView 与原生通信的几种方式，设计一套带回调、超时和错误处理的消息协议，并说明安全与稳定性上的注意事项。"
publishDate: 2023-09-10
tags: ["Hybrid", "iOS", "JSBridge"]
---

## 通信方式的选择

iOS 上 H5 与原生通信常见三种方式：

1. **URL Scheme 拦截**：兼容性最好，但参数长度有限，且无法直接拿到返回值
2. **WKScriptMessageHandler**：原生接收 JS 消息，适合双向通信
3. **JavaScriptCore 注入**：能力强，但内存和安全问题更多

现在的项目一般用 `WKScriptMessageHandler` 做主通道，URL Scheme 只作为兜底。

## 消息协议

不管底层怎么实现，上层都应该是一套统一协议：

```json
{
  "method": "pay.request",
  "params": { "orderId": "10086", "channel": "wechat" },
  "callbackId": "cb_1710000000_1"
}
```

- `method`：原生能力名，使用命名空间避免冲突
- `params`：业务参数，保持 JSON 可序列化
- `callbackId`：回调标识，前端用来把结果和请求对应起来

## 前端封装

前端不应该直接操作 `window.webkit.messageHandlers`，而是收敛到一个 `bridge.call`：

```ts
type BridgeResponse = { code: number; data?: unknown; message?: string };

const pending = new Map<string, { resolve: (v: BridgeResponse) => void; reject: (e: Error) => void }>();

let seq = 0;

export function call(method: string, params: Record<string, unknown> = {}, timeout = 8000) {
  return new Promise<BridgeResponse>((resolve, reject) => {
    const callbackId = `cb_${Date.now()}_${seq++}`;

    const timer = setTimeout(() => {
      pending.delete(callbackId);
      reject(new Error(`bridge timeout: ${method}`));
    }, timeout);

    pending.set(callbackId, {
      resolve: (res) => { clearTimeout(timer); resolve(res); },
      reject: (err) => { clearTimeout(timer); reject(err); },
    });

    window.webkit?.messageHandlers?.nativeBridge?.postMessage({ method, params, callbackId });
  });
}

// 原生回调统一入口
window.__bridgeCallback = (callbackId: string, response: BridgeResponse) => {
  const task = pending.get(callbackId);
  if (!task) return;
  pending.delete(callbackId);
  task.resolve(response);
};
```

原生处理完成后调用 `window.__bridgeCallback` 把结果还回来。

## 原生侧处理

```swift
final class BridgeHandler: NSObject, WKScriptMessageHandler {
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any],
              let method = body["method"] as? String,
              let callbackId = body["callbackId"] as? String else { return }

        let params = body["params"] as? [String: Any] ?? [:]

        guard let handler = BridgeRegistry.handler(for: method) else {
            reply(callbackId, code: -1, message: "unknown method")
            return
        }

        handler(params) { result in
            self.reply(callbackId, code: 0, data: result)
        }
    }

    private func reply(_ callbackId: String, code: Int, data: Any? = nil, message: String? = nil) {
        let payload: [String: Any] = [
            "callbackId": callbackId,
            "code": code,
            "data": data ?? NSNull(),
            "message": message ?? ""
        ]
        let json = try? JSONSerialization.data(withJSONObject: payload)
        let str = json.flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        let js = "window.__bridgeCallback && window.__bridgeCallback('\(callbackId)', \(str))"
        DispatchQueue.main.async {
            self.webView?.evaluateJavaScript(js)
        }
    }
}
```

## 安全边界

JSBridge 相当于把原生能力暴露给 H5，必须做访问控制：

- **域名白名单**：只允许受信任的页面调用敏感能力
- **方法白名单**：每个页面能调用的方法集合不同
- **参数校验**：金额、订单号、URL 都要在原生侧再校验一次
- **禁止通用能力**：不要提供「执行任意代码」「读取任意文件」这类方法

## 稳定性

- 所有调用都有超时，避免 Promise 永远挂起
- 原生回调统一在主线程执行
- WebView 销毁时清理未完成的回调
- 记录桥接调用的耗时和失败率，接入监控

## 小结

JSBridge 的难点不在「怎么通」，而在「怎么安全、可控地通」。协议统一、超时明确、权限收敛，后面接多少原生能力都不会乱。
