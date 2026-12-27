'use strict';
const Survey = (() => {
  const palette={wall:'#474654',floor:'#938474',door:'#bf9b6a',locked:'#d3a150',stair:'#9fc3d5',gate:'#b5bf8e',chest:'#e5b65a',
    enemy:'#d67565',trap:'#ed9c8e',loot:'#d793bc',well:'#8eb8c4',tree:'#67846c',player:'#f1db9a',
    hall:'#c899cd',training:'#e09d83',inn:'#d5b77b',armory:'#a2b7ce',store:'#d7c39a',temple:'#e0d0a1',tavern:'#d09c78',apothecary:'#99b99d'};
  let little, transform;
  function info(g,p,x,y){
    const {def, width}=p, ch=p.get(x,y);
    const idx=y*width+x;
    if(x<0||y<0||x>=width||y>=p.height||!g.seen[g.map]?.[idx])return null;
    const slot=x+','+y, tag=g.map+':'+ch, event=def.ev?.[ch], group=EF.Game.exploration()?.watch?.groups.find(q=>q.x===x&&q.y===y&&q.letter===ch);
    const here=g.x===x&&g.y===y;
    if(here&&g.ground[g.map]?.[slot]?.length)return {fill:palette.floor,mark:'loot',name:'Company · '+g.ground[g.map][slot].map(EF.itemName).join(', '),here};
    if(here)return {fill:palette.floor,name:'Company position',here};
    if(g.ground[g.map]?.[slot]?.length)return {fill:palette.floor,mark:'loot',name:g.ground[g.map][slot].map(EF.itemName).join(', ')};
    const known=g.flags['trap:'+g.map+':'+slot]==='found';
    if(known)return {fill:palette.floor,mark:'trap',name:Rules.traps[def.traps?.[slot]]||'Marked trap'};
    if(group&&!group.event.hidden&&!g.flags[tag]&&(g.flags['seen:'+tag]||g.flags['heard:'+tag]))
      return {fill:palette.floor,mark:'enemy',name:g.flags['seen:'+tag]?group.members.map(m=>EF.monsters[m.id].name).filter((item,i,a)=>a.indexOf(item)===i).join(', '):'Sounds behind the door'};
    if(event?.t==='chest'&&!g.flags[tag])return {fill:palette.floor,mark:'chest',name:'Unopened chest'};
    if(ch==='>'||ch==='<')return {fill:palette.floor,mark:'stair',name:EF.maps[def.stairs?.[ch]?.[0]]?.name||'Stairs'};
    if(ch==='G')return {fill:palette.wall,mark:'gate',name:EF.maps[def.exit?.[0]]?.name||'Gate'};
    if(ch==='L'||ch==='D')return {fill:palette.floor,mark:ch==='L'?'locked':'door',name:ch==='L'?'Locked door':'Door'};
    if(ch==='F')return {fill:palette.floor,mark:'well',name:'Fountain'};
    if(ch==='T')return {fill:'#53634f',mark:'tree',name:'Tree'};
    if(/[1-9]/.test(ch)){
      const service=def.locs?.[ch];
      return {fill:palette.wall,mark:service,name:Campaign.serviceName(service)};
    }
    if('#HBS'.includes(ch))return {fill:palette.wall,name:ch==='H'||ch==='B'?'Building':'Wall'};
    return {fill:ch===','?'#70745c':palette.floor,name:ch===','?'Grass':'Passage'};
  }
  function drawLocal(canvas,g,p,large=false){
    const c=canvas.getContext('2d'), w=canvas.width,h=canvas.height;
    c.fillStyle='#181a22';c.fillRect(0,0,w,h);
    const pad=large?.105:.075, cols=large?p.width:Math.min(11,p.width), rows=large?p.height:Math.min(10,p.height);
    const u=Math.min(w*(1-pad*2)/cols,h*(1-pad*2)/rows);
    const cx=large?p.width*.5:EF.clamp(g.x+.5,cols*.5,p.width-cols*.5);
    const cy=large?p.height*.5:EF.clamp(g.y+.5,rows*.5,p.height-rows*.5);
    const x0=w*.5-cx*u,y0=h*.5-cy*u;
    const labels=[], drawn=[];
    for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){
      const data=info(g,p,x,y);
      if(!data)continue;
      const X=x0+x*u,Y=y0+y*u;
      c.fillStyle=data.fill;c.fillRect(X,Y,u-.65,u-.65);
      c.fillStyle='rgba(230,213,186,.12)';c.fillRect(X,Y,u-.65,.8);
      if(data.mark){
        c.fillStyle=palette[data.mark]||'#e4b98a';const size=u*.35, cx=X+u*.5,cy=Y+u*.5;
        if(data.mark==='trap'){
          Figures.path(c,palette.trap,Math.max(1.5,u*.1),[cx-size*.75,cy-size*.75,cx+size*.75,cy+size*.75]);
          Figures.path(c,palette.trap,Math.max(1.5,u*.1),[cx+size*.75,cy-size*.75,cx-size*.75,cy+size*.75]);
        }else if(data.mark==='enemy'||data.mark==='loot'||data.mark==='chest'){
          Figures.poly(c,palette[data.mark],[cx,cy-size,cx+size,cy,cx,cy+size,cx-size,cy],'#533e42',Math.max(1,u*.075));
        }else {
          c.fillRect(X+u*.19,Y+u*.19,u*.61,u*.61);
          if(data.mark==='stair')Figures.path(c,'#58636d',Math.max(1,u*.055),[cx-size,cy+size*.46,cx,cy+size*.46,cx,cy,cx+size*.47,cy,cx+size*.47,cy-size*.53]);
        }
        if(large&&!['door','tree','well'].includes(data.mark)) labels.push({t:data.name,x:cx,y:cy});
      }
    }
    if(large){
      c.font='600 '+Math.max(14,Math.min(25,u*.58))+'px Georgia';c.textAlign='left';c.textBaseline='middle';
      for(const {t,x,y} of labels){
        const size=c.measureText(t).width,h0=Math.max(18,u*.67);
        const spots=[[x+u*.58,y],[x-size-u*.62,y],[x-size*.5,y+u],[x-size*.5,y-u]];
        const spot=spots.find(([x,y])=>x>4&&x+size<w-4&&y>h0&&y<h-h0&&drawn.every(t=>Math.abs(t.y-y)>h0||x>t.x+t.width+9||x+size+9<t.x));
        if(!spot)continue;
        const [tx,ty]=spot;drawn.push({x:tx,y:ty,width:size});
        c.fillStyle='#171720dc';c.fillRect(tx-5,ty-h0*.52,size+10,h0);
        c.fillStyle='#efdab7';c.fillText(t,tx,ty);
      }
    }
    const x=x0+(g.x+.5)*u,y=y0+(g.y+.5)*u;
    c.save();c.translate(x,y);c.rotate(g.dir*Math.PI*.5);
    Figures.poly(c,palette.player,[0,-u*.48,u*.31,u*.28,0,u*.11,-u*.31,u*.28],'#524130',Math.max(1,u*.09));c.restore();
    c.font='600 '+(large?32:23)+'px Georgia';c.textAlign='center';c.fillStyle=palette.player;c.fillText('N',w-(large?43:30),large?49:32);
    Figures.poly(c,palette.player,[w-(large?43:30),large?56:38,w-(large?35:24),large?75:52,w-(large?43:30),large?69:48,w-(large?51:36),large?75:52]);
    return {x0,y0,u};
  }
  function draw(canvas,large=false){
    const g=EF.game,x=EF.Game.exploration();if(!g||!x)return null;
    return x.map.overland?Over.drawMap(canvas.getContext('2d'),canvas.width,canvas.height,g,x.map,{large}):drawLocal(canvas,g,x.prepared,large);
  }
  function tip(e,canvas,xf){
    if(!xf||!EF.game||!EF.Game.exploration())return '';
    const g=EF.game,r=canvas.getBoundingClientRect(), xrt=canvas.width/canvas.height, rectRatio=r.width/r.height;
    const scale=xrt>rectRatio?r.width/canvas.width:r.height/canvas.height;
    const px=(e.clientX-r.left-(r.width-canvas.width*scale)/2)/scale,py=(e.clientY-r.top-(r.height-canvas.height*scale)/2)/scale;
    const x=Math.floor((px-xf.x0)/xf.u),y=Math.floor((py-xf.y0)/xf.u),X=EF.Game.exploration();
    if(X.map.overland){
      const w=X.map.grid[0].length;
      if(x<0||x>=w||y<0||y>=X.map.grid.length||!g.seen[g.map]?.[y*w+x])return '';
      return Over.placeAt(X.map,x,y)?.name||Over.tileInfo(X.map,x,y).name;
    }
    return info(g,X.prepared,x,y)?.name||'';
  }
  function update(){if(little&&!EF.Combat.active)transform=draw(little);}
  function open(){
    if(!EF.game||EF.Combat.active||EF.Game.exploration()?.moving||EF.Game.showingScene())return;
    const canvas=UI.el('canvas',{class:'map-large',width:1840,height:1100,'aria-label':'Explored survey map'});
    const tool=UI.el('p',{class:'small-text secondary','aria-live':'polite'},'Point to a discovered square for details.');
    const legend=UI.el('div',{class:'legend'},[
      ['player','Company'],['stair','Stairs'],['gate','Gate'],['door','Door'],['locked','Lock'],['enemy','Foe'],['chest','Chest'],['trap','Trap'],['loot','Ground loot']
    ].map(([id,label])=>UI.el('span',{},UI.el('i',{style:{'--swatch':palette[id]}}),label)));
    const d=UI.modal({title:EF.maps[EF.game.map].name+' · Survey Map',panel:'map',body:[canvas,legend,tool],wide:true,cancel:null,
      buttons:[{label:'Close',value:null,initial:true,safe:true,act:'ok'}]});
    const xf=draw(canvas,true);
    for(const type of ['pointermove','click'])canvas.addEventListener(type,e=>{tool.textContent=tip(e,canvas,xf)||'Unsurveyed';});
    return d;
  }
  function init(canvas){
    little=canvas;
    UI.$('map-button').addEventListener('click',open);
    little.addEventListener('pointermove',e=>{UI.$('map-button').title=tip(e,little,transform)||'Open survey map · M';});
  }
  return {init,drawLocal,update,open};
})();
EF.Maps=Survey;
