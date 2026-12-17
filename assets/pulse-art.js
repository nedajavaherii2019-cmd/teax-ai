const PulseArt = (() => {
  const stations = [[-5.6,10.8],[-3,14],[0,10.5],[3,14],[5.6,10.8],[-8,20],[8,20],[0,23]];
  const crates = [[-5.8,6.6,1.9,1.6],[5.8,6.6,1.9,1.6],[-8.5,14,2.7,2.4],
    [8.5,14,2.7,2.4],[-2.8,18,3,1.8],[2.8,18,3,1.8],[0,27,4,2.2]];
  function inCrate(side,depth,margin=0) {
    return crates.some(([left,front,width,length])=>Math.abs(left-side)<width/2+margin && Math.abs(front-depth)<length/2+margin);
  }
  function walkable(side,depth,bots) {
    return Math.abs(side)<11.4 && depth>.6 && depth<29.4 &&
      !inCrate(side,depth,.35) && (bots
        ? !bots.some(bot=>!bot.out&&Math.hypot(bot.side-side,bot.depth-depth)<1.12)
        : !stations.some(([left,front])=>Math.abs(left-side)<1.05&&Math.abs(front-depth)<.9));
  }
  function tint(color,light=1) {
    const red=Math.min(255,(color>>16)*light)|0;
    const green=Math.min(255,((color>>8)&255)*light)|0;
    const blue=Math.min(255,(color&255)*light)|0;
    return (255<<24)|(blue<<16)|(green<<8)|red;
  }
  function mesh() {
    const faces=[];
    function face(points,color,light=1,tag=0) {
      faces.push({points,color:tint(color,light),tag});
    }
    function span(front,back,color,tag,shades) {
      face(front,color,.9,tag);
      face(back,color,.76,tag);
      for(let index=0;index<front.length;index++) {
        const next=(index+1)%front.length;
        face([front[index],front[next],back[next],back[index]],color,shades[index],tag);
      }
    }
    function box(side,up,depth,width,height,length,color,tag=0) {
      const edge=front=>[[side-width/2,up+height/2,front],[side+width/2,up+height/2,front],
        [side+width/2,up-height/2,front],[side-width/2,up-height/2,front]];
      span(edge(depth-length/2),edge(depth+length/2),color,tag,[1.22,.68,.42,1.02]);
    }
    function bevel(side,up,depth,width,height,length,cut,color,tag=0) {
      const right=side+width/2,left=side-width/2,top=up+height/2,base=up-height/2;
      const edge=front=>[[left+cut,top,front],[right-cut,top,front],[right,top-cut,front],
        [right,base+cut,front],[right-cut,base,front],[left+cut,base,front],[left,base+cut,front],[left,top-cut,front]];
      span(edge(depth-length/2),edge(depth+length/2),color,tag,[1.28,.98,.62,.5,.38,.61,.87,1.13]);
    }
    function round(side,up,front,back,radius,color,endRadius=radius) {
      const ring=(depth,size)=>Array.from({length:16},(_,index)=>{
        const angle=index*Math.PI/8;
        return [side+Math.sin(angle)*size,up+Math.cos(angle)*size,depth];
      });
      span(ring(front,radius),ring(back,endRadius),color,0,
        [1.15,.95,.8,.63,.48,.43,.44,.46,.47,.52,.63,.88,1.18,1.56,1.38,1.12]);
    }
    return {faces,face,box,bevel,round};
  }

  function renderer(canvas) {
    const width=canvas.width,height=canvas.height,middle=width/2,horizon=height/2;
    const context=canvas.getContext('2d',{alpha:false});
    const pixels=context.createImageData(width,height),colors=new Uint32Array(pixels.data.buffer);
    const depths=new Float32Array(colors.length),tags=new Uint8Array(colors.length);
    const near=.045;
    let focal=width*.54;
    const transformed=Array.from({length:16},()=>[0,0,0]);
    const screen=Array.from({length:18},()=>[0,0,0]);
    function raster(count,color,tag) {
      let highest=height,lowest=0;
      for(let index=0;index<count;index++) {
        highest=Math.min(highest,screen[index][1]);
        lowest=Math.max(lowest,screen[index][1]);
      }
      const stop=Math.min(height,Math.ceil(lowest));
      for(let row=Math.max(0,Math.ceil(highest));row<stop;row++) {
        let left=Infinity,right=-Infinity,leftDepth=0,rightDepth=0;
        let start=screen[count-1];
        for(let index=0;index<count;index++) {
          const end=screen[index];
          if((start[1]>row)!==(end[1]>row)) {
            const fraction=(row-start[1])/(end[1]-start[1]);
            const column=start[0]+fraction*(end[0]-start[0]);
            const distance=start[2]+fraction*(end[2]-start[2]);
            if(column<left){left=column;leftDepth=distance;}
            if(column>right){right=column;rightDepth=distance;}
          }
          start=end;
        }
        if(right<=left||right<0||left>=width)continue;
        const first=Math.max(0,Math.ceil(left)),last=Math.min(width,Math.ceil(right));
        const slope=(rightDepth-leftDepth)/(right-left);
        let distance=leftDepth+slope*(first-left);
        for(let offset=row*width+first,limit=row*width+last;offset<limit;offset++,distance+=slope) {
          if(distance<=depths[offset])continue;
          depths[offset]=distance;
          colors[offset]=color;
          tags[offset]=tag;
        }
      }
    }
    function project(point,side,up,distance) {
      point[0]=middle+focal*side/distance;
      point[1]=horizon-focal*up/distance;
      point[2]=1/distance;
    }
    function draw(faces,side,eye,depth,yaw,pitch) {
      const right=Math.cos(yaw),forward=Math.sin(yaw),tilt=Math.sin(pitch),level=Math.cos(pitch);
      for(const {points,color,tag} of faces) {
        let mask=31;
        for(let index=0;index<points.length;index++) {
          const vertex=points[index],result=transformed[index];
          const horizontal=vertex[0]-side,vertical=vertex[1]-eye,along=vertex[2]-depth;
          const ahead=horizontal*forward+along*right;
          const lateral=result[0]=horizontal*right-along*forward;
          const altitude=result[1]=vertical*level-ahead*tilt;
          const distance=result[2]=ahead*level+vertical*tilt;
          const extent=distance/focal;
          mask&=(distance<near?1:0)|(lateral< -extent*middle?2:0)|(lateral>extent*middle?4:0)|
            (altitude< -extent*horizon?8:0)|(altitude>extent*horizon?16:0);
        }
        if(mask)continue;
        let count=0,start=transformed[points.length-1];
        for(let index=0;index<points.length;index++) {
          const end=transformed[index];
          if((start[2]<near)!==(end[2]<near)) {
            const ratio=(near-start[2])/(end[2]-start[2]);
            project(screen[count++],start[0]+ratio*(end[0]-start[0]),start[1]+ratio*(end[1]-start[1]),near);
          }
          if(end[2]>=near)project(screen[count++],end[0],end[1],end[2]);
          start=end;
        }
        if(count>=3)raster(count,color,tag);
      }
    }
    const skies=[[57,136,183,252,225,193],[44,100,152,255,188,122],[35,34,86,237,138,130]].map(palette=>Array.from({length:height+1},(_,row)=>{
      const blend=Math.min(1,Math.pow(row/height,1.7));
      const channel=index=>palette[index]*(1-blend)+palette[index+3]*blend;
      return tint((channel(0)<<16)|(channel(1)<<8)|channel(2));
    }));
    function clear(pitch,zoom,stage=0) {
      const sky=skies[stage];
      focal=width*.54*(zoom?3:1);
      tags.fill(0);depths.fill(0);
      const offset=Math.round(focal*Math.tan(pitch));
      for(let row=0;row<height;row++) {
        const index=Math.max(0,Math.min(height,Math.round(height+(row-horizon-offset)/(zoom?3:1))));
        colors.fill(sky[index],width*row,width*(row+1));
      }
    }
    function pick(radius) {
      const center=horizon*width+middle;
      if(tags[center]||!radius)return tags[center];
      for(let reach=1;reach<=radius;reach++) {
        for(let offset=-reach;offset<=reach;offset++) {
          for(const delta of [offset*width-reach,offset*width+reach,reach*width+offset,-reach*width+offset]) {
            if(tags[center+delta] && reach*reach+offset*offset<=radius*radius)return tags[center+delta];
          }
        }
      }
      return 0;
    }
    function foreground(faces,bob,lift,kick) {
      if(faces) {
        depths.fill(0);
        draw(faces,-.189-bob,.218-lift,kick-.062,0,0);
      }
      context.putImageData(pixels,0,0);
    }
    return {clear,draw,pick,foreground,context};
  }
  function yard(training) {
    const {box,bevel,face,faces}=mesh();
    function pad(side,depth,width,length,color,up=.008) {
      const left=side-width/2,right=side+width/2,back=depth-length/2,front=depth+length/2;
      face([[left,up,back],[left,up,front],[right,up,front],[right,up,back]],color);
    }
    pad(0,15,26,32,0x908574,0);
    for(let column=-12;column<12;column+=3) {
      for(let row=0;row<30;row+=3) {
        pad(column+1.5,row+1.5,2.968,2.968,((row+column)%2)?0xd3c1a6:0xd9c7ac,.003);
      }
    }
    for(const sign of [-1,1]) {
      for(const offset of [1.6,7.3])pad(offset*sign,15,.08,30,0xfff4d5);
      for(let row=1;row<30;row+=1.3)pad(1.83*sign,row,.1,.6,0xfaa444);
      for(let row=2;row<30;row+=6)pad(10.9*sign,row,1.6,.11,0xffefd2);
    }
    if(training)for(const [side,depth] of stations) {
      pad(side+.27,depth+.2,2.1,1.38,0x9e907e,.017);
      box(side,.065,depth,1.52,.13,1.17,0x37495a);
      box(side,.143,depth,1.36,.04,1.04,0x99b7bc);
      box(side,.08,depth-.59,.91,.047,.012,0xffbd54);
    }
    for(const [side,depth,width,length] of crates) {
      const height=width>2?2.25:1.48;
      pad(side+.5,depth+.28,width+1,length+.56,0xa49a8b,.014);
      box(side,height/2,depth,width,height,length,0x354655);
      for(const sign of [-1,1]) {
        const end=depth+sign*length/2;
        box(side,height/2,end,width-.19,height-.2,.03,0x637684);
        for(let offset=-width/2+.25;offset<width/2-.1;offset+=.29) {
          box(side+offset,height/2,end,.1,height-.36,.075,0x465865);
        }
        box(side+sign*width/2,height/2,depth,.04,height-.24,length-.18,0x596d79);
        box(side+sign*width/2,height*.8,depth,.055,.13,length-.16,0xfba04a);
        box(side,height*.8,end,width-.18,.13,.095,0xffac56);
        for(const offset of [-1,1])box(side+offset*(width/2-.12),height/2,end,.14,height,.15,0x263543);
      }
      box(side,height,depth,width+.09,.08,length+.1,0x556470);
    }
    for(const sign of [-1,1]) {
      const end=15+15.28*sign;
      box(0,1.54,end,25,3.08,.56,0x687c88);
      box(0,2.85,end,25,.18,.74,0xf28046);
      box(0,.53,end,25,1.06,.63,0x404d5a);
      box(sign*12.3,1.55,15,.6,3.1,30,0xa39783);
      box(sign*12.3,2.98,15,.76,.17,30,0xff9140);
      for(let row=0;row<=30;row+=5) {
        box(sign*12.1,1.7,row,.45,3.4,.45,0x344556);
        if(row%10===0) {
          box(sign*12.35,3.7,row,.16,7.4,.16,0x3a4653);
          box(sign*12.35,7.2,row,.32,.55,1.68,0x465368);
          box(sign*12.13,7.2,row,.16,.37,1.51,0xfff9db);
        }
      }
      for(let column=-12;column<=12;column+=4)box(column,1.61,end,.28,3.22,.84,0x384755);
      const wall=15+14.9*sign;
      box(0,2.5,end+sign,11,5,2.38,0x334656);
      bevel(0,4.7,wall,11.4,.86,.48,.24,0xcac6b7);
      for(const offset of [-1,1]) {
        box(offset*4.62,2.2,wall,.52,4.4,.55,0x80909b);
        box(offset*4.62,3.7,wall,.56,.36,.58,0xf19744);
        box(offset*3.23,4.7,wall,2.54,.13,.55,0xfff6cd);
      }
      for(let row=.2;row<4;row+=.36)box(0,row,wall,8.6,.063,.25,0x536674);
      box(0,5.01,wall,3.34,1.98,.8,0x1c303e);
      const numberDepth=wall-sign*.43;
      for(const offset of [-1,1]) {
        const digit=offset*.62*sign;
        for(const level of [4.4,5.6])box(digit,level,numberDepth,.86,.17,.06,0xffecd1);
        if(offset===-1) {
          for(const step of [-1,1])box(digit+step*.35,5,numberDepth,.16,1.2,.06,0xffecd1);
        } else {
          box(digit,5,numberDepth,.86,.16,.06,0xffecd1);
          for(const step of [-1,1])box(digit+step*.35*sign,5+step*.3,numberDepth,.16,.6,.06,0xffecd1);
        }
      }
    }
    const sun=[];
    for(let index=0;index<16;index++) {
      const angle=index*Math.PI/8;
      sun.push([52+8.5*Math.cos(angle),34+8.5*Math.sin(angle),107]);
    }
    face(sun,0xffefbf);
    for(let index=0;index<36;index++) {
      const angle=index*Math.PI/18,side=Math.sin(angle)*53,depth=15+Math.cos(angle)*53;
      const height=8+Math.sin(index*39)*6+Math.cos(index*8)*3;
      bevel(side,height/2-2,depth,15,height+5,13,2,index%3?0xcb9874:0xd8ad88);
      if(index%3===1)bevel(side,height+1.2,depth,8,5,9,1.5,0xe0ad84);
    }
    for(const column of [-9.6,9.6]) {
      box(column,3,33,4.8,6,4.5,0xbbae92);
      box(column,5.05,33,4.9,1.2,4.6,0x385468);
      box(column,6.22,33,5.3,.48,5,0xe47940);
      box(column,7.9,33,.09,3.5,.09,0x314554);
      face([[column,9.6,33],[column+2,9.26,33],[column,8.83,33]],0xff7535);
    }
    return faces;
  }
  function sentinel(index) {
    const {box,bevel,faces}=mesh(),tag=index+1;
    const legs=[];
    const dark=0x233343,plate=0xe6e8db,accent=0xff6426;
    const part=(offset,up,front,width,height,length,cut,color,mark=tag)=>
      bevel(offset,up,front,width,height,length,cut,color,mark);
    part(0,1.06,0,.5,.76,.42,.07,dark);
    part(0,1.52,0,.92,.8,.54,.14,plate);
    part(0,1.95,0,.36,.36,.35,.03,dark);
    part(0,2.18,0,.83,.48,.54,.12,plate);
    for(const sign of [-1,1]) {
      const start=faces.length;
      part(sign*.225,.54,0,.21,.72,.25,.04,dark);
      part(sign*.225,.64,0,.275,.27,.32,.04,0x91a7b4);
      part(sign*.225,.28,-.04,.36,.21,.47,.05,0x334a60);
      legs.push(faces.splice(start));
      part(sign*.56,1.56,0,.24,.47,.41,.07,dark);
      part(sign*.56,1.73,0,.32,.29,.48,.05,accent);
      part(sign*.56,1.26,0,.25,.32,.34,.06,0x8193a2);
      part(0,2.18,.247*sign,.76,.29,.11,.085,dark);
      part(0,2.19,.307*sign,.52,.086,.025,.028,0xff572b);
      box(0,2.206,.323*sign,.4,.027,.01,0xffedb4,tag);
      part(0,1.52,.27*sign,.63,.61,.08,.16,dark);
      part(0,1.52,.322*sign,.476,.466,.05,.14,accent,tag+16);
      part(0,1.52,.354*sign,.31,.31,.022,.09,0xffb037,tag+16);
      part(0,1.52,.372*sign,.16,.16,.024,.05,0xfff5ce,tag+16);
    }
    const shadow=mesh();
    shadow.face([[-.56,.014,-.31],[.53,.014,-.31],[1.01,.014,.29],[.1,.014,.44]],0x998974);
    return {body:faces,legs,shadow:shadow.faces};
  }

  function longModel() {
    const {box,bevel,round,faces}=mesh();
    const charcoal=0x212932,olive=0x687054,shadow=0x111924,brass=0xba9456;
    bevel(0,-.043,.455,.145,.138,.57,.024,olive);
    bevel(0,.015,.556,.105,.088,.64,.018,charcoal);
    bevel(0,-.005,.865,.115,.108,.377,.023,olive);
    round(0,.018,.923,1.49,.036,0x414b54,.023);
    round(0,.018,1.285,1.49,.038,charcoal);
    round(0,.018,1.311,1.326,.039,brass);
    for(let index=0;index<7;index++) {
      box(-.059,.013,.732+index*.044,.012,.025,.024,shadow);
      box(0,.063,.657+index*.038,.085,.014,.024,0x394047);
    }
    bevel(-.052,-.015,.502,.044,.083,.342,.011,0x41494b);
    box(-.076,.003,.499,.008,.009,.275,brass);
    for(const front of [.371,.492,.623])box(-.076,-.022,front,.009,.016,.016,shadow);
    for(const front of [.568,.72])bevel(0,.087,front,.088,.103,.044,.01,charcoal);
    round(0,.125,.427,.843,.045,0x38434b);
    round(0,.125,.757,.875,.045,0x29343e,.08);
    round(0,.125,.866,.947,.08,charcoal);
    round(0,.125,.911,.924,.081,brass);
    round(0,.125,.48,.55,.081,charcoal,.046);
    round(0,.125,.375,.48,.081,0x303941);
    for(let index=0;index<6;index++)round(0,.125,.382+index*.012,.389+index*.012,.083,shadow);
    round(0,.125,.362,.381,.084,0x434d56);
    round(0,.125,.354,.363,.079,shadow);
    round(0,.125,.348,.356,.064,0x718791);
    round(0,.125,.344,.349,.059,0x15455c);
    round(.003,.119,.34,.346,.05,0x0d263e);
    round(-.019,.152,.338,.341,.013,0x5bafc4);
    round(-.033,.14,.336,.339,.005,0xd1f8ff);
    bevel(0,.174,.632,.084,.062,.094,.014,shadow);
    box(0,.182,.632,.089,.009,.099,0x9fa5a0);
    bevel(-.113,-.095,.62,.137,.136,.48,.043,0x55604d);
    bevel(-.092,-.075,.776,.142,.131,.172,.039,shadow);
    for(let index=0;index<4;index++)bevel(-.065,-.027,.716+index*.039,.071,.083,.036,.02,0x3f4845);
    return faces;
  }

  function compactModel() {
    const {box,bevel,faces}=mesh();
    const metal=0x66727d,graphite=0x28313b,black=0x171f27,bronze=0xc0844c;
    bevel(-.044,-.005,.664,.103,.094,.31,.014,graphite);
    bevel(-.044,.036,.659,.098,.078,.33,.012,metal);
    box(-.044,.076,.651,.058,.005,.302,graphite);
    box(-.044,.079,.702,.032,.004,.084,black);
    box(-.044,.082,.698,.026,.003,.066,bronze);
    bevel(-.044,.035,.493,.082,.063,.013,.009,black);
    bevel(-.044,.035,.484,.053,.044,.008,.006,graphite);
    box(-.044,.035,.479,.025,.005,.006,metal);
    for(const side of [-.077,-.011]) {
      bevel(side,.085,.525,.032,.028,.037,.005,black);
      box(side,.086,.505,.01,.01,.003,0xffeee0);
    }
    box(-.044,.087,.803,.013,.027,.022,black);
    box(-.044,.09,.79,.008,.015,.004,0xff9250);
    for(let step=0;step<6;step++)box(-.094,.034,.524+step*.014,.004,.043,.007,graphite);
    box(-.096,.005,.645,.005,.008,.242,bronze);
    bevel(-.044,-.081,.559,.095,.161,.106,.02,black);
    bevel(-.026,-.131,.461,.167,.153,.246,.042,0x444c45);
    bevel(-.04,-.074,.505,.156,.131,.119,.04,0x242e36);
    bevel(-.137,-.121,.518,.133,.132,.251,.041,0x515847);
    bevel(-.114,-.069,.59,.135,.131,.13,.041,0x252e34);
    bevel(-.113,-.025,.581,.051,.052,.134,.018,0x404a51);
    for(let step=0;step<3;step++) {
      bevel(-.072,-.055-step*.033,.639,.113,.031,.055,.011,0x39454c);
      bevel(-.13,-.045-step*.035,.561,.035,.026,.072,.009,0x535e63);
    }
    return faces;
  }

  function heavyModel() {
    const {box,bevel,round,faces}=mesh();
    const black=0x151d29,iron=0x3a4652,brass=0xd9a039,sand=0x93754e;
    bevel(0,-.021,.561,.225,.199,.59,.039,iron);
    bevel(0,.038,.463,.209,.13,.291,.03,sand);
    bevel(0,.09,.512,.179,.057,.37,.019,black);
    bevel(0,.116,.477,.138,.023,.235,.009,iron);
    box(0,.129,.472,.095,.004,.174,black);
    for(let index=0;index<4;index++)box(0,.132,.416+index*.036,.07,.005,.016,brass);
    round(0,.009,.75,1.12,.107,iron,.092);
    for(const front of [.781,.965,1.084]) {
      round(0,.009,front,front+.032,.114,black);
      round(0,.009,front+.032,front+.041,.113,brass);
    }
    for(const sign of [-1,1]) {
      bevel(.127*sign,-.018,.614,.091,.186,.264,.029,sand);
      bevel(.127*sign,-.018,.481,.079,.163,.02,.023,black);
      for(let index=0;index<6;index++) {
        box(.172*sign,.014,.534+.032*index,.012,.066,.014,iron);
        box(.127*sign,.041-.018*index,.467,.046,.008,.012,index<3?brass:iron);
      }
      bevel(.084*sign,.092,.684,.034,.101,.081,.012,iron);
      box(.084*sign,.122,.639,.021,.012,.008,brass);
    }
    bevel(-.169,-.134,.57,.123,.152,.417,.04,0x485247);
    bevel(-.144,-.086,.785,.127,.142,.151,.038,black);
    for(let step=0;step<4;step++)bevel(-.134,-.042,.717+step*.037,.066,.074,.034,.021,iron);
    return faces;
  }

  function equipment(kit) {
    if(kit===3)return longModel();
    if(kit===4)return compactModel();
    if(kit===5)return heavyModel();
    const {box,bevel,faces}=mesh();
    const frame=0x25323e,black=0x151e28,steel=0x64727c,silver=0xacbac0;
    const shell=[0xb59b72,0x506572,0x8e4939][kit];
    const trim=[0x63daca,0xf1983b,0xffca61][kit];
    const nose=[.994,.765,1.05][kit];
    const wide=[.138,.119,.163][kit];
    bevel(0,-.022,.33,wide+.013,.15,.35,.026,black);
    bevel(0,.018,.404,wide,.098,.32,.014,shell);
    bevel(0,.069,.452,wide*.69,.025,.42,.006,frame);
    for(let index=0;index<12;index++) {
      box(0,.087,.274+index*.034,wide*.61,.011,.019,index%3?steel:frame);
    }
    bevel(0,.009,(nose+.52)/2,wide*.76,.094,nose-.52,.023,frame);
    bevel(0,.016,nose-.012,wide*.63,.084,.108,.02,black);
    for(let index=0;index<4;index++) {
      bevel(0,.016,nose-.066-index*.018,wide*.66,.086,.012,.022,index===1?trim:steel);
    }
    for(const sign of [-1,1]) {
      const edge=sign*wide/2;
      box(edge,.009,.415,.008,.067,.244,frame);
      box(edge,.045,.415,.011,.006,.24,silver);
      box(edge,.004,.37,.014,.014,.104,trim);
      box(edge,-.015,.37,.014,.006,.12,steel);
      for(const front of [.46,.48,.50])box(edge,.002,front,.014,.026,.009,black);
      for(const front of [.31,.44,.505])box(edge,.031,front,.014,.012,.012,black);
      box(edge*.75,.011,.61,.015,.053,.15,shell);
      for(let index=0;index<5;index++)box(edge*.89,.019,.56+index*.026,.009,.022,.013,black);
    }
    if(kit===0) {
      bevel(0,.103,.47,.115,.036,.129,.012,black);
      for(const sign of [-1,1]) {
        bevel(.042*sign,.141,.484,.019,.086,.054,.007,frame);
        box(.042*sign,.14,.454,.007,.052,.006,silver);
      }
      bevel(0,.18,.484,.097,.024,.054,.01,steel);
      bevel(0,.147,.49,.07,.044,.01,.006,0x315665);
      for(const sign of [-1,1])box(.038*sign,.108,.40,.012,.009,.013,silver);
      box(0,.147,.48,.006,.006,.005,trim);
    }
    if(kit===1) {
      bevel(0,.081,.36,.106,.049,.23,.012,shell);
      box(0,.109,.357,.045,.009,.234,black);
      for(const sign of [-1,1])box(sign*.033,.115,.284,.013,.035,.033,trim);
      box(0,.113,.61,.017,.043,.025,trim);
      for(let index=0;index<5;index++)box(0,.107,.403+index*.023,.086,.009,.011,steel);
    }
    if(kit===2) {
      bevel(0,.116,.526,.117,.114,.222,.033,frame);
      for(const along of [.433,.60])bevel(0,.116,along,.136,.131,.036,.036,shell);
      for(let index=0;index<5;index++)bevel(0,.116,.463+index*.022,.123,.121,.009,.034,steel);
      bevel(0,.116,.402,.122,.121,.034,.033,black);
      bevel(0,.116,.384,.097,.096,.026,.028,0x30607a);
      bevel(0,.116,.368,.073,.072,.014,.021,0x1a394a);
      box(-.02,.136,.359,.018,.007,.006,0xa3e5ed);
      for(const sign of [-1,1]) {
        bevel(sign*.083,-.004,.66,.062,.097,.341,.019,steel);
        bevel(sign*.083,-.004,.762,.069,.105,.067,.021,shell);
      }
    }
    bevel(-.125,-.109,.446,.138,.143,.228,.04,0x4a534d);
    bevel(-.092,-.081,.566,.139,.122,.127,.047,black);
    for(let index=0;index<4;index++) {
      bevel(-.079,-.043,.525+index*.034,.08,.078,.03,.023,0x39434b);
    }
    return faces;
  }

  function lens(context,width,height) {
    const edge=height*.466;
    context.save();
    context.fillStyle='#07101af5';
    context.beginPath();
    context.rect(-width/2,-height/2,width,height);
    context.arc(0,0,edge,0,Math.PI*2);
    context.fill('evenodd');
    context.beginPath();
    context.arc(0,0,edge,0,Math.PI*2);
    context.lineWidth=8;context.strokeStyle='#496271';context.stroke();
    context.lineWidth=2;context.strokeStyle='#a9c3cc';context.stroke();
    for(let step=0;step<4;step++) {
      context.fillStyle='#0a1c27';
      context.fillRect(12,-1,edge-16,2);
      context.fillRect(edge*.62,-3,edge*.38-4,6);
      for(let tick=1;tick<=5;tick++)context.fillRect(24*tick,-5,2,10);
      context.rotate(Math.PI/2);
    }
    context.textAlign='center';context.font='bold 22px monospace';
    context.fillStyle='#b7f0e3';context.fillText('3×',-edge-55,8);
    context.restore();
  }

  function hud(canvas,context,state,kit,impact,kick) {
    const width=canvas.width,height=canvas.height;
    if(state.battle) {
      const age=state.elapsed-state.battle.damagedAt;
      if(age<450) {
        context.save();
        context.strokeStyle='#ff4635';
        context.globalAlpha=.8*(1-age/450);
        context.lineWidth=24;context.strokeRect(0,0,width,height);
        context.restore();
      }
    }
    context.save();
    context.translate(width/2,height/2);
    if(state.zoom)lens(context,width,height);
    const radius=kit.radius||6;
    context.beginPath();
    for(let step=0;step<4;step++) {
      context.moveTo(radius,0);context.lineTo(radius+9,0);
      context.rotate(Math.PI/2);
    }
    if(kit.radius) {
      context.moveTo(radius,0);
      context.arc(0,0,radius,0,Math.PI*2);
    }
    context.lineWidth=4;context.strokeStyle='#142230cc';context.stroke();
    context.lineWidth=2;context.strokeStyle=impact?'#acffd9':'#fff';context.stroke();
    context.fillStyle='#fff';context.fillRect(-1.6,-1.6,3.2,3.2);
    for(const effect of state.effects) {
      const progress=(state.elapsed-effect.at)/540;
      if(!effect.points)continue;
      context.globalAlpha=Math.min(1,2-2*progress);
      context.font='bold 24px monospace';
      context.textAlign='center';
      const top=-34-progress*49;
      context.strokeStyle='#162a35';context.lineWidth=5;context.strokeText('+'+effect.points,0,top);
      context.fillStyle=effect.color;context.fillText('+'+effect.points,0,top);
    }
    if(kick>.42&&!state.zoom) {
      context.globalAlpha=kick;
      const scale=width*.54/([.994,.765,1.05,1.49,.826,1.12][state.kit]+.09);
      context.translate(scale*(state.kit===4 ? .145 : .189),scale*(state.kit===4 ? .172 : .191));
      context.beginPath();
      for(let step=0;step<16;step++) {
        const length=step%2?8:25+step;
        context.lineTo(length,0);context.rotate(Math.PI/8);
      }
      context.fillStyle='#ffac39';context.fill();
      context.fillStyle='#fff8bb';context.beginPath();context.arc(0,0,12,0,Math.PI*2);context.fill();
    }
    context.restore();
    context.save();
    context.translate(70,78);
    context.fillStyle='#0f253bd4';context.fillRect(-50,-62,100,124);
    context.strokeStyle='#d5f3f5aa';context.lineWidth=2;context.strokeRect(-50,-62,100,124);
    context.scale(4,-4);context.translate(0,-15);
    context.fillStyle='#70879b';
    for(const [side,depth,span,length] of crates)context.fillRect(side-span/2,depth-length/2,span,length);
    stations.forEach(([homeSide,homeDepth],index)=>{
      const bot=state.battle?.bots[index];
      if(bot?.out||state.cooldowns[index]>state.elapsed)return;
      const side=bot?.side??homeSide,depth=bot?.depth??homeDepth;
      context.beginPath();context.arc(side,depth,.84,0,Math.PI*2);
      context.fillStyle=bot?.charging?'#fff581':'#ff9d61';context.fill();
    });
    context.translate(state.side,state.depth);context.rotate(-state.yaw);
    context.fillStyle='#8bffdf';context.beginPath();context.moveTo(0,2.15);
    context.lineTo(-1.42,-1.5);context.lineTo(0,-.9);context.lineTo(1.42,-1.5);context.fill();
    context.restore();
  }
  function drawBot(scene,parts,index,camera,battle) {
    const [side,eye,depth,yaw,pitch]=camera;
    const bot=battle?.bots[index];
    const across=side-(bot?.side??stations[index][0]),along=depth-(bot?.depth??stations[index][1]);
    const facing=bot?Math.atan2(-across,-along):0;
    const lateral=bot?0:across,forward=bot?-Math.hypot(across,along):along;
    const step=bot?Math.sin(bot.stride):0;
    if(bot)scene.draw(parts.shadow,across,eye,along,yaw,pitch);
    scene.draw(parts.body,lateral,eye-Math.abs(step)*.045,forward,yaw-facing,pitch);
    parts.legs.forEach((leg,order)=>{
      const swing=order===0?step:-step;
      const rise=bot?Math.max(0,swing)*.16-.154:0;
      scene.draw(leg,lateral-swing*.105,eye-rise,forward-swing*.156,yaw-facing,pitch);
    });
  }
  function create(canvas) {
    const scene=renderer(canvas),training=yard(true),arena=yard(false);
    const bots=stations.map((station,index)=>sentinel(index)),models=[0,1,2,3,4,5].map(equipment);
    const charge=mesh(),pulse=mesh();
    charge.bevel(0,2.77,0,.12,.34,.1,.04,0xff441f);
    charge.box(0,2.51,0,.12,.12,.11,0xffec60);
    pulse.bevel(0,1.52,0,.32,.32,.22,.09,0xff3d19);
    pulse.bevel(0,1.52,0,.2,.2,.26,.06,0xffdf57);
    pulse.box(0,1.52,0,.1,.1,.29,0xffffec);
    function marker(parts,object,camera) {
      const [side,eye,depth,yaw,pitch]=camera;
      const across=side-object.side,along=depth-object.depth;
      scene.draw(parts,0,eye,-Math.hypot(across,along),yaw-Math.atan2(-across,-along),pitch);
    }
    let lastView,impact=0;
    return function draw(state,kit) {
      const moving=state.stride;
      const last=state.effects[state.effects.length-1];
      const flash=last?Math.max(0,1-(state.elapsed-last.at)/145):0;
      const view=[state.side,state.depth,state.yaw,state.pitch,moving,state.kit,state.zoom,flash,state.effects.length,
        state.battle?.stage,state.battle?state.elapsed:null,
        ...state.cooldowns.map((until,index)=>state.battle?.bots[index].out||until>state.elapsed)];
      if(!state.effects.length && lastView && view.every((value,index)=>value===lastView[index]))return impact;
      lastView=view;
      const camera=[state.side,1.52+Math.sin(moving*2)*.025,state.depth,state.yaw,state.pitch];
      scene.clear(state.pitch,state.zoom,state.battle?.stage);
      scene.draw(state.battle?arena:training,...camera);
      bots.forEach((parts,index)=>{
        if(!state.battle?.bots[index].out&&state.cooldowns[index]<=state.elapsed)drawBot(scene,parts,index,camera,state.battle);
      });
      impact=scene.pick(kit.radius);
      if(state.battle) {
        for(const bot of state.battle.bots)if(!bot.out&&bot.charging)marker(charge.faces,bot,camera);
        for(const bolt of state.battle.bolts)marker(pulse.faces,bolt,camera);
      }
      scene.foreground(state.zoom?null:models[state.kit],Math.sin(moving)*.008,Math.sin(moving*2)*.004+flash*.012,flash*.022);
      hud(canvas,scene.context,state,kit,impact,flash);
      return impact;
    };
  }
  return {create,walkable,stations,inCrate,count:stations.length};
})();
