'use strict';
const Adventures = (() => {
  const bands=[
    ['vermin','fungus','beasts','bandits','goblinoid','swamp','lycanthrope','undead','goblinoid','undead'],
    ['vermin','beasts','menagerie','wizard','lycanthrope','swamp','frozen','giants','demons','dragon'],
    ['beasts','swamp','elemental','menagerie','underdark','devils','giants','undead','dragon','demons'],
    ['beasts','elemental','menagerie','frozen','wizard','underdark','demons','giants','devils','dragon'],
    ['giants','underdark','dragon','wizard','demons','devils','undead','giants','dragon','undead']
  ];
  const bandTitles=['The Borderlands','The Far Marches','The Shattered Realms','The Kingdoms Below','The Last Frontiers'];
  const themeInfo={
    vermin:['Burrow','cellar','old feed sacks','casks','scratching beyond the wall'],
    fungus:['Bloom','cave','dark spore mats','lantern','spores rising through the lantern light'],
    beasts:['Den','cave','split bones','barrel','fresh claw marks above the doorway'],
    bandits:['Hideout','cellar','stolen harness','table','old cart wheels propped against the wall'],
    goblinoid:['Warren','mine','tally marks','casks','a crude map scored into a plank'],
    swamp:['Fen Vault','ruin','suffocating mud','lantern','a line of reeds where the floor ought to be'],
    lycanthrope:['Lodge','keep','old fox skins','table','two kinds of track in the dust'],
    undead:['Crypt','crypt','burial niches','procession','a row of niches scraped clean'],
    menagerie:['Menagerie','keep','shattered pens','standard','bent bars and scattered feathers'],
    wizard:['Observatory','keep','broken alchemy flasks','table','a star chart scored into a pine door'],
    frozen:['Rimehall','barrow','hoarfrost','procession','frozen chains suspended above the door'],
    giants:['Highhold','mine','heavy chains','lord seat','a table too large to have fit through the door'],
    demons:['Inferno','abyss','black iron','abyss','a breath of hot air crossing a cold room'],
    devils:['Oathhall','keep','discarded contracts','oath stones','a parchment folded exactly thirteen times'],
    dragon:['Wyrmhold','cave','sheltered clutches','abyss','three long scratches in the arch above you'],
    elemental:['Fault','mine','polished boulders','shaft','an impossible seam of moving stone'],
    underdark:['Gloam','cave','threads of silk','lantern','a curtain of silk lifting in the draft']
  };
  const towns=[
    ['Crowstead','Bellhollow','Thistleford','Whistlebank','Fenkirk','Dallern','Larksmere','Whitewillow','Oakhame','Knuckleburn'],
    ['Sparrowbarrow','Lowglass','Barleyford','Dunwold','Kestrelwash','Cinderfen','Sleetbridge','Tallowcrag','Fallowborne','Wyrmcote'],
    ['Dapplemere','Siltward','Cauldwell','Vellumkeep','Deepweld','Blackledger','Coldcairn','Halloway','Redridge','Old Brae'],
    ['Wolfridge','Rivenhall','Palevane','Frostcross','Chalkminster','Ebonrift','Burntwake','Grand Tor','Gallowsford','Cloudbastion'],
    ['Wickspire','Gloamford','Dragonsmeet','Thornspire','Ashbarrow','Ruin’s Hand','Westergate','High Ember','Cinderglass','Greycross']
  ];
  const villains=['Othys','Kerrin','Mordren','Thessak','Velka','Druun','Nimvar','Rhoska','Arveth','Throld','Veyra','Malketh','Eldros','Selyn','Undren','Zuloon'];
  const given=['Osric','Hesta','Calder','Mirel','Rowe','Velin','Dessa','Pell','Tallis','Jorin','Nyra','Carden'];
  const colors=['vale','ember','moor','frost','ash'];
  const sizes=['Small','Small','Small','Small','Medium','Medium','Medium','Large','Large','Huge'];
  const lengths=['About an hour','About an hour','About an hour','About an hour','About two hours','About two hours','About two hours','Three to four hours','Three to four hours','Six hours or more'];
  const floors=[1,1,1,1,2,2,2,3,3,5];
  const Dirs=[[0,-1],[1,0],[0,1],[-1,0]];
  const kitLevel=[3,5,9,13,17];
  const kitGold=[150,500,2000,6000,12000];
  Saga.modules.coldharrow.shops=Treasure.stock(2);
  Saga.modules.ravenmoor.shops=Treasure.stock(2);
  Saga.modules.hollow.shops=Treasure.stock(1);
  function applyKit(c,level) {
    const rank=kitLevel.filter(n=>level>=n).length-1;
    if(rank<0) return 0;
    const kit={
      F:[c.spec||'longsword','plate','shield','lightxbow'],P:['broadsword','banded','shield','lightxbow'],
      C:['mace','chain','shield','sling'],R:['longsword','studded',null,c.race==='halfling'?'shortbow':'longbow'],
      T:['shortsword','leather',null,'shortbow'],M:['staff',null,null,'dart']
    }[c.cls];
    ['melee','armor','shield','missile'].forEach((slot,i)=>{
      const base=kit[i];
      if(!base) return;
      const enchanted=base+'_'+Math.min(i===1||i===2?3:4,Math.max(1,rank));
      const id=rank===0&&EF.items['silver_'+base]?'silver_'+base:EF.items[enchanted]?enchanted:base;
      if(!Rules.canEquip(c,EF.item(id),slot)) return;
      if(c.eq[slot]) c.inv.push(c.eq[slot]);
      c.eq[slot]=id;
      if(slot==='melee'&&EF.item(id).two&&c.eq.shield) {c.inv.push(c.eq.shield);delete c.eq.shield;}
    });
    c.inv.push(rank>0?'p_extraheal':'p_heal','p_heal','p_antivenom');
    if(rank>=1&&c.cls==='M') c.inv.push(rank>2?'wand_fire#7':'wand_missile#6');
    if(rank>=2) c.eq.ring1='ring_protect_'+Math.min(4,rank-1);
    if(rank>=3) c.inv.push(c.cls==='C'?'staff_heal#6':'p_stoneskin');
    return kitGold[rank];
  }

  function dungeon(rng,secrets) {
    const grid=World.grid(25,19);
    const rooms=Array.from({length:12},(_,i)=>{
      const cx=3+i%4*6,cy=3+Math.floor(i/4)*6;
      return {cx,cy,x:cx-2,y:cy-2,w:5,h:5,height:12+Dice.die(5,rng)+(i%4===0?8:0)};
    });
    for(const room of rooms){
      const shape=Dice.die(5,rng);
      World.rect(grid,room.x,room.y,room.w,room.h,'.');
      if(shape!==1) grid[room.y+(shape%2)*4][room.x+(shape%3===0?4:0)]='#';
    }
    const opened=new Set(),visited=new Set();
    function neighbor(i,dx,dy){
      const x=i%4+dx,y=Math.floor(i/4)+dy;
      return x>=0&&x<4&&y>=0&&y<3?y*4+x:-1;
    }
    function connect(i,j){
      const key=[i,j].sort((a,b)=>a-b).join(':');
      if(opened.has(key)) return;
      opened.add(key);
      const a=rooms[i],b=rooms[j],x=(a.cx+b.cx)/2,y=(a.cy+b.cy)/2;
      grid[y][x]='D';
    }
    const origin=Dice.die(4,rng)+7;
    function visit(i){
      visited.add(i);
      for(const [dx,dy] of Dice.shuffle(Dirs,rng)){
        const j=neighbor(i,dx,dy);
        if(j>=0&&!visited.has(j)){connect(i,j);visit(j);}
      }
    }
    visit(origin);
    const loops=[];
    rooms.forEach((_,i)=>{
      for(const [dx,dy] of [[1,0],[0,1]]){
        const j=neighbor(i,dx,dy);
        if(j>=0&&!opened.has([i,j].join(':'))) loops.push([i,j]);
      }
    });
    for(const pair of Dice.shuffle(loops,rng).slice(0,Dice.die(3,rng))) connect(...pair);
    const [a,b]=Dice.pick(loops.filter(pair=>!opened.has(pair.join(':'))),secrets)||[];
    if(a!==undefined){
      grid[(rooms[a].cy+rooms[b].cy)/2][(rooms[a].cx+rooms[b].cx)/2]='S';
    }
    const first=rooms[origin], dist=new Map(), queue=[[first.cx,first.cy]];
    dist.set(first.cx+','+first.cy,0);
    for(let i=0;i<queue.length;i++){
      const [x,y]=queue[i],n=dist.get(x+','+y);
      for(const [dx,dy] of Dirs){
        const u=x+dx,v=y+dy,key=u+','+v;
        if(!grid[v]?.[u]||'#S'.includes(grid[v][u])||dist.has(key)) continue;
        dist.set(key,n+1);queue.push([u,v]);
      }
    }
    const ordered=rooms.slice().sort((a,b)=>dist.get(a.cx+','+a.cy)-dist.get(b.cx+','+b.cy));
    const last=ordered.at(-1);
    const traps={};
    for(const [x,y] of Dice.shuffle(queue.filter(([x,y])=>grid[y][x]==='.'&&dist.get(x+','+y)>7
      &&(x%6===1||y%6===1)&&!rooms.some(r=>r.cx===x&&r.cy===y)),secrets)){
      if(Object.keys(traps).length>=3) break;
      if(Object.keys(traps).every(k=>{const [u,v]=k.split(',').map(Number);return Math.abs(u-x)+Math.abs(v-y)>3;}))
        traps[x+','+y]=Dice.pick(Object.keys(Rules.traps),secrets);
    }
    return {grid,rooms,ordered,first,last,traps};
  }
  const stock={};
  function threat(m){return Math.max(.45,m.hd+(.22*m.hd*(Object.keys(m.traits||{}).length+(m.atk.length>1?1:0)+(m.cast?2:0))));}
  function themeGroup(theme,level,rng,wander=false) {
    const budget=(level<=8?2.4*level:19.2+1.7*(level-8))*(wander?.58:1);
    const pool=Object.entries(EF.monsters).filter(([,m])=>m.theme===theme&&(!wander||!m.traits?.still)&&threat(m)<=budget*.78)
      .sort((a,b)=>threat(a[1])-threat(b[1]));
    const source=pool.length?pool.slice(-5):Object.entries(EF.monsters).filter(([,m])=>m.theme===theme&&(!wander||!m.traits?.still)).slice(0,2);
    const [id,m]=Dice.pick(source,rng);
    const amount=EF.clamp(Math.round(budget/(threat(m)+.6)),1,wander?4:5);
    const second=amount>2&&rng()<.58?Dice.pick(source.filter(([key])=>key!==id),rng):null;
    return second ? [[id,amount-1],[second[0],1]] : [[id,amount]];
  }
  for(let tier=1;tier<=5;tier++) {
    const start=1+(tier-1)*4;
    stock[tier]=Treasure.stock(tier);
    const pack={format:'emberfall-exchange',formatVersion:1,kind:'campaign',id:'band-'+tier,version:'1.0.0',title:bandTitles[tier-1],
      author:'Emberfall',blurb:'Ten expeditions across the Emberwild for companies of levels '+start+'–'+(start+3)+'.',order:[],modules:{},maps:{},quests:{},defs:{items:{},monsters:{}}};
    for(let i=1;i<=10;i++){
      const j=i-1, theme=bands[tier-1][j], [kind,wall,trace,prop,sign]=themeInfo[theme];
      const seed=7919*tier+104729*i+31*theme.length, rng=Dice.seed(seed), secrets=Dice.seed(seed+32452843);
      const id='adv'+tier+'_'+i, hub=id+'_town', wild=id+'_wild', city=towns[tier-1][j];
      const villain=tier===1&&i===1?'Othys':tier===5&&i===10?'Zuloon':villains[(tier*7+i*3)%villains.length];
      const epithet=['the Many-Legged','of the Green Bell','the Hollow','the Bitter','Longshadow','Blackwater','the Pale','the Unburied','Ironskin','the Restless'][j];
      const title=tier===1&&i===1?'Othys the Many-Legged':(i%4===1&&i!==10?villain+' '+epithet:'The '+kind+' of '+villain);
      const regionName=city+' '+['Vale','Hinterland','Reach','Heights','Marches'][(i+tier)%5];
      const q=[],side=[],maps=[hub,wild], assets=[];
      const giver=['Reeve','Elder','Warden','Captain','Marshal'][tier-1]+' '+given[(i+tier)%given.length];
      const rooms=Array.from({length:floors[j]},()=>dungeon(rng,secrets));
      for(let floor=0;floor<rooms.length;floor++) {
        const {grid,rooms:chambers,ordered,first,last,traps}=rooms[floor];
        const mapId=id+'_d'+(floor+1), floorName=city+' '+kind+' · '+['Threshold','Lower Rooms','Inner Hall','Deep Gallery','Last Vault'][floor];
        maps.push(mapId);
        const level=Math.min(20,start+Math.floor(floor*.75));
        const stairs={};
        grid[first.cy+1][first.cx]='<';delete traps[first.cx+','+(first.cy+1)];
        stairs['<']=floor===0?[hub,Math.floor((tier===1&&i<=4?19:23)/2),3,2]:
          [id+'_d'+floor,rooms[floor-1].last.cx,rooms[floor-1].last.cy+1,2];
        if(floor+1<rooms.length){
          grid[last.cy+2][last.cx]='>';delete traps[last.cx+','+(last.cy+2)];
          stairs['>']=[id+'_d'+(floor+2),rooms[floor+1].first.cx,rooms[floor+1].first.cy,0];
        }
        const ev={};
        function event(x,y,value){
          const letter=String.fromCharCode(97+Object.keys(ev).length);
          grid[y][x]=letter;delete traps[x+','+y];ev[letter]=value;return letter;
        }
        event(first.cx+1,first.cy,World.prose('Beyond the threshold you notice '+sign+'.'));
        const deep=themeGroup(theme,level,rng);
        if(rooms.length!==5||floor>0){
          const qId=id+'_q'+(floor+1), bossId=id+'_boss'+(floor+1);
          const eligible=Object.entries(EF.monsters).filter(([,m])=>m.theme===theme && !m.leader)
            .sort((a,b)=>Math.abs(threat(a[1])-(level*1.8+2))-Math.abs(threat(b[1])-(level*1.8+2)));
          const parent=EF.copy(eligible[0][1]);
          const bossName=floor===rooms.length-1?villain+' '+epithet:given[(floor*3+i)%given.length]+' of the '+['Sill','Arch','Stones','Ward','Deep'][floor];
          EF.monsters[bossId]={...parent,name:bossName,leader:true,hp:Dice.max(parent.hp),ml:Math.max(16,parent.ml),xp:parent.xp*2,
            lore:bossName+' holds the '+floorName.split(' · ')[1].toLowerCase()+'. ' + parent.lore,
            fig:{...parent.fig,marks:[...parent.fig.marks,'weathered bronze token']}};
          const loot=Treasure.roll(rng,level,'hoard'), guard=themeGroup(theme,Math.max(1,level-1),rng,true)[0];
          const bossLetter=event(last.cx,last.cy,World.enc(bossName+' waits beside '+trace+'. The chamber falls quiet as you approach.',[[bossId,1],[guard[0],Math.min(3,guard[1])]],{quest:qId,gold:Math.round(loot.gold/4)}));
          event(last.cx+1,last.cy-1,World.chest('A hoard lies under a stack of '+trace+'.',loot.gold,loot.items,{guard:bossLetter,trap:Dice.pick(Object.keys(Rules.traps),secrets)}));
          last.prop=prop;
          q.push(qId);
          pack.quests[qId]=World.commission('The '+['Threshold','Lower Ward','Inner Hall','Deep Gallery','Last Vault'][floor]+' of '+city,
            'Defeat '+bossName+' in '+floorName+'.','Take the passages down. A trail of '+trace+' leads toward the far chamber.',
            'People are counting on us to settle this. Find '+bossName+' where the '+kind.toLowerCase()+' goes quiet.',
            'We will tell the people of '+city+' what you found and who stood to face it.',Math.round(110*level**1.25),Math.round(640*level**1.22));
        } else {
          const l=Treasure.roll(rng,level,'cache');
          event(last.cx,last.cy,World.chest('Supplies have been hidden under '+trace+'.',l.gold,l.items));
        }
        for(const pos of [2,4,6,8]){
          const r=ordered[pos];
          event(r.cx,r.cy,World.enc('Through the doorway you glimpse '+sign+'. Then it moves.',pos===8?deep:themeGroup(theme,level,rng),
            pos===4&&j%3===1?{hidden:true}:{}));
          const l=Treasure.roll(rng,level,pos===6?'cache':'chest');
          event(r.cx+1,r.cy,World.chest('A low chest is battered by years below the '+city+' road.',l.gold,l.items,pos===6?{trap:Dice.pick(Object.keys(Rules.traps),secrets)}:{}));
        }
        if(floor===0||(rooms.length===5&&floor===3)){
          const quest=id+'_side'+(side.length+1), item=id+'_relic'+(side.length+1);
          const [name,article]=side.length?['The Lantern Seal','the lantern seal']:Dice.pick([
            ['The Goatherd’s Brass Bell','the brass bell'],['Alderman’s Ledger','the alderman’s ledger'],['The Willow Cup','the willow cup'],
            ['The Foundry Insignia','the foundry insignia'],['The Unlit Reliquary','the unlit reliquary']
          ],rng);
          EF.items[item]={name,t:'q',price:0,desc:'An heirloom of '+city+'. The hall will want it back.'};
          assets.push(item);side.push(quest);
          const r=ordered[5];
          event(r.cx,r.cy,World.chest('Inside a cedar case, you find '+article+'.',20*level,[item],{quest,prop:'coffer'}));
          pack.quests[quest]=World.commission(name,'Bring '+article+' to '+giver+'.',
            'A traveler saw a cedar case in a side room under the '+kind.toLowerCase()+'.','If you find '+article+', please bring it home.',
            'I will carry it myself to the family.',65*level,240*level,{side:true,needItem:item});
        }
        for(const chamber of chambers){
          let clearance=chamber.height;
          for(let y=chamber.y;y<chamber.y+chamber.h;y++)for(let x=chamber.x;x<chamber.x+chamber.w;x++){
            const entry=ev[grid[y][x]];
            for(const [id] of entry?.mons||[]){
              const f=EF.monsters[id].fig;
              clearance=Math.max(clearance,Math.ceil(f.tall+(f.hover||0)+3));
            }
          }
          chamber.height=clearance;
        }
        pack.maps[mapId]={name:floorName,wall,floor:theme==='frozen'?'ice':wall==='mine'?'dirt':'flag',
          arena:wall==='abyss'?'sanctum':wall==='ruin'?'dungeon':wall==='mine'?'cave':wall,lvl:level,grid:World.lines(grid),rooms:chambers,ev,stairs,traps,
          wander:{p:.014+floor*.003,table:[{w:3,mons:themeGroup(theme,level,rng,true)},{w:1,mons:themeGroup(theme,level,rng,true)}]}};
      }
      const vw=28+(rooms.length-1)*3,vh=20+Math.round((rooms.length-1)*1.5),homeX=Math.floor(vw/2);
      const first=rooms[0].first;
      const services=tier===1&&i<=4?['inn','store','temple','hall','training']:['inn','armory','temple','hall','apothecary','training','tavern'];
      pack.maps[hub]=World.town(city,tier===1&&i<=4?19:23,tier===1&&i<=4?15:17,services,{down:[maps[2],first.cx,first.cy,0],exit:[wild,homeX,2]});
      const wr=Dice.seed(seed+15485863), way=World.place, loot=Treasure.roll(wr,start,'cache');
      const sites=[
        ['H',homeX,2,way(city,'village','The roofs of '+city+' line the edge of the old road.',{home:true})],
        ['S',homeX-7,vh-5,way('Stone of '+city,'menhir','Names of wayfarers have been cut into the stone.',{holy:true,xp:20*start})],
        ['C',homeX+6,vh-4,way(given[i%given.length]+'’s Croft','hut','A healer keeps a copper pot on the fire.',{heal:true})],
        ['R',homeX,vh-1,way('The South Road','road','The road bends out of the country beyond the next rise.',{road:true})]
      ];
      if(i>=5) sites.push(['V',homeX-7,5,way('Little '+city,'village','A quiet hamlet with a public well.',{hamlet:true,bed:true,shop:true})]);
      for(let l=0;l<Math.min(4,rooms.length+1);l++){
        const [x,y]=[[homeX+8,5],[homeX-6,Math.floor(vh*.42)],[homeX+9,Math.floor(vh*.64)],[homeX-10,vh-4]][l];
        sites.push([['A','B','D','E'][l],x,y,way([kind+' Lookout','The Bent Cairn','Old Wayside Camp','The Split Tower'][l],['tower','cave','camp','ruin'][l],
          'A track turns off the road. Within you see '+sign+'.',{fight:{mons:themeGroup(theme,start,wr),arena:l%2?'hills':'forest',gold:loot.gold,items:loot.items,
          text:'The company follows the track past '+trace+'. Something waits on the other side.',scout:'Tracks, and '+sign+'.'},after:'Only the old track remains.'})]);
      }
      pack.maps[wild]=World.region(regionName,vw,vh,seed+15485863,sites,colors[(tier+i)%5],.8+tier*.08);
      pack.maps[wild].enc=Object.fromEntries(['.','=','T','n','%'].map(k=>[k,[
        {w:3,mons:themeGroup(theme,start,wr,true),...(k==='='?{toll:['bandits','goblinoid','giants'].includes(theme),pass:true}:{})},
        {w:2,mons:themeGroup(theme,start,wr,true),night:true},...(k==='='?[{w:4,mons:[],day:true,pass:true}]:[])
      ]]));
      pack.order.push(id);
      pack.modules[id]=World.module('T'+tier+'-'+String(i).padStart(2,'0'),title,start,[start,Math.min(20,start+(i>=8?3:i>=5?2:1))],i>=8?4:i>=5?3:i>=3?2:1,
        sizes[j],lengths[j],hub,maps,10*Math.round(4*start**1.5),
        i<10?'adv'+tier+'_'+(i+1):tier<5?'adv'+(tier+1)+'_1':null,q,side,
        {place:city,giver,trainer:'Master '+given[(i+5)%given.length],inn:'The '+['Copper Candle','Sturdy Lamp','Ashen Boot','Weathered Horn'][i%4],
          store:city+' Sundries',armory:city+' Forge',hall:city+' Hall',training:'The Muster Yard',temple:'Shrine of the Road',tavern:'The House of Lanterns',apothecary:'The Old Physic'},
        {blurb:'Below '+city+', the '+kind.toLowerCase()+' has a new master. The company is needed before the next moon.',
          intro:'Set into the stone of '+city+' is a small lamp. '+giver+' has left it burning for the company. People vanish near the '+kind.toLowerCase()+', and there are no longer enough able hands to search.',
          hint:'Find '+giver+' in the hall. The stair down to the '+kind.toLowerCase()+' is north of the green.',
          rumors:['Look for '+sign+' below the '+kind.toLowerCase()+'.','A traveler found fresh tracks near the '+kind.toLowerCase()+' Lookout. Head east from town.',
            ['undead','lycanthrope','devils','demons'].includes(theme)?'People swear that old steel passes through these creatures. Buy silver or enchantment.':'You can find a healer across the river, beyond the standing stone.'],
          victory:'The lamp in '+city+' burns into the morning. '+giver+' asks the town to leave it lit whenever the company is out on the road.',
          lose:'The road back to '+city+' remains open. The lamp burns there for three nights longer.',
          shops:stock[tier]});
    }
    EF.built.push(pack);
  }
  return {applyKit,stock};
})();
