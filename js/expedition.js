(() => {
  const gameUrl = 'https://escape-the-website.onrender.com/';
  const G=Planets, worlds=G.worlds, main=document.querySelector('main');
  const dialog=document.querySelector('dialog'), audio=window.audioManager;
  const key='escape_planets_v1';
  const tips=[
    'Walk onto the numbered pads in order. The green check means a beacon is active.',
    'First cross the lower island to A. The second switch is on the middle island.',
    'Plan a route through all three crystals. Undo restores a fallen slab.',
    'Use the rocks as brakes. Sliding over a crystal picks it up.',
    'Stand behind the crate to push it. You can’t pull it away from a wall.',
    'P connects the two left islands. Q takes you across the final gap.',
    'Stars 1 and 3 flip themselves and the center. Star 2 flips all three.'
  ];
  const home=main.innerHTML;
  const btn=(id,title)=>`<button data-action="${id}">${title}</button>`;
  const track=(name,data={})=>window.trackEvent?.(name,{room_number:Math.min(7,level+1),...data});
  let level=0, path=[], hints=0, steps=0, view, state;
  function restore(){
    state=G.start(level);
    path.forEach(d=>state=G.move(level,state,d));
  }
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if(saved && Number.isInteger(saved.level) && saved.level>=0 && saved.level<=7 &&
      Array.isArray(saved.path) && saved.path.every(d=>Number.isInteger(d)&&d>=0&&d<4) &&
      [saved.steps,saved.hints].every(n=>Number.isSafeInteger(n)&&n>=0)){
      ({level,path,hints,steps}=saved);
    }
  }catch{}
  function save(){
    try{localStorage.setItem(key,JSON.stringify({level,path,hints,steps}));}
    catch{document.querySelector('#storage').hidden=false;}
  }
  function screen(name,html){
    view=name;
    document.body.dataset.view=name;
    main.innerHTML=html;
    main.focus({preventScroll:true});
    document.documentElement.style.setProperty('--accent',worlds[level%7].light);
    Space.show(name,level%7,state);
  }
  function landing(){
    screen('home',home);
    if(level||path.length)main.querySelector('button').textContent=level===7?'View escape':'Continue';
  }
  function map(){
    if(level===7)return end();
    screen('map',`<section class="route"><small>EXPEDITION · ${level} / 7</small><h2>Choose your planet</h2>
      <div class="system">${worlds.map((w,i)=>`<button data-action="land" style="--tone:${w.light};--rock:${w.base}" ${i!==level?'disabled':''}><i>${i<level?'✓':i+1}</i>${w.name}</button>`).join('')}</div>
      <p>${worlds[level].goal}</p>${btn('land','Enter '+worlds[level].name)} ${btn('home','Home')}</section>`);
  }
  function modal(title,copy){
    dialog.innerHTML=`<h2 id="topic">${title}</h2><p>${copy}</p>${btn('close','Got it')}`;
    dialog.showModal();
  }
  let eye=false,dir=0;
  function camera(enabled){
    eye=enabled;
    dir=[0,1,3,5].includes(level)?1:0;
    Space.camera(eye,dir);
    main.querySelector('[data-action="camera"]').textContent=eye?'Top view':'First person';
    main.querySelectorAll('.look').forEach(b=>b.hidden=!eye);
    feedback(eye?'Turn with ↶ ↷ or Q / E. ↑ walks forward. White arrow shows your heading.':tips[level]);
  }
  function play(){
    restore();
    track('room_start');
    const w=worlds[level];
    screen('play',`<section class="mission"><div class="brief">${btn('camera','First person')}<small>PLANET 0${level+1} / 07</small>
      <h2>${w.name}</h2><p>${w.goal}</p></div><div id="viewport" aria-label="3D planet"><button class="look" data-action="ccw" aria-label="Turn left">↶</button><button class="look" data-action="cw" aria-label="Turn right">↷</button></div>
      <div class="controls"><output></output><div class="tools">${btn('map','Map')}${btn('undo','Undo')}${btn('reset','Reset')}${btn('hint','Hint')}${btn('help','Guide')}</div>
      <div class="pad">${G.dirs.map((d,i)=>`<button aria-label="${d}" data-action="${i}">${'↑→↓←'[i]}</button>`).join('')}</div></div></section>`);
    camera([1,3,5].includes(level));
    if(!eye||G.complete(level,state))feedback(G.complete(level,state)?'Gate open! Reach the green arch.':level===0?'Arrow keys, WASD, swipe or tap the arrows.':tips[level]);
  }
  function feedback(text){
    main.querySelector('output').textContent=text;
    main.querySelector('[data-action="undo"]').disabled=!path.length;
  }
  function advance(d){
    if(view!=='play'||dialog.open)return;
    if(eye)d=(d+dir)%4;
    const next=G.move(level,state,d);
    if(next===state){
      track('wrong_choice');
      feedback('Blocked. Try another direction.');
      return;
    }
    path.push(d);
    steps++;
    Space.step(next);
    const changed=next.mask!==state.mask;
    state=next;
    if(G.won(level,state)){
      track('room_complete');
      level++;
      path=[];
      save();
      view='arrived';
      main.querySelector('.controls').inert=true;
      feedback('Portal crossed!');
      audio?.playResonanceSuccess();
      setTimeout(()=>{
        if(level===7){track('game_completed');end();return;}
        screen('reward',`<section class="card"><small>PLANET 0${level} CLEARED</small><h2>${worlds[level-1].name} escaped</h2><p>Next stop · ${worlds[level].name}</p>${btn('land','Land on '+worlds[level].name)} ${btn('map','Map')}</section>`);
      },440);
      return;
    }
    save();
    const ready=G.complete(level,state);
    if(changed)audio?.playResonanceNodeTone(2);
    else audio?.playUiTap();
    const crystals='Crystals · '+(state.mask.toString(2).split('1').length-1)+' / '+(level===2?3:2);
    const message=['Next beacon · '+(state.mask+1),state.mask?'First bridge raised. Find B.':'Find switch A.',
      crystals, crystals, 'Push the crate onto the gold ring.', crystals,
      'Stars · '+[1,2,4].map(bit=>state.mask&bit?'★':'☆').join(' ')];
    if((level===2||level===4)&&G.hint(level,state)<0)feedback('No route from here. Use Undo.');
    else feedback(ready?'Gate open! Reach the green arch.':message[level]);
  }
  function end(){
    audio?.playEscapeFinalChord();
    screen('end',`<section class="finish"><small>7 PLANETS UNITED</small><h2>You escaped!</h2>
      <p>${steps} moves · ${hints} hints</p>${btn('again','Play again')} ${btn('share','Share result')}<output></output></section>`);
  }
  function soundLabel(){
    document.querySelector('#sound').textContent=audio?.soundEnabled?'Sound on':'Sound off';
  }
  document.addEventListener('click',async e=>{
    const act=e.target.closest('button')?.dataset.action;
    if(!act)return;
    if(act==='sound'){audio?.toggleGlobalAudio();soundLabel();return;}
    if(act==='close'){dialog.close();return;}
    if(view==='arrived')return;
    if(/^[0-3]$/.test(act))return advance(+act);
    audio?.playUiTap();
    switch(act){
      case 'camera':camera(!eye);break;
      case 'cw':case 'ccw':{
        const delta=act==='cw'?1:-1;
        dir=(dir+delta+4)%4;
        Space.turn(delta);
        feedback('Facing '+['north','east','south','west'][dir]+' · ↑ forward · ↓ back · ← → sidestep');
        break;
      }
      case 'home': landing();break;
      case 'again':
        track('replay_clicked');
        level=steps=hints=0;
        path=[];
        save();
        map();break;
      case 'start': track('game_start');map();break;
      case 'map': map();break;
      case 'land': play();break;
      case 'help': modal(view==='play'?worlds[level].name:'How to play',
        (view==='play'?tips[level]:'Your ship is trapped in a website. Clear seven planets to open the way home.')+
        '<br><br>Switch between First person and Top view. In First person turn with Q/E or the curved arrows. Up walks forward, Down backs up, Left and Right sidestep. The white arrow on the mini-map points where you face.<br><br>Move one tile with WASD, arrow keys, a swipe or the on-screen arrows. Complete the goal, then enter the green arch. Hint shows the next move. Undo reverses a step. Progress saves in this browser.');break;
      case 'undo': case 'reset':
        if(act==='reset')path=[];else path.pop();
        restore();
        Space.show('play',level,state);
        feedback(act==='undo'?'Move undone.':tips[level]);save();break;
      case 'hint': {
        let d=G.hint(level,state);
        if(eye&&d>=0)d=(d-dir+4)%4;
        hints++;
        save();track('hint_used');
        feedback(d<0?'Use Undo to return to a safe path.':'Try '+G.dirs[d]+' '+ '↑→↓←'[d]);
        break;
      }
      case 'share': {
        track('share_clicked');
        const text='I escaped seven planets in '+steps+' moves! '+gameUrl;
        try { await navigator.clipboard.writeText(text);main.querySelector('output').textContent='Copied!'; }
        catch {if(view==='end')main.querySelector('output').textContent=text;}
      }
    }
  });
  document.addEventListener('keydown',e=>{
    if(view!=='play'||dialog.open||e.ctrlKey||e.metaKey||e.altKey)return;
    if(eye&&['q','e'].includes(e.key.toLowerCase())){
      if(!e.repeat)main.querySelector(e.key.toLowerCase()==='q'?'[data-action="ccw"]':'[data-action="cw"]').click();
      return;
    }
    const d=['arrowup','arrowright','arrowdown','arrowleft','w','d','s','a'].indexOf(e.key.toLowerCase());
    if(d>=0){e.preventDefault();if(!e.repeat)advance(d%4);}
  });
  let start;
  main.onpointerdown=e=>{
    if(e.target.id!=='viewport')return;
    start=[e.clientX,e.clientY];
    e.target.setPointerCapture(e.pointerId);
  };
  main.onpointercancel=()=>{start=null;};
  main.onpointerup=e=>{
    if(!start)return;
    const dx=e.clientX-start[0],dy=e.clientY-start[1];
    start=null;
    if(Math.max(Math.abs(dx),Math.abs(dy))>16)advance(Math.abs(dx)>Math.abs(dy)?dx>0?1:3:dy>0?2:0);
  };
  soundLabel();
  landing();
})();
