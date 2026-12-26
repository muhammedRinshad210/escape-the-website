// Coordinates are row-major. Every move and hint uses the same transition rules.
const Planets = (() => {
  const worlds = [
    ['Red Mesa','Step on beacons 1 → 2 → 3, then enter the arch.',
      ['2..#E','.#.3.','...#.','##.#1','S....'], '#ef8558','#853b3a','#302248'],
    ['Tidal Reef','Step on both switches to raise the bridges. Cross to the arch.',
      ['....E','B~~~~','.b.#.','~~A~~','S...a'], '#43e8dc','#096090','#142d5d'],
    ['Ember Rift','Collect three crystals. Each slab falls after you leave it.',
      ['*...E','.#.#.','..*..','.#.#.','S...*'], '#ff6844','#9d202e','#35112f'],
    ['Frostline','Slide until a rock or edge stops you. Grab both crystals and stop at the arch.',
      ['S.#.*','#....','#.*..','....#','.#..E'], '#9eeaff','#34679c','#1b255f'],
    ['Overgrowth','Push the gold crate onto the target ring, then reach the arch.',
      ['..#.E','...O.','.#...','..C..','S..#.'], '#a4ef78','#1c745f','#0e2742'],
    ['Violet Fold','Collect both crystals. Matching portals teleport you across gaps.',
      ['*..~E','.#P~.','~~~Q.','S.P~.','.Q~.*'], '#cf99ff','#743fa7','#201544'],
    ['Helios','Light all three stars together. Each visit flips that star and its neighbors.',
      ['..2.E','.#.#.','1...3','.#.#.','S....'], '#ffd376','#b95836','#341c5a']
  ].map(([name,goal,rows,light,base,sky])=>({name,goal,tiles:rows.join(''),light,base,sky}));
  const dirs = ['Up','Right','Down','Left'];
  function start(i) {
    const map=worlds[i].tiles;
    return {pos:map.indexOf('S'), mask:i===6?2:0, fallen:0, box:map.indexOf('C')};
  }
  function neighbor(pos,d) {
    const next=pos+[-5,1,5,-1][d];
    if(next<0 || next>=25 || Math.abs(next%5-pos%5)>1)return -1;
    return next;
  }
  function complete(i,s) {
    if(i===4)return worlds[i].tiles[s.box]==='O';
    return s.mask===[3,3,7,3,0,3,7][i];
  }
  const won=(i,s)=>complete(i,s) && worlds[i].tiles[s.pos]==='E';
  function move(i,state,d) {
    const map=worlds[i].tiles;
    const s={...state};
    do {
      let next=neighbor(s.pos,d);
      const tile=map[next];
      if(next<0 || '#~'.includes(tile) || (s.fallen & (1<<next)))break;
      if(tile==='A' && !(s.mask&1) || tile==='B' && !(s.mask&2))break;
      if(next===s.box){
        const beyond=neighbor(next,d);
        if(beyond<0 || !'.OS'.includes(map[beyond]))break;
        s.box=beyond;
      }
      if(i===2)s.fallen |= 1<<s.pos;
      if(tile==='*')s.mask |= 1 << map.slice(0,next).split('*').length-1;
      if(tile==='a')s.mask |= 1;
      if(tile==='b')s.mask |= 2;
      if(i===0 && Number(tile)===s.mask+1)s.mask++;
      if(i===6 && '123'.includes(tile))s.mask ^= [3,7,6][Number(tile)-1];
      if(tile==='P'||tile==='Q')next=map.indexOf(tile)===next?map.lastIndexOf(tile):map.indexOf(tile);
      s.pos=next;
    } while(i===3);
    return s.pos===state.pos ? state : s;
  }
  function hint(i,state) {
    const queue=[[state,null]], seen=new Set();
    for(const [s,first] of queue){
      const key=[s.pos,s.mask,s.fallen,s.box].join(',');
      if(seen.has(key))continue;
      seen.add(key);
      if(won(i,s))return first;
      for(let d=0;d<4;d++){
        const next=move(i,s,d);
        if(next!==s)queue.push([next,first??d]);
      }
    }
    return -1;
  }
  return {worlds,dirs,start,move,hint,complete,won};
})();
if(typeof module!=='undefined')module.exports=Planets;
