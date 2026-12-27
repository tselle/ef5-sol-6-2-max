'use strict';
(() => {
  const {region,place}=World;
  const lair=(name,icon,text,mons,gold,items,arena,scout,after)=>place(name,icon,text,{fight:{mons,arena,gold,items,text,scout},after});
  Saga.maps.thorn_wild=region('Thornwick Vale',30,20,319,[
    ['H',14,2,place('Thornwick','village','Beyond the hedge stand the roofs of Thornwick.',{home:true})],
    ['K',22,4,lair('Kobold Lookout','tower','A new ladder pokes above the hedgerow.',[['kobold','1d3+2']],34,['p_heal'],'hills','Five bedrolls under the ladder.','Only the empty ladder remains.')],
    ['W',5,7,lair('Wolf Den','cave','A trail of white bones leads under the crag.',[['wolf','1d2+1']],22,['p_antivenom'],'forest','Something growls from low in the den.','The den is quiet.')],
    ['O',18,7,place('Ott’s Farm','hut','Ott is digging out a clattering millstone. He says the lookout owes him two goats.',{hamlet:true,bed:true,shop:true})],
    ['S',13,13,place('Wayfarer’s Stone','menhir','The inscriptions are older than Thornwick. Wind drops at the foot of the stone.',{holy:true,xp:20})],
    ['B',24,15,place('Mother Brina’s Croft','hut','Mother Brina waves you in. A copper pot hangs over the fire.',{heal:true})],
    ['R',15,19,place('River Road','road','The road follows the river as far as you can see.',{road:true})]
  ],'vale',.85);
  Saga.maps.thorn_wild.enc={
    '.':[{w:3,mons:[['giant_rat','1d3+1']]},{w:2,mons:[['kobold','1d3+1']],night:true}],
    '=':[{w:3,mons:[],day:true,pass:true},{w:2,mons:[['brigand','1d2']],toll:true}],
    'T':[{w:4,mons:[['wolf','1d2+1']]},{w:1,mons:[['centipede',3]]}],
    'n':[{w:3,mons:[['kobold',3]],pass:true}],'%':[{w:3,mons:[['centipede','1d3+2']]}]
  };
  Saga.maps.cold_wild=region('Harrow Hills',36,24,629,[
    ['H',17,2,place('Coldharrow','village','Shift bells carry over the snow.',{home:true})],
    ['V',9,6,place('Vellen','village','The winter storekeeper has lit a lamp for travellers.',{hamlet:true,bed:true,shop:true})],
    ['B',26,5,lair('Bugbear Stockade','camp','New-cut stakes cross the track.',[['bugbear',3]],115,['silver_mace'],'hills','Three huge shadows pass the fire.','Snow is settling across the watchfire.')],
    ['O',29,11,lair('Ogre Cave','cave','The smell of wet leather comes out of the caves.',[['ogre',2]],120,['p_extraheal'],'cave','Two ogres are rolling a barrel.','An empty barrel lies outside.')],
    ['C',11,14,place('Old Cairns','menhir','A dozen barrows lie under the sky.',{cache:{gold:65,items:['amber'],text:'Amber gleams in the turf at a ruined stone.'}})],
    ['S',9,19,place('Shrine of St. Brannoc','ruin','The sheltered nave keeps out the snow.',{holy:true,xp:45})],
    ['M',23,18,place('Morra’s Hut','hut','A wire of drying yarrow hangs over the door.',{heal:true})],
    ['R',19,23,place('South Road','road','The south road leaves the white hills behind.',{road:true})]
  ],'frost',.95);
  Saga.maps.cold_wild.enc={
    '.':[{w:3,mons:[['frost_wolf',3]]}], '=':[{w:4,mons:[],day:true,pass:true},{w:2,mons:[['bugbear',3]],toll:true}],
    'T':[{w:4,mons:[['wolf',5]]}], 'n':[{w:3,mons:[['ogre',2]]}], '%':[{w:3,mons:[['barrow_wight',3]],night:true}]
  };
  Saga.maps.rav_wild=region('Northern Moors',36,24,917,[
    ['H',17,2,place('Fort Ravel','tower','The garrison can see for miles from these walls.',{home:true})],
    ['V',13,14,place('The Burned Village','ruin','Ruined crofts on the approach to the causeway.',{enter:['rav_moor',12,18,0],reveal:['rav_wild','K']})],
    ['K',25,16,place('Raven Keep','tower','The split raven standard hangs beyond the causeway.',{enter:['rav_keep',12,16,0],needQuest:'rav_moor',needText:'Gnashrot’s dam has flooded the causeway. The path runs through the burned village.'})],
    ['W',27,5,lair('Worg Den','cave','The shale crawls with worg tracks.',[['worg',5]],150,['p_extraheal'],'hills','Five heads move to face you.','The shale is quiet.')],
    ['G',7,11,lair('Gallows Hill','menhir','Ravens cover a blackened frame.',[['fallen_watch',4],['raven_swarm',2]],155,['scroll:cureblind'],'hills','Old armor moves in the heather.','Only the empty frame remains.')],
    ['N',24,7,place('North Watch-post','tower','A fallen watch-post gives sight down the long road.',{cache:{gold:65,items:['p_antivenom'],text:'The watch left a little behind in a wall box.'}})],
    ['C',8,18,place('Cairn of the Old Kings','menhir','The cairn is dry inside, and quiet.',{holy:true,xp:65})],
    ['O',30,21,place('Old Tam’s Croft','hut','Tam has kept the peat fire going.',{heal:true,shop:true})]
  ],'moor',1.05);
  Saga.maps.rav_wild.enc={
    '.':[{w:3,mons:[['worg',4]]}], '=':[{w:2,mons:[],pass:true,day:true},{w:2,mons:[['hill_giant',1],['ogre',1]],toll:true}],
    'T':[{w:3,mons:[['hellhound',3]]}], 'n':[{w:2,mons:[['gargoyle',3]]}], '%':[{w:3,mons:[['troll',2]]},{w:2,mons:[['raven_witch',2]],night:true}]
  };
})();
