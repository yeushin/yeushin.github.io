---
title: "用两台 Mac mini 搭一套实验性 CI/CD：前端、iOS 与安卓统一打包"
description: "记录一次基于两台 Mac mini 的打包机实践：自托管 Runner、前端构建与离线包上传 OSS、iOS/安卓自动打包、蒲公英二维码分发与企业微信群通知。"
publishDate: 2025-11-22
tags: ["CI/CD", "工程化", "打包机"]
---

## 背景

团队同时维护前端、iOS 和安卓，最早的发版方式是「谁有空谁在自己电脑上打一个包」：

- 前端构建依赖某台电脑的 Node 版本，换人就出问题
- iOS 证书和描述文件散落在个人钥匙串里
- 安卓签名文件靠聊天记录传来传去
- 离线包、热更新包打包完还要手动传到 OSS、再复制链接到后台

这套流程的问题不是慢，而是**不可复现**。于是我们拿两台闲置的 Mac mini 做了一次实验：把它们变成常驻的打包机，所有构建都从 Git 合并事件触发。

## 整体架构

```
GitHub / GitLab
      │  merge / tag
      ▼
自托管 Runner（Mac mini 01 / 02）
      ├─ 前端：构建 → 部署静态资源 → 生成离线包 → 上传 OSS
      ├─ iOS：fastlane → ipa → 蒲公英 → 二维码
      └─ 安卓：Gradle → apk → 蒲公英 → 二维码
      │
      ▼
企业微信群机器人 / 管理后台
```

两台机器分工：

- **Mac mini 01**：前端与 Hybrid，负责 Web 构建、离线包、热更新包、OSS 上传
- **Mac mini 02**：移动端，装 Xcode、Android SDK，负责 iOS / 安卓打包
- 两台都注册为 Runner，用 label 区分任务类型；任意一台空闲时可以接对方不敏感的任务

选两台而不是一台，主要是为了**并行**和**互备**：前端发版和 App 打包经常同时发生，一台机器排队会互相拖慢。

## 为什么用自托管 Runner

托管 Runner 也能跑 macOS，但在这个场景里自托管更合适：

- Xcode、证书、描述文件都在本机，不用每次重新配置
- 内网访问 OSS、私有 Pod 源、Maven 仓库更快
- 构建缓存可以长期保留，iOS 增量编译收益明显
- 可以固定 macOS / Xcode 版本，避免托管环境升级导致构建失败

我们用 GitHub Actions 的自托管 Runner，Jenkins 也能做同样的事，核心是「常驻进程 + 标签路由」。

## 打包机的基础配置

### 1. 独立用户与自动登录

为 CI 建一个独立 macOS 用户（例如 `builder`），不登录个人 iCloud，不装无关软件。开启自动登录，机器重启后能自动回到桌面，Runner 才能作为 LaunchDaemon 启动。

```bash
# 关闭休眠、防止锁屏
sudo pmset -a sleep 0 disksleep 0 displaysleep 0
sudo systemsetup -setrestartpowerfailure on
```

Xcode 首次启动需要接受协议、安装组件，这些都要在图形界面里完成一次：

```bash
sudo xcodebuild -license accept
xcodebuild -runFirstLaunch
```

### 2. 安装 Runner

在仓库 Settings → Actions → Runners 里拿到注册命令，安装为系统服务：

```bash
mkdir actions-runner && cd actions-runner
curl -o actions-runner.tar.gz -L <runner-package-url>
tar xzf actions-runner.tar.gz

./config.sh \
  --url https://github.com/your-org/your-repo \
  --token <registration-token> \
  --labels macmini-frontend \
  --unattended

sudo ./svc.sh install builder
sudo ./svc.sh start
```

移动端机器用 `macmini-mobile` 标签。工作流里通过 `runs-on: [self-hosted, macmini-frontend]` 精确路由。

### 3. 工具链固化

每台机器用脚本初始化，避免「这台能跑那台不能跑」：

```bash
# 前端
nvm install 22
npm i -g pnpm ossutil

# iOS
gem install bundler
bundle install
# fastlane、cocoapods 由 Gemfile 锁定版本

# 安卓
brew install --cask temurin@17
brew install --cask android-commandlinetools
sdkmanager --licenses
```

版本号写进仓库的 `.tool-versions` 或 `Gemfile.lock`，Runner 每次构建先检查版本。

## 前端：合并即构建与发布

正常业务流程是：开发提 PR → Code Review → 合并到 `main` → 自动触发构建与发布。

```yaml
name: frontend-deploy

on:
  push:
    branches: [main]

concurrency:
  group: frontend-${{ github.ref }}
  cancel-in-progress: true

jobs:
  build:
    runs-on: [self-hosted, macmini-frontend]
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node
        run: |
          source ~/.nvm/nvm.sh
          nvm use 22

      - name: Install
        run: npm ci

      - name: Build
        run: npm run build

      - name: Deploy static
        run: |
          ossutil cp -r dist/ oss://my-bucket/web/ --update
          ossutil cp dist/index.html oss://my-bucket/web/index.html \
            --meta "Cache-Control:no-cache"
```

静态资源用内容哈希命名，可以设置长期缓存；`index.html` 设置 `no-cache`，保证发版后能拿到新的资源引用。

