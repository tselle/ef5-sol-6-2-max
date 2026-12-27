'use strict';
const Exchange = (() => {
  const format='emberfall-exchange', formatVersion=1;
  const shortId=/^[A-Za-z][A-Za-z0-9_]{0,39}$/;
  const packId=/^[a-z0-9][a-z0-9-]{1,39}$/;
  const identity=/^[A-Za-z0-9-]{4,60}$/;
  const aliases=['melee','missile','armor','shield','ring1','ring2','cloak','boots','gloves','belt','neck','charm'];
  const stages=['inn','tavern','armory','store','apothecary','temple','hall','training'];
  const traits='poison paralyze grab hug aura drain weaken regen ambush magicResist need half immune vulnerable breath gaze undead petrify rust fear stench fly web swallow charge blink invisible slow still slowTouch'.split(' ');
  const shapes='humanoid quadruped centipede spider insect bird plant blob cube serpent worm orb hydra dragon elemental object'.split(' ');
  const ground='^~.=+Tn%';
  const local='#HBTF123456789G.,DLS<>';
  const safeKey=k=>!['__proto__','prototype','constructor'].includes(k);
  const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const own=EF.own;
  const isString=x=>typeof x==='string';
  const isInt=Number.isSafeInteger;
  const isNum=x=>typeof x==='number'&&Number.isFinite(x);
  const asArray=x=>Array.isArray(x)?x:[];
  const pairs=x=>obj(x)?Object.entries(x):[];
  function canonical(v) {
    if(Array.isArray(v)) return '['+v.map(canonical).join(',')+']';
    if(obj(v)) return '{'+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
    return JSON.stringify(v);
  }
  function fingerprint(v) {
    const s=canonical(v);
    let h=0x811c9dc5;
    for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193);}
    return (h>>>0).toString(16).padStart(8,'0');
  }
  const print = file => fingerprint({order:file.order,modules:file.modules,maps:file.maps,quests:file.quests,defs:file.defs});
  const envelope=kind=>({format,formatVersion,kind,madeBy:'Emberfall'});
  const rawItem=id=>isString(id)?id.split('#')[0]:'';
  function listReferences(pack,fn) {
    function set(o,k,type) { if(typeof o?.[k]==='string') o[k]=fn(type,o[k]); }
    function arr(o,k,type) { if(Array.isArray(o?.[k])) o[k]=o[k].map(a=>fn(type,a));}
    function linked(o,k,type) {if(Array.isArray(o?.[k])) o[k][0]=fn(type,o[k][0]);}
    function team(o) {
      for(const pair of asArray(o?.mons)) if(Array.isArray(pair)) pair[0]=fn('monsters',pair[0]);
    }
    function event(o) {if(!obj(o))return; team(o);arr(o,'items','items');set(o,'quest','quests');}
    for(const [,m] of pairs(pack.modules)){
      set(m,'hub','maps');arr(m,'maps','maps');set(m,'next','modules');arr(m,'quests','quests');arr(m,'side','quests');set(m,'final','quests');
      for(const [key] of pairs(m.shops)) arr(m.shops,key,'items');
    }
    for(const [,q] of pairs(pack.quests)){set(q,'needItem','items');linked(q,'reveal','maps');}
    for(const [,m] of pairs(pack.maps)){
      set(m,'keyItem','items');linked(m,'exit','maps');
      for(const [key] of pairs(m.stairs)) linked(m.stairs,key,'maps');
      for(const [,e] of pairs(m.ev)) event(e);
      for(const e of asArray(m.wander?.table)) team(e);
      for(const [,list] of pairs(m.enc)) for(const e of asArray(list)) team(e);
      for(const [,p] of pairs(m.sites)){
        linked(p,'enter','maps');if(Array.isArray(p.reveal)) linked(p,'reveal','maps');set(p,'needQuest','quests');
        event(p.fight);event(p.cache);
        if(Array.isArray(p.shop)) arr(p,'shop','items');
      }
    }
    return pack;
  }
  function standalone(pack) {
    const file=EF.copy(pack), items={},monsters={};
    listReferences(file,(type,ref)=>{
      if(type==='modules'&&!own(file.modules,ref)) return null;
      if(type==='items'){
        const id=rawItem(ref);
        if(!id.startsWith('scroll:')&&!EF.core.has(id)&&EF.items[id]) items[id]=EF.copy(EF.items[id]);
      } else if(type==='monsters'&&EF.monsters[ref]) monsters[ref]=EF.copy(EF.monsters[ref]);
      return ref;
    });
    file.defs={items,monsters};
    return file;
  }
  function installCampaign(file,builtIn=false) {
    const source=builtIn?standalone(file):EF.copy(file), digest=print(source);
    const data=EF.copy(builtIn?file:source);
    const prefix=builtIn?'':data.id+'/';
    const ref=(kind,id)=>{
      if(kind!=='items') return prefix+id;
      const base=rawItem(id);
      const identical=EF.items[base]&&data.defs?.items?.[base]&&canonical(EF.items[base])===canonical(data.defs.items[base]);
      return EF.core.has(base)||base.startsWith('scroll:')||identical?id:prefix+id;
    };
    listReferences(data,ref);
    for(const type of ['items','monsters','maps','quests','modules']){
      const records=['items','monsters'].includes(type)?data.defs?.[type]:data[type];
      for(const [id,record] of pairs(records)) {
        if(type==='items'&&EF.core.has(id)) continue;
        EF[type][ref(type,id)]=record;
      }
    }
    const record={id:source.id,title:source.title,builtIn,print:digest,source,order:source.order.map(id=>prefix+id)};
    for(const id of record.order) {
      EF.modules[id].pack=record.id;
      EF.modules[id].id=id;
    }
    for(const id of Object.keys(data.maps)) EF.maps[prefix+id].id=prefix+id;
    EF.packs.set(record.id,record);
    return record;
  }
  function fileLabel(kind) {return {heroes:'Hero file',campaign:'Campaign',save:'Save'}[kind]||'File';}
  const sizeOf=text=>typeof TextEncoder==='function'?new TextEncoder().encode(text).length:text.length;
  function check(text) {
    const errors=[], notes=[];
    let file, kind=null, summary=null;
    const error=(path,msg)=>{if(errors.length<40) errors.push(path?path+': '+msg:msg);};
    const report=()=>({ok:!errors.length,kind,errors,notes,summary,file});
    if(typeof text!=='string'||!text.trim()) {error('','The file is empty.');return report();}
    if(text.length>5_242_880||sizeOf(text)>5_242_880){error('','The file exceeds 5 MB.');return report();}
    try {file=JSON.parse(text);} catch {error('','The file is incomplete or is not valid JSON.');return report();}
    if(!obj(file)||file.format!==format){error('format','This is not an Emberfall exchange file.');return report();}
    if(file.formatVersion!==formatVersion){error('formatVersion',file.formatVersion>formatVersion?'This file was made by a newer game.':'Expected format version 1.');return report();}
    kind=file.kind;
    const stack=[[file,'']];
    while(stack.length){
      const [value,path]=stack.pop();
      for(const [k,v] of Object.entries(value)){
        const p=Array.isArray(value)?path+'['+k+']':path?path+'.'+k:k;
        if(!safeKey(k)) error(p,'This key is forbidden.');
        if(v!==null&&typeof v==='object') stack.push([v,p]);
      }
    }
    if(errors.length)return report();
    try {
      if(kind==='heroes') {
        validateDefinitions(file.defs,'defs',error,notes);
        validateHeroes(file.heroes,file.defs?.items,'heroes',error,notes,true);
        summary={heroes:asArray(file.heroes).filter(obj).map(c=>({uid:c.uid,name:c.name,cls:c.cls,race:c.race,lvl:c.lvl,dead:c.dead,eq:c.eq,color:c.color})),madeBy:file.madeBy};
      } else if(kind==='campaign') {
        validateCampaign(file,error,notes);
        summary={id:file.id,title:file.title,author:file.author,adventures:asArray(file.order).map(id=>{
          const m=file.modules?.[id]||{};
          return {id,name:m.name,levels:m.levels,maps:asArray(m.maps).length,commissions:asArray(m.quests).length+asArray(m.side).length};
        }),print:errors.length?null:print(file)};
      } else if(kind==='save') {
        validateSave(file,error,notes);
        summary={module:file.game?.module,meta:file.game?.meta,heroes:asArray(file.game?.roster).map(c=>c?.name),needs:file.needs};
      } else error('kind','Expected heroes, campaign or save.');
    } catch {
      error('','Some records have an invalid structure.');
    }
    return report();
  }
  function field(o,k,type,path,error,optional=false){
    if(optional&&o?.[k]===undefined)return;
    if(!type(o?.[k])) error(path+'.'+k,'Missing or invalid value.');
  }
  function checkRef(ref,defs,type,path,error,live=false) {
    if(typeof ref!=='string'){error(path,'Expected a '+type+' reference.');return false;}
    if(type==='item'){
      if(ref.startsWith('scroll:')){
        if(!own(EF.spells,ref.slice(7))) error(path,'unknown spell scroll "'+ref+'"');
        return own(EF.spells,ref.slice(7));
      }
      const [id,charge,...extra]=ref.split('#');
      const item=(EF.core.has(id)?EF.items[id]:own(defs,id)?defs[id]:live?EF.items[id]:null);
      if(!item){error(path,'unknown item "'+ref+'"');return false;}
      if(charge!==undefined&&(item.t!=='d'||extra.length||!/^\d+$/.test(charge)||Number(charge)<1||Number(charge)>item.charges)){
        error(path,'invalid device charge count in "'+ref+'"');return false;
      }
      return true;
    }
    if(!own(defs,ref)){error(path,'unknown '+type+' "'+ref+'"');return false;}
    return true;
  }
  function validateDefinitions(defs,path,error,notes) {
    if(defs===undefined)return;
    if(!obj(defs)){error(path,'Expected item and monster definitions.');return;}
    if(defs.items!==undefined&&!obj(defs.items)) error(path+'.items','Expected an object.');
    if(defs.monsters!==undefined&&!obj(defs.monsters)) error(path+'.monsters','Expected an object.');
    for(const [id,it] of pairs(defs.items)){
      const p=path+'.items.'+id;
      if(!shortId.test(id)){error(p,'Invalid item ID.');continue;}
      if(EF.core.has(id))continue;
      if(!obj(it)){error(p,'Expected an item definition.');continue;}
      field(it,'name',isString,p,error);
      field(it,'t',t=>typeof t==='string'&&t.length===1&&'wrasgmpdxkvq'.includes(t),p,error);
      field(it,'price',x=>isInt(x)&&x>=0,p,error);
      field(it,'desc',isString,p,error,true);
      field(it,'only',x=>isString(x)&&/^[FPRMCT]+$/.test(x),p,error,true);
      for(const key of ['bonus','mv'])field(it,key,isInt,p,error,true);
      for(const key of ['two','large','blunt','silver','thrown','light'])field(it,key,x=>typeof x==='boolean',p,error,true);
      for(const key of ['vs','slay'])field(it,key,x=>obj(x)&&Object.values(x).every(isNum),p,error,true);
      field(it,'special',x=>['vorpal','disrupt','leech'].includes(x),p,error,true);
      field(it,'extra',x=>Array.isArray(x)&&x.length===2&&Dice.valid(x[0])&&isString(x[1]),p,error,true);
      field(it,'fx',obj,p,error,true);
      for(const [key,value] of pairs(it.fx)){
        const at=p+'.fx.'+key;
        if(key==='str'&&(!Array.isArray(value)||!value.length||value.length>2||!value.every(isInt)))error(at,'Expected Strength and optional exceptional Strength.');
        if(key==='doubleSlots'&&(!Array.isArray(value)||!value.every(n=>isInt(n)&&n>=1&&n<=9)))error(at,'Expected spell levels.');
        if(key==='skill'&&(!obj(value)||Object.values(value).some(n=>!isInt(n))))error(at,'Expected numeric thief skill bonuses.');
      }
      if(['w','r','a'].includes(it.t)) field(it,'base',x=>EF.core.has(x)&&EF.items[x].t===it.t,p,error);
      if(['w','r'].includes(it.t)){
        for(const key of ['dmg','dmgL']) field(it,key,Dice.valid,p,error);
        field(it,'speed',isInt,p,error);
      }
      if(it.t==='r'){
        field(it,'rof',x=>isInt(x)&&x>0,p,error);
        field(it,'range',x=>Array.isArray(x)&&x.length===3&&x.every(isNum),p,error);
      }
      if(it.t==='a') field(it,'ac',isInt,p,error);
      if(it.t==='m') field(it,'slot',x=>aliases.slice(6).includes(x),p,error);
      if(it.t==='k') field(it,'stat',x=>Rules.abilities.includes(x),p,error);
      if(it.t==='x') field(it,'ward',isString,p,error);
      if(['p','d'].includes(it.t)){
        if(it.t==='d') field(it,'charges',x=>isInt(x)&&x>0,p,error);
        if(!obj(it.use)||!['heal','antidote','buff','cast'].includes(it.use.k)) error(p+'.use','Unknown item power.');
        else if(it.use.k==='heal') field(it.use,'dice',Dice.valid,p+'.use',error);
        else if(it.use.k==='cast'){
          field(it.use,'lvl',x=>isInt(x)&&x>0,p+'.use',error);
          field(it.use,'spells',x=>Array.isArray(x)&&x.length>0,p+'.use',error);
          asArray(it.use.spells).forEach((s,i)=>checkRef(s,EF.spells,'spell',p+'.use.spells['+i+']',error));
        } else if(it.use.k==='buff') field(it.use,'fx',x=>['strength','haste','heroism','invisible','fireproof','stoneskin'].includes(x),p+'.use',error);
      }
    }
    for(const [id,m] of pairs(defs.monsters)){
      const p=path+'.monsters.'+id;
      if(!shortId.test(id)||!obj(m)){error(p,'Invalid monster definition.');continue;}
      field(m,'name',isString,p,error);
      field(m,'hd',x=>isNum(x)&&x>0,p,error);
      for(const key of ['ac','mv','thac0','xp'])field(m,key,isInt,p,error);
      field(m,'ml',x=>isInt(x)&&x>=2&&x<=20,p,error);
      field(m,'hp',x=>Dice.valid(x)&&Dice.max(x)>0,p,error);
      field(m,'gold',Dice.valid,p,error,true);
      field(m,'lore',isString,p,error,true);
      field(m,'tags',x=>Array.isArray(x)&&x.every(isString),p,error,true);
      field(m,'ranged',x=>obj(x)&&isString(x.name)&&Dice.valid(x.dmg)&&Array.isArray(x.range)&&x.range.length===3&&x.range.every(isNum)&&isInt(x.rof)&&x.rof>0,p,error,true);
      field(m,'traits',obj,p,error,true);
      field(m,'atk',x=>Array.isArray(x)&&x.length>0&&x.every(Dice.valid),p,error);
      field(m,'size',x=>['S','M','L','H','G'].includes(x),p,error);
      if(!obj(m.fig))error(p+'.fig','Expected a figure object.');
      else {
        field(m.fig,'shape',x=>shapes.includes(x),p+'.fig',error);
        field(m.fig,'tall',x=>isNum(x)&&x>0,p+'.fig',error);
        field(m.fig,'hover',x=>isNum(x)&&x>=0,p+'.fig',error,true);
        field(m.fig,'like',isString,p+'.fig',error,true);
        field(m.fig,'colors',x=>obj(x)&&Object.values(x).every(s=>isString(s)&&/^#[0-9a-f]{6}$/i.test(s)),p+'.fig',error,true);
        for(const key of ['gear','marks'])field(m.fig,key,x=>Array.isArray(x)&&x.every(isString),p+'.fig',error,true);
      }
      if(m.cast!==undefined){
        if(!obj(m.cast)||!obj(m.cast.list))error(p+'.cast','Expected a finite spell list.');
        else {
          field(m.cast,'lvl',x=>isInt(x)&&x>0,p+'.cast',error);
          field(m.cast,'type',x=>['C','M'].includes(x),p+'.cast',error);
          for(const [s,n] of pairs(m.cast.list)){
            checkRef(s,EF.spells,'spell',p+'.cast.list.'+s,error);
            if(!isInt(n)||n<0)error(p+'.cast.list.'+s,'Expected a number of uses.');
          }
        }
      }
      for(const [key,value] of pairs(m.traits)){
        const at=p+'.traits.'+key;
        if(!traits.includes(key)){notes.push(at+' is kept and ignored.');continue;}
        if(['paralyze','grab','hug','aura'].includes(key)&&!Dice.valid(value))error(at,'Expected dice or a whole number.');
        if(['drain','weaken','regen','ambush','magicResist','undead'].includes(key)&&!isNum(value))error(at,'Expected a number.');
        if(key==='need'&&!(value==='silver'||[1,2,3].includes(value)))error(at,'Expected silver or a magical weapon bonus through +3.');
        if(key==='half'&&!['blunt','all'].includes(value))error(at,'Expected blunt or all.');
        if(['immune','vulnerable'].includes(key)&&!(Array.isArray(value)&&value.every(isString)))error(at,'Expected an effect list.');
        if(key==='poison'&&!(obj(value)&&['die','para','hurt'].includes(value.k)&&Dice.valid(value.dmg)&&isNum(value.mod)))error(at,'Expected poison kind, dice and save modifier.');
        if(key==='gaze'&&!(obj(value)&&['death','petrify','charm','fear'].includes(value.k)&&isInt(value.save)&&value.save>=0&&value.save<=4&&isNum(value.mod)))error(at,'Expected gaze kind, save and modifier.');
        if(key==='breath'&&!(obj(value)&&isString(value.type)&&isString(value.name)&&Dice.valid(value.dmg)&&['cone','line','burst'].includes(value.shape)&&isNum(value.len)&&value.len>0&&isInt(value.save)&&value.save>=0&&value.save<=4&&isInt(value.uses)&&value.uses>=0))error(at,'Expected breath type, name, damage, shape, length, save and uses.');
      }
    }
  }
  function validateHeroes(heroes,defs,path,error,notes,repair=false,running=false){
    if(!Array.isArray(heroes)||(!running&&(heroes.length<1||heroes.length>6))||heroes.length>200){
      error(path,running?'Expected a roster.':'Expected one to six heroes.');return;
    }
    heroes.forEach((c,i)=>{
      const p=path+'['+i+']';
      if(!obj(c)){error(p,'Expected a hero record.');return;}
      field(c,'name',n=>isString(n)&&n.trim().length>0&&n.length<=40,p,error);
      field(c,'uid',x=>isString(x)&&identity.test(x),p,error,true);
      field(c,'color',x=>isString(x)&&/^#[0-9a-f]{6}$/i.test(x),p,error);
      for(const key of Rules.abilities)field(c,key,n=>isInt(n)&&n>=3&&n<=19,p,error);
      field(c,'strx',n=>isInt(n)&&n>=0&&n<=100,p,error);
      field(c,'lvl',n=>isInt(n)&&n>=1&&n<=20,p,error);
      field(c,'xp',isInt,p,error);field(c,'maxhp',n=>isInt(n)&&n>0,p,error);
      field(c,'dead',x=>typeof x==='boolean',p,error,true);
      field(c,'look',obj,p,error,true);
      field(c,'eq',obj,p,error);field(c,'inv',Array.isArray,p,error);
      field(c,'book',Array.isArray,p,error);field(c,'prep',obj,p,error);
      if(!own(Rules.races,c.race))error(p+'.race','Unknown race.');
      if(!own(Rules.classes,c.cls)||!Rules.races[c.race]?.classes.includes(c.cls))error(p+'.cls','This race cannot take that class.');
      if(!Rules.alignFor(c.cls).includes(c.align))error(p+'.align','This alignment is illegal for the class.');
      if(c.cls==='F') field(c,'spec',s=>EF.core.has(s)&&EF.items[s].t==='w'&&EF.items[s].base===s,p,error);
      if(c.cls==='R') field(c,'foe',s=>Rules.foes.includes(s),p,error);
      const checkSpell=(id,at)=>checkRef(id,EF.spells,'spell',at,error);
      asArray(c.book).forEach((s,j)=>{
        if(checkSpell(s,p+'.book['+j+']')&&EF.spells[s].type!=='M')error(p+'.book['+j+']','A spellbook uses wizard spells.');
      });
      for(const [s,n] of pairs(c.prep)){
        checkSpell(s,p+'.prep.'+s);
        if(!isInt(n)||n<0) error(p+'.prep.'+s,'Expected a number of copies.');
      }
      if(running){
        field(c,'id',isString,p,error);field(c,'hp',isInt,p,error);field(c,'mem',obj,p,error);
        for(const [s,n] of pairs(c.mem)){checkSpell(s,p+'.mem.'+s);if(!isInt(n)||n<0)error(p+'.mem.'+s,'Expected a number of ready copies.');}
      }
      const refs=asArray(c.inv);
      for(let j=refs.length-1;j>=0;j--){
        const id=refs[j],good=checkRef(id,defs,'item',p+'.inv['+j+']',error,running);
        if(repair&&good&&defsItem(id,defs)?.t==='q') {refs.splice(j,1);notes.push(c.name+' left a quest item behind.');}
      }
      for(const [key,id] of pairs(c.eq)){
        if(id===null&&running)continue;
        if(!checkRef(id,defs,'item',p+'.eq.'+key,error,running))continue;
        if(repair){
          const it=defsItem(id,defs), melee=defsItem(c.eq.melee,defs);
          const usable=it&&aliases.includes(key)&&Rules.canEquip({...c,eq:{}},it,key)&&!(key==='shield'&&melee?.two);
          if(!usable){
            delete c.eq[key];
            if(it?.t!=='q'&&Array.isArray(c.inv))c.inv.push(id);
            notes.push(c.name+' had '+(it?.name||id)+' in an incompatible slot. '+(it?.t==='q'?'It was left behind.':'Moved it to the pack.'));
          }
        } else if(!aliases.includes(key)) error(p+'.eq.'+key,'Unknown equipment slot.');
      }
      if(repair&&Rules.classes[c.cls]&&isInt(c.lvl)&&isInt(c.xp)){
        const xp=EF.clamp(c.xp,Rules.levels(c),Rules.levels(c,c.lvl+2)-1);
        if(xp!==c.xp){c.xp=xp;notes.push(c.name+'’s XP was adjusted to their level.');}
        const max=c.lvl*(Rules.classes[c.cls].hd+5);
        if(c.maxhp>max){c.maxhp=max;notes.push(c.name+'’s maximum HP was reduced to '+max+'.');}
      }
    });
  }
  function defsItem(ref,defs){
    const id=rawItem(ref);
    return EF.core.has(id)?EF.items[id]:own(defs,id)?defs[id]:ref?.startsWith('scroll:')?EF.item(ref):null;
  }
  function passable(map,x,y,forFlood=false){
    if(!isInt(x)||!isInt(y)||!Array.isArray(map?.grid))return false;
    const ch=map.grid[y]?.[x];
    if(typeof ch!=='string')return false;
    if(map.overland)return !'^~'.includes(ch);
    return /[.,D<>a-z]/.test(ch)||(forFlood&&'LS'.includes(ch));
  }
  function canStand(map,x,y,mod){
    if(!passable(map,x,y,true))return false;
    if(map.overland)return true;
    const cell=mod?.[x+','+y]||map.grid[y][x];
    return /^[.,D<>a-z]$/.test(cell);
  }
  function validateCampaign(f,error,notes){
    field(f,'id',x=>isString(x)&&packId.test(x),'campaign',error);field(f,'title',x=>isString(x)&&x.length>0,'campaign',error);
    for(const k of ['modules','maps','quests'])field(f,k,obj,'campaign',error);
    if(!Array.isArray(f.order)||f.order.length<1||f.order.length>20)error('order','List 1 to 20 adventure IDs.');
    if(!obj(f.modules)||!obj(f.maps)||!obj(f.quests))return;
    validateDefinitions(f.defs,'defs',error,notes);
    const {maps,modules,quests}=f, defs=f.defs||{};
    const orders=asArray(f.order);
    const mapRef=(id,p)=>checkRef(id,maps,'map',p,error);
    const questRef=(id,p)=>checkRef(id,quests,'commission',p,error);
    const itemRef=(id,p)=>checkRef(id,defs.items,'item',p,error);
    const str=(o,p,keys)=>{for(const k of keys)field(o,k,isString,p,error);};
    const nums=(o,p,keys)=>{for(const k of keys)field(o,k,isInt,p,error);};
    const availableSites=(value,p)=>{
      if(!Array.isArray(value)||value.length!==2){error(p,'Expected a map and a site letter.');return;}
      const [id,letter]=value;
      if(mapRef(id,p)&&!own(maps[id]?.sites,letter))error(p,'Unknown region site "'+letter+'".');
    };
    const target=(arr,p,withDir=true)=>{
      if(!Array.isArray(arr)||arr.length!==(withDir?4:3)){error(p,'Expected a destination, coordinates'+(withDir?' and direction.':'.'));return;}
      if(mapRef(arr[0],p)&&!passable(maps[arr[0]],arr[1],arr[2])) error(p,'Arrival is on a blocked square at '+arr[1]+', '+arr[2]+'.');
      if(withDir&&(!isInt(arr[3])||arr[3]<0||arr[3]>3))error(p+'[3]','Direction must be 0 to 3.');
    };
    function encounter(e,p,required=true){
      if(!obj(e)){error(p,'Expected an encounter record.');return;}
      if(required&&!Array.isArray(e.mons)) error(p+'.mons','Expected a monster list.');
      for(const [i,pair] of asArray(e.mons).entries()){
        const k=p+'.mons['+i+']';
        if(!Array.isArray(pair)||pair.length!==2){error(k,'Expected monster ID and count.');continue;}
        checkRef(pair[0],defs.monsters,'monster',k,error);
        if(!Dice.valid(pair[1])||Dice.max(pair[1])<1)error(k+'[1]','Expected positive dice or count.');
      }
    }
    function loot(e,p){
      if(!obj(e)){error(p,'Expected an event or cache record.');return;}
      if(e.gold!==undefined&&!Dice.valid(e.gold))error(p+'.gold','Invalid gold amount.');
      if(e.items!==undefined&&!Array.isArray(e.items))error(p+'.items','Expected an item list.');
      asArray(e.items).forEach((i,n)=>itemRef(i,p+'.items['+n+']'));
      if(e.quest!==undefined)questRef(e.quest,p+'.quest');
      if(e.trap!==undefined&&!own(Rules.traps,e.trap))error(p+'.trap','Unknown trap.');
    }
    if(new Set(orders).size!==orders.length)error('order','An adventure is listed twice.');
    orders.forEach((id,i)=>checkRef(id,modules,'adventure','order['+i+']',error));
    for(const [id,m] of pairs(modules)){
      const p='modules.'+id;
      if(!shortId.test(id)||!obj(m)){error(p,'Invalid adventure record.');continue;}
      if(!orders.includes(id))error(p,'Adventure is absent from order.');
      str(m,p,['code','name','size','length','hub','blurb','intro','hint','victory','lose','final']);
      nums(m,p,['gold','lvl','diff']);
      if(m.lvl<1||m.lvl>20||m.diff<1||m.diff>4)error(p,'Level or difficulty is out of range.');
      field(m,'levels',l=>Array.isArray(l)&&l.length===2&&l.every(n=>isInt(n)&&n>=1&&n<=20)&&l[0]<=l[1],p,error);
      if(mapRef(m.hub,p+'.hub')&&(!maps[m.hub]?.safe||!maps[m.hub]?.start))error(p+'.hub','The hub needs a safe starting square.');
      if(m.next!==null)checkRef(m.next,modules,'adventure',p+'.next',error);
      for(const k of ['maps','quests','side','rumors'])if(!Array.isArray(m[k]))error(p+'.'+k,'Expected a list.');
      asArray(m.maps).forEach((id,i)=>mapRef(id,p+'.maps['+i+']'));
      if(!asArray(m.maps).includes(m.hub))error(p+'.maps','The adventure does not list its hub.');
      if(!Array.isArray(m.quests)||m.quests.at(-1)!==m.final)error(p+'.final','Must be the last main commission.');
      for(const k of ['quests','side']) asArray(m[k]).forEach((id,i)=>questRef(id,p+'.'+k+'['+i+']'));
      if(!obj(m.names))error(p+'.names','Expected the service names.');
      else str(m.names,p+'.names',['place','giver','trainer']);
      for(const [shop,stock] of pairs(m.shops)){
        if(!Array.isArray(stock))error(p+'.shops.'+shop,'Expected stock items.');
        asArray(stock).forEach((id,i)=>itemRef(id,p+'.shops.'+shop+'['+i+']'));
      }
    }
    for(const [id,q] of pairs(quests)){
      const p='quests.'+id;
      if(!shortId.test(id)||!obj(q)){error(p,'Invalid commission record.');continue;}
      str(q,p,['name','goal','offer','done']);nums(q,p,['gold','xp']);
      if(q.needItem!==undefined){itemRef(q.needItem,p+'.needItem');if(defsItem(q.needItem,defs.items)?.t!=='q')error(p+'.needItem','The required item must be a quest item.');}
      if(q.reveal!==undefined)availableSites(q.reveal,p+'.reveal');
    }
    for(const [id,m] of pairs(maps)){
      const p='maps.'+id;
      if(!shortId.test(id)||!obj(m)){error(p,'Invalid map record.');continue;}
      field(m,'name',isString,p,error);
      for(const key of ['locs','ev','stairs','traps','wander','sites','enc'])field(m,key,obj,p,error,true);
      for(const key of ['safe','outdoor','overland'])field(m,key,x=>typeof x==='boolean',p,error,true);
      for(const key of ['wall','floor','arena','keyItem','lockText','colors'])field(m,key,isString,p,error,true);
      for(const key of ['lvl','encRate'])field(m,key,isNum,p,error,true);
      if(!Array.isArray(m.grid)||m.grid.length<5||m.grid.length>64||!m.grid.every(row=>typeof row==='string'&&row.length>=5&&row.length<=64&&row.length===m.grid[0]?.length)){
        error(p+'.grid','Grid rows must be equal strings, between 5 and 64 rows and columns.');continue;
      }
      const seen=new Set();
      m.grid.forEach((row,y)=>Array.from(row).forEach((ch,x)=>{
        const known=m.overland?ground.includes(ch)||/^[A-Z]$/.test(ch):local.includes(ch)||/^[a-z]$/.test(ch);
        if(!known)error(p+'.grid['+y+']['+x+']','Unknown square "'+ch+'".');
        if((m.overland?!ground.includes(ch):/[a-z<>1-9]/.test(ch))&&known){
          if(seen.has(ch)&&!(!m.overland&&/[1-9]/.test(ch)))error(p+'.grid['+y+']['+x+']','Square "'+ch+'" is repeated.');
          seen.add(ch);
        }
      }));
      if(m.start!==undefined){
        if(!passable(m,m.start?.x,m.start?.y))error(p+'.start','Start is on a blocked square.');
        if(!isInt(m.start?.dir)||m.start.dir<0||m.start.dir>3)error(p+'.start.dir','Direction must be 0 to 3.');
      }
      if(m.overland){
        for(const ch of seen) if(!own(m.sites,ch))error(p+'.sites.'+ch,'No record for this place.');
        for(const [ch,s] of pairs(m.sites)){
          const at=p+'.sites.'+ch;
          if(!seen.has(ch)||!obj(s)){error(at,'No matching region square or invalid place.');continue;}
          str(s,at,['name','icon']);
          if(!isString(s.text)&&!isString(s.fight?.text))error(at+'.text','Expected place or encounter text.');
          if(s.enter!==undefined)target(s.enter,at+'.enter');
          if(s.needQuest!==undefined)questRef(s.needQuest,at+'.needQuest');
          if(s.fight) {encounter(s.fight,at+'.fight');loot(s.fight,at+'.fight');}
          if(s.cache) loot(s.cache,at+'.cache');
          if(Array.isArray(s.reveal))availableSites(s.reveal,at+'.reveal');
          if(Array.isArray(s.shop))s.shop.forEach((id,i)=>itemRef(id,at+'.shop['+i+']'));
        }
        for(const [ch,table] of pairs(m.enc))asArray(table).forEach((e,i)=>encounter(e,p+'.enc.'+ch+'['+i+']',false));
      } else {
        for(const ch of seen){
          const where=/[a-z]/.test(ch)?'ev':'<>'.includes(ch)?'stairs':'locs';
          if(!own(m[where],ch))error(p+'.'+where+'.'+ch,'No record for this square.');
        }
        for(const [ch,s] of pairs(m.locs))if(!seen.has(ch)||!stages.includes(s))error(p+'.locs.'+ch,'Invalid service or no matching door.');
        for(const [ch,s] of pairs(m.stairs)){if(!seen.has(ch))error(p+'.stairs.'+ch,'No matching stair.');target(s,p+'.stairs.'+ch);}
        if(m.grid.some(row=>row.includes('G'))||m.exit!==undefined)target(m.exit,p+'.exit',false);
        if(m.keyItem!==undefined)itemRef(m.keyItem,p+'.keyItem');
        for(const [point,trap] of pairs(m.traps)){
          const [x,y]=point.split(',').map(Number);
          if(!own(Rules.traps,trap)||!passable(m,x,y,true))error(p+'.traps.'+point,'Invalid trap or blocked floor.');
        }
        for(const [ch,e] of pairs(m.ev)){
          const at=p+'.ev.'+ch;
          if(!seen.has(ch)||!obj(e)){error(at,'No matching event square or invalid event.');continue;}
          if(!['enc','chest','text'].includes(e.t))error(at+'.t','Unknown event kind.');
          if(!isString(e.text))error(at+'.text','Expected event text.');
          if(e.t==='enc')encounter(e,at);
          if(e.guard!==undefined&&m.ev[e.guard]?.t!=='enc')error(at+'.guard','Unknown guarding encounter.');
          loot(e,at);
        }
        if(m.wander){
          if(!Array.isArray(m.wander.table)||!isNum(m.wander.p))error(p+'.wander','Expected an encounter chance and table.');
          else m.wander.table.forEach((e,i)=>encounter(e,p+'.wander.table['+i+']'));
        }
      }
    }
    for(const [id,m] of pairs(modules)) if(maps[m?.hub]?.start) validateReach(m,maps,quests,'modules.'+id,error);
  }
  function validateReach(module,maps,quests,path,error) {
    const reached=new Set(), deeds=new Set(), collected=new Set(), cleared=new Set(), blocked=[], guarded=[];
    const hub=maps[module.hub];
    const queue=[[module.hub,hub.start.x,hub.start.y]];
    const four=[[0,1],[0,-1],[1,0],[-1,0]], eight=[...four,[1,1],[1,-1],[-1,1],[-1,-1]];
    function progress(e){if(e?.quest)deeds.add(e.quest); for(const id of asArray(e?.items))collected.add(id);}
    function travel(arr){if(Array.isArray(arr))queue.push([arr[0],arr[1],arr[2]]);}
    let cursor=0;
    for(let run=0;run<25;run++){
      while(cursor<queue.length){
        const [id,x,y]=queue[cursor++], m=maps[id];
        if(!passable(m,x,y,true)) continue;
        const key=id+':'+x+','+y;
        if(reached.has(key))continue;
        reached.add(key);
        const ch=m.grid[y][x];
        if(m.overland){
          const site=m.sites?.[ch];
          if(site){
            if(!site.needQuest||deeds.has(site.needQuest)){travel(site.enter); progress(site.fight); progress(site.cache);}
            else blocked.push(site);
          }
        } else {
          const event=m.ev?.[ch];
          if(event?.t==='enc')cleared.add(id+':'+ch);
          if(event?.guard&&!cleared.has(id+':'+event.guard))guarded.push([event,id+':'+event.guard]);
          else progress(event);
          travel(m.stairs?.[ch]);
        }
        for(const [dx,dy] of m.overland?eight:four){
          const next=m.grid[y+dy]?.[x+dx];
          if(next==='G'&&!m.overland)travel(m.exit);
          if(passable(m,x+dx,y+dy,true)) queue.push([id,x+dx,y+dy]);
        }
      }
      for(const [event,guard] of guarded)if(cleared.has(guard))progress(event);
      for(const [id,q] of pairs(quests))if(q?.needItem&&collected.has(q.needItem))deeds.add(id);
      const previous=deeds.size;
      for(const s of blocked)if(deeds.has(s.needQuest)){travel(s.enter);progress(s.fight);progress(s.cache);}
      if(cursor===queue.length&&deeds.size===previous)break;
    }
    for(const q of asArray(module.quests)) if(own(quests,q)&&(!deeds.has(q)||(quests[q].needItem&&!collected.has(quests[q].needItem))))
      error(path+'.quests','Main commission "'+q+'" cannot be completed from the hub.');
  }
  function validateSave(file,error,notes){
    const g=file.game;
    if(!obj(g)){error('game','Expected a saved journey.');return;}
    if(!Array.isArray(file.needs)||!file.needs.length)error('needs','List the campaigns this save needs.');
    if(!Array.isArray(file.campaigns))error('campaigns','Expected a list of embedded campaigns.');
    const available=new Map(EF.packs), allItems={...file.defs?.items,...g.defs?.items}, allModules={...EF.modules}, allMaps={...EF.maps};
    for(const [i,p] of asArray(file.campaigns).entries()){
      if(!obj(p)||p.kind!=='campaign'||p.format!==format||p.formatVersion!==1){error('campaigns['+i+']','Expected a complete campaign file.');continue;}
      validateCampaign(p,(k,m)=>error('campaigns['+i+'].'+k,m),notes);
      if(!available.has(p.id))available.set(p.id,{print:print(p)});
      for(const [id,it] of pairs(p.defs?.items))if(!EF.core.has(id))allItems[p.id+'/'+id]=it;
      for(const [id,m] of pairs(p.modules))allModules[p.id+'/'+id]={...m,pack:p.id};
      for(const [id,m] of pairs(p.maps))allMaps[p.id+'/'+id]=m;
    }
    for(const [i,p] of asArray(file.needs).entries()){
      const at='needs['+i+']';
      if(!obj(p)||!packId.test(p.id)||!isString(p.title)||!/^[0-9a-f]{8}$/.test(p.print)){error(at,'Invalid campaign requirement.');continue;}
      if(available.get(p.id)?.print!==p.print)error(at,'“'+p.title+'” ('+p.id+') is missing or has changed. You can still import its company.');
    }
    if(!own(allModules,g.module))error('game.module','Unknown adventure "'+g.module+'".');
    if(!own(allMaps,g.map))error('game.map','Unknown map "'+g.map+'".');
    else if(!canStand(allMaps[g.map],g.x,g.y,g.mods?.[g.map]))error('game.map','The saved position is blocked.');
    const declared=new Map(asArray(file.needs).filter(obj).map(p=>[p.id,p.print]));
    if(declared.size!==asArray(file.needs).length)error('needs','Campaign requirements must be unique.');
    for(const id of [g.module,...asArray(g.done)]){
      const pack=allModules[id]?.pack;
      if(pack&&!declared.has(pack))error('needs','The save does not declare the campaign "'+pack+'".');
    }
    for(const [id,value] of pairs(g.packs))if(declared.get(id)!==value)error('game.packs.'+id,'Campaign fingerprint differs from the save requirements.');
    for(const k of ['gold','time','march'])field(g,k,n=>isInt(n)&&n>=0,'game',error);
    field(g,'dir',n=>isInt(n)&&n>=0&&n<=3,'game',error);
    for(const k of ['flags','seen','mods','quests','ground','bestiary','rumors'])field(g,k,obj,'game',error);
    for(const k of ['done','journal','party'])field(g,k,Array.isArray,'game',error);
    validateHeroes(g.roster,allItems,'game.roster',error,notes,false,true);
    const ids=asArray(g.roster).map(c=>c?.id);
    if(new Set(ids).size!==ids.length)error('game.roster','Roster IDs must be unique.');
    if(asArray(g.party).some(id=>!ids.includes(id))||new Set(asArray(g.party)).size!==asArray(g.party).length||asArray(g.party).length>6)error('game.party','Invalid marching order.');
    for(const [map,piles] of pairs(g.ground))for(const [point,list] of pairs(piles))
      asArray(list).forEach((id,i)=>checkRef(id,allItems,'item','game.ground.'+map+'.'+point+'['+i+']',error,true));
  }
  function exportHeroes(ids,g=EF.game||EF.assembly) {
    const heroes=[],defs={},rename=new Map();
    const list=ids===undefined?g?.party||[]:Array.isArray(ids)?ids:[ids];
    function itemRef(id){
      const base=rawItem(id),it=EF.item(id,g?.defs?.items);
      if(!it||it.t==='q')return null;
      if(EF.core.has(base)||base.startsWith('scroll:'))return id;
      if(!rename.has(base)){
        const plain=base.split('/').at(-1);
        let key=plain,n=2;
        const copy=EF.copy(it);delete copy.left;
        while((own(defs,key)&&canonical(defs[key])!==canonical(copy))||EF.core.has(key)) key=plain.slice(0,36)+'_'+n++;
        defs[key]=copy;rename.set(base,key);
      }
      return rename.get(base)+id.slice(base.length);
    }
    for(const id of list){
      const c=g?.roster?.find(h=>h.id===id||h.uid===id);
      if(!c)continue;
      const hero={};
      for(const key of ['uid','name','race','cls','align','color','str','strx','dex','con','int','wis','cha','spec','foe','lvl','xp','maxhp','book','prep','look'])
        if(c[key]!==undefined)hero[key]=EF.copy(c[key]);
      if(c.dead)hero.dead=true;
      hero.eq={};
      for(const [slot,id] of pairs(c.eq)){const ref=itemRef(id);if(ref)hero.eq[slot]=ref;}
      hero.inv=c.inv.map(itemRef).filter(Boolean);
      heroes.push(hero);
    }
    return {...envelope('heroes'),heroes,...(Object.keys(defs).length?{defs:{items:defs}}:{})};
  }
  function exportSave(game) {
    if(!game)return null;
    const g=EF.copy(game),needs=[],campaigns=[];
    for(const [id,token] of pairs(g.packs)){
      const pack=EF.packs.get(id)||EF.retired?.get(id);
      needs.push({id,title:pack?.title||id,print:token});
      if(pack&&!pack.builtIn&&pack.print===token)campaigns.push(EF.copy(pack.source));
    }
    return {...envelope('save'),game:g,needs,campaigns,defs:g.defs||{items:{}}};
  }
  function commitHeroes(file,roster,existing,choice='skip'){
    const defs={...existing};
    const items=file.defs?.items||{};
    const adapt=id=>{
      const base=rawItem(id),definition=items[base];
      if(EF.core.has(base)||base.startsWith('scroll:')||!definition)return id;
      if(EF.items[base]&&canonical(EF.items[base])===canonical(definition)) return id;
      const key='x'+fingerprint(definition)+'/'+base;
      defs[key]=EF.copy(definition);
      return key+id.slice(base.length);
    };
    const next=roster.slice(), ids=[];
    for(const record of file.heroes){
      const position=next.findIndex(h=>h.uid===record.uid);
      const conflict=typeof choice==='object'?choice[record.uid]||'skip':choice;
      if(position>=0&&conflict==='skip')continue;
      const c=EF.copy(record);
      c.uid=position>=0&&conflict==='copy'?EF.uid():c.uid||EF.uid();
      c.eq=Object.fromEntries(pairs(c.eq).map(([slot,id])=>[slot,adapt(id)]));
      c.inv=c.inv.map(adapt);
      const hero=Rules.make(c);
      // Chosen copies belong to the player. The arriving hero is rested.
      hero.prep={...c.prep};
      if(position>=0&&conflict==='replace'){hero.id=next[position].id;next[position]=hero;}
      else next.push(hero);
      ids.push(hero.id);
    }
    return {next,defs,ids};
  }
  function store(records) {
    const before=[];
    try {
      for(const [key,value] of records){
        before.push([key,localStorage.getItem(key)]);
        if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);
      }
      return null;
    } catch {
      for(const [key,value] of before.reverse()){
        try {if(value===null)localStorage.removeItem(key);else if(localStorage.getItem(key)!==value)localStorage.setItem(key,value);} catch {}
      }
      return 'Browser storage is full or unavailable. Nothing was imported.';
    }
  }
  return {check,installCampaign,print,fingerprint,canonical,exportHeroes,exportSave,commitHeroes,passable,canStand,store,fileLabel};
})();
