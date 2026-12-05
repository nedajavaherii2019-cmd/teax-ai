(() => {
  const box = document.querySelector('.article-search');
  const input = box.querySelector('input');
  const list = box.querySelector('ul');
  const status = box.querySelector('[role="status"]');
  const retry = box.querySelector('button');
  const paths = [...new Set([...document.querySelectorAll('.catalog .topic')].map(link => link.href)
    .concat(new URL(box.dataset.extraChapter, document.baseURI).href))];
  const chapters = new Map();
  let loading = false;
  let attempted = false;

  function normalize(text) {
    return text.normalize('NFKD').toLowerCase().replace(/[\p{M}\u0640]/gu, '')
      .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\u200d]/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }
  const compact = text => normalize(text).replaceAll(' ', '');
  const titles = heading => ({ fa: heading.textContent.trim(), en: heading.dataset.en || heading.textContent.trim() });
  async function readChapter(path) {
    const response = await fetch(path, { mode: 'same-origin' });
    if (!response.ok) throw new Error('unavailable');
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    const reader = page.querySelector('main.reader');
    if (!reader) throw new Error('unavailable');
    const chapter = titles(reader.querySelector('h1'));
    const chapterKey = [compact(chapter.fa), compact(chapter.en)];
    const records = [];
    for (const article of reader.querySelectorAll('article[id]')) {
      const share = article.querySelector('.permalink')?.getAttribute('href');
      article.querySelector('.article-tools')?.remove();
      const title = titles(article.querySelector('h2'));
      const body = [...article.querySelectorAll('[data-en]')].map(item => item.dataset.en).join(' ');
      records.push({ title, chapter, href: share ? new URL(share, path).href : path + '#' + encodeURIComponent(article.id),
        titleKey: [compact(title.fa), compact(title.en)], chapterKey,
        bodyKey: [compact(article.textContent), compact(body), compact(article.id)] });
    }
    if (!records.length) throw new Error('unavailable');
    return records;
  }
  async function load() {
    attempted = loading = true;
    render();
    await Promise.allSettled(paths.filter(path => !chapters.has(path)).map(async path => {
      chapters.set(path, await readChapter(path));
    }));
    loading = false;
    render();
  }
  function score(record, words, phrase) {
    let rank = record.titleKey.some(title => title === phrase) ? 75
      : record.titleKey.some(title => title.includes(phrase)) ? 30 : 0;
    for (const word of words) {
      if (record.titleKey.some(title => title.includes(word))) rank += 12;
      else if (record.bodyKey.some(body => body.includes(word))) rank += 4;
      else if (record.chapterKey.some(chapter => chapter.includes(word))) rank += 1;
      else return 0;
    }
    return rank;
  }
  function render() {
    const en = document.documentElement.lang === 'en';
    const lang = en ? 'en' : 'fa';
    const query = normalize(input.value);
    list.replaceChildren();
    retry.hidden = true;
    status.textContent = '';
    if (!query) return;
    if (!attempted) { load(); return; }
    if (loading) {
      status.textContent = en ? 'Searching articles…' : 'در حال جست‌وجوی مقاله‌ها…';
      return;
    }
    const words = query.split(' ');
    const phrase = words.join('');
    const hits = paths.flatMap(path => chapters.get(path) || []).map(record => ({ record, rank: score(record, words, phrase) }))
      .filter(hit => hit.rank).sort((left, right) => right.rank - left.rank);
    for (const { record } of hits) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = record.href;
      const title = document.createElement('strong');
      title.textContent = record.title[lang];
      const chapter = document.createElement('small');
      chapter.textContent = record.chapter[lang];
      link.append(title, chapter);
      item.append(link);
      list.append(item);
    }
    const count = hits.length.toLocaleString(lang);
    const message = hits.length ? (en ? count + (hits.length === 1 ? ' result' : ' results') : count + ' نتیجه')
      : (en ? 'No matches. Try another word.' : 'نتیجه‌ای پیدا نشد. واژهٔ دیگری امتحان کن.');
    if (chapters.size < paths.length) {
      status.textContent = (hits.length ? message + ' · ' : '') +
        (en ? 'Some chapters could not load.' : 'بعضی بخش‌ها بارگیری نشدند.');
      retry.hidden = false;
    } else status.textContent = message;
  }
  input.addEventListener('input', render);
  retry.addEventListener('click', load);
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  window.addEventListener('pageshow', render);
})();
