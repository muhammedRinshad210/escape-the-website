const test = require('node:test');
const assert = require('node:assert/strict');
const game = require('../js/planets');
game.worlds.forEach((world,i)=>{
  test(world.name+' has a complete route and reversible history',()=>{
    assert.equal(world.tiles.length,25);
    let state=game.start(i);
    const moves=[];
    while(!game.won(i,state)){
      const action=game.hint(i,state);
      assert.ok(action>=0 && moves.length<50);
      const previous={...state};
      const next=game.move(i,state,action);
      assert.deepEqual(state,previous);
      moves.push(action);
      state=next;
    }
    assert.deepEqual(moves.reduce((s,d)=>game.move(i,s,d),game.start(i)),state);
  });
});
