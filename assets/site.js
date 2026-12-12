(() => {
  const host = document.querySelector('[data-profile-settings]');
  if (!host) return;
  const root = document.documentElement;
  root.dataset.localMember = '';
  const preference = key => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const remember = (key, value) => {
    try { localStorage.setItem(key, value); } catch {}
  };
  const menu = document.createElement('details');
  menu.className = 'settings-menu';
  menu.innerHTML = `<summary class="control settings-trigger">
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="3.5"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>
    <span data-en="Profile">پروفایل</span></summary>
    <div class="settings-panel"><section class="reading-shelf" aria-labelledby="shelf-title">
    <h2 id="shelf-title" tabindex="-1"><span data-en="Read later">بعداً بخون</span> <span class="shelf-count"></span></h2>
    <ul class="shelf-list"></ul><p class="shelf-empty" data-en="No saved articles yet. Use Read later beside an article title.">هنوز مقاله‌ای ذخیره نکردی. کنار عنوان مقاله روی «بعداً بخون» بزن.</p>
    <p class="shelf-hint" data-en="Saved in this browser.">ذخیره‌شده در همین مرورگر.</p></section>
    <section class="resume-section" aria-labelledby="resume-title"><h2 id="resume-title" data-en="Pick up where you left off">ادامه از همین‌جا</h2>
    <p class="resume-empty" data-en="Read an article and your place will appear here automatically.">یک مقاله بخوان؛ محل مطالعه‌ات در همین مرورگر خودکار اینجا می‌ماند.</p><a class="resume-target" hidden></a></section>
    <label for="site-language" data-en="Language">زبان</label>
    <select class="control" id="site-language"><option lang="fa" value="fa">فارسی</option><option lang="en" value="en">English</option></select>
    <label class="settings-theme"><span data-en="Light mode">حالت روشن</span>
    <input type="checkbox" role="switch" id="site-light"></label></div>`;
  host.replaceChildren(menu);
  const language = menu.querySelector('select');
  const light = menu.querySelector('input');
  const siteBase = new URL('../', document.currentScript.src);
  const brand = document.querySelector('.mast .bar > .brand');
  if (brand) initGameLink(brand, siteBase);
  const renderReading = initReadingGuide(menu, siteBase);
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
    renderReading();
    document.dispatchEvent(new Event('teax:language'));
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
    if (!event.composedPath().includes(menu)) menu.open = false;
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

  function initGameLink(brand, base) {
    const group = document.createElement('div');
    group.className = 'brand-game';
    const game = document.createElement('a');
    game.className = 'game-link';
    game.href = new URL('game.html', base).href;
    game.setAttribute('aria-label','بازی قارچ‌نورد');
    game.setAttribute('data-en-aria-label','Play Spore Sprint');
    game.innerHTML = '<svg aria-hidden="true" width="21" height="19" viewBox="0 0 24 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M7 4h10c2 0 3 2 4 5l1 5c.5 3-2 4-4 2l-3-3H9l-3 3c-2 2-4.5 1-4-2l1-5c1-3 2-5 4-5Z"/><path d="M7 7v5m-2.5-2.5h5m6-1.5h.1m2.5 3h.1"/></svg><span data-en="Game">بازی</span>';
    if (location.pathname === new URL(game.href).pathname) game.setAttribute('aria-current','page');
    brand.before(group);
    group.append(brand, game);
  }

  function initReadingGuide(menu, base) {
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
    const list = menu.querySelector('.shelf-list'), shelf = menu.querySelector('.reading-shelf');
    const saveError = ['ذخیره در این مرورگر ممکن نیست.','This browser could not save the change.'];
    function change(row, status) {
      const latest = readShelf();
      const next = latest.some(item => item[0] === row[0]) ? latest.filter(item => item[0] !== row[0]) : [row, ...latest];
      try { localStorage.setItem(storageKey, JSON.stringify(next)); }
      catch { status.textContent = choose(saveError); return false; }
      saved = next; renderShelf(); return true;
    }
    const shelfStatus = make('span','guide-status'); shelfStatus.setAttribute('role','status'); shelf.append(shelfStatus);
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
    function renderShelf() {
      menu.querySelector('.shelf-count').textContent = '(' + number(saved.length) + ')';
      menu.querySelector('.shelf-empty').hidden = saved.length !== 0;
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
        item.append(link(articleURL(row[0]),title),remove); list.append(item);
      }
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
      const key = 'teax.resume.v1', target = menu.querySelector('.resume-target'), empty = menu.querySelector('.resume-empty');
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
        const point=readPoint(); target.hidden=!point; empty.hidden=!!point;
        if (!point) { target.removeAttribute('href');return; }
        target.href=articleURL(point.row[0])+'#resume-'+point.block+'-'+point.percent;
        target.textContent=choose(point.row.slice(1));
      }
      const blocks=entry=>[...entry.article.children].filter(el=>el.matches('h1,h2,p,figure,aside.field-note,ul,ol,blockquote,section.bridge-puzzle'));
      const guideLine=()=>Math.round(Math.min(innerHeight*.35,230));
      let timer=0, restoring=false;
      function save() {
        if (restoring || menu.open || document.visibilityState==='hidden') return;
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
      menu.addEventListener('toggle',()=>{if(menu.open)show();});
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

