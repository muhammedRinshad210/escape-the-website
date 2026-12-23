/* Pixel scenery is painted only when the view or viewport changes. */
(function () {
  'use strict';
  const skies = {
    home: ['#00182a','#083450','#117776','#ed5265','#ffd788','#ff6577','#251747'],
    map: ['#030409','#0a0b10','#16181f','#20202a','#363846','#ffffff','#181923'],
    solar: ['#150e22','#481635','#c93d44','#fc772e','#ffdf83','#ffb65d','#481331'],
    flora: ['#031523','#063a44','#0a736d','#60ce96','#e3fb93','#7dffb0','#063738'],
    echo: ['#10072b','#311269','#6c27af','#d958d2','#ffadbb','#f88dff','#35105c'],
    drift: ['#050e29','#123870','#2462be','#49cef4','#efffff','#7adfff','#102d64'],
    gate: ['#11082b','#241440','#50264d','#eb8054','#ffe9a2','#ffdc83','#261835'],
    cocoa: ['#230d25','#511531','#9e2935','#f46040','#ffdc8e','#ffac59','#351326'],
    tree: ['#030f25','#072946','#096057','#10b98e','#f2e78c','#88ffc6','#071931'],
    out: ['#250d54','#5043c7','#ed56bc','#ff9277','#fff2a5','#ffe297','#411f78']
  };
  const suit = [
    '       #######       ',
    '     ##wwwwwww##     ',
    '    #wwwwwwwwwww#    ',
    '   #wwwwwwwwwwwaa#   ',
    '   #ww#########aa#   ',
    '  #ww#yyyyrrrmm#a##  ',
    '  #w#yyrrrmmmmv#as#  ',
    '  #w#yrmmvvvvvv#as#  ',
    '  #w#rmvvvvvvvv#ss#  ',
    '   #w#vvvvvvvv#as#   ',
    '   #aa########ass#   ',
    '    ##aaassssss##    ',
    '     #rrrrrrrmm#     ',
    '    #w#mmmmmmm#a##   ',
    '   #wwawwwwwwasa#s#  ',
    '   #raaw#rr#wasw#s#  ',
    '   #waaw#yy#wass#s#  ',
    '  #ww#awwwwaas#as#   ',
    '  #aa#ssssssss#ss#   ',
    '   ##wwaa#waas###    ',
    '    #wwas#waas#      ',
    '    #aaas#aaas#      ',
    '   #rras# #ras#      ',
    '  #aaaas# #aaas#     ',
    '  ####### ######     '
  ];
  const letters = {
    E:'11111/10000/10000/11110/10000/10000/11111',
    S:'01111/10000/10000/01110/00001/00001/11110',
    C:'01111/10000/10000/10000/10000/10000/01111',
    A:'01110/10001/10001/11111/10001/10001/10001',
    P:'11110/10001/10001/11110/10000/10000/10000',
    T:'11111/00100/00100/00100/00100/00100/00100',
    H:'10001/10001/10001/11111/10001/10001/10001',
    W:'10001/10001/10001/10101/10101/10101/01010',
    B:'11110/10001/10001/11110/10001/10001/11110',
    I:'111/010/010/010/010/010/111',
    Y:'10001/10001/01010/00100/00100/00100/00100',
    O:'01110/10001/10001/10001/10001/10001/01110',
    U:'10001/10001/10001/10001/10001/10001/01110',
    D:'11110/10001/10001/10001/10001/10001/11110',
    '!':'1/1/1/1/1/0/1'
  };
  function word(str, warm) {
    let x = 0, path = '';
    for (const c of str) {
      if (c === ' ') { x += 2; continue; }
      const rows = letters[c].split('/');
      rows.forEach((line,y) => {
        for (const run of line.matchAll(/1+/g)) {
          const w = run[0].length;
          path += 'M'+(x+run.index)+' '+y+'h'+w+'v1h-'+w+'Z';
        }
      });
      x += rows[0].length + 1;
    }
    const id = warm ? 'sunset' : 'snow';
    return `<svg aria-hidden="true" viewBox="0 0 ${x-1} 8" shape-rendering="crispEdges">
      <defs><linearGradient id="${id}" x2="0" y2="1">
      <stop stop-color="${warm?'#fff4aa':'#fff'}"/><stop offset=".5" stop-color="${warm?'#ffb456':'#fff7ed'}"/>
      <stop offset="1" stop-color="${warm?'#ff536e':'#dfc7ff'}"/></linearGradient></defs>
      <path transform="translate(0 .68)" d="${path}" fill="${warm?'#95295f':'#8e56b5'}"/>
      <path d="${path}" fill="url(#${id})"/></svg>`;
  }

  function paint(canvas, scene) {
    const colors = skies[scene];
    const small = innerWidth < innerHeight * .95;
    const cover = scene === 'home' || scene === 'out';
    const scale = Math.max(1, Math.min(innerWidth/370, innerHeight/296));
    const w = canvas.width = Math.round(innerWidth/scale), h = canvas.height = Math.round(innerHeight/scale);
    const ctx = canvas.getContext('2d');
    let seed = 81293;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    function rect(x,y,a,b,c) {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(a),Math.ceil(b));
    }
    function dot(x,y,r,c) {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    }
    function glow(x,y,r,c) {
      const g = ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');
      rect(x-r,y-r,r*2,r*2,g);
    }
    function gradient(top,bottom,stops) {
      const g = ctx.createLinearGradient(0,top,0,bottom);
      stops.forEach((c,i)=>g.addColorStop(i/(stops.length-1),c));
      return g;
    }
    const horizon = Math.floor(h*(small && cover ? .78 : .71));
    rect(0,0,w,h,gradient(0,horizon,colors.slice(0,5)));
    for(let i=0;i<w*h/225;i++){
      const x = rand()*w, y = rand()*h*.72;
      ctx.globalAlpha = rand()*.75+.18;
      rect(x,y,1,1,'#fff');
      if(rand()<.038) {
        rect(x-1,y,3,1,'#fff');rect(x,y-2,1,5,'#fff');
        glow(x,y,8,colors[5]+'88');
      }
    }
    ctx.globalAlpha=1;
    if(scene==='map') return;
    const x = Math.round(w*(cover ? (small?.68:.745):.81));
    const y = Math.round(h*(small && cover?.596:.39));
    const r = Math.round(Math.min(w*.207,h*(small?.15:.247)));
    glow(x,y,r*1.65,colors[5]+'94');
    function rings(front) {
      ctx.save();ctx.translate(x,y);ctx.rotate(-.32);
      for (const [ratio,thick,opacity] of [[1.71,.01,.8],[1.62,.024,.54],[1.52,.065,.82],[1.41,.012,.68],[1.34,.01,.35]]) {
        ctx.beginPath();ctx.ellipse(0,0,r*ratio,r*ratio*.14,0,front?0:Math.PI,front?Math.PI:Math.PI*2);
        ctx.lineWidth = thick*r;ctx.strokeStyle='#ffdfb2';ctx.globalAlpha=opacity;ctx.stroke();
      }
      ctx.restore();
    }
    const hasRings=cover || scene==='echo';
    if(hasRings)rings(false);
    const planet = gradient(y-r,y+r,['#fffbc2',colors[4],colors[5],colors[2]]);
    for(let j=-r;j<=r;j++){
      const span = Math.sqrt(r*r-j*j);
      rect(x-span,y+j,span*2,1,planet);
      if(j>0 && j%7<j/r*3)rect(x-span,y+j,span*2,1,colors[2]+'66');
    }
    if(hasRings)rings(true);
    if(scene==='solar'){
      for(let i=0;i<36;i++){
        const a=i*Math.PI/18;
        const len=r*(i%3===0?1.52:1.17);
        ctx.beginPath();
        ctx.moveTo(x+Math.cos(a)*r*1.05,y+Math.sin(a)*r*1.05);
        ctx.lineTo(x+Math.cos(a)*len,y+Math.sin(a)*len);
        ctx.strokeStyle='#ffc658aa';ctx.stroke();
      }
    }
    if(scene==='drift'){
      for(let i=0;i<w;i++){
        const d=Math.sin(i/w*9)*.055+Math.cos(i/w*15)*.035;
        const bottom=h*(.26+d);
        rect(i,0,1,bottom,gradient(0,bottom,['#1ef7ce00','#32ffb444','#74ffff77','#94f6ff00']));
      }
    }
    dot(x-r*1.54,y-r*.8,r*.176,colors[4]);
    dot(x-r*1.51,y-r*.78,r*.155,colors[2]);
    for(let i=0;i<95;i++){
      const cy = horizon - rand()*h*.23, cx=rand()*w;
      const len=rand()*w*.15;
      rect(cx,cy,len,1,colors[4]+'55');
      rect(cx+len*.3,cy-2,len*.45,2,colors[3]+'88');
    }
    // Each ridge has a lit face and a cool silhouette.
    for(let k=0;k<3;k++){
      let noise=0;
      for(let i=0;i<w;i++){
        noise=noise*.87+rand()*3-1.5;
        const depth = Math.abs(i/w-.68);
        const height = (depth*.125+.061+.038*Math.sin(i/21+k*7)+.014*Math.sin(i/6+k))*h;
        const top = Math.min(horizon-1,horizon-height+noise+k*h*.033);
        rect(i,top,1,horizon-top, [colors[2],colors[6],'#130f2d'][k]);
        if(noise<-.8)rect(i,top,1,2,colors[3]+'77');
      }
    }
    rect(0,horizon,w,h,gradient(horizon,h,[colors[3],colors[2],colors[6],'#09081d']));
    for(let i=0;i<w*3;i++){
      const j=rand()**2*h*.3;
      const hot=rand()<.5;
      rect(hot?x+(rand()-.5)*(r+j):rand()*w,horizon+j,rand()*(3+j/6),1,hot?'#ffedb590':'#120b3944');
    }
    // Silhouettes on the far shore.
    for(let i=0;i<70;i++){
      const dx=rand()*w, base=horizon+rand()*4;
      if(Math.abs(dx-x)<r*.6)continue;
      const ht=(.025+rand()**3*.16)*h, size=3+rand()*10;
      if(scene==='flora'){
        rect(dx,base-ht,2,ht,'#071828');
        dot(dx,base-ht,size,colors[6]);dot(dx-2,base-ht-4,size*.6,'#20ac86');
      }else if(scene==='drift'){
        for(let j=0;j<ht;j++)rect(dx-j*.23,base-ht+j,j*.3+1,1,j<ht*.3?'#aaffff':'#1d4796');
      }else{
        rect(dx,base-ht,size,ht,'#15102a');
        rect(dx+size/2,base-ht-6,1,8,colors[6]);
        rect(dx+size/2,base-ht-7,1,1,colors[5]);
        for(let j=3;j<ht;j+=4)if(rand()>.4)rect(dx+1,base-ht+j,rand()*size*.55,1,colors[5]+'aa');
      }
    }
    if(scene==='echo'||scene==='gate'){
      for(let i=0;i<5;i++){
        ctx.beginPath();ctx.ellipse(w/2,h/2,w*(.28+i*.06),h*(.33+i*.08),-.28,0,Math.PI*2);
        ctx.strokeStyle=colors[5]+'77';ctx.stroke();
      }
    }
    const ax=Math.floor(w*(small?.79:.818)), base=Math.floor(h*(small?.853:.804));
    for(let i=0;i<w;i++){
      const edge=i/w;
      let top=base+Math.abs(i-ax)*.065;
      if(edge<.73)top+=h*(.1+(.73-edge)*.5);
      if(edge>.86)top-=h*(edge-.86)*.74;
      top=Math.min(top,h*(.8+edge*.55))+rand()*2;
      rect(i,top,1,h,'#09091c');
      rect(i,top,1,rand()*4+1,colors[6]);
      if(rand()<.68)rect(i,top,1,1,colors[5]);
      if(rand()<.13){
        const size=rand()*(edge>.9?22:7);
        rect(i,top-size,1,size,'#0a0a1b');
        rect(i-2,top-size,3,2,colors[5]);
      }
    }
    if(scene==='flora'){
      // Hanging vines and fireflies frame the conservatory.
      for(let i=0;i<42;i++){
        let dx=rand()*w;
        const len=h*(.04+rand()**2*.23);
        for(let j=0;j<len;j++){
          dx+=Math.sin(j*.14+i)*.45;
          rect(dx,j,2,1,'#073938');
          if(j%12===5)dot(dx+(j%24===5?4:-3),j,4,'#086048');
        }
        glow(dx,len,11,'#c7ff7699');
        dot(dx,len,2,'#e4ff78');
      }
    }
    if(scene==='echo'){
      for(let i=0;i<w;i+=6){
        const amp=(1+Math.cos(i*.04))*Math.abs(Math.sin(i*.31))*h*.076;
        rect(i,h*.46-amp,3,amp*2+2,'#ff9bff77');
      }
    }
    if(scene==='gate'){
      for(let i=0;i<155;i++){
        const a=rand()*Math.PI*2, d=rand()*.72;
        ctx.beginPath();
        ctx.moveTo(w*(.5+Math.cos(a)*d),h*(.5+Math.sin(a)*d));
        ctx.lineTo(w*(.5+Math.cos(a)*d*1.17),h*(.5+Math.sin(a)*d*1.17));
        ctx.strokeStyle=i%3?'#ffdb8477':'#ffeedd88';ctx.stroke();
      }
    }
    // Snow-covered firs along both sides of the landing site.
    for(const side of [0,1]){
      for(let i=0;i<5;i++){
        const trunk=side?w-6-i*9:6+i*9;
        const foot=h*(.92+i*.018);
        const height=h*(.22-i*.027);
        rect(trunk-1,foot-6,3,8,'#553146');
        for(let tier=0;tier<3;tier++){
          const tip=foot-height+tier*height*.22;
          for(let j=0;j<height*.5;j++){
            const half=j*.33;
            rect(trunk-half,tip+j,half*2+1,1,j<height*.16?'#e3faff':'#095049');
          }
          dot(trunk+(tier%2?2:-2),tip+height*.33,1.5,tier===1?'#ff4561':'#ffe598');
        }
        glow(trunk,foot-height,7,'#ffde7788');
        dot(trunk,foot-height,2,'#ffdc70');
      }
    }
    if(cover){
      const size=Math.max(1,Math.round(Math.min(w/203,h/155)));
      const palette={'#':'#160e29',w:'#fffadf',a:'#bab9e3',s:'#69658f',r:'#ff643e',m:'#b12768',y:'#ffe678',v:'#291640'};
      const ox=ax-10*size,oy=base-24*size;
      for(let j=0;j<32*size;j++){
        const ty=oy+12*size+Math.sin(j/size*.28)*size-j*.16;
        rect(ax+j,ty,1,size*3,'#c52059');rect(ax+j,ty,1,size,'#ff653c');
      }
      suit.forEach((row,j)=>[...row].forEach((c,i)=>{
        if(palette[c])rect(ox+i*size,oy+j*size,size,size,palette[c]);
      }));
      const shade = ctx.createLinearGradient(0,0,small?0:w*.68,small?h*.63:0);
      shade.addColorStop(0,'#07051acd');shade.addColorStop(.55,'#10082688');shade.addColorStop(1,'#15062800');
      rect(0,0,w,h,shade);
    } else rect(0,0,w,h,'#03072455');
  }
  window.OrbitArt = { paint, word };
})();
