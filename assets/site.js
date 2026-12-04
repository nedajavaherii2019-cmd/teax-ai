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
  const profile = byId('profile');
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

  if (!language || !profile) return;
  const button = byId('profile-btn');
  const panel = byId('profile-panel');
  const input = byId('username');
  const status = byId('profile-status');
  const clearButton = byId('clear-name');
  const translations = Array.from(document.querySelectorAll('[data-en]'),
    element => ({element, fa: element.textContent, en: element.dataset.en}));
  const faTitle = document.title;
  let name = (read('username') || '').trim().slice(0, 40);

  function renderProfile() {
    const caption = label('تنظیمات نام نمایشی', 'Display name settings');
    button.setAttribute('aria-label', name ? caption + ': ' + name : caption);
    button.title = button.getAttribute('aria-label');
    input.value = name;
    clearButton.disabled = !name;
  }

  function renderLanguage() {
    root.lang = locale;
    root.dir = locale === 'en' ? 'ltr' : 'rtl';
    language.value = locale;
    document.title = locale === 'fa' ? faTitle : 'Teax AI | Field Guide';
    translations.forEach(item => { item.element.textContent = item[locale]; });
    status.textContent = '';
    renderTheme();
    renderProfile();
  }

  function setOpen(open, returnFocus = false) {
    panel.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    if (open) {
      input.value = name;
      input.focus();
    } else if (returnFocus) button.focus();
  }

  language.addEventListener('change', () => {
    locale = language.value === 'en' ? 'en' : 'fa';
    save('language', locale);
    renderLanguage();
  });

  button.addEventListener('click', () => setOpen(panel.hidden));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) setOpen(false, true);
  });
  document.addEventListener('click', event => {
    if (!panel.hidden && !profile.contains(event.target)) setOpen(false);
  });
  document.addEventListener('focusin', event => {
    if (!panel.hidden && !profile.contains(event.target)) setOpen(false);
  });

  function changeName(value) {
    name = value.trim().slice(0, 40);
    save('username', name);
    renderProfile();
    status.textContent = name
      ? label('نام نمایشی شما: ', 'Your display name: ') + name
      : label('نام نمایشی پاک شد.', 'Display name cleared.');
    setOpen(false, true);
  }

  panel.addEventListener('submit', event => {
    event.preventDefault();
    changeName(input.value);
  });
  clearButton.addEventListener('click', () => changeName(''));
  renderLanguage();
  language.hidden = false;
  profile.hidden = false;
})();
