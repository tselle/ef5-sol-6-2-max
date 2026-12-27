'use strict';
const Watch = (() => {
  const delta=[[0,-1],[1,0],[0,1],[-1,0]];
  function rollGroup(mons){
    const list=[], appearance=Dice.seed(Math.floor(Math.random()*0xffffffff));
    for(const [id,dice] of mons||[]){
      const m=EF.monsters[id];if(!m)continue;
      const count=Dice.roll(dice);
      for(let n=0;n<count;n++){
        const color=m.fig.colors?.main||'#8d7c6a', main=typeof color==='string'&&/^#[0-9a-f]{6}$/i.test(color)?color:'#8d7c6a',
          number=parseInt(main.slice(1),16), mix=.94+appearance()*.12;
        const tint='#'+[number>>16&255,number>>8&255,number&255].map(c=>Math.min(255,Math.round(c*mix)).toString(16).padStart(2,'0')).join('');
        const fig={...m.fig,colors:{...m.fig.colors,main:tint}};
        list.push({id,fig,individual:n});
      }
    }
    if(!list.length){
      const id=mons?.find(([id])=>EF.monsters[id])?.[0];
      if(id)list.push({id,fig:EF.monsters[id].fig,individual:0});
    }
    return list;
  }
  function clearLine(p,ox,oy,tx,ty){
    const startX=Math.floor(ox),startY=Math.floor(oy),endX=Math.floor(tx),endY=Math.floor(ty);
    const vx=tx-ox,vy=ty-oy,ax=Math.sign(vx),ay=Math.sign(vy),
      du=Math.abs(1/(vx||1e-10)),dv=Math.abs(1/(vy||1e-10));
    let x=startX,y=startY,u=(ax>0?x+1-ox:ox-x)*du,v=(ay>0?y+1-oy:oy-y)*dv;
    if(!ax)u=Infinity;
    if(!ay)v=Infinity;
    for(let k=0;k<150&&(x!==endX||y!==endY);k++){
      if(Math.abs(u-v)<1e-6){
        if(View3D.opaque(p.get(x+ax,y))&&View3D.opaque(p.get(x,y+ay)))return false;
        x+=ax;y+=ay;u+=du;v+=dv;
      }else if(u<v){x+=ax;u+=du;}else{y+=ay;v+=dv;}
      if(x===endX&&y===endY)return true;
      if(View3D.opaque(p.get(x,y)))return false;
    }
    return true;
  }
  function fits(p,x,y,fig){
    const tileX=Math.floor(x),tileY=Math.floor(y),r=radius(fig);
    if(View3D.blocked(p.get(tileX,tileY))||p.get(tileX,tileY)==='D')return false;
    if(!p.def.outdoor&&((p.ceilings[tileY*p.width+tileX]||8.8)<fig.tall+(fig.hover||0)+.35))return false;
    for(const u of [-r,r])for(const v of [-r,r])if(View3D.blocked(p.get(Math.floor(x+u),Math.floor(y+v))))return false;
    return true;
  }
  const radius=f=>Math.min(.62,f.tall*(f.shape==='humanoid'?.036:f.shape==='dragon'?.070:.07)+.07);
  function formation(roster,p,x,y,opt={}){
    const used=opt.occupied||[], candidates=[];
    const sceneProps=(p.scenery ||= View3D.scenery(p));
    const max=opt.limit||6;
    for(let v=-max;v<=max;v++)for(let u=-max;u<=max;u++){
      const tx=x+u*.6,ty=y+v*.6;
      if(tx<1||ty<1||tx>p.width-1||ty>p.height-1||View3D.blocked(p.get(Math.floor(tx),Math.floor(ty))))continue;
      if(opt.party&&Math.hypot(tx-opt.party.x,ty-opt.party.y)<.85)continue;
      if(!clearLine(p,x,y,tx,ty))continue;
      const [fx,fy]=opt.facing||[1,0];
      const depth=u*fx+v*fy, side=-u*fy+v*fx;
      candidates.push({x:tx,y:ty,weight:Math.hypot(side*.81,depth*1.43)+Math.abs(depth)*.11});
    }
    candidates.sort((a,b)=>a.weight-b.weight);
    for(const e of roster){
      const legal=t=>fits(p,t.x,t.y,e.fig)&&used.every(u=>Math.hypot(t.x-u.x,t.y-u.y)>radius(e.fig)+radius(u.fig))
        &&sceneProps.every(s=>Math.hypot(t.x-s.x,t.y-s.y)>radius(e.fig)+.23);
      const t=candidates.find(legal)||candidates.find(t=>fits(p,t.x,t.y,e.fig));
      if(t){e.x=t.x;e.y=t.y;used.push(e);}
      else {e.x=x;e.y=y;}
      if(opt.facing)e.face=Math.atan2(-opt.facing[1],-opt.facing[0]);
    }
    return roster;
  }
  function create(p,g){
    const groups=[],used=[];
    const def=p.def;
    for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){
      const ch=p.get(x,y), event=def.ev?.[ch],tag=g.map+':'+ch;
      if(event?.t!=='enc'||g.flags[tag])continue;
      const doors=[];
      for(let v=Math.max(0,y-6);v<Math.min(p.height,y+7);v++)for(let u=Math.max(0,x-6);u<Math.min(p.width,x+7);u++){
        if('DL'.includes(p.get(u,v))&&clearLine(p,x+.5,y+.5,u+.5,v+.5))doors.push({x:u,y:v});
      }
      const entry=doors.sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]||g;
      const length=Math.hypot(x-entry.x,y-entry.y)||1;
      const members=formation(rollGroup(event.mons),p,x+.5,y+.5,{
        occupied:used,party:{x:g.x+.5,y:g.y+.5},facing:[(x-entry.x)/length,(y-entry.y)/length]
      });
      groups.push({x,y,letter:ch,tag,event,members,calm:false});
    }
    return {groups,listened:new Set(),suppressed:new Set()};
  }
  function sprites(runtime,g){
    const out=[];
    for(const group of runtime.watch.groups){
      if(g.flags[group.tag]||group.event.hidden&&!group.revealed)continue;
      out.push(...group.members);
    }
    const map=runtime.map,p=runtime.prepared;
    for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){
      const ch=p.get(x,y), event=map.ev?.[ch];
      if(event?.t==='chest'&&!g.flags[g.map+':'+ch])out.push({x:x+.62,y:y+.55,prop:event.prop||'chest'});
      if(g.ground[g.map]?.[x+','+y]?.length)out.push({x:x+.25,y:y+.72,prop:'loot'});
    }
    return out;
  }
  function atTile(X,x,y,g=EF.game){
    return X.watch.groups.find(b=>!g.flags[b.tag]&&
      (x===b.x&&y===b.y||!b.event.hidden&&b.members.some(m=>Math.floor(m.x)===x&&Math.floor(m.y)===y)));
  }
  function measure(group,X,g){
    const cx=g.x+.5,cy=g.y+.5;
    return Math.min(...group.members.filter(m=>clearLine(X.prepared,cx,cy,m.x,m.y)).map(m=>Math.hypot(m.x-cx,m.y-cy)));
  }
  function survey(X,g=EF.game,mark=true){
    const bands=[];
    for(const b of X.watch.groups){
      if(g.flags[b.tag])continue;
      const distance=measure(b,X,g);
      if(X.watch.suppressed.has(b.tag)&&distance>Math.max(2,b.event.sight||6.5)){X.watch.suppressed.delete(b.tag);b.calm=false;}
      if(X.watch.suppressed.has(b.tag))continue;
      if(!b.event.hidden&&distance<=9.5&&mark){
        if(!g.flags['seen:'+b.tag])UI.log('The company glimpses '+(b.members.length===1?EF.monsters[b.members[0].id].name:'a band ahead')+'.','secondary');
        g.flags['seen:'+b.tag]=true;
        Bestiary.see(b.members);
      }
      if(distance<=(b.event.hidden?1.5:b.event.sight??6.5))bands.push({b,distance});
    }
    return bands.sort((a,b)=>a.distance-b.distance)[0]?.b;
  }
  function listening(X,g=EF.game){
    const thief=EF.party(g).filter(c=>EF.able(c)&&c.cls==='T').sort((a,b)=>Rules.skill(b,'hn')-Rules.skill(a,'hn'))[0];
    if(!thief)return;
    for(const [dx,dy] of delta){
      const x=g.x+dx,y=g.y+dy,ch=X.prepared.get(x,y),key=x+','+y;
      if(!'DL'.includes(ch)||X.watch.listened.has(key))continue;
      X.watch.listened.add(key);
      const beyond=X.watch.groups.filter(b=>!g.flags[b.tag]&&!g.flags['seen:'+b.tag]&&
        (b.x-x)*dx+(b.y-y)*dy>=0&&Math.hypot(b.x-x,b.y-y)<=6&&
        clearLine(X.prepared,x+.5,y+.5,b.x+.5,b.y+.5)).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
      if(beyond&&Dice.die(100)<=Rules.skill(thief,'hn')){
        g.flags['heard:'+beyond.tag]=true;
        const kind=EF.monsters[beyond.members[0]?.id]?.tags?.[0];
        UI.log(thief.name+' hears '+(kind==='undead'?'a dry scrape against stone':kind==='animal'?'claws on the floor':'low voices')+' beyond the door.','secondary');
      }
    }
  }
  function guard(X,event,x,y){
    const g=EF.game;
    const live=X.watch.groups.filter(b=>!g.flags[b.tag]);
    if(event.guard)return live.find(b=>b.letter===event.guard);
    return live.find(b=>Math.hypot(b.x-x,b.y-y)<3.2&&clearLine(X.prepared,x+.5,y+.5,b.x+.5,b.y+.5));
  }
  async function challenge(b,X,opt={}){
    const g=EF.game;
    if(!b||g.flags[b.tag]||(!opt.contact&&!opt.guard&&b.calm&&opt.turn))return null;
    b.revealed=true;EF.Game.refresh(true);
    const party=EF.party().filter(EF.able), ranger=party.some(c=>c.cls==='R');
    const scout=party.some(c=>['elf','halfling'].includes(c.race)&&(!Rules.stats(c).gear.armor||Rules.stats(c).gear.armor.light));
    const reckless=b.calm?1:0, ambush=Math.max(...b.members.map(m=>EF.monsters[m.id].traits?.ambush||0),0);
    const pc=Dice.die(6)<=EF.clamp(2+(b.event.hidden?2:0)+ambush+reckless-(ranger?1:0),1,5);
    const enemy=!b.event.hidden&&Dice.die(6)<=EF.clamp(2+(scout?1:0)+(g.flags['heard:'+b.tag]?1:0)+(b.event.surprise||0),1,5);
    const surprise=pc&&!enemy?'pc':enemy&&!pc?'foe':undefined;
    const thief=party.filter(c=>c.cls==='T').sort((a,b)=>Rules.skill(b,'ms')-Rules.skill(a,'ms'))[0];
    const result=await EF.Game.encounter({...b.event,roster:b.members,arena:b.event.arena||X.map.arena,where:{x:b.x,y:b.y},
      surprise,retreat:opt.previous,unaware:surprise==='foe'&&!opt.guard,back:surprise==='foe'&&opt.previous?()=>EF.Game.returnStep(opt.previous):null,
      creep:thief&&surprise==='foe'?()=>{
        const quiet=Dice.die(100)<=Rules.skill(thief,'ms'), hidden=quiet&&Dice.die(100)<=Rules.skill(thief,'hs');
        UI.log(quiet?thief.name+' creeps to the flank.':thief.name+' is heard while approaching.','secondary');return {quiet,hidden};
      }:null,checkpoint:true,onWin:()=>{g.flags[b.tag]=true;if(b.event.quest)EF.Game.deed(b.event.quest);}
    });
    if(result?.result==='avoid')b.calm=true;
    if(result?.result==='fled')X.watch.suppressed.add(b.tag);
    if(b.event.hidden&&result?.result!=='win')b.revealed=false;
    return result;
  }
  return {rollGroup,formation,clearLine,create,sprites,atTile,survey,listening,guard,challenge};
})();
EF.Watch=Watch;
