// 站点 UI 文案字典：中英文
export const languages = ['en', 'zh'] as const;
export type Lang = (typeof languages)[number];

export const defaultLang: Lang = 'en';

export const ui = {
  en: {
    'nav.home': 'Home',
    'nav.blog': 'Blog',
    'nav.about': 'About',
    'nav.email': 'Email',
    'nav.theme': 'Toggle theme',
    'nav.language': 'Switch language',

    'footer.home': 'Home',
    'footer.blog': 'Blog',
    'footer.about': 'About',
    'footer.cat': 'A sleeping pixel cat',

    'blog.metaTitle': 'Blog',
    'blog.metaDesc': 'All blog posts',
    'blog.heading': 'All posts',
    'blog.all': 'All',
    'blog.empty': 'No posts found.',
    'blog.count.one': '{n} post',
    'blog.count.other': '{n} posts',

    'about.metaTitle': 'About',
    'about.metaDesc': 'A little about me',
    'about.hi': "Hi, I'm shin",
    'about.tagline': 'iOS & Web Developer',
    'about.section1': 'About me',
    'about.p1':
      "I'm a developer with 10 years of experience across iOS and the web. I've worked on client architecture, hybrid containers, payment modules, and engineering tooling — and I still enjoy taking an idea all the way to production.",
    'about.p2':
      'This blog is where I write about programming, design, and life — technical notes, learning logs, project retrospectives, and the occasional non-technical thought.',
    'about.skill.miniprogram': 'WeChat Mini Program',
    'about.stack': 'Tech Stack',

    'notfound.metaTitle': 'Page not found',
    'notfound.metaDesc': 'This page could not be found',
    'notfound.title': 'Lost in the rain',
    'notfound.desc': 'This link may have drifted away, or the page has moved. Check the address, or head back home.',
    'notfound.home': 'Back home',
    'notfound.blog': 'Read the blog',
  },
  zh: {
    'nav.home': '首页',
    'nav.blog': '博客',
    'nav.about': '关于',
    'nav.email': '邮箱',
    'nav.theme': '切换主题',
    'nav.language': '切换语言',

    'footer.home': '首页',
    'footer.blog': '博客',
    'footer.about': '关于',
    'footer.cat': '一只正在睡觉的像素小猫',

    'blog.metaTitle': '博客',
    'blog.metaDesc': '所有博客文章',
    'blog.heading': '全部文章',
    'blog.all': '全部',
    'blog.empty': '没有找到相关文章',
    'blog.count.one': '共 {n} 篇',
    'blog.count.other': '共 {n} 篇',

    'about.metaTitle': '关于我',
    'about.metaDesc': '了解一下我',
    'about.hi': '你好，我是 shin',
    'about.tagline': 'iOS / Web 前端开发工程师',
    'about.section1': '关于我',
    'about.p1':
      '我是一名有 10 年经验的双端开发者，长期从事 iOS 原生与 Web 前端开发。做过客户端组件化、Hybrid 容器、支付模块和工程化建设，也喜欢把一个想法一路做到上线。',
    'about.p2':
      '这个博客用来记录我在编程、设计和生活中的思考——技术笔记、学习记录、项目复盘，以及一些不那么技术的想法。',
    'about.skill.miniprogram': '微信小程序',
    'about.stack': '技术栈',

    'notfound.metaTitle': '页面走丢了',
    'notfound.metaDesc': '没有找到这个页面',
    'notfound.title': '页面被雨冲走了',
    'notfound.desc': '这条链接可能飘走了，也可能是页面搬了家。检查一下地址，或者回到首页。',
    'notfound.home': '回到首页',
    'notfound.blog': '去看看博客',
  },
} as const;

export type UIKey = keyof (typeof ui)['en'];

export const getLang = (): Lang => {
  try {
    const saved = localStorage.getItem('lang');
    if (saved === 'en' || saved === 'zh') return saved;
  } catch {}
  return defaultLang;
};

export const t = (key: UIKey, lang: Lang = getLang()): string => {
  return ui[lang][key] ?? ui[defaultLang][key] ?? key;
};
