(() => {
  const byId = id => document.getElementById(id);
  const input = byId('query'), results = byId('results'), status = byId('status');
  const filters = [...document.querySelectorAll('[data-filter]')];
  const choose = (fa, en) => document.documentElement.lang === 'en' ? en : fa;
  let query = '', filter = 'all', count = 10;
  const sources = new Map();

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function webAddress(value) {
    try {
      const url = new URL(value);
      if (/^https?:$/.test(url.protocol) && !url.username && !url.password) return url;
    } catch {}
    return null;
  }

  function addressFor(text) {
    if (/\s/.test(text)) return null;
    if (/^https?:\/\//i.test(text)) return webAddress(text);
    if (/^(?:[\p{L}\d-]+\.)+[\p{L}]{2,}(?::\d+)?(?:[/?#]|$)/u.test(text)) return webAddress('https://' + text);
    return null;
  }

  function linkTo(url) {
    const link = element('a');
    link.href = url.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer nofollow';
    return link;
  }

  async function getJson(endpoint, params, signal) {
    const url = new URL(endpoint);
    url.search = new URLSearchParams(params);
    const response = await fetch(url, {signal, credentials:'omit', referrerPolicy:'no-referrer', redirect:'error'});
    if (!response.ok) throw Error('Search unavailable');
    const data = await response.json();
    if (data.error) throw Error('Search unavailable');
    return data;
  }

  async function web(text, signal) {
    const data = await getJson('https://api.mwmbl.org/api/v2/search/', {q:text}, signal);
    const matches = [], other = [];
    const words = value => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const phrase = words(text);
    for (const hit of data.results) {
      const url = webAddress(hit.url);
      if (!url || !['mwmbl', 'user', 'wikipedia'].includes(hit.engine)) continue;
      if (/(^|\.)google\.[a-z.]+$/i.test(url.hostname)) continue;
      const title = String(hit.title || url.hostname);
      const group = phrase && (' ' + words(title) + ' ').includes(' ' + phrase + ' ') ? matches : other;
      group.push({url, title, description:hit.content});
    }
    return matches.concat(other);
  }

  async function mediaSearch(host, options, signal) {
    const data = await getJson('https://' + host + '/w/api.php', {
      action:'query', format:'json', formatversion:2, origin:'*', generator:'search', ...options
    }, signal);
    return (data.query?.pages || []).sort((left, right) => left.index - right.index);
  }

  async function wiki(text, signal) {
    const language = /\p{Script=Arabic}/u.test(text) ? 'fa' : 'en';
    const keywords = text.replace(/[؟?!.،]+$/u, '').replace(/^(?:چگونه|چطور|چرا|آیا|what is|what are|who is|who was|how does|why is)\s+/iu, '')
      .replace(/\s+(?:چیست|کیست|کجاست|چیه|کیه|کجاست|است|بود|هست|هستند|یعنی چه|چه کسی بود)$/u, '').trim();
    const pages = await mediaSearch(language + '.wikipedia.org', {
      gsrsearch:keywords || text, gsrlimit:10, prop:'extracts|info|langlinks', inprop:'url',
      exintro:1, explaintext:1, exchars:330, exlimit:10, lllang:'en'
    }, signal);
    return pages.map(page => ({
      title:page.title, description:page.extract, url:webAddress(page.fullurl),
      english:page.langlinks?.[0]?.title
    })).filter(item => item.url);
  }

  async function images(text, signal) {
    const pages = await mediaSearch('commons.wikimedia.org', {
      gsrsearch:text + ' filetype:bitmap', gsrnamespace:6, gsrlimit:32, prop:'imageinfo',
      iiprop:'url|mime|extmetadata', iiextmetadatafilter:'Artist|LicenseShortName', iiurlwidth:360
    }, signal);
    const matches = [];
    for (const page of pages) {
      const info = page.imageinfo?.[0];
      const thumbnail = webAddress(info?.thumburl), url = webAddress(info?.descriptionurl);
      if (!url || !thumbnail || !['https://upload.wikimedia.org','https://thumb.wikimedia.org'].includes(thumbnail.origin)) continue;
      const artist = info.extmetadata?.Artist?.value?.replace(/<[^>]*>/g, '').trim();
      const license = info.extmetadata?.LicenseShortName?.value;
      matches.push({url, thumbnail, title:page.title.replace(/^File:/, ''), credit:[artist,license].filter(Boolean).join(' · ')});
    }
    return matches;
  }

  const providers = {web, wiki, images};
  function load(source) {
    if (sources.has(source)) return;
    const controller = new AbortController();
    const entry = {controller, pending:true, rows:[]};
    sources.set(source, entry);
    const timeout = setTimeout(() => controller.abort(), 12000);
    const text = source === 'images' && sources.get('wiki')?.rows[0]?.title === query
      ? sources.get('wiki').rows[0].english || query : query;
    providers[source](text, controller.signal).then(rows => {
      entry.rows = rows;
    }).catch(() => {
      entry.failed = true;
    }).finally(() => {
      clearTimeout(timeout);
      entry.pending = false;
      if (sources.get(source) === entry) render();
    });
  }

  function card(item) {
    const link = linkTo(item.url);
    if (item.thumbnail) {
      link.className = 'picture';
      const image = element('img');
      image.alt = '';
      image.loading = 'lazy';
      image.referrerPolicy = 'no-referrer';
      image.addEventListener('error', () => image.remove());
      image.src = item.thumbnail.href;
      const label = element('strong', item.title);
      label.dir = 'auto';
      const credit = element('small', item.credit || 'Wikimedia Commons');
      credit.dir = 'auto';
      credit.title = credit.textContent;
      link.append(image, label, credit);
      return link;
    }
    const article = element('article', '', 'result');
    const host = element('small', item.url.hostname);
    host.dir = 'ltr';
    const title = element('h2', item.title);
    title.dir = 'auto';
    link.append(host, title);
    article.append(link);
    if (item.description) {
      const description = element('p', String(item.description).slice(0, 480));
      description.dir = 'auto';
      article.append(description);
    }
    return article;
  }

  function selectedSources() {
    return filter === 'all' ? ['wiki', 'web'] : [filter];
  }

  function render() {
    input.placeholder = choose('سؤال، موضوع یا آدرس سایت', 'Search or enter a web address');
    byId('clear').hidden = !input.value;
    byId('findings').hidden = !query;
    document.querySelector('.explorer').classList.toggle('has-query', !!query);
    for (const button of filters) button.setAttribute('aria-pressed', button.dataset.filter === filter);
    results.replaceChildren();
    status.textContent = '';
    byId('retry').hidden = byId('more').hidden = true;
    const wider = byId('wider');
    wider.hidden = true;
    if (!query) return;
    const address = addressFor(query);
    document.querySelector('.filters').hidden = !!address;
    results.classList.toggle('pictures', !address && filter === 'images');
    if (address) {
      status.textContent = choose('باز کردن سایت در برگهٔ جدید', 'Open website in a new tab');
      results.append(card({url:address, title:address.href}));
      return;
    }
    const entries = selectedSources().map(name => sources.get(name));
    const pending = entries.some(entry => entry.pending);
    const failed = entries.some(entry => entry.failed);
    const rows = filter === 'all'
      ? [...entries[0].rows.slice(0, 1), ...entries[1].rows, ...entries[0].rows.slice(1)]
      : entries[0].rows;
    const unique = new Map();
    for (const row of rows) {
      const key = row.url.href.replace(/^https?:\/\//, '').replace(/\/$/, '');
      if (!unique.has(key)) unique.set(key, row);
    }
    for (const item of [...unique.values()].slice(0, count)) results.append(card(item));
    wider.hidden = pending && !unique.size;
    wider.href = 'https://duckduckgo.com/?' + new URLSearchParams({q:query, ...(filter === 'images' ? {ia:'images'} : {})});
    byId('more').hidden = unique.size <= count;
    byId('retry').hidden = !failed;
    if (pending) status.textContent = choose('در حال جست‌وجو…', 'Searching…');
    else if (failed) status.textContent = unique.size
      ? choose('بخشی از نتایج در دسترس نیست.', 'Some results are unavailable.')
      : choose('اتصال به منبع برقرار نشد.', 'Could not reach the search provider.');
    else if (!unique.size) status.textContent = choose('نتیجه‌ای پیدا نشد. عبارت دیگری امتحان کن.', 'No matches. Try another phrase.');
    else status.textContent = choose(unique.size.toLocaleString('fa') + ' نتیجه', unique.size + (unique.size === 1 ? ' result' : ' results'));
  }

  function show(text, category) {
    if (text !== query) {
      for (const entry of sources.values()) entry.controller.abort();
      sources.clear();
    }
    query = input.value = text;
    filter = category;
    count = filter === 'images' ? 12 : 10;
    if (query && !addressFor(query)) selectedSources().forEach(load);
    render();
  }

  function search(text, category = 'all') {
    const cleaned = text.trim().replace(/\s+/g, ' ');
    if (cleaned === query && category === filter) {
      for (const name of selectedSources()) if (sources.get(name)?.failed) sources.delete(name);
    } else {
      history.pushState({text:cleaned, category}, '', location.pathname);
    }
    show(cleaned, category);
  }

  document.querySelector('.omnibox').addEventListener('submit', event => {
    event.preventDefault();
    if (!input.value.trim()) { input.focus(); return; }
    search(input.value, filter);
  });
  for (const button of document.querySelectorAll('.examples button')) {
    button.addEventListener('click', () => search(button.textContent));
  }
  for (const button of filters) {
    button.addEventListener('click', () => search(query, button.dataset.filter));
  }
  input.addEventListener('input', () => {
    byId('clear').hidden = !input.value;
    if (!input.value && query) search('');
  });
  byId('clear').addEventListener('click', () => { search(''); input.focus(); });
  byId('more').addEventListener('click', () => { count += 12; render(); });
  byId('retry').addEventListener('click', () => search(query, filter));
  document.addEventListener('teax:language', render);
  function restore() {
    const saved = history.state;
    show(saved?.text || '', saved?.category || 'all');
  }
  window.addEventListener('popstate', restore);
  restore();
})();
