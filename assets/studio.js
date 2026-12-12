(() => {
  const byId = id => document.getElementById(id);
  const choose = (fa,en) => document.documentElement.lang === 'en' ? en : fa;
  const number = value => value.toLocaleString(document.documentElement.lang);
  const pick = byId('pick'), topic = byId('topic'), status = byId('editor-status');
  const fields = ['pick','topic','headline','story','english','translation','source'];
  const drafts = 'teax.desk.draft';
  let rows = [], changes = [], addedId, edition;
  const split = text => text.trim().split(/\n\s*\n+/).map(part => part.trim()).filter(Boolean);
  const current = () => rows.find(item => item.id === pick.value);
  function resetExport() {
    byId('export').hidden = true;
    byId('manual').hidden = true;
    status.textContent = byId('copy-status').textContent = '';
  }
  function select() {
    resetExport();
    const item = current();
    addedId = 'post-' + crypto.randomUUID();
    topic.disabled = !!item && !item.added;
    topic.value = item?.chapter || rows[0].chapter;
    byId('headline').value = item?.title[0] || '';
    byId('story').value = item?.body.map(pair => pair[0]).join('\n\n') || '';
    byId('english').value = item?.title[1] || '';
    byId('translation').value = item?.body.map(pair => pair[1]).join('\n\n') || '';
    byId('source').value = item?.source || '';
  }
  function labels() {
    const language = document.documentElement.lang === 'en' ? 1 : 0;
    for (const option of pick.options) {
      if (option.value) option.textContent = rows.find(item => item.id === option.value).title[language];
    }
    for (const option of topic.options) option.textContent = rows.find(item => item.chapter === option.value).topic[language];
  }
  async function init() {
    try {
      changes = await TeaxLibrary.updates();
      rows = await TeaxLibrary.articles(changes);
      for (const item of rows) pick.add(new Option(item.title[0],item.id));
      for (const chapter of new Set(rows.map(item => item.chapter))) topic.add(new Option(chapter,chapter));
      labels();
      select();
      pick.disabled = byId('prepare').disabled = false;
    } catch {
      status.textContent = choose('دریافت مقاله‌ها ممکن نشد. صفحه را تازه کن.','Could not load articles. Reload this page.');
    }
  }
  document.addEventListener('teax:language',labels);
  pick.addEventListener('change',select);
  byId('editor').addEventListener('input',resetExport);
  byId('save').addEventListener('click',() => {
    try {
      localStorage.setItem(drafts,JSON.stringify(Object.fromEntries(fields.map(id => [id,byId(id).value]))));
      status.textContent = choose('پیش‌نویس در همین مرورگر ذخیره شد.','Saved in this browser.');
    } catch { status.textContent = choose('ذخیره ممکن نشد.','Storage unavailable.'); }
  });
  byId('restore').addEventListener('click',() => {
    try {
      const saved = JSON.parse(localStorage.getItem(drafts));
      if (!saved || (saved.pick && !rows.some(item => item.id === saved.pick))) throw Error();
      byId('pick').value = saved.pick;
      select();
      for (const id of fields.slice(1)) byId(id).value = saved[id];
      status.textContent = choose('پیش‌نویس بازیابی شد.','Draft restored.');
    } catch { status.textContent = choose('پیش‌نویس قابل بازیابی نیست.','No draft available.'); }
  });
  byId('editor').addEventListener('submit',event => {
    event.preventDefault();
    resetExport();
    const existing = current();
    const chapter = rows.find(row => row.chapter === topic.value);
    const fa = split(byId('story').value), en = split(byId('translation').value);
    const title = byId('headline').value.trim();
    if (!title || !fa.length || !chapter) {
      status.textContent = choose('عنوان و متن را کامل کن.','Enter a title and text.');
      return;
    }
    const item = {
      id:existing?.id || addedId, added:existing?.added ?? true, chapter:chapter.chapter, topic:chapter.topic,
      title:[title,byId('english').value.trim() || title],
      body:fa.map((part,index) => [part,en[index] || part]),
      source:byId('source').value.trim()
    };
    if (en.length > fa.length) item.body.at(-1)[1] += '\n\n' + en.slice(fa.length).join('\n\n');
    edition = [item,...changes.filter(change => change.id !== item.id)];
    byId('draft-preview').textContent = [title,...fa,item.source].filter(Boolean).join('\n\n');
    byId('export').hidden = false;
    byId('export').scrollIntoView({block:'start'});
  });
  byId('copy').addEventListener('click',async () => {
    const message = byId('copy-status');
    try {
      if (JSON.stringify(changes) !== JSON.stringify(await TeaxLibrary.updates())) {
        message.textContent = choose('نسخهٔ منتشرشده عوض شده؛ پیش‌نویس را ذخیره و صفحه را تازه کن.','Edition changed. Save your draft and reload.');
        return;
      }
    } catch { message.textContent = choose('اتصال برقرار نشد. دوباره تلاش کن.','Check your connection and retry.'); return; }
    const output = JSON.stringify(edition,null,2) + '\n';
    try {
      await navigator.clipboard.writeText(output);
      message.textContent = choose('کپی شد. حالا فایل را در گیت‌هاب جایگزین کن.','Copied. Replace the file on GitHub.');
    } catch {
      byId('manual').value = output;
      byId('manual').hidden = false;
      byId('manual').select();
      message.textContent = choose('متن انتخاب‌شده را کپی کن.','Copy the selected text.');
    }
  });
  byId('refresh').addEventListener('click',async () => {
    const button = byId('refresh'), report = byId('metric-status'), list = byId('ranking');
    button.disabled = true;
    list.replaceChildren();
    report.textContent = choose('در حال دریافت آمار…','Loading counts…');
    const totals = await Promise.allSettled(['views','visitors'].map(async key => {
      byId(key).textContent = '—';
      const value = await TeaxLibrary.count(key);
      byId(key).textContent = number(value);
      return value;
    }));
    let missed = totals.filter(result => result.status === 'rejected').length;
    const ranking = [];
    if (totals[0].status === 'fulfilled' && totals[0].value > 0 && rows.length) {
      for (let offset=0; offset<rows.length; offset+=4) {
        const chunk = rows.slice(offset,offset+4);
        const batch = await Promise.allSettled(chunk.map(item => TeaxLibrary.count('article_' + item.id)));
        batch.forEach((result,index) => {
          if (result.status === 'rejected') missed++;
          else if (result.value > 0) ranking.push({item:chunk[index],value:result.value});
        });
        report.textContent = number(offset+chunk.length) + ' / ' + number(rows.length);
        if (missed >= 4) break;
      }
    }
    for (const {item,value} of ranking.sort((left,right) => right.value-left.value).slice(0,10)) {
      const entry = document.createElement('li'), link = document.createElement('a'), count = document.createElement('b');
      link.href = TeaxLibrary.link(item);
      link.textContent = choose(...item.title);
      count.textContent = number(value);
      entry.append(link,count);
      list.append(entry);
    }
    report.textContent = missed || !rows.length ? choose('همهٔ آمار در دسترس نیست. دوباره تلاش کن.','Some counts are unavailable. Retry.')
      : ranking.length ? choose('پربازدیدترین مقاله‌ها','Most viewed articles') : choose('هنوز بازدید مقاله‌ای ثبت نشده.','No article views recorded yet.');
    button.disabled = false;
  });
  init();
})();
