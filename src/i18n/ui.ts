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
    'about.p1': 'Hello, welcome to my blog.',
    'about.p2':
      'A developer who loves programming — curious about technology and enjoys the process of creating.',
    'about.p3':
      'This is where I record my thoughts on tech, design, and life: sometimes something learned, sometimes a project retrospective, sometimes just a spark of insight from a passing moment.',
    'about.p4':
      'I hope to leave a trail of thinking in words, so that every exploration can be traced back.',
    'about.note': 'Stay curious, keep creating.',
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
    'about.p1': '你好，欢迎来到我的博客。',
    'about.p2': '一名热爱编程的开发者，喜欢探索技术，也享受创造的过程。',
    'about.p3':
      '这里记录着我在技术、设计与生活中的点滴思考。有时是一次学习的收获，有时是一个项目的总结，也可能只是某个瞬间的灵感与感悟。',
    'about.p4': '希望通过文字留下思考，也让每一次探索都有迹可循。',
    'about.note': 'Stay curious, keep creating.',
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
