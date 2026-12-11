'use strict';
const SporeGame = (() => {
  const floor = 270, width = 640, height = 320;
  const maps = [
    {name:['بیشهٔ شب‌تاب','Firefly Grove'], end:1840, flag:990,
      land:[[0,415],[485,875],[951,1340],[1425,1920]], caps:[[190,225,74],[283,183,72],[676,215,82],[838,196,95],[1235,218,84],[1348,192,76],[1575,221,85]],
      coins:[[120,245],[219,201],[312,159],[440,190],[560,245],[710,191],[878,172],[1030,244],[1267,194],[1385,168],[1607,197],[1763,243]],
      shield:[322,165], gems:[[701,166],[1385,139]], ember:[864,156], bugs:[[565,750],[1070,1190],[1500,1645]]},
    {name:['درهٔ کهربا','Amber Hollow'], end:2030, flag:1015,
      land:[[0,360],[437,725],[806,1150],[1238,1510],[1598,2120]], caps:[[160,220,76],[280,185,70],[545,216,80],[712,193,78],[940,216,78],[1120,190,80],[1354,217,76],[1490,191,85],[1777,214,80]],
      coins:[[105,244],[190,196],[310,161],[395,196],[586,190],[748,167],[867,243],[970,190],[1160,166],[1295,245],[1384,193],[1535,167],[1650,242],[1810,191],[1965,245]],
      shield:[580,199], gems:[[310,130],[1379,164],[1815,160]], ember:[746,145], bugs:[[478,603],[844,959],[1270,1390],[1695,1830]]},
    {name:['گردنهٔ بلور','Crystal Pass'], end:2230, flag:1150,
      land:[[0,300],[396,650],[752,1002],[1112,1380],[1490,1720],[1833,2080],[2170,2310]],
      caps:[[145,218,70],[244,168,57],[511,216,67],[628,178,55],[847,218,65],[965,181,54],[1205,216,64],[1340,174,54],[1570,218,62],[1700,176,54],[1915,216,60],[2050,178,54]],
      coins:[[91,244],[177,191],[203,174],[269,143],[348,202],[457,242],[544,188],[653,151],[796,244],[879,192],[986,155],[1050,200],[1150,244],[1233,189],[1362,148],[1530,245],[1597,191],[1724,150],[1870,245],[1940,187],[2074,151],[2132,199],[2200,244]],
      shield:[1227,198], gems:[[266,114],[990,128],[1727,124],[2076,125]], ember:[653,127], bugs:[[428,528],[777,900],[1210,1306],[1510,1616],[1880,1990]]},
    {name:['صخره‌های مهتاب','Moonlit Cliffs'], end:2495, flag:1245,
      land:[[0,280],[391,635],[754,960],[1084,1330],[1456,1705],[1827,2011],[2140,2310],[2436,2575]],
      caps:[[128,221,66],[232,166,50],[465,218,58],[583,165,48],[821,215,59],[932,170,50],[1143,220,55],[1264,166,48],[1518,216,57],[1636,163,46],[1870,214,57],[1975,170,46],[2174,219,55],[2278,168,45]],
      coins:[[82,244],[154,194],[200,171],[253,138],[338,199],[419,245],[490,193],[604,140],[694,202],[781,244],[844,189],[954,142],[1017,200],[1120,245],[1165,193],[1285,139],[1382,197],[1483,245],[1541,189],[1656,137],[1760,199],[1850,243],[1893,188],[1995,144],[2075,197],[2155,244],[2197,193],[2300,141],[2374,195],[2461,244]],
      shield:[1546,199], gems:[[254,107],[950,116],[1283,111],[1661,108],[2298,113]], ember:[605,112], bugs:[[401,480],[522,590],[770,878],[1105,1194],[1478,1590],[1842,1966],[2151,2250]]}
  ];
  function load(state) {
    const map = maps[state.stage]; state.map = map;
    state.coins = map.coins.map(([x,y])=>({x,y,taken:false}));
    state.gems = map.gems.map(([x,y])=>({x,y,taken:false}));
    state.ember = state.stage===state.emberStage ? {x:map.ember[0],y:map.ember[1],taken:false} : null;
    state.shield = {x:map.shield[0], y:map.shield[1], taken:false};
    state.bugs = map.bugs.map(([left,right],index)=>({x:left,left,right,y:floor-16,vx:(index%2 ? 28:38)+7*state.stage,alive:true}));
    state.check = false; spawn(state);
  }
  function spawn(state) {
    state.player = {x:state.check ? state.map.flag+20 : 45,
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
    for(const gem of state.gems){
      if(!gem.taken&&overlaps(hero,gem.x-7,gem.y-9,14,18)){gem.taken=true;state.score+=5;state.notice='gem';}
    }
    const ember=state.ember;
    if(ember&&!ember.taken&&overlaps(hero,ember.x-9,ember.y-11,18,22)){
      ember.taken=true;hero.x=map.end-38;hero.y=floor-hero.h;hero.vx=hero.vy=0;hero.ground=true;
      hero.grace=.1;hero.buffer=0;hero.safe=1.2;state.check=true;state.notice='warp';return;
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
