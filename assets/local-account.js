const sessionKey = 'teax.local.member.v1';
const alphabet = /^[A-Za-z]{6,32}$/;
let database;

function result(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function connect() {
  if (!database) {
    const request = indexedDB.open('teax-local-accounts', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('members', { keyPath: 'key' });
      request.result.createObjectStore('signins', { autoIncrement: true });
    };
    database = result(request).catch(error => { database = null; throw error; });
  }
  return database;
}

async function lookup(key) {
  const db = await connect();
  return result(db.transaction('members').objectStore('members').get(key));
}

async function derive(password, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' }, key, 256);
  return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function authenticate(name, password, joining) {
  if (!alphabet.test(name)) throw new Error('name');
  if (password.length < 12 || password.length > 128) throw new Error('password');
  const key = name.toLowerCase();
  const db = await connect();
  let member;
  if (joining) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    member = { key, name, salt, digest: await derive(password, salt) };
  } else {
    member = await lookup(key);
    if (!member || await derive(password, member.salt) !== member.digest) throw new Error('incorrect');
  }
  const time = new Date().toISOString();
  if (joining) member.createdAt = time;
  member.lastLoginAt = time;
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(['members', 'signins'], 'readwrite');
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error?.name === 'ConstraintError' ? new Error('taken') : transaction.error);
    const members = transaction.objectStore('members');
    if (joining) members.add(member); else members.put(member);
    transaction.objectStore('signins').add({ key, time });
  });
  return { key, name: member.name, createdAt: member.createdAt, lastLoginAt: time };
}

const copy = (fa, en) => '<span class="local-copy" lang="fa">' + fa + '</span><span class="local-copy" lang="en">' + en + '</span>';
const errors = {
  name: copy('نام کاربری باید ۶ تا ۳۲ حرف انگلیسی باشد.', 'Use 6 to 32 English letters.'),
  password: copy('گذرواژه باید ۱۲ تا ۱۲۸ نویسه باشد.', 'Use a password of 12 to 128 characters.'),
  taken: copy('این نام قبلاً در این مرورگر ثبت شده. وارد شو یا نام دیگری انتخاب کن.', 'That name is already registered in this browser. Sign in or choose another name.'),
  incorrect: copy('نام کاربری یا گذرواژه درست نیست.', 'The username or password is incorrect.'),
  storage: copy('ورود به اتصال امن و فضای ذخیرهٔ مرورگر نیاز دارد. سایت را با HTTPS باز کن و اجازهٔ ذخیره‌سازی بده.', 'Sign-in requires HTTPS and browser storage. Open the secure site and allow storage.')
};

