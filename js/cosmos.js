// Perspective projection onto a canvas. World Y is altitude, positive Z faces the camera.
const Space = (() => {
  const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d');
  const sky=document.createElement('canvas');
  const tau=Math.PI*2;
  let width,height,cx,cy,scale,mode,index,world,state,prev,started,frame=0,last=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const stars=Array.from({length:550},()=>[Math.random(),Math.random(),Math.random()]);
  const point=n=>[n%5-2,Math.floor(n/5)-2];
  function project(x,y,z){
    const angle=mode==='home'?-.33:0;
    const depth=z*Math.cos(angle)-x*Math.sin(angle);
    x=x*Math.cos(angle)+z*Math.sin(angle);
    z=depth;
    const zoom=scale*12/(12-.66*z-.75*y);
    return [cx+x*zoom,cy+(.75*z-.66*y)*zoom,zoom];
  }
  function oval(x,y,w,h,fill){
    ctx.beginPath();
    ctx.ellipse(x,y,w,h,0,0,tau);
    ctx.fillStyle=fill;
    ctx.fill();
  }
  function halo(x,y,r,color){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color+'aa');
    g.addColorStop(1,color+'00');
    oval(x,y,r,r,g);
  }
  function polygon(points,color){
    ctx.beginPath();
    for(const p of points)ctx.lineTo(p[0],p[1]);
    ctx.closePath();
    ctx.fillStyle=color;
    ctx.fill();
  }
  function box(x,y,z,w,h,d,top,front,side){
    const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
    const vertices=[[a,c],[b,c],[b,e],[a,e]];
    const roof=vertices.map(([u,v])=>project(u,y+h,v));
    const base=vertices.map(([u,v])=>project(u,y,v));
    const edge=x>0?3:1, end=(edge+1)%4;
    if(Math.abs(x)>w/2)polygon([roof[edge],roof[end],base[end],base[edge]],side);
    polygon([roof[2],roof[3],base[3],base[2]],front);
    polygon(roof,top);
  }
  function planet(x,y,r,i){
    const w=Planets.worlds[i];
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(-.27);
    halo(0,0,r*1.55,w.base);
    function rings(first){
      for(const [size,weight] of [[1.69,.012],[1.56,.062],[1.44,.018]]){
        ctx.beginPath();
        ctx.ellipse(0,0,r*size,r*.27,0,first?Math.PI:0,first?tau:Math.PI);
        ctx.strokeStyle='#ffe6c7a8';
        ctx.lineWidth=Math.max(.6,r*weight);
        ctx.stroke();
      }
    }
    if(i%3===0)rings(true);
    ctx.save();
    oval(0,0,r,r,w.base);
    ctx.clip();
    for(let j=0;j<38;j++){
      const v=r*(j/19-1);
      oval(Math.sin(i+j)*r*.55,v,r*1.55,r*(.02+.062*Math.sin(j*5)**2),j%3?w.light+'44':'#13133744');
    }
    const shade=ctx.createRadialGradient(-r*.48,-r*.62,0,0,0,r*1.13);
    for(const [n,c] of [[0,'#fff1bf'],[.32,w.light+'bb'],[.66,w.sky+'44'],[.93,'#050622d9'],[1,w.light]])shade.addColorStop(n,c);
    oval(0,0,r,r,shade);
    ctx.restore();
    if(i%3===0)rings(false);
    ctx.restore();
  }
  function backdrop(){
    const g=ctx.createLinearGradient(0,0,0,height);
    g.addColorStop(0,'#04091e');
    g.addColorStop(.46,world.sky);
    g.addColorStop(.66,world.base);
    g.addColorStop(1,'#060a1c');
    ctx.fillStyle=g;
    ctx.fillRect(0,0,width,height);
    for(const [a,b,c] of stars){
      ctx.globalAlpha=.24+c*.7;
      oval(a*width,b*height,c*1.35,c*1.35,'white');
    }
    ctx.globalAlpha=1;
    if(mode==='end'||mode==='map')return;
    const home=mode==='home', small=width<700;
    const r=Math.min(width*(home?.2:.106),height*(home?.235:.125));
    const x=width*(home?.76:.83), y=height*(home?(small?.58:.32):.26);
    planet(x,y,r,home?0:index);
    planet(width*.55,height*.2,r*.19,(index+2)%7);
    for(let layer=0;layer<4;layer++){
      const ridge=[[0,height]];
      for(let u=0;u<=width+20;u+=20){
        const k=u/width;
        const rise=Math.abs(k-.5)*.35;
        ridge.push([u,height*(.66+.055*layer-rise-.067*Math.sin(14*k+layer*4)-Math.random()*.06)]);
      }
      polygon([...ridge,[width,height]], [world.light+'55',world.base,world.sky,'#080d22'][layer]);
    }
    if(home){
      const shade=ctx.createLinearGradient(0,0,small?0:width*.75,small?height*.7:0);
      shade.addColorStop(0,'#05091df5');
      shade.addColorStop(1,'#05091d00');
      ctx.fillStyle=shade;
      ctx.fillRect(0,0,width,height);
    }
  }
  function astronaut(x,y,z,t,walk){
    const step=walk?.09*Math.sin(t*26):0;
    const [u,v,k]=project(x,0,z);
    oval(u,v,k*.33,k*.18,'#07112688');
    for(const s of [-1,1]){
      box(x+s*.115,y,z+s*step,.185,.22,.25,'#e3eeff','#7789a4','#365078');
      box(x+s*.115,y,z+.04+s*step,.2,.09,.29,'#516d94','#112444','#112444');
    }
    box(x,y+.19,z,.46,.39,.34,'#fff','#f4f5ed','#8a9cbe');
    for(const s of [-1,1])box(x+s*.275,y+.23-s*step,z,.115,.27,.23,'#ffbd65','#f46235','#762e21');
    box(x,y+.52,z,.55,.45,.48,'#fff','#e5edff','#9baed4');
    box(x,y+.61,z+.235,.49,.265,.065,'#67849d','#081939','#101938');
    box(x-.07,y+.79,z+.27,.26,.034,.01,'#a9ffff','#a9ffff','#fff');
    box(x,y+.43,z+.175,.23,.065,.02,'#1c384c','#1699b8','#002e5a');
  }
  function label(x,y,z,value,color){
    const [a,b,k]=project(x,y,z);
    ctx.font='bold '+Math.max(13,k*.29)+'px system-ui';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.lineWidth=3;
    ctx.strokeStyle='#0a1129';
    ctx.strokeText(value,a,b);
    ctx.fillStyle=color;
    ctx.fillText(value,a,b);
  }
  function gate(x,z,active,t){
    const color=active?'#7dffcf':'#fc7864';
    const [a,b,k]=project(x,.57,z);
    halo(a,b,k*.83,color);
    for(const side of [-1,1]){
      box(x+side*.39,0,z,.17,1.08,.32,'#cfdeed','#435177','#162347');
      box(x+side*.39,.08,z+.17,.052,.95,.01,color,color,color);
    }
    box(x,1.07,z,.96,.15,.35,'#d2d9ff','#566590','#1d2b48');
    label(x,1.47,z,active?'EXIT':'LOCKED',color);
    if(active)for(let j=0;j<6;j++){
      const p=project(x,.14+((j*.16+t*.38)%.85),z);
      oval(p[0],p[1],k*.32,1.4,color);
    }
  }
  function jewel(x,z,t){
    const y=.44+Math.sin(t*3+x)*.055;
    const [a,b,k]=project(x,y,z);
    halo(a,b,k*.49,'#ffc739');
    for(let i=0;i<5;i++){
      const angle=t+i*tau/5;
      if(Math.sin(angle+.63)<0)continue;
      const edge=[angle,angle+tau/5].map(v=>project(x+.2*Math.cos(v),y,z+.2*Math.sin(v)));
      polygon([...edge,project(x,y+.34,z)],i%2?'#ffffcf':'#ffd95a');
      polygon([...edge,project(x,y-.31,z)],i%2?'#ff9636':'#ffca4c');
    }
  }
  function sea(t,lava) {
    // A shared mesh keeps the waves continuous along tile edges.
    const rows=[];
    for(let j=0;j<=18;j++){
      const row=[];
      for(let i=0;i<=32;i++){
        const x=(i-16)*.64,z=(j-10)*.55;
        const swell=Math.sin(2*x+t)*.075+Math.cos(3*z+t*.8)*.08;
        row.push(project(x,-.64+swell,z));
      }
      rows.push(row);
    }
    const shades=lava?['#69182c','#a92120','#cf3620','#f55717','#ff972e','#ffda54']:
      ['#06234c','#063663','#044d76','#0b7094','#129ba2','#63e1da'];
    for(let j=1;j<rows.length;j++){
      for(let i=1;i<rows[j].length;i++){
        const phase=Math.sin(i*.72+t*.74)+Math.cos(j*1.2-i*.46+t);
        const color=shades[Math.min(5,Math.floor((phase+2)*1.5))];
        const a=rows[j-1][i-1], b=rows[j-1][i], c=rows[j][i], d=rows[j][i-1];
        polygon([a,b,c,d],color);
        ctx.strokeStyle=color;
        ctx.lineWidth=1;
        ctx.stroke();
        if(phase>1.1)polygon([a,b,c],lava?'#ffdb5877':'#92fafa44');
      }
    }
  }
  function stage(t,ms){
    const lava=index===2, water=index===1;
    if(water||lava){
      sea(t,lava);
      for(let n=0;n<45;n++){
        const x=width*((stars[n][0]+.02*t)%1);
        const y=height*(.36+stars[n][1]*.5);
        oval(x,y,stars[n][2]*17,1.2,lava?'#ff9d59aa':'#68ffff88');
      }
    }
    const f=reduced.matches||prev===state?1:Math.min(1,(ms-started)/210);
    const [fromX,fromZ]=point(prev.pos),[toX,toZ]=point(state.pos);
    const warp=index===5 && Math.abs(fromX-toX)+Math.abs(fromZ-toZ)>1;
    const mix=warp?1:f*f*(3-2*f);
    const x0=fromX+(toX-fromX)*mix, z0=fromZ+(toZ-fromZ)*mix;
    const tiles=world.tiles;

    for(let n=0;n<25;n++){
      const tile=tiles[n], [x,z]=point(n);
      const bridge=tile==='A'||tile==='B';
      if(tile==='~'||(state.fallen & (1<<n)))continue;
      if(bridge && !(state.mask & (tile==='A'?1:2))){
        label(x,0,z,tile,'#8defff');
        continue;
      }
      const top=bridge?'#79ffee':index===3?'#73b9dd':world.base;
      box(x,-.58,z,.978,.58,.978,top,world.sky,'#101a35');
      box(x,.002,z,.89,.009,.89,world.light+'42',world.base,world.base);
      if(tile==='#' && index===4){
        box(x,0,z,.26,.58,.25,'#976548','#632e24','#462325');
        box(x,.43,z,.78,.48,.78,'#ccff7c','#3eaf59','#22644b');
        box(x,.91,z,.48,.21,.48,'#a8eb57','#309949','#184839');
      } else if(tile==='#'){
        box(x,0,z,.82,.49,.81,world.light,world.sky,'#121833');
        box(x-.05,.49,z,.58,.19,.62,world.light,world.base,world.sky);
      }
      if(tile==='E')gate(x,z,Planets.complete(index,state),t);
      if(tile==='*' && !(state.mask & (1<<(tiles.slice(0,n).split('*').length-1))))jewel(x,z,t);
      if('123abPQO'.includes(tile)){
        const [a,b,k]=project(x,.05,z);
        const on=index===0?state.mask>=Number(tile):index===1?state.mask&(tile==='a'?1:2):index===6?state.mask&(1<<(Number(tile)-1)):false;
        const color=on?'#81ffd3':tile==='P'?'#ff8adc':tile==='Q'?'#70edff':'#ffd27b';
        oval(a,b,k*.38,k*.255,color);
        oval(a,b,k*.31,k*.21,on?'#168c72':'#101832');
        label(x,.23,z,tile==='O'?'◎':on?'✓':tile.toUpperCase(),color);
      }
      if(state.box===n){
        box(x,.02,z,.65,.62,.65,'#ffdc8a','#ce7029','#934420');
        box(x,.03,z,.12,.62,.67,'#fff0b6','#ffcd60','#af5728');
      }
    }
    astronaut(x0,.02+(index===3?0:.19*Math.sin(f*Math.PI)),z0,t,f<1);
  }
  let eye=false, heading=0, oldHeading=0, turning=0, areaRect;
  function cockpit(t,ms){
    const a=areaRect;
    const ease=v=>{v=Math.min(1,Math.max(0,v));return reduced.matches?1:v*v*(3-2*v);};
    const yaw=(oldHeading+(heading-oldHeading)*ease((ms-turning)/215))*tau/4;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const [px,pz]=point(prev.pos),[tx,tz]=point(state.pos);
    const u=index===5&&Math.abs(px-tx)+Math.abs(pz-tz)>1?1:ease((ms-started)/235);
    const X=px+(tx-px)*u,Z=pz+(tz-pz)*u;
    const horizon=a.top+a.height*.32+Math.sin(u*Math.PI)*5;
    const lens=Math.min(a.width*.65,a.height*.87);
    const cam=([x,y,z])=>[(x-X)*c+(z-Z)*s,.54-y,(x-X)*s-(z-Z)*c];
    const screen=([x,y,d])=>[cx+lens*x/d,horizon+lens*y/d];
    function face(vertices,color){
      const p=vertices.map(cam),out=[];
      let b=p[p.length-1];
      for(const v of p){
        if((v[2]>.06)!==(b[2]>.06)){
          const k=(.06-b[2])/(v[2]-b[2]);
          out.push(screen([b[0]+k*(v[0]-b[0]),b[1]+k*(v[1]-b[1]),.06]));
        }
        if(v[2]>.06)out.push(screen(v));
        b=v;
      }
      if(out.length>=3)polygon(out,color);
    }
    function slab(x,z,y,r,color){
      face([[x-r,y,z-r],[x+r,y,z-r],[x+r,y,z+r],[x-r,y,z+r]],color);
    }
    function block(x,z,r,h,color,side){
      for(const j of [-1,1]){
        const l=x+j*r,b=z+j*r;
        if((X-l)*j>0)face([[l,0,z-r],[l,h,z-r],[l,h,z+r],[l,0,z+r]],side);
        if((Z-b)*j>0)face([[x-r,0,b],[x-r,h,b],[x+r,h,b],[x+r,0,b]],color);
      }
      if(h<.54)slab(x,z,h,r,world.light);
    }
    planet(cx+Math.sin(yaw+.6)*a.width*.38,a.top+a.height*.14,a.height*.12,index);
    const lava=index===2;
    ctx.fillStyle=lava?'#d64214':world.sky;
    ctx.fillRect(0,horizon,width,height);
    for(let i=0;i<75;i++){
      const [v,w,r]=stars[i],k=(w+t*.04)%1;
      ctx.fillStyle=lava?'#ffbd56':'#ffffff38';
      ctx.fillRect(((v-yaw*.18+100)%1)*width,horizon+k*k*height*.75,4+r*k*90,1+k*3);
    }
    const cells=Array.from(world.tiles,(tile,n)=>{
      const [x,z]=point(n);
      const missing=tile==='~'||(state.fallen&(1<<n))||
        (tile==='A'&&!(state.mask&1))||(tile==='B'&&!(state.mask&2));
      const gem=tile==='*'&&!(state.mask&(1<<(world.tiles.slice(0,n).split('*').length-1)));
      const on=index===6?state.mask&(1<<(Number(tile)-1)):index===1?state.mask&(tile==='a'?1:2):index===0&&state.mask>=Number(tile);
      const mark=n===state.box?'▣':tile==='E'?'EXIT':gem?'◆':'123abPQO'.includes(tile)?on?'✓':tile.toUpperCase():'';
      const ink=tile==='E'?(Planets.complete(index,state)?'#59ffbd':'#ff987d'):tile==='Q'?'#87ffff':tile==='P'?'#ff83fa':'#ffe292';
      return {x,z,missing,tile,mark,ink,n,dist:(x-X)**2+(z-Z)**2};
    }).sort((a,b)=>b.dist-a.dist);
    for(const {x,z,missing,tile} of cells){
      if(missing)continue;
      slab(x,z,0,.5,world.light);
      slab(x,z,0,.485,world.base);
      slab(x,z,0,.415,world.light+'39');
      if('AB'.includes(tile))slab(x,z,0,.38,'#54c4be');
    }
    for(const {x,z,mark,tile,ink,n} of cells){
      if(tile==='#'){
        block(x,z,.46,.47,world.base,world.sky);
        block(x,z,.47,.12,world.light,world.base);
      }
      if(n===state.box)block(x,z,.34,.64,'#ca772e','#834021');
      if(!mark)continue;
      slab(x,z,.01,.3,ink);
      slab(x,z,.01,.25,world.sky);
      const p=cam([x,n===state.box?.78:.37+.025*Math.sin(t*2),z]);
      if(p[2]<.32)continue;
      const [l,b]=screen(p),r=Math.min(48,lens*.15/p[2]);
      if(tile==='E'){
        ctx.strokeStyle=ink;ctx.lineWidth=r*.38;
        ctx.strokeRect(l-r*2,horizon-r*2.6,4*r,r*6);
      }
      halo(l,b,r*2,ink);
      oval(l,b,r,r,'#090e23');
      ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='bold '+r*(tile==='E'?.7:1.3)+'px sans-serif';
      ctx.fillText(mark,l,b);
    }
    const size=Math.min(22,a.width/19,a.height/11);
    ctx.save();
    ctx.translate(a.left+size*3,a.top+size*3);
    ctx.fillStyle='#050c21df';ctx.fillRect(-size*2.8,-size*2.8,size*5.6,size*5.6);
    for(const {x,z,missing,tile,mark,ink} of cells){
      if(missing)continue;
      ctx.fillStyle=tile==='#'?'#364264':world.base;
      ctx.fillRect(size*(x-.46),size*(z-.46),size*.92,size*.92);
      ctx.fillStyle=ink;ctx.font='bold '+size*.72+'px sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(tile==='E'?'E':mark,x*size,z*size);
    }
    ctx.translate(X*size,Z*size);ctx.rotate(yaw);
    polygon([[0,-size*.57],[size*.43,size*.4],[0,size*.25],[-size*.43,size*.4]],'white');
    ctx.restore();
  }
  function resize(){
    width=innerWidth;
    height=innerHeight;
    const ratio=Math.min(devicePixelRatio||1,1.6,2000/width);
    canvas.width=sky.width=Math.round(width*ratio);
    canvas.height=sky.height=Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const area=document.querySelector('#viewport')?.getBoundingClientRect();
    areaRect=area;
    cx=area?area.x+area.width/2:width/2;
    cy=area?area.y+area.height*.48:height/2;
    scale=area?Math.min(area.width/6.05,area.height/4.96):width/8;
    backdrop();
    sky.getContext('2d').drawImage(canvas,0,0);
    last=0;
  }
  function paint(ms){
    frame=requestAnimationFrame(paint);
    if(last && ms-last<(ms-started<240?14:32))return;
    if(reduced.matches && last)return;
    last=ms;
    const t=reduced.matches?0:ms/1000;
    ctx.drawImage(sky,0,0,width,height);
    if(mode==='play'){ctx.save();if(eye)cockpit(t,ms);else stage(t,ms);ctx.restore();}
    if(mode==='home'){
      cx=width*(width<700?.68:.77);
      cy=height*(width<700?.86:.81);
      scale=Math.min(width*.22,height*.25);
      box(0,-1,0,2.4,1,1.2,'#62517a','#121a36','#222c40');
      astronaut(0,.07+.045*Math.sin(t*2),0,t,false);
    }
    if(mode==='end'){
      const p=reduced.matches?1:Math.min(1,(ms-started)/3400);
      const radius=Math.min(width*.37,height*.21);
      const center=height*.32;
      halo(width/2,center,radius*1.5,'#69edff');
      for(let j=0;j<7;j++){
        const a=j*tau/7+p*4+t*.14;
        const dist=radius*(1-p*.46)+Math.pow(1-p,3)*width*.5;
        planet(width/2+Math.cos(a)*dist,center+Math.sin(a)*dist,radius*(.21-.055*p),j);
      }
      planet(width/2,center,radius*(.025+.20*p),1);
    }
    for(const [u,v,s] of stars.slice(0,42)){
      oval(u*width,((v+t*.017)%1)*height,s*1.6,s*1.6,'#fff9');
    }
  }
  function show(view,i,s){
    mode=view;
    index=i;
    world=Planets.worlds[i];
    state=prev=s;
    started=performance.now();
    resize();
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(paint);
  }
  addEventListener('resize',resize);
  return {show,camera(enabled,dir){eye=enabled;heading=oldHeading=dir;last=0;},turn(delta){oldHeading=heading;heading+=delta;turning=performance.now();last=0;},step(s){prev=state;state=s;started=performance.now();last=0;}};
})();
