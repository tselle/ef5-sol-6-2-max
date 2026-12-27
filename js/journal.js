'use strict';
const Journal = (() => {
  function note(text,kind='note',g=EF.game){
    if(!g||!text)return;
    if(g.journal.some(n=>n.module===g.module&&n.text===text))return;
    g.journal.push({module:g.module,time:g.time,text,kind});
  }
  function state(id,g=EF.game){
    const q=EF.quests[id];
    if(g.quests[id]==='done')return 'Reported';
    if(q?.needItem?Campaign.hasItem(q.needItem,g):g.flags['q:'+id])return 'Ready to report';
    return 'Active';
  }
  function card(id,m){
    const q=EF.quests[id],g=EF.game, status=state(id,g);
    const warning=q.needItem&&g.flags['q:'+id]&&g.quests[id]!=='done'&&!Campaign.hasItem(q.needItem,g);
    return UI.el('article',{class:'quest-card'},
      UI.el('div',{class:'actions'},UI.el('span',{class:'chip'},q.side?'Side':'Main'),UI.el('span',{class:'chip '+(status==='Active'?'':'status')},status)),
      UI.el('h3',{},q.name),UI.el('p',{},q.goal),UI.el('blockquote',{},status==='Reported'?q.done:q.offer),
      status==='Ready to report'?UI.el('p',{class:'good'},'Report to '+m.names.giver+' at '+Campaign.serviceName('hall',m)+'.'):
        UI.el('p',{class:'secondary small-text'},status==='Reported'?q.gold+' gp paid':(q.lead||'')+' · Reward '+q.gold+' gp'),
      warning&&UI.el('p',{class:'bad'},'The required item is not in the active company’s packs.'));
  }
  function open(){
    const g=EF.game;
    let section='quests';
    const body=UI.el('div',{class:'v-stack'}), tabs=UI.el('div',{class:'tabs'}),list=UI.el('div');
    function render(){
      tabs.replaceChildren(UI.btn('Commissions',()=>{section='quests';render();},{pressed:section==='quests'}),
        UI.btn('Notes',()=>{section='notes';render();},{pressed:section==='notes'}));
      if(section==='notes'){
        const byDay=new Map();
        for(const record of [...g.journal].reverse()){
          const day=EF.days(record.time);
          if(!byDay.has(day))byDay.set(day,[]);
          byDay.get(day).push(record);
        }
        list.replaceChildren(...(byDay.size?Array.from(byDay,([day,records])=>UI.el('section',{class:'note-card'},
          UI.el('h3',{},'Day '+day),records.map(n=>UI.el('p',{},UI.el('small',{class:'hero-data'},EF.hours(n.time)+(n.module!==g.module?' · '+(EF.modules[n.module]?.code||n.module):'')+'  '),n.text)))):
          [UI.el('p',{class:'empty'},'No notes recorded yet.')]));
      }else{
        const modules=Object.values(EF.modules).filter(m=>m.id===g.module||[...m.quests,...m.side].some(id=>g.quests[id]));
        modules.sort((a,b)=>Number(b.id===g.module)-Number(a.id===g.module));
        const order={'Ready to report':0,Active:1,Reported:2};
        list.replaceChildren(...modules.map(m=>{
          const ids=[...m.quests,...m.side].filter(id=>g.quests[id]).sort((a,b)=>order[state(a,g)]-order[state(b,g)]);
          const contents=ids.length?ids.map(id=>card(id,m)):UI.el('p',{class:'empty'},'Visit '+Campaign.serviceName('hall',m)+' to obtain commissions.');
          return m.id===g.module?UI.el('section',{class:'v-stack'},UI.el('h3',{},m.name),contents):
            UI.el('details',{class:'note-card'},UI.el('summary',{},m.code+' · '+m.name),contents);
        }));
      }
    }
    body.append(tabs,list);render();
    return UI.modal({title:'Journal',panel:'journal',body,wide:true,cancel:null,
      buttons:[{label:'Close',value:null,initial:true,safe:true,act:'ok'}]});
  }
  return {note,state,open};
})();
EF.Journal=Journal;
