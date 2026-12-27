'use strict';
const Casting = (() => {
  const healDice={curelight:'1d8',cureserious:'2d8+1',curecritical:'3d8+3'};
  function reason(c,id,scope,opt={}){
    const s=EF.spells[id];
    if(!s)return 'Unknown spell.';
    if(!EF.able(c))return 'The caster is unable to act.';
    if(!(s.context===scope||s.context==='both'&&['battle','sheet'].includes(scope)))
      return s.context==='door'?'Usable only at a locked door.':s.context==='sheet'?'Usable only outside battle.':'Usable only in battle.';
    if(opt.item){
      const item=opt.item;
      if(item.spell&&!((c.cls===s.type)||(c.cls==='P'&&s.type==='C'&&Rules.known(c).includes(id))))return 'This class cannot read this scroll.';
      if(item.t==='d'&&scope!=='battle'&&!item.use?.camp)return 'This device is used in battle.';
    }else if(!opt.monster){
      if(!(c.mem?.[id]>0))return 'No ready copy remains.';
      if(!Rules.known(c).includes(id))return 'The caster cannot use this spell at their current level.';
    }
    if(scope==='battle'&&opt.actor){
      if(opt.actor.fx.silence||opt.silenced)return 'Silence prevents casting.';
      if(!opt.item&&!opt.monster&&opt.actor.hitRound===opt.round)return 'A hit this round broke concentration.';
    }
    return '';
  }
  function targetReason(c,id,target,scope,opt={}){
    if(!target)return 'Choose a target.';
    if(!id)return target.dead?'This item needs a living target.':'';
    if(EF.spells[id]?.effect==='raise'){
      if(!target.dead)return 'This spell requires a dead companion.';
      return target.lost&&id==='raisedead'?'Only Resurrection can recall this spirit.':'';
    }
    if(target.dead)return 'The target must be living.';
    if(scope!=='battle'){
      if(healDice[id]&&target.hp>=target.maxhp)return 'This companion is already at full health.';
      if(id==='heal'&&target.hp>=target.maxhp&&!target.poison&&!target.fx?.blind&&!target.fx?.paralyze)return 'This companion has no wounds or afflictions.';
      if(['slowpoison','neutralize'].includes(id)&&!target.poison)return 'There is no poison to treat.';
      if(id==='cureblind'&&!target.fx?.blind)return 'This companion can already see.';
    }
    return '';
  }
  function itemPowers(item,scope){
    if(!item)return [];
    if(item.spell){
      const s=EF.spells[item.spell];
      return s&&(s.context===scope||s.context==='both'&&scope!=='door')?[{id:s.id,lvl:null,name:s.name}]:[];
    }
    if(item.ward&&scope==='battle')return [{name:item.name,use:{k:'ward',tag:item.ward}}];
    if(!item.use)return [];
    if(item.use.k==='cast'){
      if(item.t==='d'&&scope!=='battle'&&!item.use.camp)return [];
      return item.use.spells.filter(id=>{
        const s=EF.spells[id];return s&&(s.context===scope||s.context==='both'&&scope!=='door');
      }).map(id=>({id,lvl:item.use.lvl,name:EF.spells[id].name,random:item.use.random}));
    }
    if(item.use.k==='buff'&&scope!=='battle'&&!['strength','fireproof','invisible'].includes(item.use.fx))return [];
    return ['battle','sheet'].includes(scope)?[{name:item.name,use:item.use}]:[];
  }
  function spend(c,index){
    const id=c.inv[index], item=EF.item(id);
    if(!item)return false;
    const left=item.left??item.charges??1;
    if(item.t==='d'&&left>1)c.inv[index]=id.split('#')[0]+'#'+(left-1);
    else c.inv.splice(index,1);
    return true;
  }
  function revive(c,id){
    if(!c.dead||id==='raisedead'&&c.lost)return c.name+' cannot be raised by this power.';
    if(id==='raisedead'){
      if(Dice.die(100)>Rules.resurrection(c.con)){
        c.lost=true;
        return c.name+' fails to survive the shock. Only Resurrection can recall their spirit.';
      }
      c.con=Math.max(3,c.con-1);
      c.hp=1;
    }else c.hp=c.maxhp;
    c.dead=false;c.lost=false;c.poison=null;c.fx={};delete c.stable;
    return c.name+' breathes again with '+c.hp+' HP.';
  }
  function restore(c,id,lvl,time){
    if(healDice[id]||id==='heal'){
      const amount=id==='heal'?Math.max(1,c.maxhp-Math.max(0,c.hp)-Dice.die(4)):Dice.roll(healDice[id]);
      const healed=Rules.heal(c,amount);
      if(id==='heal'){c.poison=null;delete c.fx.blind;delete c.fx.paralyze;}
      return c.name+' recovers '+healed+' HP.'+(id==='heal'?' Afflictions lift.':'');
    }
    switch(id){
      case 'armor':c.fx.armor=8+lvl; return c.name+' gains an armor field with '+c.fx.armor+' capacity.';
      case 'strength':c.fx.strength=time+60*lvl;return c.name+' gains Strength 18 until '+EF.stamp(c.fx.strength)+'.';
      case 'slowpoison':if(c.poison)c.poison.at+=60*lvl;return 'The venom in '+c.name+' slows.';
      case 'neutralize':c.poison=null;return c.name+' is no longer poisoned.';
      case 'cureblind':delete c.fx.blind;return c.name+' can see again.';
      case 'raisedead':case 'resurrection':return revive(c,id);
      case 'knock':return 'A dull click travels through the door as the bolt retracts.';
    }
    return '';
  }
  function applyUse(c,use,time,combat){
    if(use.k==='heal')return c.name+' recovers '+Rules.heal(c,Dice.roll(use.dice))+' HP.';
    if(use.k==='antidote'){c.poison=null;return 'The venom leaves '+c.name+'.';}
    if(use.k==='buff'){
      if(use.fx==='strength')c.fx.strength=time+60;
      else if(use.fx==='stoneskin'&&combat)combat.stoneskin=4;
      else if(use.fx==='heroism'&&combat){combat.bless=6;c.fx.temp=Dice.die(8);}
      else if(combat)combat[use.fx]=5;
      else (c.fx.until ||= {})[use.fx]=time+60;
      return c.name+' gains '+use.fx+'.';
    }
    return '';
  }
  function world(c,id,target,opt={}){
    const item=opt.itemIndex!==undefined?EF.item(c.inv[opt.itemIndex]):null, scope=opt.scope||'sheet';
    const power=opt.power;
    if(opt.itemIndex!==undefined&&(!item||!itemPowers(item,scope).some(p=>p.id===id)))return {ok:false,text:'That item is unavailable here.'};
    const unavailable=id?reason(c,id,scope,{item}):!EF.able(c)?'The user is unable to act.':'';
    const notTarget=scope==='door'?'':targetReason(c,id,target,scope,{item});
    if(unavailable||notTarget)return {ok:false,text:unavailable||notTarget};
    if(item)spend(c,opt.itemIndex);
    else if(id)c.mem[id]--;
    if(id&&!item&&EF.spells[id].type==='C'&&Dice.die(100)<=Rules.priestFail(c.wis)){
      const text=c.name+'’s prayer fails. The ready copy is spent.';
      UI.log(text,'magic');return {ok:true,text,failed:true,healed:0};
    }
    const before=target?Math.max(0,target.hp):0;
    const text=id?restore(target||c,id,power?.lvl||Rules.castLevel(c),EF.game?.time||0):
      applyUse(target,power.use,EF.game?.time||0);
    if(!text)return {ok:false,text:'This power has no effect here.'};
    UI.log(text,'magic');
    return {ok:true,text,healed:target?Math.max(0,target.hp-before):0};
  }
  return {reason,targetReason,itemPowers,spend,restore,world,applyUse};
})();
EF.Casting=Casting;

