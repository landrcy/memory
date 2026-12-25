/* ==========================================================================
   game.js — MEMORY Core Loop, 6-Day Narrative Arc & Spatial Erosion
   ========================================================================== */

(() => {
  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  const hud = document.getElementById('hud');
  const dayLabelEl = document.getElementById('day-label');
  const roomLabelEl = document.getElementById('room-label');
  const routineListEl = document.getElementById('routine-list');
  const restBtn = document.getElementById('rest-btn');
  const muteBtn = document.getElementById('mute-btn');
  const soundOnIco = document.getElementById('sound-on-ico');
  const soundOffIco = document.getElementById('sound-off-ico');
  const hoverPill = document.getElementById('hover-pill');
  const thoughtText = document.getElementById('thought-text');
  const navBar = document.getElementById('nav-bar');
  const noteBackdrop = document.getElementById('note-backdrop');
  const noteBody = document.getElementById('note-body');
  const noteSign = document.getElementById('note-sign');
  const noteClose = document.getElementById('note-close');
  const dayVeil = document.getElementById('day-veil');
  const veilDay = document.getElementById('veil-day');
  const veilSub = document.getElementById('veil-sub');
  const titleScreen = document.getElementById('title-screen');
  const startBtn = document.getElementById('start-btn');
  const endScreen = document.getElementById('end-screen');
  const replayBtn = document.getElementById('replay-btn');

  const Audio = window.MemoryAudio;
  const Rooms = window.MemoryRooms;

  const DAY_INTROS = [
    { title: 'Day 1', sub: 'Morning light through the curtains.' },
    { title: 'Day 2', sub: 'Where did I set my glasses?' },
    { title: 'Day 3', sub: 'The hallway feels longer than yesterday.' },
    { title: 'Day 4', sub: 'Doors open where they shouldn’t.' },
    { title: 'Day 5', sub: 'Only the yellow notes and the melody stay clear.' },
    { title: 'Day 6', sub: 'Warm light. An open window.' },
  ];

  // Clara's yellow sticky notes — gently eroding across Days 1 → 5
  const STICKY_NOTES = {
    bedroom: [
      { body: 'Good morning Dad!\nYour glasses are on the nightstand.\nDon’t forget your morning tea.', sign: '— Love, Clara' },
      { body: 'Good morning Dad!\nYou left your glasses in the kitchen last night.\nI’ll call after lunch.', sign: '— Love, Clara' },
      { body: 'Good morning!\nYour glasses are in the… kitchen?\nTea is in the blue tin.', sign: '— C.' },
      { body: 'Morning —\nTea is in the blue tin.\nI love you, don’t worry if it’s foggy.', sign: '— …' },
      { body: 'You are home.\nYou are safe.\nListen to the record.', sign: '' },
    ],
    kitchen: [
      { body: 'Kettle on the left burner.\nEarl Grey is in the blue tin.\nTwo sugars, just how you like it.', sign: '— Clara' },
      { body: 'Tea is in the blue tin.\nThe fern on the living room sill\nneeds a little water today.', sign: '— Clara' },
      { body: 'Blue tin for the warm cup.\nWater the green plant in the\nother room.', sign: '— Cl—' },
      { body: 'Warm cup.\nGreen leaves by the window.\nI’ll be by soon.', sign: '' },
      { body: 'Still warm.\nYou don’t have to remember\neverything today.', sign: '' },
    ],
    porch: [
      { body: 'Remember sitting out here\nlistening to the rain?\nI’ll bring peaches on Sunday.', sign: '— Love, Clara' },
      { body: 'The breeze feels so nice out here.\nPut the old record on\nif the house feels too quiet.', sign: '— Clara' },
      { body: 'Sit by the curtains\nif you get turned around.\nThe song will help.', sign: '— C.' },
      { body: 'The wind is warm today.\nJust sit a moment.', sign: '' },
      { body: 'Follow the light.', sign: '' },
    ],
  };

  // Routine task labels quietly forget words from Day 1 to Day 5
  const ROUTINE_LABELS = {
    glasses: ['Put on your reading glasses', 'Find your reading glasses', 'Find… my glasses?', 'Something for my eyes', ''],
    tea:     ['Boil the kettle & make tea', 'Make a cup of tea', 'Make something warm', 'Blue tin…', ''],
    fern:    ['Water the window fern', 'Water the green fern', 'Water the… plant', 'Green leaves', ''],
    record:  ['Play the old record', 'Play the familiar record', 'Put on the song', 'Listen to the melody', 'Listen'],
    note:    ["Read Clara's note", "Read Clara's note", 'Read the yellow note', 'Yellow paper', ''],
  };

  const DAY_TASKS = {
    1: ['glasses', 'tea', 'fern', 'record'],
    2: ['glasses', 'tea', 'fern', 'note'],
    3: ['glasses', 'tea', 'record', 'note'],
    4: ['tea', 'record', 'note'],
    5: ['record', 'note'],
    6: [],
  };

  // Room doorway connections (Days 1–2 accurate; Days 3–5 subtly swap & loop!)
  const ROOM_EXITS = {
    bedroom: ['hallway'],
    kitchen: ['hallway'],
    hallway: ['bedroom', 'kitchen', 'living'],
    living:  ['hallway', 'porch'],
    porch:   ['living'],
    sunlight: [],
  };

  let state = null;
  let w = 1000, h = 600;
  let view = { scale: 1, ox: 0, oy: 0 };
  let hoverSpot = null;
  let thoughtTimer = null;
  let transitioning = false;
  let started = false;
  let doorStepsOnDay = 0;

  // Ambient floating sunlit dust motes
  const dustMotes = Array.from({ length: 34 }, () => ({
    x: Math.random() * 1000,
    y: Math.random() * 600,
    r: 1.1 + Math.random() * 2.1,
    vx: 3 + Math.random() * 6,
    p: Math.random() * Math.PI * 2,
    a: Math.random(),
  }));

  function freshState() {
    return {
      day: 1,
      room: 'bedroom',
      tasks: { glasses: false, tea: false, fern: false, record: false, note: false },
      warmObjects: {},
      interactionsToday: 0,
      endingTriggered: false,
      endingFade: 0,
    };
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  function showThought(text, ms = 4200) {
    if (!text) return;
    thoughtText.textContent = text;
    thoughtText.classList.add('is-visible');
    if (thoughtTimer) clearTimeout(thoughtTimer);
    thoughtTimer = setTimeout(() => {
      thoughtText.classList.remove('is-visible');
    }, ms);
  }

  function updateHUD() {
    const d = state.day;
    dayLabelEl.textContent = d <= 4 ? `Day ${d}` : d === 5 ? 'Day …' : '';
    roomLabelEl.textContent = Rooms.getRoomDisplayName(state.room, d);

    // On Day 6, fade HUD away completely for pure quiet presence
    hud.style.opacity = d >= 6 ? '0' : d === 5 ? '0.68' : '1';
    hud.hidden = !started;

    const req = DAY_TASKS[d] || [];
    routineListEl.innerHTML = '';
    let doneCount = 0;
    for (const key of req) {
      const done = !!state.tasks[key];
      if (done) doneCount++;
      const label = ROUTINE_LABELS[key][Math.min(d - 1, ROUTINE_LABELS[key].length - 1)];
      if (!label) continue;
      const li = document.createElement('li');
      if (done) li.className = 'is-done';
      li.innerHTML = `<span class="routine-dot" aria-hidden="true"></span><span></span>`;
      li.querySelector('span:last-child').textContent = label;
      routineListEl.appendChild(li);
    }

    // Show quiet "Rest" button once at least half of today's routine is done (or after 3 interactions) so you're never stuck
    const canRest = d < 6 && (doneCount >= Math.max(1, req.length - 1) || state.interactionsToday >= 4);
    restBtn.hidden = !canRest;
    restBtn.textContent = doneCount >= req.length ? (d === 5 ? 'Close Eyes' : 'Rest for Evening') : 'Rest';

    // Update subtle bottom doorway navigation pills
    updateNavBar();
  }

  function updateNavBar() {
    const exits = ROOM_EXITS[state.room] || [];
    if (!started || state.day >= 6 || !exits.length) {
      navBar.hidden = true;
      navBar.innerHTML = '';
      return;
    }
    navBar.hidden = false;
    navBar.innerHTML = '';
    for (const target of exits) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nav-pill';
      const lbl = state.day <= 3 ? Rooms.getRoomDisplayName(target, state.day) : (state.day === 4 ? 'Through doorway' : '…');
      btn.textContent = `→ ${lbl || 'Doorway'}`;
      btn.addEventListener('click', () => moveThroughDoor(target));
      navBar.appendChild(btn);
    }
  }

  // Spatial erosion: on Days 3–5, doorways quietly loop or lead to unexpected rooms!
  function resolveDoorDestination(intended) {
    const d = state.day;
    doorStepsOnDay++;
    if (d <= 2) return intended;
    if (d === 3 && doorStepsOnDay === 3 && intended === 'hallway') {
      showThought('Wait… I thought that door led to the hall.');
      return 'porch';
    }
    if (d === 4 && doorStepsOnDay % 3 === 0) {
      const pool = ['bedroom', 'kitchen', 'living', 'porch'].filter((r) => r !== state.room);
      const next = pool[(doorStepsOnDay + d) % pool.length];
      showThought('Wasn’t this room just behind me?');
      return next;
    }
    if (d === 5 && doorStepsOnDay % 2 === 0) {
      const pool = ['living', 'porch', 'hallway', 'bedroom'].filter((r) => r !== state.room);
      return pool[doorStepsOnDay % pool.length];
    }
    return intended;
  }

  function moveThroughDoor(intendedTarget) {
    if (transitioning || !noteBackdrop.hidden) return;
    Audio.sfx.door();
    const dest = resolveDoorDestination(intendedTarget);
    state.room = dest;
    hoverSpot = null;
    hoverPill.hidden = true;
    updateHUD();
  }

  function openStickyNote(noteKey) {
    const arr = STICKY_NOTES[noteKey] || STICKY_NOTES.bedroom;
    const item = arr[Math.min(state.day - 1, arr.length - 1)];
    noteBody.textContent = item.body;
    noteSign.textContent = item.sign;
    noteSign.hidden = !item.sign;
    noteClose.textContent = state.day <= 3 ? 'Put it back' : 'Set down';
    noteBackdrop.hidden = false;
    Audio.sfx.paper();
    state.tasks.note = true;
    state.interactionsToday++;
    updateHUD();
  }

  noteClose.addEventListener('click', () => {
    Audio.sfx.paper();
    noteBackdrop.hidden = true;
  });
  noteBackdrop.addEventListener('click', (e) => {
    if (e.target === noteBackdrop) {
      Audio.sfx.paper();
      noteBackdrop.hidden = true;
    }
  });

  function advanceDay(nextDay) {
    if (transitioning) return;
    transitioning = true;
    hoverSpot = null;
    hoverPill.hidden = true;
    const info = DAY_INTROS[Math.min(nextDay - 1, DAY_INTROS.length - 1)];
    veilDay.textContent = nextDay === 6 ? '' : info.title;
    veilSub.textContent = info.sub;
    dayVeil.hidden = false;
    requestAnimationFrame(() => dayVeil.classList.add('is-shown'));

    setTimeout(() => {
      state.day = nextDay;
      state.room = nextDay === 6 ? 'sunlight' : 'bedroom';
      state.tasks = { glasses: false, tea: false, fern: false, record: nextDay >= 5, note: false };
      state.warmObjects = {};
      state.interactionsToday = 0;
      doorStepsOnDay = 0;
      Audio.setDay(nextDay);
      if (nextDay < 5) Audio.setRecordPlaying(false);
      Audio.sfx.morning();
      updateHUD();

      setTimeout(() => {
        dayVeil.classList.remove('is-shown');
        setTimeout(() => {
          dayVeil.hidden = true;
          transitioning = false;
          if (nextDay === 1) showThought('A quiet morning. My glasses should be on the nightstand.');
          else if (nextDay === 2) showThought('Strange… my glasses aren’t by the bed.');
          else if (nextDay === 3) showThought('The sunlight feels softer today.');
          else if (nextDay === 4) showThought('I walked into this room for a reason…');
          else if (nextDay === 5) showThought('That melody… I still know that song.');
          else if (nextDay === 6) showThought('The curtains are moving in the warm breeze.', 6000);
        }, 900);
      }, 1500);
    }, 950);
  }

  function triggerEnding() {
    if (state.endingTriggered) return;
    state.endingTriggered = true;
    Audio.sfx.chime();
    showThought('Warm light. Nothing left to hurry for.', 4500);
    setTimeout(() => {
      endScreen.hidden = false;
      requestAnimationFrame(() => endScreen.classList.add('is-shown'));
    }, 2800);
  }

  function interactSpot(spot) {
    const d = state.day;
    const now = performance.now() / 1000;
    state.warmObjects[spot.id] = now + 5.0;
    state.interactionsToday++;

    if (spot.kind === 'door') {
      moveThroughDoor(spot.target);
      return;
    }

    if (spot.kind === 'note') {
      openStickyNote(spot.noteKey);
      return;
    }

    if (spot.kind === 'glasses') {
      Audio.sfx.ceramic();
      state.tasks.glasses = true;
      const lines = [
        'There they are. Everything looks crisp again.',
        'How did I leave my glasses on the kitchen counter?',
        'Oh… these are mine. The edges look a little clearer.',
        'Warm silver frames. They fit.',
      ];
      showThought(lines[Math.min(d - 1, lines.length - 1)]);
      updateHUD();
      return;
    }

    if (spot.kind === 'kettle') {
      Audio.sfx.kettle();
      state.tasks.tea = true;
      const lines = [
        'The brass kettle whistles softly. Earl Grey in the blue tin.',
        'The kettle is warm. Two sugars, just like always.',
        'Steam rising… I remember liking this smell.',
        'Warm water. A quiet hiss.',
        'Warm.',
      ];
      showThought(lines[Math.min(d - 1, lines.length - 1)]);
      updateHUD();
      return;
    }

    if (spot.kind === 'mug') {
      Audio.sfx.ceramic();
      state.tasks.tea = true;
      showThought(d <= 2 ? 'A warm mug of tea. Still my favorite chipped cup.' : d <= 4 ? 'Blue tin. Warm in my hands.' : 'Warm.');
      updateHUD();
      return;
    }

    if (spot.kind === 'fern') {
      Audio.sfx.water();
      state.tasks.fern = true;
      const lines = [
        'Watered the fern. Clara gave me this pot ten summers ago.',
        'A little water for the fern. The leaves look bright.',
        'Green leaves by the glass. Someone told me not to forget it.',
        'Soft green.',
        '…',
      ];
      showThought(lines[Math.min(d - 1, lines.length - 1)]);
      updateHUD();
      return;
    }

    if (spot.kind === 'record') {
      const next = !Audio.isRecordPlaying();
      Audio.setRecordPlaying(next);
      Audio.sfx.tap();
      if (next) state.tasks.record = true;
      const lines = [
        next ? 'Our old Sunday record. The whole house feels warmer.' : 'Stopped the record for a moment.',
        next ? 'That melody… I’ve hummed it for forty years.' : 'Quiet again.',
        next ? 'I can’t remember the title, only how it feels.' : 'Quiet.',
        next ? 'Yes… this is the one.' : '…',
        'I still know every note of this.',
      ];
      showThought(lines[Math.min(d - 1, lines.length - 1)]);
      updateHUD();
      return;
    }

    if (spot.kind === 'photo') {
      Audio.sfx.tap();
      const lines = [
        ['Clara at seven, holding a seashell.', 'Our wedding day — it rained right after.', 'The porch in October. Golden leaves everywhere.'],
        ['Clara’s laugh… I can almost hear it.', 'We danced in the kitchen that night.', 'Our home in autumn.'],
        ['Her smile is getting hard to picture, but I know I love her.', 'Someone I held close for a long time.', 'Warm wood and afternoon sun.'],
        ['Two warm shapes in the sunlight.', 'A familiar warmth.', 'Somewhere safe.'],
        ['Soft colors.', 'Warmth.', 'Light.'],
      ];
      const set = lines[Math.min(d - 1, lines.length - 1)];
      showThought(set[spot.photoIdx] || 'Warm.');
      return;
    }

    if (spot.kind === 'bed' || spot.kind === 'armchair') {
      Audio.sfx.tap();
      const req = DAY_TASKS[d] || [];
      const doneCount = req.filter((k) => state.tasks[k]).length;
      if (doneCount >= Math.max(1, req.length - 1) || state.interactionsToday >= 4) {
        advanceDay(d + 1);
      } else {
        showThought(d <= 2 ? 'Still early in the morning. I have a few things to do first.' : 'Maybe just one more look around the house first.');
      }
      return;
    }

    if (spot.kind === 'window' || spot.kind === 'curtains') {
      Audio.sfx.chime();
      showThought(d <= 2 ? 'Soft morning air drifting through the sheer curtains.' : d <= 4 ? 'The breeze feels so gentle.' : 'Warm white light.');
      return;
    }

    if (spot.kind === 'final-curtains') {
      triggerEnding();
    }
  }

  function toVirtual(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    const sx = clientX - r.left;
    const sy = clientY - r.top;
    return {
      vx: (sx - view.ox) / view.scale,
      vy: (sy - view.oy) / view.scale,
      sx,
      sy,
    };
  }

  function hitTest(vx, vy) {
    const spots = Rooms.getRoomHotspots(state.room, state);
    for (const sp of spots) {
      if (vx >= sp.x && vx <= sp.x + sp.w && vy >= sp.y && vy <= sp.y + sp.h) {
        return sp;
      }
    }
    return null;
  }

  canvas.addEventListener('pointermove', (e) => {
    if (!started || transitioning || !noteBackdrop.hidden || state.endingTriggered) {
      hoverPill.hidden = true;
      return;
    }
    const { vx, vy, sx, sy } = toVirtual(e.clientX, e.clientY);
    const hit = hitTest(vx, vy);
    hoverSpot = hit;
    if (hit && hit.label) {
      hoverPill.textContent = hit.label;
      hoverPill.style.left = `${sx}px`;
      hoverPill.style.top = `${sy}px`;
      hoverPill.hidden = false;
    } else {
      hoverPill.hidden = true;
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (!started || transitioning || !noteBackdrop.hidden || state.endingTriggered) return;
    Audio.unlock();
    const { vx, vy } = toVirtual(e.clientX, e.clientY);
    const hit = hitTest(vx, vy);
    if (hit) {
      interactSpot(hit);
    } else if (state.day === 6) {
      triggerEnding();
    }
  });

  restBtn.addEventListener('click', () => {
    if (!started || transitioning || state.day >= 6) return;
    Audio.sfx.tap();
    advanceDay(state.day + 1);
  });

  muteBtn.addEventListener('click', () => {
    Audio.unlock();
    const m = Audio.toggleMute();
    soundOnIco.hidden = m;
    soundOffIco.hidden = !m;
  });

  startBtn.addEventListener('click', () => {
    Audio.unlock();
    started = true;
    titleScreen.style.opacity = '0';
    setTimeout(() => { titleScreen.hidden = true; }, 950);
    state = freshState();
    Audio.setDay(1);
    Audio.sfx.morning();
    updateHUD();
    showThought('A quiet morning. My glasses should be on the nightstand.', 5000);
  });

  replayBtn.addEventListener('click', () => {
    Audio.unlock();
    endScreen.classList.remove('is-shown');
    setTimeout(() => { endScreen.hidden = true; }, 950);
    state = freshState();
    Audio.setRecordPlaying(false);
    Audio.setDay(1);
    Audio.sfx.morning();
    updateHUD();
    showThought('A quiet morning. My glasses should be on the nightstand.', 5000);
  });

  // Boot state for ambient background behind title screen
  state = freshState();

  function frame(nowMs) {
    const t = nowMs / 1000;
    if (state.endingTriggered) {
      state.endingFade = Math.min(1, state.endingFade + 0.0085);
    }
    view = Rooms.renderRoom(ctx, w, h, state, t, hoverSpot ? hoverSpot.id : null, dustMotes);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Expose tiny debug hook for verification
  window.MemoryGame = {
    getState: () => state,
    jumpToDay: (d) => advanceDay(d),
  };
})();
