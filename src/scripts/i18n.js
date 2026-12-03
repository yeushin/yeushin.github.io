// 客户端 i18n：应用文案、持久化语言选择、广播 languagechange 事件
import { getLang, t } from '../i18n/ui';

const apply = (lang) => {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n, lang);
  });

  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml, lang);
  });

  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    el.setAttribute('aria-label', t(el.dataset.i18nAria, lang));
  });

  const title = document.querySelector('[data-i18n-title]');
  if (title) {
    document.title = t(title.dataset.i18nTitle, lang);
  }

  const desc = document.querySelector('meta[data-i18n-meta]');
  if (desc) {
    desc.setAttribute('content', t(desc.dataset.i18nMeta, lang));
  }

  document.dispatchEvent(new CustomEvent('languagechange', { detail: { lang } }));
};

const toggle = document.getElementById('lang-toggle');
toggle?.addEventListener('click', () => {
  const next = getLang() === 'zh' ? 'en' : 'zh';
  try {
    localStorage.setItem('lang', next);
  } catch {}
  apply(next);
});

apply(getLang());
