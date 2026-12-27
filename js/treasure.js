'use strict';
const Treasure = (() => {
  const bins={}; const categoryWeights={potions:20,scrolls:15,rings:5,devices:5,worn:15,armor:15,swords:11,arms:14};
  function add(id,item,tier,category,weight=7) {
    if(EF.own(EF.items,id)) throw Error('Duplicate item '+id);
    EF.items[id]={...item,tier,weight};
    if(category) (bins[category] ||= []).push({id,tier,w:weight});
  }
  function weapon(id,base,bonus,options={}) {
    const weapon=EF.items[base], name=options.name || weapon.name+' +'+bonus;
    add(id,{...weapon,name,price:options.price||350+bonus*bonus*460,bonus,desc:options.desc||'Enchanted steel: +'+bonus+' to attack and damage.',...options},
      Math.min(5,bonus),base.includes('sword')||base==='twohander'||base==='scimitar'?'swords':'arms',options.weight||8);
  }
  for(const base of Object.keys(EF.items).filter(id=>['w','r'].includes(EF.items[id].t)&&EF.items[id].base===id))
    for(let bonus=1;bonus<=4;bonus++) {
      const limit=['longsword','broadsword','shortsword','mace','staff','lightxbow','sling','longbow','shortbow','dart'].includes(base)?4:
        ['twohander','dagger','battleaxe','warhammer','flail','spear','handaxe','scimitar','morningstar','heavyxbow'].includes(base)?2:1;
      if(bonus<=limit) weapon(base+'_'+bonus,base,bonus);
    }
  for(const base of Object.keys(EF.items).filter(id=>['a','s'].includes(EF.items[id].t))) {
    for(let bonus=1;bonus<=3;bonus++) {
      const item=EF.items[base];
      add(base+'_'+bonus,{...item,name:item.name+' +'+bonus,price:item.price+700*bonus*bonus,bonus,
        desc:'Enchantment improves armor class by '+bonus+'.'},bonus,'armor',8);
    }
  }
  weapon('dawnblade','longsword',2,{name:'Dawnblade',vs:{undead:4},extra:['1d4','fire'],desc:'Under the burnished bronze, a strand of dawn fire still runs.'});
  weapon('ironblade','bastardsword',2,{name:'Silver of the Iron King',silver:true,slay:{undead:2},desc:'A silvered blade carrying the winter’s edge.'});
  weapon('ravenstaff','staff',3,{name:'Vharra’s Oathstaff',fx:{save:2},vs:{fiend:5},desc:'The oath lines on the haft shimmer when magic is near.'});
  weapon('vorpal','twohander',5,{name:'Vorpal Great Sword',special:'vorpal',weight:1,desc:'On a perfect strike, this blade may sever a mortal head.'});
  weapon('disruptor','mace',3,{name:'Mace of Disruption',special:'disrupt',weight:2,desc:'Its sacred head can destroy an undead creature.'});
  weapon('lifedrinker','scimitar',4,{name:'Lifedrinker',special:'leech',weight:2,desc:'Restores vitality to its bearer with every successful cut.'});
  weapon('flametongue','longsword',2,{name:'Flame Tongue',extra:['1d6','fire'],desc:'A crawling line of fire follows each strike.'});
  const trinkets=[
    ['ring_regen','Ring of Regeneration','g',null,{regen:2},4,3,'Heals two hit points per combat round and speeds camp recovery.'],
    ['ring_action','Ring of Free Action','g',null,{freeAction:true},3,5,'Prevents hold, web and paralysis.'],
    ['ring_invis','Ring of Invisibility','g',null,{invisible:true},3,3,'Starts its bearer concealed. Attacking or casting breaks concealment.'],
    ['ring_wizardry','Ring of Wizardry','g',null,{doubleSlots:[1]},3,4,'Doubles first-level wizard preparation slots.'],
    ['ring_archmage','Ring of the Archmage','g',null,{doubleSlots:[2,3],save:1},5,1,'Doubles wizard slots at levels two and three and improves saves.'],
    ['ring_ember','Ring of Embers','g',null,{fireproof:true},2,6,'Halves fire damage.'],
    ['ring_rime','Rime Band','g',null,{coldproof:true},2,6,'Halves cold damage.'],
    ['ring_storm','Stormglass Ring','g',null,{stormproof:true},4,4,'Halves lightning damage.'],
    ['belt_hill','Girdle of Hill Giant Strength','m','belt',{str:[19]},3,3,'Raises strength to 19.'],
    ['belt_stone','Girdle of Stone Giant Strength','m','belt',{str:[21]},4,2,'Raises strength to 21.'],
    ['belt_storm','Girdle of Storm Giant Strength','m','belt',{str:[24]},5,1,'Raises strength to 24.'],
    ['glove_ogre','Gauntlets of Ogre Power','m','gloves',{str:[18,100]},2,4,'Grants exceptional strength of 18/00.'],
    ['boots_speed','Boots of Speed','m','boots',{haste:true},4,2,'Doubles movement and attack rate in battle.'],
    ['boots_shadow','Boots of the Soft Step','m','boots',{skill:{ms:20,hs:10}},2,5,'Improves moving silently and hiding.'],
    ['glove_pick','Gloves of the Locksmith','m','gloves',{dex:1,skill:{ol:15,ft:10}},2,6,'Adds Dexterity and aids lock and trap work.'],
    ['cloak_mirror','Cloak of the Double','m','cloak',{mirror:2},4,3,'Starts a battle with two images.'],
    ['cloak_missile','Cloak of the Windward Step','m','cloak',{missileAc:3},3,4,'Improves armor class against missiles.'],
    ['neck_action','Amulet of Free Motion','m','neck',{freeAction:true},3,4,'Breaks bonds and prevents restraints.'],
    ['neck_poison','Periapt of Clear Blood','m','neck',{noPoison:true},2,4,'Prevents new poisoning.'],
    ['neck_drain','Amulet of Life','m','neck',{noDrain:true},4,3,'Protects against level drain.'],
    ['neck_gaze','Mirror of the Basilisk','m','neck',{noGaze:true},3,4,'Protects against gaze attacks.'],
    ['charm_courage','Charm of Courage','m','charm',{noFear:true},2,6,'Prevents magical fear.'],
    ['charm_paralysis','Charm of the Swift','m','charm',{noParalysis:true},3,5,'Protects against paralysis.'],
    ['charm_magic','Talisman of the Silver Star','m','charm',{magicResist:25,save:2},5,2,'Grants 25% magic resistance and improves saves.'],
    ['charm_accuracy','Talisman of the Hawk','m','charm',{hit:2,dmg:1},4,5,'Adds accuracy and damage on weapon attacks.']
  ];
  for(const [id,name,t,slot,fx,tier,w,desc] of trinkets) add(id,{name,t,slot,fx,price:tier*tier*420,desc},tier,t==='g'?'rings':'worn',w);
  for(let i=1;i<=4;i++) {
    add('ring_protect_'+i,{name:'Ring of Protection +'+i,t:'g',price:850*i*i,fx:{ac:i,save:i},desc:'Improves AC and saving throws. Protection rings do not stack.'},i,'rings',7);
    add('cloak_protect_'+i,{name:'Cloak of Protection +'+i,t:'m',slot:'cloak',price:780*i*i,fx:{ac:i,save:i},desc:'Improves AC and saving throws.'},i,'worn',6);
    add('bracers_'+(9-i*2),{name:'Bracers of Armor AC '+(9-i*2),t:'m',slot:'gloves',price:800*i*i,only:'M',fx:{baseAc:9-i*2},desc:'Creates a protective field for unarmored mages.'},i,'worn',5);
  }
  for(const [id,name,tier,spells,lvl,charges,flags] of [
    ['wand_fire','Wand of Fire',2,['burninghands','fireball'],6,12],['wand_frost','Wand of Frost',3,['icestorm','conecold'],9,12],
    ['wand_storm','Wand of Lightning',3,['lightning','chain'],10,12],['wand_missile','Wand of Magic Missiles',1,['magicmissile'],3,15],
    ['wand_web','Wand of Web',2,['web','stinking'],5,10],['wand_fear','Wand of Dread',2,['scare','fear'],7,10],
    ['wand_wonder','Wand of Wonder',4,['colorspray','fireball','invisibility','lightning','slow'],11,12,{random:true}],
    ['staff_heal','Staff of Healing',3,['curelight','cureserious','neutralize'],8,9,{camp:true}],
    ['staff_power','Staff of Power',5,['shield','chain','conecold','meteor'],18,12],
    ['rod_restore','Rod of Resurrection',5,['resurrection'],18,4,{camp:true}]
  ]) add(id,{name,t:'d',price:700*tier*tier,charges,use:{k:'cast',spells,lvl,...flags},desc:'Casts '+spells.map(id=>EF.spells[id].name).join(', ')+'.'},tier,'devices',id==='rod_restore'?1:5);
  for(const [fx,name,tier] of [['strength','Giant Might',2],['haste','Speed',2],['heroism','Heroism',2],['invisible','Invisibility',2],['fireproof','Fire Protection',2],['stoneskin','Stoneskin',3]])
    add('p_'+fx,{name:'Potion of '+name,t:'p',price:tier*100,use:{k:'buff',fx},desc:'Grants '+name.toLowerCase()+' for a short time.'},tier,'potions',7);
  for(const [id,name,tier,price] of [['amber','Polished Amber',1,95],['pearl','River Pearl',1,150],['garnet','Red Garnet',2,235],['ruby','Star Ruby',3,530],['sapphire','Blue Sapphire',3,650],['blackpearl','Black Pearl',4,1100],['emerald','Octagonal Emerald',4,1500],['diamond','Frost Diamond',5,2800],['brooch','Silver Filigree Brooch',2,410],['diadem','Platinum Diadem',5,3200]])
    add(id,{name,t:'v',price,desc:'A valuable trade good. Merchants pay its full value.'},tier,null);
  for(const [stat,name] of [['str','Bodily Strength'],['dex','Quickness'],['con','Health'],['int','Clear Thought'],['wis','Understanding'],['cha','Influence']])
    add('book_'+stat,{name:'Tome of '+name,t:'k',price:4300,stat,desc:'A one-use book. Raises its ability by one, to a maximum of 18.'},5,'worn',1);
  for(const [ward,name] of [['undead','the Dead'],['fiend','Fiends'],['giant','Giants'],['dragon','Dragons'],['vermin','Vermin'],['elemental','Elementals']])
    add('ward_'+ward,{name:'Scroll of Protection from '+name,t:'x',price:250,ward,desc:'Wards the company against this creature type during battle.'},2,'scrolls',6);
  const cross=[
    ['sunken_helm','Charm of the Sunken Helm','charm',{save:1},1],
    ['scout_cloak','Forester’s Mantle','cloak',{skill:{ms:8,hn:15}},1],
    ['road_boots','Wayfarer’s Boots','boots',{ac:1},1],
    ['raven_neck','Raven Eye Pendant','neck',{hit:1,missileAc:1},2],
    ['silt_belt','Riverstone Belt','belt',{dmg:2,save:1},2],
    ['moon_gloves','Pale Grip','gloves',{dex:2,ac:1},3],
    ['safe_charm','Copper Vigil','charm',{noFear:true,noDrain:true},4],
    ['star_cloak','Nightwatch Cloak','cloak',{save:3,magicResist:15},4],
    ['heart_neck','Heart of the Glacier','neck',{coldproof:true,regen:1},4],
    ['flame_belt','Furnace Girdle','belt',{str:[18,76],fireproof:true},4],
    ['wind_boots','Windstride Boots','boots',{haste:true,missileAc:2},5],
    ['star_charm','Dawnstone','charm',{noPoison:true,noParalysis:true,save:3},5]
  ];
  for(const [id,name,slot,fx,tier] of cross) {
    if(Object.keys(EF.items).length>=260) break;
    add(id,{name,t:'m',price:tier*650,slot,fx,desc:'A fine enchanted '+slot+' with a protective or movement benefit.'},tier,'worn',5);
  }
  for(const [id,tier] of [['p_heal',1],['p_extraheal',2],['p_antivenom',1]]) (bins.potions ||= []).push({id,tier,w:14});
  for(const [id,s] of Object.entries(EF.spells)) (bins.scrolls ||= []).push({id:'scroll:'+id,tier:Math.ceil(s.lvl/2),w:s.context==='battle'?8:5});
  function roll(rng,level,kind='chest') {
    const tier=EF.clamp(Math.ceil(level/4),1,5), hoard=kind==='hoard', cache=kind==='cache';
    const gold=Math.max(5,5*Math.round(25*level**1.45*(.6+rng()*.8)*(hoard?6:cache?2:1)/5));
    const count=hoard?3+Dice.die(2,rng):cache?1+Number(rng()<.4):Number(rng()<.5);
    const items=[];
    for(let i=0;i<count;i++) {
      const cat=Dice.weighted(Object.entries(categoryWeights).map(([id,w])=>({id,w})),rng).id;
      const cap=Math.min(5,tier+(hoard&&rng()<.4?1:0));
      const table=(bins[cat]||[]).filter(it=>it.tier<=cap).map(it=>({...it,w:it.w/Math.pow(1.7,cap-it.tier)}));
      const chosen=Dice.weighted(table,rng);
      if(chosen) items.push(chosen.id+(EF.item(chosen.id)?.t==='d'?'#'+Dice.die(EF.item(chosen.id).charges,rng):''));
    }
    if(hoard) items.push(tier>2?'p_extraheal':'p_heal',Dice.pick(['amber','pearl','garnet','ruby'].slice(0,Math.min(4,tier)),rng));
    return {gold,items};
  }
  const mundane=Object.keys(EF.items).filter(id=>EF.core.has(id));
  function stock(tier) {
    const arms=mundane.filter(id=>['w','a','r','s'].includes(EF.items[id].t));
    const ap=mundane.filter(id=>EF.items[id].t==='p');
    for(const [id,it] of Object.entries(EF.items)) {
      if(it.tier>=tier || it.weight<4 || it.tier===undefined) continue;
      if(['w','r','a','s'].includes(it.t)&&it.tier>=tier-2) arms.push(id);
      if(['p','x','d'].includes(it.t)) ap.push(id);
    }
    const max=tier*2-1;
    for(const [id,s] of Object.entries(EF.spells)) if(s.lvl<=max && s.lvl>=max-3 && (s.context==='battle'||s.context==='both'||id==='knock')) ap.push('scroll:'+id);
    return {armory:arms,apothecary:ap,store:[...arms.filter(id=>EF.items[id].price<=180),...ap.filter(id=>EF.item(id).price<=250)]};
  }
  return {roll,stock};
})();
