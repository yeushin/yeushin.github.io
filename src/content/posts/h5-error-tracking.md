---
title: "H5 端异常捕获与埋点：iOS WebView 场景实践"
description: "H5 在 iOS WebView 里的异常怎么捕获、埋点数据怎么设计、如何通过 JSBridge 上报原生，以及采样、去重和 SourceMap 还原。"
publishDate: 2024-06-15
tags: ["前端", "监控", "埋点"]
---

## 线上问题为什么难查

H5 跑在用户手机里，出问题时我们往往只拿到一句「页面白屏」或者「点不动」。没有堆栈、没有机型、没有网络状态，排查基本靠猜。

要做的事情只有两件：**捕获到异常**，**把上下文带回来**。

## 异常捕获

### 全局错误

```js
window.addEventListener('error', (event) => {
  // 资源加载失败
  if (event.target && (event.target as HTMLElement).tagName) {
    const el = event.target as HTMLElement;
    report({
      type: 'resource',
      message: `resource load failed: ${el.getAttribute('src') || el.getAttribute('href')}`,
      tag: el.tagName,
    });
    return;
  }

  report({
    type: 'js',
    message: event.message,
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno,
    stack: event.error?.stack,
  });
}, true); // 捕获阶段才能拿到资源错误
```

### Promise 未处理拒绝

```js
window.addEventListener('unhandledrejection', (event) => {
  report({
    type: 'promise',
    message: String(event.reason?.message || event.reason),
    stack: event.reason?.stack,
  });
});
```

### 框架层兜底

Vue 用 `app.config.errorHandler`，React 用 Error Boundary。框架错误仍然建议再走一遍全局上报，避免漏掉。

## 埋点数据设计

一条有价值的错误日志至少包含：

```json
{
  "type": "js",
  "message": "Cannot read properties of undefined (reading 'id')",
  "stack": "TypeError: ...",
  "page": "https://m.example.com/activity/2024",
  "offlineVersion": "2024061501",
  "appVersion": "3.8.2",
  "os": "iOS 17.5",
  "webview": "WKWebView",
  "network": "4g",
  "userId": "u_123",
  "sessionId": "s_abc",
  "ts": 1718400000000
}
```

其中最容易漏的是 **离线包版本**。同一个页面，不同用户可能跑着不同版本的资源，不带上这个字段，复现会非常困难。

## 通过 JSBridge 上报

H5 自己发请求容易受跨域、Cookie 和页面关闭影响。更稳的方式是交给原生统一上报：

```ts
function report(payload: Record<string, unknown>) {
  const data = {
    ...payload,
    page: location.href,
    ua: navigator.userAgent,
    ts: Date.now(),
  };

  if (window.webkit?.messageHandlers?.nativeBridge) {
    window.webkit.messageHandlers.nativeBridge.postMessage({
      method: 'monitor.report',
      params: data,
      callbackId: '',
    });
  } else {
    navigator.sendBeacon('/api/monitor', JSON.stringify(data));
  }
}
```

原生侧再做一次采样、补充设备信息，写入 ARMS / SLS 或自研日志服务。

## 采样与去重

线上错误量可能非常大，必须控制成本：

- **按错误指纹采样**：`message + filename + lineno` 做哈希
- **同指纹限流**：同一用户同一错误每分钟只报一次
- **全量 vs 采样**：崩溃类全量，普通 JS 错误按 10%～30% 采样
- **会话聚合**：同一 session 内相同错误只保留一条明细

## SourceMap 还原

构建时上传 SourceMap，用版本号关联。上报里的 `filename` 和行列号在服务端还原成源码位置，否则堆栈基本不可读。

注意 SourceMap 不要部署到线上静态目录，避免源码泄露。

## 埋点与异常分开

业务埋点关注「用户做了什么」，异常监控关注「哪里坏了」。两者数据结构、采样策略和告警规则都不同，建议分开建设，只在页面和用户维度上做关联。

## 小结

异常监控的价值不在于「收集了多少条日志」，而在于「能不能定位并解决」。字段设计、版本关联、SourceMap 和告警闭环，缺一不可。
