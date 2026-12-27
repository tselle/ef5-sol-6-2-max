'use strict';
const Over = (() => {
  const T=44;
  const terrain={
    '.':{name:'Grassland',cost:1,chance:.05,arena:'plains',color:'#5b684f'},
    '=':{name:'Road',cost:.5,chance:.035,arena:'road',color:'#7d7255'},
    '+':{name:'Bridge',cost:.5,chance:.035,arena:'road',color:'#7d7255'},
    T:{name:'Forest',cost:2,chance:.08,arena:'forest',color:'#445748'},
    n:{name:'Hills',cost:2,chance:.07,arena:'hills',color:'#666957'},
    '%':{name:'Fen',cost:3,chance:.09,arena:'swamp',color:'#576553'},
    '~':{name:'River',cost:Infinity,chance:0,arena:'road',color:'#496679'},
    '^':{name:'Mountains',cost:Infinity,chance:0,arena:'hills',color:'#6b6a68'}
  };
  const schemes={
    vale:['#7f855c','#475949','#686c60','#52717c','#aa926d'],
    ember:['#818056','#45594b','#666871','#577481','#a9885e'],
    frost:['#7d898a','#52636a','#828a93','#587481','#ab9b87'],
    moor:['#707764','#45565a','#77757b','#546d78','#a48d73'],
    ash:['#7a7164','#515b52','#786568','#526375','#a78971']
  };
  let canvas,ctx,activePaint,cacheMap, currentVisible=new Set(), transform;
  const dark=time=>{const m=time%1440;return m<330||m>=1200;};
  const at=(m,x,y)=>m.grid[y]?.[x]||'^';
  const placeAt=(m,x,y)=>m.sites?.[at(m,x,y)];
  const passable=(m,x,y)=>!'^~'.includes(at(m,x,y));
  const tileInfo=(m,x,y)=>terrain[at(m,x,y)]||terrain['.'];
  function reveal(g,map){
    const width=map.grid[0].length, mask=g.seen[g.map] ||= Array(width*map.grid.length).fill(0);
    const surface=at(map,g.x,g.y);
    const radius=(dark(g.time)?2.2:4.2)+(surface==='n'?2:['T','%'].includes(surface)?-1.2:0);
    currentVisible=new Set();
    for(let y=Math.max(0,g.y-Math.ceil(radius));y<=Math.min(map.grid.length-1,g.y+Math.ceil(radius));y++)
      for(let x=Math.max(0,g.x-Math.ceil(radius));x<=Math.min(width-1,g.x+Math.ceil(radius));x++){
        if(Math.hypot(x-g.x,y-g.y)>radius+.1)continue;
        const index=y*width+x;mask[index]=1;currentVisible.add(index);
      }
  }
  function discoverRoads(g,map){
    const width=map.grid[0].length;
    const mask=g.seen[g.map] ||= Array(width*map.grid.length).fill(0);
    map.grid.forEach((row,y)=>Array.from(row).forEach((ch,x)=>{if(ch==='='||ch==='+'||map.sites?.[ch]?.home)mask[y*width+x]=1;}));
    reveal(g,map);
  }
  function icon(c,type,x,y,s=1){
    const {poly,path,oval,linear}=Figures;
    c.save();c.translate(x,y);c.scale(s,s);
    if(type==='menhir'){
      for(let i=-1;i<2;i++){
        poly(c,linear(c,i*6-3,0,i*6+3,0,[[0,'#bbb2a0'],[1,'#65636a']]),[i*6-3,2,i*6-3,-8,i*6,-11-Math.abs(i)*3,i*6+3,-7,i*6+3,3],'#494549',.6);
      }
    }else if(type==='road'){
      path(c,'#cab191',1.35,[0,7,0,-12]);
      poly(c,'#a98561',[-6,-9,6,-9,9,-6,5,-3,-6,-3],'#534939',.65);
    }else if(type==='cave'){
      poly(c,'#a7a091',[-12,3,-10,-3,-5,-10,2,-12,10,-5,13,3],'#46454a',1);
      poly(c,'#34333e',[-7,3,-6,-3,-2,-7,3,-6,6,-3,7,3]);
    }else if(type==='camp'){
      poly(c,'#ae886b',[-12,5,-4,-10,6,-12,12,5],'#5b483b',.7);
      poly(c,'#5e493b',[-12,5,-4,-10,3,5]);path(c,'#bca585',.8,[6,-12,8,-15]);
      oval(c,14,5,4,1.4,'#4c463e');poly(c,'#e4a45f',[12,5,14,-2,16,5]);
    }else if(type==='tower'||type==='ruin'){
      const ruined=type==='ruin', h=ruined?12:19;
      poly(c,'#9c9789',[-8,5,-8,-h,7,-h,8,5],'#46434a',.85);
      poly(c,'#6b686c',[1,4,2,-h,7,-h,8,5]);
      for(let i=-1;i<2;i++)if(!ruined||i!==0)c.fillRect(i*5-1,-h-3,3,5);
      c.fillStyle='#4c474d';c.fillRect(-2,-8,3,6);
      if(!ruined){path(c,'#deb782',.7,[5,-h,5,-h-9]);poly(c,'#aa6354',[5,-h-9,12,-h-6,5,-h-4]);}
    }else{
      const blocks=type==='village'?[[-8,2,1],[7,4,.92],[2,-5,.79]]:[[0,2,1]];
      for(const [u,v,t] of blocks){
        c.save();c.translate(u,v);c.scale(t,t);
        poly(c,'#a19582',[-7,5,-7,-4,7,-4,7,5],'#575250',.65);
        poly(c,'#815948',[-9,-3,0,-12,9,-3,5,-2],'#4c454b',.72);
        path(c,'#b58764',.9,[-8,-3,0,-11,8,-3]);c.fillStyle='#eac589';c.fillRect(-1,-2,3,3);
        c.restore();
      }
    }
    c.restore();
  }
  function build(m){
    if(cacheMap===m&&activePaint)return activePaint;
    const width=m.grid[0].length,height=m.grid.length;
    const layer=document.createElement('canvas');layer.width=width*T;layer.height=height*T;
    const c=layer.getContext('2d'), color=schemes[m.colors]||schemes.vale, r=Dice.seed(m.name.split('').reduce((n,k)=>n*31+k.charCodeAt(),7));
    const {poly,oval,path,linear,shadow}=Figures;
    c.fillStyle=color[0];c.fillRect(0,0,layer.width,layer.height);
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const ch=at(m,x,y), u=x*T,v=y*T;
      const tint=ch==='n'?color[2]:ch==='T'?color[1]:ch==='%'?'#677367':ch==='~'?color[3]:ch==='^'?color[2]:color[0];
      let g=c.createRadialGradient(u+18,v+13,2,u+22,v+22,T*.89);
      g.addColorStop(0,Figures.color(tint,.82+r()*.23));g.addColorStop(1,tint+'00');
      c.fillStyle=g;c.fillRect(u-22,v-22,T*2,T*2);
      for(let k=0;k<19;k++){
        const tx=u+(r()-.05)*T,ty=v+r()*T;
        path(c,k%2?'#212b2b34':'#c9baa52a',.65+r()*.85,[tx,ty,tx+r()*10,ty+(r()-.5)*4]);
      }
    }
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const ch=at(m,x,y), u=x*T+22,v=y*T+22;
      function links(chars,stroke,w){
        let found=false;
        for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
          if(!chars.includes(at(m,x+dx,y+dy)))continue;
          found=true;
          path(c,stroke,w,[u,v,u+dx*T*.33+dy*(r()-.5)*3,v+dy*T*.33+dx*(r()-.5)*3,u+dx*T*.53,v+dy*T*.53]);
        }
        if(!found)oval(c,u,v,w*.5,w*.5,stroke);
      }
      if(ch==='~'||ch==='+'){
        links('~+','#a3a396b0',24);
        links('~+',color[3],19);links('~+','#8ca3a17d',2);
      }
      if(ch==='^'){
        const b=23+r()*13, rise=25+r()*23, p=u+(r()-.5)*12;
        shadow(c,u,v+8,b+14,13,.47);
        const line=[p-b,v+12,p-12,v-rise*.52,p-7,v-rise*.54,p+6,v-rise,p+10,v-rise*.86,p+b,v+10];
        poly(c,linear(c,p-b,0,p+b,0,[[0,'#626973'],[.43,color[2]],[1,'#4c555f']]),line,'#4a5256',.7);
        poly(c,'#c2bca877',[p-b,v+12,p-12,v-rise*.52,p-7,v-rise*.54,p+6,v-rise,p-1,v-rise*.29,p-8,v+8]);
        for(let k=0;k<4;k++)path(c,'#2634423c',1,[p+6,v-rise+5,p+k*4-2,v-rise*.42,p+10+k*5,v+11]);
      }else if(ch==='n'){
        oval(c,u,v+5,24,11,'#30383255',.1);
        oval(c,u-3,v,22,10,linear(c,u-23,v-9,u+15,v+11,[[0,'#ada5898a'],[1,'#72775d51']]),-.13);
        path(c,'#d1c4a434',1,[u-19,v-1,u-6,v-7,u+8,v-6,u+18,v-2]);
      }else if(ch==='T'){
        for(let k=0;k<12;k++){
          const tx=u+(r()-.5)*42,ty=v+(r()-.5)*37,h=8+r()*12;
          shadow(c,tx+3,ty+2,9,4,.48);
          poly(c,k%3?'#354c42':'#496052',[tx-6,ty,tx+1,ty-h,tx+7,ty+1,tx+2,ty+3]);
          path(c,'#879075',.65,[tx-5,ty-1,tx,ty-h+2]);
        }
      }else if(ch==='%'){
        for(let k=0;k<8;k++){
          const dx=(r()-.5)*40,dy=(r()-.5)*36;
          oval(c,u+dx,v+dy,4+r()*7,1+r()*2,'#4d626b72',.19);
          path(c,'#a2a3766b',.75,[u+dx,v+dy,u+dx-2,v+dy-6,u+dx+1,v+dy]);
        }
      }
    }
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const ch=at(m,x,y), place=m.sites?.[ch], u=x*T+22,v=y*T+22;
      if((ch==='='||ch==='+'||place)&&!place?.holy){
        for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
          const target=at(m,x+dx,y+dy);
          if(!['=','+'].includes(target)&&!m.sites?.[target])continue;
          path(c,'#4b473b87',8.6,[u,v,u+dx*T*.515,v+dy*T*.515]);
          path(c,color[4],5.7,[u,v,u+dx*T*.515,v+dy*T*.515]);
          path(c,'#d2b9927a',.8,[u-.8,v-.5,u+dx*T*.515-.8,v+dy*T*.515-.5]);
        }
      }
      if(ch==='+'){
        poly(c,'#977d5e',[u-5,v-12,u+5,v-12,u+6,v+13,u-5,v+13],'#4f453b',.7);
        for(let i=-2;i<=2;i++)path(c,'#5445387f',.9,[u-4,v+i*5,u+5,v+i*5]);
      }
    }
    cacheMap=m;activePaint=layer;
    return layer;
  }
  function colorGrade(c,x,y,w,h,time){
    const hour=time%1440/60;
    c.fillStyle=dark(time)?'#18254567':hour>=17.5?'#a66e4236':'#e5c69a0c';c.fillRect(x,y,w,h);
    for(let i=0;i<3;i++){
      const u=x+w*((i*.41+(time%340)*.0026)%1),v=y+h*(.2+i*.24),r=w*.31;
      const shadow=c.createRadialGradient(u,v,0,u,v,r);
      shadow.addColorStop(0,'#17233237');shadow.addColorStop(1,'#15223400');
      c.fillStyle=shadow;c.fillRect(u-r,v-r,r*2,r*2);
    }
  }
  function drawMap(c,w,h,g,m,options={}){
    const painted=build(m), mw=m.grid[0].length,mh=m.grid.length, zoom=Boolean(options.camera);
    const cam=options.camera||{x:mw*.5,y:mh*.5};
    const u=zoom?Math.max(36,Math.min(82,w/15))*1.22:Math.min((w-16)/mw,(h-16)/mh);
    const x0=w*.5-cam.x*u,y0=h*.5-cam.y*u;
    const mask=g.seen[g.map]||[];
    c.clearRect(0,0,w,h);
    c.fillStyle='#151b23';c.fillRect(0,0,w,h);
    c.save();
    c.drawImage(painted,x0,y0,mw*u,mh*u);
    const left=Math.max(0,Math.floor(-x0/u)),right=Math.min(mw,Math.ceil((w-x0)/u)),
      top=Math.max(0,Math.floor(-y0/u)),bottom=Math.min(mh,Math.ceil((h-y0)/u));
    for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
      const ix=y*mw+x,U=x0+(x+.5)*u,V=y0+(y+.5)*u,ch=m.grid[y][x];
      if(!mask[ix]){c.fillStyle='#171d26';c.fillRect(U-u*.51,V-u*.51,u*1.02,u*1.02);continue;}
      if(!currentVisible.has(ix)){c.fillStyle='#171f2b4f';c.fillRect(U-u*.5,V-u*.5,u+.6,u+.6);}
      const site=m.sites?.[ch];
      if(site){
        if(zoom||options.large)icon(c,site.icon,U,V,zoom?u/45:Math.min(1.1,u/25));
        else Figures.poly(c,'#edc28a',[U,V-u*.22,U+u*.22,V,U,V+u*.22,U-u*.22,V],'#4c3730',.7);
        if(zoom||options.large){
          c.font=(zoom?Math.max(10,Math.min(18,u*.24)):Math.max(11,u*.34))+'px Georgia';c.textAlign='center';c.textBaseline='middle';
          c.lineWidth=3;c.strokeStyle='#161a21';c.strokeText(site.name,U,V+u*.4);c.fillStyle='#f4dcb5';c.fillText(site.name,U,V+u*.4);
        }
      }
      if(g.ground[g.map]?.[x+','+y]?.length)Figures.poly(c,'#e4a1c8',[U,V-u*.14,U+u*.15,V,U,V+u*.14,U-u*.15,V]);
    }
    colorGrade(c,0,0,w,h,g.time);
    const sx=x0+(options.token?.x??(g.x+.5))*u,sy=y0+(options.token?.y??(g.y+.5))*u;
    Figures.oval(c,sx,sy,Math.max(4,u*.23),Math.max(3,u*.13),'#2b272b',0);
    if(zoom){
      const leader=EF.party(g).find(EF.able);
      if(leader)Figures.drawFig(c,Figures.figForChar(leader),sx,sy+4,Math.max(14,u*.51),{dir:1});
      Figures.path(c,'#efd09b',1.2,[sx+u*.14,sy,sx+u*.14,sy-u*.47]);
      Figures.poly(c,'#bc6949',[sx+u*.14,sy-u*.47,sx+u*.41,sy-u*.39,sx+u*.14,sy-u*.32]);
    }else Figures.oval(c,sx,sy,Math.max(3,u*.17),Math.max(3,u*.17),'#f6dc9a');
    c.restore();
    const compass=zoom?27:Math.max(22,w*.05);
    const head={x:w-compass*1.15,y:compass*1.17};
    c.font='600 '+Math.max(10,compass*.47)+'px Georgia';c.textAlign='center';c.fillStyle='#f0d4a2';c.fillText('N',head.x,head.y-8);
    Figures.poly(c,'#e4c58d',[head.x,head.y-4,head.x+5,head.y+10,head.x,head.y+6,head.x-5,head.y+10],'#413733',1);
    return {x0,y0,u};
  }
  function render(g,map,token){
    if(!canvas||canvas.hidden)return;
    const r=canvas.getBoundingClientRect();if(r.width<2||r.height<2)return;
    const scale=Math.min(1.45,devicePixelRatio||1), width=Math.min(1500,Math.round(r.width*scale)),height=Math.round(r.height*scale);
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    const spot=token||{x:g.x+.5,y:g.y+.5}, mw=map.grid[0].length,mh=map.grid.length;
    const unit=Math.max(36,Math.min(82,width/15))*1.22;
    const cam={x:EF.clamp(spot.x,width/2/unit,mw-width/2/unit),y:EF.clamp(spot.y,height/2/unit,mh-height/2/unit)};
    transform=drawMap(ctx,width,height,g,map,{camera:cam,token:spot});
  }
  function cost(map,x,y,diagonal,g=EF.game){
    const party=EF.party(g).filter(EF.able);
    if(!party.length||!passable(map,x,y))return 0;
    const mv=Math.min(...party.map(c=>Rules.stats(c).mv));
    const n=tileInfo(map,x,y).cost;
    return Math.round(600/(2*mv)*n*(diagonal?1.4:1)*(g.march>=600?1.5:1));
  }
  function chance(map,x,y,minutes,g=EF.game){
    const odds=EF.clamp(tileInfo(map,x,y).chance*(map.encRate??1)*(dark(g.time)?1.5:1),0,.99);
    return 1-Math.pow(1-odds,minutes/60);
  }
  async function wildMove(dx,dy){
    const g=EF.game,m=EF.maps[g.map], nx=g.x+dx,ny=g.y+dy;
    if(!passable(m,nx,ny)){UI.setHint('The '+tileInfo(m,nx,ny).name.toLowerCase()+' blocks the way.');return;}
    const n=cost(m,nx,ny,dx!==0&&dy!==0,g), x=g.x,y=g.y;
    if(!n)return;
    await EF.Game.tween(140,t=>render(g,m,{x:x+.5+(nx-x)*t,y:y+.5+(ny-y)*t}));
    if(EF.game!==g||g.map!==m.id)return;
    g.x=nx;g.y=ny;
    const old=g.march;g.march+=n;
    EF.Game.time(n);
    if(old<600&&g.march>=600)UI.log('After ten hours of marching the company is weary.','bad');
    reveal(g,m);EF.Game.refresh(true);
    if(await EF.Game.defeatCheck())return;
    if(placeAt(m,nx,ny)){await visit();return;}
    if(await EF.Game.groundPrompt())return;
    if(Math.random()<chance(m,nx,ny,n,g))await encounter(false,{x,y,dir:g.dir});
  }
  function entry(map,letter){
    for(let y=0;y<map.grid.length;y++){
      const x=map.grid[y].indexOf(letter);if(x!==-1)return [x,y];
    }
    return null;
  }
  function revealSite(mapId,letter){
    const g=EF.game,map=EF.maps[mapId], spot=map&&entry(map,letter);
    if(!map?.overland||!spot)return;
    const width=map.grid[0].length;
    (g.seen[mapId] ||= Array(width*map.grid.length).fill(0))[spot[1]*width+spot[0]]=1;
    g.flags['reveal:'+mapId+':'+letter]=true;
    EF.Journal.note('Learned the location of '+map.sites[letter].name+'.');
  }
  function campSafe(m,g){
    const site=placeAt(m,g.x,g.y);
    return Boolean(site&&(site.home||site.holy||site.hamlet||site.bed));
  }
  async function visit(){
    const g=EF.game,m=EF.maps[g.map],ch=at(m,g.x,g.y),site=m.sites?.[ch];
    if(!site)return;
    const tag='site:'+g.map+':'+ch, done=Boolean(g.flags[tag]);
    EF.Journal.note('Reached '+site.name+'.');
    if(site.reveal){
      if(Array.isArray(site.reveal))revealSite(...site.reveal);
      else if(typeof site.reveal==='string')revealSite(m.id,site.reveal);
    }
    const options=[];
    if(site.home)options.push({label:'Enter town',value:'home',primary:true});
    if(site.enter)options.push({label:'Enter',value:'enter',primary:true,disabled:site.needQuest&&!Campaign.deedDone(site.needQuest,g),
      title:site.needQuest&&!Campaign.deedDone(site.needQuest,g)?site.needText:undefined});
    if(site.fight&&!done)options.push({label:'Approach',value:'fight',primary:true},...(site.fight.scout?[{label:'Scout',value:'scout'}]:[]));
    if(site.cache&&!done)options.push({label:'Search cache',value:'cache'});
    if(site.holy)options.push({label:'Rest here',value:'camp'});
    if(site.heal)options.push({label:'Ask for healing',value:'heal',disabled:Number(g.flags[tag+':heal']||-10080)+10080>g.time});
    if(site.bed||site.hamlet)options.push({label:'Rent beds',value:'inn'},{label:'Ask for news',value:'talk'},{label:'Save',value:'save'});
    if(site.shop)options.push({label:'Trade',value:'shop'});
    options.push({label:'Leave',value:null,initial:true,safe:true,act:'ok'});
    const text=site.needQuest&&!Campaign.deedDone(site.needQuest,g)?(site.needText||'The way is barred.'):(done&&site.after?site.after:site.text||site.fight?.text);
    if(site.holy&&!done){g.flags[tag]=true;for(const c of EF.party())Rules.earn(c,site.xp||0);UI.log('The company receives a blessing at '+site.name+'.','good');}
    const answer=await UI.ask(site.name,UI.el('p',{},text),options,{cancel:null,panel:'site'});
    if(EF.game!==g||g.map!==m.id)return;
    if(answer==='home')EF.Game.enter(EF.modules[g.module].hub);
    if(answer==='enter')EF.Game.enter(...site.enter);
    if(answer==='fight'){
      const battle=await EF.Game.encounter({...site.fight,text:site.fight.text||site.text,night:dark(g.time),terrain:site.fight.arena||'plains',
        withdraw:true,onWin:()=>{g.flags[tag]=true;if(site.fight.quest)EF.Game.deed(site.fight.quest);},checkpoint:true});
      if(battle?.result==='win'&&site.after)UI.log(site.after);
    }
    if(answer==='scout'){await UI.message('Scouting '+site.name,site.fight.scout);if(EF.game===g)await visit();}
    if(answer==='cache'){
      g.flags[tag]=true;const details=EF.Game.grant(site.cache.gold,site.cache.items,site.name);
      EF.Game.autosave();await UI.message(site.name,(site.cache.text||'You open the cache.')+' '+details);
    }
    if(answer==='camp')EF.Game.rest(false,site.name,true);
    if(answer==='inn')EF.Game.rest(true,site.name,true);
    if(answer==='talk')EF.Campaign.rumor(0,site.name);
    if(answer==='save')EF.Game.slots('save');
    if(answer==='shop')UI.shop(site.name,Array.isArray(site.shop)?site.shop:['p_heal','p_antivenom','spear','leather','sling','silver_dagger']);
    if(answer==='heal'){
      for(const c of EF.party(g))if(!c.dead){Rules.heal(c,c.maxhp);c.poison=null;delete c.fx.paralyze;}
      g.flags[tag+':heal']=g.time;UI.log('The healer restores the living company.','good');EF.Game.refresh(true);
      UI.message(site.name,'All living companions are healed and cleansed of poison. The healer can help again in seven days.');
    }
  }
  function campRisk(map,g=EF.game){
    const night=dark(g.time);
    const possible=Object.values(map.enc||{}).flat().some(e=>e.mons?.length&&!(e.night&&!night||e.day&&night));
    return possible?chance(map,g.x,g.y,480,g):0;
  }
  async function encounter(camp=false,retreat){
    const g=EF.game,m=EF.maps[g.map], ch=at(m,g.x,g.y), night=dark(g.time), kind=terrain[ch]||terrain['.'];
    const possible=e=>!(e.night&&!night||e.day&&night)&&(!camp||e.mons?.length);
    const local=(m.enc?.[ch]||m.enc?.[ch==='+'?'=':'.']||[]).filter(possible);
    const table=local.length||!camp?local:Object.values(m.enc||{}).flat().filter(possible);
    const selected=Dice.weighted(table);
    if(!selected)return null;
    if(!selected.mons?.length){
      if(camp)return null;
      const result=await UI.ask('Travelers on the Road',UI.el('p',{},'A small caravan pulls aside. The travelers offer a few goods and news from the next mile.'),
        [{label:'Trade',value:'trade'},{label:'Ask for news',value:'rumor'},{label:'Continue',value:null,initial:true,safe:true,act:'ok'}],{cancel:null});
      if(result==='trade')await UI.shop('Traveling Merchant',['p_heal','p_antivenom','sling','spear','silver_dagger']);
      if(result==='rumor')await EF.Campaign.rumor(0,'A traveler');
      return {result:'pass'};
    }
    const roster=EF.Watch.rollGroup(selected.mons), scouts=EF.party().filter(EF.able), ranger=scouts.some(c=>c.cls==='R');
    const pc=Dice.die(10)<=3, enemy=Dice.die(10)<=(ranger&&ch!=='='&&ch!=='+'?5:3);
    const surprise=pc&&!enemy?'pc':enemy&&!pc?'foe':undefined;
    const mv=Math.min(...scouts.map(c=>Rules.stats(c).mv)), minEnemy=Math.min(...roster.map(u=>EF.monsters[u.id].mv));
    const evasion=EF.clamp(50+6*(mv-minEnemy)+(['T','n'].includes(ch)?10:0)+(ranger?10:0),5,95);
    const talk=scouts.reduce((best,c)=>Math.max(best,Rules.reaction(c.cha)),-3);
    const cost=Math.max(5,2*scouts.length+Dice.die(10));
    return EF.Game.encounter({roster,mons:selected.mons,arena:kind.arena,terrain:kind.arena,night,surprise,retreat,
      text:camp?'The watch wakes the company before anyone completes the rest. Shapes move out of the dark.':
        surprise==='pc'?'A party steps out of cover before you can take a position.':surprise==='foe'?'You spot the band before it spots you.':'A band has stopped about a hundred feet down the track.',
      evade:camp?null:()=>{
        if(surprise!=='foe'&&Dice.die(100)>evasion){UI.log('The band intercepts the company.','bad');return false;}
        EF.Game.time(30);UI.log('The company evades the band, losing half an hour.','secondary');return true;
      },parley:!camp&&(selected.toll||selected.pass)?async()=>{
        const roll=Dice.roll('2d10')+talk;
        if(selected.toll&&roll>=9){
          const pay=await UI.ask('Road Toll',UI.el('p',{},'The band asks for '+cost+' gp to let you pass.'),
            [{label:'Pay '+cost+' gp',value:true,primary:true,disabled:g.gold<cost},{label:'Refuse',value:false}],{});
          if(pay){g.gold-=cost;UI.log('Paid a toll of '+cost+' gp.','secondary');return true;}
        }else if(selected.pass&&roll>=13){UI.log('The patrol lets the company pass.','good');return true;}
        UI.log('Parley fails. The band draws weapons.','bad');return false;
      }:null});
  }
  function init(el){
    canvas=el;ctx=canvas.getContext('2d');
    canvas.addEventListener('click',e=>{
      if(UI.active()||!EF.game||!transform)return;
      const m=EF.maps[EF.game.map];if(!m?.overland)return;
      const r=canvas.getBoundingClientRect(), x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height;
      const tx=Math.floor((x-transform.x0)/transform.u),ty=Math.floor((y-transform.y0)/transform.u),g=EF.game;
      const dx=Math.sign(tx-g.x),dy=Math.sign(ty-g.y);
      if(dx||dy)EF.Game.move('wild:'+dx+','+dy); else visit();
    });
    canvas.addEventListener('pointermove',e=>{
      if(!EF.game||UI.active()||!transform)return;
      const m=EF.maps[EF.game.map];if(!m?.overland)return;
      const r=canvas.getBoundingClientRect(), px=(e.clientX-r.left)*canvas.width/r.width,py=(e.clientY-r.top)*canvas.height/r.height;
      const x=Math.floor((px-transform.x0)/transform.u),y=Math.floor((py-transform.y0)/transform.u);
      const known=x>=0&&x<m.grid[0].length&&y>=0&&y<m.grid.length&&EF.game.seen[m.id]?.[y*m.grid[0].length+x];
      canvas.title=known?(placeAt(m,x,y)?.name||tileInfo(m,x,y).name)+' · '+(cost(m,x,y,false)||'Impassable')+(passable(m,x,y)?' min':''):'Unsurveyed land';
    });
  }
  return {init,render,drawMap,discoverRoads,reveal,revealSite,wildMove,visit,encounter,campSafe,campRisk,tileInfo,at,passable,placeAt,cost,chance,dark,icon};
})();
EF.Over=Over;
