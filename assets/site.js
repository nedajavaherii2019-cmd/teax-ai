(() => {
  const host = document.querySelector('[data-profile-settings]');
  const profile = document.querySelector('[data-profile-page]');
  if (!host && !profile) return;
  const root = document.documentElement;
  root.dataset.localMember = '';
  const preference = key => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const remember = (key, value) => {
    try { localStorage.setItem(key, value); } catch {}
  };
  const siteBase = new URL('../', document.currentScript.src);
  if (host) {
    const link = document.createElement('a');
    link.className = 'control settings-trigger';
    link.href = new URL('profile.html',siteBase).href;
    link.innerHTML = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="3.5"/><path d="M4 21a8 8 0 0 1 16 0"/></svg><span data-en="Profile">پروفایل</span>';
    host.replaceChildren(link);
  }
  initPhoto();
  const language = profile?.querySelector('#site-language');
  const light = profile?.querySelector('#site-light');
  if (profile) {
    const back = document.getElementById('profile-back');
    back.addEventListener('click',event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (window.navigation?.canGoBack || (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1)) {
        event.preventDefault();
        history.back();
      }
    });
  }
  const brand = document.querySelector('.mast .bar > .brand');
  if (brand) initGameLink(brand, siteBase);
  const renderReading = initReadingGuide(profile, siteBase);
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
    root.lang = en ? 'en' : 'fa';
    if (language) language.value = root.lang;
    root.dir = en ? 'ltr' : 'rtl';
    for (const item of strings) {
      if (en) item.element.replaceChildren(item.english);
      else item.element.replaceChildren(...item.persian);
    }
    for (const item of attributes) item.element.setAttribute(item.key, en ? item.en : item.fa);
    renderReading();
    document.dispatchEvent(new Event('teax:language'));
  }
  function setTheme(value) {
    root.dataset.theme = value === 'light' ? 'light' : 'dark';
    if (light) light.checked = root.dataset.theme === 'light';
  }
  language?.addEventListener('change', () => {
    setLanguage(language.value);
    remember('language', language.value);
  });
  light?.addEventListener('change', () => {
    setTheme(light.checked ? 'light' : 'dark');
    remember('theme', root.dataset.theme);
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

  function initPhoto() {
    const key = 'teax.profile.photo';
    const holder = profile ? profile.querySelector('.profile-avatar') : host.querySelector('.settings-trigger');
    const icon = holder.querySelector('svg');
    const image = holder.querySelector('img') || new Image(26,26);
    if (!profile) {
      image.alt = '';
      holder.prepend(image);
    }
    const choose = profile?.querySelector('#photo-choose');
    const remove = profile?.querySelector('#photo-remove');
    function refresh() {
      const value = preference(key) || '';
      const saved = /^data:image\/(webp|png);base64,/.test(value);
      if (saved) image.src = value;
      else image.removeAttribute('src');
      image.hidden = !saved;
      icon.style.display = saved ? 'none' : '';
      if (profile) {
        choose.firstElementChild.hidden = saved;
        choose.lastElementChild.hidden = !saved;
        remove.hidden = !saved;
      }
    }
    refresh();
    window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
    window.addEventListener('storage', event => { if (!event.key || event.key === key) refresh(); });
    if (!profile) return;

    const picker = profile.querySelector('#photo-file');
    const status = profile.querySelector('#photo-status');
    const messages = {
      saved:['عکس ذخیره شد.','Photo saved.'],
      removed:['عکس حذف شد.','Photo removed.'],
      invalid:['یک عکس سالم با فرمت JPG، PNG یا WebP انتخاب کن.','Choose a valid JPG, PNG or WebP image.'],
      size:['حجم عکس باید حداکثر ۱۲ مگابایت باشه.','Choose a photo up to 12 MB.'],
      storage:['مرورگر نتونست تغییر رو ذخیره کنه. فضای ذخیره‌سازی رو بررسی کن.','Unable to save changes. Check your browser storage.']
    };
    let message = '';
    function announce(next) {
      message = next;
      status.classList.toggle('error', ['invalid','size','storage'].includes(next));
      status.textContent = next ? messages[next][root.lang === 'en' ? 1 : 0] : '';
    }
    document.addEventListener('teax:language', () => announce(message));
    function save(value) {
      try {
        if (value) localStorage.setItem(key,value);
        else localStorage.removeItem(key);
      } catch {
        announce('storage');
        return;
      }
      refresh();
      announce(value ? 'saved' : 'removed');
    }
    choose.addEventListener('click', () => picker.click());
    remove.addEventListener('click', () => {
      save(null);
      if (remove.hidden) choose.focus();
    });
    picker.addEventListener('change', async () => {
      const file = picker.files[0];
      picker.value = '';
      if (!file) return;
      if (!['image/jpeg','image/png','image/webp'].includes(file.type)) return announce('invalid');
      if (file.size > 12 * 1024 * 1024) return announce('size');
      choose.disabled = remove.disabled = picker.disabled = true;
      announce('');
      let bitmap;
      try {
        bitmap = await createImageBitmap(file);
        const side = Math.min(bitmap.width,bitmap.height);
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 256;
        const context = canvas.getContext('2d');
        context.imageSmoothingQuality = 'high';
        context.drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,256,256);
        save(canvas.toDataURL('image/webp',.87));
      } catch {
        announce('invalid');
      } finally {
        bitmap?.close();
        choose.disabled = remove.disabled = picker.disabled = false;
      }
    });
  }

  function initGameLink(brand, base) {
    const group = document.createElement('div');
    group.className = 'brand-game';
    const game = document.createElement('a');
    game.className = 'game-link';
    game.href = new URL('arcade.html', base).href;
    game.setAttribute('aria-label','انتخاب بازی');
    game.setAttribute('data-en-aria-label','Choose a game');
    game.innerHTML = '<svg aria-hidden="true" width="21" height="19" viewBox="0 0 24 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M7 4h10c2 0 3 2 4 5l1 5c.5 3-2 4-4 2l-3-3H9l-3 3c-2 2-4.5 1-4-2l1-5c1-3 2-5 4-5Z"/><path d="M7 7v5m-2.5-2.5h5m6-1.5h.1m2.5 3h.1"/></svg><span data-en="Game">بازی</span>';
    if (location.pathname === new URL(game.href).pathname) game.setAttribute('aria-current','page');
    brand.before(group);
    group.append(brand, game);
    initCountdown(group);
  }

  function initCountdown(group) {
    const target = Date.parse('2027-01-21T00:00:00+03:30');
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'count-trigger';
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.setAttribute('aria-label','روزشمار اول بهمن ۱۴۰۵');
    trigger.setAttribute('data-en-aria-label','Countdown to January 21, 2027');
    const shortTime = document.createElement('b');
    shortTime.dir = 'ltr';
    trigger.append(shortTime);
    group.append(trigger);
    const dialog = document.createElement('dialog');
    dialog.className = 'count-dialog';
    dialog.setAttribute('aria-label',trigger.getAttribute('aria-label'));
    dialog.setAttribute('data-en-aria-label',trigger.getAttribute('data-en-aria-label'));
    dialog.innerHTML = `
      <div class="count-parts" role="timer" aria-live="off" dir="ltr">
        <div role="group" aria-label="روز" data-en-aria-label="Days"><b></b></div>
        <div role="group" aria-label="ساعت" data-en-aria-label="Hours"><b></b></div>
        <div role="group" aria-label="دقیقه" data-en-aria-label="Minutes"><b></b></div>
        <div role="group" aria-label="ثانیه" data-en-aria-label="Seconds"><b></b></div>
        <div role="group" aria-label="صدم ثانیه" data-en-aria-label="Hundredths"><b></b></div>
      </div>
      <div class="count-actions">
        <button type="button" class="control count-close" aria-label="بستن" data-en-aria-label="Close">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6"/></svg>
        </button>
        <button type="button" class="control count-alarm" aria-pressed="false" aria-label="بوق پایان در این صفحه" data-en-aria-label="End chime on this page">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M18 9a6 6 0 0 0-12 0c0 5-2 6-2 8h16c0-2-2-3-2-8ZM10 20a2.5 2.5 0 0 0 4 0"/><path class="mute-line" d="M3 3l18 18"/></svg>
        </button>
        <span role="alert" aria-label="صدا در دسترس نیست" data-en-aria-label="Sound unavailable" hidden>
          <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4v.1"/></svg>
        </span>
      </div>`;
    document.body.append(dialog);
    const digits = dialog.querySelectorAll('.count-parts b');
    const toggle = dialog.querySelector('.count-alarm');
    const error = dialog.querySelector('[role="alert"]');
    let audio;
    let animation;
    let headerVisible = true;
    function update() {
      cancelAnimationFrame(animation);
      if (document.hidden || (!headerVisible && !dialog.open)) return;
      const remaining = Math.max(0,target-Date.now());
      const hundredths = Math.ceil(remaining/10);
      const parts = [Math.floor(hundredths/8640000),Math.floor(hundredths/360000)%24,
        Math.floor(hundredths/6000)%60,Math.floor(hundredths/100)%60,hundredths%100]
        .map(value => String(value).padStart(2,'0'));
      const time = parts.slice(0,4).join(':') + '.' + parts[4];
      if (shortTime.textContent !== time) shortTime.textContent = time;
      if (dialog.open) digits.forEach((digit,index) => {
        if (digit.textContent !== parts[index]) digit.textContent = parts[index];
      });
      if (!remaining) {
        toggle.hidden = true;
        error.hidden = true;
        return;
      }
      animation = requestAnimationFrame(update);
    }

    function disarm() {
      audio?.close().catch(() => {});
      audio = null;
      toggle.setAttribute('aria-pressed','false');
      trigger.classList.remove('armed');
    }
    toggle.addEventListener('click', async () => {
      if (audio) return disarm();
      if (Date.now() >= target) return update();
      error.hidden = true;
      toggle.disabled = true;
      try {
        const Audio = window.AudioContext || window.webkitAudioContext;
        const context = audio = new Audio();
        await context.resume();
        if (audio !== context) return;
        const start = context.currentTime + Math.max(0,target-Date.now())/1000;
        const tone = context.createOscillator();
        const volume = context.createGain();
        tone.frequency.value = 880;
        tone.connect(volume).connect(context.destination);
        volume.gain.setValueAtTime(0,start);
        volume.gain.linearRampToValueAtTime(.16,start+.02);
        volume.gain.exponentialRampToValueAtTime(.001,start+.85);
        tone.onended = () => { if (audio === context) disarm(); };
        tone.start(start);
        tone.stop(start+.9);
        toggle.setAttribute('aria-pressed','true');
        trigger.classList.add('armed');
      } catch {
        disarm();
        error.hidden = false;
      } finally {
        toggle.disabled = false;
      }
    });
    trigger.addEventListener('click',() => {
      dialog.showModal();
      update();
    });
    dialog.querySelector('.count-close').addEventListener('click',() => dialog.close());
    dialog.addEventListener('close',update);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        headerVisible = entry.isIntersecting;
        update();
      }).observe(trigger);
    }
    update();
    document.addEventListener('visibilitychange',update);
    window.addEventListener('pagehide',disarm);
  }

  function initReadingGuide(profile, base) {
    const trails = {
      sky: {title:['سفر به فضا','A trip into space'], stops:[
        ['space-what-is-space','فضا چیست؟','What is space?'],['space-stars','درون یک ستاره','Inside a star'],['space-black-holes','مرز یک سیاه‌چاله','The edge of a black hole']]},
      evidence: {title:['چطور گذشته را می‌خوانیم؟','How do we read the past?'], stops:[
        ['history-tablets','یک لوح گِلی','A clay tablet'],['history-persepolis','نقش‌های تخت جمشید','The reliefs at Persepolis'],['history-rosetta','سه خط روی یک سنگ','Three scripts on one stone']]},
      ocean: {title:['تا کف اقیانوس','Down to the ocean floor'], stops:[
        ['oceans-explore','نقشه‌برداری با صدا','Mapping with sound'],['oceans-deep','عمیق‌ترین نقطه','The deepest point'],['oceans-animals','زندگی در تاریکی','Life in the dark']]}
    };
    const choose = pair => pair[document.documentElement.lang === 'en' ? 1 : 0];
    const number = value => value.toLocaleString(document.documentElement.lang);
    const make = (tag, css) => {
      const element = document.createElement(tag);
      if (css) element.className = css;
      return element;
    };
    const articleURL = (slug, trail) => {
      const url = new URL('read/' + slug + '.html', base);
      if (trail) url.searchParams.set('trail',trail);
      return url.href;
    };
    const link = (url, words) => {
      const item = make('a'); item.href = url; item.textContent = choose(words); return item;
    };
    const entries = [];
    const storageKey = 'teax.readLater.v1';
    const validSlug = slug => typeof slug === 'string' && /^[a-z]+(?:-[a-z]+)+$/.test(slug);
    function readShelf() {
      try {
        const rows = JSON.parse(localStorage.getItem(storageKey));
        return Array.isArray(rows) ? rows.filter(row => Array.isArray(row) && row.length === 3 &&
          validSlug(row[0]) && row.slice(1).every(value => typeof value === 'string')) : [];
      } catch { return []; }
    }
    let saved = readShelf();
    const list = profile?.querySelector('.shelf-list'), shelf = profile?.querySelector('.reading-shelf');
    const saveError = ['ذخیره در این مرورگر ممکن نیست.','This browser could not save the change.'];
    function change(row, status) {
      const latest = readShelf();
      const next = latest.some(item => item[0] === row[0]) ? latest.filter(item => item[0] !== row[0]) : [row, ...latest];
      try { localStorage.setItem(storageKey, JSON.stringify(next)); }
      catch { status.textContent = choose(saveError); return false; }
      saved = next; renderShelf(); return true;
    }
    const shelfStatus = make('span','guide-status'); shelfStatus.setAttribute('role','status'); shelf?.append(shelfStatus);
    for (const article of document.querySelectorAll('article.entry')) {
      const permalink = article.querySelector('a.permalink'), heading = article.querySelector('h1,h2');
      if (!heading || !permalink) continue;
      const slug = new URL(permalink.href).pathname.split('/').pop().replace(/\.html$/,'');
      if (!validSlug(slug)) continue;
      const row = [slug, heading.textContent.trim(), heading.dataset.en || heading.querySelector('[data-en]')?.dataset.en || heading.textContent.trim()];
      const button = make('button','control bookmark-action'), status = make('span','guide-status');
      button.type = 'button'; status.setAttribute('role','status');
      heading.after(button,status);
      button.addEventListener('click', () => { status.textContent = ''; change(row,status); });
      entries.push({row,button,article});
    }
    function renderSavedList() {
      profile.querySelector('.shelf-count').textContent = '(' + number(saved.length) + ')';
      profile.querySelector('.shelf-empty').hidden = saved.length !== 0;
      list.replaceChildren();
      for (const row of saved) {
        const item = make('li'), title = row.slice(1), remove = make('button','shelf-remove');
        remove.type = 'button'; remove.textContent = choose(['حذف','Remove']);
        remove.setAttribute('aria-label',choose(['حذف از فهرست: ','Remove from list: ']) + choose(title));
        remove.addEventListener('click', () => {
          const position = Array.from(list.children).indexOf(item);
          if (change(row,shelfStatus)) {
            ((list.children[position] || list.lastElementChild)?.querySelector('button') || shelf.querySelector('h2')).focus();
          }
        });
        const articleLink = link(articleURL(row[0]),title);
        const thumbnail = make('img');
        thumbnail.loading = 'lazy';
        thumbnail.alt = '';
        thumbnail.width = 88;
        thumbnail.height = 48;
        thumbnail.addEventListener('error',()=>thumbnail.remove());
        thumbnail.src = new URL('assets/cards/' + row[0] + '.png',base).href;
        articleLink.prepend(thumbnail);
        item.append(articleLink,remove); list.append(item);
      }
    }
    function renderShelf() {
      if (profile) renderSavedList();
      for (const {row,button} of entries) {
        const active = saved.some(item => item[0] === row[0]);
        button.setAttribute('aria-pressed',String(active));
        button.textContent = active ? choose(['✓ در پروفایل ذخیره شد','✓ Saved in profile']) : choose(['＋ بعداً بخون','＋ Read later']);
        button.setAttribute('aria-label',choose(['بعداً بخون: ','Read later: ']) + choose(row.slice(1)));
      }
    }
    function syncShelf() { saved = readShelf(); renderShelf(); }
    window.addEventListener('storage',event => { if (!event.key || event.key === storageKey) syncShelf(); });
    window.addEventListener('pageshow',event => { if (event.persisted) syncShelf(); });
    const grid = document.querySelector('[data-reading-trails]');
    const trailName = new URL(location.href).searchParams.get('trail');
    const trail = Object.hasOwn(trails,trailName) ? trails[trailName] : null;
    const step = trail && document.querySelector('.solo') ? trail.stops.findIndex(stop => stop[0] === entries[0]?.row[0]) : -1;
    const trailNav = step >= 0 ? make('nav','trail-nav') : null;
    if (trailNav) {
      const article = document.querySelector('.solo .entry');
      const chapterNext = article.querySelector('.entry-next');
      if (chapterNext) chapterNext.hidden = true;
      article.after(trailNav);
    }
    function renderTrails() {
      if (grid) {
        grid.replaceChildren();
        for (const [id,path] of Object.entries(trails)) {
          const card = make('section','trail-card trail-' + id), title = make('h3'), stops = make('ol');
          title.textContent = choose(path.title);
          for (const [slug,fa,en] of path.stops) {
            const item = make('li'); item.append(link(articleURL(slug,id),[fa,en])); stops.append(item);
          }
          card.append(title,stops); grid.append(card);
        }
      }
      if (trailNav) {
        trailNav.setAttribute('aria-label',choose(['مسیر مطالعه','Reading trail']));
        const text = make('strong'), links = make('div');
        text.textContent = choose(trail.title) + ' · ' + choose(['ایستگاه ','Stop ']) + number(step+1) + choose([' از ',' of ']) + number(trail.stops.length);
        if (step > 0) links.append(link(articleURL(trail.stops[step-1][0],trailName),['ایستگاه قبلی','Previous stop']));
        const next = trail.stops[step+1];
        if (next) links.append(link(articleURL(next[0],trailName),['ایستگاه بعد: '+next[1],'Next: '+next[2]]));
        links.append(link(new URL('index.html#start-here',base).href,next ? ['همهٔ مسیرها','All trails'] : ['پایان مسیر؛ انتخاب مسیر تازه','Trail complete · Choose another']));
        trailNav.replaceChildren(text,links);
      }
    }
    const renderResume = initResume();
    return () => { renderShelf(); renderTrails(); renderResume(); };

    function initResume() {
      const key = 'teax.resume.v1', target = profile?.querySelector('.resume-target'), empty = profile?.querySelector('.resume-empty');
      const readPoint = () => {
        try {
          const point = JSON.parse(localStorage.getItem(key));
          if (point && Array.isArray(point.row) && point.row.length===3 && validSlug(point.row[0]) &&
            point.row.slice(1).every(word=>typeof word==='string') && Number.isInteger(point.block) &&
            point.block>=0 && point.block<1000 && Number.isInteger(point.percent) && point.percent>=0 && point.percent<=100) return point;
        } catch {}
        return null;
      };
      function show() {
        if (!target) return;
        const point=readPoint(); target.hidden=!point; empty.hidden=!!point;
        if (!point) { target.removeAttribute('href');return; }
        target.href=articleURL(point.row[0])+'#resume-'+point.block+'-'+point.percent;
        target.textContent=choose(point.row.slice(1));
      }
      const blocks=entry=>[...entry.article.children].filter(el=>el.matches('h1,h2,p,figure,aside.field-note,ul,ol,blockquote,section.bridge-puzzle'));
      const guideLine=()=>Math.round(Math.min(innerHeight*.35,230));
      let timer=0, restoring=false;
      function save() {
        if (restoring || document.visibilityState==='hidden') return;
        const line=guideLine();
        for (const entry of entries) {
          const rect=entry.article.getBoundingClientRect();
          if(rect.top>line || rect.bottom<=line) continue;
          const collection=blocks(entry); if(!collection.length)return;
          const block=Math.max(0,collection.findLastIndex(el=>el.getBoundingClientRect().top<=line));
          const bounds=collection[block].getBoundingClientRect();
          const percent=Math.round(Math.min(1,Math.max(0,(line-bounds.top)/Math.max(1,bounds.height)))*100);
          const value=JSON.stringify({row:entry.row,block,percent});
          try { if (localStorage.getItem(key)!==value) localStorage.setItem(key,value); } catch {}
          return;
        }
      }
      function queue() { clearTimeout(timer); if(!restoring)timer=setTimeout(save,150); }
      function restorePoint() {
        const match=/^#resume-(\d{1,3})-(\d{1,3})$/.exec(location.hash);
        if (!match || !document.querySelector('.solo') || !entries.length) return false;
        const point=blocks(entries[0])[Number(match[1])]; if (!point || Number(match[2])>100)return false;
        restoring=true;clearTimeout(timer);
        requestAnimationFrame(()=>requestAnimationFrame(()=>{
          const rect=point.getBoundingClientRect();
          window.scrollTo({top:scrollY+rect.top+rect.height*Number(match[2])/100-guideLine(),behavior:'instant'});
          restoring=false;
        }));
        return true;
      }
      if (entries.length) {
        window.addEventListener('scroll',queue,{passive:true});
        window.addEventListener('pagehide',save);
        window.addEventListener('hashchange',()=>{if(!restorePoint())queue();});
        const ready=()=>{if(!restorePoint())queue();};
        if (document.readyState==='complete') ready(); else window.addEventListener('load',ready,{once:true});
      }
      if (!profile) return show;
      window.addEventListener('storage',event=>{if(!event.key || event.key===key)show();});
      window.addEventListener('pageshow',show);
      return show;
    }
  }
})();
const TeaxLibrary = (() => {
  const base = new URL('../', document.currentScript.src);
  const local = path => new URL(path,base).href;
  const link = item => local(item.added ? 'article.html?id=' + item.id : 'read/' + item.id + '.html');
  async function read(path) {
    const response = await fetch(local(path),{mode:'same-origin',cache:'no-cache'});
    if (!response.ok) throw Error('Unavailable');
    const rows = await response.json();
    if (!Array.isArray(rows)) throw Error('Invalid content');
    return rows;
  }
  const updates = () => read('updates.json');
  const articles = async supplied => {
    const [library, changes] = await Promise.all([read('assets/library.json'), supplied || updates()]);
    const items = new Map(library.map(item => [item.id,item]));
    for (const item of changes) items.set(item.id,item);
    return [...items.values()];
  };
  const endpoint = 'https://countapi.mileshilliard.com/api/v1/';
  async function count(key, action = 'get') {
    const response = await fetch(endpoint + action + '/teaxir_71c4_' + key,
      {credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)});
    if (response.status === 404 && action === 'get') return 0;
    if (!response.ok) throw Error('Counter unavailable');
    const result = await response.json();
    if (!Number.isFinite(result.value)) throw Error('Count unavailable');
    return result.value;
  }
  const hit = key => count(key,'hit').catch(() => null);
  function visit() {
    hit('views');
    const slug = location.pathname.match(/\/read\/([a-z-]+)\.html$/)?.[1];
    if (slug) hit('article_' + slug);
    try {
      if (!localStorage.getItem('teax.counted.v1')) {
        hit('visitors').then(value => { if (value !== null) localStorage.setItem('teax.counted.v1','1'); }).catch(() => {});
      }
    } catch {}
  }
  const live = ['teax-ai.ir','www.teax-ai.ir'].includes(location.hostname) && !document.querySelector('#studio') &&
    navigator.doNotTrack !== '1' && !navigator.globalPrivacyControl;
  if (live) {
    if (document.visibilityState === 'visible') visit();
    else document.addEventListener('visibilitychange',visit,{once:true});
  }
  if (document.querySelector('main.reader, .article-search, [data-edition]')) {
    const script = document.createElement('script');
    script.src = local('assets/edition.js');
    document.head.append(script);
  }
  return {link,articles,updates,local,count,trackArticle:id => live && hit('article_' + id)};
})();

