'use strict';
const NavPad = (() => {
  const modes=['Off','Right','Left','Both'];
  const local=[
    ['Turn left','left','turn-left'],['Forward','north','forward'],['Turn right','right','turn-right'],
    ['Sidestep left','west','strafe-left'],['Back','south','back'],['Sidestep right','east','strafe-right']
  ];
  const wild=[
    ['Northwest','nw','wild:-1,-1'],['North','north','wild:0,-1'],['Northeast','ne','wild:1,-1'],
    ['West','west','wild:-1,0'],['Visit','visit','visit'],['East','east','wild:1,0'],
    ['Southwest','sw','wild:-1,1'],['South','south','wild:0,1'],['Southeast','se','wild:1,1']
  ];
  let saved,root,held,signature;
  function stop(){
    if(!held)return;
    const pressed=held;held=null;
    clearTimeout(pressed.timeout);clearInterval(pressed.repeat);
    pressed.button.setAttribute('aria-pressed','false');
    if(pressed.button.hasPointerCapture?.(pressed.id))pressed.button.releasePointerCapture(pressed.id);
    EF.Game?.release(pressed.action);
  }
  function invoke(action){
    if(UI.active()||EF.Combat.active)return;
    if(action==='visit')EF.Game.visit();
    else EF.Game.move(action);
  }
  function mode(){return modes[saved];}
  function update(){
    if(!root)return;
    const enabled=EF.game&&!EF.Combat.active&&!EF.Game?.showingScene();
    const overland=EF.game&&EF.maps[EF.game.map]?.overland;
    const key=[enabled,overland,saved].join(':');
    if(key===signature)return;
    signature=key;stop();
    if(!enabled||saved===0){root.replaceChildren();return;}
    function make(side){
      const pad=UI.el('div',{class:'navpad '+side,'aria-label':UI.titleCase(side)+' direction pad'},
        (overland?wild:local).map(([label,draw,action])=>{
          const button=UI.btn(label,e=>{if(e.detail===0&&!held)invoke(action);},{icon:draw,iconOnly:true,pressed:false});
          button.dataset.direction=action;button.dataset.act=action;
          button.addEventListener('pointerdown',e=>{
            if(e.button!==0||held||UI.active())return;
            e.preventDefault();
            const state={id:e.pointerId,button,action};
            held=state;button.setPointerCapture?.(e.pointerId);button.setAttribute('aria-pressed','true');
            invoke(action);
            if(action!=='visit')state.timeout=setTimeout(()=>{
              if(held!==state)return;
              invoke(action);state.repeat=setInterval(()=>{if(held===state)invoke(action);},60);
            },220);
          });
          for(const event of ['pointerup','pointerleave','pointercancel','lostpointercapture'])
            button.addEventListener(event,e=>{if(held?.id===e.pointerId&&held?.button===button)stop();});
          button.addEventListener('pointermove',e=>{
            if(held?.button!==button||held.id!==e.pointerId)return;
            const p=button.getBoundingClientRect();
            if(e.clientX<p.left||e.clientX>p.right||e.clientY<p.top||e.clientY>p.bottom)stop();
          });
          return button;
        }));
      return pad;
    }
    root.replaceChildren(...(saved===3?[make('left'),make('right')]:[make(saved===2?'left':'right')]));
  }
  function cycle(){
    saved=(saved+1)%4;
    try{localStorage.setItem('emberfall.navpad',modes[saved]);}catch{}
    update();return mode();
  }
  function init(el){
    root=el;let preference;
    try{preference=localStorage.getItem('emberfall.navpad');}catch{}
    saved=modes.findIndex(k=>k.toLowerCase()===preference?.toLowerCase());
    if(saved<0)saved=matchMedia('(pointer: coarse)').matches?1:0;
    update();
  }
  return {init,stop,update,cycle,mode};
})();
EF.NavPad=NavPad;
