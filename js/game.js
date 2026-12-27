'use strict';
const Game = (() => {
  const directions=[[0,-1],[1,0],[0,1],[-1,0]], facings=['North','East','South','West'];
  const trimAngle=angle=>((angle+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;
  const localMoves={
    forward:['w','arrowup',0],back:['s','arrowdown',2],'turn-left':['a','arrowleft',-1],'turn-right':['d','arrowright',1],
    'strafe-left':['q',null,3],'strafe-right':['e',null,1]
  };
  const regionalMoves={
    'wild:0,-1':['w','arrowup'],'wild:0,1':['s','arrowdown'],'wild:-1,0':['a','arrowleft'],'wild:1,0':['d','arrowright'],
    'wild:-1,-1':['q'],'wild:1,-1':['e'],'wild:-1,1':['z'],'wild:1,1':['c']
  };
  const keys={auto:'Autosave',1:'Slot 1',2:'Slot 2',3:'Slot 3'}, storageKey=s=>'emberfall.save.'+s;
  let X=null, scene=null, held=new Map(), animation=null, recovering=false, lost=false;
  let latestCommands=[], resizeTimer, releasing=false, token=0;
  const camFor=(x,y,dir)=>({x:x+.5,y:y+.5,angle:(dir-1)*Math.PI/2,z:5.5});
  const keyAt=(x,y)=>x+','+y;
  const exploration=()=>X;
  const showingScene=()=>Boolean(scene);
  const state=()=>EF.game?EF.copy(EF.game):null;
  function title(){
    cancelInput();UI.clear();EF.game=null;EF.assembly=null;X=null;scene=null;lost=false;token++;
    UI.display('title');
    const newest=records()[0];
    UI.$('title-actions').replaceChildren(
      UI.btn('New Game',()=>Campaign.chooser(true),{primary:true,icon:'sword',act:'new-game',after:UI.icon('chevron')}),
      UI.btn('',()=>openSlot(newest?.slot),{act:'continue',disabled:!newest,icon:'play'}),
      UI.el('div',{class:'cover-tools'},UI.btn('Load Game',()=>slots('load'),{act:'load',icon:'file',disabled:!newest}),
        UI.btn('Library',()=>Library.show(),{act:'library',icon:'library'}),
        UI.btn('How to Play',()=>UI.help(),{act:'help',icon:'help'})));
    const continueButton=UI.$('title-actions').querySelector('[data-act="continue"]');
    continueButton.querySelector('span').replaceChildren(UI.el('span',{},'Continue'),
      UI.el('small',{},newest?newest.game.meta?.where+' · '+newest.game.meta?.when:'No saved journey'));
  }
  function slotData(slot){
    try{
      const raw=localStorage.getItem(storageKey(slot));
      if(!raw)return {slot,label:keys[slot],game:null};
      let game;
      try{game=JSON.parse(raw);}catch{return {slot,label:keys[slot],game:null,error:'Unreadable save data.'};}
      if(!game||typeof game!=='object'||!Array.isArray(game.roster)||!Array.isArray(game.party))return {slot,label:keys[slot],game:null,error:'Invalid save data.'};
      const reason=invalidSave(game);
      return {slot,label:keys[slot],game:reason?game:normalize(game),error:reason};
    }catch{return {slot,label:keys[slot],game:null,error:'Browser storage is unavailable.'};}
  }
  function invalidSave(g){
    if(!Array.isArray(g?.roster)||!Array.isArray(g?.party))return 'The save has no valid company.';
    if(g.roster.some(c=>!c||typeof c.id!=='string'||!EF.own(Rules.classes,c.cls)||!EF.own(Rules.races,c.race)||
      !Number.isFinite(c.hp)||!Number.isFinite(c.maxhp)||!Number.isInteger(c.lvl)))return 'The save contains an unreadable hero.';
    const ids=new Set(g.roster.map(c=>c.id));
    if(g.party.length>6||g.party.some(id=>!ids.has(id))||new Set(g.party).size!==g.party.length)return 'The save has an invalid marching order.';
    for(const [id,print] of Object.entries(g.packs||{})){
      if(EF.packs.get(id)?.print!==print) return 'This journey needs “'+(EF.packs.get(id)?.title||EF.retired.get(id)?.title||id)+'” ('+id+') with fingerprint '+print+'.';
    }
    const module=g.module||'hollow',m=EF.modules[module],map=EF.maps[g.map||m?.hub];
    if(!m||!map)return 'The adventure or one of its maps is missing.';
    const x=g.x??map.start?.x,y=g.y??map.start?.y;
    if(!Exchange.canStand(map,x,y,g.mods?.[g.map]))return 'The saved position is blocked or missing.';
    if(!Number.isInteger(g.dir??0)||(g.dir??0)<0||(g.dir??0)>3)return 'The saved facing direction is invalid.';
    return '';
  }
  function normalize(value){
    const g=EF.copy(value);g.module ||= 'hollow';
    const m=EF.modules[g.module];g.map ||= m.hub;
    const start=EF.maps[g.map]?.start||{x:1,y:1,dir:0};
    g.x??=start.x;g.y??=start.y;g.dir??=start.dir;g.done||=g.won?[g.module]:[];
    g.version=3;g.won=Boolean(g.won||g.done.includes(g.module));g.time??=480;g.march??=0;g.gold??=m.gold;
    for(const name of ['flags','mods','seen','quests','ground','bestiary','rumors'])g[name] ||= {};
    g.journal ||= [];g.defs ||= {items:{}};g.defs.items ||= {};
    if(!g.packs)g.packs=Object.fromEntries([g.module,...g.done].map(id=>EF.modules[id]?.pack).filter(Boolean).map(id=>[id,EF.packs.get(id)?.print]));
    for(const c of g.roster){
      c.uid ||= EF.uid();c.eq ||= {};c.fx ||= {};c.inv ||= [];c.book ||= [];c.prep ||= {};c.mem ||= {};
      c.poison ??=null;c.layUsed=Boolean(c.layUsed);
    }
    return g;
  }
  function records(all=false){
    const list=Object.keys(keys).map(slotData).sort((a,b)=>(b.game?.meta?.ts||0)-(a.game?.meta?.ts||0));
    return all?list.filter(r=>r.game||r.error):list.filter(r=>r.game&&!r.error);
  }
  function attachMeta(g){
    const lead=EF.party(g)[0], m=EF.modules[g.module], map=EF.maps[g.map], now=new Date();
    g.meta={leader:lead?.name||'Company',where:map?.name||g.map,when:EF.stamp(g.time),saved:now.toLocaleString(),
      ts:now.getTime(),mod:(m?.code||'')+' '+(m?.name||g.module),lvl:Math.round(Campaign.average(g))};
    return g.meta;
  }
  function save(slot='auto',silent=false){
    const g=EF.game;
    if(!g||Combat.active)return false;
    const previous=g.meta;
    attachMeta(g);
    try{
      localStorage.setItem(storageKey(slot),JSON.stringify(g));
      if(!silent)UI.announce('Saved to '+keys[slot]+'.');
      return true;
    }catch{
      g.meta=previous;
      if(!silent)UI.announce('Browser storage is full or unavailable. The journey remains on screen.');
      else UI.log('Autosave is unavailable on this device.','secondary');
      return false;
    }
  }
  const autosave=()=>save('auto',true);
  function saveDescription(s){
    if(s.error)return s.error;
    if(!s.game)return 'Empty';
    const m=s.game.meta;
    return m?m.leader+' · '+m.where+' · '+m.when+' · '+m.mod+' · Level '+m.lvl+' · '+m.saved:EF.maps[s.game.map]?.name||'Saved company';
  }
  function loadRaw(value){
    if(Combat.active)return false;
    const issue=invalidSave(value);
    if(issue)return false;
    cancelInput();UI.clear();token++;lost=false;scene=null;EF.assembly=null;
    EF.game=normalize(value);UI.$('log').replaceChildren();
    UI.display('game');
    const g=EF.game;enter(g.map,g.x,g.y,g.dir,{loading:true});
    UI.log('Resumed at '+EF.maps[g.map].name+'.','good');
    return true;
  }
  async function openSlot(slot){
    if(!slot)return;
    const s=slotData(slot);
    if(s.error){
      const source=s.game&&Library.salvage({game:s.game});
      const answer=await UI.ask('Save Cannot Be Loaded',UI.el('p',{},s.error),[
        ...(source?.heroes.length?[{label:'Bring Heroes Only',value:true}]:[]),{label:'Close',value:null,safe:true,initial:true,act:'ok'}
      ],{cancel:null});
      if(answer)await Library.preview(JSON.stringify(source),{where:'next'});
      return;
    }
    if(s.game)loadRaw(s.game);
  }
  function slots(mode,onBring){
    const saveMode=mode==='save', titleText=saveMode?'Save Journey':mode==='bring'?'Bring a Saved Company':'Load Journey';
    const list=(saveMode?['1','2','3']:['auto','1','2','3']).map(slot=>{
      const s=slotData(slot);
      const choose=UI.btn(saveMode?'Save here':mode==='bring'?'Bring Company':'Load',async()=>{
        const d=UI.active();
        if(saveMode&&s.game||saveMode&&s.error){
          const yes=await UI.confirm('Overwrite '+s.label+'?','Replace the saved journey in '+s.label+' with your current company?','Overwrite','overwrite');
          if(!yes||UI.active()!==d)return;
        }
        if(saveMode){if(save(slot))d.close(true);return;}
        if(mode==='bring'){
          if(s.error){await openSlot(slot);return;}
          d.close(s.game);onBring?.(s.game,s.label);return;
        }
        await openSlot(slot);
      },{primary:saveMode,small:true,disabled:!saveMode&&!s.game&&!s.error,act:saveMode?'save-slot':'load-slot'});
      return UI.el('article',{class:'panel'},UI.el('div',{class:'panel-title'},UI.el('h3',{},s.label),choose),
        UI.el('p',{class:s.error?'bad small-text':'secondary small-text'},saveDescription(s)),
        s.game&&!s.error&&UI.btn('Export Save',()=>Library.offer(Exchange.exportSave(s.game),s.label),{icon:'download',small:true,act:'export-save'}));
    });
    return UI.modal({title:titleText,panel:'slots',body:UI.el('div',{class:'v-stack'},list),wide:true,cancel:null,
      buttons:[{label:'Close',value:null,initial:true,safe:true,act:'ok'}]});
  }
  async function chooseImportSlot(){
    const slot=await UI.ask('Choose a Save Slot',UI.el('div',{class:'v-stack'},['1','2','3'].map(k=>{
      const s=slotData(k);
      return UI.el('article',{class:'panel'},UI.el('div',{class:'panel-title'},UI.el('h3',{},s.label),
        UI.btn('Use '+s.label,()=>UI.active().close(k),{small:true})),UI.el('p',{class:'secondary small-text'},saveDescription(s)));
    })),[{label:'Cancel',value:null,initial:true,safe:true}],{cancel:null,panel:'import-slot'});
    if(!slot)return null;
    const s=slotData(slot);
    if((s.game||s.error)&&!await UI.confirm('Overwrite '+s.label+'?','Replace the saved journey in '+s.label+' with the imported save?','Overwrite','overwrite'))return null;
    return slot;
  }
  async function begin(g){
    if(!EF.party(g).some(EF.able))return;
    cancelInput();UI.clear();token++;lost=false;scene=null;EF.game=g;EF.assembly=null;Library.clearWaiting();
    UI.$('log').replaceChildren();UI.display('game');
    const m=EF.modules[g.module];
    enter(m.hub,g.x,g.y,0,{noSave:true});
    Journal.note(m.hint);UI.log(m.hint,'secondary');autosave();
    await UI.message(m.name,m.intro,{panel:'intro'});
  }
  function visibleView(){
    const combat=Combat.active, wild=X?.map.overland&&!scene;
    UI.$('combatCanvas').hidden=!combat;
    UI.$('overCanvas').hidden=combat||!wild;
    UI.$('view3d').hidden=combat||wild;
    UI.$('map-button').disabled=combat||Boolean(scene);
    UI.$('hud-menu').disabled=combat||Boolean(scene);
    NavPad.update();
  }
  function battleView(active){
    cancelInput();UI.clear();scene=null;visibleView();
    if(!active)refresh(true);
    else{UI.party(true);UI.$('combatCanvas').focus({preventScroll:true});}
  }
  function enter(id,x,y,dir,opt={}){
    const g=EF.game,map=EF.maps[id];if(!g||!map)return false;
    cancelInput();scene=null;
    const start=map.start||{x:1,y:1,dir:0};
    const nx=x??start.x,ny=y??start.y,nd=dir??start.dir;
    if(!Exchange.passable(map,nx,ny,true)){UI.announce('The route to '+map.name+' is blocked.');return false;}
    g.map=id;g.x=nx;g.y=ny;g.dir=((nd??0)%4+4)%4;
    X={map,prepared:map.overland?null:View3D.prepare(map,g.mods[id]),cam:camFor(g.x,g.y,g.dir),busy:false,moving:false,pending:null};
    if(map.overland)Over.discoverRoads(g,map);
    else{X.watch=Watch.create(X.prepared,g);revealLocal();Watch.survey(X,g);}
    if(!opt.loading){
      Journal.note('Arrived in '+map.name+'.','arrival');
      UI.log('Arrived in '+map.name+'.',map.safe?'good':'secondary');
      if(!opt.noSave)autosave();
    }
    refresh(true);return true;
  }
  function localDescription(g,x,y){
    const ch=X.prepared.get(x,y), m=X.map;
    if(/[1-9]/.test(ch))return Campaign.serviceName(m.locs[ch]);
    if(ch==='G')return 'Gate to '+(EF.maps[m.exit?.[0]]?.name||'the region');
    if(ch==='<'||ch==='>')return (ch==='>'?'Descending stair':'Stair')+' · '+(EF.maps[m.stairs[ch]?.[0]]?.name||'');
    if(ch==='L')return 'Locked door';
    if(ch==='D')return 'Doorway';
    if('#HBS'.includes(ch))return 'Wall';
    if(ch==='T')return 'Tree';
    if(ch==='F')return 'Fountain';
    if(m.ev?.[ch]?.t==='chest'&&!g.flags[g.map+':'+ch])return 'Unopened chest';
    if(m.ev?.[ch]?.t==='enc'&&!m.ev[ch].hidden&&g.flags['seen:'+g.map+':'+ch]&&!g.flags[g.map+':'+ch])return 'A band ahead';
    return m.outdoor?'Open street':'Passage';
  }
  function buildCommands(){
    if(!X||!EF.game||Combat.active||scene)return;
    const c=UI.command,g=EF.game, overland=X.map.overland;
    const movement=Object.entries(overland?regionalMoves:localMoves).map(([id,k])=>c(id,id,k.filter(key=>typeof key==='string'),'',()=>move(id),'',{move:true}));
    const actions=[];
    if(overland){
      if(Over.placeAt(X.map,g.x,g.y))actions.push(c('visit','Visit',['enter',' '],'visit',visit,'',{short:'↵'}));
    }else actions.push(c('search','Search',['f'],'search',search));
    actions.push(c('camp','Camp',['r'],'camp',()=>rest(false)),
      c('party','Party',['p'],'party',()=>UI.toggleParty()),
      c('map','Map',['m'],'map',()=>Survey.open()),
      c('journal','Journal',['j'],'journal',()=>Journal.open()),
      c('bestiary','Bestiary',['b'],'bestiary',()=>Bestiary.open()),
      c('menu','Menu',['escape'],'menu',menu,'',{short:'Esc'}));
    if(ground()?.length)actions.unshift(c('pickup','Pick up',[],'loot',groundPrompt));
    const commands=actions.map(cmd=>({...cmd,run:(...args)=>{if(!X?.moving)cmd.run(...args);}}));
    latestCommands=movement.concat(commands);
    UI.commands(commands,overland?'WASD or arrows to travel · Q E Z C diagonals · Tap the map to step':
      'W / S step · A / D turn · Q / E sidestep · 1–6 open a sheet');
  }
  function refresh(draw=false){
    const g=EF.game;if(!g||!X)return;
    visibleView();
    const m=EF.modules[g.module];
    UI.$('location-area').textContent=m?.code+' · '+(Combat.active?'Combat':X.map.safe?'Safe town':X.map.overland?'Wilderness':'Exploration');
    UI.$('location-name').textContent=X.map.name;
    UI.$('clock').textContent=EF.stamp(g.time);
    UI.$('gold').textContent=g.gold.toLocaleString()+' gp';
    let ahead;
    if(X.map.overland){
      ahead=Over.placeAt(X.map,g.x,g.y)?.name||Over.tileInfo(X.map,g.x,g.y).name;
      ahead+=' · '+(g.march>=600?'Weary':Math.floor(g.march/60)+' h marched')+(Over.dark(g.time)?' · Night':'');
    }else{
      const [dx,dy]=directions[g.dir];
      ahead='Facing '+facings[g.dir]+' · '+localDescription(g,g.x+dx,g.y+dy);
    }
    if(ground()?.length)ahead+=' · Gear underfoot';
    UI.$('hud-ahead').textContent=ahead;UI.$('hud-ahead').title=ahead;
    UI.party();
    if(Combat.active)return;
    if(scene){if(draw)View3D.render(scene.prepared,scene.cam,scene.sprites,g.time);return;}
    UI.$('stage-title').textContent=X.map.overland?X.map.name+' · '+(Over.dark(g.time)?'Night':'North up'):facings[g.dir]+' · '+g.x+', '+g.y;
    buildCommands();
    if(draw){
      if(X.map.overland)Over.render(g,X.map);
      else View3D.render(X.prepared,X.cam,Watch.sprites(X,g),g.time);
    }
    Survey.update();
  }
  function rebuild(){
    if(!X||X.map.overland)return;
    X.prepared=View3D.prepare(X.map,EF.game.mods[EF.game.map]);
    revealLocal();refresh(true);
  }
  function revealLocal(){
    const g=EF.game,p=X.prepared,mask=g.seen[g.map] ||= Array(p.width*p.height).fill(0);
    const [dx,dy]=directions[g.dir];
    function set(x,y){if(x>=0&&x<p.width&&y>=0&&y<p.height)mask[y*p.width+x]=1;}
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)set(g.x+u,g.y+v);
    for(let i=1;i<=7;i++){
      const x=g.x+dx*i,y=g.y+dy*i;
      set(x,y);
      for(const s of [-1,1]){
        const tx=x+dy*s,ty=y+dx*s;
        if(Watch.clearLine(p,g.x+.5,g.y+.5,tx+.5,ty+.5))set(tx,ty);
      }
      if(View3D.opaque(p.get(x,y)))break;
    }
  }
  function cancelInput(){
    if(releasing)return;
    releasing=true;
    if(X)X.pending=null;
    NavPad.stop();Combat.clearInput();
    for(const hold of held.values()){clearTimeout(hold.timeout);clearInterval(hold.repeat);}
    held.clear();releasing=false;
  }
  function release(id){
    if(X?.pending===id)X.pending=null;
  }
  function tween(ms,render){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return Promise.resolve().then(()=>render(1));
    const begin=performance.now(),context=X;
    return new Promise(resolve=>{
      let done=false,frame,timeout;
      const end=()=>{
        if(done)return;done=true;cancelAnimationFrame(frame);clearTimeout(timeout);
        if(X===context)render(1);
        if(animation?.context===context)animation=null;
        resolve();
      };
      function tick(now){
        if(X!==context||document.hidden){end();return;}
        const t=EF.clamp((now-begin)/ms,0,1);
        if(t>=1){end();return;}
        render(t*t*(3-2*t));frame=requestAnimationFrame(tick);
      }
      animation={context,end};frame=requestAnimationFrame(tick);timeout=setTimeout(end,ms+45);
    });
  }
  async function move(id){
    const g=EF.game,x=X;
    if(!g||!x||UI.active()||Combat.active||scene||recovering||lost)return;
    if(x.busy){
      if(x.moving&&!x.pending)x.pending=id;
      return;
    }
    x.busy=true;
    try{
      if(x.map.overland&&id.startsWith('wild:')){
        x.moving=true;
        const [dx,dy]=id.slice(5).split(',').map(Number);
        await Over.wildMove(dx,dy);
      }else if(!x.map.overland&&localMoves[id])await localMove(id,x,g);
    }finally{
      if(X===x){
        x.busy=false;x.moving=false;
        const next=x.pending;x.pending=null;
        if(next&&!UI.active()&&!scene&&!Combat.active)Promise.resolve().then(()=>move(next));
      }
    }
  }
  async function localMove(id,x,g){
    const base=x.cam;
    if(id==='turn-left'||id==='turn-right'){
      const move=id==='turn-left'?-1:1;
      const to=base.angle+move*Math.PI*.5;
      x.moving=true;
      const sprites=Watch.sprites(x,g);
      await tween(140,t=>View3D.render(x.prepared,{...base,angle:base.angle+(to-base.angle)*t},sprites,g.time,t<1));
      x.moving=false;
      if(X!==x)return;
      g.dir=(g.dir+move+4)%4;x.cam=camFor(g.x,g.y,g.dir);revealLocal();Watch.survey(x,g);refresh(true);
      return;
    }
    const offset=localMoves[id][2], [dx,dy]=directions[(g.dir+offset)%4], tx=g.x+dx,ty=g.y+dy;
    const ch=x.prepared.get(tx,ty);
    if(/[1-9]/.test(ch)){
      if(id==='forward')await Campaign.service(x.map.locs[ch]);
      else UI.setHint('Face the service door and step forward.');
      return;
    }
    if(ch==='G'){
      if(id==='forward')await gate();
      else UI.setHint('Face the gate and step forward.');
      return;
    }
    if(ch==='L'){await locked(tx,ty);return;}
    if(View3D.blocked(ch)){
      UI.setHint(ch==='F'?'The fountain blocks the path.':ch==='T'?'A tree blocks the path.':'A wall blocks the way.');
      return;
    }
    const band=Watch.atTile(x,tx,ty,g);
    if(band){
      if(x.watch.suppressed.has(band.tag)){UI.setHint('The band still blocks the passage. Back away to break contact.');return;}
      await Watch.challenge(band,x,{contact:true});return;
    }
    const previous={x:g.x,y:g.y,dir:g.dir};
    x.moving=true;
    const sprites=Watch.sprites(x,g);
    await tween(170,t=>View3D.render(x.prepared,{...base,x:base.x+dx*t,y:base.y+dy*t},sprites,g.time,t<1));
    x.moving=false;
    if(X!==x||EF.game!==g)return;
    g.x=tx;g.y=ty;x.cam=camFor(g.x,g.y,g.dir);time(1);revealLocal();refresh(true);
    if(await defeatCheck())return;
    await arrive(previous);
  }
  function returnStep(state){
    if(!state||!X||X.map.overland)return;
    EF.game.x=state.x;EF.game.y=state.y;EF.game.dir=state.dir;
    X.cam=camFor(state.x,state.y,state.dir);refresh(true);
  }
  async function gate(){
    const g=EF.game, x=X, gateway=x.map.exit, m=EF.maps[gateway?.[0]];
    if(!m)return;
    const exit=await UI.ask('Leave '+x.map.name+'?',UI.el('p',{},'The gate opens onto '+m.name+'. The company can return to town from the regional map.'),
      [{label:'Stay',value:false,initial:true,safe:true},{label:'Leave town',value:true,primary:true}],{cancel:false,panel:'gate'});
    if(exit&&X===x){enter(...gateway,0);}
  }
  function bestThief(id){
    return EF.party().filter(c=>c.cls==='T'&&EF.able(c)).sort((a,b)=>Rules.skill(b,id)-Rules.skill(a,id))[0];
  }
  async function locked(x,y){
    const g=EF.game,r=X,m=r.map, point=keyAt(x,y);
    const thief=bestThief('ol'), strongest=EF.party().filter(EF.able).sort((a,b)=>Rules.stats(b).str-Rules.stats(a).str)[0];
    const pickKey=thief?'pick:'+g.map+':'+point+':'+thief.id+':'+thief.lvl:null;
    const mage=EF.party().find(c=>!Casting.reason(c,'knock','door'));
    const powers=[];
    for(const hero of EF.party())for(const [index,itemId] of hero.inv.entries()){
      const item=EF.item(itemId),power=Casting.itemPowers(item,'door').find(p=>p.id==='knock');
      if(power&&!Casting.reason(hero,'knock','door',{item}))powers.push({hero,index,itemId,power});
    }
    const choices=[];
    if(m.keyItem&&Campaign.hasItem(m.keyItem))choices.push({label:'Use '+EF.itemName(m.keyItem),value:'key',primary:true});
    if(thief)choices.push({label:g.flags[pickKey]?'Already tried this lock':'Pick lock · '+Rules.skill(thief,'ol')+'%',value:'pick',disabled:g.flags[pickKey]});
    if(strongest)choices.push({label:'Force door',value:'force'});
    if(mage)choices.push({label:'Cast Knock',value:'knock'});
    powers.forEach((p,index)=>choices.push({label:'Use '+EF.itemName(p.itemId)+' · '+p.hero.name,value:'power'+index}));
    choices.push({label:'Leave',value:null,initial:true,safe:true,act:'ok'});
    const action=await UI.ask('Locked Door',UI.el('p',{},m.lockText||'The door is locked. Picking or forcing it takes ten minutes.'),choices,{cancel:null,panel:'lock'});
    if(X!==r||!action)return;
    let open=false;
    if(action==='key'){open=Campaign.hasItem(m.keyItem);}
    if(action==='pick'){
      if(g.flags[pickKey])return;
      time(10);g.flags[pickKey]=true;
      const n=Dice.die(100),target=Rules.skill(thief,'ol');open=n<=target;
      UI.log(thief.name+' picks the lock: '+n+' vs '+target+'%.',open?'good':'secondary');
    }
    if(action==='force'){
      time(10);const n=Dice.die(20),target=EF.clamp(Rules.stats(strongest).str-5,2,19);
      open=n<=target;UI.log(strongest.name+' forces the door: '+n+' vs '+target+'.',open?'good':'secondary');
      if(!open&&m.wander&&Math.random()<.25){await wander('The door shudders. Something heard it.');return;}
    }
    if(action==='knock')open=Casting.world(mage,'knock',null,{scope:'door'}).ok;
    if(action.startsWith('power')){
      const p=powers[Number(action.slice(5))];
      if(p&&p.hero.inv[p.index]===p.itemId)open=Casting.world(p.hero,'knock',null,{scope:'door',itemIndex:p.index,power:p.power}).ok;
    }
    if(open){
      (g.mods[g.map] ||= {})[point]='D';rebuild();
      UI.log('The locked door is open.','good');await UI.message('Door Open','The way is clear. Step through to continue.');
    }else{refresh();await UI.message('Door Holds',action==='pick'?'The lock resists. This thief can try it again after training.':'The door does not open.');}
    await defeatCheck();
  }
  function neighbors(){
    const g=EF.game;
    return directions.map(([dx,dy])=>[g.x+dx,g.y+dy]);
  }
  function openSecret(x,y,g=EF.game){
    (g.mods[g.map] ||= {})[keyAt(x,y)]='D';
    UI.log('Found a concealed door.','good');
    Journal.note('Found a concealed door in '+X.map.name+'.','discovery');
  }
  function passiveSecret(){
    const g=EF.game, elves=EF.party().filter(c=>EF.able(c)&&['elf','halfelf'].includes(c.race));
    if(!elves.length)return false;
    for(const [x,y] of neighbors()){
      if(X.prepared.get(x,y)==='S'&&elves.some(()=>Dice.die(6)===1)){
        openSecret(x,y,g);rebuild();return true;
      }
    }
    return false;
  }
  async function search(){
    if(!X||X.busy||X.map.overland||scene||recovering||Combat.active)return;
    const g=EF.game,m=X.map, found=[], scout=bestThief('ft'), party=EF.party().filter(EF.able);
    X.busy=true;
    try{
      time(10);
      for(const [x,y] of neighbors()){
        const at=keyAt(x,y), trap=m.traps?.[at], flag='trap:'+g.map+':'+at;
        if(X.prepared.get(x,y)==='S'&&party.some(c=>Dice.die(6)<= (['elf','halfelf'].includes(c.race)?2:1))){
          openSecret(x,y,g);found.push('A hidden door has opened.');
        }
        if(trap&&g.flags[flag]!=='off'&&(g.flags[flag]==='found'||scout&&Dice.die(100)<=Rules.skill(scout,'ft')||party.some(c=>Dice.die(6)<=(c.race==='dwarf'?2:1)))){
          const disabled=scout&&Dice.die(100)<=Rules.skill(scout,'ft');
          g.flags[flag]=disabled?'off':'found';found.push(Rules.traps[trap]+(disabled?' disarmed.':' marked. The company can step around it.'));
        }
      }
      Watch.listening(X,g);rebuild();
      if(found.length)for(const text of found)UI.log(text,'good');
      else UI.log('The company searches the nearby floor and walls. Nothing turns up.','secondary');
      if(!await defeatCheck())await UI.message('Search',found.join(' ')||'Nothing unusual turns up in the nearby squares.');
    }finally{if(X)X.busy=false;}
  }
  function applyTrap(id,level){
    const heroes=EF.party().filter(EF.able), wide=['stones','rune','gas'].includes(id), front=heroes.slice(0,3);
    const targets=wide?heroes:['pit','spear'].includes(id)?front:heroes.length?[Dice.pick(heroes)]:[];
    const n=Math.max(1,Math.round(level/(wide?3:2)));
    if(!targets.length)return '';
    const results=[];
    for(const c of targets){
      const saved=wide&&Rules.save(c,id==='gas'?0:3,{magic:id==='rune'}).success;
      const amount=Dice.roll(n+'d6'), dealt=Rules.hurt(c,saved?Math.ceil(amount/2):amount);
      if(['dart','gas'].includes(id)&&!Rules.effects(c).noPoison&&!Rules.save(c,0).success)
        c.poison={at:EF.game.time+15+Dice.die(15),k:'hurt',dmg:'1d4',mod:0};
      results.push(c.name+' takes '+dealt+' damage'+(saved?' (saved)':'')+'.');
    }
    const text=Rules.traps[id]+' springs. '+results.join(' ');
    UI.log(text,'bad');refresh(true);return text;
  }
  async function floorTrap(x,y){
    const g=EF.game,m=X.map, point=keyAt(x,y), trap=m.traps?.[point], tag='trap:'+g.map+':'+point;
    if(!trap||g.flags[tag]==='off'||g.flags[tag]==='found')return false;
    const t=bestThief('ft');
    if(t&&Dice.die(100)<=Rules.skill(t,'ft')){
      const off=Dice.die(100)<=Rules.skill(t,'ft');g.flags[tag]=off?'off':'found';
      UI.log(t.name+(off?' disarms ':' spots and avoids ')+Rules.traps[trap].toLowerCase()+'.','good');refresh(true);return false;
    }
    g.flags[tag]='off';const text=applyTrap(trap,m.lvl||EF.modules[g.module].lvl);
    if(!await defeatCheck())await UI.message('Trap',text,{panel:'trap'});
    return true;
  }
  async function arrive(previous){
    const g=EF.game, x=X;passiveSecret();
    const ch=x.prepared.get(g.x,g.y), def=x.map;
    if(def.stairs?.[ch]){enter(...def.stairs[ch]);return;}
    if(await floorTrap(g.x,g.y)||X!==x)return;
    if(await groundPrompt()||X!==x)return;
    const band=Watch.survey(x,g);
    if(band){await Watch.challenge(band,x,{previous});if(X!==x||lost)return;refresh(true);return;}
    const event=def.ev?.[ch], tag=g.map+':'+ch;
    if(event&&!g.flags[tag]){
      if(event.t==='enc'&&!x.watch.suppressed.has(tag)){
        const group=x.watch.groups.find(b=>b.tag===tag);
        if(group){await Watch.challenge(group,x,{contact:true,previous});return;}
      }
      if(event.t==='chest'){await chest(event,tag);return;}
      if(event.t==='text'){
        g.flags[tag]=true;if(event.quest)deed(event.quest);
        const text=grant(event.gold,event.items,event.text);
        UI.log(event.text);if(event.items?.length||event.quest)autosave();
        await UI.message('Discovery',event.text+(text?' '+text:''));refresh(true);return;
      }
    }
    Watch.listening(x,g);
    if(def.wander&&Math.random()<def.wander.p)await wander();
  }
  function xpParty(amount){
    const p=EF.party().filter(c=>!c.dead);
    if(!p.length||!amount)return 0;
    const xp=Math.floor(amount/p.length);
    for(const c of p)Rules.earn(c,xp);
    return xp;
  }
  function grant(gold,items,label='',xp=true){
    const g=EF.game,n=Math.max(0,Dice.roll(gold||0));
    if(n)g.gold+=n;
    const carrier=EF.party().find(EF.able), list=items||[];
    if(carrier&&list.length)carrier.inv.push(...list);
    if(xp&&n)xpParty(n);
    const amount=n?n+' gp':'', contents=list.length&&carrier?list.map(EF.itemName).join(', ')+' taken by '+carrier.name:'';
    const text=[amount,contents].filter(Boolean).join(' · ');
    if(text)UI.log((label?label+' · ':'')+text+'.','good');
    return text?text+'.':'';
  }
  function deed(id){
    const g=EF.game,q=EF.quests[id];
    if(!q||g.flags['q:'+id])return;
    g.flags['q:'+id]=true;Journal.note('Accomplished '+q.name+'. '+q.goal,'deed');
    UI.log('Deed accomplished: '+q.name+'.','good');
  }
  async function chest(event,tag){
    const g=EF.game, x=X;
    const answer=await UI.ask('Treasure',UI.el('p',{},event.text),[
      {label:'Open',value:true,primary:true,act:'open-chest'},{label:'Leave',value:false,initial:true,safe:true,act:'ok'}
    ],{cancel:false,panel:'chest'});
    if(!answer||g.flags[tag]||X!==x)return;
    const guard=Watch.guard(x,event,g.x,g.y);
    if(guard){
      const result=await Watch.challenge(guard,x,{guard:true});
      if(result?.result!=='win'||X!==x)return;
    }
    let trapNote='';
    if(event.trap){
      const t=bestThief('ft');
      if(t&&Dice.die(100)<=Rules.skill(t,'ft')&&Dice.die(100)<=Rules.skill(t,'ft')){
        trapNote=t.name+' disarms the '+Rules.traps[event.trap].toLowerCase()+'. ';UI.log(trapNote,'good');
      }else trapNote=applyTrap(event.trap,x.map.lvl||1)+' ';
      if(await defeatCheck())return;
    }
    g.flags[tag]=true;if(event.quest)deed(event.quest);
    const loot=grant(event.gold,event.items,'Chest opened');
    refresh(true);autosave();
    await UI.message('Chest Opened',trapNote+(loot||'The chest is empty.'));
  }
  function ground(g=EF.game){return g&&g.ground[g.map]?.[keyAt(g.x,g.y)];}
  function drop(id){
    const g=EF.game,k=keyAt(g.x,g.y);
    ((g.ground[g.map] ||= {})[k] ||= []).push(id);
    refresh(true);
  }
  function cleanupGround(){
    const g=EF.game,k=keyAt(g.x,g.y);
    if(g.ground[g.map]?.[k]?.length===0)delete g.ground[g.map][k];
    if(g.ground[g.map]&&Object.keys(g.ground[g.map]).length===0)delete g.ground[g.map];
    refresh(true);
  }
  async function groundPrompt(){
    const g=EF.game, list=ground(g);if(!list?.length)return false;
    const answer=await UI.ask('Gear on the Ground',UI.el('p',{},list.map(EF.itemName).join(', ')),[
      {label:'Take everything',value:true,primary:true,disabled:!EF.party(g).some(EF.able)},
      {label:'Leave',value:false,initial:true,safe:true,act:'ok'}
    ],{cancel:false,panel:'ground'});
    if(answer&&g===EF.game){
      const carrier=EF.party(g).find(EF.able);
      if(carrier){carrier.inv.push(...list.splice(0));cleanupGround();UI.log(carrier.name+' retrieves the gear.','good');}
    }
    return true;
  }
  async function visit(){if(X?.map.overland&&!Combat.active&&!UI.active()&&!scene&&!recovering&&!lost)await Over.visit();}
  function time(minutes){
    const g=EF.game;if(!g)return;
    g.time+=Math.max(0,Math.round(minutes));
    for(const c of g.roster){
      if(c.dead)continue;
      if(c.fx.strength&&c.fx.strength<=g.time)delete c.fx.strength;
      if(typeof c.fx.paralyze==='number'&&c.fx.paralyze<=g.time)delete c.fx.paralyze;
      for(const [key,expiry] of Object.entries(c.fx.until||{}))if(expiry<=g.time)delete c.fx.until[key];
      if(!c.poison||c.poison.at>g.time)continue;
      const venom=c.poison;c.poison=null;
      if(venom.k==='die'){c.hp=-10;c.dead=true;UI.log(c.name+' dies as the venom takes hold.','bad');}
      else if(venom.k==='para'){c.fx.paralyze=g.time+Math.max(5,Dice.roll(venom.dmg));UI.log(c.name+' is paralyzed by venom.','bad');}
      else{
        const amount=Rules.hurt(c,Dice.roll(venom.dmg));
        UI.log('Delayed venom deals '+amount+' damage to '+c.name+'.','bad');
      }
    }
  }
  async function fallen(){
    if(lost||!EF.game)return;
    lost=true;cancelInput();UI.clear();visibleView();
    const g=EF.game,m=EF.modules[g.module], stored=records()[0];
    const go=await UI.ask('The Company Has Fallen',UI.el('p',{},m.lose),[
      {label:'Load Game',value:'load',disabled:!stored,primary:true},{label:'Return to Title',value:'title'}
    ],{panel:'defeat',scene:true});
    if(EF.game!==g)return;
    if(go==='load'){
      const d=slots('load');await d.promise;
      if(EF.game===g){lost=false;await fallen();}
    }else if(go==='title')title();
  }
  async function defeatCheck(){
    if(EF.game&&!EF.party().some(EF.able)&&!Combat.active){await fallen();return true;}
    return false;
  }
  function wildernessScene(spec,roster){
    const g=EF.game, w=15,h=14,map=World.grid(w,h,',');
    World.rect(map,0,0,w,1,'#');World.rect(map,0,h-1,w,1,'#');World.rect(map,0,0,1,h,'#');World.rect(map,w-1,0,1,h,'#');
    if(spec.terrain==='road')for(let y=1;y<h-1;y++)World.rect(map,6,y,3,1,'.');
    if(spec.terrain==='forest'||spec.terrain==='swamp')for(const [x,y] of [[3,2],[3,6],[4,8],[2,9],[10,5],[11,8],[12,10],[2,4]])map[y][x]='T';
    if(spec.terrain==='hills')for(const [x,y] of [[3,2],[11,2],[11,5],[3,8]])map[y][x]='T';
    const def={name:X.map.name,outdoor:true,wall:'stone',floor:'dirt',grid:World.lines(map)}, prepared=View3D.prepare(def);
    const cam=camFor(7,10,0);
    const ready=Watch.formation(roster.map(s=>({...s})),prepared,7.5,7.05,{party:cam,facing:[0,-1],limit:5});
    return {prepared,cam,sprites:ready};
  }
  function localScene(spec,roster){
    const g=EF.game,x=X,prepared=x.prepared,cam={...x.cam};
    let sprites=Watch.sprites(x,g);
    if(spec.where){
      const x0=spec.where.x+.5,y0=spec.where.y+.5;
      const angle=Math.atan2(y0-cam.y,x0-cam.x);
      if(Math.abs(trimAngle(angle-cam.angle))>.62)cam.angle=angle;
    }else{
      const [dx,dy]=directions[g.dir];
      let tx=g.x,ty=g.y;
      for(let i=0;i<3;i++){
        if(View3D.blocked(prepared.get(tx+dx,ty+dy))||prepared.get(tx+dx,ty+dy)==='D')break;
        tx+=dx;ty+=dy;
      }
      if(tx===g.x&&ty===g.y){
        const space=directions.find(([dx,dy])=>!View3D.blocked(prepared.get(g.x+dx,g.y+dy)));
        if(space){[tx,ty]=[g.x+space[0],g.y+space[1]];cam.angle=Math.atan2(space[1],space[0]);}
      }
      const placed=Watch.formation(roster.map(s=>({...s})),prepared,tx+.5,ty+.5,{party:cam,limit:6,facing:[Math.cos(cam.angle),Math.sin(cam.angle)],occupied:sprites.filter(s=>s.fig)});
      sprites=sprites.concat(placed);
    }
    return {prepared,cam,sprites};
  }
  async function encounter(spec){
    if(!EF.game||Combat.active||scene||lost)return null;
    const g=EF.game, run=token, runtime=X;
    const roster=spec.roster||Watch.rollGroup(spec.mons);
    if(!roster.length)return null;
    cancelInput();
    scene=X.map.overland?wildernessScene(spec,roster):localScene(spec,roster);
    const portrait=window.innerWidth<=560&&window.innerHeight>window.innerWidth;
    if(portrait)scene.cam.pitch=-.085;
    const camera=scene.cam, dx=Math.cos(camera.angle),dy=Math.sin(camera.angle);
    const participants=new Set(roster.map(member=>member.fig));
    let lens=1.04;
    for(const member of scene.sprites){
      if(!participants.has(member.fig))continue;
      const depth=((member.x-camera.x)*dx+(member.y-camera.y)*dy)*10;
      if(depth<1.2)continue;
      const extent=Math.max(5.5,member.fig.tall+(member.fig.hover||0)-5.5);
      lens=Math.min(lens,.41*depth/extent);
    }
    camera.lens=Math.max(.46,lens);
    const fresh=Bestiary.see(roster);
    UI.$('stage-title').textContent=X.map.name+' · Encounter';
    refresh(true);
    const name=roster.length===1?EF.monsters[roster[0].id].name:'Encounter';
    const blood=spec.surprise==='pc'?'The company is surprised.':spec.surprise==='foe'?'The band is unaware. The company can act first.':'Both sides can act in the first round.';
    const options=[{label:spec.unaware||spec.surprise==='foe'?'Attack first':'Fight',value:'fight',primary:true,icon:'sword',act:'fight'}];
    if(spec.creep)options.push({label:'Creep up',value:'creep',icon:'hide'});
    if(spec.evade)options.push({label:spec.surprise==='foe'?'Slip away':'Evade',value:'evade',icon:'flee',act:'evade'});
    if(spec.parley)options.push({label:'Parley',value:'parley'});
    if(spec.back)options.push({label:'Back away',value:'back'});
    if(spec.unaware)options.push({label:'Hold still',value:'hold'});
    if(spec.withdraw)options.push({label:'Withdraw',value:'hold'});
    const answer=await UI.ask(name,UI.el('div',{class:'v-stack'},UI.el('p',{},spec.text||'You encounter a hostile group.'),
      UI.el('p',{class:'secondary small-text'},blood),Bestiary.cards(roster,fresh)),options,{panel:'encounter',scene:true});
    if(run!==token||EF.game!==g||X!==runtime)return null;
    if(!answer){scene=null;refresh(true);return null;}
    let avoid=false, hiddenThief=false, surprise=spec.surprise;
    if(answer==='back'){spec.back?.();avoid=true;}
    if(answer==='hold')avoid=true;
    if(answer==='evade')avoid=Boolean(spec.evade?.());
    if(answer==='parley')avoid=Boolean(await spec.parley?.());
    if(answer==='creep'){
      const attempt=spec.creep();hiddenThief=attempt.hidden;
      if(!attempt.quiet)surprise=undefined;
    }
    if(run!==token||EF.game!==g)return null;
    if(avoid){scene=null;refresh(true);await defeatCheck();return {result:'avoid'};}
    Bestiary.see(roster,true);scene=null;
    const room=spec.where&&runtime.map.rooms?.find(r=>spec.where.x>=r.x&&spec.where.x<r.x+r.w&&spec.where.y>=r.y&&spec.where.y<r.y+r.h);
    const result=await Combat.start({...spec,roster,surprise,hiddenThief,dressing:room?.prop});
    if(run!==token||EF.game!==g)return null;
    if(result.result==='win'){
      if(result.stabilized.length)UI.log('Automatically bandaged '+result.stabilized.join(', ')+' at 0 HP.','good');
      const xp=xpParty(result.xp), loot=grant(result.gold,result.items,'Victory',false);
      spec.onWin?.();
      battleView(false);
      if(spec.checkpoint||result.items.length)autosave();
      const learners=EF.party().filter(c=>!c.dead&&c.xp>=Rules.levels(c,c.lvl+1)).map(c=>c.name);
      const outcome=UI.el('div',{class:'v-stack'},UI.el('p',{},'The company wins. '+loot+' '+xp+' XP before modifiers for each surviving marcher.'),
        result.stabilized.length>0&&UI.el('p',{class:'good'},'Bandaged at 0 HP: '+result.stabilized.join(', ')+'.'),
        learners.length>0&&UI.el('p',{class:'good'},'Ready to train: '+learners.join(', ')+'.'));
      await UI.message('Victory',outcome,{panel:'victory'});
    }else if(result.result==='fled'){
      if(spec.retreat){
        g.x=spec.retreat.x;g.y=spec.retreat.y;g.dir=spec.retreat.dir;
        X.cam=camFor(g.x,g.y,g.dir);
        if(X.map.overland)Over.reveal(g,X.map);else revealLocal();
      }
      battleView(false);UI.log('The survivors return to their prior position.','secondary');
      await UI.message('The Company Retreats',result.left.length?'Left behind: '+result.left.join(', ')+'.':'The survivors withdraw to their prior position.',{panel:'flight'});
    }else {battleView(false);await fallen();}
    return result;
  }
  function wander(text){
    const table=X.map.wander?.table||[];
    const e=Dice.weighted(table);
    if(!e)return null;
    return encounter({...e,text:text||'Footsteps draw nearer. A wandering band comes into the passage.',arena:X.map.arena});
  }
  function restingReason(g,inn){
    if(!EF.party(g).some(EF.able))return 'At least one marcher must be able to keep watch.';
    if(inn&&g.gold<g.party.length)return 'The company cannot afford beds for the night.';
    return '';
  }
  function wounded(g){return EF.party(g).filter(c=>!c.dead&&c.hp<c.maxhp);}
  function rest(inn=false,titleText,shelter=false){
    const g=EF.game, x=X;
    if(!g||!x||UI.active()||Combat.active||scene||recovering||x.moving)return;
    if(!inn&&x.map.safe&&!shelter){
      UI.message('Rest in Town','Use '+Campaign.serviceName('inn')+' to rest, recruit or reorganize the company.',{panel:'rest'});return;
    }
    const cost=inn?g.party.length:0, safe=inn||shelter||x.map.overland&&Over.campSafe(x.map,g);
    const danger=safe?'No interruption is expected here.':x.map.overland?'Hostile groups may interrupt the camp.':
      x.map.wander?'There is a 35% chance of a wandering encounter.':'No wandering groups have been reported here.';
    const unavailable=restingReason(g,inn);
    UI.ask(titleText||(inn?'The Inn':'Make Camp'),UI.el('div',{class:'v-stack'},UI.el('p',{},inn?'Beds cost '+cost+' gp for the company, until 07:00 tomorrow.':'Field rest takes eight hours and costs no gold.'),
      UI.el('p',{},danger),UI.el('p',{class:'secondary'},'Rest once recovers '+(inn?3:1)+' HP per living marcher and refreshes daily powers and chosen spells. Rest until healed uses ready healing spells before each attempt.'),
      unavailable&&UI.el('p',{class:'bad'},unavailable)),
      [{label:'Cancel',value:null,initial:true,safe:true},{label:'Rest once',value:'once',act:'rest-once',disabled:Boolean(unavailable)},
        {label:'Rest until healed',value:'until',act:'rest-until',primary:true,disabled:Boolean(unavailable)||!wounded(g).length,reason:'The company needs living wounded and a legal place to rest.'}],
      {cancel:null,panel:'rest'}).then(choice=>{
        if(choice&&EF.game===g&&X===x&&!recovering)return recover(choice,inn,safe);
      });
  }
  async function recover(mode,inn,safe){
    const g=EF.game, x=X, context=token, max=mode==='once'?1:inn?60:14;
    const readyCures=['heal','curecritical','cureserious','curelight'];
    let rests=0, spending=0, casts=0, healed=0, elapsed=0, why='';
    recovering=true;cancelInput();
    const natural=(c,amount)=>{healed+=Rules.heal(c,amount);};
    try{
      for(let attempt=0;attempt<max;attempt++){
        why=restingReason(g,inn);
        if(why)break;
        if(mode==='until'){
          const refused=new Set();
          for(;;){
            const person=wounded(g).sort((a,b)=>(b.maxhp-Math.max(0,b.hp))-(a.maxhp-Math.max(0,a.hp)))[0];
            if(!person)break;
            const caster=EF.party(g).filter(EF.able).find(c=>readyCures.some(id=>!refused.has(c.id+id)&&!Casting.reason(c,id,'sheet')));
            if(!caster)break;
            const id=readyCures.find(id=>!refused.has(caster.id+id)&&!Casting.reason(caster,id,'sheet'));
            const result=Casting.world(caster,id,person);
            if(result.ok){casts++;healed+=result.healed||0;}
            else refused.add(caster.id+id);
          }
        }
        const risk=safe?0:x.map.overland?Over.campRisk(x.map,g):(x.map.wander?.table?.length ? .35 : 0);
        if(risk>0&&Math.random()<risk){
          why='A hostile encounter interrupted the attempt.';
          if(x.map.overland)await Over.encounter(true);else await wander('The watch sounds the alarm. The company has not completed its rest.');
          break;
        }
        const before=g.time, cost=inn?g.party.length:0;
        const minutes=inn?Math.floor(g.time/1440)*1440+1440+420-g.time:480;
        g.gold-=cost;spending+=cost;
        time(minutes);
        elapsed+=g.time-before;rests++;
        g.march=0;
        for(const c of EF.party(g)){
          if(c.dead)continue;
          natural(c,inn?3:1+(Rules.effects(c).regen?10:0));
          const {paralyze,blind}=c.fx;
          c.fx={...(paralyze?{paralyze}:{}),...(blind?{blind}:{})};
          c.layUsed=false;Rules.ready(c);
        }
        if(x.map.overland)Over.reveal(g,x.map);
        autosave();
        if(!wounded(g).length){why='The living company is fully healed.';break;}
        if(mode==='once'){why='The company completed one rest.';break;}
        if(!EF.party(g).some(EF.able)){why='No able marcher can keep watch.';break;}
        if(attempt===max-1)why='Reached the '+max+'-rest limit.';
      }
      if(context!==token||EF.game!==g||lost)return;
      refresh(true);
      if(await defeatCheck())return;
      const summary=rests+' completed '+(inn?'night':'rest')+(rests===1?'':'s')+' · '+(elapsed/60).toFixed(elapsed%60===0?0:1)+' h · '+spending+' gp · '+casts+' cure'+(casts===1?'':'s')+' cast · '+healed+' HP recovered.';
      UI.log(summary+' '+why,rests?'good':'secondary');
      await UI.message('Recovery',summary+' '+why,{panel:'rest-result'});
    }finally{recovering=false;}
  }
  function quit(){
    UI.confirm('Quit to Title?','Leave this journey and discard changes made since the last save?','Quit to Title','quit').then(go=>{if(go)title();});
  }
  function menu(){
    const g=EF.game;
    if(!g||Combat.active||scene||X.moving||lost)return;
    const resume=UI.btn('Resume',()=>UI.active().close(null),{primary:true,icon:'play',act:'resume',id:'menu-resume'});
    const destination=fn=>()=>{UI.active().close(null,false);fn();};
    let pad;
    const list=[
      resume,
      UI.btn('Map',destination(()=>Survey.open()),{icon:'map'}),
      UI.btn('Journal',destination(()=>Journal.open()),{icon:'journal'}),
      UI.btn('Bestiary',destination(()=>Bestiary.open()),{icon:'bestiary'}),
      pad=UI.btn('Touch Controls · '+NavPad.mode(),()=>{pad.querySelector('span').textContent='Touch Controls · '+NavPad.cycle();},{icon:'right',act:'touch-mode'}),
      UI.btn('Save',destination(()=>slots('save')),{icon:'file',act:'save'}),
      UI.btn('Load',destination(()=>slots('load')),{icon:'library',act:'load',disabled:!records(true).length}),
      ...(X.map.safe?[UI.btn('Campaign',destination(()=>Campaign.travelMenu()),{icon:'tower',act:'campaign-travel'})]:[]),
      UI.btn('Export',destination(()=>Library.exports()),{icon:'download',act:'export'}),
      UI.btn('How to Play',destination(()=>UI.help()),{icon:'help'}),
      UI.btn('Quit to Title',destination(quit),{icon:'flee',act:'quit'})
    ];
    const dialog=UI.modal({title:'Menu',panel:'menu',cancel:null,initial:'#menu-resume',
      body:[UI.el('p',{class:'secondary',style:{'margin-bottom':'.75rem'}},X.map.name+' · '+EF.stamp(g.time)),
        UI.el('div',{class:'menu-grid'},list)]});
    dialog.default=resume;
  }
  function handleKey(e){
    if(e.defaultPrevented)return;
    const key=e.key.toLowerCase();
    if(e.isComposing||e.metaKey||e.ctrlKey||e.altKey)return;
    if(UI.active()){
      if(e.repeat&&['enter',' '].includes(key)&&e.target.closest?.('button,a[href]')){e.preventDefault();return;}
      UI.keyModal(e);return;
    }
    if(UI.screen!=='game'||!EF.game||lost)return;
    if(e.target.closest?.('input,select,textarea,[contenteditable="true"]'))return;
    if(e.target.closest?.('button,a[href]')&&['enter',' '].includes(key)){
      if(e.repeat)e.preventDefault();
      return;
    }
    if(Combat.active){
      if(Combat.keys(e,key))e.preventDefault();
      return;
    }
    if(scene||recovering)return;
    if(/^[1-6]$/.test(key)){
      if(!e.repeat&&X&&!X.moving){
        const id=EF.game.party[Number(key)-1];
        if(id)UI.sheet(EF.game,id);
      }
      e.preventDefault();return;
    }
    const command=latestCommands.find(c=>c.keys.includes(key));
    if(!command)return;
    if(command.move){
      if(!e.repeat&&!held.has(key)){
        const entry={id:command.id};
        held.set(key,entry);move(entry.id);
        entry.timeout=setTimeout(()=>{
          if(held.get(key)!==entry)return;
          move(entry.id);
          entry.repeat=setInterval(()=>{if(held.get(key)===entry)move(entry.id);},60);
        },220);
      }
    }else if(!X?.moving)UI.keyCommand(key,e,latestCommands);
    e.preventDefault();
  }
  function keyUp(e){
    const key=e.key.toLowerCase(), record=held.get(key);
    if(!record)return;
    clearTimeout(record.timeout);clearInterval(record.repeat);held.delete(key);release(record.id);
  }
  function resize(){
    clearTimeout(resizeTimer);
    resizeTimer=setTimeout(()=>{
      if(UI.screen==='title')View3D.titleArt(UI.$('cover-art'));
      if(UI.screen==='game'){
        cancelInput();if(Combat.active)Combat.resize();else refresh(true);
      }
    },60);
  }
  function init(){
    for(const data of EF.built)Exchange.installCampaign(data,true);
    Library.init();
    View3D.init(UI.$('view3d'));Over.init(UI.$('overCanvas'));
    Combat.init(UI.$('combatCanvas'));Survey.init(UI.$('minimap'));UI.drawerInit();NavPad.init(UI.$('navpads'));
    UI.$('party-toggle').addEventListener('click',()=>UI.toggleParty());
    UI.$('hud-menu').replaceChildren(UI.icon('menu'));UI.$('hud-menu').addEventListener('click',menu);
    for(const name of ['blur','pagehide'])window.addEventListener(name,cancelInput);
    document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelInput();animation?.end();}});
    document.addEventListener('keydown',handleKey);document.addEventListener('keyup',keyUp);
    window.addEventListener('resize',resize,{passive:true});window.visualViewport?.addEventListener('resize',resize,{passive:true});
    if(typeof ResizeObserver==='function')new ResizeObserver(()=>{
      if(UI.screen==='game'&&!X?.moving)resize();
    }).observe(UI.$('stage'));
    const r=Dice.seed(19618);
    for(let i=0;i<25;i++)UI.$('embers').append(UI.el('i',{style:{'--x':(18+r()*79)+'%','--y':(5+r()*58)+'%','--s':(1.3+r()*2.6)+'px',
      '--t':(5+r()*12)+'s','--d':(-r()*16)+'s'}}));
    title();
  }
  return {init,title,begin,enter,refresh,move,visit,release,cancelInput,tween,exploration,showingScene,battleView,encounter,returnStep,time,
    drop,cleanupGround,groundPrompt,grant,deed,rest,records,attachMeta,slots,chooseImportSlot,loadRaw,autosave,state,defeatCheck};
})();
EF.Game=Game;
window.Emberfall={
  formatVersion:1,
  state:Game.state,
  inspect(text){const {ok,kind,errors,notes,summary}=Exchange.check(text);return {ok,kind,errors,notes,summary};},
  importText:Library.importText,
  exportHeroes(ids){return Exchange.exportHeroes(ids,EF.game||EF.assembly||Library.waiting());},
  exportCampaign(id){const pack=EF.packs.get(id)||EF.retired.get(id);return pack?EF.copy(pack.source):null;},
  exportSave(slot){
    if(Combat.active)return null;
    if(slot===undefined)return Exchange.exportSave(EF.game);
    const record=Game.records(true).find(r=>r.slot===String(slot));
    return record?.game?Exchange.exportSave(record.game):null;
  },
  campaigns(){return Array.from(EF.packs.values(),({id,title,builtIn,print})=>({id,title,builtIn,print}));}
};
document.addEventListener('DOMContentLoaded',Game.init,{once:true});
