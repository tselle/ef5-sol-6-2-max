'use strict';
const Figures = (() => {
  const TAU=Math.PI*2;
  const cache=new WeakMap();
  const color=(hex,f)=> {
    if(typeof hex!=='string'||!/^#[0-9a-f]{6}$/i.test(hex))hex='#827466';
    const n=parseInt(hex.slice(1),16);
    return 'rgb('+[n>>16&255,n>>8&255,n&255].map(c=>Math.min(255,Math.round(c*f))).join(',')+')';
  };
  function linear(c,x,y,u,v,stops) {
    const g=c.createLinearGradient(x,y,u,v);
    stops.forEach(([p,col])=>g.addColorStop(p,col));
    return g;
  }
  function material(c,x,u,base,shine=.95) {
    return linear(c,x,0,u,0,[[0,color(base,.42)],[.17,color(base,.67)],[.37,color(base,1.22*shine)],[.69,color(base,.9)],[1,color(base,.42)]]);
  }
  function oval(c,x,y,rx,ry,fill,theta=0) {
    c.beginPath();c.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),theta,0,TAU);c.fillStyle=fill;c.fill();
  }
  function poly(c,fill,points,stroke,width=1) {
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fillStyle=fill;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  function path(c,stroke,width,points){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.lineCap='round';c.lineJoin='round';c.strokeStyle=stroke;c.lineWidth=width;c.stroke();
  }
  function limb(c,p,q,r,col) {
    path(c,'#1b1817',r+1,[...p,...q]);
    const dx=q[0]-p[0],dy=q[1]-p[1],n=Math.hypot(dx,dy)||1;
    const g=linear(c,p[0]-dy/n*r*.5,p[1]+dx/n*r*.5,p[0]+dy/n*r*.5,p[1]-dx/n*r*.5,
      [[0,color(col,.53)],[.34,color(col,1.08)],[.62,color(col,.9)],[1,color(col,.48)]]);
    path(c,g,r,[...p,...q]);
  }
  function shadow(c,x,y,rx,ry,alpha=.6){
    c.save();c.translate(x,y);c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,.05,0,0,1);
    g.addColorStop(0,'rgba(6,9,11,'+alpha+')');g.addColorStop(1,'rgba(5,7,9,0)');
    oval(c,0,0,1,1,g);c.restore();
  }
  function gearDraw(c,name,x,y,angle,length=43){
    c.save();c.translate(x,y);c.rotate(angle);
    const wood='#72543c', iron='#999792';
    if(/bow/.test(name)){
      c.beginPath();c.moveTo(-3,-length*.56);c.quadraticCurveTo(14,0,-3,length*.55);c.strokeStyle='#9d7954';c.lineWidth=3;c.stroke();
      path(c,'#afa681',.8,[-3,-length*.56,-4,length*.55]);
      if(/cross|xbow/.test(name))path(c,'#70573d',5,[-11,0,15,0]);
    }else if(/mace|club|hammer|flail/.test(name)){
      limb(c,[0,8],[0,-length*.78],3.2,wood);
      if(/club/.test(name))poly(c,material(c,-8,8,wood),[-2,-length*.49,-6,-length*.76,-5,-length,5,-length*1.02,8,-length*.81,2,-length*.49],'#382d28');
      else {
        poly(c,material(c,-7,7,iron),[-5,-length*.78,-6,-length,-1,-length*1.06,6,-length,7,-length*.78,2,-length*.73],'#494541');
        path(c,'#c6bda9',1,[-4,-length,-1,-length*1.05,4,-length]);
      }
    }else if(/axe|halberd/.test(name)){
      limb(c,[0,8],[0,-length*.92],2.5,wood);
      poly(c,material(c,-4,13,iron),[-2,-length*.95,5,-length,13,-length*1.08,11,-length*.78,6,-length*.67,1,-length*.78],'#333438');
      path(c,'#c6c2b6',1.2,[13,-length*1.05,11,-length*.78,6,-length*.67]);
    }else if(/staff|spear|javelin/.test(name)){
      limb(c,[0,25],[0,-length],2.5,wood);
      if(name==='staff'){oval(c,0,-length,2.7,3.5,'#b59e71');path(c,'#c2a477',1,[-1,21,-1,-length+3]);}
      else poly(c,material(c,-3,3,iron),[-3,-length+4,0,-length-10,3,-length+4,0,-length+7]);
    }else if(/dart|sling|stone|boulder/.test(name)){
      if(/stone|boulder/.test(name))poly(c,material(c,-9,9,iron),[-8,-12,2,-15,10,-10,8,0,-3,3,-9,-3]);
      else path(c,'#d1b9a0',1.5,[0,4,-1,-7,3,-15]);
    }else{
      const tip=-length*(/dagger/.test(name)?.52:.9);
      limb(c,[0,10],[0,-8],3,wood);
      poly(c,material(c,-3.5,3.5,'#b6b7b4',1.2),[-3.2,-7,-3,tip+10,0,tip,3,tip+10,3.2,-7],'#4c5153',.6);
      path(c,'#ddd8c5',.8,[-2,tip+9,-2,-8]);
      path(c,'#b39157',2.3,[-7,-7,7,-7]);
      oval(c,0,10,2.6,2.1,'#ba9661');
    }
    c.restore();
  }
  function wings(c,skin,accent,amount=1) {
    for(const d of [-1,1]){
      c.save();c.scale(d,1);
      poly(c,material(c,7,38*amount,skin),[7,-57,17,-86,34*amount,-91,48*amount,-69,61*amount,-51,43*amount,-62,44*amount,-43,29*amount,-53,24*amount,-34,15,-47]);
      path(c,color(accent,1.25),1.45,[8,-55,17,-85,34*amount,-90,50*amount,-66]);
      for(const [x,y] of [[42,-62],[44,-43],[29,-53],[24,-34]])path(c,color(accent,.68),1,[33*amount,-88,x*amount,y]);
      c.restore();
    }
  }
  function person(c,d,dir,pose){
    const p=d.colors||{},skin=p.main,wear=p.second||'#63564d',like=d.like||'human';
    const gear=d.gear||[], arm=pose.arm||0, stride=pose.walk||0;
    const small=/kobold|goblin|halfling/.test(like), broad=/ogre|giant|troll|bugbear|dwarf|iron/.test(like);
    const bones=/skeleton/.test(like), beast=/gnoll|kobold|wolf/.test(like), robe=gear.some(k=>/robe|cloak|rags/.test(k));
    const metal=gear.some(k=>/chain|plate|scale|iron armor/.test(k))||like==='iron';
    const cape=robe||gear.includes('fur');
    const back=dir===2, side=dir===1||dir===3;
    const h=small?9:7.8, shoulder=broad?20:small?12.5:15, foot=(broad?10:7), brow=pose.look||0;
    const main=gear.find(k=>/sword|axe|mace|club|staff|hammer|spear|bow|dagger|dart|sling|flail|boulder|stone/.test(k));
    const guard=gear.find(k=>/shield|pan lid/.test(k));
    const head=gear.find(k=>/crown|helmet|hood|hat/.test(k));
    const winged=gear.some(k=>k.includes('wings'))||like==='gargoyle';
    const baseX=pose.lean||0;
    const leanX=baseX*6+arm*1.4;
    const waist=side?shoulder*.55:shoulder*.72;
    const step=stride*10;
    if(winged)wings(c,wear,skin,pose.fold?.63:.79);
    const boot='#554338';
    if(cape)poly(c,material(c,-shoulder,shoulder,wear),[-shoulder*.86,-69,shoulder*.84,-70,shoulder*1.16,-20,waist*.72,-12,-waist*.88,-20,-shoulder*.93,-16],'#211e22',.9);
    for(const k of [1,-1]){
      const ex=foot*k+k*step+baseX*2, ey=-2-Math.max(0,k*step*.2);
      const knee=[k*foot*.9+leanX*.7+k*step*.65,-22+k*step*.16];
      const top=[waist*.6*k+leanX*.35,-41];
      limb(c,top,knee,bones?3.3:broad?10:7,bones?'#c5bca2':wear);
      limb(c,knee,[ex,ey-2],bones?2.9:broad?8:6,bones?'#d4c9ad':boot);
      if(bones){
        oval(c,...knee,2.4,2.8,'#c8bd9f');
        path(c,'#ebdfc2',.8,[ex-2,ey-2,knee[0]-2,knee[1]]);
      }
      oval(c,ex+(dir===1?2:dir===3?-2:k*1.6),ey,foot*.57,2.5,material(c,ex-4,ex+7,bones?'#c9ba9e':boot));
    }
    if(robe&&!bones) {
      poly(c,material(c,-waist*1.7,waist*1.7,wear),[-waist+leanX,-45,waist+leanX,-45,waist+3,-26,waist*1.22,-10,2,-13,-waist*1.19,-8,-waist*1.5,-15],'#32282b',.8);
      for(let i=-2;i<=2;i++)path(c,color(wear,i%2?.57:1.15),.85,[i*waist*.38+leanX,-41,i*waist*.46,-12+Math.abs(i)]);
    }
    if(bones){
      limb(c,[leanX,-39],[leanX*.85,-73],3.4,'#c5baa3');
      for(let i=0;i<6;i++){
        const y=-69+i*3;
        c.beginPath();c.moveTo(-waist+leanX+Math.abs(i-2),y);
        c.quadraticCurveTo(leanX,y+8,waist+leanX-Math.abs(i-2),y);
        c.strokeStyle=material(c,-waist+leanX,waist+leanX,'#c9bfa8');c.lineWidth=2.7;c.stroke();
      }
      poly(c,material(c,-waist,waist,'#c9bfa8'),[-waist,-39,waist,-39,waist*.65,-33,-waist*.63,-33]);
    }else{
      poly(c,material(c,-shoulder+leanX,shoulder+leanX,metal?'#8e8c88':wear),
        [leanX-shoulder,-70,leanX-7,-75,leanX+7,-75,leanX+shoulder,-70,leanX+waist,-50,leanX+waist*.91,-41,leanX-waist*.98,-41,leanX-waist,-53],'#252126',1);
      c.save();c.globalAlpha=.38;
      for(let k=0;k<6;k++){
        const y=-67+k*4.2;
        if(metal){
          for(let i=-2;i<=2;i++){
            c.strokeStyle=i%2?'#24282a':'#d4c7ac';c.lineWidth=.62;c.beginPath();
            c.arc(leanX+i*waist*.37+(k%2)*1.1,y,1.75,.1,Math.PI*1.75);c.stroke();
          }
        }else{
          path(c,color(wear,.48),.64,[-waist*.9+leanX,y,-3+leanX,y+1,waist*.91+leanX,y+.6]);
        }
      }
      c.restore();
      if(!back) path(c,'#46362d',2.7,[leanX-shoulder*.8,-70,leanX+waist*.66,-45]);
      path(c,'#4b382d',3.8,[-waist+leanX,-44,waist+leanX,-45]);
      if(!back){oval(c,leanX+1,-44.6,3.2,2.5,'#b49466');oval(c,leanX+1,-44.6,1.6,1.25,'#392f2a');}
    }
    const arms=[[-1,-arm*.72],[1,arm]];
    if(side&&dir===1)arms.reverse();
    for(const [sideX,swing] of arms){
      const top=[leanX+sideX*shoulder*.91,-68], elbow=[leanX+sideX*(shoulder+2)+swing*9,-54-swing*5];
      const hand=[leanX+sideX*(shoulder+6)+swing*13,-42-swing*22];
      const radius=broad?9:small?5.6:6.8;
      limb(c,top,elbow,bones?2.7:radius,bones?'#d9ceb5':metal?'#83807a':wear);
      limb(c,elbow,hand,bones?2.5:radius*.77,bones?'#d1c5ad':skin);
      oval(c,...hand,radius*.53,radius*.46,material(c,hand[0]-5,hand[0]+5,skin));
      if(sideX===1&&main)gearDraw(c,main,...hand,main.includes('bow')?.25:.95+swing*1.16,broad?52:41);
      if(sideX===-1&&guard){
        const [x,y]=elbow;
        if(/lid/.test(guard)){
          oval(c,x,y,9,11,material(c,x-9,x+9,'#a38462'),.13);
          oval(c,x,y,2,2,'#d3b07a');
        }else{
          poly(c,material(c,x-8,x+8,'#8e826a'),[x-8,y-9,x,y-12,x+8,y-8,x+7,y+3,x,y+11,x-6,y+5],'#2c2825',1.5);
          poly(c,material(c,x-7,x+8,wear),[x-6,y-7,x+1,y-9,x+6,y-6,x+5,y+2,x,y+8,x-4,y+4]);
          path(c,'#ba9e71',1.2,[x-1,y-7,x-1,y+6]);
        }
      }
    }
    const hx=leanX+(side?(dir===1?4:-4):brow*2), hy=-84-(pose.raise||0)*3;
    limb(c,[leanX,-76],[hx,hy+4],bones?3.2:7,bones?'#c1b79e':skin);
    if(head==='hood')poly(c,material(c,hx-h-3,hx+h+3,wear),[hx-h-3,hy+8,hx-h-2,hy-4,hx,hy-h-4,hx+h+2,hy-5,hx+h+3,hy+9,hx+5,hy+12,hx-6,hy+11]);
    if(gear.some(k=>/horn/.test(k))||like==='gargoyle') for(const a of [-1,1]){
      poly(c,material(c,hx-11,hx+11,'#b7a183'),[hx+a*4,hy-5,hx+a*9,hy-12,hx+a*12,hy-17,hx+a*11,hy-6,hx+a*7,hy-1]);
    }
    oval(c,hx,hy,h*(side?.88:1),bones?8.3:9.1,material(c,hx-h,hx+h,bones?'#d7cbb0':skin));
    if(small||like==='elf'||beast) for(const a of [-1,1]){
      poly(c,material(c,hx-h-5,hx+h+5,skin),[hx+a*h*.7,hy-2,hx+a*(h+5),hy-7,hx+a*(h+1),hy+4,hx+a*h*.8,hy+6]);
    }
    if(!back){
      if(beast)oval(c,hx+(side?(dir===1?3:-3):1),hy+3,h*.72,4.5,material(c,hx-h,hx+h,skin));
      const nose=hx+(side?(dir===1?3:-3):1);
      path(c,color(skin,.49),1.3,[nose,hy-2,nose+.6,hy+2,nose-1,hy+3]);
      for(const x of side?[nose]:[hx-3.4,hx+3.7]){
        oval(c,x,hy-1.7,bones?2.4:1.9,bones?1.9:1,'#2d2428',x<hx?.19:-.19);
        if(!bones)oval(c,x+.26,hy-1.72,.65,.44,like==='kobold'?'#e2ba72':'#e5d2a0');
      }
      if(bones){
        path(c,'#685f56',1.9,[hx-3.8,hy+5.2,hx+3.9,hy+5.5]);
        for(let i=-3;i<=3;i+=2)path(c,'#9f907b',.75,[hx+i,hy+4.7,hx+i,hy+7.6]);
      } else {
        path(c,color(skin,.5),1,[hx-2,hy+5.4,hx+2.8,hy+5]);
        if(like==='dwarf')poly(c,material(c,hx-7,hx+8,'#7a5541'),[hx-6,hy+4,hx+7,hy+4,hx+4,hy+11,hx+1,hy+15,hx-5,hy+11]);
        if(gear.includes('tusks')||like==='orc'||like==='troll')for(const k of [-1,1])poly(c,'#d2c5a1',[hx+k*3,hy+6,hx+k*5,hy+4,hx+k*4,hy+8]);
      }
    }
    const rng=Dice.seed((d.marks||[]).join('').length*532+Math.round((d.tall||5)*170));
    if(!head&&!bones) {
      c.beginPath();c.ellipse(hx,hy-2,h*1.03,8.2,0,Math.PI,Math.PI*2);c.fillStyle=material(c,hx-h,hx+h,like==='elf'?'#b4a495':'#60493c');c.fill();
      for(let i=0;i<7;i++){const x=hx+(rng()-.5)*13;path(c,'#9b806759',.55,[x,hy-7,x+1,hy-4]);}
    }
    if(head&&head!=='hood'){
      const brass=head.includes('kettle'), crown=head.includes('crown');
      const alloy=brass?'#ad8659':'#98968c';
      if(brass){
        poly(c,material(c,hx-11,hx+12,alloy,1.2),[hx-10,hy-2,hx-9,hy-12,hx-5,hy-15,hx+3,hy-14,hx+7,hy-11,hx+9,hy-3],'#3a2f26');
        path(c,'#d5ad72',1.5,[hx-12,hy-2,hx+10,hy-3,hx+13,hy-5]);oval(c,hx-3,hy-10,2.3,1.4,'#604d3b');
      }else if(crown){
        poly(c,material(c,hx-9,hx+9,alloy),[hx-8,hy-5,hx-9,hy-13,hx-4,hy-9,hx,hy-15,hx+4,hy-9,hx+8,hy-14,hx+7,hy-5]);
      }else{
        oval(c,hx,hy-5,h+1,5,material(c,hx-h,hx+h,alloy,1.15));path(c,'#c4b79f',1.3,[hx-h,hy-4,hx+h,hy-4]);
      }
    }
    if(d.marks?.some(k=>/scar|broken/.test(k))&&!back)path(c,'#6e5148',.75,[hx+5,hy-4,hx+3,hy,hx+5,hy+4]);
  }
  function animal(c,d,dir,pose){
    const skin=d.colors?.main, shade=d.colors?.second||'#655445', like=d.like||'beast';
    const rat=like==='rat', stock=/boar|bear|mammoth/.test(like), cat=/cat|lynx/.test(like), f=dir===3?-1:1;
    const s=pose.walk||0;
    c.save();c.scale(f,1);
    if(rat||!stock){
      c.beginPath();c.moveTo(-34,-40);c.bezierCurveTo(-59,-38,-57,-20,-65,-12);c.quadraticCurveTo(-71,-6,-75,-9);
      c.strokeStyle=rat?material(c,-75,-34,shade):color(skin,.82);c.lineWidth=rat?3.1:7;c.stroke();
    }
    for(const [x,k,a] of [[-29,1,1],[25,-1,1],[-25,-1,.8],[32,1,.8]]) {
      const u=x+k*s*10;
      limb(c,[x,-51],[u-k*7,-25],(stock?13:9)*a,color(skin,a));
      limb(c,[u-k*7,-25],[u,-4],(stock?7.7:5.5)*a,color(shade,a));
      oval(c,u+2,-2,stock?8:6,2.8,color(shade,a*.66));
    }
    oval(c,-4,-53,stock?43:37,stock?26:18,linear(c,0,-79,0,-30,[[0,color(skin,1.25)],[.38,color(skin,.9)],[1,color(skin,.43)]]),-.08);
    const top=stock?-70:rat?-58:-77, muzzle=rat?17:stock?15:13, headX=(rat?39:42)+pose.arm*4;
    const fur=Dice.seed(Math.round(d.tall*720)+(rat?14:5));
    for(let i=0;i<90;i++){
      const x=(fur()-.5)*80,y=-53+(fur()-.5)*(stock?47:32);
      if((x/42)**2+((y+53)/(stock?23:17))**2>1)continue;
      path(c,i%3?color(skin,.99):color(shade,.83),.48,[x,y,x-2.8-fur()*4,y+1+fur()*2]);
    }
    oval(c,headX-9,top+12,15,stock?20:16,material(c,headX-21,headX+6,skin),.25);
    oval(c,headX,top+1,stock?17:14,stock?17:13,material(c,headX-15,headX+18,skin));
    oval(c,headX+12,top+7,muzzle,6.7,material(c,headX,headX+29,shade),.18);
    oval(c,headX+muzzle+10,top+7,3.2,3,'#29252a');
    for(const x of [headX-7,headX+5]) {
      if(rat||stock)oval(c,x,top-10,5.6,7.8,material(c,x-6,x+6,rat?shade:skin),-.4);
      else poly(c,material(c,x-6,x+6,skin),[x-5,top-6,x-4,top-(cat?18:26),x+5,top-11,x+5,top-5]);
    }
    oval(c,headX+5,top-.5,2.45,1.55,like==='hellhound'?'#e2a366':'#bda782');
    oval(c,headX+6,top-.5,.68,1,'#241b20');
    if(rat)for(let i=0;i<5;i++)path(c,'#c5b6a3',.55,[headX+18,top+9,headX+31+i*2,top+5+i*2]);
    if(/boar|mammoth/.test(like))poly(c,'#d5c7a6',[headX+7,top+12,headX+20,top+14,headX+25,top+4,headX+24,top+16,headX+14,top+19]);
    c.restore();
  }
  function manyLegs(c,d,pose,shape){
    const skin=d.colors?.main, shade=d.colors?.second||'#704a39';
    const spider=shape==='spider', long=shape==='centipede', wide=spider?57:long?69:45;
    const count=long?10:spider?4:3;
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      for(let i=0;i<count;i++){
        const q=(i-(count-1)/2)/(count-1), sx=long?q*104:Math.abs(q*40), kneex=long?sx+side*10:28+Math.abs(q)*24;
        const kneey=(long?-54:-77)+Math.abs(q)*23+Math.sin(i+side)*4;
        const ex=long?kneex+side*7:wide+q*23, ey=-2-(i%2?(pose.walk||0)*5:0);
        limb(c,[sx,-35+Math.abs(q)*15],[kneex,kneey],spider?6.1:long?3.3:5.5,skin);
        limb(c,[kneex,kneey],[ex,ey],spider?3.8:3.1,shade);
      }
      c.restore();
    }
    if(long){
      for(let i=0;i<10;i++)oval(c,i*12-55,-43-Math.sin(i*.35)*16,12,21-i*.84,material(c,i*12-67,i*12-44,i%2?skin:shade),-.1);
    }else{
      oval(c,0,-46,spider?29:37,spider?39:40,material(c,-38,39,skin,1.08),-.06);
      for(let i=-2;i<=2;i++)path(c,color(shade,.76),1.5,[i*7,-78,i*12,-54,i*7,-26]);
      if(!spider)path(c,color(shade,1.7),2.2,[0,-85,1,-40,-1,-19]);
    }
    oval(c,spider?6:long?56:4,-28,spider?19:16,19,material(c,-18,22,shade));
    for(let i=-2;i<=2;i++)oval(c,i*5+(long?55:7),-28+Math.abs(i)*2,1.7,1.8,'#d5aa79');
    for(const side of [-1,1])poly(c,color(shade,1.34),[side*7,-17,side*20,-12,side*16,-5,side*14,-13]);
  }
  function odd(c,d,dir,pose){
    const skin=d.colors?.main, shade=d.colors?.second||'#66595a',shape=d.shape;
    if(shape==='serpent'||shape==='worm'||shape==='hydra'||shape==='dragon'){
      const f=dir===3?-1:1;c.save();c.scale(f,1);
      const dragon=shape==='dragon';
      if(dragon)wings(c,skin,shade,pose.fold?.73:1.25);
      c.beginPath();c.moveTo(-65,-4);c.bezierCurveTo(-22,4,-58,-38,-22,-24);
      c.bezierCurveTo(24,1,51,-15,38,-44);c.quadraticCurveTo(21,-77,48,-79);
      c.strokeStyle=linear(c,-39,-93,44,-10,[[0,color(shade,.7)],[.45,color(skin,1.25)],[1,color(skin,.58)]]);
      c.lineWidth=dragon?17:shape==='worm'?24:14;c.lineCap='round';c.stroke();
      if(dragon){
        oval(c,-6,-32,32,15,material(c,-35,24,skin));
        for(const k of [-1,1]){
          limb(c,[k*20,-31],[k*23+10,-16],10,skin);limb(c,[k*23+10,-16],[k*28+13,-4],6,shade);
        }
      }
      const heads=shape==='hydra'?3:1;
      for(let i=0;i<heads;i++){
        const x=41-i*21,y=-79-i*5;
        if(i)limb(c,[14,-27],[x,y+1],11,skin);
        oval(c,x+2,y,dragon?16:12,dragon?9:7,material(c,x-13,x+13,skin),.15);
        oval(c,x+5,y-2,2.6,1.5,'#d6b873');
        path(c,color(shade,.48),1.7,[x-3,y+3,x+13,y+3]);
        if(dragon)poly(c,color(shade,1.45),[x-9,y-4,x-21,y-18,x-6,y-12,x-4,y-3]);
      }
      c.restore();
    }else if(shape==='bird'){
      wings(c,skin,shade,1+pose.arm*.25);
      oval(c,0,-47,17,25,material(c,-17,17,skin));
      oval(c,5,-72,10,11,material(c,-6,16,skin));
      poly(c,color(shade,1.28),[10,-75,23,-71,13,-67]);oval(c,10,-74.5,1.5,1,'#d5ab76');
      for(const x of [-5,7]){limb(c,[x,-34],[x-2,-10],2,shade);path(c,color(shade,1.26),1.9,[x-2,-10,x+4,-6,x+6,-8]);}
    }else if(shape==='cube'){
      const fill=material(c,-35,37,skin);
      poly(c,fill,[-34,-15,-34,-75,7,-92,41,-72,41,-14,2,-4]);
      poly(c,color(skin,1.3),[-34,-75,7,-92,41,-72,1,-56]);
      poly(c,color(shade,.91),[1,-56,41,-72,41,-14,1,-4]);
      for(const [x,y,r] of [[12,-39,4],[-17,-59,3],[-5,-35,1],[25,-53,2],[16,-64,2]])oval(c,x,y,r,r*1.3,'#d0d1a66b');
    }else if(shape==='plant'){
      for(let i=-2;i<=2;i++){
        limb(c,[i*6,-5],[i*13,-47-Math.abs(i)*6],8,shade);
        oval(c,i*13,-54-Math.abs(i)*5,14,7,material(c,i*13-17,i*13+16,skin));
      }
      limb(c,[3,-5],[-4,-76],14,shade);
      oval(c,-4,-76,31,19,material(c,-32,24,skin),-.1);
      const r=Dice.seed(800);
      for(let i=0;i<35;i++){const x=(r()-.5)*49,y=-81+(r()-.5)*14;oval(c,x,y,1+r()*1.5,1,'#d0bc9180');}
    }else if(shape==='elemental'){
      for(const k of [-1,1]){
        limb(c,[k*14,-63],[k*32,-48],17,shade);limb(c,[k*32,-48],[k*29,-26],15,skin);
      }
      for(let i=0;i<25;i++){
        const x=Math.sin(i*9)*Math.min(28,10+i*.75),y=-88+i*3.3,r=7+i%5*2.5;
        poly(c,material(c,x-r,x+r,i%3?skin:shade),[x-r,y,x-r*.6,y-r*.8,x+r*.46,y-r,x+r,y-r*.25,x+r*.7,y+r*.8,x-r*.35,y+r]);
      }
      oval(c,-4,-73,2,1.1,'#f9cf96');oval(c,6,-74,2,1,'#f9cf96');
    }else if(shape==='orb'){
      for(let i=0;i<8;i++){
        const theta=i*TAU/8,x=Math.cos(theta)*39,y=-54+Math.sin(theta)*37;
        limb(c,[x*.49,-54+(y+54)*.5],[x,y],3.7,shade);oval(c,x,y,3.5,4,'#bb9975');
      }
      oval(c,0,-54,28,28,material(c,-28,28,skin));oval(c,4,-55,12,7,'#cbbc99');oval(c,6,-55,4,6,'#3c2b31');
    }else{
      oval(c,0,-27,44,26,material(c,-43,43,skin));
      oval(c,-6,-48,29,33,material(c,-34,28,skin));
      for(let i=0;i<12;i++)oval(c,Math.cos(i*21)*22,-17-i*5,3+i%4,2,color(shade,1.25));
    }
  }
  function drawFig(c,d,x,y,height,opt={}){
    if(!d||height<=0)return;
    const dir=opt.dir||0, pose=opt.pose||{}, hover=(d.hover||0)/(d.tall||6)*height;
    if(opt.shadow!==false) shadow(c,x,y+height*.015,height*(d.shape==='humanoid'?.36:.68),Math.max(1,height*.09),d.hover?.42:.67);
    c.save();c.translate(x,y-hover);c.scale(height/100,height/100);
    if(opt.dead){c.rotate(-Math.PI*.48);c.scale(.83,.55);}
    else if(opt.down){c.rotate(-Math.PI*.36);c.scale(.71,.62);}
    if(dir===3&&d.shape==='humanoid')c.scale(-1,1);
    if(d.shape==='humanoid')person(c,d,dir,pose);
    else if(d.shape==='quadruped')animal(c,d,dir,pose);
    else if(['centipede','spider','insect'].includes(d.shape))manyLegs(c,d,pose,d.shape);
    else odd(c,d,dir,pose);
    c.restore();
  }
  function figForChar(hero){
    const eq=hero.eq||{}, gear=[];
    const melee=EF.item(eq.melee), armor=EF.item(eq.armor), shield=EF.item(eq.shield);
    if(melee)gear.push(melee.base||melee.name);
    if(armor)gear.push(armor.base==='chain'?'chain':armor.light?'leather':'plate');
    if(shield)gear.push('shield');
    if(hero.cls==='M')gear.push('hood','robe');
    if(hero.cls==='T')gear.push('hood','cloak');
    if(hero.cls==='P')gear.push('iron helmet');
    return {shape:'humanoid',like:hero.race,tall:{human:5.9,dwarf:4.8,elf:5.7,gnome:3.9,halfling:3.6,halfelf:5.8}[hero.race]||5.9,
      colors:{main:hero.look?.skin||'#c69d80',second:hero.color},gear,marks:Array.isArray(hero.look?.marks)?hero.look.marks.filter(mark=>typeof mark==='string'):[]};
  }
  function texture(d,dir=0){
    let variants=cache.get(d);
    if(!variants){variants=[];cache.set(d,variants);}
    if(variants[dir])return variants[dir];
    const hover=(d.hover||0)/(d.tall||6)*205;
    const canvas=document.createElement('canvas');canvas.width=420;canvas.height=Math.ceil(277+hover);
    const c=canvas.getContext('2d');
    drawFig(c,d,210,245+hover,205,{dir,shadow:false});
    return variants[dir]={canvas,base:245+hover,size:205,center:210};
  }
  function portrait(cOrHero,monster=false,large=false){
    const canvas=document.createElement('canvas');canvas.width=large?228:120;canvas.height=large?264:136;
    canvas.className='portrait';
    canvas.setAttribute('aria-hidden','true');
    const c=canvas.getContext('2d'), w=canvas.width,h=canvas.height, d=monster?(cOrHero.fig||cOrHero):figForChar(cOrHero);
    const bg=c.createRadialGradient(w*.46,h*.28,1,w*.52,h*.49,h*.72);
    bg.addColorStop(0,color(d.colors?.second||d.colors?.main,.7));bg.addColorStop(.63,'#27242a');bg.addColorStop(1,'#100f15');
    c.fillStyle=bg;c.fillRect(0,0,w,h);
    const r=Dice.seed(w*89+Math.round(d.tall*100));
    for(let i=0;i<w*h/12;i++){
      c.fillStyle=i%3?'rgba(230,199,151,.057)':'rgba(0,0,0,.12)';c.fillRect(r()*w,r()*h,1+r()*1.5,1);
    }
    c.strokeStyle='#b2935b44';c.lineWidth=1;c.beginPath();c.ellipse(w*.5,h*.46,w*.37,h*.35,0,0,TAU);c.stroke();
    const personlike=d.shape==='humanoid';
    drawFig(c,d,w*.5,h*(personlike?1.59:.92),h*(personlike?1.42:.63),{dir:personlike?0:1,shadow:!personlike,pose:{arm:-.16,look:-.19,fold:true}});
    const fade=c.createLinearGradient(0,h*.74,0,h);fade.addColorStop(0,'#14121700');fade.addColorStop(1,'#100e1499');
    c.fillStyle=fade;c.fillRect(0,0,w,h);
    return canvas;
  }
  return {drawFig,figForChar,portrait,texture,shadow,gearDraw,color,poly,path,oval,linear};
})();
