(async () => {
  const detail = document.querySelector('[data-edition]');
  const reader = document.querySelector('main.reader');
  const latest = document.getElementById('latest');
  const choose = pair => pair[document.documentElement.lang === 'en' ? 1 : 0];
  const make = (tag, text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };
  let updates;
  try {
    updates = await TeaxLibrary.updates();
  } catch {
    if (detail) detail.textContent = choose(['مقاله بارگیری نشد. دوباره تلاش کن.','Could not load the article. Try again.']);
    return;
  }
  const identifier = new URLSearchParams(location.search).get('id');
  const current = updates.find(item => item.added && item.id === identifier);
  if (current && detail) TeaxLibrary.trackArticle(current.id);
  const editions = new Map();
  for (const entry of document.querySelectorAll('article.entry')) {
    const path = entry.querySelector('a.permalink')?.pathname;
    const item = updates.find(row => !row.added && path?.endsWith('/read/' + row.id + '.html'));
    if (item) editions.set(entry,item);
  }
  function fill(entry,item) {
    const title = entry.querySelector('h1,h2') || entry.appendChild(document.createElement('h1'));
    title.textContent = choose(item.title);
    if (title.tagName === 'H1') document.title = title.textContent + ' | ' + choose(['تیکس','Teax']);
    const paragraphs = [...entry.querySelectorAll(':scope > p')];
    const first = paragraphs[0] || entry.appendChild(document.createElement('p'));
    for (const pair of item.body) first.before(make('p',choose(pair)));
    for (const paragraph of paragraphs) paragraph.remove();
    if (!paragraphs.length) first.remove();
    entry.querySelector('[data-new-source]')?.remove();
    if (item.source && /^https:\/\//i.test(item.source)) {
      const link = make('a',choose(['منبع مقاله ↗','Article source ↗']));
      link.href = item.source;
      link.className = 'text-link';
      link.dataset.newSource = '';
      link.rel = 'noreferrer noopener';
      link.target = '_blank';
      entry.append(link);
    }
  }
  const extra = updates.filter(item => item.added && (latest || (reader &&
    location.pathname.replace(/\/$/, '/index.html').endsWith('/' + item.chapter))));
  const shelf = document.createElement('section');
  if (extra.length) {
    shelf.className = 'entry';
    if (latest) latest.before(shelf);
    else reader.querySelector('article.entry')?.before(shelf);
  }
  function render() {
    if (detail) {
      detail.replaceChildren();
      if (current) fill(detail,current);
      else detail.append(make('h1',choose(['این مقاله پیدا نشد.','Article not found.'])));
    }
    for (const [entry,item] of editions) fill(entry,item);
    if (extra.length) {
      shelf.replaceChildren(make('h2',choose(['مقاله‌های جدید','New articles'])));
      const list = document.createElement('ul');
      for (const item of extra) {
        const link = make('a',choose(item.title)), row = document.createElement('li');
        link.href = TeaxLibrary.link(item);
        link.className = 'text-link';
        row.append(link);
        list.append(row);
      }
      shelf.append(list);
    }
  }
  render();
  document.addEventListener('teax:language',render);
})();
