(() => {
  const host = document.querySelector('[data-profile-settings]');
  if (!host) return;
  const root = document.documentElement;
  const preference = key => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const remember = (key, value) => {
    try { localStorage.setItem(key, value); } catch {}
  };
  const account = host.querySelector('.account-bar');
  const demoModule = new URL('local-account.js', document.currentScript.src);
  const menu = document.createElement('details');
  menu.className = 'settings-menu';
  menu.innerHTML = `<summary class="control settings-trigger">
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="3.5"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>
    <span data-en="Profile">پروفایل</span></summary>
    <div class="settings-panel"><label for="site-language" data-en="Language">زبان</label>
    <select class="control" id="site-language"><option lang="fa" value="fa">فارسی</option><option lang="en" value="en">English</option></select>
    <label class="settings-theme"><span data-en="Light mode">حالت روشن</span>
    <input type="checkbox" role="switch" id="site-light"></label></div>`;
  if (account) menu.querySelector('.settings-panel').append(account);
  host.replaceChildren(menu);
  const language = menu.querySelector('select');
  const light = menu.querySelector('input');
  const strings = Array.from(document.querySelectorAll('[data-en]'), element => {
    const persian = [...element.childNodes];
    return {element, persian, english: document.createTextNode(element.dataset.en)};
  });
  const attributes = [];
  for (const key of ['aria-label', 'alt', 'content']) {
    for (const element of document.querySelectorAll('[data-en-' + key + ']')) {
      attributes.push({element, key, fa: element.getAttribute(key), en: element.getAttribute('data-en-' + key)});
    }
  }
  function setLanguage(value) {
    const en = value === 'en';
    root.lang = language.value = en ? 'en' : 'fa';
    root.dir = en ? 'ltr' : 'rtl';
    for (const item of strings) {
      if (en) item.element.replaceChildren(item.english);
      else item.element.replaceChildren(...item.persian);
    }
    for (const item of attributes) item.element.setAttribute(item.key, en ? item.en : item.fa);
  }
  function setTheme(value) {
    light.checked = value === 'light';
    root.dataset.theme = light.checked ? 'light' : 'dark';
  }
  language.addEventListener('change', () => {
    setLanguage(language.value);
    remember('language', language.value);
  });
  light.addEventListener('change', () => {
    setTheme(light.checked ? 'light' : 'dark');
    remember('theme', root.dataset.theme);
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  function restore() {
    setLanguage(preference('language'));
    setTheme(preference('theme'));
  }
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  window.addEventListener('storage', event => {
    if (!event.key || event.key === 'language' || event.key === 'theme') restore();
  });
  restore();
  if (!account && !document.body.classList.contains('account-page')) {
    import(demoModule.href).then(({ mount }) => mount(menu, language, light)).catch(() => {
      const notice = document.createElement('p');
      notice.className = 'local-entry';
      notice.setAttribute('role', 'alert');
      notice.textContent = root.lang === 'en'
        ? 'The sign-in form could not load. Refresh this page to try again.'
        : 'فرم ورود بارگیری نشد. صفحه را دوباره بارگیری کن.';
      document.body.prepend(notice);
    });
  }
})();
