'use strict';
const SporeGame = (() => {
  const floor = 270, width = 640, height = 320;
  const maps = [
    {name:['بیشهٔ شب‌تاب','Firefly Grove'], end:1840, flag:990,
      land:[[0,415],[485,875],[951,1340],[1425,1920]], caps:[[190,225,74],[283,183,72],[676,215,82],[838,196,95],[1235,218,84],[1348,192,76],[1575,221,85]],
      coins:[[120,245],[219,201],[312,159],[440,190],[560,245],[710,191],[878,172],[1030,244],[1267,194],[1385,168],[1607,197],[1763,243]],
      shield:[322,165], bugs:[[565,750],[1070,1190],[1500,1645]]},
    {name:['درهٔ کهربا','Amber Hollow'], end:2030, flag:1015,
      land:[[0,360],[437,725],[806,1150],[1238,1510],[1598,2120]], caps:[[160,220,76],[280,185,70],[545,216,80],[712,193,78],[940,216,78],[1120,190,80],[1354,217,76],[1490,191,85],[1777,214,80]],
      coins:[[105,244],[190,196],[310,161],[395,196],[586,190],[748,167],[867,243],[970,190],[1160,166],[1295,245],[1384,193],[1535,167],[1650,242],[1810,191],[1965,245]],
      shield:[580,199], bugs:[[478,603],[844,959],[1270,1390],[1695,1830]]}
  ];
  function load(state) {
    const map = maps[state.stage]; state.map = map;
    state.coins = map.coins.map(([x,y])=>({x,y,taken:false}));
    state.shield = {x:map.shield[0], y:map.shield[1], taken:false};
    state.bugs = map.bugs.map(([left,right],index)=>({x:left,left,right,y:floor-16,vx:index%2 ? 28:38,alive:true}));
    state.check = false; spawn(state);
  }
  function spawn(state) {
    state.player = {x:state.check ? state.map.flag+20 : 45,
      y:floor-26,w:18,h:26,vx:0,vy:0,ground:true,grace:.09,buffer:0,face:1,safe:.8,power:false};
  }
  function fresh() {
    const state={stage:0,lives:3,score:0,mode:'ready',notice:'',clock:0};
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
    const shield=state.shield;
    if(!shield.taken&&overlaps(hero,shield.x-9,shield.y-10,18,20)){shield.taken=true;hero.power=true;state.notice='shield';}
    for(const bug of state.bugs){
      if(!bug.alive)continue;
      bug.x+=bug.vx*dt;
      if(bug.x<=bug.left||bug.x>=bug.right){bug.x=Math.max(bug.left,Math.min(bug.right,bug.x));bug.vx*=-1;}
      if(!overlaps(hero,bug.x,bug.y,25,16))continue;
      if(feet<=bug.y+5 && hero.vy>0){bug.alive=false;hero.y=bug.y-hero.h;hero.vy=-245;hero.ground=false;}
      else {hurt(state,false);if(hero!==state.player||state.mode!=='play')return;}
    }
    if(!state.check&&hero.x>=map.flag){state.check=true;state.notice='checkpoint';}
    if(hero.x+hero.w>=map.end){state.mode=state.stage===maps.length-1?'won':'between';state.notice='';}
  }
  return Object.freeze({width,height,floor,maps,fresh,advance,step});
})();
