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
    'about.tagline': 'Software Developer',
    'about.section1': 'About this blog',
    'about.p1':
      'This is my personal blog, where I write about programming, design, and life. Expect technical notes, learning logs, project retrospectives, and the occasional non-technical thought.',
    'about.p2':
      'Built with <strong>Astro</strong>, with some WebGL effects on the homepage powered by <strong>Three.js</strong>. Deployed on <strong>GitHub Pages</strong>.',
    'about.stack': 'Tech Stack',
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
    'about.tagline': '软件开发',
    'about.section1': '关于这个博客',
    'about.p1':
      '这里是我的个人博客，记录我在编程、设计和生活中的所思所感。技术博客、学习笔记、项目复盘，以及一些不那么技术的想法。',
    'about.p2':
      '本站使用 <strong>Astro</strong> 搭建，首页用 <strong>Three.js</strong> 做了一些 WebGL 动效，部署在 <strong>GitHub Pages</strong> 上。',
    'about.stack': '技术栈',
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