export function mount(menu, language, light) {
  const root = document.documentElement;
  const entry = document.createElement('main');
  entry.className = 'local-entry';
  entry.innerHTML = '<section class="local-card" aria-labelledby="local-title"><div class="local-head"><b class="brand" dir="ltr">TEAX AI</b><div class="local-prefs"><button class="control" type="button" data-lang>' + copy('English', 'فارسی') + '</button><button class="control" type="button" data-theme-toggle>' + copy('حالت روشن', 'Light mode') + '</button></div></div>'
    + '<h1 id="local-title"></h1><form class="local-form"><label for="local-name">' + copy('نام کاربری', 'Username') + '</label><input id="local-name" dir="ltr" required minlength="6" maxlength="32" pattern="[A-Za-z]{6,32}" autocomplete="username" autocapitalize="none" spellcheck="false" aria-describedby="local-name-hint"><small id="local-name-hint">' + copy('۶ تا ۳۲ حرف انگلیسی؛ مثلاً Setareh. حروف بزرگ و کوچک فرقی ندارند.', 'Use 6 to 32 English letters, e.g. Setareh. Names are case-insensitive.') + '</small>'
    + '<label for="local-pass">' + copy('گذرواژه', 'Password') + '</label><input id="local-pass" type="password" required dir="auto" minlength="12" maxlength="128" aria-describedby="local-pass-hint"><small id="local-pass-hint">' + copy('۱۲ تا ۱۲۸ نویسه. برای این حساب نمایشی یک رمز جدا انتخاب کن.', '12 to 128 characters. Use a separate password for this demo account.') + '</small><p class="local-error" role="alert"></p><button class="primary" type="submit"></button></form>'
    + '<button class="control local-alt" type="button"></button><p class="local-note">' + copy('ورود نمایشی است. حساب و زمان‌های ورود فقط در همین مرورگر ذخیره می‌شوند و به گیت‌هاب فرستاده نمی‌شوند.', 'Demo sign-in. Your account and sign-in times stay in this browser and are never sent to GitHub.') + '</p></section>';
  document.body.prepend(entry);
  const form = entry.querySelector('form');
  const name = form.querySelector('#local-name');
  const password = form.querySelector('#local-pass');
  const submit = form.querySelector('[type="submit"]');
  const alert = form.querySelector('[role="alert"]');
  const mode = entry.querySelector('.local-alt');
  const profile = document.createElement('div');
  profile.className = 'local-profile';
  profile.innerHTML = '<bdi></bdi><small>' + copy('تاریخ ثبت‌نام: ', 'Registered: ') + '<time></time></small><small>' + copy('آخرین ورود: ', 'Last sign-in: ') + '<time></time></small><button type="button" class="control">' + copy('خروج', 'Sign out') + '</button>';
  menu.querySelector('.settings-panel').append(profile);
  const themeButton = entry.querySelector('[data-theme-toggle]');
  function prefs() { themeButton.setAttribute('aria-pressed', String(light.checked)); }
  entry.querySelector('[data-lang]').onclick = () => {
    language.value = root.lang === 'en' ? 'fa' : 'en';
    language.dispatchEvent(new Event('change'));
  };
  themeButton.onclick = () => light.click();
  light.addEventListener('change', prefs);
  prefs();
  let joining = false;
  function setMode(value) {
    joining = value;
    entry.querySelector('h1').innerHTML = joining ? copy('حساب تیکس بساز', 'Create a Teax account') : copy('ورود به تیکس', 'Sign in to Teax');
    submit.innerHTML = joining ? copy('ساخت حساب و ورود', 'Create account and sign in') : copy('ورود', 'Sign in');
    mode.innerHTML = joining ? copy('حساب داری؟ وارد شو', 'Already registered? Sign in') : copy('اولین بارته؟ حساب بساز', 'New here? Create an account');
    password.autocomplete = joining ? 'new-password' : 'current-password';
    password.value = '';
    alert.replaceChildren();
  }
  mode.onclick = () => { setMode(!joining); name.focus(); };
  function gate() {
    delete root.dataset.localMember;
    entry.hidden = false;
    profile.hidden = true;
    menu.open = false;
    setMode(false);
    name.focus({ preventScroll: true });
  }
  function admit(member, focus) {
    profile.querySelector('bdi').textContent = member.name;
    const times = profile.querySelectorAll('time');
    function dates() {
      [member.createdAt, member.lastLoginAt].forEach((value, index) => {
        times[index].dateTime = value;
        times[index].textContent = new Date(value).toLocaleString(root.lang);
      });
    }
    dates();
    language.onchange = dates;
    root.dataset.localMember = '';
    entry.hidden = true;
    profile.hidden = false;
    if (focus) {
      const heading = document.querySelector('main:not(.local-entry) h1');
      if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
    }
    if (location.hash.length > 1) {
      try { document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView(); } catch {}
    }
  }
  form.onsubmit = async event => {
    event.preventDefault();
    if (submit.disabled) return;
    submit.disabled = mode.disabled = true;
    alert.replaceChildren();
    try {
      sessionStorage.setItem(sessionKey + '.check', '1');
      sessionStorage.removeItem(sessionKey + '.check');
      const member = await authenticate(name.value, password.value, joining);
      sessionStorage.setItem(sessionKey, member.key);
      form.reset();
      admit(member, true);
    } catch (error) {
      alert.innerHTML = errors[error?.message] || errors.storage;
    } finally { submit.disabled = mode.disabled = false; }
  };
  profile.querySelector('button').onclick = () => {
    try { sessionStorage.removeItem(sessionKey); } finally { form.reset(); gate(); }
  };
  async function restore() {
    gate();
    try {
      const key = sessionStorage.getItem(sessionKey);
      if (key) {
        const member = await lookup(key);
        if (member && sessionStorage.getItem(sessionKey) === key) admit(member, false);
      }
    } catch { alert.innerHTML = errors.storage; }
  }
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  restore();
}
