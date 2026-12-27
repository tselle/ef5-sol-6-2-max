'use strict';
const Library = (() => {
  const failed=new Map();
  const prefix='emberfall.pack.';
  EF.retired=new Map();
  let waitingRoster={roster:[],party:[],defs:{items:{}}}, origin='title', pendingFile=null, lastPicker=null;
  const waiting=()=>waitingRoster.roster.length?waitingRoster:null;
  function clearWaiting(){waitingRoster={roster:[],party:[],defs:{items:{}}};}
  function packList(){
    try{return Object.keys(localStorage).filter(k=>k.startsWith(prefix)).sort();}
    catch{return [];}
  }
  function init(){
    for(const key of packList()){
      let source;
      try {source=localStorage.getItem(key);} catch {continue;}
      const r=Exchange.check(source);
      const id=key.slice(prefix.length);
      if(!r.ok||r.kind!=='campaign'||EF.packs.has(id)||r.file.id!==id){
        failed.set(key,{name:id,reason:r.errors[0]||'The stored ID conflicts with another campaign.'});continue;
      }
      Exchange.installCampaign(r.file);
    }
    UI.$('file-input').addEventListener('change',async e=>{
      const [file]=e.target.files;
      const ctx=pendingFile;
      e.target.value='';pendingFile=null;
      if(file)await read(file,ctx||{});
    });
    window.addEventListener('dragover',e=>{
      if(e.dataTransfer?.types.includes('Files')){e.preventDefault();UI.$('library-body').querySelector('.drop-zone')?.classList.add('replace');}
    });
    window.addEventListener('dragleave',()=>UI.$('library-body').querySelector('.drop-zone')?.classList.remove('replace'));
    window.addEventListener('drop',async e=>{
      if(!e.dataTransfer?.files.length)return;
      e.preventDefault();UI.$('library-body').querySelector('.drop-zone')?.classList.remove('replace');
      await read(e.dataTransfer.files[0],{});
    });
  }
  function report(result){
    return {ok:result.ok,kind:result.kind||null,ids:result.ids||[],errors:result.errors||[],notes:result.notes||[]};
  }
  function deny(kind,text,notes){return report({kind,ok:false,errors:[text],notes});}
  function contextForHero(where){
    if(where==='next')return waitingRoster;
    if(EF.assembly&&UI.screen==='assembly')return EF.assembly;
    if(EF.game&&UI.screen==='game'){
      if(where==='inn'||UI.active()?.el.dataset.panel?.startsWith('inn'))return EF.maps[EF.game.map]?.safe?EF.game:null;
      return null;
    }
    return waitingRoster;
  }
  function canReplace(old){return !old?.builtIn;}
  function usableHero(file,where){
    if(!contextForHero(where))return 'Bring heroes in at an inn or during company assembly.';
    if(EF.Combat.active)return 'Finish the battle before importing.';
    return null;
  }
  async function commit(check,options={}){
    const {file, kind, notes}=check;
    if(!check.ok)return report(check);
    if(EF.Combat.active)return deny(kind,'Finish the battle before importing.',notes);
    if(kind==='heroes'){
      const reason=usableHero(file,options.where);
      if(reason)return deny(kind,reason,notes);
      const state=contextForHero(options.where);
      const {next,defs,ids}=Exchange.commitHeroes(file,state.roster,state.defs?.items,options.conflicts||options.conflict||'skip');
      state.roster=next;state.defs={...state.defs,items:defs};
      const mod=EF.modules[state.module];
      for(const id of ids){
        const h=state.roster.find(c=>c.id===id);
        if(mod&&Campaign.trainTo(h,mod.lvl))notes.push(h.name+' trained to level '+h.lvl+'.');
      }
      if(UI.screen==='assembly')Campaign.assembly();
      if(UI.screen==='campaign')Campaign.updateChooser();
      for(const d of options.parents||[])d.refreshRoster?.();
      if(EF.game===state){
        EF.Game.refresh(true);
        EF.Game.autosave();
      }
      return report({ok:true,kind,ids,notes});
    }
    if(kind==='campaign'){
      const data=EF.copy(file),old=EF.packs.get(data.id)||(EF.game?.packs?.[data.id]?EF.retired.get(data.id):null);
      const runningVersion=EF.game?.packs?.[data.id];
      const same=old?.print===Exchange.print(data);
      if(EF.packs.has(data.id)&&same&&options.conflict!=='copy')return report({ok:true,kind,ids:[],notes:[...notes,'This campaign is already in the library.']});
      if(old&&(!same||options.conflict==='copy')){
        if(options.conflict==='copy'){
          const root=data.id;
          let n=2;
          while(EF.packs.has(root.slice(0,36)+'-'+n))n++;
          data.id=root.slice(0,36)+'-'+n;
        }else if(options.conflict==='replace'){
          if(!canReplace(old))return deny(kind,'A built-in campaign cannot be replaced.',notes);
        }else return report({ok:true,kind,ids:[],notes:[...notes,'The campaign ID is already in use.']});
      }
      const failure=Exchange.store([[prefix+data.id,JSON.stringify(data)]]);
      if(failure)return deny(kind,failure,notes);
      const replacingJourney=runningVersion&&EF.game?.packs?.[data.id]&&runningVersion!==Exchange.print(data);
      if(replacingJourney)EF.Game.title();
      const record=Exchange.installCampaign(data);
      failed.delete(prefix+data.id);
      if(UI.screen==='campaign')Campaign.selectPack(record.id);
      if(UI.screen==='library-screen')draw();
      return report({ok:true,kind,ids:[record.id],notes:replacingJourney?[...notes,'The previous journey returned to the title.']:notes});
    }
    if(kind==='save'){
      const embedded=(file.campaigns||[]).filter(p=>!EF.packs.has(p.id));
      const stage=embedded.map(p=>[prefix+p.id,JSON.stringify(p)]);
      const save=EF.copy(file.game);
      save.defs={items:{...file.defs?.items,...save.defs?.items}};
      save.packs=Object.fromEntries(file.needs.map(p=>[p.id,p.print]));
      if(options.slot){
        if(!/^[123]$/.test(options.slot))return deny(kind,'Choose one of the three manual slots.',notes);
        EF.Game.attachMeta(save);
        stage.push(['emberfall.save.'+options.slot,JSON.stringify(save)]);
      }
      const failure=stage.length?Exchange.store(stage):null;
      if(failure)return deny(kind,failure,notes);
      for(const pack of embedded)Exchange.installCampaign(pack);
      if(!options.slot){
        EF.Game.loadRaw(save);
        EF.Game.autosave();
      }
      if(UI.screen==='title')EF.Game.title();
      if(UI.screen==='library-screen')draw();
      return report({ok:true,kind,ids:options.slot?[options.slot]:[save.module],notes});
    }
    return deny(kind,'Unknown file kind.',notes);
  }
  async function importText(text,options={}){
    return commit(Exchange.check(text),options);
  }
  function show(){
    origin=UI.screen;
    UI.display('library-screen');draw();
  }
  function back(){
    if(origin==='campaign'){Campaign.chooser();return;}
    if(origin==='assembly'&&EF.assembly){Campaign.assembly();return;}
    if(origin==='game'&&EF.game){UI.display('game');EF.Game.refresh(true);return;}
    EF.Game.title();
  }
  function draw(){
    UI.$('library-top').replaceChildren(UI.btn('Back',back,{icon:'back'}));
    const list=UI.el('div',{class:'v-stack'},
      UI.el('div',{class:'panel-title'},UI.el('h2',{},'Imported campaigns'),
        UI.el('span',{class:'chip'},Array.from(EF.packs.values()).filter(p=>!p.builtIn).length+' in library')));
    for(const p of EF.packs.values()){
      if(p.builtIn)continue;
      const bytes=new TextEncoder().encode(JSON.stringify(p.source)).length;
      list.append(UI.el('article',{class:'library-campaign'},UI.el('div',{},UI.el('h3',{},p.title),
        UI.el('p',{},(p.source.author||'Unknown author')+' · '+p.order.length+' adventure'+(p.order.length===1?'':'s')+' · '+Math.max(1,Math.round(bytes/1024))+' KB'),
        UI.el('p',{},p.order.map(id=>EF.modules[id].name).join(', '))),
        UI.el('div',{class:'actions'},UI.btn('Export',()=>offer(EF.copy(p.source),p.id),{icon:'download',small:true}),
          UI.btn('Remove',()=>remove(p.id),{class:'danger',small:true}))));
    }
    if(list.children.length===1)list.append(UI.el('p',{class:'empty'},'Campaigns you import will appear here and in the adventure chooser.'));
    for(const [key,d] of failed){
      list.append(UI.el('article',{class:'library-campaign'},UI.el('div',{},UI.el('h3',{},d.name),UI.el('p',{class:'bad'},d.reason)),
        UI.btn('Remove',async()=>{
          if(!await UI.confirm('Remove unreadable campaign?','Remove the stored file for '+d.name+' from this browser?','Remove'))return;
          const failure=Exchange.store([[key,null]]);
          if(failure)UI.announce(failure);else{failed.delete(key);draw();}
        },{class:'danger',small:true})));
    }
    const sources=UI.el('div',{class:'v-stack'},
      UI.el('div',{class:'drop-zone'},UI.icon('upload'),UI.el('h2',{},'Import a file'),
        UI.el('p',{class:'secondary'},'Drop an Emberfall heroes, campaign or save file here.'),
        UI.el('div',{class:'actions',style:{'justify-content':'center','margin-top':'.8rem'}},
          UI.btn('Choose File',()=>pick(),{icon:'upload',primary:true,act:'import-file'}),UI.btn('Paste Text',()=>paste(),{icon:'file',act:'paste-import'}))),
      UI.el('div',{class:'panel'},UI.el('h3',{},'Move a company or journey'),UI.el('p',{class:'secondary'},'Hero files carry equipment and prepared spells. Campaign files carry the adventure. A save file carries progress, location and the company.')));
    UI.$('library-body').replaceChildren(UI.el('div',{class:'library-grid'},sources,list));
  }
  function pick(kind,where){
    if(EF.Combat.active){UI.announce('Finish the battle before importing.');return;}
    pendingFile={kind,where};lastPicker=document.activeElement;
    UI.$('file-input').click();
  }
  async function read(file,options){
    if(file.size>5_242_880){UI.message('File too large','The largest accepted file is 5 MB.');return;}
    try {await preview(await file.text(),options);}
    catch {await UI.message('Cannot read file','Choose a readable UTF-8 Emberfall file.');}
  }
  async function paste(options={}){
    const area=UI.el('textarea',{id:'paste-exchange',rows:11,spellcheck:'false',placeholder:'Paste Emberfall JSON here'});
    const text=await UI.ask('Paste an Emberfall File',UI.el('label',{},UI.el('span',{class:'controls-label'},'File text'),area),
      [{label:'Cancel',value:null},{label:'Check File',primary:true,on:d=>d.close(area.value)}],{cancel:null,initial:'#paste-exchange',panel:'paste'});
    if(text!==null)await preview(text,options);
  }
  function salvage(file){
    const g=EF.copy(file.game);
    if(!g||!Array.isArray(g.roster)||!Array.isArray(g.party))return null;
    g.defs={items:{...g.defs?.items,...file.defs?.items}};
    for(const p of file.campaigns||[])for(const [id,it] of Object.entries(p.defs?.items||{}))g.defs.items[p.id+'/'+id]=it;
    try{return Exchange.exportHeroes(g.party,g);}catch{return null;}
  }
  function summary(check){
    const s=check.summary;
    if(check.kind==='heroes')return UI.el('div',{class:'v-stack'},check.file.heroes.map(c=>UI.el('article',{class:'hero-row'},
      Figures.portrait(c),UI.el('div',{},UI.el('h3',{},c.name),UI.el('p',{class:'hero-data'},Rules.races[c.race].name+' '+Rules.classes[c.cls].name+' · Level '+c.lvl+(c.dead?' · Dead':'')),
        UI.el('p',{class:'hero-data'},Object.values(c.eq).slice(0,4).map(id=>EF.item(id,check.file.defs?.items)?.name||id).join(' · '))))));
    if(check.kind==='campaign')return UI.el('div',{class:'v-stack'},UI.el('h3',{},s.title),UI.el('p',{class:'secondary'},(s.author||'Unknown author')+' · '+s.adventures.length+' adventures · '+s.print),
      s.adventures.map(m=>UI.el('p',{},m.name+' · Levels '+m.levels.join('–')+' · '+m.maps+' areas · '+m.commissions+' commissions')));
    return UI.el('div',{class:'v-stack'},UI.el('h3',{},s.meta?.where||s.module),UI.el('p',{class:'secondary'},s.meta?.when||EF.stamp(check.file.game.time)),
      UI.el('p',{},s.heroes.join(', ')),UI.el('p',{},'Requires '+(s.needs||[]).map(p=>p.title).join(', ')+'.'));
  }
  async function preview(text,options={}){
    const checked=Exchange.check(text);
    if(!checked.ok){
      const heroes=checked.kind==='save'&&checked.errors.some(text=>text.startsWith('needs['))?salvage(checked.file):null;
      const choice=await UI.ask('File Could Not Be Imported',UI.el('ul',{class:'notice-list'},checked.errors.map(t=>UI.el('li',{},t))),[
        ...(heroes?.heroes.length?[{label:'Bring Heroes Only',value:true}]:[]),
        {label:'Close',value:null,initial:true,safe:true,act:'ok'}
      ],{cancel:null,panel:'import-error'});
      if(choice)await preview(JSON.stringify(heroes),{where:'next',kind:'heroes'});
      return;
    }
    if(options.kind&&checked.kind!==options.kind){await UI.message('Choose a '+Exchange.fileLabel(options.kind),'This file contains '+Exchange.fileLabel(checked.kind).toLowerCase()+'.');return;}
    if(checked.kind==='heroes'){
      const reason=usableHero(checked.file,options.where);
      if(reason){await UI.message('Import Heroes',reason);return;}
    }
    const parents=[UI.active()].filter(Boolean), body=UI.el('div',{class:'v-stack'},summary(checked),
      checked.notes.length>0&&UI.el('ul',{class:'notice-list'},checked.notes.map(t=>UI.el('li',{},t))));
    const go=await UI.ask('Import '+Exchange.fileLabel(checked.kind),body,[
      ...(checked.kind==='save'?[{label:'Play Now',value:'play',primary:true},{label:'Put in Slot',value:'slot'}]:
        [{label:'Import',value:'import',primary:true,act:'confirm-import'}]),
      {label:'Cancel',value:null,initial:true,safe:true}
    ],{cancel:null,panel:'import',wide:true});
    if(!go)return;
    const opt={where:options.where,parents};
    if(checked.kind==='campaign'){
      const old=EF.packs.get(checked.file.id)||(EF.game?.packs?.[checked.file.id]?EF.retired.get(checked.file.id):null);
      if(old){
        const same=old.print===Exchange.print(checked.file);
        const body=same?old.title+' is already installed. You can keep a separate copy with its own adventure progress.':
          canReplace(old)?'Replacing '+old.title+' may make journeys that used it unavailable.'+
            (EF.game?.packs?.[old.id]===old.print?' The active journey will return to the title.':''):
            'Keep both campaigns to add this file beside '+old.title+'.';
        const choice=await UI.ask(same?'Campaign Already Installed':'Campaign ID Already Exists',UI.el('p',{},body),
          [...(!same&&canReplace(old)?[{label:'Replace',value:'replace',class:'danger'}]:[]),
            {label:'Keep Both',value:'copy',primary:true},{label:same?'Close':'Cancel',value:null,safe:true,initial:true}],{cancel:null,panel:'replace'});
        if(!choice)return;
        opt.conflict=choice;
      }
    }
    if(checked.kind==='heroes'){
      opt.conflicts={};
      const target=contextForHero(opt.where);
      for(const h of checked.file.heroes){
        if(!h.uid||!target.roster.some(c=>c.uid===h.uid))continue;
        const value=await UI.ask('Hero Already in the Roster',UI.el('p',{},h.name+' has the same identity as a hero in this roster.'),
          [{label:'Replace',value:'replace'},{label:'Add a Copy',value:'copy'},{label:'Skip',value:'skip',initial:true,safe:true}],{cancel:'skip'});
        opt.conflicts[h.uid]=value||'skip';
      }
    }
    if(go==='slot'){opt.slot=await EF.Game.chooseImportSlot();if(!opt.slot)return;}
    if(go==='play'&&EF.game){
      if(!await UI.confirm('Resume Imported Journey?','The imported journey will replace the company currently on screen.','Play Now'))return;
    }
    const result=await commit(checked,opt);
    if(result.ok){
      const text=result.ids.length?(checked.kind==='heroes'?result.ids.length+' hero'+(result.ids.length===1?'':'es')+' added.':checked.kind==='campaign'?'Campaign added to the library.':'Journey imported.'):
        'The current library and roster were kept.';
      if(checked.kind==='save'&&!opt.slot)UI.announce(text);
      else await UI.message('Import Complete',text+(result.notes.length?' '+result.notes.join(' '):''));
    }else await UI.message('Import Unavailable',result.errors.join(' '));
    if(lastPicker?.isConnected&&!lastPicker.closest('[hidden],[inert]'))lastPicker.focus({preventScroll:true});
  }
  function exportName(file,label){
    const slug=(label||file.id||file.game?.module||file.heroes?.[0]?.name||'emberfall').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'emberfall';
    return slug+'.'+file.kind+'.json';
  }
  function offer(file,label){
    if(!file||file.kind==='heroes'&&!file.heroes.length){UI.announce('There are no heroes to export.');return null;}
    const text=JSON.stringify(file,null,2), filename=exportName(file,label);
    return UI.modal({title:'Export '+Exchange.fileLabel(file.kind),panel:'export',cancel:null,
      body:UI.el('div',{class:'v-stack'},UI.el('p',{},filename),UI.el('p',{class:'secondary'},'Download the JSON file or copy the text to move it to another browser or device.')),
      buttons:[
        {label:'Download',icon:'download',primary:true,initial:true,safe:true,on:()=>{
          const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
          const a=UI.el('a',{href:url,download:filename});document.body.append(a);a.click();a.remove();
          setTimeout(()=>URL.revokeObjectURL(url),20000);UI.announce('Download prepared.');
        }},
        {label:'Copy Text',icon:'file',on:async()=>{
          try {await navigator.clipboard.writeText(text);UI.announce('File text copied.');}
          catch {
            const area=UI.el('textarea',{rows:12,readonly:true,id:'export-copy'});area.value=text;
            UI.modal({title:'Copy File Text',body:area,cancel:null,initial:'#export-copy',buttons:[{label:'Close',value:null,act:'ok'}]});
            area.select();
          }
        }},{label:'Close',value:null,act:'ok'}
      ]});
  }
  async function remove(id){
    const pack=EF.packs.get(id);
    if(!pack||pack.builtIn)return;
    const affected=EF.Game.records(true).filter(r=>r.game?.packs?.[id]===pack.print).map(r=>r.label);
    const yes=await UI.confirm('Remove '+pack.title+'?',
      'Remove the campaign from the library?'+(affected.length?' These saves need it: '+affected.join(', ')+'.':'')+
      (EF.game?.packs[id]?' The active journey keeps its campaign until you leave it.':''),'Remove campaign','remove-campaign');
    if(!yes)return;
    const failure=Exchange.store([[prefix+id,null]]);
    if(failure){await UI.message('Campaign Kept',failure);return;}
    EF.retired.set(id,pack);EF.packs.delete(id);
    if(UI.screen==='campaign')Campaign.updateChooser();
    if(UI.screen==='library-screen')draw();
  }
  function exports(){
    const mod=EF.modules[EF.game.module],p=EF.packs.get(mod.pack)||EF.retired.get(mod.pack);
    const list=UI.el('div',{class:'v-stack'},UI.btn('Export Company',()=>offer(Exchange.exportHeroes(),'company'),{icon:'party'}),
      p&&UI.btn('Export Campaign',()=>offer(EF.copy(p.source),p.id),{icon:'map'}),
      UI.btn('Export This Journey',()=>offer(Exchange.exportSave(EF.game),mod.name),{icon:'file'}));
    return UI.modal({title:'Export',body:list,panel:'export-menu',cancel:null,initial:d=>UI.focusables(d.body)[0],
      buttons:[{label:'Close',value:null,act:'ok'}]});
  }
  return {init,show,draw,pick,paste,preview,remove,offer,exports,importText,waiting,clearWaiting,salvage};
})();
EF.Library=Library;
