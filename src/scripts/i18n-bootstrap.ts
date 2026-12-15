// 首屏 i18n：构建时把文案字典和渲染逻辑拼成一段内联脚本
// 脚本插在 body 末尾，HTML 解析阶段同步执行（早于首次绘制），
// 因此切换页面时不会出现「先英文、后中文」的闪烁
import { defaultLang, languages, ui } from '../i18n/ui';

// 序列化字典；转义 < 避免文案中出现 </script> 时截断内联脚本
const dict = JSON.stringify(ui).replace(/</g, '\\u003c');

export const i18nBootstrap = `(function () {
  var DICT = ${dict};
  var DEFAULT_LANG = ${JSON.stringify(defaultLang)};
  var LANGS = ${JSON.stringify(languages)};

  function readLang() {
    try {
      var saved = localStorage.getItem('lang');
      if (LANGS.indexOf(saved) !== -1) return saved;
    } catch (e) {}
    return DEFAULT_LANG;
  }

  function t(key, lang) {
    var table = DICT[lang] || DICT[DEFAULT_LANG];
    return (table && table[key]) || DICT[DEFAULT_LANG][key] || key;
  }

  // 同步渲染：文案、aria-label、标题、描述，以及页面内联的 data-zh 内容
  function apply(lang) {
    var root = document.documentElement;
    root.lang = lang === 'zh' ? 'zh-CN' : 'en';
    root.setAttribute('data-lang', lang);

    var i;
    var nodes = document.querySelectorAll('[data-i18n]');
    for (i = 0; i < nodes.length; i++) {
      nodes[i].textContent = t(nodes[i].getAttribute('data-i18n'), lang);
    }

    var htmlNodes = document.querySelectorAll('[data-i18n-html]');
    for (i = 0; i < htmlNodes.length; i++) {
      htmlNodes[i].innerHTML = t(htmlNodes[i].getAttribute('data-i18n-html'), lang);
    }

    var ariaNodes = document.querySelectorAll('[data-i18n-aria]');
    for (i = 0; i < ariaNodes.length; i++) {
      ariaNodes[i].setAttribute('aria-label', t(ariaNodes[i].getAttribute('data-i18n-aria'), lang));
    }

    var title = document.querySelector('[data-i18n-title]');
    if (title) document.title = t(title.getAttribute('data-i18n-title'), lang);

    var meta = document.querySelector('meta[data-i18n-meta]');
    if (meta) meta.setAttribute('content', t(meta.getAttribute('data-i18n-meta'), lang));

    // 页面内联双语内容：英文是服务端直出的文本，中文存放在 data-zh
    var zhNodes = document.querySelectorAll('[data-zh]');
    for (i = 0; i < zhNodes.length; i++) {
      var el = zhNodes[i];
      if (!el.hasAttribute('data-en')) {
        el.setAttribute('data-en', (el.textContent || '').replace(/\\s+/g, ' ').trim());
      }
      el.textContent = lang === 'zh' ? el.getAttribute('data-zh') : el.getAttribute('data-en');
    }

    document.dispatchEvent(new CustomEvent('languagechange', { detail: { lang: lang } }));
  }

  apply(readLang());

  var toggle = document.getElementById('lang-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var next = readLang() === 'zh' ? 'en' : 'zh';
      try {
        localStorage.setItem('lang', next);
      } catch (e) {}
      apply(next);
    });
  }

  // 多标签页同步：其它标签页切换语言后，本页也跟着更新
  window.addEventListener('storage', function (event) {
    if (event.key === 'lang') apply(readLang());
  });
})();`;
