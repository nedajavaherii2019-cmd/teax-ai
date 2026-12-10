(() => {
  const audio = document.querySelector('#song');
  const back = document.querySelector('#music-back');
  const base = new URL('./', location.href);
  const from = new URL(location.href).searchParams.get('from') || document.referrer;
  if (from) {
    try {
      const page = new URL(from, base);
      const path = page.pathname.slice(base.pathname.length);
      if (page.origin === base.origin && page.pathname.startsWith(base.pathname) &&
          /^(?:|index\.html|chat\.html|space\/(?:index\.html)?|[a-z]+\.index\.html|read\/[a-z0-9-]+\.html)$/i.test(path)) back.href = page.href;
    } catch {}
  }
  const light = document.querySelector('#site-light');
  const theme = document.querySelector('#music-theme');
  if (light) {
    const updateTheme = () => theme.setAttribute('aria-pressed', String(document.documentElement.dataset.theme === 'light'));
    theme.hidden = false;
    theme.addEventListener('click', () => light.click());
    new MutationObserver(updateTheme).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
    updateTheme();
  }
  const rewind = document.querySelector('#rewind'), forward = document.querySelector('#forward');
  const stop = document.querySelector('#stop'), status = document.querySelector('#music-status');
  let stopped = false;
  function render() {
    const ready = Number.isFinite(audio.duration) && audio.duration > 0 && !audio.error;
    rewind.disabled = forward.disabled = stop.disabled = !ready;
    const english = document.documentElement.lang === 'en';
    status.textContent = audio.error ? (english ? 'The track could not be loaded.' : 'فایل آهنگ بارگیری نشد.') :
      stopped ? (english ? 'Stopped. Back at the beginning.' : 'پخش متوقف شد و آهنگ به اول برگشت.') : '';
  }
  function skip(seconds) {
    if (!Number.isFinite(audio.duration)) return;
    stopped = false;
    audio.currentTime = Math.min(audio.duration, Math.max(0, audio.currentTime + seconds));
    render();
  }
  rewind.addEventListener('click', () => skip(-10));
  forward.addEventListener('click', () => skip(10));
  stop.addEventListener('click', () => { audio.pause(); audio.currentTime = 0; stopped = true; render(); });
  audio.addEventListener('play', () => { stopped = false; render(); });
  audio.addEventListener('seeked', () => { if (audio.currentTime > 0 && stopped) { stopped = false; render(); } });
  for (const event of ['loadedmetadata','durationchange','error','emptied']) audio.addEventListener(event, render);
  document.addEventListener('teax:language', render);
  render();
  document.querySelector('#extra-controls').hidden = false;
})();
