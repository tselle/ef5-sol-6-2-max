'use strict';
const World = (() => {
  const grid = (w,h,ch='#') => Array.from({length:h},() => Array(w).fill(ch));
  const lines = grid => grid.map(r => r.join(''));
  const rect = (g,x,y,w,h,ch) => {
    for (let j=y;j<y+h;j++) for (let i=x;i<x+w;i++) g[j][i]=ch;
  };
  const route = (g,x,y,u,v,ch='.') => {
    const dx=Math.sign(u-x),dy=Math.sign(v-y);
    for (;x!==u;x+=dx) g[y][x]=ch;
    for (;y!==v;y+=dy) g[y][x]=ch;
    g[y][x]=ch;
  };
  function town(name,w,h,services,options={}) {
    const g=grid(w,h,',');
    const center=Math.floor(w/2);
    rect(g,0,0,w,1,'#'); rect(g,0,h-1,w,1,'#'); rect(g,0,0,1,h,'#'); rect(g,w-1,0,1,h,'#');
    rect(g,center-2,1,5,h-2,'.');
    for (let y=4;y<h-2;y+=4) rect(g,1,y,w-2,2,'.');
    const locs={};
    const right= options.thorn ? 14 : w-5;
    const rows=options.thorn?[5,h-4,h-8,2]:h<14?[3,8,6,1]:[5,h-4,h-8,2];
    const plots=[[4,rows[0]],[right,rows[1]],[4,rows[1]],[right,rows[0]],[4,rows[2]],[right,rows[2]],[4,rows[3]],[right,rows[3]]];
    const doors=[];
    services.forEach((service,i) => {
      let [x,y]=plots[i];
      while (y>1 && /[1-9]/.test(g[y][x])) y--;
      const ch=i%2?'B':'H';
      rect(g,x-1,y-1,3,1,ch); rect(g,x-1,y,3,1,ch);
      doors.push([x,y,String(i+1)]);
      rect(g,x-1,y+1,3,1,'.');
      locs[i+1]=service;
    });
    for(const [x,y,ch] of doors) g[y][x]=ch;
    for (const [x,y] of [[2,2],[w-3,2],[2,h-3],[w-3,h-3]]) g[y][x]='T';
    g[options.thorn?7:Math.floor(h/2)][center]='F';
    const stairs={};
    if(options.thorn){
      rect(g,center+1,1,3,2,'H');
      g[3][center-3]='T';
      g[4][center+4]='T';
    }
    if(options.down) { g[2][center]='>'; stairs['>']=options.down; }
    g[h-1][center]='G';
    const ev={};
    if(options.alley) { g[h-5][w-4]='a'; ev.a=options.alley; }
    return {name,outdoor:true,safe:true,wall:'palisade',floor:'dirt',arena:'street',
      start:{x:center,y:h-2,dir:0},grid:lines(g),locs,stairs,exit:options.exit,ev};
  }
  const chest = (text,gold,items=[],more={}) => ({t:'chest',text,gold,items,prop:'chest',...more});
  const enc = (text,mons,more={}) => ({t:'enc',text,mons,...more});
  const prose = (text,more={}) => ({t:'text',text,...more});
  const commission = (name,goal,lead,offer,done,gold,xp,more={}) => ({name,goal,lead,offer,done,gold,xp,...more});
  const module = (code,name,lvl,levels,diff,size,length,hub,maps,gold,next,quests,side,names,details) =>
    ({code,name,lvl,levels,diff,size,length,hub,maps,gold,next,quests,side,final:quests.at(-1),names,...details});
  function authoredFloor(name,w,h,opt) {
    const g=grid(w,h), center=Math.floor(w/2), rooms=[], slots=[];
    const rows=opt.rows || [2,Math.floor(h/2)-1,h-6];
    route(g,center,1,center,h-2);
    for (let row=0;row<rows.length;row++) {
      const y=rows[row], right=w-9+((row+opt.variant)%2), left=w<22?2:2+((row*2+opt.variant)%3);
      const roomH=Math.min(4,h-y-2);
      for (const [x,side] of [[left,-1],[right,1]]) {
        const rw=w<22?5:side===-1?7:6;
        rect(g,x,y,rw,roomH,'.');
        route(g,side<0?x+rw-1:x,y+1,center,y+1);
        g[y+1][side<0?x+rw:x-1]=opt.locks?.includes(row*2+(side===1?1:0))?'L':'D';
        rooms.push({x,y,w:rw,h:roomH,height:row===0?opt.vault || 24:12+row*2,prop:row===0&&side>0?opt.prop:undefined});
        slots.push([side>0?x+3:x+2,y+1],[side>0?x+4:x+1,y+roomH-1],[x+2,y],[x+4,y+roomH-1],[x+4,y],[x+2,y+roomH-1]);
      }
    }
    const ev={};
    opt.events.forEach(([index,record],i) => {
      const letter=String.fromCharCode(97+i), [x,y]=slots[index];
      if (g[y][x]!=='.') throw Error(name+' duplicate event '+index);
      g[y][x]=letter; ev[letter]=record;
    });
    const stairs={};
    if(opt.up) {g[h-2][center]='<';stairs['<']=opt.up;}
    if(opt.down) {g[1][center]='>';stairs['>']=opt.down;}
    if(opt.secret!==false) {
      const [x,y]=slots[7];
      if(g[y][x+1]==='#' && g[y][x+2]==='#') {
        g[y][x+1]='S';g[y][x+2]='.';
      } else if(g[1][center+2]==='#') {
        g[2][center+2]='.';g[2][center+1]='S';g[1][center+2]='.';
      }
    }
    const traps={};
    for(const [x,y,k] of [[center,5,'dart'],[center,h-4,opt.lvl>3?'rune':'pit']]) if(g[y][x]==='.') traps[x+','+y]=k;
    return {name,wall:opt.wall,floor:opt.floor||'flag',arena:opt.arena||'dungeon',lvl:opt.lvl,grid:lines(g),ev,stairs,
      rooms,traps,keyItem:opt.keyItem,lockText:opt.lockText,wander:opt.wander};
  }
  function region(name,w,h,seed,siteList,colors='vale',rate=1) {
    const g=grid(w,h,'.'), rng=Dice.seed(seed);
    for (let y=0;y<h;y++) for(let x=0;x<w;x++) {
      if(!y || !x || y===h-1 || x===w-1) { g[y][x]='^'; continue; }
      const b=Math.sin(x*.31+seed*.03)+Math.cos(y*.41-x*.12)+Math.sin((x+y)*.28);
      if (b+rng()*.5>1.75) g[y][x]='T';
      else if(b<-1.5) g[y][x]='n';
      else if(b<-1.12 && y>h*.55) g[y][x]='%';
    }
    for(let x=1;x<w-1;x++) {
      const y=Math.floor(h*.53+Math.sin(x*.24+seed)*1.15);
      g[y][x]='~';
      if(x>1 && g[y-1][x-1]==='~') g[y-1][x]='~';
      if(x>1 && g[y+1][x-1]==='~') g[y+1][x]='~';
    }
    const sites={}, home=siteList[0];
    function road(x,y,tx,ty) {
      function stamp() {g[y][x]=g[y][x]==='~'||g[y][x]==='+'?'+':'=';}
      while(y!==ty){stamp();y+=Math.sign(ty-y);}
      while(x!==tx){stamp();x+=Math.sign(tx-x);}
      stamp();
    }
    for(const [,x,y] of siteList.slice(1)) road(home[1],home[2],x,y);
    for(const [letter,x,y,place] of siteList) {g[y][x]=letter;sites[letter]=place;}
    return {name,overland:true,grid:lines(g),sites,colors,encRate:rate};
  }
  const place=(name,icon,text,more={})=>({name,icon,text,...more});
  return {grid,lines,rect,route,town,chest,enc,prose,commission,module,authoredFloor,region,place};
})();

