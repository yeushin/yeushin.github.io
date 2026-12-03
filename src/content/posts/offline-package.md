---
title: "H5 离线包：WKURLSchemeHandler 资源拦截与 Manifest 校验"
description: "基于 WKWebView 实现 H5 离线包：自定义 scheme 拦截本地资源、ZIP 下载解压、Manifest 校验、版本管理与回滚。"
publishDate: 2023-05-21
tags: ["Hybrid", "iOS", "离线包"]
---

## 为什么要做离线包

H5 页面在弱网下的体验很差：白屏、加载慢、图片逐张出现。对于活动页、营销页这类高频入口，首屏速度直接影响转化。

离线包做的事情很朴素：**把 HTML、JS、CSS 和图片提前下载到本地，WebView 加载时直接读本地文件**，网络只负责版本更新。

## 整体链路

1. App 启动或进入页面时，请求离线包版本信息
2. 发现新版本则下载 ZIP，校验后解压到沙盒目录
3. WebView 拦截请求，把线上 URL 映射到本地文件
4. 本地没有对应资源时，回退到网络请求
5. 新版本异常时可以回滚到上一个可用版本

## 用 WKURLSchemeHandler 拦截资源

iOS 11 之后可以注册自定义 scheme，把 `https://` 替换成自己的协议：

```swift
final class OfflineSchemeHandler: NSObject, WKURLSchemeHandler {
    private let packageRoot: URL

    init(packageRoot: URL) {
        self.packageRoot = packageRoot
    }

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let url = urlSchemeTask.request.url else { return }

        // /static/js/app.js -> <packageRoot>/static/js/app.js
        let relativePath = url.path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        let fileURL = packageRoot.appendingPathComponent(relativePath)

        guard FileManager.default.fileExists(atPath: fileURL.path),
              let data = try? Data(contentsOf: fileURL) else {
            urlSchemeTask.didFailWithError(NSError(domain: "OfflinePackage", code: 404))
            return
        }

        let response = URLResponse(
            url: url,
            mimeType: mimeType(for: fileURL.pathExtension),
            expectedContentLength: data.count,
            textEncodingName: "utf-8"
        )
        urlSchemeTask.didReceive(response)
        urlSchemeTask.didReceive(data)
        urlSchemeTask.didFinish()
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {
        // 取消时清理任务，避免野指针
    }
}
```

注册时用同一个 handler 处理 `offline://`，页面加载时把资源域名替换成该 scheme。注意 `stop` 回调里要能中断正在读取的任务，否则页面关闭时容易崩溃。

## 下载与解压

ZIP 用系统 `ZIPFoundation` 或自研解压都可以，关键是：

- 下载到临时目录，校验通过后再原子替换正式目录
- 解压时防止路径穿越（`../`）
- 解压完成前不切换版本，避免加载到一半的文件

## Manifest 校验

每个包带一个 `manifest.json`：

```json
{
  "version": "2023052101",
  "name": "activity-2023",
  "files": {
    "index.html": "9f2c...",
    "static/js/app.js": "71ae..."
  }
}
```

校验分三层：

1. **包级校验**：版本号、发布时间、最低 App 版本
2. **文件级校验**：逐个文件比对 SHA-256，确认没有缺失或损坏
3. **签名校验**：对 manifest 做签名，防止被替换

任何一层失败都丢弃新包，继续使用旧版本。

## 版本管理与回滚

本地保留「当前版本 + 上一个稳定版本」。服务端下发版本时带上状态：

- `beta`：只给内部或灰度用户
- `stable`：全量
- `rollback`：强制切回上一个版本

回滚要能在不发版的情况下完成，这比「保证不出错」更现实。

## 容易忽略的细节

- **Cookie 与登录态**：离线包只缓存静态资源，接口仍然走网络，注意跨域和 Cookie 策略
- **缓存一致性**：HTML 引用带 hash 的资源名，避免旧 HTML 配新 JS
- **存储清理**：限制离线包总大小，按最近使用时间淘汰
- **调试**：保留一个「强制使用线上资源」的开关，方便排查

## 小结

离线包不是银弹，它解决的是静态资源的加载速度，业务数据仍然依赖网络。把下载、校验、回滚和降级做扎实，收益会非常稳定。
