---
title: "大前端工程化：自动化打包、监控与 CI/CD"
description: "多端项目（iOS / H5 / 小程序）的工程化实践：统一规范、自动化构建与分发、监控告警，以及一条可落地的 CI 流水线。"
publishDate: 2025-08-30
tags: ["工程化", "CI/CD", "监控"]
---

## 为什么要做工程化

当一个团队同时维护 iOS、H5 和小程序时，最容易出现的不是技术难题，而是流程问题：

- 打包靠某个人本地执行，换台电脑就失败
- 发版前才发现漏改版本号
- 代码风格各写各的，Review 大量时间花在格式上
- 线上出问题，没人能快速说清楚是哪个版本

工程化的目标是：**把重复、易错、依赖人的步骤交给流水线**。

## 统一规范

先解决「怎么写」的问题：

- ESLint + Prettier 统一 JS/TS/Vue 风格
- SwiftLint 约束 Swift 代码
- Husky + lint-staged 在提交前检查改动文件
- Commit message 约定格式，便于生成变更记录

规范不要一次性加太多规则，先从会真正导致问题的几条开始。

## 一条流水线做什么

以 GitHub Actions 为例：

```yaml
name: build

on:
  push:
    branches: [main]
  workflow_dispatch:

jobs:
  web:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm run build
      - uses: actions/upload-artifact@v4
        with:
          name: web-dist
          path: dist/

  ios:
    runs-on: macos-latest
    needs: web
    steps:
      - uses: actions/checkout@v4
      - run: bundle install
      - run: bundle exec fastlane build
```

核心阶段固定为：**安装依赖 → 静态检查 → 测试 → 构建 → 产物归档 → 分发**。

## iOS 自动打包

用 fastlane 把本地脚本固化下来：

```ruby
lane :build do
  increment_build_number
  build_app(
    scheme: "QLApp",
    export_method: "ad-hoc",
    output_directory: "./build"
  )
end
```

产物上传到内部的分发平台，测试同学通过链接安装。证书和描述文件放在 CI 的加密变量里，不要进仓库。

## H5 与离线包

H5 构建产物除了部署到 CDN，还要生成离线包：

1. 构建并生成带 hash 的静态资源
2. 计算每个文件的 SHA-256，写入 manifest
3. 打包 ZIP 并上传
4. 通过发布系统配置灰度比例

这一步和业务代码解耦，做成独立脚本，本地和 CI 都能跑。

## 小程序

小程序发布依赖开发者工具或开放平台接口。CI 里通常做两件事：

- 构建产物并上传体验版
- 生成版本号和变更说明，交给审核流程

自动提审要谨慎，至少保留人工确认环节。

## 监控与告警

发布不是终点。上线后至少关注：

- **崩溃率**：iOS 崩溃、H5 白屏
- **接口成功率与耗时**：按渠道、版本、地区拆分
- **前端异常**：JS error、资源加载失败
- **业务指标**：支付成功率、下单转化

我们接入了 ARMS、SLS、友盟和自研埋点 SDK。告警规则要绑定到具体负责人，否则时间久了就没人看。

## 变更可追溯

每次发布记录：

- 提交范围与变更摘要
- 构建产物版本号
- 灰度范围和放量时间
- 回滚方式

线上出问题时，能在几分钟内回答「这次发了什么、影响谁、怎么退」，比任何优化都重要。

## 小结

工程化没有终点，也不用追求一步到位。先把打包、构建、发布自动化，再把监控和回滚补齐，最后才是规范和体验的持续打磨。
