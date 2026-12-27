'use strict';
const Bestiary = (() => {
  const sizes={S:'Small',M:'Medium',L:'Large',H:'Huge',G:'Gargantuan'};
  function see(roster,fight=false){
    const g=EF.game;if(!g)return new Set();
    const seen=new Set(),fresh=new Set();
    for(const entry of roster){
      if(seen.has(entry.id))continue;
      seen.add(entry.id);
      if(!g.bestiary[entry.id]){g.bestiary[entry.id]={seen:g.time,fought:0,slain:0};fresh.add(entry.id);}
      if(fight)g.bestiary[entry.id].fought++;
    }
    return fresh;
  }
  function cards(roster,fresh=new Set()){
    const kinds=new Map();
    for(const entry of roster){
      if(!kinds.has(entry.id))kinds.set(entry.id,{count:0,entry});
      kinds.get(entry.id).count++;
    }
    return UI.el('div',{class:'encounter-portraits'},Array.from(kinds,([id,{count,entry}])=>{
      const m=EF.monsters[id];if(!m)return null;
      return UI.el('div',{class:'encounter-card'},Figures.portrait(entry.fig||m.fig,true),
        UI.el('div',{},UI.el('strong',{},count+' × '+m.name),UI.el('small',{class:'hero-data'},sizes[m.size]+' · '+(m.tags?.[0]||'creature')),
          fresh.has(id)&&UI.el('span',{class:'chip'},'New')));
    }));
  }
  function open(){
    const g=EF.game;
    const found=Object.entries(g.bestiary).filter(([id])=>EF.monsters[id]).sort((a,b)=>EF.monsters[a[0]].name.localeCompare(EF.monsters[b[0]].name));
    const body=UI.el('div',{class:'v-stack'},UI.el('p',{class:'secondary'},found.length+' known / '+Object.keys(EF.monsters).length+' creatures'),
      found.length?UI.el('div',{class:'bestiary-grid'},found.map(([id,r])=>{
        const m=EF.monsters[id], t=m.traits||{}, details=r.fought?UI.el('div',{class:'hero-data'},UI.el('p',{},
          'HD '+m.hd+' · AC '+m.ac+' · THAC0 '+m.thac0+' · Movement '+m.mv+' · Morale '+m.ml+' · XP '+m.xp),
          UI.el('p',{},'Attacks '+m.atk.join(', ')+' · '+r.fought+' fought / '+r.slain+' slain'),
          UI.el('p',{},[
            t.need?'Weapon required: '+(typeof t.need==='number'?'+'+t.need:t.need):null,
            t.half==='blunt'?'Only blunt weapons do full damage':t.half==='all'?'Half weapon damage':null,
            t.immune?.length?'Immune: '+t.immune.join(', '):null,
            t.vulnerable?.length?'Vulnerable: '+t.vulnerable.join(', '):null,
            t.magicResist?'Magic resistance '+t.magicResist+'%':null,
            t.regen?'Regenerates '+t.regen+' HP per round':null,
            ...['poison','paralyze','drain','rust','gaze','breath','fly','undead'].filter(k=>t[k]).map(UI.titleCase)
          ].filter(Boolean).join(' · '))):null;
        return UI.el('article',{class:'panel'},Figures.portrait(m,true),UI.el('div',{},UI.el('h3',{},m.name),
          UI.el('small',{class:'hero-data'},sizes[m.size]+' · '+(m.tags?.[0]||'creature')+' · First sight Day '+EF.days(r.seen)),
          UI.el('p',{class:'secondary'},m.lore||'The company has made no further notes about this creature.'),details));
      })):UI.el('p',{class:'empty'},'No creatures have been sighted. Encounters add entries to this book.'));
    return UI.modal({title:'Bestiary',panel:'bestiary',body,wide:true,cancel:null,buttons:[{label:'Close',value:null,initial:true,safe:true,act:'ok'}]});
  }
  return {see,cards,open};
})();
EF.Bestiary=Bestiary;