### 离线包与热更新包

离线包不是把 `dist` 直接压缩，而是要多做几步：

1. 构建产物写入文件哈希
2. 生成 `manifest.json`（版本、文件列表、哈希、最低 App 版本）
3. 打包 ZIP，计算整包哈希并签名
4. 上传 OSS，得到可访问 URL
5. 把版本信息写入管理后台或版本清单

```bash
VERSION=$(date +%Y%m%d%H%M)
node scripts/gen-manifest.js --dir dist --version "$VERSION"
zip -r "offline-$VERSION.zip" dist

ossutil cp "offline-$VERSION.zip" \
  "oss://my-bucket/offline/$VERSION.zip"

echo "https://cdn.example.com/offline/$VERSION.zip"
```

热更新包有两种落地方式：

- **走 OSS + URL**：客户端请求版本接口，拿到 ZIP 地址后下载、校验、解压
- **走管理后台**：包上传到后台，由后台统一管理版本、灰度和回滚，客户端只请求版本号

实验阶段我们两种都保留了：日常活动页走 OSS，核心业务走后台，方便运营手动控制。

## iOS：fastlane + 蒲公英

iOS 的难点是签名。证书和描述文件提前导入打包机的钥匙串，CI 里解锁：

```bash
security unlock-keychain -p "$KEYCHAIN_PASSWORD" ~/Library/Keychains/login.keychain-db
```

fastlane 负责编译、导出和上传：

```ruby
lane :beta do
  increment_build_number
  build_app(
    scheme: "QLApp",
    export_method: "ad-hoc",
    output_directory: "./build"
  )
  pgyer(
    api_key: ENV["PGYER_API_KEY"],
    user_key: ENV["PGYER_USER_KEY"],
    update_description: ENV["COMMIT_MESSAGE"]
  )
end
```

蒲公英上传后会返回短链接和二维码地址。把二维码图片和安装链接一起发到群里，测试同学扫码即可安装。

```bash
curl -s -F "file=@build/QLApp.ipa" \
  -F "_api_key=$PGYER_API_KEY" \
  https://www.pgyer.com/apiv2/app/upload
```

## 安卓：Gradle + 签名

安卓相对简单，关键是签名文件不要进仓库：

```yaml
- name: Build APK
  run: |
    echo "$ANDROID_KEYSTORE_BASE64" | base64 -d > release.keystore
    ./gradlew assembleRelease \
      -PKEYSTORE_FILE=release.keystore \
      -PKEYSTORE_PASSWORD="$KEYSTORE_PASSWORD" \
      -PKEY_ALIAS="$KEY_ALIAS" \
      -PKEY_PASSWORD="$KEY_PASSWORD"
```

产物同样上传蒲公英，拿到二维码和下载页。

## 通知：发到企业微信群

个人微信没有官方机器人接口，实际落地用的是**企业微信群机器人**。如果群里有微信用户，可以建「微信互通群」，机器人消息能同步过去。

```bash
curl -s "https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=$WECOM_KEY" \
  -H "Content-Type: application/json" \
  -d "{
    \"msgtype\": \"markdown\",
    \"markdown\": {
      \"content\": \"**iOS 新包已上传**\n版本：$VERSION\n[安装地址](https://www.pgyer.com/xxxx)\n![qr](https://www.pgyer.com/app/qrcode/xxxx)\"
    }
  }"
```

消息里带版本号、变更摘要、安装链接和二维码，测试和业务不需要再去问「包在哪」。

## 两台机器的调度与维护

- **标签路由**：前端任务只去 `macmini-frontend`，移动端只去 `macmini-mobile`，避免 Xcode 环境被前端任务污染
- **并发限制**：每台机器只允许 1 个重型构建，防止 Xcode 和 Node 抢内存
- **缓存清理**：每周清理 `~/Library/Developer/Xcode/DerivedData`、npm 缓存和旧的构建产物
- **磁盘监控**：低于 20GB 时告警，Xcode 和模拟器很容易把磁盘吃满
- **Runner 健康检查**：定时检查进程和在线状态，掉线时通知维护人
- **系统更新**：关闭自动升级，固定 macOS / Xcode 版本，升级走人工窗口

## 踩过的坑

- **钥匙串锁住**：无人值守时签名失败，必须在流水线开头显式 `unlock-keychain`
- **Xcode 首次运行未完成**：组件没装完，命令行构建直接报错
- **Apple Silicon 与 Intel 混用**：原生依赖架构不一致，最好统一机器类型
- **并发构建冲突**：两个任务同时写 `DerivedData`，出现随机失败，后来按仓库加锁
- **OSS 缓存**：`index.html` 被 CDN 缓存，发版后仍是旧页面，需要单独设置缓存策略
- **二维码过期**：蒲公英免费版下载页有有效期，重要版本要同时留 IPA/APK 备份

## 小结

这套实验性方案的价值不在「自动化」本身，而在于把发版变成一件可重复、可追溯的事：谁合并了什么、哪台机器构建的、产物传到了哪里、测试有没有装上，全都有记录。

两台 Mac mini 的成本不高，但足以覆盖一个中小团队的前端、iOS 和安卓日常发版。等流程稳定后，再考虑加机器、接对象存储的生命周期管理，或者把打包能力产品化。