const TeaxScores = (() => {
  const key='teax.arcade.totals.v1', record='teax.pulse.best';
  const modes=['battle','free','rush','spore'];
  const panel=document.querySelector('[data-game-scores]');
  const valid=value=>Number.isSafeInteger(value)&&value>=0&&value<=Math.floor(Number.MAX_SAFE_INTEGER/4);
  const en=()=>document.documentElement.lang==='en';
  function read() {
    const previous=Number(localStorage.getItem(record));
    const best=valid(previous)?previous:0;
    const raw=localStorage.getItem(key);
    const scores=raw===null?{battle:0,free:0,rush:best,spore:0}:JSON.parse(raw);
    if(!modes.every(mode=>valid(scores?.[mode])))throw Error('Invalid totals');
    return {...scores,best};
  }
  function save(scores) {
    const {battle,free,rush,spore}=scores;
    localStorage.setItem(key,JSON.stringify({battle,free,rush,spore}));
  }
  function unavailable() {
    const warning=document.querySelector('[data-score-error]');
    if(warning)warning.hidden=false;
  }
  function add(mode,amount) {
    if(!modes.includes(mode)||!valid(amount)||!amount)return;
    try {
      const scores=read();
      scores[mode]+=amount;
      if(!valid(scores[mode]))throw Error('Total too large');
      save(scores);
    } catch {unavailable();}
  }
  function render() {
    try {
      const scores=read();
      const format=new Intl.NumberFormat(en()?'en-US':'fa-IR');
      scores.total=modes.reduce((total,mode)=>total+scores[mode],0);
      for(const field of panel.querySelectorAll('[data-score]')) {
        field.textContent=format.format(scores[field.dataset.score]);
      }
      panel.querySelector('[data-score-error]').hidden=true;
    } catch {unavailable();}
  }
  if(panel) {
    const picker=panel.querySelector('#scores-file');
    const status=panel.querySelector('#scores-status');
    panel.querySelector('#scores-export').addEventListener('click',()=>{
      try {
        const backup=JSON.stringify({format:'teax-scores-v1',scores:read()});
        const link=document.createElement('a');
        link.href=URL.createObjectURL(new Blob([backup],{type:'application/json'}));
        link.download='teax-scores-'+new Date().toISOString().slice(0,10)+'.json';
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
        status.textContent='';
      } catch {unavailable();}
    });
    panel.querySelector('#scores-import').addEventListener('click',()=>picker.click());
    picker.addEventListener('change',async()=>{
      const file=picker.files[0];
      if(!file)return;
      picker.value='';
      let incoming;
      try {
        if(file.size>4096)throw Error('Invalid file');
        const backup=JSON.parse(await file.text());
        incoming=backup?.scores;
        if(backup?.format!=='teax-scores-v1'||![...modes,'best'].every(mode=>valid(incoming?.[mode]))||
          incoming.best>incoming.rush)throw Error('Invalid scores');
      } catch {
        status.textContent=en()?'Choose a valid Teax points backup.':'یک فایل پشتیبان معتبر از امتیازهای تیکس انتخاب کن.';
        return;
      }
      try {
        const scores=read();
        for(const mode of modes)scores[mode]=Math.max(scores[mode],incoming[mode]);
        save(scores);
        if(incoming.best>scores.best)localStorage.setItem(record,String(incoming.best));
        render();
        status.textContent=en()?'Points restored.':'امتیازها بازیابی شدن.';
      } catch {unavailable();}
    });
    window.addEventListener('pageshow',render);
    window.addEventListener('storage',event=>{
      if(!event.key||event.key===key||event.key===record)render();
    });
    document.addEventListener('teax:language',()=>{status.textContent='';render();});
    render();
  }
  return {add};
})();
