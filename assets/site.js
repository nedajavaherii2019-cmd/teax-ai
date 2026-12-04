(() => {
  const root = document.documentElement;
  const byId = id => document.getElementById(id);

  function read(key) {
    try { return window.localStorage.getItem(key); }
    catch { return null; }
  }

  function save(key, value) {
    try {
      if (value) window.localStorage.setItem(key, value);
      else window.localStorage.removeItem(key);
    } catch {}
  }

  const themeButton = byId('theme-btn');
  const language = byId('language');
  let locale = language && read('language') === 'en' ? 'en' : 'fa';
  let theme = read('theme') === 'light' ? 'light' : 'dark';
  const label = (fa, en) => locale === 'fa' ? fa : en;

  function renderTheme() {
    root.dataset.theme = theme;
    const next = theme === 'dark'
      ? label('استفاده از حالت روشن', 'Use light theme')
      : label('استفاده از حالت تیره', 'Use dark theme');
    themeButton.setAttribute('aria-label', next);
    themeButton.title = next;
  }

  renderTheme();
  themeButton.hidden = false;
  themeButton.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    save('theme', theme);
    renderTheme();
  });

  if (!language) return;
  const translations = Array.from(document.querySelectorAll('[data-en]'),
    element => ({element, fa: element.textContent, en: element.dataset.en}));
  const faTitle = document.title;

  function renderLanguage() {
    root.lang = locale;
    root.dir = locale === 'en' ? 'ltr' : 'rtl';
    language.value = locale;
    document.title = locale === 'fa' ? faTitle : 'Teax AI | Field Guide';
    translations.forEach(item => { item.element.textContent = item[locale]; });
    renderTheme();
  }

  language.addEventListener('change', () => {
    locale = language.value === 'en' ? 'en' : 'fa';
    save('language', locale);
    renderLanguage();
  });

  renderLanguage();
  language.hidden = false;
})();
