// 项目页文案数据：英文为默认渲染，中文用于客户端语言切换
export type Bi = { en: string; zh: string };

export const role: Bi = { en: 'iOS · Hybrid · Web', zh: 'iOS · Hybrid · Web' };

export const intro: Bi = {
  en: 'Selected work around client foundations, cross-platform architecture, and multi-platform delivery.',
  zh: '围绕客户端基础能力、跨端架构与多端业务交付展开的项目实践。',
};

export const mark: Bi = { en: 'Work & Projects', zh: '工作与项目' };
export const mobileMark: Bi = { en: 'Work / Projects', zh: '工作 / 项目' };
export const navExperience: Bi = { en: 'Experience', zh: '工作经历' };
export const navProjects: Bi = { en: 'Projects', zh: '项目' };
export const sideNote: Bi = {
  en: 'SELECTED WORK / PROJECT ARCHIVE',
  zh: '精选工作 / 项目归档',
};

export const hero = {
  eyebrow: { en: 'Selected Work', zh: '精选工作' } as Bi,
  title: { en: 'Work & Projects', zh: '工作与项目' } as Bi,
  lead: {
    en: 'Starting from native iOS development, my work has extended into Hybrid architecture, cross-platform apps, and web frontends. Below is a collection of the products, client capabilities, and projects I have helped build.',
    zh: '从 iOS 原生开发出发，逐步延伸至 Hybrid 架构、跨端应用与 Web 前端。以下整理了参与建设的产品业务、客户端能力和代表性项目实践。',
  } as Bi,
  tags: ['iOS Development', 'Hybrid Architecture', 'Cross-platform', 'Web Development'],
};

export const sections = {
  experience: {
    number: '01 /',
    title: { en: 'Experience', zh: '工作经历' } as Bi,
    sub: { en: 'Roles and business scope', zh: '工作经历与业务范围' } as Bi,
  },
  projects: {
    number: '02 /',
    title: { en: 'Projects', zh: '项目' } as Bi,
    sub: { en: 'Selected project work', zh: '代表性项目实践' } as Bi,
  },
};

export type Experience = {
  date: string;
  type: string;
  title: Bi;
  summary: Bi;
  groups: { title: Bi; text: Bi }[];
};

