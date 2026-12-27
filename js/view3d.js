'use strict';
const View3D = (() => {
  const TAU=Math.PI*2, feet=10, eye=5.5;
  const textures=new Map(), props=new Map();
  let canvas,ctx,frame,lastMoving=0,effort=1;
  const blocked=ch=>!ch||'#HBTFL S123456789G'.includes(ch);
  const building=ch=>/^[HB1-9]$/.test(ch);
  const opaque=ch=>blocked(ch)||ch==='D';
  const hash=(a,b,c=0)=>{
    let n=Math.imul(a+0x6621,0x632be5ab)^Math.imul(b+0x809,0x85157af5)^c;
    n=Math.imul(n^(n>>>16),0x45d9f3b);
    return ((n^(n>>>16))>>>0)/4294967296;
  };
  const sheet=(w,h)=>{
    const c=document.createElement('canvas');c.width=w;c.height=h;return c;
  };
  const rgb=hex=>[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)];
  const lerp=(a,b,t)=>a+(b-a)*t;
  const mix=(a,b,t)=>a.map((c,i)=>lerp(c,b[i],t));
  const palette={
    stone:['#62636a','#96918a','#2a3038'],cellar:['#62544b','#978471','#322a28'],crypt:['#827d71','#ac9e88','#363538'],
    abyss:['#685a5c','#9a8177','#2e262e'],mine:['#625c53','#948174','#302b31'],barrow:['#6d7882','#9aa7a9','#383c46'],
    keep:['#676970','#989798','#30313c'],cave:['#676060','#978478','#302d37'],ruin:['#625750','#918072','#252a30'],
    palisade:['#77634d','#a58b6c','#3b302d'],flag:['#665e5b','#9f8c7c','#29272b'],ice:['#758d9b','#b2c0c7','#454f64'],
    dirt:['#84735e','#a9916c','#423932'],grass:['#617052','#8b8f59','#485142'],
    timber:['#8c7d66','#c0af8b','#4b382c'],brick:['#886b5a','#b18f76','#483c38'],
    door:['#705444','#a38059','#372e2b'],iron:['#5d514d','#9a7958','#29282f']
  };
  function texture(name){
    if(textures.has(name))return textures.get(name);
    const type=name.startsWith('service')?'door':name;
    const [base,highlight,dark]=(palette[type]||palette.stone).map(rgb);
    const first=sheet(256,256),c=first.getContext('2d'), img=c.createImageData(256,256), px=img.data;
    const wood=['door','timber','palisade'].includes(type), floor=['dirt','grass','ice'].includes(type);
    const block=type==='brick'?25:type==='flag'?100:type==='crypt'?65:52;
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){
      const i=(y*256+x)*4, n=hash(x,y), haze=hash(x>>3,y>>3,721), grain=hash(x>>2,y,wood?4342:422);
      let cell,shade=0,mortar=false;
      if(wood){
        const xx=x%(type==='palisade'?37:44);
        cell=Math.floor(x/44);
        shade=Math.cos(x*1.45+Math.sin(y*.043)*.8)*.052+(grain-.5)*.16+(hash(x,y>>4)-.5)*.18;
        mortar=xx<2||xx>41;
        if(type==='timber') {
          const beam=x<13||x>242||y<11||y>241||Math.abs(x-y)<10||Math.abs(x+y-256)<10;
          if(beam)shade-=.32;
          else shade+=.26;
          mortar=false;
        }
      }else if(floor){
        cell=(y>>6)*7+(x>>6);
        shade=(haze-.5)*.19+(n-.5)*.16+(grain-.5)*.13+(Math.sin(x*.2+y*.29)*Math.sin(x*.064-y*.07))*.08;
        if(type==='ice')shade+=Math.sin(x*.04-y*.13)*.11;
      }else{
        const row=Math.floor(y/block), by=y%block;
        const shifted=(x+Math.round(block*.82)*(row%2)+512)%512, span=type==='brick'?62:type==='flag'?112:83;
        const bx=shifted%span, edge=Math.min(by,block-by,bx,span-bx);
        cell=row*17+Math.floor(shifted/span);
        mortar=edge<1.7+1.4*haze;
        shade=hash(cell,32)*.34-.17+(haze-.5)*.25+(n-.5)*.18;
        if(by<6||bx<5)shade+=.12;
        if(by>block-6||bx>span-4)shade-=.13;
        if(type==='cave'||type==='mine') {shade+=(Math.sin((x+y)*.077)*Math.sin(x*.024+y*.081))*.24;mortar=edge<1.7&&haze<.36;}
      }
      const b=mortar?dark:base, d=shade>=0?highlight:dark;
      for(let k=0;k<3;k++)px[i+k]=b[k]+(d[k]-b[k])*Math.min(.8,Math.abs(shade)*1.4)+(hash(cell,k)-.5)*9;
      px[i+3]=255;
    }
    c.putImageData(img,0,0);
    if(type==='door'||type==='iron'){
      c.strokeStyle='#241e21';c.lineWidth=13;c.strokeRect(9,6,238,244);
      c.strokeStyle='#ad926c';c.lineWidth=3;c.strokeRect(16,10,224,238);
      c.fillStyle='#373438';c.fillRect(13,43,230,11);c.fillRect(13,188,230,13);
      for(const y of [48,194])for(const x of [24,64,109,150,195,232]) Figures.oval(c,x,y,2.8,2.8,'#a38b74');
      Figures.oval(c,188,137,12,15,'#2a2123');Figures.oval(c,188,133,7,7,'#ae8c56');Figures.oval(c,188,130,2,1.4,'#e1c18b');
    }
    if(type==='timber'||type==='brick'){
      const panes=[[35,27,42,39],[181,28,37,34],[86,152,65,55]];
      c.fillStyle=type==='timber'?'#775f4a':'#614f49';
      c.fillRect(0,122,256,11);
      c.fillStyle='#b49b7e88';c.fillRect(0,121,256,2);
      for(const [x,y,w,h] of panes){
        c.fillStyle='#322a2c';c.fillRect(x-3,y-4,w+6,h+8);
        c.fillStyle='#977c61';c.fillRect(x,y,w,h);
        const glass=c.createLinearGradient(x,y,x+w,y+h);
        glass.addColorStop(0,'#5d7177');glass.addColorStop(.44,'#3a515b');glass.addColorStop(1,'#252c3b');
        c.fillStyle=glass;c.fillRect(x+3,y+3,w-6,h-6);
        c.fillStyle='#796355';c.fillRect(x+w*.48,y+2,3,h-4);c.fillRect(x+2,y+h*.47,w-4,3);
        c.fillStyle='#b9a28c77';c.fillRect(x-5,y+h+2,w+10,3);
      }
    }
    if(name.startsWith('service')){
      const symbols={inn:'◇',hall:'✦',training:'⚔',armory:'⚒',store:'✧',temple:'✚',tavern:'◈',apothecary:'☙'};
      c.fillStyle='#372a26';c.fillRect(83,69,88,60);
      c.strokeStyle='#bb9a66';c.lineWidth=2;c.strokeRect(85,71,84,56);
      c.fillStyle='#ecd29e';c.textAlign='center';c.textBaseline='middle';c.font='37px Georgia';c.fillText(symbols[name.slice(7)]||'✦',127,101);
    }
    const levels=[];
    for(const size of [256,128,64,32]){
      const layer=size===256?first:sheet(size,size), l=layer.getContext('2d');
      if(size!==256)l.drawImage(first,0,0,size,size);
      levels.push({size,px:l.getImageData(0,0,size,size).data});
    }
    textures.set(name,levels);
    return levels;
  }
  function prepare(map,mods={}){
    const cells=map.grid.map((row,y)=>Array.from(row,(ch,x)=>mods[x+','+y]||ch));
    const width=cells[0].length, height=cells.length, ceilings=new Float32Array(width*height).fill(map.outdoor?43:8.8);
    const neighbors=new Uint8Array(width*height);
    for(const room of map.rooms||[]){
      const {x,y,w,h}=room;
      for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++)if(u>=0&&v>=0&&u<width&&v<height)ceilings[v*width+u]=room.height||room.ceil||14;
    }
    function get(x,y){return cells[y]?.[x]||'#';}
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      neighbors[y*width+x]=Number(opaque(get(x,y-1)))|Number(opaque(get(x+1,y)))<<1|
        Number(opaque(get(x,y+1)))<<2|Number(opaque(get(x-1,y)))<<3;
    }
    const prepared={cells,get,ceilings,neighbors,width,height,def:map};
    prepared.scenery=scenery(prepared);
    const lamps=prepared.scenery.filter(p=>p.prop==='torch'||p.prop==='hatch'||p.prop==='lantern');
    prepared.light=new Float32Array(width*height);
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      let glow=0;
      for(const p of lamps){
        const n=Math.hypot(x+.5-p.x,y+.5-p.y);
        if(n<3.8)glow=Math.max(glow,.5/(1+n*n*.72));
      }
      prepared.light[y*width+x]=glow;
    }
    if(map.outdoor){
      const groupAt=new Map();
      for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
        if(!building(get(x,y))||groupAt.has(y*width+x))continue;
        const unfinished=[[x,y]],parts=[];
        const group={x0:x,x1:x,y0:y,y1:y};
        while(unfinished.length){
          const [u,v]=unfinished.pop(),i=v*width+u;
          if(u<0||u>=width||v<0||v>=height||!building(get(u,v))||groupAt.has(i))continue;
          groupAt.set(i,group);parts.push(get(u,v));
          group.x0=Math.min(group.x0,u);group.x1=Math.max(group.x1,u);
          group.y0=Math.min(group.y0,v);group.y1=Math.max(group.y1,v);
          unfinished.push([u+1,v],[u-1,v],[u,v+1],[u,v-1]);
        }
        group.material=parts.filter(ch=>ch==='B').length>parts.filter(ch=>ch==='H').length?'brick':'timber';
        group.ridge=group.x1-group.x0>=group.y1-group.y0?0:1;
        group.height=13.5+hash(group.x0,group.y0,351)*7;
        group.pitch=3.4+hash(group.x0,group.y0,155)*2.2;
      }
      prepared.buildings=groupAt;
      const step=6,S=width*step;
      prepared.shade=new Float32Array(width*height*step*step);
      for(let y=0;y<height*step;y++)for(let x=0;x<width*step;x++){
        const px=x/step,py=y/step;
        if(blocked(get(Math.floor(px),Math.floor(py))))continue;
        let cover=0;
        for(let n=1;n<=13;n++){
          const u=Math.floor(px+n*.095),v=Math.floor(py+n*.152),cell=get(u,v);
          if(u<1||v<1||u>=width-1||v>=height-1)break;
          if('#HBT'.includes(cell)||/[1-9]/.test(cell)){cover=(1-n*.03)*(cell==='T'?.52:1);break;}
        }
        prepared.shade[y*S+x]=cover;
      }
    }
    return prepared;
  }
  function environment(minutes,outdoor){
    const h=minutes%1440/60, morning=h>=5.5&&h<10, sunset=h>=17.3&&h<20.3;
    if(!outdoor)return {top:[31,30,37],horizon:[66,56,57],fog:[44,41,49],ambient:.85,night:false};
    if(h<5.5||h>=20.3)return {top:[12,20,43],horizon:[55,68,88],fog:[39,51,72],ambient:.50,night:true};
    if(morning)return {top:[92,132,154],horizon:[223,196,151],fog:[133,151,154],ambient:1.12,night:false};
    if(sunset)return {top:[72,78,113],horizon:[218,143,107],fog:[139,108,113],ambient:.83,night:false};
    return {top:[85,132,160],horizon:[197,204,170],fog:[130,155,157],ambient:1.1,night:false};
  }
  const ceil=(p,x,y)=>p.ceilings[y*p.width+x]||8.8;
  const heights=ch=>ch==='B'?20:ch==='H'?18:ch==='G'?12:ch==='#'?13:/[1-9]/.test(ch)?17:12;
  function raster(p,cam,w,h,minutes){
    if(!frame||frame.width!==w||frame.height!==h){frame=ctx.createImageData(w,h);}
    const {data}=frame, map=p.def, sky=environment(minutes,map.outdoor);
    const focal=h*(cam.lens||1.04), horizon=h*.485+((cam.pitch||0)*h);
    const dx=Math.cos(cam.angle),dy=Math.sin(cam.angle);
    const cx=cam.x,cy=cam.y, z=cam.z??eye;
    const wall=map.wall||'stone';
    const roof=texture(wall), stone=texture(wall), floor=texture(map.floor||'flag'), grasses=texture('grass');
    const wallTypes={H:texture('timber'),B:texture('brick'),D:texture('door'),L:texture('iron'),G:texture('palisade')};
    const serviceTextures={};for(const [n,t] of Object.entries(map.locs||{}))serviceTextures[n]=texture('service'+t);
    const rays=new Array(w);
    const mip=d=>d<18?0:d<45?1:d<90?2:3;
    const write=(index,col,fog,shade,depth,outdoor=false)=>{
      const distance=outdoor?120:61;
      const f=Math.min(.92,depth/(depth+distance));
      data[index]=col[0]*shade*(1-f)+fog[0]*f;
      data[index+1]=col[1]*shade*(1-f)+fog[1]*f;
      data[index+2]=col[2]*shade*(1-f)+fog[2]*f;
      data[index+3]=255;
    };
    const sample=(array,m,u,v)=>{
      const {px,size}=array[m], x=Math.floor(u*size)&(size-1),y=Math.floor(v*size)&(size-1),i=(y*size+x)*4;
      return [px[i],px[i+1],px[i+2]];
    };
    const yFor=(height,depth)=>horizon+focal*(z-height)/depth;
    const grade=sky.fog;
    for(let x=0;x<w;x++){
      const r=(x+.5-w*.5)/focal, vx=dx-dy*r,vy=dy+dx*r;
      let gx=Math.floor(cx),gy=Math.floor(cy),at=0;
      const stepx=Math.sign(vx)||1,stepy=Math.sign(vy)||1,stepU=Math.abs(1/(vx||1e-9)),stepV=Math.abs(1/(vy||1e-9));
      let u=(stepx>0?gx+1-cx:cx-gx)*stepU,v=(stepy>0?gy+1-cy:cy-gy)*stepV;
      const spans=[], lengths=[];
      let oldH=ceil(p,gx,gy);
      for(let k=0;k<40;k++){
        const axis=u<v?0:1, d=axis===0?u:v;
        lengths.push([at*feet,d*feet,oldH,gx,gy]);
        if(axis===0){gx+=stepx;u+=stepU;}else{gy+=stepy;v+=stepV;}
        const cell=p.get(gx,gy), depth=Math.max(.07,d*feet);
        const textureU=axis===0?cy+d*vy:cx+d*vx;
        const frac=textureU-Math.floor(textureU);
        const lamplight=Math.max(p.light[gy*p.width+gx]||0,p.light[(gy-(axis?stepy:0))*p.width+gx-(axis?0:stepx)]||0);
        const light=(axis===0?.78:1.04)+lamplight*.67;
        let nh=ceil(p,gx,gy);
        if(map.outdoor)nh=43;
        if(blocked(cell)&&cell!=='T'&&cell!=='F'){
          const group=p.buildings?.get(gy*p.width+gx);
          const high=map.outdoor?(group?.height??heights(cell)):oldH;
          const door=serviceTextures[cell];
          const t=group?texture(group.material):wallTypes[cell]||stone;
          const wallLight=light*(group?.material==='brick'?1.02:1);
          if(door&&frac>.18&&frac<.82){
            spans.push({d:depth,lo:0,hi:7.8,u:(frac-.18)/.64,tex:door,l:wallLight,door:true});
            spans.push({d:depth,lo:7.8,hi:high,u:frac,tex:t,l:wallLight,wall:true});
          }else spans.push({d:depth,lo:0,hi:high,u:frac,tex:t,l:wallLight,door:cell==='L',wall:!!group});
          if(group){
            const a=group.ridge===0?group.y0:group.x0,b=group.ridge===0?group.y1:group.x1;
            const fraction=EF.clamp((textureU-a)/(b-a+1),0,1);
            const gable=axis===group.ridge;
            const roofTop=high+group.pitch*(gable?1-Math.abs(fraction-.5)*2:.87);
            spans.push({d:depth,lo:high-.24,hi:high+.31,u:frac,tex:texture('door'),l:wallLight*.5});
            spans.push({d:depth+.14,lo:high+.19,hi:roofTop,u:frac,tex:gable?t:texture('barrow'),l:wallLight*(gable?.92:.68)});
          }
          if(!map.outdoor)break;
          if(k>26)break;
        } else if(cell==='D'&&!map.outdoor){
          if(frac<.10||frac>.90)spans.push({d:depth,lo:0,hi:oldH,u:frac,tex:wallTypes.D,l:light});
          else spans.push({d:depth,lo:7.7,hi:Math.max(8.8,Math.min(oldH,nh)),u:frac,tex:stone,l:light*.9});
        }else if(!map.outdoor&&Math.abs(nh-oldH)>.2){
          spans.push({d:depth,lo:Math.min(nh,oldH),hi:Math.max(nh,oldH),u:frac,tex:stone,l:light*.86});
        }
        at=d;oldH=nh;
      }
      const angle=Math.atan2(vy,vx);
      const ridge=horizon-h*(.085+.028*Math.sin(angle*5.9)+.033*Math.sin(angle*9.1)+.023*Math.sin(angle*19)+.006*Math.sin(angle*49));
      const secondaryRidge=horizon-h*(.118+.02*Math.cos(angle*7.6)+.033*Math.sin(angle*10.7)+.023*Math.cos(angle*23));
      const cloudField=Math.sin(angle*7+minutes*.003)+Math.cos(angle*11.9-minutes*.001);
      for(let y=0;y<h;y++){
        const index=(y*w+x)*4;
        if(y>horizon){
          const depth=focal*z/(y-horizon), u=cx+vx*depth/feet, v=cy+vy*depth/feet, gx=Math.floor(u),gy=Math.floor(v);
          const stamps=p.neighbors[gy*p.width+gx]||0;
          const ux=u-gx,vyf=v-gy;
          const contact=1-.19*((stamps&1?Math.exp(-vyf*8):0)+(stamps&2?Math.exp(-(1-ux)*8):0)+(stamps&4?Math.exp(-(1-vyf)*8):0)+(stamps&8?Math.exp(-ux*8):0));
          const tex=p.get(gx,gy)===','?grasses:floor;
          let lum=sky.ambient*(map.outdoor?.87:.66+Math.max(0,.32-depth/110))*contact;
          if(map.outdoor&&sky.night)lum+=.08*Math.cos(u*1.7+v*.6);
          const glow=p.light[gy*p.width+gx]||0;
          const tone=sample(tex,mip(depth),u,v);
          if(glow){tone[0]+=55*glow;tone[1]+=21*glow;tone[2]-=15*glow;lum+=glow*.33;}
          if(map.outdoor&&!sky.night&&u>=0&&v>=0&&u<p.width&&v<p.height){
            const shade=p.shade?.[Math.floor(v*6)*p.width*6+Math.floor(u*6)]||0;
            if(shade){lum-=shade*.23;tone[0]-=16*shade;tone[2]+=17*shade;}
            else if(p.get(gx,gy)!==','){tone[0]+=8;tone[1]+=4;}
          }
          write(index,tone,grade,lum,depth,map.outdoor);
        }else if(map.outdoor){
          const height=(horizon-y)/horizon, t=EF.clamp(height,0,1), az=angle*8;
          let color=mix(sky.horizon,sky.top,Math.pow(t,.72));
          const mist=(Math.sin(az+Math.sin(y*.027)*1.5)+Math.sin(az*2.4+y*.046))*.5;
          const wisps=Math.max(0,Math.cos(y*.065+cloudField)*.66+mist*.34-.38)*Math.max(0,1-Math.abs(t-.44)*2.2);
          if(!sky.night&&t>.15)color=mix(color,[231,218,195],wisps*.34);
          if(y>secondaryRidge)color=mix(color,sky.fog,.46);
          if(y>ridge)color=mix(color,[88,112,120],.42+(y-ridge)/Math.max(90,h)*.23);
          else if(y>ridge-h*.018&&Math.sin(angle*12)>-.5)color=mix(color,sky.fog,.17);
          if(sky.night&&t>.25&&hash(Math.floor((angle+Math.PI)*320),y,19048)>.9985)color=mix(color,[220,213,199],.54);
          write(index,color,grade,1,0,true);
        }else{
          const slope=(horizon-y)/focal;
          let hit=null;
          for(const seg of lengths){
            const d=(seg[2]-z)/Math.max(.001,slope);
            if(d>=seg[0]&&d<=seg[1]){hit=d;break;}
          }
          if(hit!==null){
            const u=cx+vx*hit/feet,v=cy+vy*hit/feet;
            write(index,sample(roof,mip(hit),u,v),grade,.48,hit);
          }else write(index,sky.top,grade,.9,0);
        }
      }
      for(let i=spans.length-1;i>=0;i--){
        const s=spans[i], top=yFor(s.hi,s.d), end=yFor(s.lo,s.d);
        if(s.hi<=s.lo||end<0||top>=h)continue;
        const newSpan={d:s.d,top:Math.max(-1,top),bot:Math.min(h+1,end)};
        s.top=newSpan.top;s.bot=newSpan.bot;
        const from=Math.max(0,Math.ceil(top)),to=Math.min(h,Math.ceil(end)), t=mip(s.d);
        for(let y=from;y<to;y++){
          const height=z-(y-horizon)*s.d/focal;
          const v=s.door?1-height/7.8:1-height/(map.outdoor?(s.wall?18:10):8);
          const light=sky.ambient*s.l*(map.outdoor?.96:.78+Math.max(0,.24-s.d/150))*(height<1.5?.83+height*.11:1);
          write((y*w+x)*4,sample(s.tex,t,s.u,v),grade,light,s.d,map.outdoor);
        }
      }
      rays[x]=spans.filter(s=>s.top!==undefined);
    }
    return {rays,focal,horizon,dx,dy,z,sky};
  }
  function propTexture(kind){
    if(props.has(kind))return props.get(kind);
    const img=sheet(340,330),c=img.getContext('2d');c.translate(170,269);
    const {oval,poly,path,linear}=Figures;
    const wood=linear(c,-60,0,60,0,[[0,'#372a26'],[.3,'#8c6849'],[.56,'#af865b'],[1,'#59412f']]);
    const stone=linear(c,-78,0,75,0,[[0,'#4b5056'],[.4,'#999991'],[.71,'#a8a69a'],[1,'#565a60']]);
    const metal=linear(c,-80,0,66,0,[[0,'#5e5250'],[.5,'#b9a687'],[1,'#5e5350']]);
    let height=3.5,size=127;
    const ellipse=(...args)=>oval(c,...args);
    if(kind==='brewery chimney'){
      height=24;size=211;
      poly(c,stone,[-29,-15,-17,-203,21,-205,28,-15],'#37363f',2.7);
      for(let y=-29;y>-200;y-=17){
        path(c,'#413e445e',2,[-22+(y+55)*-.029,y,26+(y+40)*.028,y-1]);
        const x=y%2?7:-2;
        path(c,'#42394078',1.5,[x,y,x-1,y+15]);
      }
      poly(c,metal,[-24,-205,-20,-212,25,-212,28,-201,23,-197,-21,-198],'#42444a',1.1);
      path(c,'#cab4a57a',1.9,[-18,-208,20,-208]);
    }else if(kind==='tankard sign'){
      height=8.9;size=160;
      path(c,wood,8,[-32,-4,-31,-144]);path(c,wood,5,[-31,-141,31,-140]);
      path(c,metal,1.8,[20,-143,20,-116]);path(c,metal,1.8,[1,-140,1,-118]);
      poly(c,wood,[-16,-119,37,-117,36,-79,-15,-77],'#584034',1.6);
      poly(c,metal,[-2,-108,15,-108,17,-88,-3,-87]);
      c.strokeStyle='#d5b477';c.lineWidth=2;c.beginPath();c.ellipse(16,-99,7,6,0,-Math.PI/2,Math.PI/2);c.stroke();
      path(c,'#e3cb99',2.2,[-4,-110,16,-110]);path(c,'#dcc39a70',.9,[-10,-84,31,-85]);
    }else if(['tree','pine','dead tree'].includes(kind)){
      height=17;size=246;
      path(c,'#594636',23,[0,-2,-7,-92,5,-204]);
      for(const side of [-1,1])path(c,'#5f503c',6,[-4,-89,side*30,-132,side*51,-166]);
      const r=Dice.seed(195);
      for(let j=0;j<11;j++){
        const yr=-79-j*13, width=72-j*5.5;
        path(c,'#685844',3.5,[-1,yr+31,-width*.51,yr+3,-width,yr-7]);
        path(c,'#523f37',3.5,[0,yr+24,width*.56,yr+7,width*.94,yr-16]);
        for(let i=0;i<38;i++){
          const x=(r()-.5)*width*2.2,y=yr+(r()-.48)*47-Math.abs(x)*.13;
          const shade=['#314941','#3e5548','#4c6351','#5c6e55','#70815c','#607452'][Math.floor(r()*6)];
          const a=3+r()*7,b=2+r()*6;
          poly(c,shade,[x-a,y+b*.4,x-a*.68,y-b*.8,x+a*.14,y-b,x+a,y-b*.26,x+a*.81,y+b*.8,x-a*.37,y+b]);
          if(i%4===0)path(c,'#b4a98578',.7,[x-a*.5,y,x+a*.4,y-b*.45]);
        }
      }
    }else if(kind==='fountain'){
      height=5.7;size=170;
      ellipse(0,-7,89,19,'#383a41');ellipse(0,-12,87,18,stone);
      poly(c,stone,[-85,-11,-79,-33,80,-33,85,-10]);
      ellipse(0,-33,84,18,stone);ellipse(0,-34,68,12,'#4b7480');ellipse(0,-35,58,9,'#7e98a0');
      poly(c,stone,[-20,-34,-10,-63,-9,-140,13,-143,12,-59,22,-34]);
      ellipse(2,-74,43,12,stone);ellipse(2,-79,42,8,'#a7a79d');
      ellipse(1,-145,15,12,stone);
      for(let i=-3;i<=3;i++)path(c,'#b1d7d5aa',1.1,[i*2,-143,i*7,-109,i*12,-83,i*18,-36]);
      for(let i=-2;i<=2;i++)path(c,'#b4c8bc66',1.2,[i*24-7,-34,i*24+13,-34]);
    }else if(['torch','lantern','hatch'].includes(kind)){
      size=115;height=4.3;
      path(c,metal,5,[-16,-4,0,-6,0,-68,13,-89]);ellipse(0,-5,24,4,'#313038');
      const glow=c.createRadialGradient(12,-91,3,12,-91,75);
      glow.addColorStop(0,'#ffb968b8');glow.addColorStop(.2,'#ff923b79');glow.addColorStop(1,'#f9752200');
      ellipse(12,-91,75,75,glow);
      poly(c,metal,[-5,-85,27,-85,24,-72,0,-72]);path(c,'#d89855',2,[-5,-85,27,-85]);
      poly(c,'#f3ab60',[10,-80,4,-90,8,-104,13,-99,19,-116,18,-102,25,-93,20,-80]);
      poly(c,'#fff0b6',[11,-80,9,-94,15,-100,18,-94,19,-80]);
    }else if(['standard','oath stones','sun window','abyss','shaft','procession'].includes(kind)){
      size=165;height=10;
      if(kind==='standard'||kind==='sun window'){
        path(c,metal,4,[0,-2,0,-153]);path(c,wood,5,[-48,-140,48,-140]);
        poly(c,linear(c,-40,0,43,0,[[0,'#492b33'],[.27,'#a45d48'],[.52,'#7d413d'],[1,'#512d37']]),[-39,-138,40,-138,37,-38,19,-45,9,-27,0,-43,-16,-31,-27,-40,-37,-36]);
        poly(c,'#c8a271',[-3,-108,-23,-121,-16,-103,-24,-101,-13,-91,-5,-90,0,-78,9,-90,16,-93,24,-104,14,-105,23,-121,5,-109,2,-115,-5,-115]);
        path(c,'#c1a278',1,[-31,-134,-28,-49]);
      }else if(kind==='abyss'||kind==='shaft'){
        height=4;size=115;
        for(const x of [-63,64])path(c,metal,5,[x,-2,x,-110]);
        for(let i=0;i<17;i++)ellipse(-60+i*7.3,-104+Math.sin(i/16*Math.PI)*19,4.3,2.9,'#8d7b66');
        ellipse(0,-11,64,10,'#201f24');
        for(let i=0;i<9;i++)ellipse(-44+i*11,-11+i%3,1.6,1.6,'#f6ac64');
      }else for(let i=-1;i<=1;i++){
        poly(c,stone,[i*45-14,-2,i*45-13,-100-Math.abs(i)*15,i*45+2,-134,i*45+13,-108,i*45+15,-2]);
        path(c,'#b6b2a5',1,[i*45-11,-35,i*45-9,-95,i*45+1,-118]);
      }
    }else if(['throne','lord seat','table'].includes(kind)){
      size=160;height=kind==='table'?3:6.6;
      if(kind==='table'){
        for(const x of [-62,-33,33,62])path(c,wood,7,[x,-3,x,-130]);
        poly(c,wood,[-80,-137,76,-142,102,-123,-99,-118]);
        poly(c,wood,[-99,-118,102,-123,102,-111,-99,-107]);
        for(let i=-2;i<=2;i++)ellipse(i*26,-122,8,2.8,metal);
      }else{
        for(const x of [-52,51])path(c,wood,9,[x,-3,x,-122]);
        poly(c,wood,[-53,-39,-51,-129,-37,-157,39,-157,56,-132,53,-37]);
        const fabric=linear(c,-48,0,47,0,[[0,'#483036'],[.43,'#9c5c53'],[1,'#644047']]);
        poly(c,fabric,[-46,-63,-41,-131,-25,-146,27,-146,43,-128,44,-63]);
        poly(c,fabric,[-62,-62,-40,-70,41,-70,64,-61,60,-35,-61,-35]);
        for(let i=-3;i<=3;i++)for(let j=0;j<5;j++)ellipse(i*11,-85-j*12,1.5,1.3,'#cb8e73');
        for(const x of [-59,59]) {path(c,wood,8,[x,-47,x,-76]);ellipse(x,-76,9,5,metal);}
      }
    }else if(['cask','casks','barrel'].includes(kind)){
      size=140;height=3.5;
      for(const [x,y,s] of kind==='casks'?[[-42,1,.82],[32,-2,1]]:[[0,0,1]]){
        c.save();c.translate(x,y);c.scale(s,s);
        poly(c,wood,[-45,-12,-53,-54,-48,-106,-35,-130,34,-130,49,-109,53,-57,44,-12,23,-1,-23,-1]);
        ellipse(0,-129,36,9,'#a28059');
        for(const y of [-112,-28]){
          poly(c,metal,[-47,y-5,-23,y+1,25,y+1,48,y-7,49,y+5,26,y+11,-24,y+11,-48,y+7]);
        }
        for(let i=-3;i<=3;i++)path(c,'#473428',1,[i*11,-124,i*14,-70,i*11,-12]);
        c.restore();
      }
    }else{
      const bag=kind==='loot'||kind==='sacks';
      size=125;height=bag?1.65:2.7;
      if(bag){
        for(const [x,y,s] of kind==='sacks'?[[-49,0,1],[43,-6,.9],[-10,-21,.8]]:[[0,0,1]]){
          c.save();c.translate(x,y);c.scale(s,s);
          ellipse(0,-48,45,47,wood,-.1);
          poly(c,wood,[-24,-69,-18,-107,-25,-119,19,-118,22,-106,11,-82,24,-69]);
          for(let i=-2;i<=2;i++)path(c,'#be926482',1.8,[i*8,-104,i*5,-88,i*12,-42]);
          path(c,'#c7ad77',4,[-26,-88,-5,-92,29,-88]);
          c.restore();
        }
      }else{
        poly(c,wood,[-58,-10,-58,-98,-40,-120,47,-120,63,-98,62,-10,-40,-1]);
        ellipse(0,-101,60,19,wood);poly(c,wood,[-59,-86,62,-87,62,-12,44,-6,-57,-10]);
        path(c,'#3f3129',2,[-53,-59,59,-58]);path(c,'#342b2a',3,[-59,-84,60,-84]);
        for(const x of [-41,44]){
          poly(c,metal,[x-5,-113,x+6,-113,x+7,-10,x-6,-10]);
          for(const y of [-105,-70,-15])ellipse(x,y,1.6,1.7,'#e4c09b');
        }
        poly(c,metal,[-11,-90,11,-90,9,-68,-10,-68]);ellipse(0,-77,3,4,'#2e2429');
      }
    }
    const info={canvas:img,base:269,size,center:170,height};
    props.set(kind,info);
    return info;
  }
  function billboards(prepared,cam,w,h,project,sprites){
    const {focal,horizon,dx,dy,z,rays,sky}=project;
    const sorted=sprites.map(s=>{
      const x=s.x-cam.x,y=s.y-cam.y;
      return {s,depth:(x*dx+y*dy)*feet,side:(-x*dy+y*dx)*feet};
    }).filter(p=>p.depth>1.2).sort((a,b)=>b.depth-a.depth);
    for(const {s,depth,side} of sorted){
      const approach=Math.atan2(cam.y-s.y,cam.x-s.x);
      const dir=Number.isFinite(s.face)?(Math.round((approach-s.face)/(Math.PI/2))+8)%4:s.dir||0;
      const visual=s.fig?Figures.texture(s.fig,dir):propTexture(s.prop||'chest');
      const sizeFt=s.fig?s.fig.tall:visual.height;
      const px=focal*sizeFt/depth, f=px/visual.size, center=w/2+focal*side/depth;
      const base=horizon+focal*(z-(s.z||0))/depth;
      const x0=center-visual.center*f,y0=base-visual.base*f;
      const top=y0,height=visual.canvas.height*f;
      const width=visual.canvas.width*f;
      if(x0>=w||x0+width<0||top+height<0||top>h)continue;
      const centerR=rays[EF.clamp(Math.round(center),0,w-1)]||[];
      if(!centerR.some(span=>span.d<depth&&base>=span.top&&base<=span.bot)){
        Figures.shadow(ctx,center,base,px*(s.fig?.shape==='humanoid'?.39:.54),Math.max(1,px*.1),.67);
      }
      ctx.globalAlpha=sky.night?.77:1;
      for(let x=Math.max(0,Math.floor(x0));x<Math.min(w,x0+width);x++){
        const u=(x-x0)/f;
        if(u<0||u>=visual.canvas.width)continue;
        const bounds=[[Math.max(0,top),Math.min(h,top+height)]];
        for(const wall of rays[x]){
          if(wall.d>=depth-.2)continue;
          for(let i=bounds.length-1;i>=0;i--){
            const [a,b]=bounds[i]; if(wall.bot<=a||wall.top>=b)continue;
            bounds.splice(i,1,...(wall.top>a?[[a,wall.top]]:[]),...(wall.bot<b?[[wall.bot,b]]:[]));
          }
        }
        for(const [a,b] of bounds){
          if(b<=a)continue;
          ctx.drawImage(visual.canvas,u,(a-top)/f,Math.min(1/f,visual.canvas.width-u),(b-a)/f,x,a,1,b-a);
        }
      }
      ctx.globalAlpha=1;
    }
  }
  function scenery(p){
    const out=[];
    for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){
      const ch=p.get(x,y);
      if(ch==='T'||ch==='F')out.push({x:x+.5,y:y+.5,prop:ch==='T'?'tree':'fountain'});
    }
    if(p.def.outdoor){
      const c=Math.floor(p.width/2);
      if(p.def.name==='Thornwick'){
        out.push({x:c+2.85,y:1.52,prop:'brewery chimney'});
        out.push({x:4.75,y:5.69,prop:'tankard sign'});
      }
      if(p.def.name==='Fort Ravel')out.push({x:c+1.75,y:2.13,prop:'standard'});
      if(p.def.name==='Emberfall')out.push({x:c+1.73,y:1.75,prop:'sun window'});
    }
    for(const room of p.def.rooms||[]){
      if(!room.prop)continue;
      const {x,y,w,h,prop}=room;
      out.push({x:x+w-.62,y:y+.61,prop});
      if(prop==='throne'){
        out.push({x:x+w-.73,y:y+h-.62,prop:'cask'});
        out.push({x:x+.7,y:y+.64,prop:'casks'});
      }else if(prop==='lord seat')out.push({x:x+w-1.9,y:y+.82,prop:'table'});
      if(!p.def.outdoor)out.push({x:x+.52,y:y+h-.48,prop:'torch'});
    }
    return out;
  }
  function render(prepared,cam,sprites=[],minutes=480,moving=false){
    if(!canvas||canvas.hidden||!prepared||!cam)return;
    const rect=canvas.getBoundingClientRect();if(rect.width<2||rect.height<2)return;
    const ratio=rect.width/rect.height;
    const quality=[1,.5,1/3,.25];
    if(moving&&lastMoving>26)effort=Math.min(quality.length-1,effort+1);
    else if(moving&&lastMoving>0&&lastMoving<10)effort=Math.max(0,effort-1);
    const scale=moving?quality[effort]:1;
    const w=Math.max(140,Math.round(Math.min(rect.width*(devicePixelRatio>1?1.35:1),1280)*scale));
    const h=Math.max(95,Math.round(w/ratio));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;frame=null;}
    const before=performance.now(), data=raster(prepared,cam,w,h,minutes);
    ctx.putImageData(frame,0,0);
    prepared.scenery ||= scenery(prepared);
    billboards(prepared,cam,w,h,data,[...prepared.scenery,...sprites]);
    const fade=ctx.createRadialGradient(w*.49,h*.51,Math.min(w,h)*.18,w*.49,h*.51,Math.max(w,h)*.66);
    fade.addColorStop(0,'#100d1600');fade.addColorStop(1,'#100d1691');ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);
    if(moving)lastMoving=performance.now()-before;
  }
  function titleArt(canvas){
    if(!canvas)return;
    const bounds=canvas.getBoundingClientRect();
    if(bounds.width<2||bounds.height<2)return;
    const w=canvas.width=Math.min(1680,Math.round(bounds.width*1.1)),h=canvas.height=Math.min(1250,Math.round(bounds.height*1.1));
    const c=canvas.getContext('2d'), scale=Math.max(w/1440,h/900), r=Dice.seed(898511);
    const {poly,oval,path,linear}=Figures;
    c.translate((w-1440*scale)*(w/h<1?.7:.62),(h-900*scale)*.5);
    c.scale(scale,scale);
    c.fillStyle=linear(c,0,0,0,900,[[0,'#121820'],[.31,'#343d46'],[.60,'#7d7167'],[.73,'#74675e'],[1,'#151a23']]);c.fillRect(0,0,1440,900);
    const haze=c.createRadialGradient(920,497,43,920,497,530);
    haze.addColorStop(0,'#cba58098');haze.addColorStop(.44,'#b48a6d58');haze.addColorStop(1,'#8d735100');c.fillStyle=haze;c.fillRect(0,0,1440,900);
    for(let i=0;i<500;i++){
      const x=r()*1440,y=r()*425;
      if(r()<Math.max(0,1-y/405))oval(c,x,y,.25+r(),.25+r()*.65,'rgba(237,214,177,'+(.11+r()*.4)+')');
    }
    const moonX=1092,moonY=237;
    const glow=c.createRadialGradient(moonX,moonY,25,moonX,moonY,150);
    glow.addColorStop(0,'#f3d9b7a1');glow.addColorStop(.32,'#e3c7a652');glow.addColorStop(1,'#d8b59700');oval(c,moonX,moonY,154,154,glow);
    oval(c,moonX,moonY,44,44,linear(c,moonX-20,moonY-35,moonX+25,moonY+40,[[0,'#f1debf'],[.56,'#dac2a5'],[1,'#9e9490']]));
    c.save();c.beginPath();c.ellipse(moonX,moonY,44,44,0,0,TAU);c.clip();
    for(let i=0;i<145;i++){
      const x=moonX+(r()-.5)*88,y=moonY+(r()-.5)*88,ro=1+r()*13;
      oval(c,x,y,ro,ro*.57,i%3?'#897b7622':'#f0ddbe2e',-.6);
    }c.restore();
    for(let i=0;i<128;i++){
      const y=153+r()*440, x=r()*1500, width=44+r()*312;
      if(y<230&&r()<.64)continue;
      const cloud=c.createRadialGradient(x,y,1,x,y,width*.55);
      const alpha=(.025+r()*.045)*Math.min(1,y/400);
      cloud.addColorStop(0,'rgba('+(y>388?'217,176,141,':'101,112,122,')+alpha+')');cloud.addColorStop(1,'#76656a00');
      oval(c,x,y,width,2+r()*20,cloud,-.025);
    }
    for(let row=0;row<7;row++){
      const baseline=482+row*46, ridges=[];
      const cold=['#777879','#64696f','#575e67','#49525c','#3f4955','#343e4a','#2b343f'][row];
      for(let x=-40;x<=1490;x+=15){
        const peaks=Math.sin(x*(.006+row*.00037)-row*2.4)*30+Math.sin(x*.012+row*4)*31+Math.sin(x*.023+row)*25;
        let lift=row<3?(1-Math.abs(x-1120)/1050)*52:0;
        if(row>3)lift+=Math.max(0,x-1000)*.13;
        ridges.push([x,baseline-lift+peaks+(r()-.5)*(20-row*1.5)]);
      }
      poly(c,cold,[-50,950,...ridges.flat(),1495,950]);
      for(let k=1;k<ridges.length-3;k+=2){
        const [x,y]=ridges[k], [u,v]=ridges[k+1], stretch=30+r()*93;
        const pale=row<3?'#c0b5a51e':'#a3a7aa10';
        poly(c,pale,[x,y+1,u,v+2,u+stretch,v+61,x+stretch*.45,y+13]);
        poly(c,'#0f19232a',[x,y,ridges[k+2][0],ridges[k+2][1],x+stretch*.16,y+stretch*.87]);
      }
    }
    for(let i=0;i<280;i++){
      const x=r()*1440,y=533+r()*240,a=r()*.285,t=2+r()*11*(y/730);
      path(c,'rgba(16,27,33,'+a+')',t,[x,y,x+r()*46,y+r()*12]);
    }
    const river=linear(c,0,550,0,900,[[0,'#a79a84'],[.38,'#626369'],[.8,'#434c57'],[1,'#3b404b']]);
    c.beginPath();c.moveTo(853,559);c.bezierCurveTo(945,603,1025,596,963,648);c.bezierCurveTo(897,702,836,724,1027,789);c.lineTo(1186,900);
    c.lineTo(1049,900);c.bezierCurveTo(995,834,828,824,851,744);c.bezierCurveTo(878,687,943,682,959,635);c.bezierCurveTo(969,609,877,598,853,559);
    c.fillStyle=river;c.fill();
    for(let i=0;i<100;i++){
      const t=r(),y=600+t*272, center=y<710?954-(y-646)*.42:872+Math.pow((y-716)/155,2)*179;
      path(c,i%2?'#ddc4a83e':'#212e3f39',.5+r(),[center+(r()-.5)*50,y,center+r()*38,y]);
    }
    function tower(x,y,b,high,variant) {
      const g=linear(c,x,y,x+b,y,[[0,'#242731'],[.19,'#393d44'],[.49,'#626066'],[.76,'#4d4a50'],[1,'#272a34']]);
      poly(c,g,[x-2,y,x+b+5,y,x+b-1,y-high+4,x+1,y-high]);
      const top=y-high;
      if(variant===0){
        poly(c,linear(c,x,0,x+b,0,[[0,'#25232e'],[.44,'#53535e'],[1,'#333540']]),[x-6,top+8,x+b*.45,top-b*.83,x+b+4,top+8]);
        path(c,'#8c8582',1,[x+b*.45,top-b*.83,x+b+3,top+7]);
        path(c,'#69595a',1,[x+b*.45,top-b*.83,x+b*.45,top-b*.83-17]);
        poly(c,'#8d574a',[x+b*.45,top-b*.83-17,x+b*.45+15,top-b*.83-13,x+b*.45,top-b*.83-7]);
      }else{
        c.fillStyle='#46454b';c.fillRect(x-6,top,b+12,8);
        for(let i=0;i<5;i++)c.fillRect(x-6+i*(b+8)/4,top-7,6,10);
        path(c,'#827675',1,[x-6,top+7,x+b+5,top+7]);
      }
      for(let i=0;i<high*.78;i++){
        const yy=top+12+r()*(high-10),xx=x+r()*b;
        path(c,i%3?'#191e2b33':'#b3a5942b',.8,[xx,yy,xx+2+r()*6,yy+r()]);
      }
      for(let i=0;i<Math.floor(high/30);i++){
        const yy=top+22+i*30,wx=x+b*(.26+(i%2)*.42);
        const shine=c.createRadialGradient(wx,yy,0,wx,yy,16);
        shine.addColorStop(0,'#f6b47163');shine.addColorStop(1,'#ed984600');
        oval(c,wx,yy,15,19,shine);c.fillStyle='#241e22';c.fillRect(wx-2,yy-5,4,10);c.fillStyle=i%3?'#c38b56':'#f2ba73';c.fillRect(wx-1,yy-3,2,7);
      }
    }
    poly(c,'#33333c',[734,567,780,531,847,515,883,495,947,505,982,521,1028,533,1084,571,1142,596,969,576,906,600,784,583]);
    poly(c,'#68647055',[780,531,851,515,906,501,942,511,893,532,838,543,801,554]);
    tower(876,533,63,144,0);tower(940,526,54,128,0);tower(838,539,45,91,1);tower(1004,546,37,104,0);
    const court=linear(c,0,445,0,555,[[0,'#676067'],[.55,'#49474e'],[1,'#292d37']]);
    poly(c,court,[792,521,837,485,866,488,918,469,981,481,1031,486,1061,532,1042,558,883,554,789,552]);
    for(let x=824;x<1040;x+=17){
      const y=487+Math.abs(x-916)*.15;
      poly(c,'#5d5960',[x,y,x+8,y,x+9,y+15,x,y+13]);
      if(x%2)c.fillStyle='#e0a97683';else c.fillStyle='#ac724a74';
      c.fillRect(x+4,y+23,2,8);
    }
    tower(804,557,35,85,1);tower(1025,559,36,96,1);tower(915,551,38,84,0);
    poly(c,'#232530',[875,554,879,525,887,518,900,517,908,525,909,553]);
    poly(c,'#a76a4555',[886,554,888,531,895,528,902,533,902,553]);
    for(let x=707;x<1214;x+=14+r()*15){
      const y=562+Math.sin(x*.026)*17+r()*26;
      const b=7+r()*16, hh=6+r()*17;
      poly(c,'#4e484a',[x,y,x+b,y+2,x+b,y-hh,x,y-hh-2]);
      poly(c,'#383a43',[x-3,y-hh,x+b*.57,y-hh-10,x+b+3,y-hh+1]);
      if(r()<.54){c.fillStyle='#c98957a8';c.fillRect(x+b*.55,y-hh+4,2,3);}
    }
    function pine(x,y,high,a){
      c.save();c.globalAlpha=a;
      path(c,'#252b34',Math.max(.8,high/29),[x,y,x-2,y-high*.95]);
      for(let i=0;i<7;i++){
        const t=(i+1)/7, yy=y-high+t*high*.75, width=high*(.06+t*.15);
        poly(c,i%3===0?'#303943':'#252f38',[x-1,yy-high*.17,x-width,yy+high*.12,x-2,yy+high*.075,x+width,yy+high*.11]);
      }
      c.restore();
    }
    for(let i=0;i<370;i++){
      const x=r()*1440,y=609+r()*298;
      const opening=(x>835&&x<1041&&y<790)||(x>973&&x<1142&&y>794);
      if(opening&&r()<.91)continue;
      pine(x,y,7+r()*42*(y/890)**2,.25+r()*.7);
    }
    for(const [x,y,scale] of [[1375,814,105],[1413,859,175],[1261,914,140],[1301,883,111],[684,888,122],[718,930,107],[1382,963,216]])pine(x,y,scale,.96);
    poly(c,'#24282d',[1440,857,1409,845,1363,867,1325,872,1288,900,1440,900]);
    poly(c,'#34343a',[1440,862,1409,851,1363,868,1402,872,1440,885]);
    for(let i=0;i<45;i++){
      const x=658+r()*740,y=545+r()*329;
      if(r()>.42)continue;
      const g=c.createRadialGradient(x,y,0,x,y,9);
      g.addColorStop(0,'#ffb7789a');g.addColorStop(1,'#f38e4500');oval(c,x,y,9,9,g);
      oval(c,x,y,.65+r()*.5,.55+r()*.65,'#ffba7f');
    }
    c.setTransform(1,0,0,1,0,0);
    const grain=c.getImageData(0,0,w,h), pixels=grain.data;
    for(let i=0;i<pixels.length;i+=4){
      const n=(r()-.5)*14;
      pixels[i]+=n;pixels[i+1]+=n*.94;pixels[i+2]+=n*.86;
    }
    c.putImageData(grain,0,0);
  }
  function init(el){canvas=el;ctx=el.getContext('2d',{alpha:false});}
  const minimap=(...args)=>EF.Maps?.drawLocal(...args);
  return {init,prepare,render,minimap,figTex:Figures.texture,blocked,opaque,scenery,propTexture,titleArt,environment};
})();
