(() => {
  const byId = id => document.getElementById(id);
  const canvas = byId('scene'), pen = canvas.getContext('2d');
  const overlay = byId('overlay'), action = byId('action'), pause = byId('pause');
  const controls = Array.from(document.querySelectorAll('[data-pad]'));
  const keys = new Set(), touches = new Map();
  const {width,height,floor} = SporeGame;
  let state = SporeGame.fresh(), jump = false, last = 0, remainder = 0, frame = 0, paintedHud = '';
  const choose = (fa,en) => document.documentElement.lang === 'en' ? en : fa;
  const number = value => value.toLocaleString(document.documentElement.lang);
  const gameOverLines = [
    ['یالله بابا!','Come on!'],
    ['این‌قدر چلاغی؟','How are you still missing those jumps?'],
    ['گم شو از بازی بیرون، چلاغ!','Get outta here, butterfingers!']
  ];
  let lostRuns = 0;
  const notices = {shield:['قارچ آبی گرفتی؛ یک ضربه را دفع می‌کند.','Blue mushroom: shield for one hit.'],
    gem:['بلور گرفتی؛ پنج سکه!','Crystal collected: five coins!'],
    warp:['اخگر فانوس! فقط چند قدم تا پایان مرحله مانده.','Lantern Ember! The finish is just a few steps away.'],
    shieldLost:['سپر قارچی شکست.','Your mushroom shield broke.'],checkpoint:['فانوس میانی روشن شد.','Checkpoint lit.'],
    hurt:['یک جان کم شد. دوباره تلاش کن!','One life lost. Try again!']};
  const setText = (id, value) => { const item=byId(id); if(item.textContent!==value)item.textContent=value; };
  function hud() {
    const stamp=[state.mode,state.stage,state.score,state.lives,state.notice,document.documentElement.lang].join('/');
    if(stamp===paintedHud)return;
    paintedHud=stamp;
    setText('stage',number(state.stage+1)+' / '+number(SporeGame.maps.length));setText('coins',number(state.score));setText('lives',number(state.lives));
    const mode=state.mode;
    overlay.hidden=mode==='play';pause.hidden=mode!=='play'&&mode!=='paused';pause.textContent=mode==='paused'?choose('ادامه','Resume'):choose('مکث','Pause');
    controls.forEach(button=>{button.disabled=mode!=='play';});
    const panels={
      ready:[choose(...state.map.name),choose('از روی شکاف‌ها بپر و از حلزون‌ها رد شو.','Jump the gaps and hop over the snails.'),choose('شروع بازی','Start game')],
      paused:[choose('بازی متوقف شد','Game paused'),choose('وقتی آماده‌ای، ادامه بده.','Resume when you’re ready.'),choose('ادامهٔ بازی','Resume game')],
      between:[choose('فانوس روشن شد!','Lantern lit!'),choose(...(SporeGame.maps[state.stage+1]||state.map).name),choose('مرحلهٔ بعد','Next stage')],
      over:[choose('جان‌ها تمام شد','No lives left'),choose(...gameOverLines[Math.max(0,lostRuns-1)]),choose('دوباره بازی کن','Play again')],
      won:[choose('همهٔ فانوس‌ها روشن شدند!','Every lantern is lit!'),choose('سکه‌های تو: ','Your coins: ')+number(state.score),choose('دوباره بازی کن','Play again')]
    };
    if(panels[mode]){const [title,copy,label]=panels[mode];setText('overlay-title',title);setText('overlay-copy',copy);action.textContent=label;}
    setText('game-message',mode==='over'?'':state.notice&&notices[state.notice]?choose(...notices[state.notice]):'');
    document.title=choose('قارچ‌نورد','Spore Sprint')+' | TEAX AI';
  }
  function rect(left,top,span,depth,color){pen.fillStyle=color;pen.fillRect(Math.round(left),Math.round(top),span,depth);}
  function mushroom(left,top,span,cap){
    const center=left+span/2;
    rect(center-6,top+8,13,floor-top,'#a59494');rect(center+1,top+8,5,floor-top,'#e4c49e');
    rect(left,top,span,6,'#ffe2aa');rect(left+3,top+6,span-6,8,cap);rect(left+9,top+14,span-18,3,'#66465a');
    for(let spot=left+8;spot<left+span-5;spot+=18)rect(spot,top+6,7,3,'#ffe3ac');
  }
  function lamp(left,top,lit){
    rect(left-2,top,4,floor-top,'#705665');rect(left-8,top-3,16,3,'#474664');rect(left-7,top-16,14,13,'#554e63');
    rect(left-4,top-14,8,9,lit?'#fff6ac':'#93a6a4');rect(left-9,top-19,18,4,'#344356');rect(left-4,top-22,8,3,'#dcc897');
  }
  function draw(){
    const hero=state.player,map=state.map,time=state.clock,amber=state.stage===1;
    const camera=Math.max(0,Math.min(map.end+70-width,hero.x-width*.32));
    const skyColors=[['#213153','#85bea8'],['#483450','#ec9e70'],['#183d58','#7dcbd4'],['#242349','#9a83bd']][state.stage];
    const sky=pen.createLinearGradient(0,0,0,height);sky.addColorStop(0,skyColors[0]);sky.addColorStop(1,skyColors[1]);pen.fillStyle=sky;pen.fillRect(0,0,width,height);
    rect(492,41,27,27,'#ffe6ad');rect(488,46,35,17,'#ffe6ad');
    for(let star=0;star<42;star++){const pos=(star*117-camera*.11)%width;rect(pos<0?pos+width:pos,12+(star*31)%135,2,2,'#e3dcb1');}
    for(let layer=0;layer<2;layer++){
      const shift=camera*(layer?.40:.18),spacing=layer?89:131,base=layer?257:209;
      for(let index=Math.floor(shift/spacing)-1;index<=(shift+width)/spacing+1;index++){
        const left=index*spacing-shift,tree=55+(Math.abs(index*37)%75),top=base-tree,shade=layer?(amber?'#865a64':'#355e66'):(amber?'#a36c79':'#527b86');
        rect(left+23,top+15,13,tree+30,shade);rect(left+10,top+4,39,19,shade);rect(left,top+13,58,12,shade);rect(left+17,top,23,7,shade);
      }
    }
    pen.save();pen.translate(-Math.floor(camera),0);
    for(const [left,right] of map.land){
      rect(left,floor,right-left,height-floor,amber?'#805655':'#4d4659');rect(left,floor,right-left,6,amber?'#f2c478':'#9ee0a3');rect(left,floor+6,right-left,5,amber?'#bb8559':'#658e74');
      for(let tile=left+8;tile<right-7;tile+=24){rect(tile,floor+16,7,3,'#877483');rect(tile+3,floor+37,4,3,'#786576');}
      for(let tuft=left+17;tuft<right-5;tuft+=39){rect(tuft,floor-4,2,4,'#b8d49c');rect(tuft+3,floor-2,2,2,'#8bab81');}
    }
    for(const [left,top,span] of map.caps)mushroom(left,top,span,amber?'#ce7856':'#bf7484');
    for(const coin of state.coins)if(!coin.taken){
      const bob=Math.round(Math.sin(time*3+coin.x)*2),top=coin.y-6+bob;
      rect(coin.x-4,top,8,13,'#c27f42');rect(coin.x-6,top+3,12,7,'#ffc967');rect(coin.x-3,top+1,6,11,'#ffdc7d');rect(coin.x,top+3,2,6,'#fff8b8');
    }
    for(const gem of state.gems)if(!gem.taken){
      const top=gem.y+Math.round(Math.sin(time*3+gem.x)*2);
      rect(gem.x-3,top-8,6,16,'#7546a0');rect(gem.x-6,top-4,12,8,'#c18af5');
      rect(gem.x-3,top-6,5,7,'#f6d7ff');rect(gem.x+1,top,3,6,'#ac6ed9');
    }
    const ember=state.ember;
    if(ember&&!ember.taken){
      const top=ember.y+Math.round(Math.sin(time*3)*2);
      rect(ember.x-4,top-10,8,20,'#9d532e');rect(ember.x-8,top-6,16,12,'#ffad56');
      rect(ember.x-4,top-5,8,10,'#fff3a8');rect(ember.x-1,top-3,3,6,'#fffce4');
      for(const offset of [-13,13]){rect(ember.x+offset-2,top-1,5,2,'#ffe899');rect(ember.x+offset,top-3,1,5,'#ffe899');}
    }
    const shield=state.shield;if(!shield.taken){
      rect(shield.x-4,shield.y,8,8,'#ffe1b1');rect(shield.x-9,shield.y-4,18,7,'#58cfd2');rect(shield.x-5,shield.y-8,10,6,'#95f5e4');rect(shield.x+2,shield.y-5,3,3,'#fff3ba');
    }
    lamp(map.flag,floor-34,state.check);lamp(map.end,floor-58,true);
    for(const bug of state.bugs)if(bug.alive){
      const left=bug.x,top=bug.y,head=bug.vx>0?left+20:left+1;
      rect(left,top+11,25,5,'#f7cd9d');rect(left+5,top+2,13,11,'#b97983');rect(left+8,top,7,12,'#e3a2a1');rect(left+9,top+5,5,4,'#895770');
      rect(head,top+8,4,5,'#e3bd84');rect(head+1,top+5,2,4,'#ffdfad');
    }
    if(hero.safe<=0||Math.floor(time*12)%2===0||state.mode==='ready'){
      const left=Math.round(hero.x),top=Math.round(hero.y),step=hero.ground&&hero.vx?Math.floor(time*11)%2:0;
      if(hero.power){pen.strokeStyle='#8df1dc';pen.lineWidth=2;pen.beginPath();pen.arc(left+9,top+13,20,0,Math.PI*2);pen.stroke();}
      rect(left+2,top+9,13,11,'#ffe1aa');rect(left+1,top+16,16,6,'#4faab0');rect(left-2,top+19,7,3,'#f0ba73');
      rect(left+2-step*2,top+22,5,4,'#493e59');rect(left+11+step*2,top+22,5,4,'#493e59');
      rect(left-3,top+5,24,5,'#e88e67');rect(left,top+2,18,5,'#efb575');rect(left+5,top,9,3,'#fcd389');rect(left+3,top+4,4,3,'#fff3bc');rect(left+13,top+5,3,2,'#fff3bc');rect(left+(hero.face>0?12:4),top+11,2,3,'#273447');
    }
    pen.restore();
  }
  function clearInput(){keys.clear();touches.clear();jump=false;controls.forEach(button=>button.classList.remove('is-down'));}
  function loop(now){
    frame=0;
    if(state.mode!=='play')return;
    remainder+=Math.min(.09,(now-last)/1000);last=now;
    const held=Array.from(touches.values());
    const input={left:keys.has('ArrowLeft')||keys.has('KeyA')||held.includes('left'),right:keys.has('ArrowRight')||keys.has('KeyD')||held.includes('right'),jump};
    while(remainder>=1/60&&state.mode==='play'){SporeGame.step(state,input,1/60);input.jump=jump=false;remainder-=1/60;}
    if(state.mode==='over')lostRuns=Math.min(lostRuns+1,gameOverLines.length);
    if(state.mode==='won')lostRuns=0;
    draw();hud();
    if(state.mode==='play')frame=requestAnimationFrame(loop);else {clearInput();action.focus({preventScroll:true});}
  }
  function start(){
    if(state.mode==='won'||state.mode==='over')state=SporeGame.fresh();
    SporeGame.advance(state);clearInput();last=performance.now();remainder=0;hud();canvas.focus({preventScroll:true});
    if(!frame)frame=requestAnimationFrame(loop);
  }
  function freeze(){
    if(state.mode!=='play')return;
    state.mode='paused';cancelAnimationFrame(frame);frame=0;clearInput();hud();action.focus({preventScroll:true});
  }
  action.addEventListener('click',start);pause.addEventListener('click',()=>state.mode==='play'?freeze():start());
  canvas.addEventListener('keydown',event=>{
    if(state.mode!=='play')return;
    if(['KeyP','Escape'].includes(event.code)){event.preventDefault();freeze();return;}
    if(!['ArrowLeft','ArrowRight','KeyA','KeyD','ArrowUp','KeyW','Space'].includes(event.code))return;
    event.preventDefault();if(!event.repeat&&['ArrowUp','KeyW','Space'].includes(event.code))jump=true;keys.add(event.code);
  });
  window.addEventListener('keyup',event=>keys.delete(event.code));
  for(const button of controls){
    const release=event=>{touches.delete(event.pointerId);if(!Array.from(touches.values()).includes(button.dataset.pad))button.classList.remove('is-down');};
    button.addEventListener('pointerdown',event=>{
      if(state.mode!=='play')return;event.preventDefault();button.setPointerCapture(event.pointerId);touches.set(event.pointerId,button.dataset.pad);
      if(button.dataset.pad==='jump')jump=true;button.classList.add('is-down');
    });
    for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,release);
  }
  window.addEventListener('blur',freeze);document.addEventListener('visibilitychange',()=>{if(document.hidden)freeze();});
  document.addEventListener('teax:language',hud);
  const previous=document.referrer&&new URL(document.referrer);
  if(previous&&previous.origin===location.origin&&previous.pathname!==location.pathname)byId('game-back').href=previous.href;
  draw();hud();
})();
