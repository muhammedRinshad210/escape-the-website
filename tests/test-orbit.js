const assert = require('node:assert/strict');
const test = require('node:test');
const G = require('../js/orbit/rules.js');

function finish(room,puzzle){
  for(let i=0;i<40;++i){
    if(G.won(room,puzzle))return;
    assert.ok(G.valid(room,puzzle));
    const action=G.guide(room,puzzle);
    assert.ok(action>=0);
    puzzle=G.move(room,puzzle,action);
  }
  assert.fail('Hint loop in room '+room);
}
for(let r=0;r<7;r++)test('Room '+(r+1)+' can be finished after a saved move',()=>{
  const p=G.fresh(r);
  assert.equal(G.won(r,p),false);
  assert.equal(G.valid(r,null),false);
  finish(r,JSON.parse(JSON.stringify(G.move(r,p,0))));
});
test('Power requires an uninterrupted cable from input to output',()=>{
  const full=[10,10,12,6,10,9,3,10,10];
  assert.ok(G.won(0,full));
  for(let i=0;i<9;i++)assert.ok(!G.won(0,G.move(0,full,i)));
});
test('All 512 garden states have a solution',()=>{
  for(let n=0;n<=511;n++)finish(1,n);
});
test('Wrong note only resets the current round',()=>{
  const p={...G.fresh(2),round:1,index:2};
  const a=(G.guide(2,p)+1)%4;
  assert.deepEqual(G.move(2,p,a),{...p,index:0});
  assert.deepEqual([0,1,2].map(round=>G.melody({...p,round}).length),[3,4,5]);
});
test('Every reachable ice position can still reach the exit with fuel',()=>{
  const states=new Map([['0,0',[0,0]]]);
  for(const p of states.values()){
    if(G.won(3,p))continue;
    finish(3,p);
    for(let a=0;a<4;a++){
      const q=G.move(3,p,a);
      states.set(String(q),q);
    }
  }
  assert.ok(states.has('24,3'));
  assert.equal(G.won(3,[24,1]),false);
});
test('All 512 ring configurations can align',()=>{
  for(let n=0;n<512;n++)finish(4,[n%8,(n>>3)%8,n>>6]);
});
test('Cocoa hints work after any fill or pour',()=>{
  for(let a=0;a<=5;a++)for(let b=0;b<=3;b++)finish(5,[a,b]);
});
test('The tree guide can remove extra lights and restore missing ones',()=>{
  finish(6,[31,31,31,31,31]);
  assert.equal(G.won(6,[4,14,14,31,4]),true);
});
