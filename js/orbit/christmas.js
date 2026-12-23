(() => {
  'use strict';
  const snow = document.createElement('div');
  snow.className = 'snow';
  snow.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 38; i++) {
    const flake = document.createElement('i');
    flake.style.left = Math.random() * 100 + '%';
    flake.style.animationDuration = 10 + Math.random() * 12 + 's';
    flake.style.animationDelay = -Math.random() * 22 + 's';
    snow.append(flake);
  }
  document.querySelector('canvas').after(snow);

  function preview(event) {
    const flower = event.target.closest('.garden .pad');
    document.querySelectorAll('.garden .affected').forEach(tile => tile.classList.remove('affected'));
    if (!flower || event.type === 'pointerout' || event.type === 'focusout') return;
    const cell = Number(flower.dataset.move);
    const affected = OrbitRules.move(1, 0, cell);
    document.querySelectorAll('.garden .pad').forEach((tile, index) => {
      tile.classList.toggle('affected', Boolean(affected & (1 << index)));
    });
  }
  for (const type of ['pointerover','pointerout','focusin','focusout']) {
    document.addEventListener(type, preview);
  }

  const panel = document.createElement('dialog');
  panel.className = 'winter';
  panel.setAttribute('aria-labelledby','winter-title');
  document.body.append(panel);
  const gifts = [3, 12, 7, 9, 5, 14, 8, 4, 11];
  const packed = new Set();
  let bells;
  let moves;
  let trail = [0];
  function control(action, label) {
    return `<button data-winter="${action}">${label}</button>`;
  }
  function show(title, body, focus, resetAction) {
    const reset = resetAction ? control(resetAction, 'Reset') : '';
    panel.innerHTML = `<h2 id="winter-title">${title}</h2>${body}
      <div class="winter-actions">${reset}${control('menu','Games')}${control('exit','Close')}</div>`;
    panel.scrollTop = 0;
    if (!panel.open) panel.showModal();
    const target = panel.querySelector(`[data-winter="${focus}"]`) || panel.querySelector('button');
    target.focus({preventScroll:true});
  }
  function menu() {
    show('Christmas games', `<p>Three Christmas Eve puzzles. Closing a puzzle ends that round.</p>
      ${control('trail','🛷 Snow Trail')}${control('gifts','🎁 Pack the sleigh')}${control('bells','🔔 Bell parade')}`);
    panel.querySelector('[data-winter="menu"]').remove();
  }
  function win(title, message, next) {
    window.audioManager?.playResonanceSuccess();
    show(title, `<p>✨ ${message}</p>${control(next,'Next puzzle')}`);
  }
  function snowTrail() {
    const current = trail[trail.length - 1];
    if (current === 12) return win('Gifts delivered!', 'Every doorstep got a Christmas gift.', 'gifts');
    const options = [];
    const squares = Array.from({length:16}, (_, cell) => {
      const distance = Math.abs(cell % 4 - current % 4)
        + Math.abs(Math.floor(cell / 4) - Math.floor(current / 4));
      const home = cell === 12;
      const visited = trail.includes(cell);
      const allowed = !visited && distance === 1 && (!home || trail.length === 15);
      if (allowed) options.push(cell);
      let symbol = '❄';
      let label = 'Snow';
      if (home) { symbol = '🏠'; label = 'Home'; }
      if (visited) { symbol = '🎁'; label = 'Delivered'; }
      if (cell === current) { symbol = '🛷'; label = 'Sleigh'; }
      return `<button data-winter="step${cell}" aria-label="${label} ${cell+1}"
        ${allowed ? '' : 'disabled'}>${symbol}</button>`;
    }).join('');
    const status = options.length ? `${trail.length} / 15 stops · ${trail.length === 15 ? 'Tap home!' : 'Follow the glow'}` : 'Path blocked. Undo a step.';
    show('Snow Trail', `<p>Visit every snow tile once, then go home. Move up, down, left or right.</p>
      <div class="trail">${squares}</div><p role="status">${status}</p>`,
      options.length ? 'step' + options[0] : 'back', 'trail');
    const actions = panel.querySelector('.winter-actions');
    actions.insertAdjacentHTML('afterbegin', control('back','Undo'));
    const undo = actions.firstElementChild;
    undo.disabled = trail.length === 1;
    if (!options.length) undo.focus();
  }
  function pack(focus) {
    const weight = [...packed].reduce((sum, index) => sum + gifts[index], 0);
    if (packed.size === 4 && weight === 30) {
      win('Sleigh ready!', 'Four gifts, exactly 30 kg. Time for takeoff!', 'bells');
      return;
    }
    const choices = gifts.map((weight, i) =>
      `<button data-winter="gift${i}" aria-pressed="${packed.has(i)}" ${packed.size === 4 && !packed.has(i) ? 'disabled' : ''}><span aria-hidden="true">${packed.has(i)?'✓':'🎁'}</span>${weight} kg</button>`
    ).join('');
    let note = packed.size + '/4 gifts · ' + weight + '/30 kg';
    if (packed.size === 4) note += weight > 30 ? ' · Too heavy. Remove one.' : ' · Too light. Remove one.';
    else if (weight >= 30) note += ' · Remove a gift.';
    else note += ' · Need ' + (30 - weight) + ' kg';
    show('Pack the sleigh', `<p>Choose exactly four gifts weighing 30 kg in total. Tap again to remove.</p>
      <div class="choices">${choices}</div><p role="status">${note}</p>`,focus,'gifts');
  }
  function parade(focus) {
    const remaining = bells.reduce((sum, value, i) =>
      sum + bells.slice(i+1).filter(other => other < value).length, 0);
    if (!remaining) {
      win('Bells in tune!', 'You sorted the bells in ' + moves + ' swaps. The shortest tune takes 7.', 'trail');
      return;
    }
    const row = bells.map(n => `<span>🔔<br>${n}</span>`).join('');
    const swaps = bells.slice(1).map((n,i) =>
      `<button data-winter="swap${i}" aria-label="Swap ${bells[i]} and ${n}">⇄</button>`
    ).join('');
    show('Bell parade', `<p>Arrange the bells from 1 to 5. Each arrow swaps the two bells above it. Aim for 7 swaps.</p>
      <div class="line">${row}</div><div class="swaps">${swaps}</div>
      <p role="status">${moves} swaps · ${remaining} pairs out of order</p>`,focus,'bells');
  }
  document.addEventListener('click', event => {
    if (event.target.closest('#christmas')) menu();
  });
  panel.addEventListener('click', event => {
    const action = event.target.closest('button')?.dataset.winter;
    if (!action) return;
    if (action === 'exit') return panel.close();
    if (action === 'menu') return menu();
    if (action === 'trail' || action === 'back' || action.startsWith('step')) {
      if (action === 'trail') trail = [0];
      else if (action === 'back') trail.pop();
      else trail.push(Number(action.slice(4)));
      window.audioManager?.playUiTap();
      return snowTrail();
    }
    if (action === 'gifts') {
      packed.clear();
      return pack();
    }
    if (action === 'bells') {
      bells = [5, 3, 2, 1, 4];
      moves = 0;
      return parade();
    }
    const index = Number(action.slice(4));
    if (action.startsWith('gift')) {
      if (packed.has(index)) packed.delete(index);
      else if (packed.size < 4) packed.add(index);
      window.audioManager?.playUiTap();
      pack(action);
    } else if (action.startsWith('swap')) {
      [bells[index], bells[index+1]] = [bells[index+1], bells[index]];
      moves++;
      window.audioManager?.playResonanceNodeTone(index+1);
      parade(action);
    }
  });
})();
