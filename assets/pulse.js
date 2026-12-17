const PulseBattle = (() => {
  const stages=[
    {slots:[0,2,4],damage:10},
    {slots:[0,1,2,3,4],damage:15},
    {slots:[0,1,2,3,4,5,6,7],damage:20}
  ];
  const paths=[
    [[-8.5,9],[-6.6,11.8],[-3.9,10]],
    [[-5.5,15.6],[-2,16],[-1.8,12.7]],
    [[2.1,8.6],[0,6],[-2.1,9.2]],
    [[1.8,12.7],[2,16],[5.5,15.6]],
    [[3.9,10],[6.6,11.8],[8.5,9]],
    [[-6.1,16],[-6,21],[-9,23]],
    [[9,23],[6,21],[6.1,16]],
    [[3.4,21],[0,24.5],[-3.4,21]]
  ];
  function create(stage=0,entryPoints=0) {
    const {slots,damage}=stages[stage];
    const bots=PulseArt.stations.map(([side,depth],index)=>({
      side,depth,stride:0,waypoint:0,charging:false,out:!slots.includes(index),
      next:1900+index*810,speed:1.12+(index%3)*.23,
      route:[...paths[index],[side,depth]]
    }));
    return {bots,stage,entryPoints,total:slots.length,damage,health:100,bolts:[],damagedAt:-1000};
  }
  function walk(player,bot,delta) {
    const [endSide,endDepth]=bot.route[bot.waypoint];
    const distance=Math.hypot(endSide-bot.side,endDepth-bot.depth);
    const step=Math.min(distance,delta*bot.speed);
    const side=bot.side+(endSide-bot.side)*step/(distance||1);
    const depth=bot.depth+(endDepth-bot.depth)*step/(distance||1);
    const blocked=PulseArt.inCrate(side,depth,.65)||Math.hypot(side-player.side,depth-player.depth)<1.13||
      player.battle.bots.some(other=>other!==bot&&!other.out&&Math.hypot(other.side-side,other.depth-depth)<1.45);
    if(!blocked) {
      bot.side=side;bot.depth=depth;
      bot.stride+=step*5.2;
    }
    if(blocked||distance<=step)bot.waypoint=(bot.waypoint+1)%bot.route.length;
  }
  function advance(player,delta) {
    const battle=player.battle;
    battle.bots.forEach((bot,index)=>{
      if(bot.out)return;
      const across=player.side-bot.side,along=player.depth-bot.depth;
      const distance=Math.hypot(across,along);
      bot.charging=player.elapsed>=bot.next-620;
      if(!bot.charging)walk(player,bot,delta);
      if(player.elapsed<bot.next)return;
      bot.charging=false;
      bot.next=player.elapsed+5400+index*210;
      battle.bolts.push({side:bot.side,depth:bot.depth,
        across:across/distance,along:along/distance});
    });
    battle.bolts=battle.bolts.filter(bolt=>{
      const step=delta*6.8;
      bolt.side+=step*bolt.across;
      bolt.depth+=step*bolt.along;
      if(Math.abs(bolt.side)>12||bolt.depth<0||bolt.depth>30||PulseArt.inCrate(bolt.side,bolt.depth,.12))return false;
      if(Math.hypot(bolt.side-player.side,bolt.depth-player.depth)>.56)return true;
      if(player.elapsed-battle.damagedAt>520) {
        battle.health=Math.max(0,battle.health-battle.damage);
        battle.damagedAt=player.elapsed;
      }
      return false;
    });
  }
  return {create,advance,stageCount:stages.length};
})();

