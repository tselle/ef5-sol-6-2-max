'use strict';
const UI = (() => {
  const $=id=>document.getElementById(id);
  const ns='http://www.w3.org/2000/svg';
  const paths={
    fire:'M12 22c4 0 7-2.9 7-7 0-4-2.7-5.4-3-9-1.5 1.4-2 3-2 4.5C14.2 5.6 10.5 3 10 2c0 5-1.7 6.5-3.5 9.2C2.7 16.5 6.5 22 12 22Zm-2.5-1c-2-3 1-5.3 2.5-7.5 1.5 2 4 4.7 2.2 7.5',
    sword:'m3 21 5-5m1 2-3-3m1 7-5-5M9 15 19 5l2-2-1 5-9 9',
    shield:'M12 22c6-3 8-7 8-14V5l-8-3-8 3v3c0 7 2 11 8 14Zm0-15v9m-4-4h8',
    chevron:'m9 5 7 7-7 7',
    back:'m15 5-7 7 7 7',
    play:'m8 5 12 7-12 7z',
    library:'M4 4h4v16H4zm6 0h4v16h-4zm6 1 3-1 4 15-3 1z',
    file:'M6 3h8l4 4v14H6zm8 0v5h4M9 12h6m-6 4h6',
    upload:'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',
    download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    help:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-12-3a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 3h.01',
    party:'M8 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm8-1a3 3 0 1 0 0-6M2 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2Zm15-6a4 4 0 0 1 5 4v2h-5',
    person:'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1z',
    menu:'M4 6h16M4 12h16M4 18h16',
    map:'m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2Zm6-2v16m6-14v16',
    journal:'M4 4h7a3 3 0 0 1 3 3v14a3 3 0 0 0-3-3H4zm10 3a3 3 0 0 1 3-3h4v14h-4a3 3 0 0 0-3 3m-7-12h4m-4 4h4',
    bestiary:'M3 7a2.5 3.5-25 1 0 4.5 3A2.5 3.5-25 1 0 3 7Zm5-3a2.5 3.5-10 1 0 4 4A2.5 3.5-10 1 0 8 4Zm6 1a2.5 3.5 15 1 0 4 4 2.5 3.5 15 1 0-4-4Zm5 5a2 3 30 1 0 3 3 2 3 30 1 0-3-3ZM5 19c0-3 4-6 7-6s6 3 6 6c0 5-4 1-6 1s-7 4-7-1Z',
    camp:'m2 21 10-17 10 17Zm6 0 4-7 4 7M8 3l4 5 4-5',
    search:'M15.5 15.5 21 21m-3.5-10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
    visit:'M12 22s6-6 6-12a6 6 0 0 0-12 0c0 6 6 12 6 12Zm2-12a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
    loot:'M5 8h14l2 12H3Zm3 0V5l4-2 4 2v3m-7 5h6',
    north:'M12 21V4m-6 6 6-6 6 6',
    south:'M12 3v17m-6-6 6 6 6-6',
    east:'M3 12h17m-6-6 6 6-6 6',
    west:'M21 12H4m6-6-6 6 6 6',
    ne:'M5 19 19 5M9 5h10v10',nw:'M19 19 5 5m0 10V5h10',se:'m5 5 14 14M9 19h10V9',sw:'M19 5 5 19M5 9v10h10',
    left:'M4 10h10a5 5 0 1 1 0 10m-5-5-5-5 5-5',
    right:'M20 10H10a5 5 0 1 0 0 10m5-5 5-5-5-5',
    check:'m4 12 5 5L20 6', close:'m6 6 12 12M6 18 18 6',
    lock:'M6 11h12v10H6Zm2 0V8a4 4 0 0 1 8 0v3m-4 4v3',
    spell:'M4 20 17 7m-4-3 1 4M8 7l2 3M20 10l-4 1m4-7 1-1M5 14l-2-1m6 6 1 2',
    turn:'M12 2v4m0 12v4M2 12h4m12 0h4m-3-7-3 3M5 19l3-3M5 5l3 3m11 11-3-3m1-4a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
    heal:'M12 21S3 15 3 9a4 4 0 0 1 9-1 4 4 0 0 1 9 1c0 6-9 12-9 12Zm-4-8h2l1-3 2 6 1-3h2',
    hide:'M3 12S7 5 12 5s9 7 9 7-4 7-9 7-9-7-9-7Zm3 8L19 3m-4 9a3 3 0 0 1-3 3',
    item:'M9 3h6m-5 0v7l-5 7a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-7V3m-6 12h8',
    bandage:'m4 14 10-10a3 3 0 0 1 4 0l2 2a3 3 0 0 1 0 4L10 20a3 3 0 0 1-4 0l-2-2a3 3 0 0 1 0-4Zm5 0h.01m3-3h.01m0 4h.01m3-3h.01',
    flee:'M10 21H4V3h9v5m0 8v5m-4-9h12m-4-4 4 4-4 4',
    end:'M5 6l8 6-8 6Zm10 0h3v12h-3z',
    auto:'m12 2-8 12h6l-1 8 11-13h-7z',
    zoomin:'M16 16l5 5m-4-11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-7-3v6m-3-3h6',
    zoomout:'M16 16l5 5m-4-11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-10 0h6',
    fit:'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5',
    inn:'M3 18V6m0 8h18m0 4v-6a3 3 0 0 0-3-3h-8v5M5 10h3v3H5',
    gold:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-4 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
    plus:'M12 4v16M4 12h16', minus:'M4 12h16',
    tower:'M6 22V10L4 8V3h4v3h2V3h4v3h2V3h4v5l-2 2v12Zm4 0v-6h4v6m-8-12h12',
    sun:'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M5 19l2-2m10-5a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
    mountain:'m2 20 7-13 4 6 3-10 6 17ZM7 11l2 2 2-2m4-4 2 2 1-1',
    raven:'m12 13-9-8 2 7 6 4 1 5 3-5 6-4 1-7-8 7-1-3 3-3-4 1-2 3z'
  };
  function icon(name){
    const el=document.createElementNS(ns,'svg');
    el.setAttribute('class','icon');el.setAttribute('viewBox','0 0 24 24');el.setAttribute('aria-hidden','true');
    const path=document.createElementNS(ns,'path');path.setAttribute('d',paths[name]||paths.chevron);el.append(path);
    return el;
  }
  function el(tag,attrs={},...children){
    const n=document.createElement(tag);
    for(const [key,val] of Object.entries(attrs||{})){
      if(val===undefined||val===null||val===false&&!key.startsWith('aria-'))continue;
      if(key==='class')n.className=val;
      else if(key==='text')n.textContent=val;
      else if(key==='style'&&typeof val==='object')for(const [k,v] of Object.entries(val))n.style.setProperty(k,v);
      else if(key.startsWith('on')&&typeof val==='function')n.addEventListener(key.slice(2),val);
      else if(['checked','disabled','hidden','selected','inert'].includes(key))n[key]=Boolean(val);
      else n.setAttribute(key,val===true&&!key.startsWith('aria-')?'':String(val));
    }
    function append(child){
      if(child===undefined||child===null||child===false)return;
      if(Array.isArray(child))child.forEach(append);
      else n.append(child instanceof Node?child:document.createTextNode(String(child)));
    }
    children.forEach(append);
    return n;
  }
  let serial=0;
  function btn(label,handler,opt={}){
    const classes=[opt.class,opt.primary?'primary':'',opt.iconOnly?'icon-only':'',opt.small?'small':''].filter(Boolean).join(' ');
    const node=el('button',{type:'button',class:classes,id:opt.id,'data-act':opt.act,'data-focus':opt.focus||'button-'+(++serial),
      title:opt.title||opt.reason||(opt.iconOnly?label:undefined),'aria-label':opt.iconOnly?label:opt.aria,
      disabled:opt.disabled,'aria-pressed':opt.pressed,'data-primary':opt.primary?'true':null,
      onclick:handler},opt.icon&&icon(opt.icon),!opt.iconOnly&&el('span',{},label),opt.after);
    return node;
  }
  let screen='title', stack=[], timer, commandList=[];
  const active=()=>stack.at(-1);
  function display(id){
    screen=id;
    for(const panel of document.querySelectorAll('#app > .screen')) panel.hidden=panel.id!==id;
    if(id==='title')View3D.titleArt($('cover-art'));
  }
  function announce(message){
    const toast=$('toast');
    if(!toast)return;
    toast.textContent=message;toast.hidden=false;
    clearTimeout(timer);timer=setTimeout(()=>{toast.hidden=true;},3800);
  }
  function isolate(){
    $('app').inert=stack.length>0;
    for(const d of stack){d.layer.inert=d!==active();d.el.setAttribute('aria-modal',String(d===active()));}
  }
  function focusables(node){
    return Array.from(node.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href],[tabindex="0"]'))
      .filter(e=>!e.closest('[hidden]')&&e.getClientRects().length>0);
  }
  function initial(d){
    let target=d.initial?(typeof d.initial==='string'?d.el.querySelector(d.initial):d.initial(d)):null;
    if(target?.disabled)target=null;
    if(!target&&d.initial!=='[data-question]')target=focusables(d.el)[0];
    (target||d.el).focus({preventScroll:true});
  }
  function modal(opt){
    const opener=document.activeElement, key=opener?.dataset.focus||opener?.id;
    EF.Game?.cancelInput();
    const dialog=el('section',{class:'modal'+(opt.wide?' wide':'')+(opt.narrow?' narrow':''),role:'dialog',tabindex:'-1',
      'aria-labelledby':'dialog-'+(++serial),'data-panel':opt.panel||'message','data-hero':opt.hero});
    const layer=el('div',{class:'modal-layer','data-scene':opt.scene?'true':null},dialog);
    const d={el:dialog,layer,body:el('div',{class:'modal-body'}),bar:el('div',{class:'modal-actions'}),options:opt,
      initial:opt.initial||(!EF.own(opt,'cancel')?'[data-question]':null),settled:false,
      close(value,restore=true){
        if(d.settled||active()!==d)return;
        d.settled=true;stack.pop();layer.remove();isolate();d.resolve(value);
        if(!restore)return;
        if(opener?.isConnected&&!opener.closest('[inert], [hidden]')){opener.focus({preventScroll:true});return;}
        const previous=active()?.el||$(screen);
        const equivalent=key&&Array.from(previous.querySelectorAll('[data-focus], [id]')).find(node=>(node.id===key||node.dataset.focus===key)&&!node.disabled);
        if(equivalent)equivalent.focus({preventScroll:true});else if(active())initial(active());else if(screen==='game')$('viewport').focus({preventScroll:true});
      }
    };
    d.promise=new Promise(resolve=>{d.resolve=resolve;});
    const title=el('h2',{id:'dialog-'+serial,tabindex:'-1','data-question':true},opt.title);
    const head=el('div',{class:'modal-head'},title);
    if(EF.own(opt,'cancel')&&!opt.noClose)head.append(btn('Close',()=>d.close(opt.cancel),{icon:'close',iconOnly:true}));
    dialog.append(head,d.body,d.bar);
    const body=typeof opt.body==='function'?opt.body(d):opt.body;
    if(body)d.body.append(...(Array.isArray(body)?body:[body]).map(n=>n instanceof Node?n:document.createTextNode(String(n))));
    for(const choice of opt.buttons||[]){
      const button=btn(choice.label,event=>{
        if(active()!==d)return;
        if(choice.on)choice.on(d,event);
        else d.close(choice.value);
      },{...choice});
      if(choice.safe){d.default=button;button.dataset.default='true';}
      if(choice.initial)button.dataset.initial='true';
      d.bar.append(button);
    }
    if(!opt.initial&&d.bar.querySelector('[data-initial]'))d.initial='[data-initial]';
    stack.push(d);$('modals').append(layer);isolate();initial(d);
    return d;
  }
  function ask(title,body,buttons,opt={}){
    return modal({title,body,buttons,...opt}).promise;
  }
  function message(title,text,opt={}){
    return ask(title,text instanceof Node?text:el('p',{},text),[{label:opt.label||'OK',act:'ok',value:true,primary:true,initial:true,safe:true}],
      {cancel:true,...opt});
  }
  function confirm(title,text,yes='Confirm',panel){
    return ask(title,el('p',{},text),[{label:'Stay',value:false,initial:true,safe:true},{label:yes,value:true,primary:true}],{cancel:false,panel});
  }
  function clear(){
    while(active())active().close(null,false);
    isolate();
  }
  function keyModal(event){
    const d=active();if(!d)return false;
    const key=event.key.toLowerCase();
    if(key==='tab'&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
      const enabled=focusables(d.el), idx=enabled.indexOf(document.activeElement);
      if(enabled.length){
        if(event.shiftKey&&(idx<=0)){enabled.at(-1).focus();enabled.at(-1).scrollIntoView({block:'nearest'});event.preventDefault();}
        else if(!event.shiftKey&&(idx===enabled.length-1||idx<0)){enabled[0].focus();enabled[0].scrollIntoView({block:'nearest'});event.preventDefault();}
      }else event.preventDefault();
      return true;
    }
    if(key==='escape'){
      if(!event.repeat&&EF.own(d.options,'cancel'))d.close(d.options.cancel);
      event.preventDefault();return true;
    }
    if(event.isComposing||event.metaKey||event.ctrlKey||event.altKey)return true;
    if(event.target.closest?.('input, textarea, select, [contenteditable="true"]'))return true;
    if(event.target.closest?.('button,a[href]')&&['enter',' '].includes(key))return true;
    if(d.options.key&&d.options.key(key,event,d)){event.preventDefault();return true;}
    if({m:'map',j:'journal',b:'bestiary'}[key]===d.el.dataset.panel){
      if(!event.repeat)d.close(null);
      event.preventDefault();return true;
    }
    if(key==='enter'){
      if(!event.repeat&&d.default&&!d.default.disabled)d.default.click();
      event.preventDefault();return true;
    }
    return true;
  }
  function log(text,kind=''){
    const log=$('log'), time=EF.game?EF.hours(EF.game.time):'';
    if(!log||!text)return;
    log.append(el('div',{class:'wrap '+kind},el('time',{},time),el('span',{},text)));
    while(log.childElementCount>250)log.firstElementChild.remove();
    log.scrollTop=log.scrollHeight;
  }
  const setHint=text=>{$('cmdhint').textContent=text||'';};
  function command(id,label,keys,draw,run,reason='',extra={}){
    return {id,label,keys,icon:draw,run,reason,...extra};
  }
  function commands(list,hint){
    commandList=list;
    const bar=$('cmdbar');
    bar.replaceChildren(...list.map(c=>btn(c.label,e=>{
      if(active())return;
      if(c.reason&&(typeof c.reason!=='function'||c.reason())){
        const reason=typeof c.reason==='function'?c.reason():c.reason;
        setHint(reason); if(!c.move)announce(reason);return;
      }
      c.run(e);
    },{
      class:'command'+(c.emphasis?' primary':''),
      disabled:Boolean(typeof c.reason==='function'?c.reason():c.reason),
      act:c.id,icon:c.icon,title:(c.reason?(typeof c.reason==='function'?c.reason():c.reason):c.label)+(c.keys.length?' · '+c.keys.join(' / '):''),
      aria:c.label+(c.keys.length?' ('+c.keys.join(' / ')+')':''),
      after:c.keys.length?el('kbd',{},c.short||c.keys[0].toUpperCase()):null
    })));
    if(hint!==undefined)setHint(hint);
  }
  function keyCommand(key,event,list=commandList){
    const c=list.find(cmd=>cmd.keys.includes(key));
    if(!c)return false;
    if(event?.repeat&&!c.move)return true;
    const reason=typeof c.reason==='function'?c.reason():c.reason;
    if(reason){setHint(reason);if(!event?.repeat&&!c.move)announce(reason);}
    else c.run(event);
    return true;
  }
  const signed=n=>(n>=0?'+':'')+n;
  const titleCase=s=>s?s[0].toUpperCase()+s.slice(1):'';
  function health(c){
    const state=c.dead?(c.lost?'Spirit lost':'Dead'):c.hp<=0?'Unconscious':c.fx?.paralyze?'Paralyzed':c.poison?'Poisoned':'';
    return el('div',{},el('div',{class:'hp-line'},el('span',{},c.hp+' / '+c.maxhp+' HP'),el('span',{class:state?'bad':''},state||'AC '+Rules.stats(c).ac)),
      el('div',{class:'hp-meter',role:'meter','aria-label':'Hit points','aria-valuemin':0,'aria-valuemax':c.maxhp,'aria-valuenow':Math.max(0,c.hp)},
        el('i',{style:{width:EF.clamp(c.hp/c.maxhp*100,0,100)+'%'}})));
  }
  let drawer=false, partySignature='', partyScope=null;
  function drawerInit(){try{drawer=localStorage.getItem('emberfall.party')==='1';}catch{};}
  function toggleParty(force){
    if(!EF.game)return;
    drawer=typeof force==='boolean'?force:!drawer;
    try{localStorage.setItem('emberfall.party',drawer?'1':'0');}catch{}
    party(true);
  }
  function party(force=false){
    const g=EF.game, hosts=$('party'), toggle=$('party-toggle'); if(!g)return;
    const members=EF.party(g);
    const battle=Boolean(EF.Combat?.active);
    toggle.setAttribute('aria-expanded',String(drawer));
    const signature=JSON.stringify(members.map(c=>[c.id,c.name,c.hp,c.maxhp,c.dead,c.lost,c.eq,c.lvl,c.xp,c.mem,c.prep,c.fx,c.layUsed,!!c.poison]));
    if(partySignature!==signature||partyScope!==g||force){
      toggle.replaceChildren(icon('party'),el('span',{},'Party'),el('span',{class:'health-pips','aria-hidden':true},members.map(c=>el('i',
        {style:{background:c.dead?'#58515a':c.hp<=0?'#bf7665':c.hp<c.maxhp*.5?'#c79558':c.color}}))));
    }
    hosts.hidden=!drawer;
    if(!drawer)return;
    if(!force&&partySignature===signature&&partyScope===g&&hosts.dataset.battle===String(battle))return;
    partySignature=signature;partyScope=g;hosts.dataset.battle=String(battle);
    hosts.replaceChildren(el('div',{class:'panel-title'},el('h3',{},'Marching order'),btn('Close party',()=>toggleParty(false),{icon:'close',iconOnly:true})),
      members.map((c,i)=>{
        const item=btn('',()=>sheet(g,c.id,{readonly:battle}),{class:'party-hero',focus:'party-'+c.id,aria:'View '+c.name});
        const spells=Rules.slotCounts(c).map((n,j)=>{
          const ready=Object.entries(c.mem).reduce((v,[id,k])=>v+(EF.spells[id]?.lvl===j+1?k:0),0);
          return n>0?el('span',{class:'spell-pips',title:'Level '+(j+1)+', '+ready+' ready of '+n},el('small',{},j+1),
            Array.from({length:Math.min(n,12)},(_,k)=>el('i',{class:k<ready?'full':''}))):null;
        });
        const effects=[c.fx?.armor?'Armor '+c.fx.armor:null,c.fx?.strength?'Strength':null,c.poison?'Venom':null].filter(Boolean);
        item.replaceChildren(Figures.portrait(c),el('div',{},el('strong',{},(i+1)+'. '+c.name),
          el('small',{},Rules.races[c.race].name+' '+Rules.classes[c.cls].name+' · Level '+c.lvl+(c.xp>=Rules.levels(c,c.lvl+1)?' · Training ready':'')),
          health(c),el('div',{class:'actions'},spells),
          effects.length>0&&el('small',{},effects.join(' · ')),
          c.cls==='P'&&el('small',{class:c.layUsed?'secondary':'good'},'Lay on Hands '+(c.layUsed?'spent':'ready'))));
        return item;
      }),
      el('small',{class:'party-hint'},'Rest restores prepared spells and daily abilities, and heals living marchers.'));
  }
  function addRoster(g,host,refresh){
    const chosen=EF.party(g), waiting=g.roster.filter(c=>!g.party.includes(c.id));
    function row(c,selected,i){
      const controls=[];
      if(selected){
        if(i>0)controls.push(btn('Move earlier',()=>{[g.party[i-1],g.party[i]]=[g.party[i],g.party[i-1]];refresh();},{small:true,icon:'north',iconOnly:true}));
        controls.push(btn('Remove',()=>{g.party.splice(i,1);refresh();},{small:true,icon:'minus',iconOnly:true}));
      }else{
        controls.push(btn('Add',()=>{if(g.party.length<6){g.party.push(c.id);refresh();}},{small:true,act:'add',icon:'plus',disabled:g.party.length>=6}));
        controls.push(btn('Export '+c.name,()=>EF.Library.offer(Exchange.exportHeroes([c.id],g),c.name),{small:true,icon:'download',iconOnly:true,class:'row-extra'}));
        controls.push(btn('Delete '+c.name,async()=>{
          const go=await confirm('Delete hero?','Remove '+c.name+' and their gear from the waiting roster?','Delete hero');
          if(go){g.roster.splice(g.roster.indexOf(c),1);refresh();}
        },{small:true,icon:'close',iconOnly:true,class:'row-extra'}));
      }
      const st=Rules.stats(c);
      return el('article',{class:'hero-row'},Figures.portrait(c),el('div',{},el('h3',{},(selected?(i+1)+'. ':'')+c.name),
        el('div',{class:'hero-data'},Rules.races[c.race].name+' '+Rules.classes[c.cls].name+' '+c.lvl+' · HP '+c.hp+'/'+c.maxhp+' · AC '+st.ac),
        el('div',{class:'hero-data'},Rules.abilities.map(k=>k.toUpperCase()+' '+c[k]).join(' · '))),
        el('div',{class:'actions'},btn('Sheet',()=>sheet(g,c.id,{waiting:!selected}),{small:true,icon:'person',iconOnly:true,aria:'Sheet for '+c.name}),controls));
    }
    host.replaceChildren(el('div',{class:'roster-grid'},
      el('section',{class:'roster-list'},el('div',{class:'panel-title'},el('h2',{},'Waiting roster'),el('span',{class:'chip'},waiting.length+' available')),
        waiting.length?waiting.map((c,i)=>row(c,false,i)):el('p',{class:'empty'},'No heroes are waiting. Create or import a recruit.')),
      el('section',{class:'roster-list'},el('div',{class:'panel-title'},el('h2',{},'Your company'),el('span',{class:'chip'},chosen.length+' / 6 heroes')),
        chosen.length?chosen.map((c,i)=>row(c,true,i)):el('p',{class:'empty'},'Add at least one able hero to begin.'))));
  }
  function createHero(g,refresh){
    const abilities=Rules.abilities,palette=['#3f6fb5','#95774a','#6f926a','#a96e54','#9573ae','#ab5963','#71938c'];
    let scores=Rules.scores('human','F'), hue=palette[0], preview=el('div'), title=el('div',{class:'hero-data'}), error=el('p',{class:'bad','aria-live':'polite'});
    const name=el('input',{required:true,maxlength:20,id:'new-hero-name',autocomplete:'off',placeholder:'Enter a name'});
    const race=el('select',{'aria-label':'Race'},Object.entries(Rules.races).map(([id,r])=>el('option',{value:id},r.name)));
    const cls=el('select',{'aria-label':'Class'}), align=el('select',{'aria-label':'Alignment'}), detail=el('select',{'aria-label':'Specialization or favored enemy'});
    const detailLabel=el('span',{},'Specialization'), detailField=el('label',{},detailLabel,detail);
    const roll=btn('Roll abilities',()=>{scores=Rules.scores(race.value,cls.value);update();},{icon:'auto'});
    const swatches=el('div',{class:'swatches'},palette.map((col,i)=>{
      const sw=btn('Color '+(i+1),()=>{hue=col;for(const b of swatches.children)b.setAttribute('aria-pressed',String(b===sw));update();},{pressed:i===0,iconOnly:true});
      sw.style.setProperty('--swatch',col);
      return sw;
    }));
    function build(){
      return {name:name.value.trim(),race:race.value,cls:cls.value,align:align.value,color:hue,...scores,lvl:1,xp:0,
        maxhp:Math.max(1,Rules.classes[cls.value].hd+Rules.conMod(scores.con,{cls:cls.value})),eq:{},inv:[],
        ...(cls.value==='F'?{spec:detail.value}:cls.value==='R'?{foe:detail.value}:{}),book:cls.value==='M'?Rules.wizardStart.slice():[],prep:{}};
    }
    function info(){
      const old=cls.value;cls.replaceChildren(...Array.from(Rules.races[race.value].classes,id=>el('option',{value:id},Rules.classes[id].name)));
      if(Array.from(cls.options).some(opt=>opt.value===old))cls.value=old;
      changeClass();
    }
    function changeClass(){
      align.replaceChildren(...Rules.alignFor(cls.value).map(k=>el('option',{value:k},Rules.alignments[k])));
      detailField.hidden=!['F','R'].includes(cls.value);
      const fighter=cls.value==='F';
      detailLabel.textContent=fighter?'Specialization':'Favored enemy';
      const options=fighter?Array.from(EF.core).filter(id=>EF.items[id].t==='w'&&EF.items[id].base===id):Rules.foes;
      detail.replaceChildren(...options.map(id=>el('option',{value:id},fighter?EF.items[id].name:titleCase(id))));
      scores=Rules.scores(race.value,cls.value);update();
    }
    function update(){
      const c=build();
      preview.replaceChildren(Figures.portrait(c),el('div',{},el('h3',{},c.name||'New recruit'),
        el('p',{class:'secondary'},Rules.races[c.race].name+' '+Rules.classes[c.cls].name+' · '+c.maxhp+' HP'),
        el('div',{class:'hero-data'},abilities.map(k=>k.toUpperCase()+' '+(k==='str'&&scores.strx?c.str+'/'+(scores.strx===100?'00':scores.strx):scores[k])).join(' · '))));
      preview.className='sheet-hero';
      title.textContent='Roll 4d6 for each ability and keep the highest three dice.';
    }
    race.addEventListener('change',info);cls.addEventListener('change',changeClass);
    name.addEventListener('input',()=>{error.textContent='';update();});
    info();
    modal({title:'Create a Hero',panel:'creation',cancel:null,initial:'#new-hero-name',
      body:el('div',{class:'v-stack'},preview,
        el('label',{},el('span',{class:'controls-label'},'Name'),name),
        el('div',{class:'actions'},btn('Suggest a name',()=>{name.value=Dice.pick(Rules.races[race.value].names);update();name.focus();},{small:true}),roll),
        el('div',{class:'field-grid'},el('label',{},el('span',{},'Race'),race),el('label',{},el('span',{},'Class'),cls),el('label',{},el('span',{},'Alignment'),align),detailField),
        el('div',{},el('span',{class:'controls-label'},'Color'),swatches),title,error),
      buttons:[{label:'Cancel',value:null},{label:'Recruit',primary:true,safe:true,on:d=>{
        if(!name.value.trim()){error.textContent='Enter a name before you recruit.';name.focus();return;}
        EF.Campaign.recruit(g,build());d.close(true);refresh();
      }}]});
  }
  function sheet(g,id,opt={}){
    let targetId=id, modalRef;
    const display=(d)=>{
      const c=g.roster.find(c=>c.id===targetId);
      if(!c){d.close(null);return;}
      const s=Rules.stats(c), playerParty=EF.party(g), index=playerParty.indexOf(c), canUse=!opt.readonly&&EF.able(c);
      const prev=d.body.scrollTop;
      d.el.dataset.hero=c.id;
      const identity=el('div',{class:'sheet-hero'},Figures.portrait(c),el('div',{},el('h3',{},c.name),
        el('p',{class:'secondary'},Rules.races[c.race].name+' '+Rules.classes[c.cls].name+' · Level '+c.lvl+' · '+Rules.alignments[c.align]),health(c)));
      const abilityGrid=el('dl',{class:'stat-grid'},Rules.abilities.map(key=>{
        const info={
          str:signed(s.hit)+' hit / '+signed(s.damage)+' damage',
          dex:signed(s.missile)+' missiles / '+signed(s.defense)+' AC',
          con:signed(Rules.conMod(c.con,c))+' HP per die',
          int:Math.min(95,20+c.int*4)+'% scroll learning',
          wis:(c.cls==='C'?Rules.priestFail(c.wis)+'% prayer failure · ':'')+signed(Rules.mentalSave(c.wis))+' mental saves',
          cha:signed(Rules.reaction(c.cha))+' to reaction'
        };
        const value=key==='str'?s.str+(s.str===18&&s.strx?'/'+(s.strx===100?'00':s.strx):''):c[key];
        return el('div',{},el('dt',{},key),el('dd',{},value),el('small',{class:'secondary'},info[key]));
      }));
      const saveTargets=Rules.targets(c);
      const features=el('div',{class:'v-stack'},el('p',{},'THAC0 '+s.thac0+' · Movement '+s.mv+' · '+signed(s.meleeHit)+' melee hit'),
        el('p',{},s.weapon.name+' · '+s.weapon.dmg+' / '+s.weapon.dmgL+' '+signed(s.meleeDamage)+' damage · '+String(s.attacks).replace('1.5','3/2').replace('2.5','5/2')+' attacks'),
        s.gear.missile&&el('p',{},s.gear.missile.name+' · '+s.gear.missile.rof+' shot(s) per round'),
        el('div',{class:'hero-data'},['Poison/death','Rod/staff/wand','Petrify','Breath','Spell'].map((v,i)=>v+' '+saveTargets[i]).join(' · ')),
        c.cls==='F'&&el('p',{},'Specialization in '+(EF.item(c.spec)?.name||c.spec)+'. '+(s.specialized?'Active with current weapon.':'Equip that weapon family for +1 hit, +2 damage and an extra half attack.')),
        c.cls==='P'&&el('p',{},'Lay on Hands · Battle only · '+(c.layUsed?'Spent':'Ready')+' · '+2*c.lvl+' HP. '+(Rules.turnRank(c)?'Turns undead as a level '+Rules.turnRank(c)+' cleric.':'Turning begins at level 3.')),
        c.cls==='R'&&el('p',{},'Favored enemy: '+c.foe+' (+4 hit, +'+c.lvl+' melee damage). Off-hand strike '+(s.offhand?'active':'requires light gear, a one-handed weapon and no shield')+'.'),
        c.cls==='T'&&el('p',{},['Open locks','Find traps','Move silently','Hide in shadows','Hear noise'].map((v,i)=>v+' '+Rules.skill(c,['ol','ft','ms','hs','hn'][i])+'%').join(' · ')),
        c.poison&&el('p',{class:'bad'},'Venom takes effect at '+EF.stamp(c.poison.at)+'.'),
        c.fx?.armor&&el('p',{class:'magic'},'Armor field has '+c.fx.armor+' capacity remaining.'),
        c.fx?.strength&&el('p',{class:'magic'},'Strength lasts until '+EF.stamp(c.fx.strength)+'.'));
      const pack=el('div',{class:'item-list'},c.inv.length?c.inv.map((it,i)=>el('div',{class:'item-row'},
        el('div',{},EF.itemName(it),el('small',{class:'secondary'},EF.item(it)?.desc||'')),
        !opt.readonly&&btn('Manage',()=>itemSheet(g,c,i,()=>display(d)),{small:true,act:'manage-item'}))):el('p',{class:'secondary'},'Pack is empty.'));
      const equipped=el('div',{class:'item-list'},Rules.slots.filter(k=>c.eq[k]||['melee','missile','armor','shield'].includes(k)).map(slot=>{
        const it=c.eq[slot];
        return el('div',{class:'item-row'},el('div',{},el('span',{class:'item-slot'},slot),el('div',{},it?EF.itemName(it):'Empty')),
          it&&!opt.readonly&&btn('Remove',()=>{c.inv.push(it);delete c.eq[slot];changed(d);},{small:true,act:'unequip'}));
      }));
      const counts=Rules.slotCounts(c), known=Rules.known(c).sort((a,b)=>EF.spells[a].lvl-EF.spells[b].lvl||EF.spells[a].name.localeCompare(EF.spells[b].name));
      const cast=known.filter(id=>['sheet','both'].includes(EF.spells[id].context));
      const castButton=btn('Cast',()=>castSheet(c,g,()=>display(d)),{icon:'spell',id:'sheet-cast',act:'cast',
        disabled:!canUse||!cast.some(id=>!EF.Casting.reason(c,id,'sheet'))});
      const spells=el('div',{class:'spell-list'},
        el('div',{class:'actions spread'},el('p',{class:'secondary small-text'},'Chosen copies become ready after rest.'),!opt.readonly&&cast.length>0&&castButton),
        known.map(id=>{
          const a=EF.spells[id], pre=c.prep[id]||0, mem=c.mem[id]||0;
          return el('div',{class:'spell-row'},el('div',{},el('strong',{},'L'+a.lvl+' · '+a.name),el('small',{class:'secondary'},a.desc),
            el('small',{class:'magic'},a.context==='both'?'Battle and sheet':a.context==='door'?'Locked door only':titleCase(a.context)+' only')),
            el('div',{class:'actions'},el('span',{class:'mini-number'},pre+' chosen / '+mem+' ready'),
              !opt.readonly&&btn('Prepare one fewer '+a.name,()=>{if(--c.prep[id]<=0)delete c.prep[id];changed(d);},{icon:'minus',iconOnly:true,small:true,disabled:pre===0}),
              !opt.readonly&&btn('Prepare one more '+a.name,()=>{c.prep[id]=(c.prep[id]||0)+1;changed(d);},{icon:'plus',iconOnly:true,small:true,
                disabled:Rules.prepCount(c,a.lvl)>=counts[a.lvl-1]})));
        }));
      const ground=g===EF.game&&g.ground[g.map]?.[g.x+','+g.y];
      const stats=el('div',{},el('article',{class:'panel'},identity,
        el('p',{class:'secondary'},'Experience '+c.xp.toLocaleString()+(c.lvl<20?' / '+Rules.levels(c,c.lvl+1).toLocaleString():' · Maximum level')),
        abilityGrid,features),
        known.length>0&&el('article',{class:'panel'},el('div',{class:'panel-title'},el('h3',{},'Spells')),spells));
      const items=el('div',{},el('article',{class:'panel'},el('div',{class:'panel-title'},el('h3',{},'Equipped')),equipped),
        el('article',{class:'panel'},el('div',{class:'panel-title'},el('h3',{},'Pack')),pack),
        ground?.length&&el('article',{class:'panel'},el('div',{class:'panel-title'},el('h3',{},'On this square')),
          ground.map((id,i)=>el('div',{class:'item-row'},EF.itemName(id),!opt.readonly&&btn('Take',()=>{c.inv.push(ground.splice(i,1)[0]);EF.Game.cleanupGround();changed(d);},{small:true,disabled:!canUse})))));
      d.body.replaceChildren(el('div',{class:'actions spread'},el('div',{class:'actions'},
        index>=0&&btn('Previous',()=>select(-1,d),{icon:'back',small:true,disabled:playerParty.length<2}),
        index>=0&&btn('Next',()=>select(1,d),{icon:'chevron',small:true,disabled:playerParty.length<2})),
        !opt.readonly&&el('div',{class:'actions'},
          index>=0&&btn('Move earlier',()=>move(-1,d),{small:true,disabled:index<=0}),
          index>=0&&btn('Move later',()=>move(1,d),{small:true,disabled:index>=playerParty.length-1}),
          btn('Export Hero',()=>EF.Library.offer(Exchange.exportHeroes([c.id],g),c.name),{icon:'download',small:true}))),
        el('hr',{class:'rule'}),el('div',{class:'sheet-grid'},stats,items));
      d.body.scrollTop=prev;
      function changed(dialog){if(g===EF.game)EF.Game.refresh(true);display(dialog);}
      function move(delta,dialog){const other=index+delta;if(other>=0&&other<g.party.length){[g.party[index],g.party[other]]=[g.party[other],g.party[index]];changed(dialog);}}
    };
    function select(delta,d){
      const list=EF.party(g), i=list.findIndex(c=>c.id===targetId);
      if(i<0||list.length<2)return;
      targetId=list[(list.length+i+delta)%list.length].id;display(d);
    }
    modalRef=modal({title:opt.readonly?'Company Status':'Character Sheet',panel:'sheet',hero:targetId,wide:true,cancel:null,
      body:d=>{display(d);},buttons:[{label:'Close',initial:true,safe:true,value:null,act:'ok'}],
      key(key,event,d){
        if(event.repeat)return /^[1-6]$/.test(key)||['arrowleft','arrowright'].includes(key);
        if(/^[1-6]$/.test(key)){const next=g.party[Number(key)-1];if(next){targetId=next;display(d);}return true;}
        if(key==='arrowleft'||key==='arrowright'){select(key==='arrowleft'?-1:1,d);return true;}
        return false;
      }});
    return modalRef;
  }
  function castSheet(c,g,refresh){
    const ids=Rules.known(c).filter(id=>['both','sheet'].includes(EF.spells[id].context)).sort((a,b)=>EF.spells[a].lvl-EF.spells[b].lvl||EF.spells[a].name.localeCompare(EF.spells[b].name));
    modal({title:c.name+' · Cast',panel:'cast',cancel:null,
      body:d=>el('div',{class:'v-stack'},ids.map(id=>{
        const spell=EF.spells[id], reason=EF.Casting.reason(c,id,'sheet');
        return el('article',{class:'panel'},el('div',{class:'panel-title'},el('h3',{},spell.name),el('span',{class:'chip'},(c.mem[id]||0)+' ready')),
          el('p',{class:'small-text secondary'},spell.desc),
          btn('Cast '+spell.name,async()=>{
            const target=await recipients(g,c,id,'sheet');
            if(!target||active()!==d)return;
            const result=EF.Casting.world(c,id,target);
            if(!result.ok){announce(result.text);return;}
            d.close(true);refresh();await message(spell.name,result.text,{panel:'cast-result'});
          },{small:true,disabled:Boolean(reason),title:reason,act:'spell-choice'}),reason&&el('small',{class:'secondary'},' '+reason));
      })),
      initial:d=>focusables(d.body)[0]||d.bar.firstElementChild,buttons:[{label:'Cancel',value:null}]});
  }
  function recipients(g,c,id,scope,opt={}){
    return ask('Choose Recipient',el('div',{class:'v-stack'},EF.party(g).map(target=>{
      const reason=EF.Casting.targetReason(c,id,target,scope,opt);
      return btn(target.name+' · '+(target.dead?'Dead':target.hp+'/'+target.maxhp+' HP'),()=>active()?.close(target),
        {disabled:Boolean(reason),title:reason,act:'recipient'});
    })),[{label:'Cancel',value:null}],{cancel:null,initial:d=>focusables(d.body)[0]||d.bar.firstElementChild});
  }
  function itemSheet(g,c,index,refresh){
    const id=c.inv[index],it=EF.item(id);
    if(!it)return;
    const slot=Rules.slotFor(c,it), possible=slot&&Rules.canEquip(c,it,slot);
    const allowDrop=it.t!=='q'&&g===EF.game;
    const description=it.desc||itemDescription(it);
    const recipientReason=it.spell&&c.book.includes(it.spell)?'Already in the spellbook.':'';
    modal({title:EF.itemName(id),panel:'item',cancel:null,body:d=>{
      const list=[];
      if(possible)list.push(btn('Equip in '+slot,()=>{Rules.equip(c,index,slot);finish(d);},{act:'equip'}));
      if(it.spell&&c.cls==='M'&&EF.spells[it.spell].type==='M'){
        list.push(btn('Learn',async()=>{
          if(c.book.includes(it.spell)||c.inv[index]!==id)return;
          c.inv.splice(index,1);
          const ok=Dice.die(100)<=Math.min(95,20+c.int*4);
          if(ok)c.book.push(it.spell);
          finish(d);await message('Spellbook',ok?c.name+' learns '+EF.spells[it.spell].name+'.':'The ink fades before '+c.name+' can copy the spell.');
        },{disabled:!!recipientReason||!EF.able(c),reason:recipientReason,act:'learn'}));
      }
      const powers=EF.Casting.itemPowers(it,'sheet');
      if(powers.length||it.t==='k'){
        list.push(btn(it.t==='x'||it.t==='k'?'Read':'Use',async()=>{
          if(c.inv[index]!==id||!EF.able(c))return;
          if(it.t==='k'){
            if(c[it.stat]>=18){announce('That ability is already at its maximum.');return;}
            c[it.stat]++;c.inv.splice(index,1);finish(d);
            await message(it.name,c.name+' gains 1 '+it.stat.toUpperCase()+'.');return;
          }
          let power=powers[0];
          if(powers.length>1)power=await pickPower(powers);
          if(!power||active()!==d)return;
          let target=c;
          if(power.id){
            target=await recipients(g,c,power.id,'sheet',{item:it});
            if(!target||active()!==d)return;
          }
          const result=EF.Casting.world(c,power.id,target,{itemIndex:index,power});
          if(!result.ok){announce(result.text);return;}
          finish(d);message(it.name,result.text);
        },{act:'use-item',disabled:!EF.able(c)||it.t==='k'&&c[it.stat]>=18}));
      }
      if(EF.party(g).some(h=>h!==c)){
        list.push(btn('Give',async()=>{
          const to=await ask('Give '+it.name,el('div',{class:'v-stack'},EF.party(g).filter(h=>h!==c).map(h=>btn(h.name,()=>active()?.close(h)))),[{label:'Cancel',value:null}],{cancel:null,initial:d=>focusables(d.body)[0]});
          if(to&&active()===d&&c.inv[index]===id){to.inv.push(c.inv.splice(index,1)[0]);finish(d);}
        },{act:'give'}));
      }
      if(allowDrop)list.push(btn('Drop',()=>{if(c.inv[index]===id){EF.Game.drop(c.inv.splice(index,1)[0]);finish(d);announce(it.name+' is on the ground.');}},{act:'drop'}));
      function finish(dialog){dialog.close(true);if(g===EF.game)EF.Game.refresh(true);refresh();}
      return el('div',{class:'v-stack'},el('p',{},description),recipientReason&&el('p',{class:'secondary'},recipientReason),el('div',{class:'actions'},list));
    },buttons:[{label:'Close',initial:true,safe:true,value:null,act:'ok'}]});
  }
  function itemDescription(it){
    if(!it)return '';
    if(it.use?.k==='heal')return 'Restores '+it.use.dice+' hit points.';
    if(it.use?.k==='antidote')return 'Removes poison from a living ally.';
    if(['w','r'].includes(it.t))return it.dmg+' damage against small/medium foes, '+it.dmgL+' against large foes. Speed '+it.speed+'.';
    if(it.t==='a')return 'Armor class '+(it.ac-(it.bonus||0))+'.'+(it.light?' Light armor.':'');
    if(it.t==='s')return 'Improves armor class by '+(1+(it.bonus||0))+'.';
    return it.desc||'';
  }
  function pickPower(powers){
    return ask('Choose Power',el('div',{class:'v-stack'},powers.map(power=>btn(power.id?EF.spells[power.id].name:power.name,()=>active()?.close(power)))),
      [{label:'Cancel',value:null}],{cancel:null,initial:d=>focusables(d.body)[0]});
  }
  function shop(title,stock){
    const g=EF.game, company=EF.party(g);
    let buyer=company.find(EF.able)||company[0], selling=false, query='', view;
    const shopBody=el('div',{class:'v-stack'}), listing=el('div',{class:'item-list'}), count=el('strong',{class:'gold'});
    const select=el('select',{'aria-label':'Choose buyer'},company.map(c=>el('option',{value:c.id,selected:c===buyer},c.name)));
    const filter=el('input',{placeholder:'Search stock',type:'search','aria-label':'Search stock'});
    select.addEventListener('change',()=>{buyer=company.find(c=>c.id===select.value);render();});
    filter.addEventListener('input',()=>{query=filter.value.toLowerCase();render();});
    const tab=btn('Sell pack items',()=>{selling=!selling;tab.querySelector('span').textContent=selling?'Buy stock':'Sell pack items';render();},{icon:'gold'});
    shopBody.append(el('div',{class:'actions spread'},count,tab),el('div',{class:'field-grid'},select,filter),listing);
    function render(){
      count.textContent=g.gold+' gp';
      const list=selling?(buyer?.inv||[]):stock;
      const result=[];
      for(const [i,id] of list.entries()){
        const it=EF.item(id);if(!it||it.t==='q'||!it.name.toLowerCase().includes(query))continue;
        const price=selling?(it.t==='v'?it.price:Math.floor(it.price/2)):it.price;
        const slot=Rules.slotFor(buyer,it), gear='wrasgm'.includes(it.t);
        const allowed=slot&&Rules.canEquip(buyer,it,slot);
        result.push(el('div',{class:'item-row'},el('div',{},el('strong',{},EF.itemName(id)),
          el('small',{class:'secondary'},it.desc||itemDescription(it)),gear&&el('small',{class:allowed?'good':'secondary'},allowed?'Usable by '+buyer.name:'Class or equipment prevents use')),
          btn((selling?'Sell':'Buy')+' · '+price+' gp',()=>{
            if(selling){
              if(buyer.inv[i]!==id)return;
              buyer.inv.splice(i,1);g.gold+=price;announce(it.name+' sold for '+price+' gp.');
            }else{
              if(g.gold<price)return;
              g.gold-=price;buyer.inv.push(id);
              if(allowed&&!buyer.eq[slot])Rules.equip(buyer,buyer.inv.length-1,slot);
              announce(buyer.name+' bought '+it.name+'.');
            }
            EF.Game.refresh(false);render();
          },{act:selling?'sell':'buy',disabled:!selling&&g.gold<price,reason:!selling&&g.gold<price?'Insufficient funds.':'',small:true})));
      }
      listing.replaceChildren(...(result.length?result:[el('p',{class:'empty'},selling?'There is no matching pack gear to sell.':'No stock matches your search.')]));
    }
    view=modal({title,panel:'shop',wide:true,cancel:null,body:shopBody,buttons:[{label:'Leave',value:null,act:'ok',initial:true,safe:true}]});
    render();
    return view.promise;
  }
  function help(){
    const content=[
      ['Explore','W / ↑ steps forward, S / ↓ back, A / ← and D / → turn, Q and E sidestep. Face service doors or a gate and step into them. F searches for hidden doors and traps. P opens the company. Press 1–6 to inspect a marcher and use the arrows to switch.'],
      ['Travel and surprise','On the regional map, arrows or WASD head north, west, south and east. Q/E/Z/C are diagonals. Tap a destination to step toward it. Visit or Enter reopens the site underfoot. Roads save time. Fatigue starts after ten hours. Surprise can grant one side a free round. Rangers, quiet scouts and listening at doors help.'],
      ['Fight','Move on the board axes with WASD or arrows, or select a blue tile. Adjacent foes can be struck in melee. Attack also aims a ranged weapon. During aim, Tab and Shift+Tab cycle targets, arrows move the cursor, Enter confirms and Esc cancels. On touch, tap twice to confirm a target or use Confirm. C casts, T turns undead, L uses Lay on Hands, H hides, U uses gear, B bandages, F flees from an edge, Q toggles Auto and Space ends a turn. Drag to pan, +/− zoom and 0 fits the board. Speed changes animation timing.'],
      ['Recover and train','R opens camp where legal. At an inn, choose Rest once or Rest until healed. Repeated recovery uses ready cures before each sleep attempt. A completed rest heals living companions, refreshes the daily ability and readies chosen spells. A hit earlier in a round can interrupt casting. Visit the training hall when a hero has sufficient XP and gold.'],
      ['Follow the company','M opens the survey map, J the journal and B the bestiary. Press the same key again to close its panel. Esc opens Menu. In a safe town, the Campaign menu travels between adventures, keeping your company and earlier progress. Hall commissions pay on report.'],
      ['Files and touch','Library imports a hero company, an adventure campaign or a whole journey by file, paste or drop. Export from a sheet, the inn, a campaign tab or the save menu. Use three local save slots and the shared autosave. Set Touch Controls to Right, Left, Both or Off in the menu.']
    ];
    return modal({title:'How to Play',panel:'help',wide:true,cancel:null,
      body:el('div',{class:'v-stack'},content.map(([title,text])=>el('article',{class:'panel'},el('h3',{},title),el('p',{class:'secondary'},text)))),
      buttons:[{label:'Close',value:null,act:'ok',initial:true,safe:true}]});
  }
  return {$,el,icon,btn,display,get screen(){return screen;},modal,ask,message,confirm,active,clear,keyModal,focusables,announce,log,setHint,
    command,commands,keyCommand,health,drawerInit,toggleParty,party,addRoster,createHero,sheet,pickPower,recipients,shop,help,itemDescription,titleCase,signed};
})();
EF.UI=UI;
