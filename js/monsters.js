'use strict';
const BestiaryData = (() => {
  const undead = {undead:1,half:'blunt',immune:['sleep','charm','hold','poison','cold','death']};
  const fig = (shape,like,tall,main,second,gear=[],marks=[],hover) => ({shape,like,tall,colors:{main,second},gear,marks,...(hover?{hover}:{})});
  function make(name,hd,ac,mv,atk,size,ml,tags,visual,more={}) {
    const dice=hd<1?'1d4':Math.floor(hd)+'d8'+(hd%1?'+'+Math.round(hd%1*10):'');
    const xp=Math.max(7,Math.round((hd * hd * 17 + 12 + (atk.length-1)*hd*5)*((more.traits?.need || more.cast)?1.25:1)));
    return {name,hd,hp:dice,ac,mv,thac0:Math.max(2,21-Math.ceil(hd)),atk,size,ml,xp,gold:0,tags,fig:visual,...more};
  }
  const people=(like,tall,skin,wear,gear,marks)=>fig('humanoid',like,tall,skin,wear,gear,marks);
  const beast=(like,tall,main,shade)=>fig('quadruped',like,tall,main,shade);
  const breath=(type,dmg,len,uses,name,shape='cone')=>({type,dmg,len,uses,shape,name,save:3});
  const cast=(lvl,type,list)=>({lvl,type,list});
  const ranged=(name,dmg,range,rof=1)=>({name,dmg,range,rof});
  const venom=(k,dmg,mod=0)=>({k,dmg,mod});
  const monsterRows = [
    ['giant_rat','Giant Rat',.5,7,12,['1d3'],'S',6,['animal','vermin'],beast('rat',1.4,'#695d4d','#b79b84'),'As large as a terrier and clever about traps.'],
    ['crypt_rat','Crypt Rat',1,7,12,['1d4'],'S',8,['animal','vermin'],beast('rat',1.6,'#514843','#be8f8a'),'Feeds on candle tallow and the bones of pilgrims.',{traits:{poison:venom('hurt','1d3',3)}}],
    ['centipede','Giant Centipede',.5,9,10,['1d2'],'S',7,['vermin'],fig('centipede','centipede',.9,'#9c6748','#3e3029'),'Its bite carries a numbing venom.',{traits:{poison:venom('para','1d3',4)}}],
    ['kobold','Cellar Kobold',.5,7,9,['1d4'],'S',7,['kobold','humanoid'],people('kobold',3.3,'#a06e51','#52443a',['spear','rags']),'A keen miner with an ear for footsteps.',{hp:'1d6',gold:'1d4'}],
    ['kobold_guard','Kobold Pan Guard',1,6,9,['1d4+1'],'S',10,['kobold','humanoid'],people('kobold',3.6,'#9e7955','#70604b',['spear','pan lid'],['split ear']),'The lid of a stew pan makes a serviceable shield.',{hp:'1d6+1',gold:'1d4'}],
    ['skarrik','Skarrik, the Kettle King',2,6,9,['1d6'],'S',17,['kobold','humanoid'],people('kobold',4.1,'#ac885a','#723f35',['shortsword','kettle crown','quilted coat'],['dented copper kettle','broken ear']),'The brewers’ copper kettle has turned the head of a kobold king.',{leader:true,hp:14,xp:120,gold:'2d6+3'}],
    ['fire_beetle','Fire Beetle',1.2,4,9,['1d6'],'S',9,['insect','vermin'],fig('insect','beetle',1.2,'#6a4932','#df7a36'),'Its red glands will glow in the dark for days.'],
    ['wolf','Grey Wolf',2,7,15,['1d6'],'M',9,['animal','wolf'],beast('wolf',2.7,'#797168','#9b8a76'),'Hunts downwind and breaks off if the pack fails.'],
    ['brigand','Road Brigand',1,7,12,['1d6'],'M',8,['human','humanoid','evil'],people('human',5.9,'#b9886e','#554c45',['club','hood']),'A toll collector with a questionable charter.',{gold:'2d6',ranged:ranged('Hunting bow','1d6',[3,6,10])}],
    ['goblin','Goblin Raider',1,6,9,['1d6'],'S',8,['goblin','humanoid','evil'],people('goblin',4.2,'#9a9a65','#756047',['shortsword','wood shield']),'The Dawn Abbey’s raiders know its cellars better than the priests.',{gold:'2d4'}],
    ['redfangBoss','Redfang',3,5,9,['1d8'],'M',16,['goblin','humanoid','evil'],people('goblin',4.9,'#909059','#7a3932',['broadsword','iron helmet'],['broken red tusk']),'He carries a blade of bronze. He has never been seen to run.',{hp:22,leader:true,gold:'3d8'}],
    ['skeleton','Abbey Skeleton',1,7,12,['1d6'],'M',20,['undead'],people('skeleton',5.8,'#dbccb1','#564c41',['shortsword']),'Blades slip off dry ribs. A mace does not.',{traits:undead}],
    ['spider','Vault Spider',2,6,12,['1d6'],'M',9,['vermin','spider'],fig('spider','spider',1.9,'#5a483d','#a27352'),'The smallest is wide enough to block a doorway.',{traits:{poison:venom('hurt','2d4',1)}}],
    ['ogreKey','The Abbey Gaoler',4.1,5,9,['1d10'],'L',13,['ogre','giant','evil'],people('ogre',8.6,'#b08a64','#685342',['club','iron keys']),'He has the key to the lower abbey.',{hp:28,gold:'3d8'}],
    ['ghoul','Abbey Ghoul',2,6,9,['1d3','1d3','1d6'],'M',13,['undead'],people('zombie',5.8,'#a2a48a','#64594a',['rags']),'Elves are proof against its particular paralytic touch.',{traits:{...undead,undead:3,half:undefined,paralyze:'1d3'}}],
    ['acolyte','Ashen Acolyte',2,7,12,['1d6'],'M',11,['human','humanoid','evil'],people('human',5.8,'#c28d70','#674b4c',['staff','hood','robe']),'They carry the abbey’s old vows written backward.',{cast:cast(2,'C',{causelight:1,bless:1}),gold:'2d6'}],
    ['malvekBoss','Malvek the Ashen',5,4,12,['1d6'],'M',18,['human','humanoid','evil'],people('human',6.2,'#b69483','#712f35',['staff','ash robes','hood'],['burned right cheek']),'He reads a liturgy to the fire below.',{hp:34,leader:true,gold:'5d10',cast:cast(5,'M',{magicmissile:2,burninghands:1,mirror:1,fireball:1})}],
    ['vault_serpent','Censer Serpent',4,5,12,['1d8'],'L',12,['animal','serpent'],fig('serpent','snake',3.8,'#626d58','#aa8949'),'Coins have grown between its scales.',{traits:{grab:'1d4',poison:venom('hurt','2d6')}}],
    ['shade','Coffin Shade',3,6,12,['1d6'],'M',17,['undead','evil'],fig('humanoid','shadow',6,'#767787','#352c46',['rags'],[],.6),'A shadow with a colder shadow beneath it.',{traits:{...undead,undead:4,half:undefined,need:'silver',weaken:1}}],
    ['boneguard','Bone Guard',3,4,9,['1d8'],'M',20,['undead'],people('skeleton',6.1,'#cec1a7','#6e6861',['mace','chain','iron helmet']),'Buried in the best mail in the village.',{traits:{...undead,undead:2},gold:'2d6'}],
    ['gnoll','Bloodmane Gnoll',2,6,12,['1d8'],'M',11,['gnoll','humanoid','evil'],people('gnoll',6.9,'#a57a52','#624637',['battleaxe','fur']),'It laughs once before it closes.',{gold:'2d8'}],
    ['gnoll_archer','Bloodmane Fletcher',2,6,12,['1d6'],'M',11,['gnoll','humanoid','evil'],people('gnoll',6.6,'#a77d5e','#62554a',['longbow','leather']),'Feathers stained with red ochre mark each arrow.',{ranged:ranged('Long bow','1d8',[5,10,15],2),gold:'2d6'}],
    ['packlord','Bloodmane Packlord',4,4,12,['1d10','1d6'],'L',17,['gnoll','humanoid','evil'],people('gnoll',7.5,'#aa754e','#6f332f',['battleaxe','iron shield','fur'],['scarred muzzle']),'No Bloodmane challenges him twice.',{hp:28,leader:true,gold:'4d10'}],
    ['worg','Moor Worg',3,6,15,['1d8'],'M',12,['animal','wolf','evil'],beast('wolf',3.6,'#635b5d','#79625b'),'Its tracks are wider than a soldier’s palm.'],
    ['bugbear','Bugbear Miner',3.1,5,9,['2d4'],'L',11,['goblin','bugbear','humanoid','evil'],people('bugbear',7.4,'#9a8260','#655b45',['morningstar','fur']),'Can cross a drift without a stone falling.',{traits:{ambush:1},gold:'3d6'}],
    ['gorrak','Gorrak Skullsplitter',6,3,9,['1d10','1d6'],'L',17,['goblin','bugbear','humanoid','evil'],people('bugbear',8.1,'#9a7960','#68524a',['club','iron helmet'],['upturned miner’s helmet']),'Uses a rail where another man might carry a spear.',{hp:43,leader:true,gold:'6d10'}],
    ['rock_worm','Spoil Worm',4,6,6,['2d6'],'L',13,['animal','worm'],fig('worm','worm',3.4,'#887463','#94664c'),'It can digest iron, but prefers the grease on cart wheels.',{traits:{grab:'1d4'}}],
    ['rust_monster','Rust Monster',5,2,15,['1d4'],'M',10,['beast'],beast('rustbeast',3.2,'#a56741','#8a5640'),'Keep unenchanted iron well away from its feelers.',{traits:{rust:true}}],
    ['ogre','Hill Ogre',4.1,5,9,['1d10'],'L',11,['giant','ogre','evil'],people('ogre',8.8,'#a98a69','#655144',['club','fur']),'Cold nights bring it down from the hills.',{gold:'3d8'}],
    ['barrow_wight','Barrow Wight',4,5,12,['1d6'],'M',17,['undead','evil'],people('zombie',6,'#99a6a2','#677277',['shortsword','rags']),'Its grasp steals more than warmth.',{traits:{...undead,undead:5,half:undefined,need:'silver',drain:1}}],
    ['frost_dead','Frozen Retainer',2,6,9,['1d6'],'M',20,['undead'],people('skeleton',5.8,'#b5c4c7','#52636b',['spear','iron helmet']),'Cold makes the old armor surprisingly strong.',{traits:{...undead,undead:2,vulnerable:['fire']}}],
    ['frost_wolf','Rime Hound',4,5,15,['1d8'],'L',14,['animal','wolf'],beast('wolf',4.1,'#aebfc6','#69808a'),'Its breath leaves frost on far walls.',{traits:{immune:['cold'],vulnerable:['fire'],breath:breath('cold','2d6',4,2,'Rime breath')}}],
    ['iron_sentry','Iron Sentry',5,2,6,['2d6'],'L',20,['construct'],people('iron',7.4,'#777b7a','#424d53',['mace','iron helmet']),'A hammered watcher, older than the mine.',{traits:{need:1,immune:['sleep','charm','hold','poison','cold','death']}}],
    ['iron_king','The Iron King',8,1,9,['2d6','1d8'],'L',20,['undead','evil'],people('skeleton',8.5,'#bacccb','#5a7483',['bastardsword','iron crown','chain'],['crown of nails']),'Each step draws the warmth out of the stone.',{hp:62,leader:true,gold:'8d10',traits:{...undead,undead:8,half:undefined,need:'silver',drain:1,fear:true}}],
    ['troll','Moor Troll',6.3,4,12,['1d6','1d6','1d10'],'L',14,['troll','giant','evil'],people('troll',8.6,'#879473','#675634',['rags']),'It heals quickly unless struck with fire or acid.',{traits:{regen:3}}],
    ['gnashrot','Gnashrot',8,3,12,['1d8','1d8','2d6'],'L',17,['troll','giant','evil'],people('troll',10.2,'#829372','#6b5140',['club','rags'],['pink scar across shoulder']),'The troll has collected the entire causeway in his teeth.',{hp:66,leader:true,traits:{regen:4},gold:'5d12'}],
    ['gargoyle','Raven Gargoyle',4.4,5,10,['1d4','1d4','1d6'],'M',14,['beast','evil'],people('gargoyle',6.3,'#8d8886','#605d61',['stone wings','horns']),'The first warning is often stone dust.',{traits:{need:1,fly:true}}],
    ['hellhound','Hell Hound',5,4,12,['1d8'],'M',13,['fiend','wolf','evil'],beast('hellhound',3.6,'#554138','#9a4d32'),'Its breath carries heat and cinders.',{traits:{immune:['fire'],breath:breath('fire','3d6',4,2,'Cinder breath')}}],
    ['grull','Grull of Raven Keep',9,2,12,['2d8+2'],'H',18,['giant','humanoid','evil'],people('giant',15.7,'#b8906d','#715345',['huge club','fur','iron bands'],['scar over nose']),'Grull holds court in a hall built for people half his height.',{hp:75,leader:true,gold:'8d10',ranged:ranged('Thrown masonry','2d8',[4,8,12])}],
    ['vharra','Vharra, the Witch-Queen',11,0,12,['1d8'],'M',20,['human','humanoid','evil'],people('witch',6.5,'#b5a49c','#532f47',['staff','robe','silver crown'],['ash braid']),'She speaks every oath in the voice that first swore it.',{hp:74,leader:true,gold:'9d10',traits:{magicResist:20},cast:cast(11,'M',{mirror:1,lightning:2,holdmonster:1,fireball:1,stoneskin:1})}]
  ];
  for(const [id,name,hd,ac,mv,atk,size,ml,tags,visual,lore,more] of monsterRows) EF.monsters[id]=make(name,hd,ac,mv,atk,size,ml,tags,visual,{lore,...more});
  return {make,fig,people,beast,undead,breath,cast,ranged,venom};
})();

