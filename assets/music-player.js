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
  const tracks = Array.from(document.querySelectorAll('#playlist a[data-cover]'));
  const title = document.querySelector('#song-title'), art = document.querySelector('.track-art img');
  let current = 0, needsPlay = false;
  let stopped = false;
  function describeTrack() {
    const name = tracks[current].textContent.trim();
    art.alt = document.documentElement.lang === 'en' ? 'Artwork for ' + name : 'کاور آهنگ ' + name;
  }
  function selectTrack(index) {
    const item = tracks[index];
    if (!item) return;
    const changed = current !== index;
    current = index;
    stopped = needsPlay = false;
    if (changed) {
      audio.pause();
      tracks.forEach(link => link.removeAttribute('aria-current'));
      item.setAttribute('aria-current', 'true');
      title.textContent = item.textContent.trim();
      document.title = title.textContent + ' · Marino | TEAX AI';
      art.src = item.dataset.cover;
      art.classList.toggle('square-cover', index !== 0);
      document.querySelector('#first-release').hidden = index !== 0;
      document.querySelector('#embedded-art-credit').hidden = index === 0;
      audio.src = item.href;
      audio.load();
      describeTrack();
    }
    render();
    audio.play().catch(error => {
      if (current === index && error.name !== 'AbortError') { needsPlay = true; render(); }
    });
  }
  tracks.forEach((item, index) => item.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    selectTrack(index);
  }));
  audio.addEventListener('ended', () => { if (current + 1 < tracks.length) selectTrack(current + 1); });
  function render() {
    const ready = Number.isFinite(audio.duration) && audio.duration > 0 && !audio.error;
    rewind.disabled = forward.disabled = stop.disabled = !ready;
    const english = document.documentElement.lang === 'en';
    status.textContent = audio.error ? (english ? 'The track could not be loaded.' : 'فایل آهنگ بارگیری نشد.') :
      stopped ? (english ? 'Stopped. Back at the beginning.' : 'پخش متوقف شد و آهنگ به اول برگشت.') :
      needsPlay ? (english ? 'Press play to listen.' : 'برای شنیدن، دکمهٔ پخش را بزن.') : '';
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
  audio.addEventListener('play', () => { stopped = needsPlay = false; render(); });
  audio.addEventListener('seeked', () => { if (audio.currentTime > 0 && stopped) { stopped = false; render(); } });
  for (const event of ['loadedmetadata','durationchange','error','emptied']) audio.addEventListener(event, render);
  document.addEventListener('teax:language', () => { describeTrack(); render(); });
  describeTrack();
  render();
  document.querySelector('#extra-controls').hidden = false;
})();