export const experiences: Experience[] = [
  {
    date: '2019.03 — 2026.12',
    type: 'iOS · Hybrid · Web',
    title: { en: 'Fresh grocery e-commerce platform', zh: '生鲜电商平台' },
    summary: {
      en: 'Worked across the core fresh-grocery trading scenarios: iOS client, Hybrid container, mini programs, H5, the corporate website, and admin dashboards — covering client foundations and multi-platform delivery.',
      zh: '围绕生鲜电商核心交易场景，参与 iOS 客户端、Hybrid 容器、小程序、H5、企业展示型网站及管理后台建设，覆盖客户端基础能力与多端业务交付。',
    },
    groups: [
      {
        title: { en: 'iOS client and modularization', zh: 'iOS 客户端与模块化建设' },
        text: {
          en: 'Took part in componentization and module splitting with CocoaPods, extracting base libraries, the networking layer, and shared UI components. Used protocol-based registration and a Router table for inter-module communication, and iterated on core business areas such as storefront, products, orders, and payments.',
          zh: '基于 CocoaPods 参与工程组件化与模块化拆分，抽离基础库、网络层及通用 UI 组件；采用协议注册与 Router 路由表进行模块间通信，参与商城、商品、订单和支付等核心业务迭代。',
        },
      },
      {
        title: { en: 'Hybrid architecture and mini-program container', zh: 'Hybrid 架构与小程序容器' },
        text: {
          en: 'Helped build bidirectional JSBridge communication. Implemented H5 offline resource loading with WKWebView and WKURLSchemeHandler, including ZIP download and extraction, manifest verification, version management, and rollback. Integrated and tuned the UniApp container, combining the official runtime and SDK with an in-house release pipeline to automate packaging, publishing, and delivery of mini-program bundles, with silent updates.',
          zh: '参与 JSBridge 双向通信能力建设；基于 WKWebView、WKURLSchemeHandler 实现 H5 离线资源加载，包含 ZIP 下载解压、Manifest 校验、版本管理与回滚。集成并优化 UniApp 容器，结合官方运行时 / SDK 与自建发布流程完成小程序业务包自动打包、发布和下发，支持业务资源更新及无感静默更新。',
        },
      },
      {
        title: { en: 'Multi-channel payments and QR collection', zh: '多渠道支付与扫码收款' },
        text: {
          en: 'Created payment methods dynamically through a factory driven by backend channel configuration — native WeChat and Alipay, mini-program pay, H5, UnionPay, and bank cards. Unified handling of success, failure, processing, cancellation, and pending confirmation states through block callbacks, result queries, and delegates. Also worked on merchant QR collection, routing to the right mini program or H5 by entry point and host environment, confirming final status with callbacks plus server-side queries. The related business reached a daily volume of millions of QR payments.',
          zh: '根据后台支付渠道配置，通过工厂模式动态创建微信、支付宝原生支付、小程序支付、H5、银联及银行卡等支付方式；结合 Block 回调、支付结果接口查询与 Delegate 代理统一处理成功、失败、处理中、用户取消及待确认等状态。参与商户扫码收款，根据扫码入口和宿主环境进入对应小程序或 H5，支付后结合回调与服务端查询确认状态。相关业务达到日均百万级扫码支付量级。',
        },
      },
      {
        title: { en: 'Web delivery and admin systems', zh: 'Web 多端业务与管理后台' },
        text: {
          en: 'Built the corporate marketing site with Next.js; developed the mall mini program, mall H5, and QR payment mini program and H5 with UniApp. Worked with Vue 2 / Vue 3 and React on products, orders, merchant management, statistics, and a JSON-Schema-based visual page builder.',
          zh: '基于 Next.js 开发企业展示型网站；基于 UniApp 参与商城小程序、商城 H5、扫码支付小程序与 H5 开发。使用 Vue 2 / Vue 3、React 参与商品、订单、商户管理、数据统计及 JSON Schema 可视化页面装修系统建设。',
        },
      },
      {
        title: { en: 'Tooling, monitoring, and continuous delivery', zh: '工程化、监控与持续交付' },
        text: {
          en: 'Contributed to engineering conventions such as ESLint, Prettier, Husky, and code review. The frontend shipped through a cloud CI pipeline; iOS was compiled automatically on a Mac mini build machine, uploaded to Pgyer, and announced to QA and business teams. Integrated ARMS, SLS, Umeng, and in-house analytics for error monitoring, log collection, and behavior tracking.',
          zh: '参与 ESLint、Prettier、Husky、Code Review 等工程规范建设；前端通过云效构建部署，iOS 通过 Mac mini 打包机自动编译、上传蒲公英并通知测试及业务人员。对接 ARMS、SLS、友盟及自研埋点，支持异常监控、日志采集与业务行为追踪。',
        },
      },
    ],
  },
  {
    date: '2016.04 — 2018.10',
    type: 'iOS Development',
    title: { en: 'Online education and paid knowledge platform', zh: '在线教育与知识付费平台' },
    summary: {
      en: 'Joined the iOS client from day one, owning the base architecture, shared components, and core business. The product covered short courses, paid long-form VOD, live classrooms, and a Timeline feed.',
      zh: '参与 iOS 客户端从 0 到 1 建设，负责基础架构、公共组件及核心业务开发，产品涵盖短时知识课程、付费长视频点播、直播课堂与 Timeline 信息流。',
    },
    groups: [
      {
        title: { en: 'Client foundation', zh: '客户端基础架构' },
        text: {
          en: 'Set up the project architecture, module boundaries, and reusable UI components, along with networking, data flow, and navigation foundations.',
          zh: '参与项目基础架构搭建、功能模块划分、通用 UI 组件封装，以及网络请求、数据交互和页面导航等基础能力建设。',
        },
      },
      {
        title: { en: 'Audio/video courses and streaming', zh: '音视频课程与流媒体播放' },
        text: {
          en: 'Wrapped a player on top of AVPlayer with play, pause, seeking, and fullscreen support; handled buffering, playback failures, and network switching. Supported HLS / M3U8 with server-provided encrypted playlists and video segments.',
          zh: '基于 AVPlayer 封装播放器，实现播放、暂停、进度控制和全屏播放；处理缓冲状态、播放失败及网络切换。适配 HLS / M3U8 播放协议，对接服务端提供的加密播放列表与视频分片。',
        },
      },
      {
        title: { en: 'Apple IAP course purchases', zh: 'Apple IAP 课程购买' },
        text: {
          en: 'Integrated Apple In-App Purchase for course purchases and payment result handling; submitted receipts to the server for secondary verification, which then unlocked access to paid content.',
          zh: '接入 Apple In-App Purchase（IAP，苹果应用内购买），完成课程商品购买及支付结果处理；将 App Store 内购凭证提交服务端二次校验，由服务端确认购买状态并衔接付费内容访问。',
        },
      },
      {
        title: { en: 'Live streaming and content feed', zh: '直播与内容信息流' },
        text: {
          en: 'Integrated a third-party live service into the client, building basic live interactions along with danmaku and engagement; developed the Timeline content feed and related interactions.',
          zh: '基于第三方直播服务完成客户端直播接入，实现直播页面基础交互及弹幕展示、互动；参与 Timeline 信息流内容列表与相关业务交互开发。',
        },
      },
    ],
  },
  {
    date: '2015.06 — 2016.03',
    type: 'iOS · LBS',
    title: { en: 'Fresh grocery O2O platform', zh: '生鲜电商 O2O 平台' },
    summary: {
      en: 'Developed iOS apps for both customers and field staff, covering fresh-grocery trading, local community services, map positioning, field staff management, and community delivery.',
      zh: '参与用户端与业务员端 iOS 应用开发，围绕生鲜商品交易、本地社区服务、地图定位、外勤人员管理及社区配送开展功能建设。',
    },
    groups: [
      {
        title: { en: 'Customer app: commerce and community', zh: '用户端电商与本地社区服务' },
        text: {
          en: 'Built the storefront home, product detail, cart, checkout, third-party payments, and profile. Integrated the Baidu Map SDK for positioning, nearby merchants, place search, and route display, with hand-off to the Baidu Maps app for navigation.',
          zh: '参与商城首页、商品详情、购物车、订单结算、第三方支付及个人中心开发；集成百度地图 SDK，实现定位、周边商家展示、地点搜索和路线展示，并支持唤起百度地图进行外部导航。',
        },
      },
      {
        title: { en: 'Field staff tracking and routes', zh: '业务员后台定位与轨迹管理' },
        text: {
          en: 'Implemented check-in and continuous background location for field staff, recording all-day tracks and uploading them on a schedule. Historical coordinates were drawn on the map, and admins could query tracks by staff member and date.',
          zh: '实现业务员外勤打卡及 App 后台持续定位，记录全天活动轨迹并定时上传；将历史坐标绘制到地图，支持管理端按业务员和日期查询历史轨迹。',
        },
      },
      {
        title: { en: 'Community sharing and mutual-aid delivery', zh: '社区资源共享与互助配送' },
        text: {
          en: 'Worked on crowdsourced community delivery: entry points and status views for shared neighborhood resources and neighbor-to-neighbor delivery, backed by location services.',
          zh: '参与社区众包式配送业务开发，围绕社区资源共享和邻里互助场景提供配送服务入口及配送状态展示，并结合地图位置服务提供地理信息支持。',
        },
      },
    ],
  },
];

