(() => {
  const notes = document.createElement('script');
  notes.src = new URL('reading-notes.js',document.currentScript.src).href;
  document.head.append(notes);
  const euler = document.querySelector('article#euler .permalink[href$="math-euler.html"]');
  if (euler) {
    const puzzle = document.createElement('script');
    puzzle.src = new URL('bridges.js',document.currentScript.src).href;
    document.head.append(puzzle);
  }
  const english = () => document.documentElement.lang === 'en';
  const words = pair => pair[english() ? 1 : 0];
  const faqURL = new URL('../chat.html',document.currentScript.src);
  const science = ['دانش علمی','Science'], history = ['تاریخ مستند','Documented history'];
  const fiction = ['داستان اینترنتی','Internet fiction'], folklore = ['روایت عامیانه','Folklore'];
  const evidence = ['بررسی شواهد','Examining evidence'];
  function articleType(slug) {
    if (slug.startsWith('math-')) return ['ریاضیات','Mathematics'];
    if (slug.startsWith('history-')) return history;
    if (slug.startsWith('physics-')) return ['آزمایش فیزیک','Physics experiment'];
    if (/^backrooms-(yellow|levels|notebook|door|camera)$/.test(slug) || slug === 'supernatural-files') return fiction;
    if (/^backrooms-(houses|hat|objects)$/.test(slug) || /^supernatural-(atlantis|dutchman|nostradamus)$/.test(slug)) return folklore;
    if (slug === 'backrooms-liminal') return ['تحلیل فضای داستان','Reading a fictional setting'];
    if (/^(backrooms|supernatural)-/.test(slug)) return evidence;
    return science;
  }
  let questionBank;
  function loadQuestions() {
    if (!questionBank) questionBank = fetch(faqURL).then(async response => {
      if (!response.ok) throw Error('Question page unavailable');
      const page = new DOMParser().parseFromString(await response.text(),'text/html');
      const bank = new Map();
      for (const item of page.querySelectorAll('#answers details[id^="q-"]')) {
        const question = item.querySelector('summary'), answer = item.querySelector('p'), data = item.dataset;
        if (!question || !answer || ![data.rightFa,data.rightEn,data.otherFa,data.otherEn].every(Boolean)) continue;
        bank.set(item.id.slice(2),{question:[question.textContent,question.dataset.en],answer:[answer.textContent,answer.dataset.en],
          right:[data.rightFa,data.rightEn],other:[data.otherFa,data.otherEn]});
      }
      if (!bank.size) throw Error('No quiz choices available');
      return bank;
    }).catch(error => { questionBank = null; throw error; });
    return questionBank;
  }
  for (const article of document.querySelectorAll('article.entry')) {
    const footer = article.querySelector('.article-tools'), heading = article.querySelector('h1,h2');
    const permalink = footer?.querySelector('a.permalink');
    if (!heading || !permalink) continue;
    const slug = new URL(permalink.href).pathname.split('/').pop().replace(/\.html$/,'');
    const badge = document.createElement('span'), box = document.createElement('details'), toggle = document.createElement('summary');
    const prompt = document.createElement('p'), group = document.createElement('div'), result = document.createElement('p'), fallback = document.createElement('a');
    badge.className = 'reading-kind'; heading.before(badge);
    box.className = 'guess'; prompt.className = 'guess-question'; group.className = 'guess-choices'; result.className = 'guess-result';
    result.setAttribute('role','status'); result.setAttribute('aria-atomic','true');
    prompt.id = 'guess-' + slug; group.setAttribute('role','group'); group.setAttribute('aria-labelledby',prompt.id);
    const target = new URL(faqURL); target.hash = 'q-' + slug; fallback.href = target.href; fallback.hidden = true;
    box.append(toggle,prompt,group,result,fallback); footer.before(box);
    const options = ['right','other'];
    if (Array.from(slug).reduce((sum,char) => sum+char.charCodeAt(0),0) % 2) options.reverse();
    let quiz, selected = '', state = 'idle';
    const buttons = options.map(key => {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'control';
      button.addEventListener('click', () => { selected = key; render(); });
      group.append(button); return button;
    });
    function render() {
      badge.textContent = words(articleType(slug)); toggle.textContent = words(['اول حدس بزن','Guess first']);
      prompt.textContent = quiz ? words(quiz.question) : state === 'error' ? words(['سؤال باز نشد.','The question could not be loaded.']) : words(['در حال باز کردن سؤال…','Loading question…']);
      group.hidden = !quiz; fallback.hidden = state !== 'error'; fallback.textContent = words(['سؤال را در بخش سؤال‌های مقاله‌ها بخوان','Open the article question']);
      if (!quiz) return;
      buttons.forEach((button,index) => {
        const key = options[index]; button.textContent = words(quiz[key]);
        button.setAttribute('aria-pressed',String(selected === key));
      });
      if (selected) {
        const prefix = selected === 'right' ? words(['درست حدس زدی! ','That’s right! ']) : words(['پاسخ درست: ','Correct answer: ']) + words(quiz.right) + '. ';
        result.textContent = prefix + words(quiz.answer);
      }
    }
    box.addEventListener('toggle',async () => {
      if (!box.open || quiz || state === 'loading') return;
      state = 'loading'; render();
      try { quiz = (await loadQuestions()).get(slug); state = quiz ? 'ready' : 'error'; }
      catch { state = 'error'; }
      render();
    });
    document.addEventListener('teax:language',render); render();
  }
  for (const link of document.querySelectorAll('a.permalink')) {
    if (!navigator.share && !navigator.clipboard?.writeText) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'control share-action';
    const response = document.createElement('span');
    response.setAttribute('role','status');
    const label = () => {
      button.textContent = navigator.share ? (english() ? 'Share' : 'اشتراک‌گذاری') : (english() ? 'Copy link' : 'کپی پیوند');
      response.textContent = '';
    };
    button.onclick = async () => {
      try {
        if (navigator.share) await navigator.share({url:link.href,title:link.closest('article').querySelector('h1,h2').textContent});
        else { await navigator.clipboard.writeText(link.href); response.textContent = english() ? 'Copied' : 'کپی شد'; }
      } catch (error) {
        if (error.name !== 'AbortError') { response.textContent = english() ? 'Use the article link.' : 'از پیوند مستقل مقاله استفاده کن.'; link.focus(); }
      }
    };
    label();
    new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    link.after(button,response);
  }
  const contents = document.querySelector('.mobile-reader');
  if (!contents) return;
  const current = contents.querySelector('.current-article');
  const links = [...contents.querySelectorAll('ol a')];
  const articles = links.map(link => document.getElementById(link.hash.slice(1)));
  const disclosure = contents.querySelector('details');
  let scheduled = false;
  function refresh() {
    scheduled = false;
    const active = articles.reduce((last, article, index) =>
      article.getBoundingClientRect().top <= 105 ? index : last, 0);
    current.textContent = links[active].textContent;
    for (const [index,link] of links.entries()) {
      if (index === active) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }
  function schedule() {
    if (!scheduled) { scheduled = true; requestAnimationFrame(refresh); }
  }
  contents.addEventListener('click', event => {
    if (event.target.closest('a')) disclosure.open = false;
  });
  contents.addEventListener('keydown', event => {
    if (event.key === 'Escape') { disclosure.open = false; contents.querySelector('summary').focus(); }
  });
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  refresh();
})();