(() => {
  const {make,fig,beast,people,undead,breath,cast,ranged,venom}=BestiaryData;
  const extra = {
    moor_hag:make('Moor Hag',6,3,12,['1d6','1d6'],'M',15,['fey','evil'],people('witch',6.8,'#9c9c77','#514c49',['hood','rags']),{traits:{gaze:{k:'fear',save:4,mod:0}}}),
    fallen_watch:make('Fallen Watchman',4,5,9,['1d8'],'M',20,['undead'],people('skeleton',6,'#c5bead','#6d5950',['spear','chain']),{traits:{...undead,undead:4}}),
    raven_witch:make('Raven Witch',6,4,12,['1d6'],'M',14,['human','evil'],people('witch',6.2,'#b49c8e','#4f3d5a',['staff','hood','robe']),{cast:cast(6,'M',{magicmissile:2,blindness:1,web:1})}),
    hill_giant:make('Hill Giant',8,3,12,['2d8'],'H',15,['giant','evil'],people('giant',14.8,'#aa8163','#625143',['huge club','fur']),{ranged:ranged('Boulder','2d6',[4,8,12])}),
    raven_swarm:make('Raven Flock',2,7,15,['1d4','1d4'],'S',11,['animal','bird'],fig('bird','raven',2.4,'#444350','#79747d',[],[],2.5),{traits:{fly:true}}),
    witch_troll:make('Witch-Pit Troll',7,3,12,['1d6','1d6','1d10'],'L',14,['troll','giant','evil'],people('troll',9.7,'#79918a','#665751',['rags']),{traits:{regen:4,slowTouch:true}}),
    night_wraith:make('Night Wraith',6,3,15,['1d8'],'M',19,['undead','evil'],fig('humanoid','shadow',6.7,'#7c799b','#41394d',['robe'],[],1),{traits:{...undead,undead:7,need:1,drain:1}}),
    ash_demon:make('Keeper of the Ash Oath',9,1,12,['1d8','1d8','2d6'],'L',18,['fiend','evil'],people('gargoyle',8.9,'#995c4f','#543943',['horns','wings']),{traits:{magicResist:25,need:1,fear:true,immune:['fire']}})
  };
  for(const [id,m] of Object.entries(extra)) EF.monsters[id]={...m,lore:m.name+' haunts the ruined lands beyond Fort Ravel.'};

  // Each line describes a family with its own habitat, silhouette and tactical role.
  const families = [
    ['vermin','insect','beetle','#8c6453','#aa7b44',1.3,'Burrows in rotting timbers.','Amber Stag Beetle|Ember Tick|Carrion Grub|Cracked Shell Beetle|Soot Locust|Gutter Scorpion|Giant Weta|Amber Mantis|Grave Scarab|Furnace Millipede'],
    ['fungus','plant','fungus','#8a8e70','#b58f67',3.4,'Thrives in damp abandoned chambers.','Puffball|Candle Mold|Violet Fungus|Stalker Cap|Shard Lichen|Tangle Fungus|Wreath of Spores|Ochre Mycelium|Lantern Cluster|Gravespore Colossus'],
    ['beasts','quadruped','wolf','#928471','#6b5d4b',3.2,'Its tracks are seldom far from water.','Cave Ferret|Ridge Jackal|Red Boar|Cave Lynx|Moor Bear|Ironhide Boar|Dire Elk|Cragcat|Winter Mammoth|Spined Manticore'],
    ['bandits','humanoid','human','#ba917a','#786150',5.8,'Ambushes caravans and takes old roads at dusk.','Hedge Robber|Miller’s Deserter|Lamp Smuggler|Roadblade|Wayside Bowyer|Cairn Outlaw|Pike Captain|Night Tollman|Sellsword of the Spur|Reaver Marshal'],
    ['goblinoid','humanoid','goblin','#858d5b','#7f5e42',4.2,'Favours deep flanks and low culverts.','Ash Goblin|Flint Kobold|Weir Goblin|Coal Hobgoblin|Tin-Shield Stalker|Bracken Orc|Gully Bugbear|Bone Pike Orc|Salt Hobgoblin|Iron Tusk'],
    ['swamp','serpent','snake','#647d62','#a3946d',3,'Hunts in still water and banks of reeds.','Water Adder|Fen Leech|Mud Newt|Fen Asp|Salt Crocodile|Reed Hydra|Mire Basilisk|Fen Chimera|Brackish Horror|Blackwater Hydra'],
    ['lycanthrope','humanoid','wolf','#968875','#5b5042',6.2,'It leaves two kinds of track, usually in the same stride.','Moor Wererat|Werefox|Northroad Werewolf|Wereboar|Wererat Cutthroat|Sable Werewolf|Werejaguar|Werebear|Rime Werewolf|Copper Weretiger'],
    ['undead','humanoid','skeleton','#c3b49d','#64595e',5.8,'Its grave goods suggest a life long forgotten.','Walking Remains|Ash Revenant|Cinder Ghast|Tomb Wight|Barrow Stalker|Pallid Wraith|Bone Hierophant|Fallen Death Knight|Hollow Lich|Grave Tyrant'],
    ['menagerie','quadruped','beast','#957666','#6b5450',4.5,'Impossible anatomy is the telltale work of an old spell.','Crested Strix|Hookbeak|Brass Cockatrice|Owlcub|Glass Manticore|Needleback|Red Chimera|Hook Horror|Moon Sphinx|Marble Chimera'],
    ['wizard','humanoid','human','#b8998b','#5e5570',5.9,'Its book is bound with a clasp too elaborate for a thief.','Lantern Adept|Errant Diviner|Red Astrologer|Spellbroker|Bottle Alchemist|Sable Sorcerer|Keeper of Winds|Veiled Transmuter|Glass Magister|Meridian Archmage'],
    ['frozen','elemental','ice','#91afbd','#617f91',5,'Carries frost far beyond the nearest snow line.','Frost Mephit|Icicle Crawler|Snow Jackal|Rime Guard|Ice Stag|Hail Spirit|Ice Golem|White Harrower|Winter Djinn|Sleet Titan'],
    ['giants','humanoid','giant','#b18460','#675248',9,'The marks on its club are wider than a man’s hand.','Young Hill Ogre|Timber Ogre|Crag Troll|Young Hill Giant|Hill Giant Slinger|Stone Giant|Frost Jarl|Cinder Giant|Cloud Giant|Storm King'],
    ['demons','humanoid','gargoyle','#96684f','#5e4753',5.5,'The air changes before it arrives.','Ember Imp|Quasit|Blood Mephit|Spine Fiend|Cackling Vrock|Brass Hezrou|Silk Succubus|Gore Glabrezu|Chain Nalfeshnee|Pit Balor'],
    ['dragon','dragon','dragon','#947950','#534c43',5,'A fresh path of scales and ash marks its passage.','Cave Drake|Saffron Wyrmling|Black Drake|Frost Stalker Drake|Bronze Whelp|Jade Wyrm|Copper Elder|Rime Dragon|Crimson Dragon|Umbral Dragon'],
    ['elemental','elemental','stone','#8e8577','#5d6169',5,'Moves as though the ground had remembered how to breathe.','Dust Mephit|Sandling|Steam Spirit|Basalt Lurker|Water Shade|Granite Elemental|Zephyr|Molten Elemental|Elder Tempest|Caldera Heart'],
    ['underdark','spider','spider','#695b6a','#89748b',3.5,'In caves it navigates by the smallest tremor.','Chalk Spider|Blind Cave Fisher|Limestone Creeper|Deep Stalker|Cave Roper|Wireleg|Shale Hydra|Eyes of the Deep|Crystalline Cloaker|Umbral Beholder'],
    ['devils','humanoid','gargoyle','#a56657','#6b3f42',5.7,'Its bargains are carefully worded and always overheard.','Sootling|Iron Imp|Rake Lemure|Cinder Legionary|Hook Devil|Horned Pursuer|Glass Erinys|Iron Chain Lord|Ice Contract Devil|Crimson Pit Lord'],
    ['ooze','blob','ooze','#8b9d6f','#536f54',2.6,'Follows faint traces of salt.','Wall Slime|Copper Ooze|Jelly of the Fen|Greymass|Gelatin Cube|Living Pitch|Purpuric Amalgam|Stone Jelly|Green Abomination|The Growing Dark']
  ];
  const gear=['spear','club','mace','longbow','shortsword','battleaxe','staff','bastardsword','halberd','huge club'];
  for(const [theme,shape,like,main,second,tall,lore,names] of families) names.split('|').forEach((name,i)=>{
    const rank=i+1, hd=Math.max(.5,rank*1.85-(i<3?1.35:0));
    const power=Math.min(12,3+Math.floor(rank*.82)), elemental=['fire','cold','lightning','acid'][i%4];
    const actualShape=theme==='ooze'&&i===4?'cube':theme==='swamp'&&[5,9].includes(i)?'hydra':
      theme==='underdark'&&i>=7?'orb':theme==='swamp'&&[1,4].includes(i)?'quadruped':theme==='menagerie'&&i===0?'bird':shape;
    const alike=theme==='beasts'?['rat','wolf','boar','cat','bear','boar','elk','cat','mammoth','manticore'][i]:
      theme==='goblinoid'?['goblin','kobold','goblin','goblin','goblin','orc','bugbear','orc','goblin','orc'][i]:like;
    const trait={}, rankSize=['vermin','wild','fungus'].includes(theme)?rank>8?'L':'S':tall+rank*.3>10?'H':rank>=4?'L':'M';
    const atk= i%3===0?['1d'+power]:i%3===1?['1d'+power,'1d4']:['1d'+power,'1d'+power,'1d6'];
    let rangedSpec,casting;
    if(theme==='undead') Object.assign(trait,undead,{undead:Math.min(13,rank+1),...(i>2?{need:i>6?2:'silver',half:'all'}:{}),...(i>3?{drain:i>7?2:1}:{})});
    if(theme==='lycanthrope') Object.assign(trait,{need:'silver',...(i>4?{regen:2}:{})});
    if(theme==='dragon') Object.assign(trait,{fly:true,immune:[elemental],breath:breath(elemental,Math.min(14,rank+1)+'d6',4+i%4,1+Math.floor(rank/4),'Dragon breath',i%3===0?'line':'cone')});
    if(theme==='demons'||theme==='devils') Object.assign(trait,{immune:['fire','poison'],magicResist:8+rank*4,...(i>3?{need:rank>8?3:1}:{})});
    if(theme==='frozen') Object.assign(trait,{immune:['cold'],vulnerable:['fire'],...(i>3?{slowTouch:true,breath:breath('cold',rank+'d4',5,2,'Rime blast')}:{})});
    if(theme==='elemental') Object.assign(trait,{immune:[elemental,'poison','sleep'],...(i>4?{need:1,aura:'1d4'}:{})});
    if(['vermin','swamp','ooze'].includes(theme)) trait.poison=venom(i>7?'die':i%3===1?'para':'hurt',Math.ceil(rank/2)+'d4',2-Math.floor(rank/4));
    if(['fungus','ooze'].includes(theme)) Object.assign(trait,{still:i%3===0,...(i%2===1?{stench:true}:{grab:'1d4'})});
    if(['menagerie','underdark'].includes(theme)) Object.assign(trait,i%3===0?{fly:true,ambush:1}:i%3===1?{web:true}:i%2===1?{gaze:{k:'fear',save:4,mod:-1}}:{petrify:true});
    if(['goblinoid','bandits','giants'].includes(theme)&&i%2===0) rangedSpec=ranged(theme==='giants'?'Boulder':'Barbed arrows','1d'+power,[3,7,13],i%4===0?2:1);
    if(['beasts','giants','wild'].includes(theme)&&i%3===1) trait.charge=true;
    if(theme==='wild') trait.fly=true;
    if((['wizard','devils','demons','undead'].includes(theme)&&i>4)||theme==='wizard') {
      const spells=['magicmissile','stinking','lightning','fireball','stoneskin','conecold','chain','finger','pwblind','meteor'];
      casting=cast(Math.min(20,rank*2),'M',{magicmissile:2,[spells[i]]:1,...(i>2?{mirror:1}:{})});
    }
    const id=theme+'_'+String(rank).padStart(2,'0');
    const body=fig(actualShape,alike,Math.round((tall+i*(theme==='giants'||theme==='dragon'?.91:.22))*10)/10,main,second,
      actualShape==='humanoid'?[gear[i],i%2?'hood':'iron helmet',i>4?'chain':'leather']:[],
      [i%2?'notched crest':'dark shoulder',rank>6?'silver scars':'weathered hide'],trait.fly?1+(i%3):0);
    EF.monsters[id]=make(name,Number(hd.toFixed(1)),Math.max(-7,9-rank-(i%2)),(trait.still?3:trait.fly?15:9+(i%3)*2),atk,rankSize,
      theme==='undead'?20:Math.min(20,6+rank+(i%3)),[theme,alike,...(['demons','devils'].includes(theme)?['fiend','evil']:[]),...(['bandits','wizard','goblinoid','giants'].includes(theme)?['humanoid','evil']:[])],
      body,{theme,lore:lore+' '+name+' '+(i%3===0?'guards the place it hatched.':i%3===1?'treats all lit lamps as intruders.':'rarely travels alone.'),traits:trait,
        ...(casting?{cast:casting}:{}),...(rangedSpec?{ranged:rangedSpec}:{}),gold:rank>3?rank+'d8':0});
  });
  for(const [id,name,like,spell] of [['lantern_ghost','Lantern Ghost','shadow','fear'],['nether_scribe','Nether Scribe','skeleton','holdmonster'],['cairn_drake','Cairn Drake','dragon','stinking']]) {
    EF.monsters[id]=make(name,9,1,12,['1d8','1d6'],'L',18,['undead','evil'],fig(like==='dragon'?'dragon':'humanoid',like,8.2,'#a79b83','#716452',['shroud'],[],1),{theme:'undead',lore:'Keeps watch at the threshold of the oldest tombs.',traits:{...undead,undead:8,need:1},cast:cast(10,'M',{[spell]:2})});
  }
})();
