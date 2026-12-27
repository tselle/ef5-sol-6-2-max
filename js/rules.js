'use strict';
const EF = {
  items: Object.create(null), spells: Object.create(null), monsters: Object.create(null),
  maps: Object.create(null), modules: Object.create(null), quests: Object.create(null),
  packs: new Map(), core: new Set(), shops: {}, built: [], game: null, assembly: null,
  own: (object, key) => Object.prototype.hasOwnProperty.call(object || {}, key),
  copy: value => JSON.parse(JSON.stringify(value)),
  clamp: (value, min, max) => Math.min(max, Math.max(min, value)),
  days: time => Math.floor(time / 1440) + 1,
  hours(time) {
    const n = ((time % 1440) + 1440) % 1440;
    return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
  },
  stamp(time) { return 'Day ' + this.days(time) + ' · ' + this.hours(time); },
  party(game = this.game) { return (game?.party || []).map(id => game.roster.find(c => c.id === id)).filter(Boolean); },
  able: c => c && !c.dead && c.hp > 0 && !c.fx?.paralyze,
  uid() {
    const bits = new Uint32Array(2);
    if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bits);
    else for (let i = 0; i < 2; i++) bits[i] = Math.floor(Math.random() * 0xffffffff);
    return 'ef-' + Array.from(bits, n => n.toString(36)).join('-') + '-' + Date.now().toString(36);
  }
};