(() => {
  const weapons = [
    ['longsword','Long Sword',15,'1d8','1d12',5],['broadsword','Broad Sword',10,'2d4','1d6+1',5],
    ['shortsword','Short Sword',10,'1d6','1d8',3],['bastardsword','Bastard Sword',25,'2d4','2d8',8,'two'],
    ['twohander','Two-Handed Sword',50,'1d10','3d6',10,'two large'],['scimitar','Scimitar',15,'1d8','1d8',5],
    ['dagger','Dagger',2,'1d4','1d3',2],['handaxe','Hand Axe',1,'1d6','1d4',4],
    ['battleaxe','Battle Axe',5,'1d8','1d8',7],['mace','Mace',8,'1d6+1','1d6',7,'blunt'],
    ['morningstar','Morning Star',10,'2d4','1d6+1',7,'blunt'],['warhammer','War Hammer',2,'1d4+1','1d4',4,'blunt'],
    ['flail','Flail',15,'1d6+1','2d4',7,'blunt'],['spear','Spear',1,'1d6','1d8',6],
    ['halberd','Halberd',10,'1d10','2d6',9,'two large'],['club','Club',1,'1d6','1d3',4,'blunt'],
    ['staff','Quarterstaff',1,'1d6','1d6',4,'two blunt'],['dart','Darts',5,'1d3','1d2',2,'thrown',3,[1,2,4]],
    ['sling','Sling',1,'1d4+1','1d6+1',6,'blunt',1,[4,8,16]],['shortbow','Short Bow',30,'1d6','1d6',7,'two',2,[5,10,15]],
    ['longbow','Long Bow',75,'1d8','1d8',8,'two large',2,[7,14,21]],['lightxbow','Light Crossbow',35,'1d6+1','1d8+1',7,'two',1,[6,12,18]],
    ['heavyxbow','Heavy Crossbow',50,'1d8+1','1d10+1',10,'two large',1,[8,16,24]],['handxbow','Hand Crossbow',300,'1d3','1d2',5,'',2,[2,4,6]],
    ['javelin','Javelins',3,'1d6','1d6',4,'thrown',1,[2,4,6]],['throwaxe','Throwing Axes',5,'1d6','1d4',4,'thrown',1,[1,2,3]],
    ['throwdagger','Throwing Knives',5,'1d4','1d3',2,'thrown',2,[1,2,3]]
  ];
  for (const [base,name,price,dmg,dmgL,speed,flags='',rof,range] of weapons) {
    const obj = {name,t:rof?'r':'w',price,base,dmg,dmgL,speed};
    if(rof) Object.assign(obj,{rof,range});
    for(const k of flags.split(' ').filter(Boolean)) obj[k]=true;
    EF.items[base]=obj;
  }
  for(const [id,name,price] of [
    ['longsword','Silvered Long Sword',90],['shortsword','Silvered Short Sword',70],['dagger','Silver Dagger',25],
    ['mace','Silver-Headed Mace',85],['spear','Silver-Tipped Spear',40],['warhammer','Silvered War Hammer',60],
    ['dart','Silver Darts',40],['longbow','Long Bow with Silver Shafts',180]
  ]) EF.items['silver_'+id]={...EF.items[id],name,price,silver:true};
  for(const [id,name,ac,price,light,mv] of [
    ['padded','Padded Armor',8,4,true],['leather','Leather Armor',8,5,true],['studded','Studded Leather',7,20,true],
    ['ring','Ring Mail',7,100],['hide','Hide Armor',6,15],['scale','Scale Mail',6,120],['brigandine','Brigandine',6,110],
    ['chain','Chain Mail',5,75],['splint','Splint Mail',4,80,false,2],['banded','Banded Mail',4,200,false,2],
    ['bronzeplate','Bronze Plate Mail',4,400,false,2],['plate','Plate Mail',3,600,false,2],['field','Field Plate',2,2000,false,3],
    ['full','Full Plate',1,5000,false,3]
  ]) EF.items[id]={name,t:'a',base:id,ac,price,light:Boolean(light),...(mv?{mv}:{})};
  EF.items.shield={name:'Shield',t:'s',price:7,bonus:0};
  EF.items.p_heal={name:'Potion of Healing',t:'p',price:50,use:{k:'heal',dice:'2d4+2'}};
  EF.items.p_extraheal={name:'Potion of Extra Healing',t:'p',price:200,use:{k:'heal',dice:'3d8+3'}};
  EF.items.p_antivenom={name:'Antivenom',t:'p',price:60,use:{k:'antidote'}};
  Object.keys(EF.items).forEach(id=>EF.core.add(id));
  for (const [id,name,desc] of [
    ['cellarKey','Brass Cellar Key','Filed thin on one edge. It smells of beer and chimney soot.'],
    ['widowRing','Widow Marrow’s Ring','A plain copper band inscribed with two names.'],
    ['ironKey','Ogre’s Iron Key','Good iron, bent by a very large hand.'],
    ['dawnReliquary','Dawn Reliquary','A silver sun protects the last ember of the abbey.'],
    ['foremanTally','Foreman’s Tally Book','The names of the shift that never came home.'],
    ['kingsSeal','The Iron King’s Seal','A silver impression of a crown of nails.'],
    ['patrolBadges','Twelve Patrol Badges','Twelve scarred brass badges of the Ravel garrison.']
  ]) EF.items[id]={name,t:'q',price:0,desc};

  const lists = {
    M:[
      [['magicmissile','Magic Missile','enemy',9,'missiles','Unerring 1d4+1 darts, one per two levels. Shield blocks them.'],
       ['sleep','Sleep','area',9,'sleep','2d4 Hit Dice of nearby creatures fall asleep, weakest first.',2],
       ['burninghands','Burning Hands','cone',3,'fire','A fan of flame deals 1d3 + 2 per level. Save for half.'],
       ['armor','Armor','ally',1,'armor','Armor class 6 until the field absorbs 8 + level damage.'],
       ['shield','Shield','self',0,'shield','Armor class 4 and immunity to Magic Missile for five rounds.'],
       ['colorspray','Color Spray','cone',4,'stun','A prismatic fan stuns low-HD creatures.'],
       ['spook','Spook','enemy',6,'fear','A visible creature saves or flees for two rounds.']],
      [['stinking','Stinking Cloud','area',8,'nausea','A lingering cloud forces repeated saves against nausea.',2],
       ['mirror','Mirror Image','self',0,'mirror','Illusory doubles intercept incoming blows.'],
       ['strength','Strength','ally',1,'strength','Raises a companion to Strength 18 for one hour per caster level.'],
       ['knock','Knock','door',0,'knock','Opens an applicable lock without a key.'],
       ['web','Web','area',7,'web','Anchored silk restrains anyone who fails a save.',2],
       ['acidarrow','Acid Arrow','enemy',12,'acid','Acid deals 2d4 and continues to burn in later rounds.'],
       ['invisibility','Invisibility','ally',1,'invisible','Hides the target until they attack or cast.'],
       ['blindness','Blindness','enemy',10,'blind','A failed save blinds the target.'],
       ['scare','Scare','area',7,'fear','Weak foes in the area save against terror.',1.7]],
      [['fireball','Fireball','area',12,'fire','Up to 10d6 fire damage in a 2.3-square radius. Save for half.',2.3],
       ['lightning','Lightning Bolt','line',10,'lightning','Up to 10d6 damage along the line to the first obstruction. Save for half.'],
       ['haste','Haste','party',0,'haste','Doubles the company’s movement and attacks for four rounds.'],
       ['holdperson','Hold Person','area',8,'hold','Humanoids fail a save or cannot act.',1.3],
       ['slow','Slow','area',9,'slow','Reduces movement and attacks. Counters Haste.',2.3],
       ['dispel','Dispel Magic','area',10,'dispel','Unravels temporary spells and magical zones.',2.3],
       ['vampiric','Vampiric Touch','enemy',1.5,'vampiric','Drains 1d6 per two levels as temporary hit points.']],
      [['icestorm','Ice Storm','area',10,'cold','Bludgeoning shards rain down for 3d10 damage.',2.3],
       ['stoneskin','Stoneskin','ally',1,'stoneskin','Negates several incoming physical blows.'],
       ['fear','Fear','cone',6,'fear','Creatures in the cone save or flee.']],
      [['conecold','Cone of Cold','cone',7,'cold','A widening frost front deals up to 15d4+15. Save for half.'],
       ['holdmonster','Hold Monster','area',9,'hold','Creatures in the area save or cannot act.',1.5],
       ['cloudkill','Cloudkill','area',10,'cloudkill','Heavy poison banks kill the weak and poison stronger creatures.',2.3]],
      [['chain','Chain Lightning','enemy',12,'chain','Lightning jumps between nearby creatures, losing power at each jump.'],
       ['disintegrate','Disintegrate','enemy',9,'death','Save against petrification or disintegrate.'],
       ['fleshstone','Flesh to Stone','enemy',9,'petrify','Save against petrification or turn to stone.'],
       ['deathspell','Death Spell','area',10,'death','Creatures of eight HD or under must save or die.',2.5]],
      [['delayed','Delayed Blast Fireball','area',12,'fire','A condensed fireball deals up to 20d6+20. Save for half.',2.6],
       ['finger','Finger of Death','enemy',9,'death','Failed death save kills. Survivors take 2d8+1.'],
       ['pwstun','Power Word Stun','enemy',9,'stun','Stuns a creature at 90 hit points or fewer.']],
      [['incendiary','Incendiary Cloud','area',11,'firecloud','A cloud ignites repeatedly for three rounds.',2.7],
       ['pwblind','Power Word Blind','area',10,'blind','Blinds creatures at 100 hit points or fewer.',1.7]],
      [['meteor','Meteor Swarm','area',13,'fire','Four meteors impact around the target, up to 20d6. Save for half.',3],
       ['pwkill','Power Word Kill','enemy',10,'death','Kills a creature with 60 hit points or fewer.']]
    ],
    C:[
      [['curelight','Cure Light Wounds','ally',1.5,'heal','Restores 1d8 hit points to a living companion.'],
       ['bless','Bless','party',0,'bless','Gives allies +1 to hit and saves for five rounds.'],
       ['protevil','Protection From Evil','ally',1.5,'ward','Gives a living ally protection against evil attackers.'],
       ['command','Command','enemy',6,'stun','A single imperative costs a susceptible target its next turn.'],
       ['causelight','Cause Light Wounds','enemy',1.5,'injure','Deals 1d8 damage by touch.'],
       ['magicstone','Magical Stone','enemy',7,'stone','Three blessed stones deal extra damage to undead.']],
      [['holdpersonc','Hold Person','area',8,'hold','Humanoids save or cannot act.',1.3],
       ['aid','Aid','ally',1.5,'aid','Temporary 1d8 hit points and Bless.'],
       ['slowpoison','Slow Poison','ally',1.5,'delaypoison','Delays the onset of existing poison by an hour per level.'],
       ['silence','Silence 15′ Radius','area',10,'silence','Stops spellcasting in the affected zone.',1.5],
       ['resist','Resist Fire/Cold','ally',1.5,'resist','Halves fire and cold damage for six rounds.']],
      [['prayer','Prayer','party',0,'prayer','Allies gain +1 and enemies take −1 to attacks and saves.'],
       ['dispelc','Dispel Magic','area',10,'dispel','Removes temporary magic and magical zones.',2.3],
       ['removepara','Remove Paralysis','ally',4,'removepara','Frees one ally from paralysis, restraint or hold.'],
       ['vestment','Magical Vestment','ally',1.5,'vestment','Consecrated armor improves AC for eight rounds.'],
       ['causeblind','Cause Blindness','enemy',1.5,'blind','Blinds an opponent by touch if the save fails.'],
       ['cureblind','Cure Blindness','ally',1.5,'cureblind','Restores sight to a blinded ally.']],
      [['cureserious','Cure Serious Wounds','ally',1.5,'heal','Restores 2d8+1 hit points.'],
       ['neutralize','Neutralize Poison','ally',1.5,'neutralize','Removes delayed venom from a living ally.'],
       ['causeserious','Cause Serious Wounds','enemy',1.5,'injure','Deals 2d8+1 damage by touch.'],
       ['freeaction','Free Action','ally',1.5,'freeaction','Removes and prevents restraints for six rounds.'],
       ['protevil10','Protection From Evil 10′ Radius','party',0,'ward','Wards the company against evil attacks.']],
      [['curecritical','Cure Critical Wounds','ally',1.5,'heal','Restores 3d8+3 hit points.'],
       ['flamestrike','Flame Strike','area',11,'fire','A column of divine fire deals 6d8. Save for half.',1.2],
       ['causecritical','Cause Critical Wounds','enemy',1.5,'injure','Deals 3d8+3 damage by touch.'],
       ['slayliving','Slay Living','enemy',1.5,'death','Kills by touch unless the target saves.'],
       ['dispelevil','Dispel Evil','enemy',1.5,'banish','Banishes a susceptible undead or fiend.'],
       ['raisedead','Raise Dead','ally',0,'raise','Returns the dead to 1 HP if they survive the shock. Costs one CON.']],
      [['heal','Heal','ally',1.5,'heal','Restores all but 1d4 HP and treats poison and afflictions.'],
       ['bladebarrier','Blade Barrier','area',8,'blades','A whirling wall cuts creatures that occupy it.',1.9],
       ['harm','Harm','enemy',1.5,'injure','Leaves the target with only 1d4 HP on a failed save.']],
      [['holyword','Holy Word','area',7,'holy','Smites evil foes in stages according to their Hit Dice.',2.5],
       ['destruction','Destruction','enemy',7,'death','A failed save pulls a creature into oblivion.'],
       ['resurrection','Resurrection','ally',0,'raise','Restores the dead, including a lost soul, at full HP.']]
    ]
  };
  for(const [type,levels] of Object.entries(lists)) levels.forEach((rows,i)=>rows.forEach(([id,name,target,range,effect,desc,radius])=>{
    const screen = 'curelight cureserious curecritical heal armor strength slowpoison neutralize cureblind'.split(' ').includes(id);
    EF.spells[id]={id,name,type,lvl:i+1,target,range,effect,desc,radius,
      context:target==='door'?'door':effect==='raise'?'sheet':screen?'both':'battle'};
  }));
})();