const Combat = (() => {
  const W=14,H=10,dxs=[0,1,0,-1,1,-1,1,-1],dys=[-1,0,1,0,1,1,-1,-1];
  const d2=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y), king=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
  const key=(x,y)=>x+','+y, point=id=>{const [x,y]=id.split(',').map(Number);return{x,y};};
  let canvas,ctx,B=null,speed='Normal',paintTimer,drag=null;
  const speeds=['Normal','Fast','Instant'];
  const alive=a=>a&&!a.left&&!a.c.dead&&a.c.hp>0;
  const onBoard=a=>a&&!a.left;
  const foes=a=>B.units.filter(u=>alive(u)&&u.side!==a.side);
  const allies=a=>B.units.filter(u=>onBoard(u)&&u.side===a.side);
  const occupied=(x,y,except)=>B.units.find(a=>a!==except&&onBoard(a)&&!a.c.dead&&a.x===x&&a.y===y);
  const basic=(x,y)=>x>=0&&x<W&&y>=0&&y<H&&!B.blocks.has(key(x,y));
  const usable=(x,y,except)=>basic(x,y)&&!occupied(x,y,except);
  const hidden=u=>Boolean(u.fx.hidden||u.fx.invisible);
  const immobilized=u=>u.fx.hold||u.fx.stun||u.fx.nausea||u.c.fx?.paralyze||u.fx.paralyze;
  const restricted=u=>immobilized(u)||u.fx.sleep;
  const helpless=u=>u.c.hp<=0||u.fx.hold||u.fx.sleep||u.fx.paralyze||u.c.fx?.paralyze;
  const pcStats=u=>u.side==='pc'?Rules.stats(u.c):null;
  const flags=u=>u.side==='pc'?pcStats(u).fx:u.c.traits||{};
  const trait=(u,k)=>u.c.traits?.[k];
  const tags=u=>u.c.tags||(u.side==='pc'?['human','humanoid',u.c.race,...(u.c.align?.endsWith('E')?['evil']:[])]:[]);
  const warded=(u,against)=>u.fx.wards?.some(tag=>tags(against).includes(tag));
  const hasTag=(u,id)=>tags(u).includes(id);
  const roundLog=(text,cls)=>UI.log(text,cls);
  function lineCells(a,b){
    const steps=Math.max(Math.abs(b.x-a.x),Math.abs(b.y-a.y));
    if(!steps)return [];
    const list=[];
    for(let i=1;i<=steps;i++)list.push({x:Math.round(a.x+(b.x-a.x)*i/steps),y:Math.round(a.y+(b.y-a.y)*i/steps)});
    return list;
  }
  function sight(a,b){
    let p=a;
    for(const t of lineCells(a,b)){
      if(!basic(t.x,t.y))return false;
      if(t.x!==p.x&&t.y!==p.y&&B.blocks.has(key(t.x,p.y))&&B.blocks.has(key(p.x,t.y)))return false;
      p=t;
    }
    return true;
  }
  function reach(actor,max=actor.move){
    const first=key(actor.x,actor.y), cost=new Map([[first,0]]), prev=new Map(), queue=[{x:actor.x,y:actor.y,n:0}];
    const flying=trait(actor,'fly');
    const walkable=(x,y)=>usable(x,y,actor)||(flying&&B.blocks.has(key(x,y))&&B.blocks.get(key(x,y))!=='tree');
    if(actor.fx.web||actor.fx.stuck||trait(actor,'still'))return {cost,prev};
    for(let i=0;i<queue.length;i++){
      let index=i;
      for(let j=i+1;j<queue.length;j++)if(queue[j].n<queue[index].n)index=j;
      [queue[i],queue[index]]=[queue[index],queue[i]];
      const p=queue[i], id=key(p.x,p.y);
      if(cost.get(id)!==p.n)continue;
      for(let d=0;d<8;d++){
        const x=p.x+dxs[d],y=p.y+dys[d], k=key(x,y),n=p.n+(d<4?2:3);
        if(n>max||!walkable(x,y)||(d>=4&&(!walkable(x,p.y)||!walkable(p.x,y)))||n>=(cost.get(k)??Infinity))continue;
        cost.set(k,n);prev.set(k,id);queue.push({x,y,n});
      }
    }
    return {cost,prev};
  }
  function pathTo(actor,x,y){
    const {cost,prev}=reach(actor), list=[];
    const start=key(actor.x,actor.y), end=key(x,y);
    if(!cost.has(end))return list;
    let id=end;
    while(id!==start){list.push({p:point(id),cost:cost.get(id)-cost.get(prev.get(id))});id=prev.get(id);}
    return list.reverse();
  }
  const edge=a=>a.x===0||a.x===W-1||a.y===0||a.y===H-1;
  function nearestEdge(actor){
    const options=Array.from(reach(actor).cost).map(([k,cost])=>({...point(k),cost})).filter(p=>basic(p.x,p.y));
    const border=p=>Math.min(p.x,p.y,W-1-p.x,H-1-p.y);
    return options.sort((a,b)=>border(a)-border(b)||a.cost-b.cost)[0];
  }
  const col={pc:'#91c6a6',foe:'#cf715d',strike:'#e5b46f',spell:'#ccb0e8',road:'#666356',plains:'#4b5948',forest:'#3b4e42',
    hills:'#545548',swamp:'#4f5245',street:'#6a594e',dungeon:'#4e4c52',crypt:'#525461',cave:'#524842',
    barrow:'#45555d',keep:'#4f535b',pit:'#5c4647',sanctum:'#605050'};
  const motion={
    sword:['blade',450],dagger:['thrust',285],spear:['thrust',400],axe:['axe',480],blunt:['club',590],bow:['arrow',480],crossbow:['bolt',390],
    thrown:['thrown',400],boulder:['boulder',730],natural:['claw',310],bite:['bite',350],breath:['breath',790],gaze:['gaze',740],
    move:['move',135],charge:['move',310],turn:['turn',520],hands:['hands',460],hide:['hide',350],bandage:['bandage',360]
  };
  function weaponClass(it,index=0){
    const id=(it.base||it.name||'').toLowerCase();
    if(/masonry|boulder/.test(id))return 'boulder';
    if(/xbow|crossbow/.test(id))return 'crossbow';
    if(/bow|arrow/.test(id))return 'bow';
    if(it.t==='r'||/sling|throw|dart|javelin/.test(id))return 'thrown';
    if(/sword|scimitar|blade/.test(id))return 'sword';
    if(/axe|halberd/.test(id))return 'axe';
    if(/spear|dagger/.test(id))return 'dagger';
    if(it.blunt||/club|mace|hammer|staff|flail/.test(id))return 'blunt';
    return index%3===2?'bite':'natural';
  }
  function layout(b){
    const width=canvas.width,height=canvas.height;
    const fit=Math.min((width-24)/((W+H)*36+30),(height-16)/((W+H)*18+110));
    const scale=Math.max(.15,fit*b.camera.scale);
    const iso={scale,hw:36*scale,hh:18*scale,
      x:width*.5-((W-H)/2)*36*scale+b.camera.x,y:height*.53-((W+H-2)/2)*18*scale+b.camera.y};
    b.iso=iso;return iso;
  }
  const projector=(x,y,iso=B.iso)=>({x:iso.x+(x-y)*iso.hw,y:iso.y+(x+y)*iso.hh});
  const unproject=(x,y,iso=B.iso)=>{
    const dx=(x-iso.x)/iso.hw,dy=(y-iso.y)/iso.hh;
    return {x:Math.round((dx+dy)/2),y:Math.round((dy-dx)/2)};
  };
  function resize(){
    if(!B||canvas.hidden)return;
    const {width,height}=canvas.getBoundingClientRect();
    if(width<2||height<2)return;
    const displayScale=Math.min(1.8,devicePixelRatio||1);
    const next=[Math.floor(width*displayScale),Math.floor(height*displayScale)];
    if(canvas.width!==next[0]||canvas.height!==next[1]){
      canvas.width=next[0];canvas.height=next[1];B.static=null;
    }
    layout(B);draw();
  }
  function atPixel(event){
    const bounds=canvas.getBoundingClientRect();
    return{x:(event.clientX-bounds.left)*canvas.width/bounds.width,y:(event.clientY-bounds.top)*canvas.height/bounds.height};
  }
  function diamond(c,p,hw,hh,fill,stroke,width){
    Figures.poly(c,fill,[p.x,p.y-hh,p.x+hw,p.y,p.x,p.y+hh,p.x-hw,p.y],stroke,width);
  }
  function terrain(b){
    const {width,height}=canvas, {scale,hw,hh}=b.iso;
    const layer=document.createElement('canvas');layer.width=width;layer.height=height;
    const c=layer.getContext('2d');
    const bg=c.createRadialGradient(width*.49,height*.45,0,width*.55,height*.56,width*.68);
    bg.addColorStop(0,b.night?'#243039':'#3b383b');bg.addColorStop(1,'#111219');
    c.fillStyle=bg;c.fillRect(0,0,width,height);
    const base=col[b.arena]||col.dungeon;
    const field=['road','forest','plains','swamp','hills'].includes(b.arena),rng=Dice.seed(b.terrainSeed);
    for(let row=0;row<W+H-1;row++)for(let x=0;x<W;x++){
      const y=row-x;if(y<0||y>=H)continue;
      const p=projector(x,y), v=.77+rng()*.3, depth=5*scale;
      if(x===W-1||y===H-1){
        Figures.poly(c,'#22232b',[p.x-hw,p.y,p.x,p.y+hh,p.x+hw,p.y,p.x+hw,p.y+depth,p.x,p.y+hh+depth,p.x-hw,p.y+depth],'#15151b',scale*.9);
      }
      const shade=Figures.color(base,v*(b.night?.79:1));
      diamond(c,p,hw,hh,shade,'#a69b823b',Math.max(.55,scale*.9));
      c.save();c.beginPath();c.moveTo(p.x,p.y-hh);c.lineTo(p.x+hw,p.y);c.lineTo(p.x,p.y+hh);c.lineTo(p.x-hw,p.y);c.closePath();c.clip();
      for(let n=0;n<30;n++){
        const u=p.x+(rng()-.5)*hw*2,v=p.y+(rng()-.5)*hh*2;
        Figures.path(c,n%3?'#181b202b':'#cab69c36',.6*scale,[u,v,u+(1+rng()*6)*scale,v+(rng()-.45)*3*scale]);
      }
      if(!field){
        Figures.path(c,'#16192241',.75*scale,[p.x-hw*.8,p.y+hh*.1,p.x+hw*.04,p.y-hh*.72,p.x+hw*.58,p.y-hh*.25]);
        Figures.path(c,'#c8b59e28',.7*scale,[p.x-hw*.85,p.y+hh*.14,p.x,p.y+hh*.85,p.x+hw*.72,p.y+hh*.18]);
      }else if(b.arena==='road'&&y>=4&&y<=5) diamond(c,p,hw,hh,'#a9997743',null);
      c.restore();
    }
    const vignette=c.createRadialGradient(width*.5,height*.52,Math.min(width,height)*.28,width*.5,height*.52,width*.58);
    vignette.addColorStop(0,'#10111900');vignette.addColorStop(1,'#0c0e1677');c.fillStyle=vignette;c.fillRect(0,0,width,height);
    b.static=layer;
  }
  function obstacle(p,kind){
    const {scale:s}=B.iso;
    if(['tree','barrel','casks','sacks','standard','oath stones','table'].includes(kind)){
      const art=View3D.propTexture(kind), height=art.height*6.6*s, unit=height/art.size;
      Figures.shadow(ctx,p.x,p.y,Math.max(11*s,art.height*2*s),7*s,.63);
      ctx.drawImage(art.canvas,p.x-art.center*unit,p.y-art.base*unit,art.canvas.width*unit,art.canvas.height*unit);
    }else{
      const face=kind==='reeds'?'#6a6852':'#69666b';
      Figures.shadow(ctx,p.x,p.y,30*s,10*s,.67);
      Figures.poly(ctx,'#42414a',[p.x-25*s,p.y-3*s,p.x-18*s,p.y-19*s,p.x+7*s,p.y-26*s,p.x+23*s,p.y-13*s,p.x+27*s,p.y-2*s,p.x+5*s,p.y+7*s]);
      Figures.poly(ctx,face,[p.x-18*s,p.y-19*s,p.x+7*s,p.y-26*s,p.x+23*s,p.y-13*s,p.x-1*s,p.y-14*s,p.x-9*s,p.y-5*s]);
      Figures.path(ctx,'#a19a8755',.8*s,[p.x-17*s,p.y-19*s,p.x+7*s,p.y-25*s,p.x+17*s,p.y-19*s]);
      if(kind==='reeds')for(let i=-3;i<=3;i++)Figures.path(ctx,'#9d8b627c',1.2*s,[p.x+i*5*s,p.y,p.x+i*6*s,p.y-(19+Math.abs(i)*3)*s]);
    }
  }
  function displayUnit(unit,action,t){
    if(unit.side==='foe'&&hidden(unit)&&action?.actor!==unit)return;
    let pos={x:unit.x,y:unit.y},pose={fold:true},dead=unit.c.dead,down=unit.c.hp<=0;
    if(action?.actor===unit){
      if(action.family==='move'){
        pos={x:action.origin.x+(action.to.x-action.origin.x)*t,y:action.origin.y+(action.to.y-action.origin.y)*t};
        pose.walk=Math.sin(t*Math.PI*2)*.83;
      }else{
        const heavy=['club','axe','boulder'].includes(action.family);
        const ranged=['bolt','arrow','thrown','boulder'].includes(action.family);
        const anticipation=heavy?.4:.28;
        const pre=t<anticipation?-Math.sin(t/anticipation*Math.PI*.5):0;
        const swing=t>=anticipation?Math.sin((t-anticipation)/(1-anticipation)*Math.PI):0;
        pose.arm=pre*(ranged?.95:heavy?1.16:.7)+swing*(heavy?1.36:1.02);
        pose.lean=pre*(heavy?.58:.36)+swing*(action.family==='thrust'?1.27:action.family==='bite'?.92:.5);
        pose.raise=heavy?Math.max(0,-pre)*.75:0;
        if(action.family==='gaze')pose.look=.7;
        if(action.family==='breath'){pose.raise=-.4*swing;pose.lean=.8*swing;}
        if(action.family==='hide')pose.lean=-.4*swing;
      }
    }
    const p=projector(pos.x,pos.y), s=B.iso.scale;
    const figureHeight=unit.fig.tall*7.6*s;
    Figures.shadow(ctx,p.x,p.y,Math.max(9*s,figureHeight*.43),7*s,.63);
    if(!dead){
      const ringColor=unit===B.actor?'#f2d28f':col[unit.side];
      ctx.strokeStyle=ringColor;ctx.lineWidth=(unit===B.actor?2:1.3)*s;
      ctx.beginPath();ctx.ellipse(p.x,p.y,Math.max(10*s,figureHeight*.34),Math.max(4*s,figureHeight*.14),0,0,Math.PI*2);ctx.stroke();
    }
    let direction=unit.side==='pc'?1:3;
    if(action?.actor===unit&&action.to)direction=action.to.x-action.origin.x+action.origin.y-action.to.y>=0?1:3;
    ctx.globalAlpha=hidden(unit)?.52:dead?.53:B.night?.81:1;
    const missile=action?.actor===unit&&action.weapon?.t==='r';
    const missileName=action?.weapon?.base||action?.weapon?.name;
    const figure=missile?{...unit.fig,gear:[missileName,...(unit.fig.gear||[])]}:unit.fig;
    if(unit.fx.sleep&&!down){pose.lean=-.61;pose.raise=-.65;}
    Figures.drawFig(ctx,figure,p.x,p.y,figureHeight,{dir:direction,pose,shadow:false,dead,down:down&&!dead});
    ctx.globalAlpha=1;
    if(dead)return;
    const width=Math.max(18*s,unit.fig.tall*4*s), top=p.y-(down?17*s:figureHeight+5*s)-(unit.fig.hover||0)*7.6*s;
    ctx.fillStyle='#0c1016';ctx.fillRect(p.x-width/2-1,top-1,width+2,4*s+2);
    ctx.fillStyle=col[unit.side];ctx.fillRect(p.x-width/2,top,width*EF.clamp(unit.c.hp/unit.c.maxhp,0,1),3.5*s);
    if(unit.fx.flee||unit.fx.hold||unit.fx.sleep||unit.fx.web||down||unit.c.poison){
      ctx.fillStyle='#eee2c6';ctx.font=Math.max(8,10*s)+'px system-ui';ctx.textAlign='center';
      ctx.fillText(down?(unit.c.stable?'stable':'down'):unit.fx.flee?'fleeing':unit.fx.sleep?'asleep':unit.fx.web?'webbed':unit.c.poison?'venom':'held',p.x,top-5*s);
    }
  }
  function arc(c,center,radius,start,end,col,width){
    c.beginPath();c.arc(center.x,center.y,Math.max(0,radius),start,end);c.strokeStyle=col;c.lineWidth=width;c.stroke();
  }
  function visual(effect,t){
    const {scale:s}=B.iso, p=projector(effect.origin.x,effect.origin.y), goal=effect.to||effect.origin, q=projector(goal.x,goal.y);
    const family=effect.family, visible=Math.max(0,Math.min(1,t)), contact=effect.contact;
    const ax=p.x,ay=p.y-25*s,bx=q.x,by=q.y-18*s;
    const travel=EF.clamp((visible-.28)/(contact-.28||.2),0,1);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const seed=Dice.seed(effect.variant||48);
    const tint=effect.fxColor||'#d9bae8';
    const pts=effect.cells||[];
    if(family==='move')return;
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    if(!reduced){
      if(['blade','axe','club','thrust','claw','bite'].includes(family)&&visible>.28&&visible<.83){
        const f=(visible-.28)/.55, tx=(ax+bx)*.5, ty=(ay+by)*.5;
        const ang=Math.atan2(by-ay,bx-ax),size=(family==='club'?34:family==='thrust'?19:28)*s;
        if(family==='thrust')Figures.path(ctx,'#e9d6ad95',2*s,[tx-14*s*Math.cos(ang),ty-14*s*Math.sin(ang),tx+26*s*f*Math.cos(ang),ty+26*s*f*Math.sin(ang)]);
        else {
          ctx.globalAlpha=Math.sin(f*Math.PI)*.85;
          const reach=family==='bite'?.55:family==='club'?1.6:1;
          arc(ctx,{x:tx+9*s*Math.cos(ang),y:ty+6*s},size,ang-1.55+f,ang+reach*.7+f,'#f1c899',family==='club'?4*s:2*s);
          if(family==='claw')arc(ctx,{x:tx+8*s,y:ty+3*s},size*.76,ang-1.2+f,ang+.45+f,'#dfa998',1.9*s);
          ctx.globalAlpha=1;
        }
      }
      if(['arrow','bolt','thrown','boulder','missiles','stone','acid','projectile'].includes(family)&&visible>.26&&visible<contact+.045){
        const n=family==='missiles'?(effect.count||1):family==='stone'?3:1;
        for(let i=0;i<n;i++){
          const a=EF.clamp(travel-i*.09,0,1), x=ax+(bx-ax)*a,
            y=ay+(by-ay)*a-Math.sin(a*Math.PI)*(family==='boulder'?51:family==='arrow'?19:family==='bolt'?5:17)*s+(i-n/2)*5*s;
          const angle=Math.atan2(by-ay,bx-ax);
          if(family==='arrow'||family==='bolt'){
            Figures.path(ctx,'#e7cb99',1.7*s,[x-Math.cos(angle)*17*s,y-Math.sin(angle)*17*s,x,y]);
          }else if(family==='boulder'){
            Figures.shadow(ctx,x,p.y+(q.y-p.y)*a,11*s,4*s,.65);
            Figures.poly(ctx,'#ae9780',[x-8*s,y-4*s,x-3*s,y-9*s,x+7*s,y-5*s,x+9*s,y+3*s,x+1*s,y+7*s,x-7*s,y+5*s],'#635449',s);
          }else{
            Figures.oval(ctx,x,y,(family==='projectile'?7:3.6)*s,3.1*s,family==='acid'?'#c4db79':tint,angle);
            Figures.path(ctx,tint+'82',1.7*s,[x-13*s*Math.cos(angle),y-9*s*Math.sin(angle),x,y]);
          }
        }
      }
      if(['gaze','lightning','chain','deathline'].includes(family)&&visible>.34&&visible<.78){
        const nodes=[p,...(family==='chain'?pts.map(cell=>projector(cell.x,cell.y)):family==='lightning'?pts.map(cell=>projector(cell.x,cell.y)):[q])];
        const out=[];
        nodes.forEach((n,i)=>{
          out.push(n.x,n.y-22*s);
          if(i<nodes.length-1&&family!=='gaze'&&family!=='deathline'){
            const next=nodes[i+1];out.push((n.x+next.x)*.5+(seed()-.5)*15*s,(n.y+next.y)*.5-22*s+(seed()-.5)*13*s);
          }
        });
        ctx.globalAlpha=Math.min(1,(.79-visible)*3.1);
        Figures.path(ctx,family==='deathline'?'#714564':tint,5.2*s,out);
        Figures.path(ctx,'#f8f0e5',1.5*s,out);
        ctx.globalAlpha=1;
      }
      if(['breath','cone','spray','cold'].includes(family)&&visible>.24&&visible<.86){
        for(const cell of pts){
          const a=projector(cell.x,cell.y), frac=d2(effect.origin,cell)/Math.max(1,effect.range||5);
          if(travel+.15<frac)continue;
          for(let i=0;i<3;i++){
            const amount=EF.clamp(1-Math.abs(travel-frac),.2,.9);
            const x=a.x+(seed()-.5)*18*s,y=a.y-(seed()*22+3)*s;
            ctx.globalAlpha=amount*.55*(1-visible);
            Figures.oval(ctx,x,y,(3+seed()*18)*s,(3+seed()*10)*s,family==='spray'?['#e389b6','#eed489','#80c6d4'][i]:tint);
          }
        }ctx.globalAlpha=1;
      }
    }
    if(effect.spell&&!reduced)spellMotion(effect,visible,travel,p,q,s,seed,tint);
    if(visible>=contact){
      const impact=EF.clamp((visible-contact)/Math.max(.1,1-contact),0,1);
      const targets=effect.outcomes||[];
      for(const result of targets){
        const at=projector(result.x,result.y), cx=at.x,cy=at.y-17*s;
        ctx.globalAlpha=1-impact*.85;
        const damage=result.damage||0;
        if(damage||result.heal||result.condition||result.ward){
          const r=(5+impact*(family==='projectile'||family==='meteor'?43:26))*s;
          if(['word','turn','hands','armor','ward','resist','armorplate','aid','wake','relief'].includes(family)){
            arc(ctx,{x:cx,y:cy},r,0,Math.PI*2,tint,1.8*s);
            if(family!=='wake')Figures.path(ctx,tint,1.4*s,[cx-r*.7,cy,cx+r*.7,cy,cx,cy,cx,cy-r*.7,cx,cy+r*.7]);
          }else if(['zone','web','black','dispel','restraint','silence','time','mirror'].includes(family)){
            for(let i=0;i<6;i++){
              const x=cx+Math.cos(i*Math.PI/3)*r,y=cy+Math.sin(i*Math.PI/3)*r*.68;
              Figures.path(ctx,tint,1.1*s,[x,y,cx,cy-9*s]);
            }
          }else if(!reduced){
            for(let i=0;i<(family==='boulder'?14:9);i++){
              const a=seed()*Math.PI*2,n=(.28+seed()*.91)*r;
              const x=cx+Math.cos(a)*n,y=cy+Math.sin(a)*n*.63;
              Figures.path(ctx,family==='boulder'?'#c4a48b':tint,Math.max(.5,(1.6-impact)*s),[x,y,x+Math.cos(a)*6*s,y+Math.sin(a)*5*s]);
            }
          }
        }
        const text=result.label||(damage?'−'+damage:result.heal?'+'+result.heal:result.condition||'');
        if(text){
          ctx.font='bold '+Math.max(11,20*s)+'px Georgia';ctx.textAlign='center';
          ctx.strokeStyle='#15131a';ctx.lineWidth=3.5*s;
          const py=cy-(13+impact*25)*s;ctx.strokeText(text,cx,py);
          ctx.fillStyle=damage?'#ffbd91':result.heal?'#b8df9c':tint;ctx.fillText(text,cx,py);
        }
      }
    }
    ctx.restore();
  }
  function spellMotion(effect,t,travel,p,q,s,rng,tint){
    const id=effect.spell, contact=effect.contact, progress=EF.clamp((t-contact)/(1-contact),0,1);
    const phase=Math.sin(Math.PI*t), family=effect.family;
    const cells=effect.cells||[];
    const spots=cells.map(cell=>projector(cell.x,cell.y));
    const ring=(x,y,r,z=0)=>arc(ctx,{x,y:y-z},r,0,Math.PI*2,tint,Math.max(.9,s*1.6));
    ctx.globalAlpha=phase*.72;
    if(id==='fireball'||id==='delayed'){
      if(t>=contact){
        const r=(12+progress*(id==='delayed'?61:50))*s;
        const g=ctx.createRadialGradient(q.x,q.y-9*s,0,q.x,q.y-9*s,r);
        g.addColorStop(0,id==='delayed'?'#fff4ce':'#ffe4a8');
        g.addColorStop(.42,'#de7b46c8');g.addColorStop(1,'#bc574300');
        Figures.oval(ctx,q.x,q.y-12*s,r,r*.82,g);
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6;
          const w=r*(.4+rng()*.62);
          Figures.oval(ctx,q.x+Math.cos(a)*w,q.y-9*s+Math.sin(a)*w*.43,6*s*(1-progress),4*s,'#df9a67');
        }
      }else if(id==='delayed'&&travel>.5)ring(p.x+(q.x-p.x)*travel,p.y+(q.y-p.y)*travel,(4+travel*6)*s,19*s);
    }else if(id==='meteor'){
      const nearest=spots.slice().sort((a,b)=>Math.abs(a.x-q.x)+Math.abs(a.y-q.y)-Math.abs(b.x-q.x)-Math.abs(b.y-q.y));
      for(const [i,point] of nearest.slice(0,4).entries()){
        const u=EF.clamp(travel+i*.05,0,1), y=point.y-(1-u)*(101+i*17)*s;
        Figures.shadow(ctx,point.x,point.y,13*s,4*s,u*.8);
        Figures.path(ctx,'#efae78',3.1*s,[point.x+14*s,y-23*s,point.x,y]);
        Figures.oval(ctx,point.x,y,5.4*s,3.8*s,'#eac48d');
        if(t>=contact)ring(point.x,point.y,(9+progress*25)*s);
      }
    }else if(id==='flamestrike'){
      if(t>.27){
        const end=q.y-(1-travel)*110*s;
        Figures.path(ctx,'#ca6f45',13*s,[q.x,end-70*s,q.x,end]);
        Figures.path(ctx,'#ffe0a1',3*s,[q.x-2*s,end-64*s,q.x+2*s,end-34*s,q.x,end]);
        if(t>=contact)ring(q.x,q.y,(8+25*progress)*s);
      }
    }else if(id==='icestorm'){
      for(const x of spots)if(t>.25){
        const y=x.y-(1-travel)*(34+rng()*54)*s;
        Figures.poly(ctx,'#dde7e4',[x.x,y-8*s,x.x+3*s,y-2*s,x.x-4*s,y+7*s,x.x-5*s,y+1*s]);
      }
    }else if(['web','stinking','cloudkill','incendiary','bladebarrier','silence'].includes(id)){
      if(t>.39){
        for(const x of spots){
          if(id==='web'){
            Figures.path(ctx,tint,.8*s,[x.x-23*s,x.y+5*s,q.x,q.y-17*s,x.x+14*s,x.y+7*s]);
          }else if(id==='bladebarrier'){
            const a=t*Math.PI*5+(x.x%5);
            Figures.poly(ctx,'#eee2c2',[x.x-5*s,x.y+7*s,x.x+Math.cos(a)*17*s,x.y+Math.sin(a)*13*s,x.x+3*s,x.y+4*s]);
          }else if(id==='silence'){
            ctx.setLineDash([2*s,4*s]);ring(x.x,x.y,(5+travel*10)*s);ctx.setLineDash([]);
          }else{
            const size=id==='cloudkill'?15:id==='incendiary'?10:7;
            Figures.oval(ctx,x.x+(rng()-.5)*18*s,x.y-(id==='stinking'?3:9)*s,size*s,size*.34*s,tint);
            if(id==='incendiary'&&t>contact)Figures.path(ctx,'#ffb780',1.4*s,[x.x-3*s,x.y-8*s,x.x,x.y-17*s,x.x+4*s,x.y-11*s]);
          }
        }
      }
    }else if(['haste','slow','mirror','invisibility'].includes(id)){
      for(const cell of spots){
        const sign=id==='slow'?-1:1;
        for(let i=0;i<(id==='mirror'?4:3);i++){
          ctx.globalAlpha=phase*(.55-i*.09);
          const off=(i-1)*sign*11*s;
          ring(cell.x+off,cell.y,(7+i*3)*s,18*s+off*.4);
        }
      }
    }else if(['sleep','spook','scare','fear','blindness','causeblind','command','pwstun','pwblind','pwkill','holyword'].includes(id)){
      for(const cell of spots){
        const a=t*Math.PI*1.5, y=cell.y-17*s;
        if(id==='sleep'){
          for(let i=0;i<7;i++)Figures.oval(ctx,cell.x+(rng()-.5)*28*s,y-(1-t)*27*s+rng()*8*s,1.7*s,1.3*s,tint,a);
        }else if(['blindness','causeblind','pwblind'].includes(id)){
          Figures.path(ctx,'#443340',4*s,[cell.x-7*s,y-6*s,cell.x+7*s,y-6*s]);
        }else if(['spook','scare','fear'].includes(id)){
          Figures.oval(ctx,cell.x+Math.sin(a)*11*s,cell.y+2*s,20*s,4*s,'#4d3d57');
        }else {
          ctx.font=Math.max(11,20*s)+'px Georgia';ctx.fillStyle=tint;ctx.textAlign='center';
          ctx.fillText({command:'⊘',pwstun:'⟡',pwkill:'✧',holyword:'✦'}[id],cell.x,y-19*s);
          if(t>=contact)ring(cell.x,cell.y,(13+progress*18)*s);
        }
      }
    }else if(family==='wake'||family==='relief'||family==='aid'||family==='armorplate'||family==='ward'){
      const count=family==='armorplate'?4:id==='heal'?8:id==='curecritical'?7:id==='cureserious'?6:4;
      for(const cell of spots){
        const radius=(9+Math.sin(t*Math.PI)*17)*s;
        for(let i=0;i<count;i++){
          const a=i*Math.PI*2/count+t*.7;
          const x=cell.x+Math.cos(a)*radius,y=cell.y-18*s+Math.sin(a)*radius*.71;
          if(family==='armorplate')Figures.poly(ctx,tint,[x-2*s,y,x+6*s,y-4*s,x+8*s,y-2*s,x+3*s,y+4*s]);
          else if(family==='ward')ring(x,y,3.3*s);
          else {
            ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(cell.x+Math.sin(a)*9*s,cell.y-27*s,cell.x,cell.y-14*s);
            ctx.strokeStyle=tint;ctx.lineWidth=(id==='heal'?1.4:.9)*s;ctx.stroke();
          }
        }
      }
    }
    ctx.globalAlpha=1;
  }
  function draw(){
    if(!B||!B.iso||canvas.hidden)return;
    if(!B.static)terrain(B);
    ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(B.static,0,0);
    const {hw,hh,scale}=B.iso;
    if(B.actor?.side==='pc'&&!B.auto&&!B.busy&&!B.aim&&alive(B.actor)){
      for(const [k] of reach(B.actor).cost){
        const p=point(k);if(p.x===B.actor.x&&p.y===B.actor.y)continue;
        diamond(ctx,projector(p.x,p.y),hw*.96,hh*.96,'#608cc533','#8eb5df63',scale*.8);
      }
    }
    for(const zone of B.zones) for(const p of zone.cells){
      diamond(ctx,projector(p.x,p.y),hw*.96,hh*.96,zone.color||'#a39abc45','#b8a4bc48',scale*.65);
    }
    if(B.aim){
      const pick=preview(B.aim,B.aim.cursor);
      for(const p of pick.cells){
        diamond(ctx,projector(p.x,p.y),hw*.96,hh*.96,'#dc9d5860','#fed2a3bb',scale*1.25);
      }
      const at=B.aim.cursor;
      if(at&&at.x>=0&&at.x<W&&at.y>=0&&at.y<H)diamond(ctx,projector(at.x,at.y),hw*.96,hh*.96,pick.reason?'#c65f5655':'#e2c48352',pick.reason?'#d87d74':'#f2dc9d',1.8*scale);
    }
    const sprites=[...Array.from(B.blocks,([k])=>({p:point(k),kind:B.blocks.get(k)})),
      ...B.units.filter(onBoard).map(u=>({p:u,unit:u}))];
    sprites.sort((a,b)=>a.p.x+a.p.y-b.p.x-b.p.y||Number(!a.unit)-Number(!b.unit));
    for(const object of sprites) if(object.unit)displayUnit(object.unit,B.animation,B.animation?.t||0);else obstacle(projector(object.p.x,object.p.y),object.kind);
    if(B.animation)visual(B.animation,B.animation.t);
  }
  function animate(record,apply){
    const b=B;
    if(!b)return Promise.resolve([]);
    b.animation=record;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ms=speed==='Instant'?0:speed==='Fast'?Math.round(record.ms*.39):b.auto?Math.round(record.ms*.72):record.ms;
    const duration=reduced?Math.min(120,ms):ms, begin=performance.now();
    record.contact=record.contact??.55;
    let fired=false,fin=false,frameId,timeout, outcomes=[];
    return new Promise(resolve=>{
      function contact(){
        if(fired||B!==b)return;
        fired=true;outcomes=apply()||[];record.outcomes=outcomes;
        UI.party();
      }
      function finish(){
        if(fin)return;
        fin=true;cancelAnimationFrame(frameId);clearTimeout(timeout);
        if(B===b){contact();b.animation=null;draw();}
        resolve(outcomes);
      }
      function loop(now){
        if(B!==b||fin){finish();return;}
        record.t=duration?EF.clamp((now-begin)/duration,0,1):1;
        if(record.t>=record.contact)contact();
        draw();
        if(record.t<1)frameId=requestAnimationFrame(loop);else finish();
      }
      record.t=0;
      if(!duration){finish();return;}
      frameId=requestAnimationFrame(loop);timeout=setTimeout(finish,duration+55);
    });
  }
  const outcome=(u,data={})=>({x:u.x,y:u.y,id:u.id,...data});
  function protectedBy(u,id){
    const worn=flags(u);
    if(worn.freeAction||u.fx.freeaction)if(['hold','web','paralyze','slow','grab'].includes(id))return true;
    const word={fear:'noFear',paralyze:'noParalysis',poison:'noPoison',drain:'noDrain',gaze:'noGaze'}[id];
    return Boolean(word&&worn[word])||Boolean(trait(u,'immune')?.includes(id));
  }
  function damage(u,amount,element,source){
    let n=Math.max(0,Math.floor(amount));
    if(element){
      if(protectedBy(u,element)){roundLog(u.name+' is immune to '+element+'.','secondary');return 0;}
      if(trait(u,'vulnerable')?.includes(element))n=Math.ceil(n*1.5);
      const fx=flags(u), mark={fire:'fireproof',cold:'coldproof',lightning:'stormproof'}[element];
      if(mark&&(fx[mark]||u.fx[mark]||u.c.fx?.until?.[mark]||u.fx.resist&&element!=='lightning'))n=Math.ceil(n/2);
      if(n>0&&['fire','acid'].includes(element))u.fx.burned=2;
    }
    if(source&&warded(u,source)){roundLog(u.name+'’s ward absorbs part of the damage.','magic');n=Math.floor(n/2);}
    const taken=Rules.hurt(u.c,n);
    if(taken){
      delete u.fx.sleep;
      u.hitRound=B.round;
      if(u.side==='foe'&&u.c.hp<=0){
        u.c.dead=true;u.slain=true;
      }
      if(u.c.dead)roundLog(u.name+' falls.','bad');
      else if(u.c.hp<=0)roundLog(u.name+' is down and bleeding.','bad');
    }
    return taken;
  }
  function conditions(u,effect,duration){
    if(protectedBy(u,effect))return false;
    if(effect==='haste')delete u.fx.slow;
    if(effect==='slow'&&u.fx.haste){delete u.fx.haste;return true;}
    u.fx[effect]=Math.max(Number(u.fx[effect])||0,duration);
    return true;
  }
  function saved(target,index,opt={}){
    const result=Rules.save(target.c,index,opt);
    if(result.resisted)roundLog(target.name+' resists the magic.','magic');
    else roundLog(target.name+' saves '+result.roll+' vs '+result.target+(result.success?' · success.':' · failed.'),'secondary');
    return result.success;
  }
  function weaponFor(actor,target,forced){
    const adj=king(actor,target)<=1, st=pcStats(actor);
    if(adj&&!forced){
      const normal=st?Math.floor(st.attacks)+(st.attacks%1&&B.round%2===0?1:0):0;
      const off=actor.side==='pc'&&st.offhand&&actor.used%(normal+1)===normal;
      if(off)return {name:'Off-hand blade',base:'dagger',t:'w',dmg:'1d6',dmgL:'1d6',speed:3,off:true};
      return st?st.weapon:{name:actor.c.fig?.gear?.find(s=>/sword|club|axe|mace|staff|spear/.test(s))||'Natural attack',
        dmg:actor.c.atk?.[actor.used%actor.c.atk.length]||'1d4',t:'w',blunt:Boolean(actor.c.fig?.gear?.some(s=>/mace|club|hammer|staff/.test(s)))};
    }
    if(st)return st.gear.missile;
    return actor.c.ranged?{...actor.c.ranged,t:'r'}:null;
  }
  function threatAdj(actor){
    return foes(actor).some(v=>!hidden(v)&&king(v,actor)<=1);
  }
  function attackReason(actor,target,forceRanged=false){
    if(!alive(actor))return 'This actor cannot attack.';
    if(!alive(target)||target.side===actor.side||hidden(target))return 'Choose a visible enemy.';
    if(king(actor,target)<=1&&!forceRanged)return '';
    const weapon=weaponFor(actor,target,true);
    if(!weapon)return 'An adjacent foe or a ready missile weapon is required.';
    if(threatAdj(actor))return 'An adjacent enemy prevents missile fire.';
    if(d2(actor,target)>weapon.range[2]*3)return 'The target is out of missile range.';
    if(!sight(actor,target))return 'The shot is blocked.';
    return '';
  }
  function shortAttack(actor,target){
    const w=actor.side==='pc'?pcStats(actor).weapon:weaponFor(actor,target,false);
    return w||Rules.fist;
  }
  function combatSave(u,index,magic=false,mod=0,mental=false){
    return saved(u,index,{magic,mod:mod+(u.fx.bless?1:0)+(u.fx.prayer?Math.sign(u.fx.prayer):0),mental});
  }
  function delayPoison(target,source,poison){
    if(protectedBy(target,'poison')||combatSave(target,0,false,poison.mod||0))return false;
    if(target.side!=='pc'){
      if(poison.k==='die')damage(target,target.c.hp+20,'poison',source);
      else if(poison.k==='para')conditions(target,'paralyze',Dice.roll(poison.dmg)||2);
      else damage(target,Dice.roll(poison.dmg),'poison',source);
      return true;
    }
    target.c.poison={at:EF.game.time+15+Dice.die(15),k:poison.k,dmg:poison.dmg,mod:poison.mod||0};
    roundLog(target.name+' is poisoned. The venom takes effect at '+EF.stamp(target.c.poison.at)+'.','bad');
    return true;
  }
  function traitHit(actor,target){
    const t=actor.c.traits||{};
    if(t.poison)delayPoison(target,actor,t.poison);
    if(t.paralyze&&!(target.c.race==='elf'&&hasTag(actor,'undead'))&&!protectedBy(target,'paralyze')&&!combatSave(target,0))
      conditions(target,'paralyze',Dice.roll(t.paralyze));
    if(t.drain&&target.side==='pc'&&!protectedBy(target,'drain')){
      Rules.levelDrain(target.c,t.drain);roundLog(target.name+' loses '+t.drain+' level'+(t.drain!==1?'s':'')+'.','bad');
    }
    if(t.weaken&&target.side==='pc')target.c.fx.weaken=(target.c.fx.weaken||0)+t.weaken;
    if((t.grab||t.web)&&!protectedBy(target,'hold')&&!combatSave(target,4))conditions(target,'web',t.grab?Dice.roll(t.grab):2);
    if(t.hug&&target.fx.web)damage(target,Dice.roll(t.hug),null,actor);
    if(t.swallow&&Dice.die(20)>=18&&!combatSave(target,3)){conditions(target,'hold',3);target.fx.swallowed=3;}
    if(t.fear&&!protectedBy(target,'fear')&&!combatSave(target,4,true,0,true))conditions(target,'flee',2);
    if(t.petrify&&!combatSave(target,2)){target.c.lost=true;damage(target,target.c.hp+10,null,actor);}
    if((t.slowTouch||t.slow)&&!combatSave(target,4))conditions(target,'slow',3);
    if(t.rust&&target.side==='pc'){
      const slot=['armor','shield','melee'].find(k=>{const i=EF.item(target.c.eq[k]);return i&&!i.bonus&&!i.silver;});
      if(slot){roundLog(EF.itemName(target.c.eq[slot])+' rusts away.','bad');delete target.c.eq[slot];}
    }
  }
  function strike(actor,target,opt={}){
    const weapon=opt.weapon||(opt.opportunity?shortAttack(actor,target):weaponFor(actor,target,opt.ranged))||Rules.fist;
    const ranged=weapon.t==='r', family=weaponClass(weapon,actor.used), [visual,ms]=motion[family];
    const record={family:visual,ms,variant:B.round*79+actor.x*13+target.y,actor,origin:{x:actor.x,y:actor.y},to:{x:target.x,y:target.y},weapon,contact:ranged?.67:.55};
    const wasHidden=hidden(actor);
    return animate(record,()=>{
      delete actor.fx.hidden;delete actor.fx.invisible;
      if(actor.c.fx.until)delete actor.c.fx.until.invisible;
      const st=pcStats(actor), tst=pcStats(target), bonuses=st?.fx||{};
      const targetTags=tags(target), favored=st&&actor.c.cls==='R'&&targetTags.includes(actor.c.foe), base=weapon.bonus||0;
      const spec=st&&st.specialized&&!ranged&&!weapon.off;
      let hit=(ranged?st?.missile:st?.hit)||0, bonusDamage=(ranged?0:st?.damage)||0;
      hit+=base+(bonuses.hit||0)+(spec?1:0);
      bonusDamage+=base+(bonuses.dmg||0)+(spec?2:0);
      if(favored){hit+=4;if(!ranged)bonusDamage+=actor.c.lvl;}
      if(st){
        if(actor.c.race==='elf'&&['longsword','shortsword','longbow','shortbow'].includes(weapon.base))hit++;
        if(actor.c.race==='halfling'&&(weapon.base==='sling'||weapon.thrown))hit++;
        if(['dwarf','gnome'].includes(actor.c.race)&&targetTags.some(k=>['goblin','orc','kobold','bugbear'].includes(k)))hit++;
      }
      if(ranged){
        const dist=d2(actor,target), range=weapon.range;
        hit-=dist<=range[0]*3?0:dist<=range[1]*3?2:5;
      }
      if(warded(target,actor)||target.fx.ward&&hasTag(actor,'evil'))hit-=2;
      if(warded(actor,target))hit+=1;
      if(tst&&['dwarf','gnome'].includes(target.c.race)&&['L','H','G'].includes(actor.c.size))hit-=4;
      if(foes(actor).some(t=>t.c.cls==='P'&&king(t,actor)<=1)&&hasTag(actor,'evil'))hit--;
      const behind=allies(actor).some(t=>t!==actor&&alive(t)&&t.x===target.x+(target.x-actor.x)&&t.y===target.y+(target.y-actor.y));
      const backstab=actor.c.cls==='T'&&!ranged&&(wasHidden||behind);
      if(backstab)hit+=4;
      else if(wasHidden)hit+=2;
      hit+=(actor.fx.prayer?Math.sign(actor.fx.prayer):0)+(actor.fx.bless?1:0)-(actor.fx.blind||actor.c.fx.blind?4:0)+(opt.opportunity?2:0)+(actor.charged?2:0);
      actor.charged=false;
      const face=tst?.ac??target.c.ac;
      const ac=face-(ranged?(tst?.fx.missileAc||0):0)-(target.fx.shield?Math.max(0,face-4):0)-(target.fx.vestment?2:0)
        +(target.fx.blind||target.c.fx.blind?2:0);
      const needed=(st?.thac0??actor.c.thac0)-ac, roll=Dice.die(20);
      const clear=helpless(target)||roll===20||roll!==1&&roll+hit>=needed;
      roundLog(actor.name+' '+(opt.opportunity?'strikes as '+target.name+' withdraws':ranged?'shoots at '+target.name:'strikes '+target.name)+'. '+roll+' '+UI.signed(hit)+' vs '+needed+(backstab?' · backstab':'')+(roll===20?' · natural 20':'')+'.',clear?'':'secondary');
      if(!clear){roundLog('Miss.','secondary');return [outcome(target,{label:'Miss'})];}
      if(target.fx.mirror){
        if(Dice.die(target.fx.mirror+1)>1){target.fx.mirror--;roundLog('An image of '+target.name+' breaks.','magic');return [outcome(target,{label:'Image',ward:true})];}
      }
      if(target.fx.stoneskin){target.fx.stoneskin--;roundLog('Stoneskin absorbs the blow.','magic');return [outcome(target,{label:'Stoneskin',ward:true})];}
      if(trait(target,'blink')&&Dice.die(4)===1){roundLog(target.name+' flickers away from the blow.','magic');return [outcome(target,{label:'Blink',ward:true})];}
      const need=trait(target,'need'), enchanted=weapon.bonus||0;
      if(need==='silver'&&!weapon.silver&&!enchanted||typeof need==='number'&&enchanted<need&&!trait(actor,'need')){
        roundLog('The weapon has no effect against '+target.name+'.','secondary');return [outcome(target,{label:'No effect',ward:true})];
      }
      const large=['L','H','G'].includes(target.c.size), rolled=Dice.roll(large?weapon.dmgL||weapon.dmg:weapon.dmg);
      const bonus=Math.max(base,...Object.entries(weapon.vs||{}).filter(([tag])=>targetTags.includes(tag)).map(([,n])=>n))-base;
      const multiplier=backstab?actor.c.lvl>=13?5:actor.c.lvl>=9?4:actor.c.lvl>=5?3:2:1;
      let n=Math.max(1,rolled*multiplier+bonusDamage+bonus);
      for(const [tag,k] of Object.entries(weapon.slay||{}))if(targetTags.includes(tag))n*=k;
      if(trait(target,'half')==='all'||trait(target,'half')==='blunt'&&!weapon.blunt)n=Math.ceil(n/2);
      if(weapon.special==='vorpal'&&roll===20||weapon.special==='disrupt'&&hasTag(target,'undead')&&!combatSave(target,0,true))n=target.c.hp+10;
      target.hitRound=B.round;
      let dealt=damage(target,n,null,actor);
      if(weapon.extra&&alive(target))dealt+=damage(target,Dice.roll(weapon.extra[0]),weapon.extra[1],actor);
      if(weapon.special==='leech')Rules.heal(actor.c,Math.floor(dealt/2));
      if(target.c.hp>0&&actor.c.traits&&dealt)traitHit(actor,target);
      if(dealt)roundLog(target.name+' takes '+dealt+' damage.',target.side==='pc'?'bad':'good');
      return [outcome(target,{damage:dealt,label:roll===20&&dealt?'20 · −'+dealt:undefined})];
    });
  }
  function footprint(actor,s,target){
    if(['enemy','ally','self'].includes(s.target))return [target];
    if(s.target==='party')return (s.id==='prayer'?B.units.filter(alive):allies(actor).filter(onBoard)).map(u=>({x:u.x,y:u.y}));
    if(s.target==='line'){
      const cells=[];let prior=actor;
      for(const p of lineCells(actor,target)){
        if(!basic(p.x,p.y)||p.x!==prior.x&&p.y!==prior.y&&!basic(prior.x,p.y)&&!basic(p.x,prior.y))break;
        cells.push(p);prior=p;
      }
      return cells;
    }
    const result=[];
    const vector=[target.x-actor.x,target.y-actor.y], length=Math.hypot(...vector)||1;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const p={x,y};
      if(!basic(x,y))continue;
      if(s.target==='cone'){
        const dx=x-actor.x,dy=y-actor.y, forward=(dx*vector[0]+dy*vector[1])/length, side=Math.abs(dx*vector[1]-dy*vector[0])/length;
        if(forward>.1&&forward<=s.range+.1&&side<=.57+forward*.48&&sight(actor,p))result.push(p);
      }else if(d2(p,target)<=(s.radius||1.5)&&sight(target,p))result.push(p);
    }
    return result;
  }
  function affected(actor,s,cells){
    const coords=new Set(cells.map(p=>key(p.x,p.y)));
    return B.units.filter(u=>onBoard(u)&&!u.c.dead&&coords.has(key(u.x,u.y))&&
      (s.target==='ally'||s.target==='self'||s.target==='party'&&s.id!=='prayer'?actor.side===u.side:s.target==='enemy'?actor.side!==u.side:true));
  }
  function preview(aim,target){
    const actor=aim.actor, mode=aim.mode;
    let p=target, cells=[], units=[], reason='';
    if(!p)return {cells,units,reason:'Choose a target.'};
    const unit=occupied(p.x,p.y);
    if(mode==='attack'){
      reason=attackReason(actor,unit);
      return {cells:reason?[]:[p],units:reason?[]:[unit],reason};
    }
    if(['hands','bandage','item'].includes(mode)&&!aim.power?.id){
      const use=aim.power?.use;
      if(use?.k==='ward')return {cells:allies(actor).filter(alive),units:allies(actor).filter(alive),reason:''};
      if(!unit||unit.side!==actor.side||king(actor,unit)>1||unit.c.dead)reason='Choose yourself or an adjacent living ally.';
      else if(mode==='hands'&&unit.c.hp>=unit.c.maxhp)reason='Lay on Hands needs a wounded living ally.';
      else if(mode==='bandage'&&(unit.c.hp>0||unit.c.stable))reason='Choose an adjacent bleeding ally.';
      else if(use?.k==='antidote'&&!unit.c.poison)reason='That companion is not poisoned.';
      if(!reason){cells=[p];units=[unit];}
      return {cells,units,reason};
    }
    const id=aim.id||aim.power?.id, s=EF.spells[id];
    if(!s)return {cells,units,reason:'Choose a spell.'};
    if(s.target==='self')p={x:actor.x,y:actor.y};
    if(!basic(p.x,p.y))return {cells,units,reason:'That square is blocked.'};
    if(!['party','self'].includes(s.target)){
      if(d2(actor,p)>s.range+.001)return {cells,units,reason:'That square is out of range.'};
      if(s.target!=='line'&&!sight(actor,p))return {cells,units,reason:'The line of sight is blocked.'};
    }
    if(['enemy','ally'].includes(s.target)){
      if(!unit||!onBoard(unit)||s.target==='enemy'&&(unit.side===actor.side||hidden(unit)||!alive(unit))||s.target==='ally'&&unit.side!==actor.side)
        return {cells,units,reason:s.target==='ally'?'Choose a living ally.':'Choose a visible enemy.'};
      reason=Casting.targetReason(actor.c,id,unit.c,'battle');
      if(reason)return {cells,units,reason};
    }
    cells=footprint(actor,s,p);units=affected(actor,s,cells);
    if(!cells.length)reason='The footprint stops at the obstruction.';
    if(s.id==='chain'&&units.length){
      const jumps=[units[0]];
      while(jumps.length<5){
        const prior=jumps.at(-1);
        const next=B.units.filter(u=>alive(u)&&u!==actor&&!jumps.includes(u)&&d2(prior,u)<=4.5&&sight(prior,u)).sort((a,b)=>d2(prior,a)-d2(prior,b))[0];
        if(!next)break;
        jumps.push(next);
      }
      cells=jumps.map(u=>({x:u.x,y:u.y}));units=jumps;
    }
    return {cells,units,reason};
  }
  function options(aim){
    const s=EF.spells[aim.id||aim.power?.id], actor=aim.actor;
    if(s?.target==='party'||s?.target==='self'||aim.power?.use?.k==='ward')return [{x:actor.x,y:actor.y}];
    if(aim.mode==='attack'||!s||['enemy','ally'].includes(s.target)){
      return B.units.filter(onBoard).map(u=>({x:u.x,y:u.y})).filter(p=>!preview(aim,p).reason);
    }
    const all=[];
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const p={x,y}, value=preview(aim,p);
      if(!value.reason)all.push({p,score:value.units.reduce((n,u)=>n+(u.side===actor.side?-2:3),0),depth:d2(actor,p)});
    }
    return all.sort((a,b)=>b.score-a.score||a.depth-b.depth).map(v=>v.p);
  }
  const artwork={
    magicmissile:['missiles','#b3d6ed'],magicstone:['stone','#d9be87'],acidarrow:['acid','#bfd27d'],
    burninghands:['cone','#f8a568'],fireball:['projectile','#ffb576'],delayed:['projectile','#ffe6a9'],flamestrike:['column','#f4b56d'],meteor:['meteor','#f7a36e'],
    lightning:['lightning','#bcdff2'],chain:['chain','#c1c9f4'],conecold:['cold','#badbe9'],icestorm:['column','#cce1e6'],
    web:['web','#e2d9ce'],stinking:['zone','#b3b581'],cloudkill:['zone','#97a26b'],incendiary:['zone','#e29b69'],bladebarrier:['zone','#d7c7b2'],silence:['silence','#c6bbd7'],
    sleep:['sleep','#b8c3dd'],colorspray:['spray','#d8afd9'],spook:['fear','#bdadc5'],scare:['fear','#ac96b7'],fear:['cone','#b29ab7'],
    command:['word','#efd798'],holdperson:['restraint','#b5cdd6'],holdpersonc:['restraint','#dbbd8e'],holdmonster:['restraint','#b2b7ed'],
    blindness:['black','#ba9eb7'],causeblind:['black','#c7a18b'],haste:['time','#d4c3ad'],slow:['time','#a9c2d7'],mirror:['mirror','#c5b4d2'],
    invisibility:['mirror','#a6c3bf'],armor:['armorplate','#d2c5a7'],shield:['ward','#b4d6df'],stoneskin:['armorplate','#c7c0ae'],resist:['resist','#b6d3d4'],
    vestment:['ward','#e0bf91'],protevil:['ward','#d2bf8f'],protevil10:['ward','#e4ca94'],freeaction:['relief','#c1daa7'],
    strength:['relief','#f0bf92'],bless:['relief','#edd4a7'],prayer:['relief','#dfc3df'],aid:['aid','#b6d2a7'],removepara:['relief','#b9d5db'],
    dispel:['dispel','#d0c1e9'],dispelc:['dispel','#d4cca8'],
    curelight:['wake','#b8d49c'],cureserious:['wake','#d1d8ae'],curecritical:['wake','#f0db9a'],heal:['wake','#dcf1bd'],
    causelight:['black','#be9995'],causeserious:['black','#c793a4'],causecritical:['black','#d0a2c9'],harm:['black','#d5a0ad'],
    vampiric:['deathline','#b889a8'],slowpoison:['relief','#b6c78e'],neutralize:['wake','#b5d9ad'],cureblind:['wake','#cde6d9'],
    fleshstone:['black','#c0b9ad'],disintegrate:['deathline','#c1a6c5'],deathspell:['black','#d3aacf'],finger:['deathline','#c7a8d3'],
    slayliving:['black','#b59dac'],dispelevil:['dispel','#eccea1'],destruction:['black','#cca3b1'],
    pwstun:['word','#ccbcdf'],pwblind:['word','#c1b8d9'],pwkill:['word','#c9a3c4'],holyword:['word','#f1d395']
  };
  const zoneFx={stinking:['nausea',3,'#9ba46a58'],web:['web',4,'#bbb3aa53'],cloudkill:['cloudkill',4,'#98a05f61'],
    incendiary:['firecloud',3,'#c8835f56'],bladebarrier:['blades',4,'#baada56d'],silence:['silence',4,'#a5a9c75e']};
  function touchZone(zone,u){
    if(!alive(u)||!zone.cells.some(p=>p.x===u.x&&p.y===u.y))return null;
    let damageDone=0,condition='';
    if(zone.id==='silence'){u.fx.silence=1;condition='silenced';}
    else if(zone.id==='cloudkill'){
      if(!protectedBy(u,'poison')&&(u.c.hd||u.c.lvl)<5&&!combatSave(u,0,true))
        damageDone=damage(u,u.c.hp+10,'poison',zone.source);
      else if(!protectedBy(u,'poison'))damageDone=damage(u,Dice.roll('2d6'),'poison',zone.source);
    }else if(zone.id==='incendiary'||zone.id==='bladebarrier'){
      const dmg=Dice.roll(zone.id==='incendiary'?'4d6':'4d8'), half=combatSave(u,3,true);
      damageDone=damage(u,half?Math.ceil(dmg/2):dmg,zone.id==='incendiary'?'fire':null,zone.source);
    }else{
      const kind=zone.id==='web'?'web':'nausea';
      if(!protectedBy(u,kind)&&!combatSave(u,4,true)){conditions(u,kind,kind==='web'?2:1);condition=kind==='web'?'webbed':'nauseated';}
    }
    if(damageDone)roundLog(u.name+' takes '+damageDone+' from '+EF.spells[zone.id].name+'.','magic');
    return outcome(u,{damage:damageDone,condition});
  }
  function spellEffects(actor,id,selection,lvl){
    const spell=EF.spells[id], effect=spell.effect, output=[];
    const targets=selection.units.slice();
    if(zoneFx[id]){
      const [,duration,color]=zoneFx[id], zone={id,left:duration,color,cells:selection.cells,source:actor};
      B.zones.push(zone);
      for(const u of targets){const o=touchZone(zone,u);if(o)output.push(o);}
      return output;
    }
    if(id==='dispel'||id==='dispelc'){
      const positions=new Set(selection.cells.map(p=>key(p.x,p.y)));
      B.zones=B.zones.filter(z=>!z.cells.some(p=>positions.has(key(p.x,p.y))));
      for(const u of targets){
        u.fx={};delete u.c.fx.armor;delete u.c.fx.strength;delete u.c.fx.temp;
        output.push(outcome(u,{condition:'Dispelled'}));
      }
      return output;
    }
    if(id==='sleep'){
      const hd=u=>u.c.hd||u.c.lvl;
      let pool=Dice.roll('2d4');
      for(const u of targets.sort((a,b)=>hd(a)-hd(b))){
        if(protectedBy(u,'sleep')||pool<hd(u)||hd(u)>4.4)continue;
        if(Dice.die(100)<=(u.c.race==='elf'?90:u.c.race==='halfelf'?30:0)){roundLog(u.name+' resists Sleep.','magic');continue;}
        pool-=hd(u);conditions(u,'sleep',5);roundLog(u.name+' falls asleep.','magic');output.push(outcome(u,{condition:'Sleep'}));
      }
      return output;
    }
    let index=0;
    for(const u of targets){
      const c=u.c, hd=c.hd||c.lvl||1;
      let n=0, condition='', heal=0, element='', modifier=0, damageSave=-1, slot;
      if(['heal','armor','strength','delaypoison','neutralize','cureblind'].includes(effect)){
        const before=Math.max(0,c.hp), text=Casting.restore(c,id,lvl,EF.game.time);
        if(id==='heal'){delete u.fx.blind;delete u.fx.paralyze;delete u.fx.hold;}
        if(id==='cureblind')delete u.fx.blind;
        heal=Math.max(0,c.hp-before);if(text)roundLog(text,'magic');condition=heal?'':spell.name;
      }else if(effect==='missiles'){
        if(u.fx.shield){condition='Shield';roundLog(u.name+'’s Shield stops the missiles.','magic');}
        else if(!trait(u,'magicResist')||Dice.die(100)>trait(u,'magicResist'))n=Dice.roll(Math.min(5,Math.ceil(lvl/2))+'d4')+Math.min(5,Math.ceil(lvl/2));
        else condition='Resisted';
      }else if(effect==='stone')n=Dice.roll(hasTag(u,'undead')?'3d4+3':'3d4');
      else if(effect==='acid'){
        n=Dice.roll('2d4');element='acid';
        if(!protectedBy(u,'acid'))u.fx.acid=Math.ceil(lvl/3);
      }else if(['fire','cold','lightning','chain'].includes(effect)){
        element=effect==='chain'?'lightning':effect;
        const dice={burninghands:'1d3+'+(lvl*2),fireball:Math.min(10,lvl)+'d6',delayed:Math.min(20,lvl)+'d6+'+Math.min(20,lvl),
          flamestrike:'6d8',meteor:'20d6',icestorm:'3d10',conecold:Math.min(15,lvl)+'d4+'+Math.min(15,lvl),
          lightning:Math.min(10,lvl)+'d6',chain:Math.max(1,Math.min(lvl,16)-index*3)+'d6'};
        n=Dice.roll(dice[id]);damageSave=4;
      }else if(effect==='vampiric'){
        n=Dice.roll(Math.max(1,Math.floor(lvl/2))+'d6');actor.c.fx.temp=(actor.c.fx.temp||0)+n;
      }else if(effect==='injure'){
        n=id==='harm'?Math.max(0,c.hp-Dice.die(4)):Dice.roll({causelight:'1d8',causeserious:'2d8+1',causecritical:'3d8+3'}[id]);
        if(id==='harm'&&combatSave(u,4,true))n=0;
      }else if(effect==='blind'&&id==='pwblind'){
        if(c.hp<=100&&!protectedBy(u,'blind')){conditions(u,'blind',3);condition='Blind';}
      }else if(id==='pwstun'){
        if(c.hp<=90&&!protectedBy(u,'hold')){conditions(u,'stun',c.hp<=30?4:2);condition='Stunned';}
      }else if(effect==='death'||effect==='petrify'||effect==='banish'){
        const eligible=!(id==='deathspell'&&hd>8||id==='pwkill'&&c.hp>60||effect==='banish'&&!hasTag(u,'undead')&&!hasTag(u,'fiend'));
        if(eligible&&!protectedBy(u,'death')){
          const survived=id!=='pwkill'&&combatSave(u,effect==='petrify'||id==='disintegrate'?2:0,true,id==='finger'?-1:0);
          if(!survived){n=c.hp+11;condition=effect==='petrify'?'Stone':effect==='banish'?'Banished':'Death';if(effect==='petrify')c.lost=true;}
          else if(id==='finger'||id==='slayliving')n=Dice.roll('2d8+1');
        }
      }else if(effect==='holy'){
        if(hasTag(u,'evil')||hasTag(u,'undead')){
          if(hd<5&&!protectedBy(u,'death'))n=c.hp+11;
          else if(hd<9){conditions(u,'stun',3);condition='Stunned';}
          else if(hd<13){conditions(u,'slow',3);condition='Slowed';}
        }
      }else if(['hold','stun','fear','blind','slow'].includes(effect)){
        const blocked=effect==='stun'?protectedBy(u,'hold'):protectedBy(u,effect);
        const qualifies=!(id==='scare'&&hd>6||id==='colorspray'&&hd>lvl+2||
          ['holdperson','holdpersonc'].includes(id)&&!tags(u).some(t=>['humanoid','human','goblin','gnoll','kobold','orc'].includes(t)));
        if(!blocked&&qualifies&&!combatSave(u,4,true,id==='spook'?-2:0,true)){
          slot=effect==='fear'?'flee':effect;
          conditions(u,slot,effect==='blind'?6:effect==='stun'?2:3);condition=UI.titleCase(slot);
          if(effect==='blind')c.fx.blind=true;
        }else condition=blocked?'Immune':'Saved';
      }else if(effect==='aid'){
        c.fx.temp=(c.fx.temp||0)+Dice.die(8);conditions(u,'bless',5);condition='Aid';
      }else if(effect==='prayer'){
        u.fx.prayer=u.side===actor.side?5:-5;condition='Prayer';
      }else if(effect==='removepara'||effect==='freeaction'){
        for(const key of ['paralyze','hold','web','stun','slow'])delete u.fx[key];delete c.fx.paralyze;
        if(effect==='freeaction')conditions(u,effect,6);condition=spell.name;
      }else{
        const duration={shield:5,mirror:Math.min(5,2+Math.floor(lvl/3)),stoneskin:Math.min(8,2+Math.floor(lvl/3)),haste:4,ward:6,bless:5,
          invisible:12,vestment:8,resist:6}[effect]||4;
        conditions(u,effect,duration);condition=spell.name;
      }
      if(n&&damageSave>=0){if(combatSave(u,damageSave,true,modifier)){n=Math.ceil(n/2);condition='Half';}}
      const done=n?damage(u,n,element||null,actor):0;
      if(done)roundLog(u.name+' takes '+done+(element?' '+element:'')+' damage.','magic');
      else if(condition&&!['Shield','Resisted'].includes(condition))roundLog(u.name+' · '+condition+'.','magic');
      output.push(outcome(u,{damage:done,heal,condition,ward:['Shield','Immune','Resisted'].includes(condition),label:done&&condition==='Half'?'Half · −'+done:undefined}));
      index++;
    }
    return output;
  }
  function silenced(u){return B.zones.some(z=>z.id==='silence'&&z.cells.some(p=>p.x===u.x&&p.y===u.y));}
  function spellAction(actor,id,selection,aim){
    const item=aim.itemIndex!==undefined?EF.item(actor.c.inv[aim.itemIndex]):null;
    const monster=actor.side==='foe';
    const reason=Casting.reason(actor.c,id,'battle',{item,monster,actor,round:B.round,silenced:silenced(actor)});
    if(reason)return Promise.resolve({reason});
    if(monster&&!(actor.spells[id]>0))return Promise.resolve({reason:'That power is spent.'});
    const spell=EF.spells[id], [type,color]=artwork[id]||['ward','#d7b6e7'];
    const lvl=aim.power?.lvl||(monster?actor.c.cast.lvl:Rules.castLevel(actor.c));
    const record={actor,origin:{x:actor.x,y:actor.y},to:aim.cursor,cells:selection.cells,family:type,fxColor:color,
      range:spell.range,spell:id,count:Math.min(5,Math.ceil(lvl/2)),variant:B.round*83+id.length*11,
      ms:type==='projectile'?800:type==='lightning'?670:type==='meteor'?930:610,contact:type==='projectile'?.67:.56};
    return animate(record,()=>{
      if(item)Casting.spend(actor.c,aim.itemIndex);
      else if(monster)actor.spells[id]--;
      else actor.c.mem[id]--;
      delete actor.fx.hidden;delete actor.fx.invisible;
      if(actor.c.fx.until)delete actor.c.fx.until.invisible;
      roundLog(actor.name+(item?' uses '+item.name+' to cast ':' casts ')+spell.name+'.','magic');
      if(!item&&!monster&&spell.type==='C'&&Dice.die(100)<=Rules.priestFail(actor.c.wis)){
        roundLog(actor.name+'’s prayer gutters. The copy is spent.','magic');return [outcome(actor,{label:'Prayer failed'})];
      }
      return spellEffects(actor,id,selection,lvl);
    });
  }
  function basicPower(actor,aim,selection){
    const target=selection.units[0], family=aim.mode==='item'?'wake':motion[aim.mode]?.[0]||'hands';
    const record={family,ms:motion[aim.mode]?.[1]||410,actor,origin:{x:actor.x,y:actor.y},to:aim.cursor,
      fxColor:aim.mode==='hands'?'#f2c98f':'#bcd2a1',cells:selection.cells};
    return animate(record,()=>{
      if(aim.mode==='hands'){
        actor.c.layUsed=true;
        const heal=Rules.heal(target.c,2*actor.c.lvl);
        roundLog(actor.name+' lays hands on '+target.name+' for '+heal+' HP.','good');return [outcome(target,{heal})];
      }
      if(aim.mode==='bandage'){
        target.c.hp=0;target.c.stable=true;
        roundLog(actor.name+' bandages '+target.name+'. They are stable at 0 HP.','good');
        return [outcome(target,{label:'Stable'})];
      }
      if(aim.mode==='item'){
        if(!Casting.spend(actor.c,aim.itemIndex))return [];
        const use=aim.power.use, it=aim.item;
        if(use.k==='ward'){
          for(const ally of selection.units)(ally.fx.wards ||= []).push(use.tag);
          roundLog(it.name+' wards the company.','magic');
          return selection.units.map(u=>outcome(u,{condition:'Ward'}));
        }
        const before=Math.max(0,target.c.hp), text=Casting.applyUse(target.c,use,EF.game.time,target.fx);
        roundLog(actor.name+' uses '+it.name+'. '+text,'magic');
        return [outcome(target,{heal:Math.max(0,target.c.hp-before),condition:use.k==='heal'?'':it.name})];
      }
      return [];
    });
  }
  function actionable(){
    return B&&B.actor?.side==='pc'&&!B.busy&&!B.auto&&!B.pending&&alive(B.actor)&&!restricted(B.actor);
  }
  function previewText(){
    if(!B?.aim)return '';
    const p=preview(B.aim,B.aim.cursor);
    if(p.reason)return p.reason;
    const visible=p.units.filter(u=>u.side===B.aim.actor.side||!hidden(u));
    return visible.length?'Affects '+visible.map(u=>u.name+(u.side===B.aim.actor.side?' (ally)':'')).join(', ')+'. Confirm or choose another target.':'Confirm the highlighted area or choose another square.';
  }
  function chooseAim(mode,info={}){
    if(!actionable())return;
    const actor=B.actor;
    if(actor.used&&mode!=='attack'){UI.setHint('Finish the remaining attacks or end the turn.');return;}
    const aim={actor,mode,...info};
    aim.options=options(aim);
    let first=aim.options[0];
    if(mode==='hands'||mode==='item'&&!info.power?.id)
      first=aim.options.find(p=>p.x===actor.x&&p.y===actor.y)||first;
    if(!first){UI.announce(mode==='attack'?'No legal visible target.':'No legal target in range.');return;}
    aim.cursor=first;
    B.aim=aim;canvas.focus({preventScroll:true});renderCommands();draw();
  }
  function aimNext(step){
    const aim=B?.aim;if(!aim)return;
    const i=aim.options.findIndex(p=>p.x===aim.cursor.x&&p.y===aim.cursor.y);
    const index=i<0?(step>0?0:aim.options.length-1):(i+step+aim.options.length)%aim.options.length;
    aim.cursor=aim.options[index];aim.tapped=null;UI.setHint(previewText());draw();
  }
  function cancelAim(){
    if(!B?.aim)return;
    B.aim=null;canvas.focus({preventScroll:true});renderCommands();draw();
  }
  function budget(actor,weapon){
    let n;
    if(actor.side==='pc'){
      const s=pcStats(actor);
      n=weapon.t==='r'?weapon.rof||1:Math.floor(s.attacks)+(s.attacks%1&&B.round%2===0?1:0)+(s.offhand?1:0);
    }else n=weapon.t==='r'?weapon.rof||1:actor.c.atk.length;
    if(flags(actor).haste||actor.fx.haste)n*=2;
    if(actor.fx.slow)n=Math.max(1,Math.ceil(n/2));
    return n;
  }
  async function performAttack(actor,target,opt={}){
    if(attackReason(actor,target))return false;
    const weapon=weaponFor(actor,target);
    if(!actor.used)actor.attacks=budget(actor,weapon);
    if(actor.attacks<=0)return false;
    actor.move=0;actor.attacks--;actor.used++;
    await strike(actor,target,{...opt,weapon});
    return true;
  }
  async function confirmAim(){
    const b=B,aim=b?.aim;if(!aim||b.busy||b.actor!==aim.actor||!alive(aim.actor))return;
    const selection=preview(aim,aim.cursor);
    if(selection.reason){UI.announce(selection.reason);UI.setHint(selection.reason);return;}
    const actor=aim.actor;
    if(aim.mode==='attack'&&actor.attacks<=0){UI.setHint('No attacks remain.');return;}
    if(aim.mode==='hands'&&actor.c.layUsed){UI.setHint('Lay on Hands is already spent.');return;}
    if(aim.itemIndex!==undefined&&actor.c.inv[aim.itemIndex]!==aim.itemId){UI.setHint('That item is no longer available.');return;}
    const spellId=aim.id||aim.power?.id;
    if(spellId){
      const reason=Casting.reason(actor.c,spellId,'battle',{actor,item:aim.item,round:b.round,silenced:silenced(actor)});
      if(reason){UI.setHint(reason);UI.announce(reason);return;}
    }
    b.aim=null;b.busy=true;renderCommands();
    if(aim.mode==='attack'){
      await performAttack(actor,selection.units[0]);
      if(B!==b||await checkEnd())return;
      if(actor.attacks>0&&alive(actor)){b.busy=false;renderCommands();draw();return;}
    }else{
      actor.move=0;actor.attacks=0;
      if(spellId)await spellAction(actor,spellId,selection,aim);
      else await basicPower(actor,aim,selection);
    }
    if(B===b)takeNext();
  }
  function spellDialog(){
    if(!actionable()||B.actor.used)return;
    const b=B, actor=b.actor, c=actor.c;
    const ids=Object.keys(c.mem).filter(id=>c.mem[id]>0&&EF.spells[id]).sort((a,b)=>EF.spells[a].lvl-EF.spells[b].lvl||EF.spells[a].name.localeCompare(EF.spells[b].name));
    const content=UI.el('div',{class:'v-stack'});
    const items=ids.map(id=>{
      const s=EF.spells[id], reason=Casting.reason(c,id,'battle',{actor,round:b.round,silenced:silenced(actor)});
      const card=UI.el('article',{class:'panel'},UI.el('div',{class:'panel-title'},UI.el('h3',{},s.name),UI.el('span',{class:'chip'},'Level '+s.lvl+' · '+c.mem[id]+' ready')),
        UI.el('p',{class:'secondary small-text'},s.desc),
        UI.el('p',{class:'hero-data'},UI.titleCase(s.target)+(s.range?' · Range '+s.range+' squares':'')+' · '+(s.context==='both'?'Battle and sheet':UI.titleCase(s.context)+' only')),
        UI.btn('Cast '+s.name,()=>{UI.active().close(id,false);chooseAim('spell',{id});},{disabled:Boolean(reason),reason,small:true,act:'spell-choice'}),
        reason&&UI.el('small',{class:'secondary'},' '+reason));
      return card;
    });
    content.append(...items);
    if(!items.length)content.append(UI.el('p',{class:'empty'},'No ready spells remain.'));
    UI.modal({title:c.name+' · Cast',panel:'cast',cancel:null,body:content,initial:d=>UI.focusables(d.body)[0]||d.bar.firstElementChild,
      buttons:[{label:'Cancel',value:null}]});
  }
  function itemDialog(){
    if(!actionable()||B.actor.used)return;
    const actor=B.actor, c=actor.c, content=UI.el('div',{class:'v-stack'});
    c.inv.forEach((id,index)=>{
      const it=EF.item(id), powers=Casting.itemPowers(it,'battle');
      if(!powers.length)return;
      const eligible=powers.filter(p=>!p.id||!Casting.reason(c,p.id,'battle',{actor,item:it,round:B.round,silenced:silenced(actor)}));
      const reason=eligible.length?'':Casting.reason(c,powers[0].id,'battle',{actor,item:it,round:B.round,silenced:silenced(actor)});
      content.append(UI.el('article',{class:'panel'},UI.el('h3',{},EF.itemName(id)),UI.el('p',{class:'small-text secondary'},it.desc||UI.itemDescription(it)),
        UI.btn('Use '+it.name,async()=>{
          const parent=UI.active();
          let power=eligible[0];
          if(power.random){
            actor.randomPowers ||= {};
            power=actor.randomPowers[index] ||= Dice.pick(eligible);
          }else if(eligible.length>1)power=await UI.pickPower(eligible);
          if(!power||UI.active()!==parent)return;
          parent.close(null,false);chooseAim('item',{itemIndex:index,itemId:id,item:it,power});
        },{disabled:Boolean(reason),title:reason,small:true,act:'item-choice'})));
    });
    if(!content.children.length)content.append(UI.el('p',{class:'empty'},'There are no battle items in this pack.'));
    UI.modal({title:c.name+' · Use Item',panel:'combat-items',cancel:null,body:content,initial:d=>UI.focusables(d.body)[0]||d.bar.firstElementChild,
      buttons:[{label:'Cancel',value:null}]});
  }
  async function turnUndead(){
    if(!actionable()||B.actor.used)return;
    const b=B, actor=b.actor, rank=Rules.turnRank(actor.c);
    const list=foes(actor).filter(u=>trait(u,'undead')&&d2(actor,u)<=8&&sight(actor,u)).sort((a,b)=>trait(a,'undead')-trait(b,'undead'));
    if(!rank||actor.turned||!list.length)return;
    actor.turned=true;actor.move=0;actor.attacks=0;b.busy=true;renderCommands();
    await animate({actor,family:'turn',origin:{x:actor.x,y:actor.y},cells:list,ms:motion.turn[1],fxColor:'#f4d38b'},()=>{
      const die=Dice.die(20),n=Dice.roll('2d6'),result=[];
      roundLog(actor.name+' raises a holy sign. Turning roll '+die+'.','magic');
      for(const u of list.slice(0,n)){
        const action=Rules.turnResult(rank,trait(u,'undead'),die);
        if(action==='destroy')result.push(outcome(u,{damage:damage(u,u.c.hp+10,null,actor),condition:'Destroyed'}));
        if(action==='turn'){u.fx.flee=5;result.push(outcome(u,{condition:'Turned'}));roundLog(u.name+' turns away.','magic');}
      }
      if(!result.length)roundLog('The undead withstand the turning.','secondary');
      return result;
    });
    if(B===b)takeNext();
  }
  async function hide(){
    if(!actionable()||B.actor.used)return;
    const b=B,u=b.actor;
    if(u.c.cls!=='T'||threatAdj(u))return;
    b.busy=true;renderCommands();
    await animate({actor:u,family:'hide',origin:{x:u.x,y:u.y},ms:motion.hide[1],fxColor:'#736d83'},()=>{
      const roll=Dice.die(100), chance=Rules.skill(u.c,'hs');
      if(roll<=chance){u.fx.hidden=true;roundLog(u.name+' withdraws into shadow ('+roll+' / '+chance+').','good');}
      else roundLog(u.name+' fails to blend into shadow ('+roll+' / '+chance+').','secondary');
      return [outcome(u,{label:roll<=chance?'Hidden':'Spotted'})];
    });
    if(B===b)takeNext();
  }
  async function moveUnit(actor,x,y){
    const b=B, steps=basic(x,y)?pathTo(actor,x,y):[];
    let moved=0;
    for(const {p,cost} of steps){
      if(B!==b||!alive(actor)||immobilized(actor)||actor.fx.web)break;
      const watchers=hidden(actor)?[]:foes(actor).filter(u=>!restricted(u)&&!u.fx.flee&&king(actor,u)<=1&&king(p,u)>1&&!actor.provoked.has(u.id));
      for(const threat of watchers){
        actor.provoked.add(threat.id);
        await strike(threat,actor,{opportunity:true});
        if(B!==b||!alive(actor)||immobilized(actor))break;
      }
      if(B!==b||!alive(actor)||immobilized(actor))break;
      actor.move-=cost;moved++;
      await animate({actor,family:'move',origin:{x:actor.x,y:actor.y},to:p,ms:motion.move[1],contact:1},()=>{
        actor.x=p.x;actor.y=p.y;
        return B.zones.map(zone=>touchZone(zone,actor)).filter(Boolean);
      });
    }
    if(moved>1&&trait(actor,'charge'))actor.charged=true;
    return moved;
  }
  async function playerMove(x,y){
    if(!actionable())return;
    const b=B, actor=b.actor, target=occupied(x,y,actor);
    if(target){if(target.side!==actor.side)manualAttack(target);else UI.setHint('An ally stands there.');return;}
    if(!reach(actor).cost.has(key(x,y))){UI.setHint(actor.move?'That tile is outside this turn’s reach.':'No movement remains after attacking.');return;}
    b.busy=true;renderCommands();
    await moveUnit(actor,x,y);
    if(B!==b||await checkEnd())return;
    if(!alive(actor)||restricted(actor))takeNext();else{b.busy=false;renderCommands();draw();}
  }
  async function manualAttack(target){
    if(!actionable())return;
    const b=B, reason=attackReason(b.actor,target);
    if(reason){UI.setHint(reason);return;}
    b.busy=true;renderCommands();
    await performAttack(b.actor,target);
    if(B!==b||await checkEnd())return;
    if(b.actor.attacks<=0)takeNext();
    else{b.busy=false;renderCommands();draw();}
  }
  function flee(){
    if(!actionable()||B.actor.used)return;
    const actor=B.actor;
    if(!edge(actor)){UI.announce('Move to a battlefield edge to flee.');return;}
    actor.left=true;actor.escaped=true;
    roundLog(actor.name+' flees from the edge.','secondary');takeNext();
  }
  function status(){if(B?.actor?.side==='pc')UI.sheet(EF.game,B.actor.c.id,{readonly:true});}
  function cycleSpeed(){
    speed=speeds[(speeds.indexOf(speed)+1)%speeds.length];
    try{localStorage.setItem('emberfall.speed',speed);}catch{}
    renderCommands();UI.announce('Battle speed · '+speed);
  }
  function camera(mode){
    if(!B)return;
    if(mode==='fit'){B.camera.scale=1;B.camera.x=0;B.camera.y=0;}
    else B.camera.scale=EF.clamp(B.camera.scale*(mode==='in'?1.2:1/1.2),.72,2.5);
    B.static=null;layout(B);draw();
  }
  function toggleAuto(){
    if(!B||B.aim)return;
    if(!B.auto&&!actionable())return;
    B.auto=!B.auto;renderCommands();draw();
    if(B.auto)autoTurn(B);
  }
  function renderCommands(){
    if(!B)return;
    const c=UI.command, b=B, a=b.actor;
    UI.$('stage-title').textContent='Round '+Math.max(1,b.round)+(a?' · '+a.name:' · Deployment');
    if(b.aim){
      UI.commands([
        c('confirm','Confirm',['enter',' '],'check',confirmAim,'',{emphasis:true,short:'↵'}),
        c('next-target','Next target',['tab'],'right',()=>aimNext(1)),
        c('cancel-aim','Cancel',['escape'],'close',cancelAim,'',{short:'Esc'})
      ],previewText());
      return;
    }
    const cameraCommands=[
      c('zoom-in','Zoom in',['+','='],'zoomin',()=>camera('in')),
      c('zoom-out','Zoom out',['-'],'zoomout',()=>camera('out')),
      c('fit','Fit',['0'],'fit',()=>camera('fit')),
      c('speed',speed,[],'auto',cycleSpeed)
    ];
    if(!actionable()){
      const list=b.auto?[c('auto','Stop Auto',['q'],'auto',toggleAuto,'',{emphasis:true})]:[];
      UI.commands([...list,...cameraCommands],b.auto?'Auto is active. Press Q to stop at the next player decision.':a?a.name+' is acting.':'Deploying the encounter.');
      return;
    }
    const spent=a.used?'Finish the remaining attacks or end the turn.':'';
    const list=[c('attack','Attack',[],'sword',()=>chooseAim('attack'),a.attacks<=0?'No attacks remain.':'')];
    if(Rules.slotCounts(a.c).length)list.push(c('cast','Cast',['c'],'spell',spellDialog,spent||(
      !Object.keys(a.c.mem).some(id=>a.c.mem[id]>0&&['battle','both'].includes(EF.spells[id]?.context))?
        'No ready battle spells.':a.hitRound===b.round?'A hit earlier this round broke concentration.':silenced(a)?'Silence prevents casting.':'')));
    if(Rules.turnRank(a.c))list.push(c('turn-undead','Turn Undead',['t'],'turn',turnUndead,spent||(
      a.turned?'Turning has been used this battle.':!foes(a).some(u=>trait(u,'undead')&&d2(a,u)<=8&&sight(a,u))?'No undead within sight and range.':'')));
    if(a.c.cls==='P')list.push(c('lay-on-hands','Lay on Hands',['l'],'heal',()=>chooseAim('hands'),spent||(
      a.c.layUsed?'Lay on Hands is spent until a completed rest.':!allies(a).some(u=>!u.c.dead&&king(a,u)<=1&&u.c.hp<u.c.maxhp)?'No wounded living ally is adjacent.':'')));
    if(a.c.cls==='T')list.push(c('hide','Hide',['h'],'hide',hide,spent||(threatAdj(a)?'An enemy is adjacent.':'')));
    list.push(c('use','Use Item',['u'],'item',itemDialog,spent||(!a.c.inv.some(id=>Casting.itemPowers(EF.item(id),'battle').length)?'No usable battle items in the pack.':'')),
      c('bandage','Bandage',['b'],'bandage',()=>chooseAim('bandage'),spent||(!allies(a).some(u=>!u.c.dead&&u.c.hp<=0&&!u.c.stable&&king(a,u)<=1)?'No adjacent bleeding ally.':'')),
      c('flee','Flee',['f'],'flee',flee,spent||(edge(a)?'':'Move to an edge of the board to flee.')),
      c('auto','Auto',['q'],'auto',toggleAuto),
      c('status','Status',['p'],'person',status),
      c('end-turn','End Turn',[' ','enter'],'end',()=>takeNext(),'',{short:'Space',emphasis:true}));
    UI.commands([...list,...cameraCommands],a.name+' · '+Math.floor(a.move/2)+' movement · '+a.attacks+' attack'+(a.attacks===1?'':'s')+' · Choose a blue tile or an enemy.');
  }
  function randomFormation(roster,spec,b){
    const party=EF.party(), used=new Set();
    for(let i=0;i<party.length;i++){
      const hero=party[i];if(!EF.able(hero))continue;
      const n=b.units.length, x=n<3?3:1,y=[4,5,3,5,4,6][n];
      b.units.push({id:hero.id,c:hero,name:hero.name,x,y,fig:Figures.figForChar(hero),side:'pc',fx:{
        ...(Rules.effects(hero).mirror?{mirror:Rules.effects(hero).mirror}:{}),
        ...(Rules.effects(hero).invisible||hero.fx.until?.invisible?{invisible:true}:{})
      }});
      used.add(key(x,y));
    }
    const counters={},number=roster.reduce((counts,u)=>(counts[u.id]=(counts[u.id]||0)+1,counts),Object.create(null));
    const slots=[];
    for(let x=W-2;x>=6;x--)for(const y of [4,5,3,6,2,7,1,8,0,9])slots.push({x,y});
    for(const ent of roster){
      const m=EF.monsters[ent.id], visual=ent.fig||m?.fig;if(!m)continue;
      const position=slots.find(p=>!used.has(key(p.x,p.y))&&
        (!(m.ranged||m.cast)||p.x>=W-3))||slots.find(p=>!used.has(key(p.x,p.y)))||
        Array.from({length:W*H},(_,i)=>({x:i%W,y:Math.floor(i/W)})).find(p=>!used.has(key(p.x,p.y)));
      if(!position)break;
      if(!(m.ranged||m.cast)&&roster.length<10){
        const nearer=position.x-2;
        if(nearer>=6&&!used.has(key(nearer,position.y)))position.x=nearer;
      }
      used.add(key(position.x,position.y));
      counters[ent.id]=(counters[ent.id]||0)+1;
      const hp=Math.max(1,Dice.roll(m.hp)), c={...m,hp,maxhp:hp,dead:false,fx:{}};
      b.units.push({id:ent.id+'~'+counters[ent.id],monsterId:ent.id,c,
        name:m.name+(number[ent.id]>1?' '+counters[ent.id]:''),...position,fig:visual,side:'foe',fx:m.traits?.invisible?{invisible:true}:{},
        spells:{...m.cast?.list},breaths:m.traits?.breath?.uses||0,gazeReady:0});
    }
    if(spec.hiddenThief){const thief=b.units.find(u=>u.c.cls==='T');if(thief)thief.fx.hidden=true;}
    const r=Dice.seed(b.terrainSeed);
    const theme=b.arena, field=['road','forest','plains','swamp','hills'].includes(theme);
    const decor={
      throne:['barrel','sacks','rock'],casks:['barrel','casks','sacks'],'lord seat':['rock','table','standard'],
      procession:['oath stones','rock','rock'],abyss:['rock','rock','oath stones'],'oath stones':['oath stones','rock','rock']
    }[spec.dressing]||(theme==='street'?['barrel','sacks','rock']:theme==='keep'?['rock','barrel','standard']:['rock']);
    for(let n=0,attempt=0;n<(theme==='plains'?6:12)&&attempt<64;attempt++){
      const x=4+Math.floor(r()*6),y=Math.floor(r()*H), k=key(x,y);
      if(used.has(k)||b.blocks.has(k)||((x===5||x===8)&&y>=3&&y<=6))continue;
      if(b.units.some(u=>u.fig.tall>=10&&d2(u,{x,y})<=1.2))continue;
      b.blocks.set(k,field&&theme==='forest'&&r()<.65?'tree':theme==='swamp'?'reeds':decor[n%decor.length]);n++;
    }
  }
  function morale(b){
    const remaining=b.units.filter(u=>u.side==='foe'&&alive(u)), leaders=b.units.filter(u=>u.side==='foe'&&u.c.leader);
    const leader=leaders.some(u=>!alive(u))&&!b.moraleLeader, half=remaining.length<=b.foeCount/2&&!b.moraleHalf;
    if(!leader&&!half)return;
    b.moraleLeader ||= leader;b.moraleHalf ||= half;
    for(const u of remaining)if(u.c.ml<20&&!u.fx.flee&&Dice.roll('2d10')>u.c.ml){
      u.fx.flee=8;roundLog(u.name+' breaks ranks and runs for an edge.','secondary');
    }
  }
  function finish(result){
    const b=B;if(!b)return;
    B=null;clearTimeout(paintTimer);drag=null;
    const left=[],stabilized=[], items=[];
    let xp=0, gold=0;
    if(result==='win'){
      for(const c of EF.party())if(!c.dead&&c.hp<=0){c.hp=0;c.stable=true;stabilized.push(c.name);}
      for(const u of b.units)if(u.side==='foe'&&u.slain){
        xp+=u.c.xp;gold+=Math.max(0,Dice.roll(u.c.gold));
        if(EF.game?.bestiary[u.monsterId])EF.game.bestiary[u.monsterId].slain++;
      }
      gold+=Math.max(0,Dice.roll(b.spec.gold||0));xp+=gold;
      items.push(...(b.spec.items||[]));
    }else if(result==='fled'){
      for(const c of EF.party())if(!c.dead&&c.hp<=0){c.dead=true;c.hp=-10;left.push(c.name);}
    }
    for(const c of EF.party())delete c.fx.temp;
    b.resolve({result,xp,left,gold,items,stabilized});
  }
  async function checkEnd(){
    const b=B;if(!b)return true;
    const pc=b.units.some(u=>u.side==='pc'&&alive(u)), enemy=b.units.some(u=>u.side==='foe'&&alive(u));
    if(!pc){finish(b.units.some(u=>u.side==='pc'&&u.escaped)?'fled':'lose');return true;}
    if(!enemy){finish('win');return true;}
    morale(b);
    return false;
  }
  function endRound(b){
    for(const u of b.units){
      if(u.left||u.c.dead)continue;
      if(u.side==='pc'&&u.c.hp<=0&&!u.c.stable){
        u.c.hp--;
        if(u.c.hp<=-10){u.c.hp=-10;u.c.dead=true;roundLog(u.name+' dies before their wounds can be dressed.','bad');}
      }
      if(!alive(u))continue;
      if(u.fx.acid){const n=damage(u,Dice.roll('2d4'),'acid');if(n)roundLog('Acid burns '+u.name+' for '+n+'.','magic');}
      if(u.fx.swallowed)damage(u,Dice.roll('2d6'),null);
      if(!u.fx.burned){
        const regen=flags(u).regen||0;
        if(regen){const n=Rules.heal(u.c,regen);if(n&&u===b.actor)roundLog(u.name+' regenerates '+n+' HP.','good');}
      }
      for(const k of Object.keys(u.fx)){
        if(typeof u.fx[k]!=='number'||['mirror','stoneskin'].includes(k))continue;
        if(k==='prayer'&&u.fx[k]<0){if(++u.fx[k]===0)delete u.fx[k];}
        else if(--u.fx[k]<=0)delete u.fx[k];
      }
    }
    for(const zone of b.zones){
      for(const u of b.units)touchZone(zone,u);
      zone.left--;
    }
    b.zones=b.zones.filter(z=>z.left>0);
  }
  function newRound(b){
    b.round++;b.at=-1;
    b.order=b.units.filter(alive).map(u=>{
      const speed=u.side==='pc'?pcStats(u).weapon.speed:({S:2,M:3,L:5,H:7,G:9})[u.c.size]||3;
      return {u,n:Dice.die(10)+speed-(flags(u).haste||u.fx.haste?2:0)+(u.fx.slow?5:0),tie:Math.random()};
    }).sort((a,b)=>a.n-b.n||a.tie-b.tie).map(a=>a.u);
    roundLog('Round '+b.round,'round');UI.party();
  }
  async function takeNext(){
    const b=B;
    if(!b||b.pending)return;
    b.pending=true;b.busy=true;b.aim=null;
    await Promise.resolve();
    if(B!==b||await checkEnd())return;
    for(;;){
      if(++b.at>=b.order.length){
        if(b.round)endRound(b);
        if(B!==b||await checkEnd())return;
        if(b.round>=150){roundLog('The battle stalls and the company retreats.','secondary');finish('fled');return;}
        newRound(b);continue;
      }
      const u=b.order[b.at];
      if(!alive(u))continue;
      if(b.round===1&&b.spec.surprise===u.side){roundLog(u.name+' is surprised and loses the first turn.','secondary');continue;}
      if(restricted(u)&&!u.fx.nausea){roundLog(u.name+' is unable to act.','secondary');continue;}
      const s=pcStats(u), f=flags(u);
      let mv=s?.mv||u.c.mv;
      if(u.side==='foe'&&u.fx.haste)mv*=2;
      if(u.fx.slow)mv=Math.ceil(mv/2);
      u.move=Math.max(0,2*Math.ceil(mv/2));u.used=0;u.provoked=new Set();u.attacks=budget(u,s?.weapon||{t:'w'});u.randomPowers={};
      b.actor=u;b.pending=false;b.busy=false;
      renderCommands();draw();
      if(u.side==='foe'||b.auto||u.fx.flee||u.fx.nausea)autoTurn(b);
      break;
    }
  }
  function chooseMonsterSpell(u){
    if(silenced(u))return null;
    let best=null;
    for(const [id,copies] of Object.entries(u.spells||{})){
      if(copies<=0||Casting.reason(u.c,id,'battle',{monster:true,actor:u,round:B.round,silenced:silenced(u)}))continue;
      const spell=EF.spells[id], aim={actor:u,id,mode:'spell'}, friendly=['ally','party','self'].includes(spell.target);
      for(const cursor of options(aim).slice(0,friendly?12:72)){
        const selected=preview(aim,cursor);
        if(selected.reason)continue;
        const score=selected.units.reduce((sum,v)=>{
          if(!friendly)return sum+(v.side===u.side?-4:3)+(v.c.hp<=0?-5:0);
          const effect=spell.effect;
          if(effect==='heal')return sum+(v.c.hp<v.c.maxhp*.55?6:0);
          if(effect==='prayer')return sum+(v.fx.prayer?0:4);
          return sum+(v.fx[effect]?0:2.3);
        },0);
        if(score>2.2&&(!best||score>best.score))best={id,selected,score,cursor};
      }
    }
    return best;
  }
  async function creaturePower(b,u,targets){
    const t=u.c.traits||{};
    if(t.breath&&u.breaths>0){
      const breath=t.breath, s={target:breath.shape==='burst'?'area':breath.shape,range:breath.len,radius:2};
      let best=null;
      for(const foe of targets.filter(t=>d2(u,t)<=breath.len+.3)){
        const cells=footprint(u,s,foe), units=affected(u,s,cells),
          score=units.reduce((n,c)=>n+(c.side!==u.side?3:-3),0);
        if(score>0&&(!best||score>best.score))best={foe,cells,units,score};
      }
      if(best){
        await animate({actor:u,family:'breath',origin:u,to:best.foe,cells:best.cells,range:s.range,
          ms:motion.breath[1],fxColor:({fire:'#ec9e68',cold:'#b0d6e6',acid:'#a3c47d',lightning:'#cad9f2'})[breath.type]||'#d1ada6'},()=>{
          u.breaths--;roundLog(u.name+' releases '+(breath.name||breath.type+' breath')+'.','bad');
          return best.units.map(v=>{
            const roll=Dice.roll(breath.dmg), reduced=combatSave(v,breath.save??3);
            return outcome(v,{damage:damage(v,reduced?Math.ceil(roll/2):roll,breath.type,u),condition:reduced?'Half':''});
          });
        });return true;
      }
    }
    if(t.gaze&&B.round>=u.gazeReady){
      const target=targets.filter(t=>d2(u,t)<=6&&sight(u,t)&&!protectedBy(t,'gaze')).sort((a,b)=>d2(u,a)-d2(u,b))[0];
      if(target){
        await animate({actor:u,family:'gaze',origin:u,to:target,ms:motion.gaze[1],fxColor:'#c9add0'},()=>{
          u.gazeReady=b.round+3;
          const gaze=t.gaze;roundLog(u.name+' fixes its gaze on '+target.name+'.','magic');
          if(combatSave(target,gaze.save??4,true,gaze.mod||0,true))return [outcome(target,{label:'Saved'})];
          if(gaze.k==='death'||gaze.k==='petrify'){if(gaze.k==='petrify')target.c.lost=true;return [outcome(target,{damage:damage(target,target.c.hp+10,null,u)})];}
          conditions(target,gaze.k==='fear'?'flee':'stun',3);return [outcome(target,{condition:gaze.k})];
        });return true;
      }
    }
    if(t.stench)for(const v of targets.filter(p=>king(u,p)<=1))if(!combatSave(v,0))conditions(v,'nausea',1);
    if(t.aura)for(const v of targets.filter(p=>king(u,p)<=1))damage(v,Dice.roll(t.aura),null,u);
    const spell=chooseMonsterSpell(u);
    if(spell){await spellAction(u,spell.id,spell.selected,spell);return true;}
    return false;
  }
  async function autoTurn(b){
    if(B!==b||b.busy||b.pending)return;
    const u=b.actor;
    if(!alive(u))return;
    b.busy=true;renderCommands();
    const visible=()=>foes(u).filter(target=>!hidden(target));
    if(u.fx.flee){
      if(!edge(u)){const p=nearestEdge(u);if(p)await moveUnit(u,p.x,p.y);}
      if(B!==b)return;
      if(edge(u)&&alive(u)&&u.side==='foe'){u.left=true;roundLog(u.name+' flees the battlefield.','secondary');}
      takeNext();return;
    }
    if(u.fx.nausea){
      const p=[...reach(u,4).cost].map(([id])=>point(id)).find(p=>!B.zones.some(z=>z.id==='stinking'&&z.cells.some(v=>v.x===p.x&&v.y===p.y)));
      if(p)await moveUnit(u,p.x,p.y);
      if(B===b)takeNext();return;
    }
    if(u.side==='foe'&&await creaturePower(b,u,visible())){if(B===b)takeNext();return;}
    if(B!==b||await checkEnd())return;
    if(u.side==='pc'&&!b.auto){b.busy=false;renderCommands();draw();return;}
    let targets=visible().sort((a,b)=>d2(u,a)-d2(u,b));
    if(!targets.length){takeNext();return;}
    if(!targets.some(v=>!attackReason(u,v))){
      const routes=reach(u,2*W*H);
      const nearby=Array.from(routes.cost,([id,cost])=>({...point(id),cost,id}))
        .filter(p=>basic(p.x,p.y)&&targets.some(t=>king(p,t)<=1))
        .sort((a,b)=>a.cost-b.cost)[0];
      let chosen=nearby;
      while(chosen&&(chosen.cost>u.move||!basic(chosen.x,chosen.y))){
        const id=routes.prev.get(chosen.id);
        chosen=id?{...point(id),cost:routes.cost.get(id),id}:null;
      }
      if(!chosen){
        const candidates=Array.from(reach(u).cost,([id,cost])=>({...point(id),cost})).filter(p=>basic(p.x,p.y));
        const shortest=p=>Math.min(...targets.map(t=>d2(p,t)));
        chosen=candidates.sort((a,b)=>shortest(a)-shortest(b)||a.cost-b.cost)[0];
      }
      if(chosen)await moveUnit(u,chosen.x,chosen.y);
    }
    while(B===b&&alive(u)&&!restricted(u)&&(u.side==='foe'||b.auto)&&u.attacks>0){
      targets=visible().filter(v=>!attackReason(u,v)).sort((a,b)=>king(u,a)-king(u,b)||a.c.hp-b.c.hp);
      if(!targets.length)break;
      if(!await performAttack(u,targets[0]))break;
      if(B!==b||await checkEnd())return;
    }
    if(B!==b)return;
    if(u.side==='pc'&&!b.auto&&alive(u)&&u.attacks>0){b.busy=false;renderCommands();draw();}
    else takeNext();
  }
  function keys(event,key){
    if(!B)return false;
    if(B.aim){
      if(key==='tab'){if(!event.repeat)aimNext(event.shiftKey?-1:1);return true;}
      if(key==='escape'){if(!event.repeat)cancelAim();return true;}
      if(key==='enter'||key===' '){if(!event.repeat)confirmAim();return true;}
      const step=dirKeys[key];
      if(step){const p=B.aim.cursor;B.aim.cursor={x:EF.clamp(p.x+step[0],0,W-1),y:EF.clamp(p.y+step[1],0,H-1)};UI.setHint(previewText());draw();return true;}
      return false;
    }
    if(key==='escape')return true;
    const step=dirKeys[key];
    if(step){if(!event.repeat&&actionable())playerMove(B.actor.x+step[0],B.actor.y+step[1]);return true;}
    if(/^[1-6]$/.test(key)){
      if(!event.repeat&&actionable()){
        const id=EF.game.party[Number(key)-1];
        if(id)UI.sheet(EF.game,id,{readonly:true});
      }
      return true;
    }
    if(key==='c'&&actionable()&&!Rules.slotCounts(B.actor.c).length){
      if(!event.repeat)UI.setHint('This hero has no battle spellcasting at their level.');
      return true;
    }
    return UI.keyCommand(key,event);
  }
  const dirKeys={w:[0,-1],arrowup:[0,-1],a:[-1,0],arrowleft:[-1,0],s:[0,1],arrowdown:[0,1],d:[1,0],arrowright:[1,0]};
  function init(el){
    canvas=el;canvas.tabIndex=-1;ctx=el.getContext('2d');
    try{const saved=localStorage.getItem('emberfall.speed');if(speeds.includes(saved))speed=saved;}catch{}
    canvas.addEventListener('contextmenu',event=>{if(B?.aim){event.preventDefault();cancelAim();}});
    canvas.addEventListener('pointerdown',e=>{
      if(!B||UI.active()||e.button!==0||!B.iso)return;
      const p=atPixel(e);drag={id:e.pointerId,x:p.x,y:p.y,offX:B.camera.x,offY:B.camera.y,moved:false,kind:e.pointerType};
      canvas.setPointerCapture?.(e.pointerId);
    });
    canvas.addEventListener('pointermove',e=>{
      if(!B||UI.active()||!B.iso)return;
      const p=atPixel(e);
      if(drag&&drag.id===e.pointerId){
        if(Math.hypot(p.x-drag.x,p.y-drag.y)>6)drag.moved=true;
        if(drag.moved){B.camera.x=drag.offX+p.x-drag.x;B.camera.y=drag.offY+p.y-drag.y;B.static=null;layout(B);draw();return;}
      }
      const tile=unproject(p.x,p.y);
      if(B.aim&&e.pointerType!=='touch'){B.aim.cursor=tile;UI.setHint(previewText());draw();}
      else if(actionable()){
        const a=occupied(tile.x,tile.y);
        if(a&&!hidden(a))UI.setHint(a.name+' · '+Math.max(0,a.c.hp)+' / '+a.c.maxhp+' HP'+(a.fx.sleep?' · asleep':'')+(a.c.poison?' · poisoned':''));
      }
    });
    canvas.addEventListener('pointerup',e=>{
      if(!B||drag?.id!==e.pointerId)return;
      const took=drag;drag=null;
      if(took.moved||UI.active()||B.busy)return;
      const p=atPixel(e), tile=unproject(p.x,p.y);
      if(B.aim){
        B.aim.cursor=tile;
        if(took.kind==='touch'&&B.aim.tapped!==key(tile.x,tile.y)){
          B.aim.tapped=key(tile.x,tile.y);UI.setHint(previewText());draw();
        }else confirmAim();
      }else if(actionable()){
        const target=occupied(tile.x,tile.y);
        if(took.kind==='touch'&&target&&target.side!==B.actor.side){chooseAim('attack');if(B.aim){B.aim.cursor=tile;B.aim.tapped=key(tile.x,tile.y);UI.setHint(previewText());draw();}}
        else playerMove(tile.x,tile.y);
      }
    });
    for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>{drag=null;});
  }
  function start(spec){
    if(B)return Promise.resolve({result:'fled',xp:0,left:[]});
    const b={spec,units:[],blocks:new Map(),zones:[],order:[],at:-1,round:0,actor:null,auto:false,
      camera:{scale:1,x:0,y:0},terrainSeed:Math.floor(Math.random()*0xffffffff),arena:spec.arena||'dungeon',night:Boolean(spec.night)};
    B=b;
    const roster=spec.roster||spec.mons.flatMap(([id,count])=>Array.from({length:Math.max(0,Dice.roll(count))},()=>({id})));
    randomFormation(roster,spec,b);b.foeCount=b.units.filter(u=>u.side==='foe').length;
    EF.Game.battleView(true);renderCommands();resize();
    return new Promise(resolve=>{
      b.resolve=resolve;
      paintTimer=setTimeout(()=>{if(B===b)takeNext();},speed==='Instant'?0:350);
    });
  }
  return {init,start,resize,keys,get active(){return Boolean(B);},clearInput(){drag=null;},get speed(){return speed;}};
})();
EF.Combat=Combat;
