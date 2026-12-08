(() => {
  const lead = document.querySelector('article#euler > p');
  if (!lead) return;
  const box = document.createElement('section');
  box.className = 'bridge-puzzle'; box.setAttribute('aria-labelledby','bridge-title');
  box.innerHTML = '<h3 id="bridge-title"></h3><p class="bridge-intro"></p><div class="bridge-settings"><label><span></span> <select class="control bridge-mode"><option value="7"></option><option value="6"></option></select></label><label><span></span> <select class="control bridge-start"></select></label></div><div class="bridge-map" dir="ltr"><svg viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true"><path fill="#254753" d="M0 72Q150 42 265 65T400 48V0H0ZM0 235Q112 266 229 241T400 248V300H0Z"/><ellipse cx="100" cy="150" rx="56" ry="37" fill="#254753"/><path d="M272 149Q310 105 400 112V186Q312 194 272 149" fill="#254753"/><g class="bridge-paths"></g></svg></div><p class="bridge-status" role="status" aria-live="polite" aria-atomic="true"></p><div class="bridge-actions"><button class="control" type="button"></button><button class="control" type="button"></button></div>';
  const map = box.querySelector('.bridge-map'), paths = map.querySelector('g');
  const mode = box.querySelector('.bridge-mode'), start = box.querySelector('.bridge-start');
  const [undo,reset] = box.querySelectorAll('.bridge-actions button');
  const lands = {A:[100,150], B:[204,30], C:[204,270], D:[326,150]};
  const bridges = [
    ['A','B',84,76],['A','B',164,103],['A','C',84,224],['A','C',164,197],
    ['A','D',213,150],['D','B',303,76],['D','C',303,224]
  ];
  const letters = {A:'آ',B:'ب',C:'ج',D:'د'};
  const choose = (fa,en) => document.documentElement.lang === 'en' ? en : fa;
  const name = land => choose(letters[land],land);
  const num = value => value.toLocaleString(document.documentElement.lang);
  const place = (node,x,y) => { node.style.left = x/4+'%'; node.style.top = y/3+'%'; };
  const markers = Object.entries(lands).map(([land,[x,y]]) => {
    start.add(new Option(land,land));
    const marker = document.createElement('span'); marker.className = 'bridge-land';
    place(marker,x,y); map.append(marker); return marker;
  });
  const trail = []; let notice = '';
  const current = () => trail.length ? trail[trail.length-1].to : start.value;
  const crossed = index => trail.some(move => move.index === index);
  const ui = bridges.map(([from,to,x,y],index) => {
    const [ax,ay]=lands[from], [bx,by]=lands[to];
    const line=document.createElementNS('http://www.w3.org/2000/svg','path');
    line.setAttribute('d','M'+ax+' '+ay+' Q'+(2*x-(ax+bx)/2)+' '+(2*y-(ay+by)/2)+' '+bx+' '+by);
    paths.append(line);
    const button=document.createElement('button');button.type='button';button.className='bridge-cross';place(button,x,y);map.append(button);
    button.addEventListener('click',() => {
      const here=current();
      if(crossed(index)) notice='used';
      else if(here!==from && here!==to) notice='far';
      else { trail.push({index,to:here===from ? to : from}); notice=''; }
      render();
    });
    return {line,button};
  });
  function render() {
    const here=current(), total=Number(mode.value);
    box.querySelector('h3').textContent=choose('هفت پل؛ خودت مسیر را بساز','Seven bridges: find your route');
    box.querySelector('.bridge-intro').textContent=choose('از یک خشکی شروع کن و روی شمارهٔ پلی که به آن وصل است بزن. چند پل را می‌توانی بدون تکرار طی کنی؟','Choose a starting bank and tap a numbered bridge connected to it. How many can you cross without repeats?');
    const labels=box.querySelectorAll('.bridge-settings label > span');
    labels[0].textContent=choose('نقشه','Map');labels[1].textContent=choose('شروع از','Start at');
    mode.options[0].textContent=choose('هفت پل اصلی','Original seven bridges');mode.options[1].textContent=choose('با حذف پل هفتم','Remove the seventh bridge');
    Object.keys(lands).forEach((land,index) => {
      start.options[index].textContent=name(land);markers[index].textContent=name(land);
      markers[index].classList.toggle('here',land===here);
    });
    ui.forEach(({line,button},index) => {
      const [from,to]=bridges[index], used=crossed(index);
      button.hidden=index>=total;line.style.display=index>=total ? 'none':'';
      line.classList.toggle('used',used); button.classList.toggle('used',used);
      button.textContent=(used?'✓':'')+num(index+1);
      button.setAttribute('aria-label',choose('پل ','Bridge ')+num(index+1)+': '+name(from)+' ↔ '+name(to)+(used?choose('، طی شده',', crossed'):''));
    });
    undo.textContent=choose('یک گام عقب','Undo one crossing');undo.disabled=!trail.length;
    reset.textContent=choose('شروع دوباره','Start over');
    const possible=bridges.slice(0,total).some(([from,to],index)=>!crossed(index)&&(from===here||to===here));
    const message=notice==='used' ? choose('این پل را قبلاً طی کردی.','You already crossed this bridge.')
      :notice==='far' ? choose('این پل به خشکی فعلی وصل نیست.','This bridge is not connected to your current bank.')
      :trail.length===total ? choose('مسیر کامل شد؛ از هر شش پل یک بار گذشتی!','Complete! You crossed all six bridges exactly once.')
      :!possible ? choose('اینجا راه تازه‌ای نمانده. یک گام برگرد یا نقشهٔ شش‌پل را امتحان کن.','No unused bridge leads out of here. Undo a step or try the six-bridge map.'):'';
    box.querySelector('.bridge-status').textContent=choose('اینجایی: ','You are at ')+name(here)+' · '+num(trail.length)+choose(' از ',' of ')+num(total)+choose(' پل. ',' bridges. ')+message;
  }
  function restart(){trail.length=0;notice='';render();}
  undo.addEventListener('click',()=>{trail.pop();notice='';render();});
  reset.addEventListener('click',restart); start.addEventListener('change',restart);mode.addEventListener('change',restart);
  document.addEventListener('teax:language',render);lead.after(box);render();
})();
