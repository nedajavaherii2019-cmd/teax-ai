'use strict';
const SporeGame = (() => {
  const floor = 270, width = 640, height = 320;
  const maps = [
    {name:['بیشهٔ شب‌تاب','Firefly Grove'], end:1840, flag:990,
      land:[[0,415],[485,875],[951,1340],[1425,1920]], caps:[[190,225,74],[283,183,72],[676,215,82],[838,196,95],[1235,218,84],[1348,192,76],[1575,221,85]],
      coins:[[120,245],[219,201],[312,159],[440,190],[560,245],[710,191],[878,172],[1030,244],[1267,194],[1385,168],[1607,197],[1763,243]],
      shield:[322,165], gems:[[701,166],[1385,139]], ember:[864,156],
      bugs:[['blob',555,678],['snail',1070,1190],['blob',1500,1645]]},
    {name:['درهٔ کهربا','Amber Hollow'], end:2030, flag:1015,
      land:[[0,360],[437,725],[806,1150],[1238,1510],[1598,2120]], caps:[[160,220,76],[280,185,70],[545,216,80],[712,193,78],[940,216,78],[1120,190,80],[1354,217,76],[1490,191,85],[1777,214,80]],
      coins:[[105,244],[190,196],[310,161],[395,196],[586,190],[748,167],[867,243],[970,190],[1160,166],[1295,245],[1384,193],[1535,167],[1650,242],[1810,191],[1965,245]],
      shield:[580,199], gems:[[310,130],[1379,164],[1815,160]], ember:[746,145],
      bugs:[['beetle',497,645],['snail',844,943],['blob',1318,1420],['beetle',1685,1886]]},
    {name:['گردنهٔ بلور','Crystal Pass'], end:2230, flag:1150,
      land:[[0,300],[396,650],[752,1002],[1112,1380],[1490,1720],[1833,2080],[2170,2310]],
      caps:[[145,218,70],[244,168,57],[511,216,67],[628,178,55],[847,218,65],[965,181,54],[1205,216,64],[1340,174,54],[1570,218,62],[1700,176,54],[1915,216,60],[2050,178,54]],
      coins:[[91,244],[177,191],[203,174],[269,143],[348,202],[457,242],[544,188],[653,151],[796,244],[879,192],[986,155],[1050,200],[1150,244],[1233,189],[1362,148],[1530,245],[1597,191],[1724,150],[1870,245],[1940,187],[2074,151],[2132,199],[2200,244]],
      shield:[1227,198], gems:[[266,114],[990,128],[1727,124],[2076,125]], ember:[653,127],
      bugs:[['ray',448,571],['beetle',819,929],['blob',1240,1312],['ray',1545,1660],['beetle',1898,2000]]},
    {name:['صخره‌های مهتاب','Moonlit Cliffs'], end:3000, flag:1245, arena:2460,
      land:[[0,280],[391,635],[754,960],[1084,1330],[1456,1705],[1827,2011],[2140,2310],[2436,3090]],
      caps:[[128,221,66],[232,166,50],[465,218,58],[583,165,48],[821,215,59],[932,170,50],[1143,220,55],[1264,166,48],[1518,216,57],[1636,163,46],[1870,214,57],[1975,170,46],[2174,219,55],[2278,168,45]],
      coins:[[82,244],[154,194],[200,171],[253,138],[338,199],[419,245],[490,193],[604,140],[694,202],[781,244],[844,189],[954,142],[1017,200],[1120,245],[1165,193],[1285,139],[1382,197],[1483,245],[1541,189],[1656,137],[1760,199],[1850,243],[1893,188],[1995,144],[2075,197],[2155,244],[2197,193],[2300,141],[2374,195],[2461,244]],
      shield:[1546,199], gems:[[254,107],[950,116],[1283,111],[1661,108],[2298,113]], ember:[605,112],
      bugs:[['blob',457,555],['ray',809,912],['beetle',1125,1180],['ray',1514,1637],['beetle',1875,1946],['blob',2195,2252],['guardian',2580,2820]]}
  ];
  const species = {
    snail:   {w:25,h:16,hp:1,speed:36,reward:1},
    blob:    {w:34,h:27,hp:1,speed:47,reward:2},
    beetle:  {w:44,h:32,hp:2,speed:45,reward:4},
    ray:     {w:34,h:26,hp:1,speed:60,reward:3},
    guardian:{w:84,h:54,hp:3,speed:57,reward:15}
  };
  function creature([kind,left,right],stage) {
    const body=species[kind], speed=body.speed+stage*5;
    return {...body,kind,left,right,x:kind==='guardian'?right:left,y:floor-body.h,
      speed,vx:kind==='guardian'?-speed:speed,alive:true,phase:0,warn:false,stun:0};
  }
  function load(state) {
    const map = maps[state.stage]; state.map = map;
    state.coins = map.coins.map(([x,y])=>({x,y,taken:false}));
    state.gems = map.gems.map(([x,y])=>({x,y,taken:false}));
    state.ember = state.stage===state.emberStage ? {x:map.ember[0],y:map.ember[1],taken:false} : null;
    state.shield = {x:map.shield[0], y:map.shield[1], taken:false};
    state.bugs = map.bugs.map(spec=>creature(spec,state.stage));
    state.guardian = state.bugs.find(bug=>bug.kind==='guardian');
    state.waves = [];
    state.inArena = false;
    state.check = false; spawn(state);
  }
  function spawn(state) {
    state.waves.length=0;
    state.player = {x:state.inArena ? state.map.arena+15 : state.check ? state.map.flag+20 : 45,
      y:floor-26,w:18,h:26,vx:0,vy:0,ground:true,grace:.09,buffer:0,face:1,safe:.8,power:false};
  }
  function fresh(random=Math.random) {
    const emberStage=random()<0.05 ? Math.floor(random()*maps.length) : -1;
    const state={stage:0,lives:3,score:0,mode:'ready',notice:'',clock:0,emberStage};
    load(state); return state;
  }
  function advance(state) {
    if (state.mode==='between') {state.stage++;load(state);state.notice='';}
    state.mode='play';
  }
  function hurt(state,fall) {
    const hero=state.player;
    if (!fall && hero.safe>0) return;
    if (!fall && hero.power) {hero.power=false;hero.safe=1.6;state.notice='shieldLost';return;}
    state.lives--;state.notice='hurt';
    if (state.lives<=0) {state.mode='over';return;} spawn(state);
  }
  function overlaps(hero,x,y,w,h) {return hero.x+hero.w>x && hero.x<x+w && hero.y+hero.h>y && hero.y<y+h;}
  function patrol(bug,dt,scale=1) {
    bug.x+=bug.vx*dt*scale;
    if(bug.x<=bug.left||bug.x>=bug.right){
      bug.x=Math.max(bug.left,Math.min(bug.right,bug.x));
      bug.vx*=-1;
    }
  }
  function moveCreature(state,bug,dt) {
    if(bug.stun>0){
      bug.stun=Math.max(0,bug.stun-dt);
      if(bug.kind==='guardian'){
        const progress=1-bug.stun/.54;
        bug.x=bug.retreatFrom+(bug.retreatTo-bug.retreatFrom)*progress;
      }
      return;
    }
    bug.phase+=dt;
    const ground=floor-bug.h;
    if(bug.kind==='blob'){
      const leap=(bug.phase%1.65)/.82;
      bug.y=ground-(leap<1 ? 4*leap*(1-leap)*(33+state.stage*6) : 0);
      patrol(bug,dt,leap<1?1.6:.25);
    } else if(bug.kind==='beetle'){
      const cycle=bug.phase%2.65;
      bug.warn=cycle>1.2&&cycle<1.75;
      if(bug.warn)bug.vx=state.player.x<bug.x?-bug.speed:bug.speed;
      else patrol(bug,dt,cycle>=1.75&&cycle<2.32?3.25:1);
    } else if(bug.kind==='ray'){
      const cycle=bug.phase%3;
      bug.warn=cycle>1.05&&cycle<1.6;
      const dive=Math.max(0,1-Math.abs(cycle-2.1)/.5);
      bug.y=ground-105+Math.sin(bug.phase*5)*5+100*dive;
      if(!bug.warn)patrol(bug,dt,dive>0?1.6:1);
    } else if(bug.kind==='guardian'){
      if(!state.inArena)return;
      const rage=3-bug.hp,windup=1.65-rage*.28;
      bug.warn=bug.phase>=windup&&bug.phase<windup+.6;
      if(bug.phase<windup)patrol(bug,dt,1+rage*.35);
      else if(!bug.warn){
        const leap=(bug.phase-windup-.6)/.65;
        if(leap<1)bug.y=ground-4*leap*(1-leap)*44;
        else {
          bug.phase=0;bug.y=ground;
          for(const sign of [-1,1])state.waves.push({x:bug.x+bug.w/2,vx:sign*(143+rage*24)});
        }
      }
    } else patrol(bug,dt);
  }
  function stomp(state,bug) {
    const hero=state.player;
    hero.y=bug.y-hero.h;hero.vy=bug.hp>1?-305:-265;hero.ground=false;hero.grace=0;
    bug.hp--;
    if(bug.hp===0){
      bug.alive=false;state.score+=bug.reward;
      if(bug.kind==='guardian'){state.waves.length=0;state.notice='cleared';}
    } else {
      bug.stun=.4;bug.warn=false;bug.phase=0;bug.y=floor-bug.h;
      bug.vx=hero.x+hero.w/2<bug.x+bug.w/2?bug.speed:-bug.speed;
      if(bug.kind==='guardian'){
        bug.stun=.54;bug.retreatFrom=bug.x;
        bug.retreatTo=bug.x<(bug.left+bug.right)/2?bug.right:bug.left;
        bug.vx=bug.retreatTo===bug.right?-bug.speed:bug.speed;
        state.notice='bossHit';
      } else state.notice='armor';
    }
  }
  function step(state,input,dt) {
    if (state.mode!=='play') return;
    const hero=state.player, map=state.map;
    state.clock+=dt;hero.safe=Math.max(0,hero.safe-dt);
    hero.grace=hero.ground ? .10 : Math.max(0,hero.grace-dt);
    hero.buffer=input.jump ? .12 : Math.max(0,hero.buffer-dt);
    const direction=Number(input.right)-Number(input.left);
    hero.vx=direction*198;if(direction) hero.face=direction;
    if(hero.grace>0 && hero.buffer>0){hero.vy=-385;hero.ground=false;hero.grace=hero.buffer=0;}
    const feet=hero.y+hero.h;
    hero.x=Math.max(0,Math.min(map.end+20,hero.x+hero.vx*dt));
    if(state.inArena)hero.x=Math.max(map.arena-10,hero.x);
    if(state.guardian?.alive)hero.x=Math.min(map.end-68-hero.w,hero.x);
    hero.vy=Math.min(580,hero.vy+1010*dt);hero.y+=hero.vy*dt;hero.ground=false;
    let landing=Infinity;
    function cross(left,right,top) {
      if(hero.vy>=0 && feet<=top+.01 && hero.y+hero.h>=top && hero.x+hero.w>left && hero.x<right) landing=Math.min(landing,top);
    }
    for(const [left,right] of map.land) cross(left,right,floor);
    for(const [left,top,span] of map.caps) cross(left,left+span,top);
    if(Number.isFinite(landing)){hero.y=landing-hero.h;hero.vy=0;hero.ground=true;}
    if(hero.y>height+24){hurt(state,true);return;}
    for(const coin of state.coins){
      if(!coin.taken&&overlaps(hero,coin.x-6,coin.y-7,12,14)){coin.taken=true;state.score++;}
    }
    for(const gem of state.gems){
      if(!gem.taken&&overlaps(hero,gem.x-7,gem.y-9,14,18)){gem.taken=true;state.score+=5;state.notice='gem';}
    }
    const ember=state.ember;
    if(ember&&!ember.taken&&overlaps(hero,ember.x-9,ember.y-11,18,22)){
      if(state.guardian)state.guardian.alive=false;
      state.waves.length=0;
      ember.taken=true;hero.x=map.end-38;hero.y=floor-hero.h;hero.vx=hero.vy=0;hero.ground=true;
      hero.grace=.1;hero.buffer=0;hero.safe=1.2;state.check=true;state.notice='warp';return;
    }
    const shield=state.shield;
    if(!shield.taken&&overlaps(hero,shield.x-9,shield.y-10,18,20)){shield.taken=true;hero.power=true;state.notice='shield';}
    if(state.guardian?.alive&&!state.inArena&&hero.x>=map.arena&&hero.ground){
      state.inArena=true;state.notice='arena';state.guardian.phase=0;
    }
    for(const bug of state.bugs){
      if(!bug.alive)continue;
      const oldTop=bug.y;
      moveCreature(state,bug,dt);
      if(!overlaps(hero,bug.x,bug.y,bug.w,bug.h))continue;
      if(feet<=oldTop+5 && hero.vy>0)stomp(state,bug);
      else {hurt(state,false);if(hero!==state.player||state.mode!=='play')return;}
    }
    for(const wave of state.waves){
      wave.x+=wave.vx*dt;
      if(overlaps(hero,wave.x-9,floor-13,18,13)){
        hurt(state,false);if(hero!==state.player||state.mode!=='play')return;
      }
    }
    if(state.waves.length)state.waves=state.waves.filter(wave=>wave.x>=map.arena-10&&wave.x<=map.end-68);
    if(!state.check&&hero.x>=map.flag){state.check=true;state.notice='checkpoint';}
    if(hero.x+hero.w>=map.end){state.mode=state.stage===maps.length-1?'won':'between';state.notice='';}
  }
  return Object.freeze({width,height,floor,maps,fresh,advance,step});
})();