EF.item = (id,extra) => {
  if (typeof id !== 'string') return null;
  if (id.startsWith('scroll:')) {
    const spell = EF.own(EF.spells,id.slice(7)) && EF.spells[id.slice(7)];
    return spell ? {name:'Scroll of '+spell.name,t:'x',spell:spell.id,price:spell.lvl*100,desc:spell.desc} : null;
  }
  const [base,charges] = id.split('#');
  const defs = extra || (EF.game || EF.assembly)?.defs?.items;
  const item = (EF.own(defs,base) && defs[base]) || EF.items[base];
  return item && charges !== undefined ? {...item,left:Number(charges)} : item || null;
};
EF.itemName = id => {
  const item=EF.item(id);
  return item ? item.name+(item.left!==undefined?' ('+item.left+' charges)':'') : String(id);
};
EF.pregens=[
  {name:'Aldric Thorne',race:'human',cls:'F',align:'NG',color:'#3f6fb5',str:17,dex:13,con:16,int:10,wis:11,cha:13,spec:'longsword',maxhp:12,eq:{melee:'longsword',armor:'chain',shield:'shield'},inv:['dagger']},
  {name:'Seraphine Vale',race:'human',cls:'P',align:'LG',color:'#b79a62',str:16,dex:12,con:14,int:11,wis:14,cha:17,maxhp:10,eq:{melee:'broadsword',armor:'chain',shield:'shield'},inv:['p_heal']},
  {name:'Borin Stonehand',race:'dwarf',cls:'C',align:'LN',color:'#9c7752',str:14,dex:10,con:17,int:10,wis:16,cha:9,maxhp:10,eq:{melee:'mace',missile:'sling',armor:'chain',shield:'shield'},inv:['p_heal']},
  {name:'Lyra Windwhisper',race:'halfelf',cls:'R',align:'CG',color:'#69926a',str:16,dex:16,con:15,int:11,wis:14,cha:12,foe:'goblin',maxhp:11,eq:{melee:'longsword',armor:'studded',missile:'longbow'},inv:['dagger']},
  {name:'Pip Quickfinger',race:'halfling',cls:'T',align:'CN',color:'#b2724e',str:12,dex:18,con:14,int:12,wis:10,cha:14,maxhp:6,eq:{melee:'shortsword',armor:'leather',missile:'sling'},inv:['dagger']},
  {name:'Elowen Starfall',race:'elf',cls:'M',align:'NG',color:'#9476b5',str:9,dex:15,con:12,int:18,wis:12,cha:14,maxhp:4,eq:{melee:'staff',missile:'dart'},inv:['scroll:sleep'],book:Rules.wizardStart.slice()}
].map(c=>({strx:0,lvl:1,xp:0,book:[],prep:{},...c}));