(() => {
  const byId = id => document.getElementById(id);
  const canvas = byId('range'), arena = byId('arena');
  const draw = PulseArt.create(canvas);
  const modes = document.querySelectorAll('[data-mode]');
  const kits = document.querySelectorAll('[data-kit]');
  const choose = (fa,en) => document.documentElement.lang==='en' ? en : fa;
  const clamp = (value,min,max) => Math.min(max,Math.max(min,value));
  const duration = 45000;
  const recordKey = 'teax.pulse.best';
  const stick=byId('stick'),trigger=byId('trigger'),zoomButton=byId('zoom');
  const equipment = [
    {color:'#80ecd3',delay:205,points:100,radius:0,
      tip:['شاهین · هر برخورد ۱۰۰ امتیاز، مرکز نارنجی دو برابر.','Falcon · 100 per hit, double for the orange core.']},
    {color:'#ffbd77',delay:130,points:65,radius:0,
      tip:['تندر · برای شلیک پیوسته، دکمهٔ شلیک یا فاصله را نگه دار. هر برخورد ۶۵ امتیاز.','Thunder · Hold Fire or Space for continuous fire. 65 per hit.']},
    {color:'#ffb9a4',delay:390,points:80,radius:17,
      tip:['اطلس · محدودهٔ برخورد بزرگ‌تر، هر برخورد ۸۰ امتیاز.','Atlas · Larger hit area. 80 per hit.']},
    {color:'#afdfb6',delay:850,points:160,radius:0,
      tip:['اسنایپر · زوم سه‌برابری با دکمهٔ 3× یا کلید Z. هر برخورد ۱۶۰ امتیاز.','Sniper · Press Z or tap 3× to zoom. 160 per hit.']},
    {color:'#ffc18b',delay:155,points:90,radius:0,
      tip:['کلت · تک‌شلیک سریع، هر برخورد ۹۰ امتیاز.','Pistol · Fast single shots. 90 per hit.']},
    {color:'#ffd466',delay:670,points:135,radius:26,
      tip:['دژ · مدل سنگین با بزرگ‌ترین حلقهٔ برخورد؛ هر برخورد ۱۳۵ امتیاز.','Bastion · Heavy model with the widest hit circle. 135 per hit.']}
  ];
  const held=new Set();
  const finePointer=matchMedia('(any-pointer: fine)');
  let mouseMode=canvas.requestPointerLock?'idle':'fallback';
  let resumeMouse=false;
  let state,frame,previous,look,stickId,triggerId,audio,best=0;
  let strafe=0,advance=0;
  const playable=()=>state.phase==='ready'||state.phase==='play';
  try { best=Number(localStorage.getItem(recordKey))||0; } catch {}
  window.addEventListener('storage',event=>{
    if(event.key===recordKey) {
      best=Number(event.newValue)||0;
      text('best',best);
    }
  });
  let sound=true;
  const text = (id,value) => {
    const element=byId(id);
    if(element.textContent!==String(value))element.textContent=value;
  };
  function releaseStick() {
    strafe=0;advance=0;stickId=null;
    stick.firstElementChild.style.transform='';
  }
  function clearInput() {
    held.clear();look=null;triggerId=null;
    if(mouseMode!=='fallback')mouseMode='idle';
    if(document.pointerLockElement===canvas)document.exitPointerLock();
    releaseStick();
    cancelAnimationFrame(frame);
    frame=0;
  }
  function reset(mode,stage=0,points=0) {
    clearInput();
    const battle=mode==='battle'?PulseBattle.create(stage,points):null;
    state={mode,battle,phase:'ready',elapsed:0,kit:state?.kit||0,zoom:false,hits:0,shots:0,points,
      side:0,depth:3,yaw:0,pitch:0,stride:0,effects:[],next:0,cooldowns:Array(PulseArt.count).fill(0)};
    for(const button of modes)button.setAttribute('aria-pressed',button.dataset.mode===mode);
    paint();
  }
  function paint(){
    draw(state,equipment[state.kit]);
    const timed=state.mode==='rush', remaining=Math.ceil((duration-state.elapsed)/1000);
    const paused=state.phase==='paused', done=state.phase==='done';
    const accuracy=state.shots?Math.round(state.hits/state.shots*100)+'%':'—';
    const battle=state.battle;
    text('hitLabel',battle?choose('باقی‌مانده','Left'):choose('برخورد','Hits'));
    text('hits',battle?battle.total-state.hits:state.hits);
    text('accuracy',accuracy);text('points',state.points);text('best',best);
    byId('time').hidden=!!battle;
    byId('life').hidden=!battle;
    byId('battleHelp').hidden=!battle;
    byId('challengeBest').hidden=!!battle;
    byId('stageInfo').hidden=!battle;
    if(battle){
      text('stageNumber',(battle.stage+1)+' / '+PulseBattle.stageCount);
      text('damage',battle.damage);
      text('healthValue',battle.health);
      if(byId('health').value!==battle.health)byId('health').value=battle.health;
      byId('life').classList.toggle('low',battle.health<=30);
    }
    text('time',timed?'0:'+String(remaining).padStart(2,'0'):'∞');
    byId('time').classList.toggle('urgent',timed && remaining<=10);
    byId('pause').disabled=state.phase!=='play';
    byId('veil').hidden=!paused&&!done;
    zoomButton.hidden=state.kit!==3;
    zoomButton.disabled=paused||done;
    zoomButton.setAttribute('aria-pressed',state.zoom);
    const clickToLook=finePointer.matches&&mouseMode==='idle';
    const hint=clickToLook?choose('برای کنترل موس یک بار کلیک کن','Click once to enable mouse look'):
      battle?choose('برای شروع مرحلهٔ '+(battle.stage+1)+' شلیک کن','Fire to start stage '+(battle.stage+1)):
      timed?choose('اولین شلیک، شروع چالش','First shot starts the clock'):
      mouseMode==='locked'?choose('کلیک چپ برای شلیک · Esc برای آزاد کردن موس','Left click to fire · Esc to release mouse'):
      finePointer.matches?choose('موس رو حرکت بده و با کلیک شلیک کن','Move the mouse to aim and click to fire'):
      choose('برای چرخش، تصویر رو بکش','Swipe to look around');
    text('notice',state.phase!=='ready'||state.zoom||state.stride||state.yaw||state.pitch?'':hint);
    if(paused||done){
      let title=choose('پایان چالش','Time’s up'),action=choose('دوباره بازی کن','Play again');
      if(paused) {
        title=choose('مکث','Paused');action=choose('ادامه','Resume');
      } else if(battle&&!battle.health) {
        title=choose('جان تموم شد','Out of health');action=choose('تکرار همین مرحله','Retry stage');
      } else if(battle&&battle.stage+1<PulseBattle.stageCount) {
        title=choose('مرحله رو بردی!','Stage clear!');action=choose('مرحلهٔ بعد','Next stage');
      } else if(battle)title=choose('هر سه مرحله رو بردی!','All stages cleared!');
      text('state',title);
      text('result',choose('امتیاز: ','Score: ')+state.points+choose('  ·  دقت: ','  ·  Accuracy: ')+accuracy);
      text('again',action);
    }
  }
  function setKit(index){
    if(index!==state.kit)state.zoom=false;
    state.kit=index;
    for(const button of kits)button.setAttribute('aria-pressed',Number(button.dataset.kit)===index);
    arena.style.setProperty('--kit',equipment[index].color);
    text('tip',choose(...equipment[index].tip));
    paint();
  }
  function toggleZoom(){
    if(!playable()||state.kit!==3)return;
    state.zoom=!state.zoom;
    paint();
    canvas.focus({preventScroll:true});
  }
  zoomButton.addEventListener('click',toggleZoom);
  function tone(hit) {
    if(!sound||!window.AudioContext)return;
    try {
      if(!audio)audio=new AudioContext();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
      const note=audio.createOscillator(), gain=audio.createGain(), now=audio.currentTime;
      note.type='triangle';
      note.frequency.setValueAtTime(hit?570:330,now);
      note.frequency.exponentialRampToValueAtTime(hit?1130:95,now+.085);
      gain.gain.setValueAtTime(.085,now);
      gain.gain.exponentialRampToValueAtTime(.0001,now+.13);
      note.connect(gain).connect(audio.destination);
      note.start(now);note.stop(now+.14);
    } catch { byId('sound').disabled=true; }
  }
  function fire(){
    if(state.phase!=='play'||state.elapsed<state.next)return;
    const kit=equipment[state.kit];
    const tag=draw(state,kit);
    state.next=state.elapsed+kit.delay;
    state.shots++;
    const points=tag?kit.points*(state.kit===0 && tag>16?2:1):0;
    if(points) {
      state.hits++;state.points+=points;
      TeaxScores.add(state.mode,points);
      const index=(tag&15)-1;
      if(state.battle)state.battle.bots[index].out=true;
      else state.cooldowns[index]=state.elapsed+950;
    }
    state.effects.push({at:state.elapsed,color:kit.color,points});
    tone(points);
    if(state.battle&&state.hits===state.battle.total)finish();
  }
  function finish(){
    resumeMouse=mouseMode==='locked';
    clearInput();state.phase='done';
    if(state.mode==='rush'&&state.points>best){
      best=state.points;
      try {localStorage.setItem(recordKey,String(best));} catch {}
    }
    paint();
    byId('again').focus({preventScroll:true});
  }
  function pause(){
    if(state.phase==='ready'){clearInput();paint();return;}
    if(state.phase!=='play')return;
    resumeMouse=mouseMode==='locked';
    clearInput();state.phase='paused';paint();
    byId('again').focus({preventScroll:true});
  }
  function axis(plus,minus){return Number(held.has(plus))-Number(held.has(minus));}
  function turn(horizontal,vertical) {
    const magnification=state.zoom?3:1;
    state.yaw=(state.yaw+horizontal/magnification)%(2*Math.PI);
    state.pitch=clamp(state.pitch+vertical/magnification,-1.22,1.22);
  }
  function move(delta) {
    turn(axis('ArrowRight','ArrowLeft')*delta*1.92,axis('ArrowUp','ArrowDown')*delta*1.34);
    const across=axis('KeyD','KeyA')+strafe,along=axis('KeyW','KeyS')+advance;
    if(!across&&!along)return;
    const step=delta*5.2/Math.max(1,Math.hypot(across,along));
    const right=Math.cos(state.yaw),forward=Math.sin(state.yaw);
    const nextSide=state.side+step*(across*right+along*forward);
    const nextDepth=state.depth+step*(along*right-across*forward);
    const side=PulseArt.walkable(nextSide,state.depth,state.battle?.bots)?nextSide:state.side;
    const depth=PulseArt.walkable(side,nextDepth,state.battle?.bots)?nextDepth:state.depth;
    state.stride+=Math.hypot(side-state.side,depth-state.depth)*1.75;
    state.side=side;state.depth=depth;
  }
  function tick(now){
    frame=0;
    const elapsed=Math.max(0,now-previous);
    previous=now;
    const delta=Math.min(50,elapsed)/1000;
    if(state.phase==='play'){
      state.elapsed+=elapsed;
      if(state.mode==='rush'&&state.elapsed>=duration){state.elapsed=duration;finish();return;}
      state.effects=state.effects.filter(effect=>state.elapsed-effect.at<560);
    }
    move(delta);
    if(state.battle&&state.phase==='play') {
      PulseBattle.advance(state,delta);
      if(!state.battle.health){finish();return;}
    }
    if(state.kit===1&&(triggerId!==null||held.has('Space')))fire();
    if(!playable())return;
    const active=held.size||stickId!==null||triggerId!==null||state.effects.length||state.cooldowns.some(until=>until>state.elapsed);
    paint();
    if(active||(state.phase==='play'&&state.mode!=='free'))frame=requestAnimationFrame(tick);
  }
  function wake(){
    if(!frame){
      previous=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }
  function shoot(){
    if(state.phase==='ready')state.phase='play';
    fire();
    if(playable())wake();
  }
  function capture(element,event) {
    event.preventDefault();
    canvas.focus({preventScroll:true});
    element.setPointerCapture(event.pointerId);
  }
  function mouseFallback(){
    if(mouseMode!=='pending')return;
    mouseMode='fallback';
    paint();
  }
  function lockMouse(){
    if(mouseMode!=='idle')return;
    mouseMode='pending';
    try {
      canvas.requestPointerLock()?.catch(mouseFallback);
    } catch { mouseFallback(); }
  }
  document.addEventListener('pointerlockerror',mouseFallback);
  document.addEventListener('pointerlockchange',()=>{
    if(document.pointerLockElement===canvas){
      if(mouseMode!=='pending'||!playable()||document.hidden){
        document.exitPointerLock();
        return;
      }
      mouseMode='locked';
      paint();
    } else if(mouseMode==='locked')pause();
  });
  canvas.addEventListener('mousemove',event=>{
    if(!playable()||(mouseMode!=='locked'&&mouseMode!=='fallback'))return;
    const sensitivity=2.45/canvas.clientWidth;
    turn(event.movementX*sensitivity,-event.movementY*sensitivity);
    wake();
  });
  canvas.addEventListener('mousedown',event=>{
    if(!playable()||event.button!==0)return;
    event.preventDefault();
    canvas.focus({preventScroll:true});
    if(mouseMode==='idle')return lockMouse();
    if(mouseMode==='pending')return;
    triggerId='mouse';
    shoot();
  });
  window.addEventListener('mouseup',event=>{
    if(event.button===0&&triggerId==='mouse')triggerId=null;
  });
  canvas.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse'||!playable()||event.button!==0||look)return;
    capture(canvas,event);
    look={id:event.pointerId,left:event.clientX,top:event.clientY,moved:false};
  });
  canvas.addEventListener('pointermove',event=>{
    if(look?.id!==event.pointerId)return;
    const horizontal=event.clientX-look.left,vertical=event.clientY-look.top;
    if(!look.moved&&Math.hypot(horizontal,vertical)<3)return;
    look.moved=true;
    const sensitivity=(event.pointerType==='touch'?3.35:2.45)/canvas.clientWidth;
    turn(horizontal*sensitivity,-vertical*sensitivity);
    look.left=event.clientX;look.top=event.clientY;
    wake();
  });
  stick.addEventListener('pointerdown',event=>{
    if(!playable()||stickId!==null||event.button!==0)return;
    capture(stick,event);
    stickId=event.pointerId;
    steer(event);
  });
  function steer(event) {
    if(stickId!==event.pointerId)return;
    const rect=stick.getBoundingClientRect(),radius=rect.width*.34;
    const across=event.clientX-rect.left-rect.width/2,along=event.clientY-rect.top-rect.height/2;
    const length=Math.max(radius,Math.hypot(across,along));
    strafe=across/length;advance=-along/length;
    stick.firstElementChild.style.transform='translate('+strafe*radius+'px,'+(-advance*radius)+'px)';
    wake();
  }
  stick.addEventListener('pointermove',steer);
  trigger.addEventListener('pointerdown',event=>{
    if(!playable()||triggerId!==null||event.button!==0)return;
    capture(trigger,event);
    triggerId=event.pointerId;
    shoot();
  });
  trigger.addEventListener('click',event=>{if(playable()&&!event.detail)shoot();});
  for(const name of ['pointerup','pointercancel','lostpointercapture']) {
    arena.addEventListener(name,event=>{
      if(look?.id===event.pointerId) {
        if(name==='pointerup'&&!look.moved&&playable())shoot();
        look=null;
      }
      if(stickId===event.pointerId)releaseStick();
      if(triggerId===event.pointerId)triggerId=null;
    });
  }
  document.addEventListener('keydown',event=>{
    if(event.ctrlKey||event.metaKey||event.altKey||!playable())return;
    if(event.target!==document.body&&event.target!==canvas&&!arena.contains(event.target))return;
    if(event.code==='Space'&&event.target.closest('button'))return;
    const code=event.code;
    if(code==='Escape')return pause();
    if(!['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyP','KeyZ'].includes(code)&&!/^Digit[1-6]$/.test(code))return;
    event.preventDefault();
    if(event.repeat)return;
    if(code==='KeyP')return pause();
    if(code==='KeyZ')return toggleZoom();
    if(code.startsWith('Digit'))return setKit(Number(code.slice(-1))-1);
    held.add(code);
    if(code==='Space')shoot();
    else {move(.025);wake();}
  });
  window.addEventListener('keyup',event=>held.delete(event.code));
  canvas.addEventListener('blur',()=>held.clear());
  window.addEventListener('blur',pause);
  window.addEventListener('pagehide',pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  for(const button of modes)button.addEventListener('click',()=>{
    if(button.dataset.mode!==state.mode)reset(button.dataset.mode);
    canvas.focus({preventScroll:true});
  });
  for(const button of kits)button.addEventListener('click',()=>{
    setKit(Number(button.dataset.kit));
    if(playable())canvas.focus({preventScroll:true});
  });
  byId('pause').addEventListener('click',pause);
  byId('reset').addEventListener('click',()=>{reset(state.mode);canvas.focus({preventScroll:true});});
  byId('again').addEventListener('click',event=>{
    const battle=state.battle;
    if(state.phase==='paused'){state.phase='play';paint();wake();}
    else if(battle&&!battle.health)reset('battle',battle.stage,battle.entryPoints);
    else if(battle&&battle.stage+1<PulseBattle.stageCount)reset('battle',battle.stage+1,state.points);
    else reset(state.mode);
    canvas.focus({preventScroll:true});
    if(resumeMouse&&event.pointerType==='mouse')lockMouse();
  });
  byId('sound').addEventListener('click',()=>{
    sound=!sound;
    byId('sound').setAttribute('aria-pressed',sound);
    if(playable())canvas.focus({preventScroll:true});
  });
  const expand=byId('expand');
  expand.hidden=!document.fullscreenEnabled;
  expand.addEventListener('click',async()=>{
    try {
      if(document.fullscreenElement)await document.exitFullscreen();
      else await arena.requestFullscreen();
    } catch {expand.hidden=true;}
  });
  document.addEventListener('fullscreenchange',()=>{
    expand.setAttribute('aria-pressed',document.fullscreenElement===arena);
    if(playable())canvas.focus({preventScroll:true});
  });
  document.addEventListener('teax:language',()=>setKit(state.kit));
  reset('battle');
  setKit(0);
})();
