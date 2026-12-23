(function () {
  'use strict';
  const G = window.OrbitRules;
  const gameUrl = 'https://escape-the-website.onrender.com/';
  const key = 'escape_orbit_1';
  const $ = s => document.querySelector(s);
  const main = $('main'), dialog = $('dialog');
  const homeIntro = $('#home-intro').outerHTML;
  const sounds = window.audioManager;
  const scenes = ['solar','flora','echo','drift','gate','cocoa','tree'];
  const colors = ['#ffaf58','#75ffb6','#ff92ec','#70edff','#ffdd72','#ffb575','#89ffbf'];
  const titles = ['Solar Relay','Bloom Lab','Echo Vault','Ice Run','Final Orbit','Cocoa Stop','Tree Lights'];
  const missions = [
    'Tap tiles to turn the cables. Link IN to OUT.',
    'Open all 9 flowers. Tap a bud to flip it and its neighbors ↑ ↓ ← →.',
    'Play the signal, then copy the flashing pads in order.',
    'Slide to collect both crystals and stop on the striped exit.',
    'Tap the rings to line up all three diamonds at the top.',
    'Measure 4 cups in mug A. Pour until the other mug fills or the first runs dry.',
    'Tap lights to match the totals above each column and beside each row.'
  ];
  const stories = [
    'Christmas Eve. The crash cut your power. Reconnect the solar relay.',
    'Power is back. Wake the oxygen garden so you can breathe.',
    'The garden picked up a transmission. Answer it to find your ship.',
    'Your ship is across the ice. Recover its two fuel crystals.',
    'The ship is ready. Align the launch gate to reach the North Pole.',
    'The reindeer are cold. Measure four cups of cocoa to warm them up.',
    'One last stop. Light the Christmas tree to guide the sleigh home.'
  ];
  const rewards = ['Power restored','Oxygen online','Signal decoded','Engines fueled','Gate unlocked','Reindeer ready','Tree lit'];
  const badges = ['bolt','leaf','signal','crystal','ship','mug','pine'];
  const hints = [
    ['Start at IN. The glowing cable carries power.', 'Run across the top, back through the middle, then across the bottom.'],
    ['A corner tap flips three flowers. The center flips five.', 'Twice cancels a tap. Look for a group of closed flowers in a cross.'],
    ['Each pad has its own number, shape and tone.', 'Replay as often as you like. Each new signal keeps the tail of the last.'],
    ['You glide until a rock or the edge stops you.', 'Collect crystals as you pass. Use the rocks as brakes.'],
    ['A turn moves the next smaller ring backwards.', 'Finish the outer ring first, then the middle, then the inner.'],
    ['Try leaving two cups in A.', 'Store two cups in B, refill A, then pour into B.'],
    ['Start with a line marked 5.', 'The middle column forms the trunk. A gold number means too many lights.']
  ];
  const paths = {
    mug:'M4 9h13v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h2a3 3 0 0 1 0 6h-2M8 6V3m5 3V2',
    pine:'M12 2 5 11h3l-5 7h18l-5-7h3zM12 18v4',
    bolt:'M14 2 4 14h7l-1 8 10-12h-7z',
    leaf:'M4 21 15 10M6 19C-1 5 12 7 20 3Q22 22 6 19Z',
    signal:'M3 10v4m4-8v12m5-16v20m5-16v12m4-8v4',
    crystal:'M12 2 3 11l9 11 9-11zM3 11h18m-9-9L9 11l3 11 3-11z',
    ship:'M12 2 3 21l9-4 9 4z M12 17V9',
    sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
    mute:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',
    help:'M9 8a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 3v.5 M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0',
    map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3z M9 2v17m6-14v17',
    reset:'M4 10a8 8 0 1 1 1 7 M4 4v6h6',
    hint:'M9 17c0-3-4-4-4-8a7 7 0 0 1 14 0c0 4-4 5-4 8z M10 21h4',
    play:'M6 3v18l14-9z',
    lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3',
    home:'M2 11 12 2l10 9 M5 9v12h5v-7h4v7h5V9',
    undo:'M9 4 3 10l6 6 M3 10h12a6 6 0 0 1 0 12',
    check:'M4 12l5 5L20 6'
  };
  const icon = name => `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}" fill="${name==='play'?'currentColor':'none'}"/></svg>`;
  const button = (action, label, symbol='', cls='') =>
    `<button class="${cls}" data-act="${action}" aria-label="${label}" title="${label}">${symbol?icon(symbol):''}${cls==='square'?'':label}</button>`;
  const number = n => String(n).padStart(2,'0');
  const clock = () => number(Math.floor(run.seconds/60))+':'+number(run.seconds%60);
  const fresh = () => ({room:0, puzzle:G.fresh(0), stars:[], hints:0, moves:0, seconds:0});
  const track = (event, extra={}) => window.trackEvent?.(event,{room_number:Math.min(titles.length,run.room+1),...extra});
  const sound = (cue, n) => sounds?.[cue]?.(n);
  function load() {
    try {
      const s=JSON.parse(localStorage.getItem(key));
      if (s?.room===5 && s.puzzle==null) s.puzzle=G.fresh(5);
      if (!s || !Number.isInteger(s.room) || s.room<0 || s.room>titles.length ||
          !Array.isArray(s.stars) || s.stars.length!==s.room ||
          !s.stars.every(v=>[1,2,3].includes(v)) ||
          ![s.moves,s.seconds,s.hints].every(v=>Number.isSafeInteger(v)&&v>=0) ||
          (s.room<titles.length && (!G.valid(s.room,s.puzzle)||G.won(s.room,s.puzzle)))) return null;
      return s;
    } catch { return null; }
  }
  let run=load(), view, scene, history=[], playing=false, cueTimer;
  function save() {
    try { localStorage.setItem(key, JSON.stringify(run)); }
    catch { $('#storage').hidden=false; }
  }
  function silence() {
    clearTimeout(cueTimer);
    playing=false;
  }
  function screen(name, sky, content) {
    silence();
    view=name;
    scene=sky;
    document.body.dataset.view=view;
    document.body.style.setProperty('--accent',colors[scenes.indexOf(scene)]||'#ffca79');
    window.OrbitArt.paint($('canvas'),scene);
    $('#nav').innerHTML=view==='home'?'':view==='room'?button('map','Route map','map','square'):button('home','Home','home','square');
    main.innerHTML=content;
    main.scrollTop=0;
    main.focus({preventScroll:true});
  }
  function logo(a,b,label) {
    return `<h1 aria-label="${label}">${OrbitArt.word(a,false)}${OrbitArt.word(b,true)}</h1>`;
  }
  function home() {
    screen('home','home',homeIntro);
    $('#home-intro h1').innerHTML=OrbitArt.word('ESCAPE',false)+OrbitArt.word('THE WEBSITE',true);
    $('#home-intro h1').setAttribute('aria-label','Escape the Website');
    $('#home-actions').innerHTML=button('start',run?(run.room===titles.length?'View escape':'Continue'):'Start game','play','primary')
      +button('help','How to play','help');
    if(run)$('#home-intro').insertAdjacentHTML('beforeend',`<p class="saved">${run.room} / 7 worlds cleared &nbsp; · &nbsp; ${clock()}</p>`);
  }
  function map() {
    if(run.room===titles.length)return finale();
    const r=run.room;
    const vertical = matchMedia('(max-aspect-ratio: 1/1)').matches;
    const points=vertical
      ? [[23,8],[75,20],[23,34],[75,46],[23,60],[75,72],[23,86]]
      : [[8,61],[22,23],[36,61],[50,23],[64,61],[78,23],[92,61]];
    let route='';
    const nodes=points.map(([x,y],i)=>{
      if(i){
        const [a,b]=points[i-1];
        const curve=vertical?`M${a} ${b} C${a} ${b+13} ${x} ${y-13} ${x} ${y}`:
          `M${a} ${b} C${a+10} ${b} ${x-10} ${y} ${x} ${y}`;
        route+=`<path d="${curve}" stroke="${i<=r?colors[i-1]:'#8b8d98'}" vector-effect="non-scaling-stroke"/>`;
      }
      const state=i===r?'current':i<r?'done':'locked';
      return `<button class="planet p${i} ${state}" data-world="${i}" style="left:${x}%;top:${y}%;--tone:${colors[i]}"
        aria-label="${titles[i]}, ${state}" ${i>r?'disabled':''}>
        <span class="orb">${i>r?icon('lock'):i<r?icon('check'):''}</span>
        <span class="place">${number(i+1)} &nbsp;${titles[i]}</span></button>`;
    }).join('');
    screen('map','map',`<section class="atlas"><div><p class="eyebrow">${r} of 7 worlds restored</p>
      <h2>Christmas route</h2></div>
      <div class="route"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${route}</svg>${nodes}</div>
      <div class="brief"><p>${stories[r]}</p>${button('enter',run.moves?'Resume mission':'Enter '+titles[r],'play','primary')}</div></section>`);
  }
  function pad(i,label,content,extra='') {
    return `<button class="pad ${extra}" data-move="${i}" aria-label="${label}">${content}</button>`;
  }
  function cable(p) {
    const {live} = G.power(p);
    return `<div class="grid cable">${p.map((tile,i)=>{
      const arms=G.dirs.filter((_,d)=>tile & (1<<d));
      const line=['M50 50V0','M50 50H100','M50 50V100','M50 50H0'].filter((_,d)=>tile & (1<<d)).join(' ');
      return pad(i,`Tile ${i+1}, ${arms.join(' to ')}${live.includes(i)?', powered':''}`,
        `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${line}" stroke-width="18" stroke="currentColor"/>
        <path d="${line}" stroke-width="4" stroke="#05101d"/><circle cx="50" cy="50" r="13" fill="#15162b" stroke="currentColor" stroke-width="6"/></svg>`,live.includes(i)?'lit':'');
    }).join('')}</div>`;
  }
  function flowers(p) {
    const petals = Array.from({length:8},(_,i)=>`<ellipse cx="50" cy="28" rx="10" ry="21" transform="rotate(${i*45} 50 50)"/>`).join('');
    return `<div class="grid garden">${Array.from({length:9},(_,i)=>{
      const lit=p&(1<<i);
      return pad(i,`Flower ${i+1}, ${lit?'open':'closed'}`,`<svg viewBox="0 0 100 100" aria-hidden="true">
       <g fill="currentColor" stroke="#072a35" stroke-width="2">${lit?petals:'<path d="M50 83Q10 57 50 16Q90 57 50 83M50 83Q20 79 19 49M50 83Q80 79 81 49"/>'}</g>
       ${lit?'<circle cx="50" cy="50" r="14" fill="#ffdf87"/>':''}</svg>`,lit?'lit':'');
    }).join('')}</div>`;
  }
  const shapes=['●','▲','◆','■'];
  function echo(p) {
    return `<div class="echo">
      <div class="sequence">${G.melody(p).map((n,j)=>j<p.index?n+1:'·').join(' ')}</div>
      <div class="pads">${shapes.map((shape,i)=>pad(i,'Pad '+(i+1),`<span>${shape}</span>${i+1}`,'tone t'+i)).join('')}</div>
      ${button('listen','Play signal','play')}</div>`;
  }
  function ice([pos, cargo]) {
    const cells = Array.from({length:25},(_,i)=>{
      const gem=G.gems.indexOf(i);
      const cls=G.rocks.includes(i)?'rock':i===G.dock?'dock':gem>=0 && !(cargo & (1<<gem))?'gem':'';
      return `<span class="${cls}">${cls==='gem'?'♦':cls==='dock'?'EXIT':''}</span>`;
    });
    return `<div class="ice"><div class="field" role="img" aria-label="Rover on row ${Math.floor(pos/5)+1}, column ${pos%5+1}. Exit at bottom right.">
      ${cells.join('')}<b style="left:${pos%5*20}%;top:${Math.floor(pos/5)*20}%">${icon('ship')}</b></div>
      <div class="directions">${[3,0,2,1].map(d=>pad(d,'Slide '+G.dirs[d],['↑','→','↓','←'][d])).join('')}</div></div>`;
  }
  const sizes=['Outer','Middle','Inner'];
  function gate(p) {
    return `<div class="gate"><div class="rings">
      ${p.map((v,i)=>`<button aria-label="Turn ${sizes[i]} ring" data-ring="${i}" style="inset:${i*13+3}%;transform:rotate(${v*45}deg);--tone:${colors[i]}"><i></i></button>`).join('')}
      ${icon('ship')}</div>
      <div class="switches">${p.map((v,i)=>pad(i,sizes[i]+', '+(v===0?'aligned':v*45+' degrees'),sizes[i],'t'+i)).join('')}</div></div>`;
  }
  const pours = ['Fill A','Fill B','A → B','B → A','Empty A','Empty B'];
  function cocoa(p) {
    const mugs=p.map((amount,i)=>{
      const capacity=i ? 3 : 5;
      return `<div class="cup" style="--fill:${100*amount/capacity}%;--capacity:${capacity}">
        <b>${i?'B':'A'} · ${amount}/${capacity}</b></div>`;
    }).join('');
    return `<div class="kitchen"><div class="shelf">${mugs}</div>
      <div class="pour">${pours.map((label,i)=>pad(i,label,label)).join('')}</div></div>`;
  }
  const bulbs = mask => mask.toString(2).split('1').length-1;
  function tree(p) {
    function clue(actual,goal) {
      const state=actual===goal?'matched':actual>goal?'over':'';
      return `<b class="${state}" aria-label="${actual} of ${goal}">${actual}/${goal}</b>`;
    }
    const column=(rows,x)=>rows.filter(row=>row & (1<<x)).length;
    let cells='<span aria-hidden="true">⭐</span>';
    for(let x=0;x<5;x++)cells+=clue(column(p,x),column(G.tree,x));
    p.forEach((mask,y)=>{
      cells+=clue(bulbs(mask),bulbs(G.tree[y]));
      for(let x=0;x<5;x++){
        const on=mask & (1<<x);
        cells+=pad(y*5+x,`Row ${y+1} column ${x+1}, ${on?'on':'off'}`,on?'✦':'·',on?'lit':'');
      }
    });
    return `<div class="lights">${cells}</div>`;
  }
  const boards=[cable,flowers,echo,ice,gate,cocoa,tree];
  function status() {
    const p=run.puzzle;
    switch(run.room){
      case 0: {
        const n=G.power(p).live.length;
        return n+(n===1?' tile powered':' tiles powered');
      }
      case 1: return bulbs(p)+' / 9 open';
      case 2: return 'Signal '+(p.round+1)+' / 3';
      case 3: return [0,1,1,2][p[1]]+' / 2 crystals';
      case 5: return 'Mug A · '+p[0]+' / 4 cups';
      case 6: return p.reduce((sum,row)=>sum+bulbs(row),0)+' / 13 lights';
      case 4: return p.filter(v=>v===0).length+' / 3 aligned';
    }
  }
  const advice=['Power starts at the top left.','Start with the top-left bud.',
    'Sound is optional. Watch the numbers.','Swipe or use arrows. Slide until blocked.','Each turn pulls the ring inside it back one step.',
    'A holds 5 cups. B holds 3.', 'Each label shows lit / needed. Green means matched.'];
  function enter() {
    const r=run.room;
    track('room_start',{resumed:run.moves>0});
    screen('room',scenes[r],`<section class="mission">
      <div class="task"><p class="eyebrow">Room ${number(r+1)} / 07</p><h2>${titles[r]}</h2>
      <p>${missions[r]}</p></div>
      <div id="board"></div>
      <div class="console"><strong id="count"></strong>
      <p id="feedback" role="status"></p><div class="actions">
      ${button('undo','Undo','undo')}${button('reset','Reset','reset')}${button('hint','Hint','hint')}</div></div>
      </section>`);
    draw();
  }
  function draw(message,focus) {
    const r=run.room, p=run.puzzle;
    $('#board').innerHTML=boards[r](p);
    $('#count').textContent=status();
    const progress = [
      () => G.power(p).live.length/9,
      () => bulbs(p)/9,
      () => (p.round+p.index/G.melody(p).length)/3,
      () => [0,1,1,2][p[1]]/3,
      () => p.filter(angle=>angle===0).length/3
    ];
    if (progress[r]) {
      const meter=document.createElement('progress');
      meter.setAttribute('aria-label',titles[r]+' progress');
      meter.value=progress[r]();
      $('#count').append(meter);
    }
    $('#feedback').textContent=message || (r===1 && p!==G.fresh(1) ? 'Open flowers can close again. Try Undo.' : advice[r]);
    $('[data-act="undo"]').disabled=!history.length;
    if(focus!=null) $(`[data-move="${focus}"]`)?.focus({preventScroll:true});
  }
  function listen() {
    silence();
    if(run.puzzle.index){
      run.puzzle={...run.puzzle,index:0};
      save();
      draw();
      $('[data-act="listen"]').focus({preventScroll:true});
    }
    playing=true;
    document.querySelectorAll('.tone').forEach(b=>b.disabled=true);
    const seq=G.melody(run.puzzle);
    let i=0;
    const step=()=>{
      const active=$('.flash');
      if(active)active.classList.remove('flash');
      if(i>=seq.length) {
        playing=false;
        document.querySelectorAll('.tone').forEach(b=>b.disabled=false);
        $('#feedback').textContent='Your turn. Repeat the signal.';
        return;
      }
      const n=seq[i++];
      sound('playResonanceNodeTone',n+1);
      $(`[data-move="${n}"]`).classList.add('flash');
      $('#feedback').textContent='Watch · Pad '+(n+1);
      cueTimer=setTimeout(step,740);
    };
    step();
  }
  function hint() {
    const r=run.room, a=G.guide(r,run.puzzle);
    run.hints++;
    save();
    const level=Math.min(3,run.hints);
    track('hint_used',{hint_level:level});
    let message=hints[r][level-1];
    if(level===3 || r===1) {
      const target=$(`[data-move="${a}"]`);
      target?.classList.add('guide');
      message=['Turn the marked tile.','Tap the marked flower, then check what changed.', 'Next pad is '+(a+1)+'.',
        a<0?'Reset the ice run.':'Slide '+G.dirs[a]+'.','Turn the '+sizes[a]+' ring.',pours[a],'Toggle the marked light.'][r];
    }
    $('#feedback').textContent=message;
  }
  function move(a,fromRing=false) {
    if(view!=='room'||playing)return;
    const r=run.room, prev=run.puzzle;
    const next=G.move(r,prev,a);
    let msg;
    if(r===5 && next[0]===prev[0] && next[1]===prev[1]){
      $('#feedback').textContent='No change. Check the mug levels.';
      return;
    }
    if(r===3 && prev[0]===next[0]){
      $('#feedback').textContent='Blocked. Try another direction.';
      sound('playLockedSound');
      return;
    }
    history.push(prev);
    if(history.length>100)history.shift();
    run.puzzle=next;
    run.moves++;
    if(G.won(r,next))return clearWorld();
    if(r===2) {
      sound('playResonanceNodeTone',a+1);
      if(next.round!==prev.round){
        msg='Signal matched! Play the next one.';
        history=[];
      } else if(!next.index) {
        track('wrong_choice');
        msg='Try that signal again. Press Play signal to repeat it.';
      } else msg='Correct! '+(G.melody(next).length-next.index)+' notes left.';
    } else {
      sound(r===3?'playTerminalScan':'playUiTap');
      if(r===0){
        const change=G.power(next).live.length-G.power(prev).live.length;
        msg=change>0?'Power extended! Follow the glow.':change<0?'Circuit broken. Undo or turn again.':'Connect the glowing end to the next tile.';
      }
      if(r===4)msg=next[a]===0?sizes[a]+' aligned!':sizes[a]+' needs '+(8-next[a])+' more turns.';
      if(r===5)msg='A has '+next[0]+' cups. B has '+next[1]+'.';
      if(r===1){
        msg = bulbs(next)>bulbs(prev) ? (9-bulbs(next))+' left to bloom!' : 'Tap again to reverse this move.';
      }
      if(r===3 && next[1]===3) msg='Fuel ready! Stop on EXIT.';
      else if(r===3 && next[1]!==prev[1]) msg='Crystal secured! One more to go.';
      else if(r===3 && next[0]===G.dock) msg='Collect both crystals first.';
    }
    save();
    draw(msg,fromRing?null:a);
    if(fromRing) $(`[data-ring="${a}"]`).focus({preventScroll:true});
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    if(r===5){
      document.querySelectorAll('.cup').forEach((cup,i)=>{
        if(prev[i]===next[i])return;
        cup.animate?.([{transform:'translateY(-5px)'},{transform:'none'}],220);
      });
    } else if(r===6){
      $(`[data-move="${a}"]`).animate?.([{transform:'scale(.65)'},{transform:'scale(1.1)'},{transform:'none'}],220);
    } else if(r===0) {
      $(`[data-move="${a}"] svg`).animate?.([{transform:'rotate(-90deg)'},{transform:'none'}],160);
    } else if(r===1) {
      document.querySelectorAll('.garden svg').forEach((bud,i)=>{
        if((prev^next)&(1<<i))bud.animate?.([{transform:'scale(.42)'},{transform:'scale(1.08)'},{transform:'none'}],260);
      });
    } else if(r===4) {
      document.querySelectorAll('[data-ring]').forEach((ring,i)=>{
        if(prev[i]===next[i])return;
        const end=next[i]*45;
        ring.animate?.([{transform:`rotate(${end+(i===a?-45:45)}deg)`},{transform:`rotate(${end}deg)`}],230);
      });
    } else if(r===3) {
      const dx=(prev[0]%5-next[0]%5)*100, dy=(Math.floor(prev[0]/5)-Math.floor(next[0]/5))*100;
      $('.field b').animate?.([{transform:`translate(${dx}%,${dy}%)`},{transform:'none'}],220);
    }
  }
  function clearWorld() {
    const r=run.room, stars=Math.max(1,3-run.hints);
    track('room_complete',{stars});
    run.stars.push(stars);
    run.room++;
    run.hints=run.moves=0;
    history=[];
    run.puzzle=G.fresh(run.room)??null;
    save();
    if(run.room===titles.length){
      track('game_completed',{total_stars:total(),total_time_sec:run.seconds});
      sound('playEscapeFinalChord');
      return finale();
    }
    sound('playResonanceSuccess');
    screen('reward',scenes[r],`<section class="result"><div class="burst">${icon(badges[r])}</div>
      <p class="eyebrow">${titles[r]} cleared</p><h2>${rewards[r]}</h2>
      <p class="stars" aria-label="${stars} ${stars===1?'star':'stars'}">${'★'.repeat(stars)+'☆'.repeat(3-stars)}</p>
      <p>${stories[r+1]}</p>${button('map','View route','map','primary')}</section>`);
  }
  const total=()=>run.stars.reduce((a,b)=>a+b,0);
  function finale() {
    screen('finale','out',`<div class="launch" aria-hidden="true"><div class="lit-tree">⭐${G.tree.map(row=>`<div>${'✦'.repeat(bulbs(row))}</div>`).join('')}</div></div>
      <div class="confetti" aria-hidden="true">${Array.from({length:70},(_,i)=>`<i style="left:${Math.random()*100}%;background:${colors[i%colors.length]};animation-delay:${Math.random()*2}s"></i>`).join('')}</div>
      <section class="intro"><p class="eyebrow">All seven worlds restored</p>${logo('YOU','ESCAPED!','You escaped!')}
      <div class="stamps">${badges.map((name,i)=>`<span role="img" aria-label="${rewards[i]}, ${run.stars[i]} ${run.stars[i]===1?'star':'stars'}" style="--tone:${colors[i]};--delay:${1.45+i*.13}s">${icon(name)}</span>`).join('')}</div>
      <p class="hook">Home for Christmas. Merry Christmas!</p>
      <p class="score">★ ${total()} / 21 &nbsp; · &nbsp; ${clock()}</p>
      <div class="actions">${button('replay','Play again','play','primary')}${button('share','Share result')}</div>
      <p role="status" id="shared"></p></section>`);
  }
  function modal(title,html) {
    dialog.innerHTML=`<h2 id="topic">${title}</h2>${html}${button('close','Close')}`;
    dialog.showModal();
  }
  function audioLabel() {
    const enabled=sounds?.soundEnabled;
    $('#sound').innerHTML=icon(enabled?'sound':'mute');
    $('#sound').setAttribute('aria-label',enabled?'Mute sound':'Enable sound');
    $('#sound').title=enabled?'Mute sound':'Enable sound';
  }
  async function share() {
    track('share_clicked');
    const text=`I escaped all seven worlds in ${clock()} with ${total()}/21 stars! ${gameUrl}`;
    try {
      if(navigator.share)await navigator.share({text});
      else {await navigator.clipboard.writeText(text); $('#shared').textContent='Result copied.';}
    } catch(err){if(err.name!=='AbortError' && $('#shared'))$('#shared').textContent=text;}
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b || b.disabled)return;
    const {world,act}=b.dataset;
    if(world!=null){
      const n=Number(world);
      if(n===run.room) enter();
      else if(n<run.room) modal(titles[n],`<p>${rewards[n]} · ${'★'.repeat(run.stars[n])}</p><p>${stories[n]}</p>`);
      return;
    }
    if(b.dataset.ring!=null)return move(Number(b.dataset.ring),true);
    if(b.dataset.move!=null)return move(Number(b.dataset.move));
    if(act==='sound'){sounds?.toggleGlobalAudio(); audioLabel();return;}
    if(act==='close'){dialog.close();return;}
    if(act==='help'){modal('How to play',$('#instructions').innerHTML);return;}
    if(act==='share')return share();
    sound('playUiTap');
    switch(act){
      case 'home': home();break;
      case 'replay':
        track('replay_clicked');
        run=null;
        history=[];
        // Start a new journey immediately.
      case 'start':
        if(!run){run=fresh();track('game_start');save();}
        map();break;
      case 'map': map();break;
      case 'enter': enter();break;
      case 'listen': listen();break;
      case 'hint': if(playing){silence();draw();}hint(); break;
      case 'reset':
        silence();
        history.push(run.puzzle);
        if(history.length>100)history.shift();
        run.puzzle=run.room===2?{...run.puzzle,index:0,round:0}:G.fresh(run.room);
        save();draw('Room reset. Undo restores your last move.');break;
      case 'undo':
        silence();
        if(history.length){run.puzzle=history.pop();save();draw('Move undone.');}
        break;
    }
  });
  document.addEventListener('keydown',e=>{
    if(dialog.open || view!=='room' || e.repeat)return;
    if(e.key==='Escape')return map();
    const d=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.key);
    if(run.room===3 && d>=0){e.preventDefault();move(d);}
    if(run.room===2 && /^[1-4]$/.test(e.key))move(Number(e.key)-1);
  });
  let start;
  main.addEventListener('pointerdown',e=>{
    if(!e.target.closest('.field'))return;
    start=[e.clientX,e.clientY];
    e.target.setPointerCapture(e.pointerId);
  });
  main.addEventListener('pointercancel',()=>{start=null;});
  main.addEventListener('pointerup',e=>{
    if(!start)return;
    const x=e.clientX-start[0], y=e.clientY-start[1];
    start=null;
    if(view==='room' && run.room===3 && Math.max(Math.abs(x),Math.abs(y))>18)move(Math.abs(x)>Math.abs(y)?(x>0?1:3):(y>0?2:0));
  });
  let resize;
  window.addEventListener('resize',()=>{
    cancelAnimationFrame(resize);
    resize=requestAnimationFrame(()=>view==='map'?map():OrbitArt.paint($('canvas'),scene));
  });
  setInterval(()=>{
    if(view==='room' && !document.hidden && !dialog.open){
      run.seconds++;
      if(run.seconds%10===0)save();
    }
  },1000);
  window.addEventListener('pagehide',()=>{if(run && view==='room')save();});
  audioLabel();
  home();
})();