export type Project = {
  index: string;
  symbol: string;
  title: Bi;
  desc: Bi;
  tags: string[];
};

export const projects: Project[] = [
  {
    index: 'PROJECT / 01',
    symbol: '⌘',
    title: { en: 'Hybrid H5 offline resource system', zh: 'Hybrid H5 离线资源体系' },
    desc: {
      en: 'Built offline loading for H5 static assets: ZIP download and extraction, local resource mapping, manifest verification, version management, and rollback. Assets are served through WKURLSchemeHandler while in-page GET / POST requests keep their original handling; updates are full-package rather than incremental.',
      zh: '围绕 H5 静态资源离线加载，建设 ZIP 下载与解压、本地资源映射、Manifest 清单校验、版本管理及异常回滚流程。基于 WKURLSchemeHandler 返回本地资源，H5 内部业务 GET / POST 请求保持原有处理方式；采用整包更新，不支持增量更新。',
    },
    tags: ['WKWebView', 'WKURLSchemeHandler', 'JSBridge', 'Manifest'],
  },
  {
    index: 'PROJECT / 02',
    symbol: '⇄',
    title: { en: 'Multi-channel payments and QR collection', zh: '多渠道支付与扫码收款' },
    desc: {
      en: 'Payment methods are created through a factory based on backend configuration, with a unified entry point and parameter passing. Block callbacks, delegates, and result queries handle success, failure, processing, cancellation, and pending states. Merchant QR codes are routed by entry point and host environment, with server-side queries confirming the final status.',
      zh: '根据后台配置通过工厂模式创建支付方式，统一封装支付入口与参数传递；结合 Block 回调、Delegate 代理及支付结果接口查询，处理成功、失败、处理中、用户取消和待确认等状态。围绕商户收款码和不同扫码宿主环境进行入口分发，并通过服务端查询确认最终支付状态。',
    },
    tags: ['WeChat Pay', 'Alipay', 'H5 Pay', 'UnionPay', 'Payment Flow'],
  },
  {
    index: 'PROJECT / 03',
    symbol: '▶',
    title: { en: 'Paid knowledge video playback', zh: '知识付费视频播放' },
    desc: {
      en: 'A course player built on AVPlayer, adapted for encrypted HLS / M3U8 streams; Apple IAP purchases with server-side receipt verification to unlock courses.',
      zh: '基于 AVPlayer 封装课程播放器，适配 HLS / M3U8 加密视频资源；接入 Apple IAP 课程购买，将内购凭证提交服务端二次校验，由服务端确认课程购买状态。',
    },
    tags: ['AVPlayer', 'HLS', 'M3U8', 'Apple IAP'],
  },
  {
    index: 'PROJECT / 04',
    symbol: '⌖',
    title: { en: 'LBS maps and field tracking', zh: 'LBS 地图与外勤轨迹管理' },
    desc: {
      en: 'Integrated Baidu Map for positioning and display, nearby merchant search, routes, and external navigation. The field app continuously records daily tracks and uploads them on a schedule, while admins review history by staff member and date.',
      zh: '集成百度地图定位与地图展示能力，支持周边商家检索、路线展示及外部导航；业务员端持续采集全天定位轨迹并定时上传，管理端可按人员和日期查看历史轨迹。',
    },
    tags: ['Baidu Map SDK', 'Background Location', 'Track Visualization'],
  },
  {
    index: 'PROJECT / 05',
    symbol: '▦',
    title: { en: 'Multi-platform commerce and operations', zh: '商城多端业务与运营后台' },
    desc: {
      en: 'Covered the corporate website, mall mini program, mall H5, and QR payment mini program / H5. Worked on campaigns, home page building, product detail, and order flows, plus product, order, merchant, and analytics back-office systems.',
      zh: '覆盖企业展示型网站、商城小程序、商城 H5、扫码支付小程序及 H5。参与活动营销、首页装修、商品详情与订单流程，并参与商品、订单、商户管理和数据统计后台建设。',
    },
    tags: ['Next.js', 'UniApp', 'Vue', 'React'],
  },
  {
    index: 'PROJECT / 06',
    symbol: '◫',
    title: { en: 'Visual page building and delivery', zh: '可视化页面装修与工程交付' },
    desc: {
      en: 'Worked on a JSON-Schema-based page configuration system supporting drag-and-drop, canvas preview, and configuration delivery; paired with automated frontend builds and iOS packaging, plus multi-platform logging and analytics. Monitoring covered JS exceptions, API errors, native crashes, and jank.',
      zh: '参与基于 JSON Schema 的页面配置系统，支持组件拖拽、画布预览和配置下发；配合前端自动构建部署、iOS 自动打包分发，以及多端日志监控和业务埋点；监控范围涉及 JS 异常、接口错误、原生 Crash 与卡顿问题定位。',
    },
    tags: ['JSON Schema', 'CI/CD', 'ARMS', 'SLS'],
  },
];

export const endNote: Bi = {
  en: 'END OF SELECTED WORK · EXPERIENCE & PROJECTS',
  zh: '以上为精选工作与项目',
};
