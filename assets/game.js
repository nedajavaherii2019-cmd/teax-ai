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
  const stageTips = [
    ['وقتی ژلهٔ تک‌چشم فرود اومد، روی سرش بپر.','Stomp the one-eyed jelly when it lands.'],
    ['سوسک زرهی بعد از هشدار می‌تازه. دو بار روی زرهش بپر.','The beetle charges after a warning. Stomp it twice.'],
    ['وقتی بال‌بلوری علامت داد، از مسیر شیرجه‌اش کنار برو.','Watch for the crystal ray’s warning, then dodge its dive.'],
    ['از موج‌ها بپر و سه بار روی سر غول مهتاب فرود بیا.','Jump over the waves and land on the Moon Guardian three times.']
  ];
  const notices = {shield:['قارچ آبی گرفتی؛ یک ضربه را دفع می‌کند.','Blue mushroom: shield for one hit.'],
    armor:['زره ترک خورد! یه پرش دیگه مونده.','Armor cracked! One more stomp.'],
    arena:stageTips[3],bossHit:['غول سریع‌تر شد! حواست به موج‌ها باشه.','The guardian is faster! Watch for waves.'],
    cleared:['غول مهتاب شکست خورد! ۱۵ سکه گرفتی و راه فانوس باز شد.','Moon Guardian defeated! 15 coins and a clear path to the lantern.'],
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
      ready:[choose(...state.map.name),choose(...stageTips[state.stage]),choose('شروع بازی','Start game')],
      paused:[choose('بازی متوقف شد','Game paused'),choose('وقتی آماده‌ای، ادامه بده.','Resume when you’re ready.'),choose('ادامهٔ بازی','Resume game')],
      between:mode==='between'&&[choose(...SporeGame.maps[state.stage+1].name),choose(...stageTips[state.stage+1]),choose('مرحلهٔ بعد','Next stage')],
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
  function drawCreature(bug,time){
    const left=Math.round(bug.x),top=Math.round(bug.y),center=left+bug.w/2;
    const facing=bug.vx>0?1:-1,beat=Math.sin(time*13)>0,ink='#241e40';
    const block=(offset,row,span,depth,color)=>rect(left+offset,top+row,span,depth,color);
    function pair(offset,row,span,depth,color){
      block(offset,row,span,depth,color);block(bug.w-offset-span,row,span,depth,color);
    }
    if(bug.kind==='snail'){
      const head=facing>0?20:1;
      block(0,11,25,5,'#f7cd9d');block(5,2,13,11,'#b97983');block(8,0,7,12,'#e3a2a1');
      block(9,5,5,4,'#895770');block(head,8,4,5,'#e3bd84');block(head+1,5,2,4,'#ffdfad');
    } else if(bug.kind==='blob'){
      const spring=bug.y+bug.h<floor-2;
      rect(left+3,floor-3,28,4,'#23394d88');
      block(2,9,30,14,ink);block(6,4,22,20,ink);block(10,0,14,5,ink);
      block(4,10,26,12,'#269c83');block(8,6,18,12,'#54df96');block(11,2,12,6,'#a3ff98');
      pair(spring?4:0,20,10,6,ink);pair(spring?6:2,20,6,4,'#6fe9a2');block(13,22,8,5,'#229885');
      block(9,7,16,13,ink);block(11,9,12,9,'#fff6cc');block(15+facing*2,9,5,9,ink);
      block(13+facing*2,9,4,3,'white');pair(6,15,3,3,'#ff968a');
    } else if(bug.kind==='beetle'){
      const shell=bug.stun?'#fff6bc':bug.hp===1?'#dd5a47':'#ff973f';
      pair(5,24,10,beat?8:6,ink);pair(16,24,5,beat?6:8,ink);
      block(2,10,40,17,ink);block(7,4,30,10,ink);block(14,0,16,6,ink);
      block(5,12,34,9,'#ac3b43');block(9,6,26,10,shell);block(16,2,12,7,'#ffde77');
      block(5,17,34,7,ink);pair(7,17,9,4,'#fff198');pair(11,15,6,3,ink);
      pair(0,7,4,12,'#ffe9ba');pair(3,13,4,7,'#ffba67');pair(16,22,4,5,'#f6d2aa');
      if(bug.hp===1){block(21,1,4,6,ink);block(18,6,5,4,ink);block(21,9,3,6,ink);}
    } else if(bug.kind==='ray'){
      const wing=beat?-5:3;
      pair(-12,wing,9,8,ink);pair(-7,wing+5,11,10,ink);pair(-2,wing+9,12,9,ink);
      pair(-10,wing+2,5,4,'#fce6ff');pair(-5,wing+6,8,6,'#80f2fc');pair(1,wing+10,9,6,'#9783fd');
      block(3,6,28,13,ink);block(8,2,18,20,ink);block(13,0,8,26,ink);
      block(10,4,14,15,'#734bc1');block(14,2,6,20,'#d396ff');block(6,9,22,8,ink);
      pair(8,10,7,4,'#acfaff');pair(10,14,5,2,'#6588ff');block(15,19,4,5,'#fdf0ff');
      if(bug.warn)for(let row=top+32;row<floor-4;row+=10)rect(center-1,row,3,5,'#ffd071');
    } else {
      const glow=bug.stun?'#ffffff':bug.warn?'#ff815b':'#7cf5ff';
      const stone=bug.hp===1?'#ae5079':'#6e63ae';
      pair(11,40,22,14,ink);pair(15,44,14,6,stone);
      pair(0,19,20,26,ink);pair(3,22,14,17,stone);pair(3,24,14,4,'#b9adff');
      pair(5,31,10,3,glow);pair(7,34,6,3,glow);
      block(14,9,56,33,ink);block(19,3,46,9,ink);block(26,0,32,5,ink);
      block(18,12,48,24,stone);block(22,6,40,12,'#a196ea');block(28,3,28,5,glow);
      pair(10,1,6,9,'#ffd38b');pair(13,7,8,7,'#e6976e');pair(17,13,7,5,'#fed683');
      block(22,14,40,16,ink);block(28,11,28,21,ink);block(31,14,22,14,glow);
      block(37,12,10,18,glow);block(39+facing*3,14,6,14,ink);block(37+facing*3,15,5,4,'white');
      pair(23,32,7,4,'#ffc27d');pair(30,35,5,8,'#d1ccff');block(39,35,6,5,glow);
      for(let index=0;index<3;index++){
        block(19+index*16,-11,14,7,ink);
        if(index<bug.hp)block(21+index*16,-9,10,3,'#ff8788');
      }
    }
    if(bug.warn){
      const mark=top-(bug.kind==='guardian'?34:23);
      rect(center-7,mark,14,18,ink);rect(center-5,mark+2,10,14,'#ffbd5f');
      rect(center-2,mark+3,4,7,ink);rect(center-2,mark+12,4,3,ink);
    }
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
    const locked=state.guardian?.alive;
    lamp(map.flag,floor-34,state.check);lamp(map.end,floor-58,!locked);
    if(map.arena){
      lamp(map.arena,floor-34,state.inArena);
      const gate=map.end-68;
      rect(gate-11,158,23,10,'#373253');rect(gate-8,161,17,4,locked?'#ff9a81':'#7cf5ff');
      rect(gate-11,floor-6,23,6,'#373253');
      if(locked){
        rect(gate,168,5,floor-174,'#db668b');rect(gate+1,168,2,floor-174,'#ffc890');
        for(let row=176;row<floor-9;row+=16)rect(gate-2,row,9,4,'#ffbe84');
      }
    }
    for(const bug of state.bugs)if(bug.alive&&bug.x+bug.w+12>camera&&bug.x-12<camera+width)drawCreature(bug,time);
    for(const wave of state.waves){
      const dir=Math.sign(wave.vx);
      rect(wave.x-10,floor-6,20,6,'#fb736f');rect(wave.x-6,floor-13,12,11,'#ffae65');
      rect(wave.x-3,floor-11,6,9,'#fff7bc');rect(wave.x-15*dir-3,floor-4,6,3,'#ffcf87');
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
    const previousScore=state.score;
    while(remainder>=1/60&&state.mode==='play'){SporeGame.step(state,input,1/60);input.jump=jump=false;remainder-=1/60;}
    if(state.score>previousScore)TeaxScores.add('spore',state.score-previousScore);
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