const Dice = (() => {
  const pattern = /^([1-9]\d?)d([1-9]\d?|100)([+-]\d+)?$/i;
  const die = (sides, rng = Math.random) => 1 + Math.floor(rng() * sides);
  function roll(value, rng = Math.random) {
    if (Number.isInteger(value)) return value;
    const m = pattern.exec(value);
    if (!m) return 0;
    let total = Number(m[3] || 0);
    for (let i = 0; i < Number(m[1]); i++) total += die(Number(m[2]), rng);
    return total;
  }
  function max(value) {
    if (Number.isInteger(value)) return value;
    const m = pattern.exec(value);
    return m ? Number(m[1]) * Number(m[2]) + Number(m[3] || 0) : 0;
  }
  function seed(value) {
    let n = value | 0;
    return () => {
      let x = n = (n + 0x6d2b79f5) | 0;
      x = Math.imul(x ^ (x >>> 15), x | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  function weighted(items, rng = Math.random) {
    let n = rng() * items.reduce((sum, it) => sum + (it.w ?? 1), 0);
    return items.find(it => (n -= it.w ?? 1) < 0) || items[0];
  }
  const pick = (items, rng = Math.random) => items[Math.floor(rng() * items.length)];
  const shuffle = (items, rng = Math.random) => {
    const result = items.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  };
  return { die, roll, max, seed, weighted, pick, shuffle, valid: v => Number.isSafeInteger(v) || (typeof v === 'string' && pattern.test(v)) };
})();

const Rules = (() => {
  const abilities = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  const races = {
    human: { name:'Human', mv:12, classes:'FPRMCT', names:['Rowan Venn','Mara Ashford','Gareth Fen'] },
    dwarf: { name:'Dwarf', mv:10, classes:'FCT', add:{con:1,cha:-1}, min:{con:8}, max:{dex:17,cha:17}, names:['Dagna Flint','Brom Ironhand','Thora Deepdelve'], skills:[10,15,0,0,0] },
    elf: { name:'Elf', mv:12, classes:'FRMCT', add:{dex:1,con:-1}, min:{dex:6,int:8}, max:{con:18}, names:['Elaris Mistbough','Ilyan Silverleaf','Naevin Dusk'], skills:[-5,0,5,10,5] },
    gnome: { name:'Gnome', mv:10, classes:'FCT', add:{int:1,wis:-1}, min:{int:6}, max:{str:18}, names:['Tibbin Moss','Bessa Copperwick','Fen Burrow'], skills:[5,10,5,5,10] },
    halfelf: { name:'Half-elf', mv:12, classes:'FRMCT', min:{dex:6,con:6}, names:['Ashen Fen','Iria Birchwind','Niall Rivers'], skills:[0,0,0,5,0] },
    halfling: { name:'Halfling', mv:10, classes:'FCT', add:{dex:1,str:-1}, min:{dex:7,con:10}, max:{str:17,wis:17}, names:['Merrin Banks','Tess Nettles','Fenn Underbough'], skills:[5,5,10,15,5] }
  };
  const classes = {
    F:{name:'Fighter',hd:10,min:{str:9},prime:['str'],gold:'5d4',fixed:3},
    P:{name:'Paladin',hd:10,min:{str:12,con:9,wis:13,cha:17},prime:['str','cha'],gold:'5d4',fixed:3},
    R:{name:'Ranger',hd:10,min:{str:13,dex:13,con:14,wis:14},prime:['str','dex','wis'],gold:'5d4',fixed:3},
    M:{name:'Mage',hd:4,min:{int:9},prime:['int'],gold:'1d4+1',fixed:1},
    C:{name:'Cleric',hd:8,min:{wis:9},prime:['wis'],gold:'3d6',fixed:2},
    T:{name:'Thief',hd:6,min:{dex:9},prime:['dex'],gold:'2d6',fixed:2}
  };
  const alignments = {LG:'Lawful Good',NG:'Neutral Good',CG:'Chaotic Good',LN:'Lawful Neutral',TN:'True Neutral',CN:'Chaotic Neutral',LE:'Lawful Evil',NE:'Neutral Evil',CE:'Chaotic Evil'};
  const alignFor = cls => Object.keys(alignments).filter(k => cls === 'P' ? k === 'LG' : cls === 'R' ? k.endsWith('G') : cls === 'T' ? k !== 'LG' : true);
  const foes = ['goblin','orc','kobold','undead','giant','troll'];
  const warrior = c => Boolean(c?.cls && 'FPR'.includes(c.cls));
  const wizardStart = ['magicmissile','sleep','armor','burninghands','shield'];
  const paladinSpells = 'curelight bless protevil magicstone slowpoison resist aid prayer removepara vestment cureblind cureserious neutralize freeaction protevil10'.split(' ');
  const xpTable = {
    F:[0,2000,4000,8000,16000,32000,64000,125000,250000,500000,750000,1000000,1250000,1500000,1750000,2000000,2250000,2500000,2750000,3000000],
    P:[0,2250,4500,9000,18000,36000,75000,150000,300000,600000,900000,1200000,1500000,1800000,2100000,2400000,2700000,3000000,3300000,3600000],
    M:[0,2500,5000,10000,20000,40000,60000,90000,135000,250000,375000,750000,1125000,1500000,1875000,2250000,2625000,3000000,3375000,3750000],
    C:[0,1500,3000,6000,13000,27500,55000,110000,225000,450000,675000,900000,1125000,1350000,1575000,1800000,2025000,2250000,2475000,2700000],
    T:[0,1250,2500,5000,10000,20000,40000,70000,110000,160000,220000,440000,660000,880000,1100000,1320000,1540000,1760000,1980000,2200000]
  };
  xpTable.R = xpTable.P;
  const slotTable = {
    M:'1 2 21 32 421 422 4321 4332 43321 44322 44433 444441 555442 5554421 5555521 55555321 55555332 555553321 555553331 555554332'.split(' '),
    C:'1 2 21 32 331 332 3321 3332 44321 44332 544321 655322 666422 6665321 6666421 7776431 7777532 8888642 9988642 9998752'.split(' '),
    P:'1 2 21 22 221 321 3211 3321 3331 3331 3332 3333'.split(' ')
  };
  const saves = {
    F:[[0.9,16,18,17,20,19],[2,14,16,15,17,17],[4,13,15,14,16,16],[6,11,13,12,13,14],[8,10,12,11,12,13],[10,8,10,9,9,11],[12,7,9,8,8,10],[14,5,7,6,5,8],[16,4,6,5,4,7],[99,3,5,4,4,6]],
    C:[[3,10,14,13,16,15],[6,9,13,12,15,14],[9,7,11,10,13,12],[12,6,10,9,12,11],[15,5,9,8,11,10],[18,4,8,7,10,9],[99,2,6,5,8,7]],
    T:[[4,13,14,12,16,15],[8,12,12,11,15,13],[12,11,10,10,14,11],[16,10,8,9,13,9],[99,9,6,8,12,7]],
    M:[[5,14,11,13,15,12],[10,13,9,11,13,10],[15,11,7,9,11,8],[99,10,5,7,9,6]]
  };
  const slots = ['melee','missile','armor','shield','ring1','ring2','cloak','boots','gloves','belt','neck','charm'];
  const itemSlots = {w:['melee'],r:['missile'],a:['armor'],s:['shield'],g:['ring1','ring2']};
  const fist = {name:'Fist', base:'fist', t:'w', dmg:'1d2', dmgL:'1d2', speed:2, blunt:true};
  const traps = {pit:'Concealed pit',spear:'Spear trap',dart:'Poison dart',blade:'Swinging blade',stones:'Falling stones',rune:'Fire rune',gas:'Poison gas'};
  const levels = (c,n = c.lvl) => xpTable[c.cls]?.[n-1] ?? Infinity;
  function strMods(str, exceptional = 0) {
    if(str>18){
      const giant=[[3,7],[3,8],[4,9],[4,10],[5,11],[6,12],[7,14]];
      return giant[Math.min(str,25)-19];
    }
    if(str===18){
      if(exceptional===100)return [3,6];
      if(exceptional>=91)return [2,5];
      if(exceptional>=76)return [2,4];
      if(exceptional>=51)return [2,3];
      return exceptional?[1,3]:[1,2];
    }
    if(str===17)return [1,1];
    if(str===16)return [0,1];
    if(str>=8)return [0,0];
    if(str>=6)return [-1,0];
    return [str>=4?-2:-3,-1];
  }
  function dexMods(dex){
    if(dex>=19)return [3,-4];
    if(dex===18)return [2,-4];
    if(dex===17)return [2,-3];
    if(dex===16)return [1,-2];
    if(dex===15)return [0,-1];
    if(dex>=7)return [0,0];
    return [Math.max(-3,dex-6),Math.min(4,7-dex)];
  }
  const conMod = (con,c) => con >= 19 ? (warrior(c) ? 5 : 2) : con >= 18 ? (warrior(c) ? 4 : 2) : con >= 17 ? (warrior(c) ? 3 : 2) : con === 16 ? 2 : con === 15 ? 1 : con < 4 ? -2 : con < 7 ? -1 : 0;
  const reaction = cha => cha >= 18 ? 4 : cha >= 16 ? 2 : cha >= 14 ? 1 : cha < 7 ? -2 : 0;
  const mentalSave = wis => wis>=15?Math.min(4,wis-14):wis>=8?0:wis>=6?-1:wis>=4?-2:-3;
  const resurrection = con => [40,45,50,55,60,65,70,75,80,85,90,92,94,96,98,100,100][EF.clamp(con,3,19)-3];
  const priestFail = wis => Math.max(0,(13 - wis) * 5);
  function equipment(c) {
    return Object.entries(c.eq || {}).map(([slot,id]) => [slot,EF.item(id)]).filter(([slot,it]) => it && canEquip(c,it,slot));
  }
  function effects(c) {
    const fx={}, rings={};
    for(const [slot,it] of equipment(c))for(const [k,v] of Object.entries(it.fx||{})){
      if (k === 'doubleSlots') fx[k] = [...new Set([...(fx[k] || []),...v])];
      else if (k === 'skill') {
        fx[k] = fx[k] || {};
        for (const [id,n] of Object.entries(v)) fx[k][id] = (fx[k][id] || 0) + n;
      } else if (k === 'baseAc') fx[k] = Math.min(fx[k] ?? 10,v);
      else if (k === 'str') fx[k] = !fx[k] || v[0] > fx[k][0] || (v[0] === fx[k][0] && (v[1] || 0) > (fx[k][1] || 0)) ? v : fx[k];
      else if(['ac','save'].includes(k)&&slot.startsWith('ring'))rings[k]=Math.max(rings[k]||0,v);
      else if(['ac','save','dex','hit','dmg','missileAc'].includes(k))fx[k]=(fx[k]||0)+v;
      else if(typeof v==='number')fx[k]=Math.max(fx[k]||0,v);
      else fx[k]=fx[k]||v;
    }
    for(const [key,amount] of Object.entries(rings))fx[key]=(fx[key]||0)+amount;
    return fx;
  }
  function canEquip(c,it,slot) {
    if (!it || !c || (it.only && !it.only.includes(c.cls))) return false;
    if (!(it.t === 'm' ? [it.slot] : itemSlots[it.t] || []).includes(slot)) return false;
    if (it.large && ['dwarf','gnome','halfling'].includes(c.race)) return false;
    const melee = EF.item?.(c.eq?.melee);
    if (it.t === 's') return !['M','T'].includes(c.cls) && !melee?.two;
    if (it.t === 'a') return c.cls !== 'M' && (c.cls !== 'T' || Boolean(it.light));
    if (it.t !== 'w' && it.t !== 'r') return true;
    if (c.cls === 'C') return Boolean(it.blunt);
    if (c.cls === 'M') return ['dagger','staff','dart','sling','throwdagger'].includes(it.base);
    if (c.cls === 'T') return ['longsword','shortsword','dagger','club','staff','dart','sling','shortbow','handxbow','lightxbow','throwdagger','scimitar'].includes(it.base);
    return true;
  }
  const slotFor = (c,it) => (itemSlots[it?.t] || [it?.slot]).find(k => k && !c.eq[k] && canEquip(c,it,k)) || (itemSlots[it?.t] || [it?.slot]).find(k => k && canEquip(c,it,k));
  function equip(c,index,slot) {
    const id = c.inv[index], it = EF.item(id);
    slot = slot || slotFor(c,it);
    if (!id || !canEquip(c,it,slot)) return false;
    c.inv.splice(index,1);
    if (c.eq[slot]) c.inv.push(c.eq[slot]);
    c.eq[slot] = id;
    if (slot === 'melee' && it.two && c.eq.shield) {
      c.inv.push(c.eq.shield);
      delete c.eq.shield;
    }
    return true;
  }
  function stats(c) {
    const gear = Object.fromEntries(equipment(c));
    const fx = effects(c), temp = c.fx || {};
    const [strength,strx = 0] = fx.str || [c.str,c.strx];
    const str = Math.max(3,Math.max(strength,temp.strength ? 18 : 0) - (temp.weaken || 0));
    const [hit,damage] = strMods(str,strx);
    const [missile,defense] = dexMods(EF.clamp(c.dex + (fx.dex || 0),3,20));
    const n = c.lvl - 1, weapon = gear.melee || fist;
    const specialized = c.cls === 'F' && c.spec === weapon.base;
    const ac = Math.min(gear.armor ? gear.armor.ac - (gear.armor.bonus || 0) : 10,fx.baseAc ?? 10,temp.armor > 0 ? 6 : 10,temp.shield ? 4 : 10)
      + defense - (gear.shield ? 1 + (gear.shield.bonus || 0) : 0) - (fx.ac || 0) - (temp.vestment || 0);
    const thac0 = 20 - (warrior(c) ? n : c.cls === 'C' ? 2 * Math.floor(n/3) : c.cls === 'T' ? Math.floor(n/2) : Math.floor(n/3));
    const style = (c.race === 'elf' && ['longsword','shortsword','longbow','shortbow'].includes(weapon.base)) ? 1 : 0;
    const meleeHit = hit + (fx.hit || 0) + (weapon.bonus || 0) + (specialized ? 1 : 0) + style;
    return { gear, fx, ac, thac0, str, strx, hit, damage, missile, defense, meleeHit, weapon,
      meleeDamage:damage+(fx.dmg || 0)+(weapon.bonus || 0)+(specialized ? 2 : 0),
      mv:Math.max(2,((races[c.race]?.mv || 12) - (gear.armor?.mv || 0)) * (fx.haste || temp.haste ? 2 : 1)),
      attacks:(warrior(c) ? c.lvl >= 13 ? 2 : c.lvl >= 7 ? 1.5 : 1 : 1) + (specialized ? .5 : 0),
      offhand:c.cls === 'R' && (!gear.armor || gear.armor.light) && !gear.shield && !weapon.two,
      specialized
    };
  }
  function targets(c) {
    const group = c.cls && (warrior(c) ? 'F' : c.cls) || 'F';
    const row = saves[group].find(r => (c.lvl || c.hd) <= r[0]) || saves[group].at(-1);
    const fx = c.cls ? effects(c) : {};
    const short = ['dwarf','gnome','halfling'].includes(c.race) ? Math.floor(c.con / 3.5) : 0;
    return row.slice(1).map((v,i) => v - (fx.save || 0) - (c.cls === 'P' ? 2 : 0)
      - ((i === 1 || i === 4 || (i === 0 && c.race !== 'gnome')) ? short : 0));
  }
  function save(c,index,options = {}) {
    const traits = c.traits || {}, fx = c.cls ? effects(c) : {};
    const resistance = traits.magicResist || fx.magicResist || 0;
    const resisted = options.magic && resistance && Dice.die(100,options.rng) <= resistance;
    const roll = Dice.die(20,options.rng);
    const mental=options.mental&&c.wis?mentalSave(c.wis):0;
    const target = targets(c)[index] - (options.mod || 0) - mental - (c.fx?.bless ? 1 : 0) - (c.fx?.prayer ? Math.sign(c.fx.prayer) : 0);
    return { roll, target, success:Boolean(resisted || roll >= target), resisted };
  }
  function skill(c,id) {
    if (c?.cls !== 'T') return 0;
    const order = ['ol','ft','ms','hs','hn'], index = order.indexOf(id);
    const armor = stats(c).gear.armor;
    return EF.clamp([25,20,25,20,20][index] + (c.lvl-1)*5 + (races[c.race].skills?.[index] || 0)
      + (c.dex-14)*3 + (id === 'ms' || id === 'hs' ? armor?.light && armor.base !== 'leather' ? -10 : 0 : 0)
      + (effects(c).skill?.[id] || 0),1,95);
  }
  function slotCounts(c) {
    const at = c.lvl - (c.cls === 'P' ? 9 : 1);
    const result = Array.from(slotTable[c.cls]?.[at] || '',Number);
    if (c.cls === 'C') for (const [wis,i] of [[13,0],[14,0],[15,1],[16,1],[17,2],[18,3]]) if (i < result.length && c.wis >= wis) result[i]++;
    if (c.cls === 'M') for (const n of effects(c).doubleSlots || []) if (result[n-1]) result[n-1] *= 2;
    return result;
  }
  function known(c) {
    const counts = slotCounts(c);
    if (c.cls === 'M') return (c.book || []).filter(id => counts[EF.spells[id]?.lvl-1]);
    if (!counts.length) return [];
    return Object.keys(EF.spells).filter(id => EF.spells[id].type === 'C' && counts[EF.spells[id].lvl-1] && (c.cls !== 'P' || paladinSpells.includes(id)));
  }
  function prepCount(c,level) {
    return Object.entries(c.prep || {}).reduce((n,[id,num]) => n + (EF.spells[id]?.lvl === level ? num : 0),0);
  }
  function ready(c,fill = true) {
    const list = known(c), counts = slotCounts(c), prep = {};
    for (const [id,n] of Object.entries(c.prep || {})) {
      if (!list.includes(id)) continue;
      const i = EF.spells[id].lvl-1, copies = EF.clamp(n,0,counts[i]);
      if (copies > 0) prep[id] = copies;
      counts[i] -= copies;
    }
    if (fill) {
      const priorities = c.cls === 'M' ? ['magicmissile','mirror','fireball','stoneskin','conecold','chain','delayed','incendiary','meteor'] :
        ['curelight','aid','prayer','cureserious','curecritical','heal','resurrection'];
      for (let i = 0; i < counts.length; i++) {
        const id = priorities.concat(list).find(s => list.includes(s) && EF.spells[s].lvl === i+1);
        if (id && counts[i] > 0) prep[id] = (prep[id] || 0) + counts[i];
      }
    }
    c.prep = prep;
    c.mem = c.dead ? {} : {...prep};
  }
  function make(base) {
    const c = {...EF.copy(base),id:EF.uid(),uid:base.uid || EF.uid(), hp:base.dead ? -10 : base.maxhp, fx:{}, poison:null, layUsed:false};
    ready(c);
    return c;
  }
  function scores(race,cls,rng = Math.random) {
    const r = races[race], job = classes[cls], result = {};
    for (let attempt = 0; attempt < 500; attempt++) {
      let valid = true;
      for (const key of abilities) {
        const dice = Array.from({length:4},() => Dice.die(6,rng)).sort((a,b) => a-b);
        const raw = dice[1] + dice[2] + dice[3], adjusted = raw + (r.add?.[key] || 0);
        if (raw < (r.min?.[key] || 3) || raw > (r.max?.[key] || 18) || adjusted < Math.max(3,job.min[key] || 3)) valid = false;
        result[key] = adjusted;
      }
      if (valid) break;
      if (attempt === 499) for (const key of abilities) result[key] = Math.max(job.min[key] || 3,12 + (r.add?.[key] || 0));
    }
    result.strx = warrior({cls}) && result.str === 18 ? Dice.die(100,rng) : 0;
    return result;
  }
  function learnChoices(c) {
    const counts = slotCounts(c);
    return Object.keys(EF.spells).filter(id => EF.spells[id].type === 'M' && counts[EF.spells[id].lvl-1] && !c.book.includes(id));
  }
  function advance(c,rng = Math.random) {
    if (c.lvl >= 20) return false;
    c.lvl++;
    c.xp = Math.max(c.xp,levels(c));
    const job = classes[c.cls];
    const gain = c.lvl <= (c.cls === 'M' || c.cls === 'T' ? 10 : 9) ? Math.max(1,Dice.die(job.hd,rng)+conMod(c.con,c)) : job.fixed;
    c.maxhp += gain;
    if (c.hp > 0 && !c.dead) c.hp = Math.min(c.maxhp,c.hp+gain);
    return true;
  }
  function earn(c,amount) {
    if (c.dead) return 0;
    const award = classes[c.cls].prime.every(k => c[k] >= 16) ? Math.floor(amount*1.1) : amount;
    const before = c.xp;
    c.xp = Math.min(levels(c,c.lvl+2)-1,before+award);
    return c.xp-before;
  }
  function levelDrain(c,n) {
    for (let i = 0; i < n; i++) {
      if (c.lvl <= 1) { c.dead = true; c.hp = -10; return; }
      c.lvl--;
      const loss = Math.max(1,Math.ceil(classes[c.cls].hd/2) + conMod(c.con,c));
      c.maxhp = Math.max(1,c.maxhp-loss);
      c.hp = Math.min(c.hp,c.maxhp);
      c.xp = levels(c);
    }
    const allowed = known(c);
    for (const key of ['prep','mem']) for (const id in c[key]) if (!allowed.includes(id)) delete c[key][id];
  }
  const heal = (c,n) => {
    if (c.dead) return 0;
    const before = Math.max(0,c.hp);
    c.hp = Math.min(c.maxhp,before+n);
    if (c.hp > 0) delete c.stable;
    return c.hp-before;
  };
  function hurt(c,n) {
    let damage = Math.max(0,n);
    if (c.fx?.armor) {
      c.fx.armor -= damage;
      if (c.fx.armor <= 0) delete c.fx.armor;
    }
    if (c.fx?.temp) {
      const used = Math.min(c.fx.temp,damage);
      c.fx.temp -= used;
      damage -= used;
    }
    if (damage) {
      c.hp -= damage;
      delete c.stable;
    }
    if (c.hp <= -10) { c.dead = true; c.hp = -10; }
    return damage;
  }
  const castLevel = c => c.cls === 'P' ? EF.clamp(c.lvl-8,1,9) : c.lvl;
  function turnRank(c) {
    return c.cls === 'C' ? c.lvl : c.cls === 'P' && c.lvl >= 3 ? c.lvl-2 : 0;
  }
  function turnResult(level,rank,roll) {
    const change = level-rank;
    if (change >= 6) return 'destroy';
    if (change >= 3) return 'turn';
    return change < -3 || roll < Math.min(20,10-change*3) ? 'fail' : 'turn';
  }
  return {abilities,races,classes,alignments,alignFor,foes,warrior,wizardStart,slots,traps,fist,stats,effects,canEquip,slotFor,equip,
    strMods,dexMods,conMod,reaction,mentalSave,resurrection,priestFail,targets,save,skill,slotCounts,known,prepCount,ready,make,scores,levels,advance,earn,learnChoices,levelDrain,
    heal,hurt,castLevel,turnRank,turnResult};
})();
