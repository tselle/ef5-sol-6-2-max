'use strict';
(() => {
  const {town,enc,chest,prose,authoredFloor,commission,module,grid,rect,route,lines}=World;
  Saga.modules.thornwick=module('E0','The Cellars of Thornwick',1,[1,2],1,'Short','About an hour','thornwick',
    ['thornwick','thorn_cellar','thorn_wild'],40,'hollow',['thorn_kobolds'],['thorn_ring'],
    {place:'Thornwick',giver:'Elder Maddoc',trainer:'Sergeant Brask',inn:'The Sleepy Hen',store:'Hesk’s General Goods',
      temple:'Shrine of the Dawn',hall:'Elder’s Longhouse',training:'Sergeant Brask’s Yard'},
    {blurb:'Something under the old brewery has acquired a kingdom, a kettle crown and a taste for the village’s winter stores.',
      intro:'You reach Thornwick at first light. No smoke rises from the brewery chimney. On the longhouse door, a notice promises good coin for anyone willing to go below.',
      hint:'Elder Maddoc’s longhouse is east of the green. The brewery stair is at the north end.',
      rumors:['The kobolds have a brass key. The tallest one wears a dented kettle.','A brewer built a dry niche behind the southern cellar wall.','Widow Marrow would pay to see the ring again. The chest in the east store has a needle under its latch.'],
      victory:'The old brewery opens again before the first frost. Maddoc draws the first pint himself and sets it on the sill for those who went below.',
      lose:'The great kettle in the brewery yard rings at dawn. No one in Thornwick dares go to see who struck it.'});
  Saga.quests.thorn_kobolds=commission('A Crown of Tin','Defeat Skarrik, the kettle-crowned kobold king.','Take the brewery stair. The kobold watch keeps the brass key to Skarrik’s locked chamber.',
    'They come up through the old mash house. One wears my best kettle for a crown. Put an end to his reign, and the village will pay.',
    'If the crown fits nobody else, bring it round. We could use a stout kettle after all this.',150,800);
  Saga.quests.thorn_ring=commission('Widow Marrow’s Ring','Recover the widow’s wedding ring and carry it back to Maddoc.','Try the chest in the east malt store. Mind the needle.',
    'Marrow’s widow will not ask aloud. There was a copper ring in the east store. You’ll know it by the two names.',
    'She used to say copper held the sun better than gold. I will take it to her myself.',50,200,{side:true,needItem:'widowRing'});
  Saga.maps.thornwick=town('Thornwick',19,15,['inn','store','temple','hall','training'],{
    thorn:true,down:['thorn_cellar',10,12,0],exit:['thorn_wild',14,2]});
  const cellar=grid(21,15);
  rect(cellar,8,9,5,5,'.');
  route(cellar,10,13,10,2);
  for(const [x,y,w,h] of [[2,10,6,3],[13,9,6,4],[2,6,6,3],[13,6,6,2],[2,2,6,3],[12,1,8,4]]) rect(cellar,x,y,w,h,'.');
  for(const y of [3,7,11]) route(cellar,6,y,13,y);
  cellar[3][11]='L';cellar[7][8]='D';cellar[7][12]='D';cellar[11][7]='D';cellar[5][5]='S';cellar[6][5]='.';
  cellar[13][10]='<';
  const entries=[
    ['a',4,11,enc('Snouts lift from a split sack. The bigger rats are the size of hounds.',[['giant_rat','1d3+1']],{gold:7})],
    ['b',15,11,enc('Pale legs flash beneath the spent mash.',[['centipede',3]])],
    ['c',4,7,enc('Kobolds huddle around a stolen lantern. One has a heavy key threaded through his belt.',[['kobold',3]],{items:['cellarKey'],gold:12})],
    ['d',16,6,enc('Fire beetles warm themselves against the last casks of malt.',[['fire_beetle',2]])],
    ['e',15,3,enc('Skarrik rises from a quilted crate between two casks. His dented kettle catches the light. His guards raise their pan lids.',[['skarrik',1],['kobold_guard',2]],{quest:'thorn_kobolds',gold:38})],
    ['f',4,3,enc('Small shapes scatter from the brewer’s empty bins.',[['giant_rat',3],['centipede',1]])],
    ['g',3,12,chest('Under the spoiled grain is a dry leather purse.',12,['p_heal'],{prop:'sacks'})],
    ['h',18,10,chest('The widow’s copper ring is inside a malt chest with an unusually sharp latch.',15,['widowRing'],{quest:'thorn_ring',trap:'dart',guard:'d'})],
    ['i',5,4,chest('The brewer’s hiding place smells of beeswax. The dagger in its cloth is still bright.',35,['dagger_1'],{prop:'coffer'})],
    ['j',17,2,chest('A fat cask sits behind the quilted throne. Inside, the king’s tribute.',45,['shortsword_1','p_heal'],{guard:'e',prop:'cask'})],
    ['k',16,12,chest('A cracked crock holds coins and a stoppered vial.',10,['p_antivenom'],{prop:'sacks'})],
    ['l',9,9,prose('Light from the hatch hangs in the grain dust. A brass plate reads “Winter Mash”.')]
  ];
  const ev={};
  for(const [letter,x,y,record] of entries){cellar[y][x]=letter;ev[letter]=record;}
  cellar[2][5]='#';cellar[2][6]='#';cellar[3][5]='#';cellar[4][4]='#';cellar[4][6]='#';
  Saga.maps.thorn_cellar={name:'The Old Brewery Cellars',wall:'cellar',floor:'flag',arena:'dungeon',lvl:1,grid:lines(cellar),
    stairs:{'<':['thornwick',9,3,2]},keyItem:'cellarKey',lockText:'A squat door bound with dark iron. The brass keyhole is newly polished.',
    ev,traps:{'10,5':'pit','14,10':'dart'},
    rooms:[{x:12,y:1,w:8,h:4,height:25,prop:'throne'},{x:2,y:6,w:6,h:3,height:11,prop:'casks'},{x:8,y:9,w:5,h:5,height:12,prop:'hatch'}],
    wander:{p:.012,table:[{w:4,mons:[['giant_rat','1d3']]},{w:1,mons:[['kobold',2]]}]}};

  Saga.modules.coldharrow=module('E2','Barrow of the Iron King',3,[3,5],3,'Medium','Two to three hours','cold_town',
    ['cold_town','cold_mine','cold_barrow','cold_wild'],150,'ravenmoor',['cold_mine','cold_king'],['cold_tally'],
    {place:'Coldharrow',giver:'Thane Bergen',trainer:'Kara Northpick',inn:'The Lantern Below',armory:'Dunmore’s Forge',apothecary:'The White Kettle',
      temple:'St. Brannoc’s Shrine',hall:'The Thane’s Hall',training:'Northpick’s Yard',tavern:'The Last Shift'},
    {blurb:'A mine breaks into the grave of an iron-crowned king. The last shift has missed three bells.',
      intro:'Snow sifts down the mine road. Each window in Coldharrow holds a lamp, and seven lamps burn in the house of the foreman.',
      hint:'Speak to Thane Bergen. Dunmore has silver at the forge; bare steel may not suffice below.',
      rumors:['Gorrak wears a miner’s helmet upside down.','The Iron King steals the vigor of any hand he touches.','The foreman kept a tally in his own hand. His wife will know it.'],
      victory:'The shift bells ring. At sunset Bergen takes the Iron King’s seal to the snow line and leaves it where the old cairns begin.',
      lose:'The next bell sounds from below the mountain, and this time nobody answers.'});
  Saga.quests.cold_mine=commission('The Broken Shift','Kill Gorrak Skullsplitter in Deepcut Mine.','Follow the chains over the sinkshaft until you find the bugbear barricade.',
    'Something has been carrying our carts upside down. Gorrak, they call it. We want the mine back.','The mine is ours again. The door underneath it may be another matter.',500,2200);
  Saga.quests.cold_king=commission('The Iron King','Lay the Iron King to rest in his barrow.','Down beyond the shaft, past the frozen procession. Take silver and a strong will.',
    'We knew the name of that hill when we broke it open. We were vain enough to think we knew better.','Bury him with the seal. We will fill in the drift by spring.',1100,4800);
  Saga.quests.cold_tally=commission('Names of the Shift','Bring the foreman’s tally book back to Bergen.','Check the overseer’s chest at the mine.','A list of the names would be something for the wives. He always made a list.','I will keep it open by the bell.',180,800,{side:true,needItem:'foremanTally'});
  Saga.maps.cold_town=town('Coldharrow',23,17,['inn','armory','temple','hall','apothecary','training','tavern'],{down:['cold_mine',12,18,0],exit:['cold_wild',17,2]});
  Saga.maps.cold_mine=authoredFloor('Deepcut Mine',25,21,{lvl:3,variant:2,wall:'mine',floor:'dirt',arena:'cave',prop:'shaft',
    up:['cold_town',11,3,2],down:['cold_barrow',12,18,0],wander:{p:.02,table:[{w:4,mons:[['bugbear',2]]},{w:1,mons:[['rock_worm',1]]}]},events:[
      [0,enc('Bugbear sentries guard a chain slung over the sinkshaft.',[['bugbear',3]])],
      [6,enc('Gorrak sets his miner’s helmet straight and lifts a split rail.',[['gorrak',1],['bugbear',2]],{quest:'cold_mine',gold:175})],
      [12,enc('The rails jump. A pale thing rolls in the spoil.',[['rock_worm',2]])],
      [18,enc('Two empty carts roll aside. Rust-red claws find a grip on the sleepers.',[['rust_monster',2]])],
      [24,enc('The last surviving ogres are counting miners’ helmets.',[['ogre',2]])],
      [30,enc('From the lower drift comes a dragging sound.',[['barrow_wight',2]],{hidden:true})],
      [3,chest('A wooden slate and the tally book are tucked beneath a battered lamp.',70,['foremanTally'],{quest:'cold_tally'})],
      [9,chest('The bugbear’s heap of stolen metal.',155,['silver_warhammer','p_extraheal'],{guard:'b'})],
      [15,chest('A black canvas tool roll holds a bottle and a silver nail.',60,['p_antivenom','silver_spear'])],
      [21,chest('An ore chest is bound in lead and sealed with red wax.',110,['cloak_protect_1'],{trap:'stones'})]
    ]});
  Saga.maps.cold_barrow=authoredFloor('Barrow of the Iron King',25,21,{lvl:5,variant:3,wall:'barrow',floor:'ice',arena:'barrow',prop:'procession',vault:29,
    up:['cold_mine',12,2,2],wander:{p:.017,table:[{w:3,mons:[['barrow_wight',2]]},{w:1,mons:[['frost_dead',3]]}]},events:[
      [0,enc('The frozen guard turn all together.',[['frost_dead',5]])],[6,enc('A pale thread draws from your breath to the crowned figure on the bier.',[['iron_king',1],['barrow_wight',2]],{quest:'cold_king',gold:390})],
      [12,enc('The funerary masks have moved from the paving to the walls.',[['barrow_wight',3]])],
      [18,enc('A hound made of rimed hair and stopped breath paces across the lintel.',[['frost_wolf',2]])],
      [24,enc('The iron faces belong to men who did not die in battle.',[['iron_sentry',2]])],
      [30,enc('A small cold light passes between the standing coffins.',[['shade',4]])],
      [3,chest('A chipped silver bowl still holds ash.',70,['p_extraheal'])],
      [9,chest('The seal lies beside a sword edged with cold silver.',220,['kingsSeal','ironblade'],{guard:'b'})],
      [15,chest('A wrapped bottle is still liquid.',95,['p_antivenom','scroll:removepara'])],
      [21,chest('Two amber eyes lie in a cedar box.',170,['amber','ring_protect_2'],{trap:'rune'})]
    ]});
  Saga.modules.ravenmoor=module('E3','The Witch-Queen of Ravenmoor',5,[5,7],4,'Large','Three hours or more','rav_fort',
    ['rav_fort','rav_wild','rav_moor','rav_keep','rav_pit'],500,null,['rav_moor','rav_keep','rav_witch'],['rav_patrol'],
    {place:'Fort Ravel',giver:'Commander Ysolde',trainer:'Master Halwick',inn:'The Ravel Barracks',armory:'Black Feather Armory',temple:'The Watch Chapel',
      hall:'Commander’s Hall',training:'Halwick’s Yard',apothecary:'The Surgeon’s Trunk',tavern:'The Broken Raven'},
    {blurb:'A burned village, a troll on the causeway and a giant in the lord’s chair stand between Fort Ravel and the Witch-Queen.',
      intro:'The first thing you see above Fort Ravel is the split raven standard. Its other half hangs, they tell you, over the keep beyond the moor.',
      hint:'Ysolde is in the Commander’s Hall. Leave through the south gate and take the road to the burned village.',
      rumors:['Trolls heal before your eyes. Take fire or acid.','Grull throws masonry from the lord’s chair. Cross the lintel with care.','Vharra’s oath is written on seven stones. When the last one breaks, the ravens will leave.'],
      victory:'At dusk the ravens rise from the keep in a black column. By morning they are gone. Ysolde lowers the old standard and raises a whole one.',
      lose:'The fort counts its lamps one last time. Then the ravens come up the road.'});
  Saga.quests.rav_moor=commission('The Broken Causeway','Kill Gnashrot at the burned village.','From the fort, take the moor road south. The keep is beyond the dam.',
    'He has built a home of our barricade. He heals from every cut. Burn what you can.','The road dries fast once the troll stops damming it.',800,3300,{reveal:['rav_wild','K']});
  Saga.quests.rav_keep=commission('The Lord’s Chair','Defeat Grull in Raven Keep.','The lord’s hall opens beyond the split raven banner. Watch for falling stone.',
    'The giant sits in a chair that belonged to a man a third his size. Ask him to get up.','One day a smaller person may sit there again.',1000,4400);
  Saga.quests.rav_witch=commission('The Seventh Oath','Defeat Vharra, the Witch-Queen, in the Witch-Pit.','Descend from Raven Keep into the seventh oath chamber.',
    'By now you have heard her name. Do not answer if you hear yours.','They will write about the ravens. I will write down who walked into the pit.',1750,8000);
  Saga.quests.rav_patrol=commission('Twelve Empty Places','Return all twelve patrol badges to Ysolde.','Look for a saddle chest in the burned village.',
    'Twelve marched out. Bring me something I can lay on the table when their kin come.','I remember the bearer of each one.',350,1600,{side:true,needItem:'patrolBadges'});
  Saga.maps.rav_fort=town('Fort Ravel',21,12,['inn','armory','temple','hall','apothecary','training','tavern'],{exit:['rav_wild',17,2]});
  Saga.maps.rav_moor=authoredFloor('The Burned Village',25,21,{lvl:5,variant:0,wall:'ruin',floor:'dirt',arena:'swamp',prop:'standard',up:['rav_wild',13,14,2],
    wander:{p:.018,table:[{w:2,mons:[['worg',3]]},{w:1,mons:[['troll',1]]}]},events:[
      [0,enc('Worgs come out from behind the blackened walls.',[['worg',4]])],
      [6,enc('Gnashrot tears a roof beam out of the causeway. New pink skin covers one shoulder.',[['gnashrot',1],['troll',1]],{quest:'rav_moor',gold:250})],
      [12,enc('Winged shadows land in the slaughter yard.',[['gargoyle',2]])],[18,enc('A breath of furnace heat precedes the hounds.',[['hellhound',3]])],
      [24,enc('Mud opens under a dead tree.',[['moor_hag',1],['worg',2]],{hidden:true})],[30,enc('Two dead patrolmen stand back to back.',[['fallen_watch',3]])],
      [3,chest('Twelve badges are bundled in a wet saddle chest.',95,['patrolBadges'],{quest:'rav_patrol'})],
      [9,chest('Gnashrot’s haul, sealed under the stone dam.',210,['wand_fire#7','p_extraheal'],{guard:'b'})],[15,chest('A scorched kneeler conceals a bronze coffer.',140,['flail_2','p_heal'],{trap:'rune'})]
    ]});
  Saga.maps.rav_keep=authoredFloor('Raven Keep',25,19,{lvl:6,variant:1,wall:'keep',arena:'keep',prop:'lord seat',vault:32,up:['rav_wild',25,16,2],
    down:['rav_pit',12,15,0],wander:{p:.016,table:[{w:2,mons:[['ogre',2]]},{w:1,mons:[['gargoyle',2]]}]},events:[
      [0,enc('The split banner lifts. A pair of gargoyles drop from the roof.',[['gargoyle',2]])],
      [6,enc('Grull unfolds from the lord’s chair. The table beside him is still set for a man. Dust falls from the beams.',[['grull',1],['ogre',2]],{quest:'rav_keep',gold:320})],
      [12,enc('The kitchen ogres have found the key to the wine.',[['ogre',3]])],[18,enc('Hounds come up between the tables.',[['hellhound',3]])],
      [24,enc('A flash of silver in the gallery. Somebody whispers to the ravens.',[['raven_witch',2]])],
      [30,enc('An axe scrapes over the masonry.',[['hill_giant',1],['ogre',1]])],[4,enc('Black feathers fall through the rafters.',[['raven_swarm',4]])],
      [3,chest('The old steward’s chest survived the great fire.',90,['p_extraheal'])],
      [9,chest('An iron strongbox sits under the giant’s chair.',260,['belt_hill','warhammer_2'],{guard:'b'})],
      [15,chest('A rusty grate conceals a jeweled cup.',180,['ruby'])],[21,chest('A linen chest has a scorched holy symbol on the lock.',140,['scroll:flamestrike'],{trap:'gas'})]
    ]});
  Saga.maps.rav_pit=authoredFloor('The Witch-Pit',25,18,{lvl:7,variant:2,wall:'abyss',arena:'pit',prop:'oath stones',vault:30,up:['rav_keep',12,2,2],
    wander:{p:.022,table:[{w:3,mons:[['raven_witch',2]]},{w:2,mons:[['hellhound',2]]}]},events:[
      [0,enc('Ravens beat against the ceiling as if the rock were a window.',[['raven_swarm',4],['raven_witch',1]])],
      [6,enc('Vharra turns the last oath stone over in her hand. “I know what you came to ask.”',[['vharra',1],['raven_witch',2],['hellhound',2]],{quest:'rav_witch',gold:550,items:['ravenstaff']})],
      [12,enc('A troll twists its chains until the hooks come loose.',[['witch_troll',2]])],[18,enc('The braziers go out one by one.',[['night_wraith',2]])],
      [24,enc('The keeper of the oath opens a mouth full of embers.',[['ash_demon',1],['raven_witch',1]])],
      [3,chest('A silver chain lies over a bowl of salt.',120,['neck_action','p_extraheal'])],
      [9,chest('The stones no longer warm the lid of the coffin.',410,['ring_protect_3','ruby'],{guard:'b'})],
      [15,chest('A strip of dark cloth wraps a row of vials.',160,['p_extraheal','p_antivenom'],{trap:'rune'})]
    ]});
  EF.built.push(Saga);
})();
