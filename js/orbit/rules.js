/* Pure game rules. Directions are clockwise from north. */
(function (root) {
  'use strict';
  const dirs = ['up', 'right', 'down', 'left'];
  const route = [10, 10, 12, 6, 10, 9, 3, 10, 10];
  const rocks = [19,21,5,10,2];
  const gems = [4, 12];
  const dock = 24;
  const turn = mask => ((mask << 1) & 15) | (mask >> 3);
  function neighbor(cell, d, width) {
    const x = cell % width + [0, 1, 0, -1][d];
    const y = Math.floor(cell / width) + [-1, 0, 1, 0][d];
    return x < 0 || y < 0 || x >= width || y >= width ? -1 : y * width + x;
  }
  function power(tiles) {
    const live = [];
    let cell = 0, entry = 3;
    while (cell >= 0 && !live.includes(cell) && (tiles[cell] & (1 << entry))) {
      live.push(cell);
      const out = Math.log2(tiles[cell] ^ (1 << entry));
      if (cell === 8 && out === 1) return { live, win: true };
      cell = neighbor(cell, out, 3);
      entry = (out + 2) % 4;
    }
    return { live, win: false };
  }
  function bloom(mask, cell) {
    for (const n of [cell, ...dirs.map((_, d) => neighbor(cell, d, 3))]) {
      if (n >= 0) mask ^= 1 << n;
    }
    return mask;
  }
  function slide([cell, cargo], d) {
    for (;;) {
      const next = neighbor(cell, d, 5);
      if (next < 0 || rocks.includes(next)) return [cell, cargo];
      cell = next;
      if (gems.includes(cell)) cargo |= 1 << gems.indexOf(cell);
    }
  }
  function rotate(rings, i) {
    return rings.map((r, j) => (r + (j === i ? 1 : j === i + 1 ? 7 : 0)) % 8);
  }
  // Search small state spaces for a useful hint even after a wrong turn.
  function solve(start, actions, step, done) {
    const queue = [[start, []]], seen = new Set([String(start)]);
    for (const [state, path] of queue) {
      if (done(state)) return path;
      for (let i = 0; i < actions; i++) {
        const next = step(state, i);
        if (seen.has(String(next))) continue;
        seen.add(String(next));
        queue.push([next, [...path, i]]);
      }
    }
    return null;
  }
  function pour([a,b], action) {
    const right = Math.min(a, 3-b);
    const left = Math.min(b, 5-a);
    return [[5,b],[a,3],[a-right,b+right],[a+left,b-left],[0,b],[a,0]][action];
  }
  const tree = [4,14,14,31,4];
  function lights(rows, cell) {
    return rows.map((mask,i) => i === Math.floor(cell/5) ? mask ^ (1 << (cell%5)) : mask);
  }
  function fresh(room) {
    switch (room) {
      case 0: return [10, 5, 3, 12, 5, 6, 9, 5, 10];
      case 1: return [0, 5, 7].reduce(bloom, 511);
      case 2: {
        const notes = [];
        while (notes.length < 7) {
          const n = Math.floor(Math.random() * 4);
          if (n !== notes[notes.length - 1]) notes.push(n);
        }
        return { notes, round: 0, index: 0 };
      }
      case 3: return [0, 0];
      case 4: return [5, 1, 6];
      case 5: return [0,0];
      case 6: return [0,0,0,0,0];
    }
  }
  const melody = p => p.notes.slice(p.round, 3 + p.round * 2);
  function won(room, p) {
    return [() => power(p).win, () => p === 511, () => p.round === 3,
      () => p[0] === dock && p[1] === 3, () => p.every(n => n === 0),
      () => p[0] === 4, () => p.every((row,i) => row === tree[i])][room]();
  }
  function move(room, p, action) {
    switch (room) {
      case 0: return p.map((tile, i) => i === action ? turn(tile) : tile);
      case 1: return bloom(p, action);
      case 2:
        if (melody(p)[p.index] !== action) return { ...p, index: 0 };
        if (p.index + 1 === melody(p).length) return { ...p, round: p.round + 1, index: 0 };
        return { ...p, index: p.index + 1 };
      case 3: return slide(p, action);
      case 4: return rotate(p, action);
      case 5: return pour(p,action);
      case 6: return lights(p,action);
    }
  }
  function guide(room, p) {
    switch (room) {
      case 0: return route.findIndex((t, i) => p[i] !== t);
      case 1: return solve(p, 9, bloom, n => n === 511)[0];
      case 2: return melody(p)[p.index];
      case 3: return solve(p, 4, slide, n => won(3, n))?.[0] ?? -1;
      case 4: return p.findIndex(n => n !== 0);
      case 5: return solve(p,6,pour,state => state[0] === 4)[0];
      case 6: {
        const row = p.findIndex((mask,i) => mask !== tree[i]);
        if (row < 0) return -1;
        const diff = p[row] ^ tree[row];
        return row*5 + Math.log2(diff & -diff);
      }
    }
  }
  const inRange = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  const array = (a, length, max) => Array.isArray(a) && a.length === length && a.every(n => inRange(n, max));
  function valid(room, p) {
    switch (room) {
      case 0: return array(p, 9, 15) && p.every((v,i) =>
        [5,10].includes(route[i]) ? [5,10].includes(v) : [3,6,9,12].includes(v));
      case 1: return inRange(p, 511);
      case 2: return array(p?.notes, 7, 3) && inRange(p.round, 2) && inRange(p.index, 2 + p.round);
      case 3: return array(p, 2, 24) && p[1] <= 3 && !rocks.includes(p[0]);
      case 4: return array(p, 3, 7);
      case 5: return array(p,2,5) && p[1] <= 3;
      case 6: return array(p,5,31);
      default: return false;
    }
  }
  const rules = { tree, dirs, rocks, gems, dock, power, fresh, melody, move, guide, valid, won };
  if (typeof module === 'object') module.exports = rules;
  else root.OrbitRules = rules;
})(globalThis);