const Saga = {format:'emberfall-exchange',formatVersion:1,kind:'campaign',id:'emberwild-saga',version:'4.0.0',
  title:'The Emberwild Saga',author:'Emberfall',blurb:'From a village cellar to the Witch-Pit, follow the scattered embers of the Dawn.',
  order:['thornwick','hollow','coldharrow','ravenmoor'],modules:{},maps:{},quests:{},defs:{items:{},monsters:{}}};

(() => {
  const {town,enc,chest,prose,place,region,authoredFloor,module,commission}=World;
  Saga.modules.hollow=module('E1','The Hollow Vaults',1,[1,3],2,'Large','Several hours','town',['town','crypt1','crypt2','wild','tower'],60,'coldharrow',
    ['redfang','reliquary','malvek'],['gnolls'],
    {place:'Emberfall',giver:'Reeve Halda',trainer:'Captain Marten',inn:'The Drowsy Lantern',armory:'Ironhand Outfitters',tavern:'The Gilded Tankard',apothecary:'The Gilded Mortar',temple:'The Temple of the Dawn',hall:'Emberfall Town Hall',training:'The Muster Yard'},
    {blurb:'Something is lighting fires in the ruined Abbey of the Dawn. Its bells have been silent for a generation.',
      intro:'River mist gives way to the walls of Emberfall. Above them, where the Dawn Abbey has stood unroofed for forty winters, you can see an orange light.',
      hint:'Find Reeve Halda at the Town Hall. The abbey stair is north of the green.',
      rumors:['The Bloodmanes have taken a watchtower northeast of the town.','A goblin with a bronze sword calls himself Redfang.','Flames move upward from the vaulted sanctum even when the wind is down.'],
      victory:'The abbey casts an honest shadow again. When Halda opens the reliquary at dawn, a small light answers the sun.',
      lose:'On the third morning, smoke from the abbey settles across the town.'});
  Saga.quests.redfang=commission('The Red Fang','Bring down the goblin chieftain beneath the abbey.','The inner gate is in the first undercroft.','The goblins drag their wounded home. Find the one they call Redfang and stop these raids.','The mothers on Old Mill Lane will sleep tonight.',250,750);
  Saga.quests.reliquary=commission('Light of the Dawn','Recover the Dawn Reliquary from the lower vaults.','An ogre on the upper level has the iron key.','The abbey’s silver sun belongs in the town. You will know it by the warmth.','It is still warm. We thought that was only a story.',350,1200,{needItem:'dawnReliquary'});
  Saga.quests.malvek=commission('The Ashen Circle','Defeat Malvek the Ashen and his circle.','Follow the embers to the sanctum beyond the abyss.','A man in robes left with the refugees. Only one empty coffin remained. Find him.','Light a candle for those whose names we do not have.',650,2400);
  Saga.quests.gnolls=commission('The Bloodmane Prisoner','Rescue Tamsin Hask from the Bloodmane Packlord.','Ask at Hask’s farm or follow the northeast ridge to the watchtower.','Tamsin could run twice as fast as her brother. The Bloodmanes took her anyway.','Tamsin will carry that scar. She asked me to thank you.',250,800,{side:true,reveal:['wild','W']});
  Saga.maps.town=town('Emberfall',25,21,['inn','armory','tavern','hall','apothecary','training','temple'],{
    down:['crypt1',12,18,0],exit:['wild',23,3],alley:enc('In the service alley, a knife catches the window light.',[['brigand',2]],{hidden:true,gold:12})});
  Saga.maps.crypt1=authoredFloor('Abbey Undercroft',25,21,{
    lvl:1,variant:0,wall:'crypt',arena:'crypt',prop:'sun window',up:['town',12,3,2],down:['crypt2',12,18,0],locks:[2],keyItem:'ironKey',
    lockText:'The iron panel bears the dawn sun, half buried under a century of rust.',
    wander:{p:.018,table:[{w:3,mons:[['goblin',3]]},{w:1,mons:[['crypt_rat','1d3+1']]}]},
    events:[
      [0,enc('A goblin picket shelters under the broken rose window.',[['goblin',3]])],
      [6,enc('Redfang lifts a bronze sword. A broken tusk juts through his upper lip.',[['redfangBoss',1],['goblin',3]],{quest:'redfang',gold:60,items:['shortsword_1']})],
      [12,enc('The ogre turns a ring of iron keys between fat fingers.',[['ogreKey',1],['goblin',1]],{items:['ironKey']})],
      [18,enc('Lamplight flickers in eyeless skulls.',[['skeleton',5]])],
      [24,enc('Something under the pews clicks its teeth.',[['crypt_rat',4]])],
      [30,enc('Rust-red spiders move among the ribbed arches.',[['spider',2],['centipede',2]])],
      [3,chest('A sacristan’s box, its lock sealed with tallow.',24,['p_heal'])],[9,chest('A chipped enamel coffer.',55,['silver_dagger'],{trap:'dart'})],
      [15,chest('A pilgrim’s knapsack lies folded under the stone bench.',18,['scroll:bless'])],[21,chest('A dry niche holds two bottles.',20,['p_heal','p_antivenom'])],
      [27,chest('A tithe chest wedged against the altar rail.',32,['silver_mace'])],[33,chest('Bright metal gleams between cracked flagstones.',41,['ring_protect_1'])]
    ]});
  const descent=Saga.maps.crypt1.grid[2];
  Saga.maps.crypt1.grid[2]=descent.slice(0,12)+'L'+descent.slice(13);
  Saga.maps.crypt2=authoredFloor('The Hollow Vaults',25,21,{
    lvl:3,variant:1,wall:'abyss',arena:'sanctum',vault:30,prop:'abyss',up:['crypt1',12,3,2],
    wander:{p:.021,table:[{w:2,mons:[['skeleton',4]]},{w:1,mons:[['acolyte',2]]}]},events:[
      [0,enc('Ghouls drag a pew across the shrine entrance.',[['ghoul',3]])],
      [6,enc('Malvek stands beyond the abyss lip. Embers pass him and vanish above the pillars.',[['malvekBoss',1],['acolyte',2],['skeleton',2]],{quest:'malvek',gold:240,items:['dawnblade','p_extraheal']})],
      [12,enc('A voice recites the names of the dead in reverse.',[['acolyte',4]],{hidden:true})],
      [18,enc('The channel runs black. A serpent slides out of the water.',[['vault_serpent',1],['ghoul',1]])],
      [24,enc('An iron censer swings on a chain that no hand holds.',[['shade',3]])],
      [30,enc('A suit of armor heaves itself upright beside its empty coffin.',[['boneguard',3]])],
      [3,chest('The silver sun is warm enough to dry your gloves.',50,['dawnReliquary'],{quest:'reliquary',guard:'a'})],
      [9,chest('Offerings lie tangled in a wreath of charred wire.',140,['wand_fire#5','p_heal'],{guard:'b',trap:'rune'})],
      [15,chest('A pile of ash hides a pearl.',50,['pearl'])],[21,chest('Three vials clink in a pewter case.',26,['p_antivenom','p_heal'])],
      [27,chest('A linen wrapping protects a bar of cold silver.',39,['warhammer_1'])],[33,chest('A hymn book still opens to the prayer for rain.',58,['scroll:holdpersonc','p_heal'])]
    ]});
  Saga.maps.tower=authoredFloor('Bloodmane Watchtower',19,15,{
    lvl:2,variant:0,wall:'keep',arena:'keep',prop:'standard',up:['wild',31,10,2],rows:[2,6,10],events:[
      [0,enc('A warning bark sounds from the kennels.',[['worg',2],['gnoll',1]])],
      [6,enc('The Packlord steps away from a chained oak door. Someone is alive behind it.',[['packlord',1],['gnoll',3]],{quest:'gnolls',gold:70})],
      [12,enc('A Bloodmane bowman kicks over the cookfire.',[['gnoll_archer',2]])],
      [3,chest('A belt pouch hangs from a kennel post.',24,['p_heal'])],[9,chest('Tamsin is alive. She leaves a purse on the table and runs for the light.',55,['longbow_1'],{guard:'b'})],
      [15,chest('The watch captain’s old footlocker.',42,['scroll:armor'])]
    ]});
  Saga.maps.wild=region('The Emberwild',48,32,551,[
    ['H',23,3,place('Emberfall','village','The river bends beneath the town walls.',{home:true})],
    ['M',10,8,place('Millbrook','village','A waterwheel turns behind the mill.',{hamlet:true,bed:true,shop:true})],
    ['W',31,10,place('Bloodmane Watchtower','tower','A red mane hangs from a leaning tower.',{enter:['tower',9,12,0]})],
    ['B',38,18,place('Brigand Camp','camp','A stolen wagon is backed against the trees.',{fight:{mons:[['brigand',4]],arena:'forest',gold:55,items:['p_heal'],text:'The brigands draw steel.',scout:'Four bedrolls, two lookouts.'},after:'The waggon bed is cold.'})],
    ['C',14,13,place('Hermit’s Cottage','hut','Bundles of herbs hang above a copper pot.',{heal:true})],
    ['D',23,21,place('Dawnstones','menhir','The standing stones hold the warmth of sunrise.',{holy:true,xp:30})],
    ['S',6,23,place('Spider Hollow','cave','Silken strands link the trees.',{fight:{mons:[['spider',3]],arena:'forest',gold:45,items:['p_antivenom'],scout:'Three shapes large as stools.'},after:'The silk moves only in the wind.'})],
    ['F',38,8,place('Hask Farmstead','hut','Tamsin’s brother points to the northeast ridge.',{reveal:['wild','W']})],
    ['A',11,26,place('Drowned Chapel','ruin','Only the roof of the chapel is visible through the reeds.',{cache:{gold:25,items:['scroll:protevil'],text:'A silver plate survived above the water.'}})],
    ['G',34,31,place('Greywater Pass','road','At this height the river is a pale thread.',{road:true})]
  ],'ember',1);
  Saga.maps.wild.enc={
    '.':[{w:3,mons:[['brigand','1d4+1']],toll:true},{w:1,mons:[['wolf','1d4+1']]}],
    '=':[{w:2,mons:[['brigand','1d3+1']],toll:true},{w:2,mons:[],pass:true,day:true}],
    'T':[{w:3,mons:[['wolf',4]]},{w:2,mons:[['spider','1d3+1']],night:true}],
    'n':[{w:2,mons:[['gnoll',3]],pass:true}],'%':[{w:4,mons:[['ghoul',3]],night:true},{w:1,mons:[['centipede',4]]}]
  };
})();
