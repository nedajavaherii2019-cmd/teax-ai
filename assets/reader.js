(() => {
  const english = () => document.documentElement.lang === 'en';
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
