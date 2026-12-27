'use strict';
const Campaign = (() => {
  let choice={pack:'emberwild-saga',id:'thornwick',from:null,source:'',scroll:0};
  const levelBand=['Easy','Standard','Hard','Deadly'];
  const preferred=['magicmissile','sleep','mirror','strength','fireball','lightning','stoneskin','conecold','chain','delayed','incendiary','meteor'];
  const services={inn:'Inn',tavern:'Tavern',armory:'Armory',store:'General Store',apothecary:'Apothecary',temple:'Temple',hall:'Hall',training:'Training Hall'};
  function counts(mod){
    const result={areas:mod.maps.length,battles:0,chests:0,sites:0,commissions:mod.quests.length+mod.side.length};
    for(const id of mod.maps){
      const m=EF.maps[id];
      if(!m)continue;
      result.sites+=Object.keys(m.sites||{}).length;
      for(const e of Object.values(m.ev||{})){
        if(e.t==='enc')result.battles++;
        if(e.t==='chest')result.chests++;
      }
    }
    return result;
  }
  function average(g=EF.game){
    const company=EF.party(g).filter(c=>!c.dead);
    return company.length?company.reduce((sum,c)=>sum+c.lvl,0)/company.length:0;
  }
  function baseState(id){
    const m=EF.modules[id], hub=EF.maps[m.hub];
    return {version:3,module:id,done:[],won:false,roster:[],party:[],gold:m.gold,map:m.hub,x:hub.start.x,y:hub.start.y,
      dir:0,time:480,march:0,flags:{},mods:{},seen:{},quests:{},ground:{},journal:[],bestiary:{},rumors:{},defs:{items:{}},
      packs:{[m.pack]:EF.packs.get(m.pack)?.print},meta:null};
  }
  function trainTo(c,level){
    let raised=false;
    while(!c.dead&&c.lvl<level&&Rules.advance(c)){
      if(c.cls==='M'){
        const possible=Rules.learnChoices(c).sort((a,b)=>EF.spells[b].lvl-EF.spells[a].lvl);
        const spell=preferred.slice().reverse().find(id=>possible.includes(id))||possible[0];
        if(spell)c.book.push(spell);
      }
      raised=true;
    }
    if(raised)Rules.ready(c);
    return raised;
  }
  function readyForTravel(c){
    if(c.dead)return;
    c.hp=c.maxhp;c.fx={};c.poison=null;c.layUsed=false;delete c.stable;Rules.ready(c);
  }
  function create(id,source){
    const g=baseState(id), mod=EF.modules[id];
    if(source){
      for(const key of ['roster','party','gold','time','done','flags','quests','mods','seen','defs','packs'])if(source[key]!==undefined)g[key]=EF.copy(source[key]);
      g.packs[mod.pack]=EF.packs.get(mod.pack)?.print;
      g.won=g.done.includes(id);
      for(const c of g.roster){trainTo(c,mod.lvl);readyForTravel(c);}
      return g;
    }
    const queued=EF.Library?.waiting();
    if(queued){
      g.defs.items=EF.copy(queued.defs.items);
      g.roster.push(...EF.copy(queued.roster));
      for(const h of g.roster)trainTo(h,mod.lvl);
    }
    for(const base of EF.pregens){
      const c=Rules.make(base);
      trainTo(c,mod.lvl);
      Adventures.applyKit(c,mod.lvl);
      readyForTravel(c);g.roster.push(c);
    }
    return g;
  }
  function recruit(g,record){
    const c=Rules.make(record), mod=EF.modules[g.module];
    let cash=10*Dice.roll(Rules.classes[c.cls].gold);
    trainTo(c,mod.lvl);
    cash+=Adventures.applyKit(c,mod.lvl);
    readyForTravel(c);g.gold+=cash;g.roster.push(c);
    UI.announce(c.name+' joins the roster and contributes '+cash+' gp.');
    return c;
  }
  function card(m,selected,select,done,current){
    const n=counts(m);
    const symbols=['camp','tower','mountain','raven'];
    const b=UI.btn('',select,{class:'module-card',pressed:selected,focus:'module-'+m.id});
    b.dataset.module=m.id;
    b.replaceChildren(UI.el('i',{class:'card-mark','aria-hidden':true},UI.icon(symbols[m.diff-1])),
      UI.el('div',{class:'card-top'},m.code,UI.el('span',{class:'small-diamond','aria-hidden':true}), 'Levels '+m.levels.join('–'),
        current&&UI.el('span',{class:'chip status'},'Current'),done&&UI.el('span',{class:'chip status'},'Completed')),
      UI.el('h2',{},m.name),
      UI.el('div',{class:'card-meta'},levelBand[m.diff-1],UI.el('span',{class:'difficulty','aria-hidden':true},Array.from({length:4},(_,i)=>UI.el('i',{class:i<m.diff?'full':''}))),
        UI.el('i',{class:'small-diamond','aria-hidden':true}),m.size,UI.el('i',{class:'small-diamond','aria-hidden':true}),m.length),
      UI.el('p',{class:'blurb'},m.blurb),
      UI.el('div',{class:'card-count'},[
        n.areas+' areas',n.battles+' battles',n.chests+' chests',n.sites+' sites',n.commissions+' commissions'
      ].map(text=>UI.el('span',{},text))));
    return b;
  }
  function chooser(reset=false){
    if(reset)choice={pack:'emberwild-saga',id:'thornwick',from:null,source:'',scroll:0};
    if(!EF.packs.has(choice.pack))choice.pack='emberwild-saga';
    UI.display('campaign');
    updateChooser();
  }
  function updateChooser(){
    const pack=EF.packs.get(choice.pack)||EF.packs.get('emberwild-saga');
    if(!pack.order.includes(choice.id))choice.id=pack.order[0];
    const chosen=EF.modules[choice.id], source=choice.from;
    const tabs=UI.$('campaign-tabs');
    const oldScroll=tabs.scrollLeft, scroller=tabs.closest('.archive-body'), sc=scroller.scrollTop;
    UI.$('campaign-top').replaceChildren(UI.btn('Back',()=>{EF.assembly=null;EF.Game.title();},{icon:'back',act:'back'}));
    tabs.replaceChildren(...Array.from(EF.packs.values(),p=>{
      const tab=UI.btn(p.title+(p.builtIn?'':' · Imported'),()=>{choice.pack=p.id;choice.id=p.order[0];updateChooser();},{pressed:p===pack,focus:'campaign-'+p.id});
      tab.dataset.campaign=p.id;
      tab.setAttribute('aria-selected',String(p===pack));
      return tab;
    }),UI.btn('Import campaign',()=>EF.Library.pick('campaign'),{icon:'upload',act:'import-campaign'}));
    tabs.scrollLeft=oldScroll;
    UI.$('campaign-caption').replaceChildren(UI.el('p',{},pack.source.blurb||pack.title,
      !pack.builtIn&&UI.el('span',{class:'chip'},'Imported · '+(pack.source.author||'Unknown author'))),
      UI.el('div',{class:'actions'},UI.btn('Export',()=>EF.Library.offer(EF.copy(pack.source),pack.id),{icon:'download',act:'export-campaign',small:true}),
        !pack.builtIn&&UI.btn('Remove',()=>EF.Library.remove(pack.id),{class:'danger',small:true})));
    const done=new Set(source?.done||EF.Game.records().flatMap(r=>r.game.done||[]));
    UI.$('campaign-cards').dataset.layout=pack.order.length===4?'four':'list';
    UI.$('campaign-cards').replaceChildren(...pack.order.map(id=>card(EF.modules[id],id===choice.id,()=>{choice.id=id;updateChooser();},done.has(id),false)));
    UI.$('campaign-footer').replaceChildren(UI.el('div',{class:'actions'},UI.btn('New Company',()=>{choice.from=null;choice.source='';updateChooser();},{pressed:!source,small:true}),
      UI.btn('Bring from Save',()=>EF.Game.slots('bring',(g,slot)=>{choice.from=g;choice.source=slot;updateChooser();}),{small:true,disabled:!EF.Game.records().length,act:'bring'}),
      UI.btn('Bring Heroes',()=>EF.Library.pick('heroes','next'),{icon:'upload',small:true}),
      UI.el('span',{class:'secondary small-text'},source?'Company from '+choice.source+' · '+source.party.length+' marchers':
        EF.Library.waiting()?.roster.length?EF.Library.waiting().roster.length+' imported heroes ready in the roster':'Start at level '+chosen.lvl+' · '+chosen.gold+' gp')),
      UI.btn('Assemble the Company',()=>{EF.assembly=create(choice.id,choice.from);assembly();},{icon:'chevron',primary:true,act:'assemble'}));
    scroller.scrollTop=sc;
  }
  function assembly(){
    const g=EF.assembly, m=EF.modules[g.module];
    UI.display('assembly');
    UI.$('assembly-kicker').textContent=m.code+' · '+m.name;
    function render(){
      UI.addRoster(g,UI.$('assembly-roster'),render);
      UI.$('assembly-top').replaceChildren(UI.btn('Back',()=>chooser(),{icon:'back'}),
        UI.btn('Create Hero',()=>UI.createHero(g,render),{icon:'plus',act:'create-hero'}),
        UI.btn('Import Heroes',()=>EF.Library.pick('heroes','assembly'),{icon:'upload',act:'import-heroes'}));
      UI.$('assembly-footer').replaceChildren(UI.el('strong',{class:'gold'},g.gold+' gp pooled'),
        UI.btn('Begin Adventure',()=>{if(!EF.party(g).some(EF.able))return;EF.Game.begin(g);},{primary:true,icon:'play',act:'begin',disabled:!EF.party(g).some(EF.able)}));
    }
    render();
  }
  function hasItem(id,g=EF.game){return EF.party(g).some(c=>c.inv.includes(id)||Object.values(c.eq).includes(id));}
  function removeItem(id,g=EF.game){
    for(const c of EF.party(g)){
      const i=c.inv.indexOf(id);
      if(i!==-1){c.inv.splice(i,1);return true;}
      const slot=Object.keys(c.eq).find(s=>c.eq[s]===id);
      if(slot){delete c.eq[slot];return true;}
    }
    return false;
  }
  function serviceName(id,m=EF.modules[EF.game?.module]){return m?.names?.[id]||services[id]||UI.titleCase(id);}
  function stockFor(type,m=EF.modules[EF.game.module]){
    if(m.shops?.[type])return m.shops[type];
    return Array.from(EF.core).filter(id=>{
      const item=EF.items[id], arms='wras'.includes(item.t);
      if(type==='apothecary')return item.t==='p';
      if(type==='armory')return arms&&item.price<=200;
      return type==='store'&&(arms||item.t==='p')&&item.price<=100;
    });
  }
  function deedDone(id,g=EF.game){
    const item=EF.quests[id]?.needItem;
    return Boolean(g.flags['q:'+id]||(item&&hasItem(item,g)));
  }
  function reportable(id){
    const q=EF.quests[id],g=EF.game;
    if(!q||g.quests[id]!=='active')return false;
    return q.needItem?hasItem(q.needItem):Boolean(g.flags['q:'+id]);
  }
  function accept(id){
    const g=EF.game,q=EF.quests[id];
    if(!q||g.quests[id])return;
    g.quests[id]='active';EF.Journal.note('Accepted '+q.name+'. '+q.goal);
    if(q.reveal)EF.Over.revealSite(...q.reveal);
    UI.log('Commission accepted: '+q.name+'.','good');
  }
  async function hall(){
    const g=EF.game, m=EF.modules[g.module], reports=[];
    const ordered=[...m.side,...m.quests];
    let completed=false;
    for(const id of ordered){
      if(!reportable(id))continue;
      const q=EF.quests[id];
      if(q.needItem&&!removeItem(q.needItem))continue;
      g.quests[id]='done';g.flags['q:'+id]=true;g.gold+=q.gold;
      const xp=Math.max(5,5*Math.round(q.xp*.25/5));
      EF.party(g).forEach(c=>Rules.earn(c,xp));
      reports.push({q,xp});
      EF.Journal.note('Reported '+q.name+'. Earned '+q.gold+' gp and '+xp+' XP per surviving marcher.');
      UI.log(q.name+' reported · '+q.gold+' gp and '+xp+' XP each.','good');
      if(id===m.final){completed=true;g.won=true;if(!g.done.includes(g.module))g.done.push(g.module);EF.Journal.note('Completed '+m.name+'.');}
    }
    const offered=[];
    const current=m.quests.find(id=>g.quests[id]!=='done');
    if(current&&!g.quests[current]){accept(current);offered.push(current);}
    for(const id of m.side)if(!g.quests[id]){accept(id);offered.push(id);}
    if(reports.length||offered.length)EF.Game.autosave();
    EF.Game.refresh(true);
    const cards=UI.el('div',{class:'v-stack'},reports.map(({q,xp})=>UI.el('article',{class:'quest-card'},
      UI.el('span',{class:'chip status'},'Reported'),UI.el('h3',{},q.name),UI.el('blockquote',{},q.done),UI.el('p',{class:'good'},q.gold+' gp · '+xp+' XP each'))),
      offered.map(id=>{
        const q=EF.quests[id];
        return UI.el('article',{class:'quest-card'},UI.el('span',{class:'chip'},q.side?'Side commission':'Main commission'),UI.el('h3',{},q.name),
          UI.el('blockquote',{},q.offer),UI.el('p',{},q.goal),q.lead&&UI.el('p',{class:'secondary small-text'},q.lead));
      }));
    if(!cards.children.length)cards.append(UI.el('p',{},current?'“'+(EF.quests[current].lead||EF.quests[current].goal)+'”':'“You have done everything we asked. The town remembers.”'));
    const now=ordered.some(reportable);
    const answer=await UI.ask(m.names.giver+' · '+serviceName('hall',m),cards,[
      ...(now?[{label:'Report work',value:'report',primary:true}]:[]),{label:'Leave',value:null,initial:true,safe:true,act:'ok'}
    ],{cancel:null,panel:'hall',wide:true});
    if(EF.game!==g)return;
    if(completed)await finishModule(m);
    else if(answer==='report')await hall();
  }
  async function finishModule(m){
    const g=EF.game,next=EF.modules[m.next];
    EF.Game.autosave();
    const result=await UI.ask(m.name+' · Completed',UI.el('div',{class:'v-stack'},UI.el('p',{},m.victory),
      next&&!g.done.includes(next.id)&&UI.el('p',{class:'secondary'},'Next adventure · '+next.code+' '+next.name)),
      [...(next&&!g.done.includes(next.id)?[{label:'Set out',value:true,primary:true,act:'next-adventure'}]:[]),
        {label:'Stay',value:false,initial:true,safe:true,act:'ok'}],{cancel:false,panel:'completion'});
    if(result&&EF.game===g)travel(next.id);
  }
  function travel(id){
    const g=EF.game, m=EF.modules[id];
    if(!g||!m||EF.Combat.active||!EF.maps[g.map]?.safe)return false;
    g.module=id;g.won=g.done.includes(id);g.time=(Math.floor(g.time/1440)+14)*1440+480;g.march=0;
    g.packs[m.pack]=EF.packs.get(m.pack)?.print||EF.retired?.get(m.pack)?.print;
    const advanced=[];
    for(const c of g.roster){if(trainTo(c,m.lvl))advanced.push(c.name);readyForTravel(c);}
    EF.Game.enter(m.hub,undefined,undefined,0);
    EF.Journal.note(m.hint);UI.log(m.hint,'secondary');EF.Game.autosave();
    UI.message(m.name,m.intro+(advanced.length?' The road gave '+advanced.join(', ')+' time to train to level '+m.lvl+'.':''),{panel:'intro'});
    return true;
  }
  function travelMenu(){
    const g=EF.game;
    if(!EF.maps[g.map]?.safe||EF.Combat.active)return;
    let packId=EF.modules[g.module]?.pack||'emberwild-saga';
    if(!EF.packs.has(packId))packId='emberwild-saga';
    let selected=g.module;
    const body=UI.el('div',{class:'v-stack'}),tabs=UI.el('div',{class:'tabs','aria-label':'Campaigns'}),book=UI.el('div',{class:'campaign-cards'}), warning=UI.el('p',{class:'secondary'});
    body.append(tabs,warning,book);
    let go;
    function redraw(){
      const p=EF.packs.get(packId);
      if(!p.order.includes(selected))selected=p.order[0];
      const m=EF.modules[selected], avg=average(g);
      tabs.replaceChildren(...Array.from(EF.packs.values(),other=>{
        const button=UI.btn(other.title+(other.builtIn?'':' · Imported'),()=>{packId=other.id;redraw();},{pressed:other===p});
        button.dataset.campaign=other.id;return button;
      }));
      warning.textContent='Living company average level '+avg.toFixed(1)+'. '+(avg<m.levels[0]?'The selected adventure is above your current level.':avg>m.levels[1]?'The company is above the recommended levels.':'The selected adventure is within the recommended range.');
      book.replaceChildren(...p.order.map(id=>card(EF.modules[id],selected===id,()=>{selected=id;redraw();},g.done.includes(id),id===g.module)));
      if(go)go.disabled=selected===g.module;
    }
    const d=UI.modal({title:'Campaign Travel',panel:'campaign-travel',body,wide:true,cancel:null,
      buttons:[{label:'Stay',initial:true,safe:true,value:null},{label:'Set out',act:'travel',primary:true,on:async dialog=>{
        const id=selected;if(id===g.module)return;
        const name=EF.modules[id].name;
        const go=await UI.confirm('Set out for '+name+'?',
          (g.won?'The current adventure is complete.':'This adventure still has unfinished commissions.')+' Travel takes fourteen days. Your progress here is kept.','Set out');
        if(go&&UI.active()===dialog){dialog.close(true);travel(id);}
      }}]});
    go=d.bar.querySelector('[data-act="travel"]');redraw();
  }
  async function rumor(price=2,speaker){
    const g=EF.game, m=EF.modules[g.module];
    if(g.gold<price){UI.announce('The company cannot afford a round.');return;}
    if(!m.rumors?.length){await UI.message(speaker||'Local News','There is no news from this road today.');return;}
    const cursor=g.rumors[g.module]||0, text=m.rumors[cursor%m.rumors.length];
    g.rumors[g.module]=cursor+1;g.gold-=price;EF.Journal.note(text,'rumor');UI.log(text,'secondary');EF.Game.refresh();
    await UI.message(speaker||serviceName('tavern'),text);
  }
  function inn(){
    const g=EF.game,title=serviceName('inn');
    const answer=UI.ask(title,UI.el('div',{class:'v-stack'},UI.el('p',{},'The inn offers a bed and a hot meal for 1 gp per marcher. Waiting heroes can join the company here.'),
      UI.el('p',{class:'secondary'},'A completed night heals 3 HP, refreshes daily powers and readies chosen spells.')),
      [{label:'Rest',value:'rest',primary:true,icon:'inn'},{label:'Roster',value:'roster',icon:'party'},{label:'Import',value:'import',icon:'upload'},
        {label:'Export Company',value:'export',icon:'download'},{label:'Save',value:'save',icon:'file'},{label:'Leave',value:null,initial:true,safe:true,act:'ok'}],
      {cancel:null,panel:'inn'});
    answer.then(result=>{
      if(EF.game!==g)return;
      if(result==='rest')EF.Game.rest(true,title,true);
      if(result==='roster')innRoster();
      if(result==='import')EF.Library.pick('heroes','inn');
      if(result==='export')EF.Library.offer(Exchange.exportHeroes(),'company');
      if(result==='save')EF.Game.slots('save');
    });
  }
  function innRoster(){
    const g=EF.game, roster=UI.el('div'), top=UI.el('div',{class:'actions'},UI.btn('Create Hero',()=>UI.createHero(g,render),{icon:'plus'}),UI.btn('Import Heroes',()=>EF.Library.pick('heroes','inn'),{icon:'upload'}));
    const d=UI.modal({title:'The Inn · Roster',panel:'inn-roster',wide:true,cancel:null,body:UI.el('div',{class:'v-stack'},top,roster),
      buttons:[{label:'Leave',act:'ok',initial:true,safe:true,value:null}]});
    function render(){
      const can=EF.party(g).some(EF.able);
      if(can)d.options.cancel=null;else delete d.options.cancel;
      for(const button of [...d.el.querySelectorAll('.modal-head button'),...d.bar.children])button.disabled=!can;
      UI.addRoster(g,roster,render);EF.Game.refresh(true);
    }
    d.refreshRoster=render;render();
  }
  function temple(){
    const g=EF.game, title=serviceName('temple');
    const powers=[['curelight',20],['cureserious',60],['neutralize',80],['raisedead',400]];
    const body=UI.el('div',{class:'v-stack'});
    const d=UI.modal({title,panel:'temple',body,cancel:null,buttons:[{label:'Leave',initial:true,safe:true,value:null,act:'ok'}]});
    function redraw(){
      const items=[];
      for(const [id,cost] of powers){
        const targets=EF.party(g).filter(c=>!Casting.targetReason(c,id,c,'sheet'));
        if(!targets.length)continue;
        items.push(UI.el('article',{class:'panel'},UI.el('h3',{},EF.spells[id].name),UI.el('p',{class:'secondary small-text'},EF.spells[id].desc),
          UI.el('div',{class:'actions'},targets.map(c=>UI.btn(c.name+' · '+cost+' gp',async()=>{
            if(g.gold<cost||Casting.targetReason(c,id,c,'sheet'))return;
            g.gold-=cost;const text=Casting.restore(c,id,5,g.time);UI.log(text,'good');EF.Game.refresh(true);redraw();
            await UI.message(EF.spells[id].name,text);
          },{disabled:g.gold<cost,reason:'Insufficient funds.',small:true})))));
      }
      body.replaceChildren(UI.el('strong',{class:'gold'},g.gold+' gp'),...(items.length?items:[UI.el('p',{class:'empty'},'No marcher needs temple services.')]));
    }
    redraw();return d.promise;
  }
  function training(){
    const g=EF.game,m=EF.modules[g.module], body=UI.el('div',{class:'v-stack'});
    const d=UI.modal({title:m.names.trainer+' · '+serviceName('training'),panel:'training',body,cancel:null,
      buttons:[{label:'Leave',value:null,initial:true,safe:true,act:'ok'}]});
    function redraw(){
      body.replaceChildren(UI.el('strong',{class:'gold'},g.gold+' gp'),
        EF.party(g).map(c=>{
          const cost=100*c.lvl, can=c.xp>=Rules.levels(c,c.lvl+1)&&!c.dead;
          return UI.el('article',{class:'panel'},UI.el('h3',{},c.name+' · Level '+c.lvl),
            UI.el('p',{class:'secondary small-text'},c.lvl>=20?'At maximum level.':c.xp+' / '+Rules.levels(c,c.lvl+1)+' XP'),
            UI.btn('Train · '+cost+' gp',async()=>{
              if(!can||g.gold<cost||UI.active()!==d)return;
              let chosen=null;
              if(c.cls==='M'){
                const choices=Rules.learnChoices({...c,lvl:c.lvl+1});
                if(choices.length){
                  chosen=await UI.ask('Choose a Spell to Learn',UI.el('div',{class:'v-stack'},choices.map(id=>UI.btn(EF.spells[id].name+' · Level '+EF.spells[id].lvl,()=>UI.active().close(id)))),
                    [{label:'Cancel',value:null}],{cancel:null,initial:p=>UI.focusables(p.body)[0]});
                  if(!chosen||UI.active()!==d)return;
                }
              }
              if(c.xp<Rules.levels(c,c.lvl+1)||g.gold<cost||!Rules.advance(c))return;
              g.gold-=cost;if(chosen)c.book.push(chosen);
              UI.log(c.name+' trains to level '+c.lvl+(chosen?' and learns '+EF.spells[chosen].name:'')+'.','good');
              EF.Game.refresh(true);EF.Game.autosave();redraw();
            },{act:'train',small:true,disabled:!can||g.gold<cost,title:can?'Costs '+cost+' gp.':'Training requires a living hero with sufficient XP.'}));
        }));
    }
    redraw();return d.promise;
  }
  async function service(id){
    switch(id){
      case 'hall':return hall();
      case 'inn':return inn();
      case 'temple':return temple();
      case 'training':return training();
      case 'tavern':{
        const result=await UI.ask(serviceName(id),UI.el('p',{},'Buy a round for 2 gp and listen for local news.'),
          [{label:'A round · 2 gp',value:true,primary:true,disabled:EF.game.gold<2},{label:'Leave',value:false,initial:true,safe:true,act:'ok'}],{cancel:false});
        if(result)return rumor();
        return null;
      }
      default:return UI.shop(serviceName(id),stockFor(id));
    }
  }
  function selectPack(id){choice.pack=id;choice.id=EF.packs.get(id)?.order[0];if(UI.screen==='campaign')updateChooser();}
  return {counts,average,create,recruit,chooser,updateChooser,assembly,trainTo,readyForTravel,serviceName,stockFor,service,reportable,deedDone,hasItem,selectPack,travelMenu,travel,rumor};
})();
EF.Campaign=Campaign;
