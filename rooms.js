/* ==========================================================================
   rooms.js — Hand-Inked Watercolor Room Renderer & Interactive Objects
   5 interconnected rooms + Day 4–5 room merging + Day 6 sunlit curtains
   ========================================================================== */

(() => {
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // Deterministic pseudo-random for organic hand-inked wobble (never jitters per frame)
  function hash(n) {
    let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  // Blend hex color toward warm archival paper (#f5efe3) based on memory clarity (0..1)
  function fadeCol(hex, clarity, keepWarm = false) {
    const c = keepWarm ? clamp(clarity * 0.55 + 0.45, 0.35, 1) : clamp(clarity, 0, 1);
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    const pr = 246, pg = 242, pb = 234;
    const rr = Math.round(pr + (r - pr) * c);
    const gg = Math.round(pg + (g - pg) * c);
    const bb = Math.round(pb + (b - pb) * c);
    return `rgb(${rr},${gg},${bb})`;
  }

  function inkStyle(clarity, alpha = 0.72) {
    const a = clamp(alpha * (0.28 + clarity * 0.72), 0.14, 0.85);
    return `rgba(54, 44, 34, ${a.toFixed(3)})`;
  }

  // Hand-inked slightly organic rectangle (watercolor fill + soft double-ink edge)
  function paintBox(ctx, x, y, w, h, fillHex, clarity, opts = {}) {
    const seed = opts.seed || (x * 0.13 + y * 0.29);
    const keepWarm = !!opts.keepWarm;
    const r = opts.radius || 4;
    const fillAlpha = opts.fillAlpha != null ? opts.fillAlpha : (keepWarm ? 0.92 : clamp(0.12 + clarity * 0.82, 0.08, 0.94));

    ctx.save();
    if (fillHex) {
      ctx.globalAlpha = fillAlpha;
      ctx.fillStyle = fadeCol(fillHex, clarity, keepWarm);
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fill();

      // Soft watercolor pigment pooling along bottom edge
      if (clarity > 0.22 && !opts.noWash) {
        const g = ctx.createLinearGradient(x, y, x, y + h);
        g.addColorStop(0, 'rgba(255,252,244,0.16)');
        g.addColorStop(1, 'rgba(60,44,28,0.10)');
        ctx.fillStyle = g;
        ctx.fill();
      }
    }

    // Hand-inked outline with subtle organic wobble
    if (!opts.noStroke) {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = opts.stroke || inkStyle(clarity, opts.inkAlpha || 0.72);
      ctx.lineWidth = opts.lw || 1.65;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const j = (k) => (hash(seed + k) - 0.5) * 2.2;
      ctx.beginPath();
      ctx.moveTo(x + j(1), y + j(2));
      ctx.quadraticCurveTo(x + w * 0.5 + j(3), y + j(4), x + w + j(5), y + j(6));
      ctx.quadraticCurveTo(x + w + j(7), y + h * 0.5 + j(8), x + w + j(9), y + h + j(10));
      ctx.quadraticCurveTo(x + w * 0.5 + j(11), y + h + j(12), x + j(13), y + h + j(14));
      ctx.quadraticCurveTo(x + j(15), y + h * 0.5 + j(16), x + j(1), y + j(2));
      ctx.stroke();
    }
    ctx.restore();
  }

  function paintWindow(ctx, x, y, w, h, clarity, t, opts = {}) {
    const isSunlight = !!opts.sunlight;
    const breeze = opts.breeze || (isSunlight ? 1.4 : 0.45);
    ctx.save();

    // Sky glow inside window
    const sky = ctx.createLinearGradient(x, y, x, y + h);
    if (isSunlight) {
      sky.addColorStop(0, '#fffdf7');
      sky.addColorStop(0.55, '#fdf6e2');
      sky.addColorStop(1, '#f7ebd2');
    } else {
      sky.addColorStop(0, fadeCol('#c9dfea', clarity));
      sky.addColorStop(0.65, fadeCol('#f3e7ca', clarity));
      sky.addColorStop(1, fadeCol('#f7dcb0', clarity));
    }
    ctx.fillStyle = sky;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4);
    ctx.fill();

    // Soft tree canopy outside on earlier days
    if (!isSunlight && clarity > 0.25) {
      ctx.globalAlpha = clarity * 0.55;
      ctx.fillStyle = fadeCol('#88a87e', clarity);
      ctx.beginPath();
      ctx.arc(x + w * 0.28, y + h * 0.62, w * 0.28, 0, Math.PI * 2);
      ctx.arc(x + w * 0.68, y + h * 0.54, w * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Slanting morning sunbeam spilling into the room
    const beam = ctx.createLinearGradient(x, y, x + w * 0.6, y + h * 2.1);
    beam.addColorStop(0, isSunlight ? 'rgba(255,252,238,0.44)' : `rgba(255,244,210,${(0.16 + clarity * 0.14).toFixed(3)})`);
    beam.addColorStop(1, 'rgba(255,250,238,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w * 1.65, y + h * 2.45);
    ctx.lineTo(x - w * 0.15, y + h * 2.45);
    ctx.closePath();
    ctx.fill();

    // Window mullions
    ctx.strokeStyle = inkStyle(isSunlight ? 0.28 : clarity, 0.6);
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y);
    ctx.lineTo(x + w * 0.5, y + h);
    ctx.moveTo(x, y + h * 0.52);
    ctx.lineTo(x + w, y + h * 0.52);
    ctx.stroke();

    // Sheer white curtains gently billowing in the breeze
    const swayL = Math.sin(t * 1.15) * 14 * breeze + Math.sin(t * 0.6) * 6 * breeze;
    const swayR = Math.cos(t * 1.05 + 0.8) * 16 * breeze + Math.sin(t * 0.5) * 7 * breeze;
    ctx.fillStyle = isSunlight ? 'rgba(255,255,252,0.88)' : 'rgba(255,252,245,0.72)';
    ctx.strokeStyle = inkStyle(isSunlight ? 0.3 : clarity, 0.35);
    ctx.lineWidth = 1.2;

    // Left curtain
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 4);
    ctx.lineTo(x + w * 0.28, y - 4);
    ctx.bezierCurveTo(x + w * 0.24 + swayL * 0.6, y + h * 0.45, x + w * 0.34 + swayL, y + h * 0.82, x + w * 0.18 + swayL * 1.15, y + h + 16);
    ctx.lineTo(x - 10 + swayL * 0.4, y + h + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right curtain
    ctx.beginPath();
    ctx.moveTo(x + w + 6, y - 4);
    ctx.lineTo(x + w * 0.72, y - 4);
    ctx.bezierCurveTo(x + w * 0.76 + swayR * 0.6, y + h * 0.45, x + w * 0.66 + swayR, y + h * 0.82, x + w * 0.82 + swayR * 1.15, y + h + 16);
    ctx.lineTo(x + w + 10 + swayR * 0.4, y + h + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function paintDoor(ctx, x, y, w, h, clarity, hovered, label) {
    ctx.save();
    paintBox(ctx, x, y, w, h, hovered ? '#e9dcc6' : '#dfd2bc', clarity, { radius: 3, seed: x + y });
    // Inner panels
    ctx.strokeStyle = inkStyle(clarity, 0.42);
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x + w * 0.16, y + h * 0.08, w * 0.68, h * 0.34);
    ctx.strokeRect(x + w * 0.16, y + h * 0.50, w * 0.68, h * 0.38);
    // Brass doorknob
    ctx.fillStyle = fadeCol('#c99a45', clarity, true);
    ctx.beginPath();
    ctx.arc(x + w * 0.82, y + h * 0.54, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (hovered && label) {
      ctx.fillStyle = inkStyle(0.9, 0.75);
      ctx.font = 'italic 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + w * 0.5, y - 8);
    }
    ctx.restore();
  }

  function paintStickyNote(ctx, x, y, sz, clarity, hovered) {
    ctx.save();
    ctx.translate(x + sz * 0.5, y + sz * 0.5);
    ctx.rotate(-0.08);
    // Yellow sticky notes resist fading much longer — Clara's warm anchor
    const warmClarity = clamp(clarity * 0.45 + 0.55, 0.52, 1);
    ctx.fillStyle = fadeCol(hovered ? '#fef08a' : '#fae682', warmClarity, true);
    ctx.shadowColor = 'rgba(60,44,18,0.18)';
    ctx.shadowBlur = hovered ? 10 : 5;
    ctx.fillRect(-sz * 0.5, -sz * 0.5, sz, sz);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(84,66,30,0.45)';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(-sz * 0.5, -sz * 0.5, sz, sz);
    // Tiny handwritten squiggles
    ctx.strokeStyle = 'rgba(72,54,28,0.45)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-sz * 0.32, -sz * 0.18 + i * (sz * 0.2));
      ctx.lineTo(sz * (0.28 - i * 0.08), -sz * 0.18 + i * (sz * 0.2));
      ctx.stroke();
    }
    ctx.restore();
  }

  // Room definitions in normalized virtual coordinates (1000 x 600 stage)
  const ROOM_NAMES = {
    bedroom:  ['Bedroom', 'Bedroom', 'My Room', 'A bedroom…', '…', ''],
    kitchen:  ['Kitchen', 'Kitchen', 'The Kitchen?', 'Warm room', '…', ''],
    hallway:  ['Hallway', 'Hallway', 'The Hall', 'Doors…', '…', ''],
    living:   ['Living Room', 'Living Room', 'Sitting Room', 'Music room', '…', ''],
    porch:    ['Sun Porch', 'Sun Porch', 'The Porch', 'By the light', '…', ''],
    sunlight: ['Sun Porch', 'Sun Porch', 'Sun Porch', 'Light', 'Light', ''],
  };

  function getRoomDisplayName(roomId, day) {
    const arr = ROOM_NAMES[roomId] || [''];
    return arr[clamp(day - 1, 0, arr.length - 1)] || '';
  }

  // Build interactive hotspots for a given room + day + game state
  function getRoomHotspots(roomId, state) {
    const d = state.day;
    const spots = [];
    const pick = (arr) => arr[clamp(d - 1, 0, arr.length - 1)];

    if (roomId === 'bedroom') {
      // Glasses are on nightstand on Day 1, moved to Kitchen on Day 2+, then fade
      if (d === 1 && !state.tasks.glasses) {
        spots.push({
          id: 'glasses',
          x: 690, y: 365, w: 68, h: 42,
          label: pick(['Reading Glasses', 'My Glasses', 'Glasses?', '…', '…', '']),
          kind: 'glasses',
        });
      }
      spots.push({
        id: 'bed',
        x: 240, y: 315, w: 390, h: 175,
        label: pick(['Your Bed', 'Your Bed', 'Soft Quilt', 'A place to rest', 'Rest', '']),
        kind: 'bed',
      });
      spots.push({
        id: 'mirror-note',
        x: 118, y: 236, w: 40, h: 40,
        label: pick(["Clara's Note", "Clara's Note", 'Yellow Note', 'Note in familiar handwriting', 'Yellow paper', '']),
        kind: 'note',
        noteKey: 'bedroom',
      });
      spots.push({
        id: 'bed-window',
        x: 345, y: 92, w: 210, h: 175,
        label: pick(['Morning Window', 'Morning Window', 'Curtains', 'Bright light', 'Light', '']),
        kind: 'window',
      });
      spots.push({
        id: 'door-to-hall',
        x: 825, y: 170, w: 110, h: 270,
        label: pick(['To Hallway', 'To Hallway', 'Hallway', 'Doorway', '…', '']),
        kind: 'door',
        target: 'hallway',
      });
    } else if (roomId === 'kitchen') {
      // Day 2+: Reading glasses mysteriously ended up on the kitchen counter!
      if (d >= 2 && d <= 4 && !state.tasks.glasses) {
        spots.push({
          id: 'glasses',
          x: 525, y: 306, w: 68, h: 42,
          label: pick(['Reading Glasses', 'Reading Glasses (here?)', 'My Glasses?', 'Silver frames', '…', '']),
          kind: 'glasses',
        });
      }
      spots.push({
        id: 'kettle',
        x: 280, y: 245, w: 92, h: 86,
        label: pick(['Brass Kettle', 'Brass Kettle', 'Silver kettle?', 'Warm metal pot', '…', '']),
        kind: 'kettle',
      });
      spots.push({
        id: 'tea-mug',
        x: 410, y: 282, w: 68, h: 64,
        label: pick(['Blue Tea Tin & Mug', 'Tea & Mug', 'Blue tin', 'A warm cup', '…', '']),
        kind: 'mug',
      });
      spots.push({
        id: 'fridge-note',
        x: 724, y: 215, w: 42, h: 42,
        label: pick(["Clara's Note on Fridge", "Clara's Note", 'Yellow Note', 'Note on the white door', 'Yellow paper', '']),
        kind: 'note',
        noteKey: 'kitchen',
      });
      spots.push({
        id: 'door-to-hall',
        x: 58, y: 170, w: 108, h: 270,
        label: pick(['To Hallway', 'To Hallway', 'Hallway', 'Doorway', '…', '']),
        kind: 'door',
        target: 'hallway',
      });
    } else if (roomId === 'hallway') {
      spots.push({
        id: 'photo-1',
        x: 275, y: 145, w: 108, h: 128,
        label: pick(['Clara & You, 1994', 'Clara at the beach', 'A summer photo', 'Two people smiling', 'Warm shapes', '']),
        kind: 'photo',
        photoIdx: 0,
      });
      spots.push({
        id: 'photo-2',
        x: 446, y: 130, w: 108, h: 138,
        label: pick(['Wedding Portrait', 'Our Wedding Day', 'Old Portrait', 'Someone I loved', 'Faded frame', '']),
        kind: 'photo',
        photoIdx: 1,
      });
      spots.push({
        id: 'photo-3',
        x: 618, y: 152, w: 104, h: 122,
        label: pick(['The Porch in Autumn', 'Our House', 'An autumn porch', 'Sunlight on wood', '…', '']),
        kind: 'photo',
        photoIdx: 2,
      });
      spots.push({
        id: 'door-to-bed',
        x: 56, y: 172, w: 104, h: 268,
        label: pick(['Bedroom', 'Bedroom', 'Bedroom?', 'Door', '…', '']),
        kind: 'door',
        target: 'bedroom',
      });
      spots.push({
        id: 'door-to-kitchen',
        x: 840, y: 172, w: 104, h: 268,
        label: pick(['Kitchen', 'Kitchen', 'Kitchen?', 'Door', '…', '']),
        kind: 'door',
        target: 'kitchen',
      });
      spots.push({
        id: 'door-to-living',
        x: 452, y: 310, w: 98, h: 134,
        label: pick(['Living Room', 'Living Room', 'Music Room?', 'Through here', '…', '']),
        kind: 'door',
        target: 'living',
      });
    } else if (roomId === 'living') {
      spots.push({
        id: 'record',
        x: 215, y: 280, w: 138, h: 98,
        label: pick(['Record Player', 'Record Player', 'Our Old Record', 'The Familiar Melody', 'The Song', '']),
        kind: 'record',
      });
      spots.push({
        id: 'fern',
        x: 568, y: 245, w: 102, h: 132,
        label: pick(['Window Fern', 'Green Fern', 'Houseplant', 'Green leaves', '…', '']),
        kind: 'fern',
      });
      spots.push({
        id: 'armchair',
        x: 382, y: 325, w: 152, h: 155,
        label: pick(['Reading Chair', 'Armchair', 'Soft Chair', 'Sit and listen', 'Rest', '']),
        kind: 'armchair',
      });
      spots.push({
        id: 'door-to-porch',
        x: 795, y: 155, w: 126, h: 285,
        label: pick(['Sun Porch', 'Sun Porch', 'Toward the Light', 'Bright Door', 'Light', '']),
        kind: 'door',
        target: 'porch',
      });
      spots.push({
        id: 'door-to-hall',
        x: 56, y: 172, w: 100, h: 268,
        label: pick(['Hallway', 'Hallway', 'Hallway?', 'Back inside', '…', '']),
        kind: 'door',
        target: 'hallway',
      });
    } else if (roomId === 'porch') {
      spots.push({
        id: 'porch-curtains',
        x: 270, y: 78, w: 460, h: 280,
        label: pick(['Sunlit Curtains', 'Warm Breeze', 'Open Curtains', 'White light', 'Sunlight', '']),
        kind: 'curtains',
      });
      spots.push({
        id: 'porch-note',
        x: 760, y: 318, w: 42, h: 42,
        label: pick(["Clara's Porch Note", "Clara's Note", 'Yellow Note', 'A folded note', 'Yellow paper', '']),
        kind: 'note',
        noteKey: 'porch',
      });
      spots.push({
        id: 'wicker-chair',
        x: 130, y: 310, w: 150, h: 165,
        label: pick(['Porch Chair', 'Wicker Chair', 'Sit in the Sun', 'Warm chair', 'Rest', '']),
        kind: 'armchair',
      });
      spots.push({
        id: 'door-to-living',
        x: 842, y: 172, w: 102, h: 268,
        label: pick(['Living Room', 'Living Room', 'Inside?', 'Doorway', '…', '']),
        kind: 'door',
        target: 'living',
      });
    } else if (roomId === 'sunlight') {
      spots.push({
        id: 'final-curtains',
        x: 250, y: 60, w: 500, h: 360,
        label: '',
        kind: 'final-curtains',
      });
    }

    return spots;
  }

  // Draw the entire room scene onto the canvas (virtual 1000x600 coordinate space)
  function renderRoom(ctx, w, h, state, t, hoverId, dustMotes) {
    const d = state.day;
    const roomId = state.room;
    // Base clarity drops each morning: Day 1 = 1.0, Day 2 = 0.84, Day 3 = 0.62, Day 4 = 0.40, Day 5 = 0.22, Day 6 = 0.08
    const baseClarity = [1.0, 0.84, 0.62, 0.40, 0.22, 0.08][clamp(d - 1, 0, 5)];
    const glassBoost = state.tasks.glasses ? 0.08 : 0;

    // Fit 1000x600 virtual room cleanly on both desktop landscape and mobile portrait (never crop objects on phones!)
    const scale = w < h ? (w / 960) : Math.max(w / 1000, h / 600);
    const ox = (w - 1000 * scale) * 0.5;
    const oy = (h - 600 * scale) * 0.5;

    // Warm archival paper backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, d >= 6 ? '#fdfbf6' : '#f7f1e5');
    bgGrad.addColorStop(1, d >= 6 ? '#f8f5ee' : '#ede3cf');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    // Wall & Floor plane (extended vertically so portrait mobile screens fill seamlessly top-to-bottom)
    const wallCols = {
      bedroom: '#efe4cf',
      kitchen: '#e8eadb',
      hallway: '#ece2d0',
      living:  '#eee2cc',
      porch:   '#f2ebd9',
      sunlight:'#fbf9f3',
    };
    const floorCols = {
      bedroom: '#c7a47b',
      kitchen: '#cbbba0',
      hallway: '#b9936a',
      living:  '#be986e',
      porch:   '#d2b692',
      sunlight:'#f4efe4',
    };

    const roomClarity = clamp(baseClarity + glassBoost, 0.06, 1);

    // Wall wash
    ctx.fillStyle = fadeCol(wallCols[roomId] || '#efe4cf', roomClarity);
    ctx.fillRect(-200, -900, 1400, 1342);

    // Floor wash + subtle plank lines
    ctx.fillStyle = fadeCol(floorCols[roomId] || '#c7a47b', roomClarity);
    ctx.fillRect(-200, 442, 1400, 1100);
    ctx.strokeStyle = inkStyle(roomClarity, 0.24);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 442);
    ctx.lineTo(1000, 442);
    ctx.stroke();
    if (d <= 4) {
      ctx.strokeStyle = inkStyle(roomClarity, 0.14);
      for (let i = 1; i <= 5; i++) {
        const fy = 442 + i * 28;
        ctx.beginPath();
        ctx.moveTo(0, fy);
        ctx.lineTo(1000, fy);
        ctx.stroke();
      }
    }

    // DAY 4 & 5: ROOM MERGING — ghosted architectural echoes from another room bleed softly onto the wall!
    if ((d === 4 || d === 5) && roomId !== 'sunlight') {
      ctx.save();
      ctx.globalAlpha = d === 4 ? 0.22 : 0.32;
      if (roomId === 'kitchen' || roomId === 'bedroom') {
        // Ghosted Porch curtains bleeding onto the wall
        paintWindow(ctx, 560, 72, 260, 185, 0.35, t, { breeze: 0.9 });
      } else if (roomId === 'hallway' || roomId === 'living') {
        // Ghosted Bed silhouette & floating doorway echo
        paintBox(ctx, 160, 325, 280, 115, '#c69d78', 0.28, { seed: 901 });
      } else if (roomId === 'porch') {
        // Ghosted Kitchen kettle & hallway frames in the mist
        paintBox(ctx, 380, 120, 88, 108, '#d9c8b0', 0.25, { seed: 902 });
        paintBox(ctx, 520, 116, 88, 108, '#d9c8b0', 0.25, { seed: 903 });
      }
      ctx.restore();
    }

    // Helper: object-level clarity warms briefly when recently clicked or hovered!
    const objClarity = (id, keepWarm = false) => {
      const warmUntil = (state.warmObjects && state.warmObjects[id]) || 0;
      const warmBoost = warmUntil > t ? clamp((warmUntil - t) / 4, 0, 0.42) : 0;
      const hoverBoost = hoverId === id ? 0.14 : 0;
      return clamp(roomClarity + warmBoost + hoverBoost, keepWarm ? 0.45 : 0.08, 1);
    };

    /* ==================== ROOM-SPECIFIC PAINTING ==================== */
    if (roomId === 'bedroom') {
      // Sunlit window behind bed
      paintWindow(ctx, 345, 92, 210, 175, objClarity('bed-window'), t, { breeze: 0.4 + d * 0.14 });

      // Tall wooden mirror on left with Clara's sticky note
      paintBox(ctx, 84, 145, 104, 240, '#c8b294', roomClarity, { radius: 8, seed: 11 });
      paintBox(ctx, 96, 158, 80, 214, '#e6eef0', roomClarity * 0.85, { radius: 4, seed: 12 });
      paintStickyNote(ctx, 118, 236, 40, objClarity('mirror-note', true), hoverId === 'mirror-note');

      // Warm quilted bed
      const bc = objClarity('bed');
      paintBox(ctx, 240, 285, 390, 56, '#9c7352', bc, { radius: 6, seed: 21 }); // Headboard
      paintBox(ctx, 252, 326, 366, 145, '#d6996b', bc, { radius: 10, seed: 22 }); // Warm terracotta quilt
      paintBox(ctx, 268, 305, 140, 48, '#fbf7ee', bc, { radius: 12, seed: 23 }); // Pillow 1
      paintBox(ctx, 430, 305, 140, 48, '#fbf7ee', bc, { radius: 12, seed: 24 }); // Pillow 2

      // Nightstand + lamp
      paintBox(ctx, 668, 376, 108, 92, '#ad835a', roomClarity, { radius: 4, seed: 25 });
      paintBox(ctx, 704, 300, 42, 46, '#f6e2b3', roomClarity, { radius: 6, seed: 26 }); // Lamp shade

      // Reading glasses on nightstand (Day 1 only!)
      if (d === 1 && !state.tasks.glasses) {
        drawGlasses(ctx, 696, 372, objClarity('glasses', true), hoverId === 'glasses');
      }

      // Doorway to Hallway
      paintDoor(ctx, 825, 170, 110, 270, objClarity('door-to-hall'), hoverId === 'door-to-hall', d <= 3 ? 'Hallway' : '');
    } else if (roomId === 'kitchen') {
      // Door to hallway on left
      paintDoor(ctx, 58, 170, 108, 270, objClarity('door-to-hall'), hoverId === 'door-to-hall', d <= 3 ? 'Hallway' : '');

      // Kitchen window over counter
      paintWindow(ctx, 360, 82, 230, 155, roomClarity, t, { breeze: 0.35 + d * 0.14 });

      // Countertop & cabinets
      paintBox(ctx, 215, 336, 440, 118, '#d4c3a3', roomClarity, { radius: 4, seed: 31 });
      paintBox(ctx, 208, 324, 454, 18, '#a8825a', roomClarity, { radius: 3, seed: 32 });

      // Brass Kettle
      const kc = objClarity('kettle');
      ctx.save();
      ctx.fillStyle = fadeCol(state.tasks.tea ? '#e6a64c' : '#cfa052', kc);
      ctx.strokeStyle = inkStyle(kc, 0.78);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(325, 294, 30, Math.PI, 0);
      ctx.lineTo(358, 324);
      ctx.lineTo(292, 324);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Spout & handle
      ctx.beginPath();
      ctx.moveTo(352, 298);
      ctx.lineTo(372, 276);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(325, 268, 22, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      // Gentle steam wisps if tea was made!
      if (state.tasks.tea) {
        ctx.strokeStyle = 'rgba(255,252,244,0.65)';
        ctx.lineWidth = 1.6;
        for (let s = 0; s < 3; s++) {
          const sy = 250 - ((t * 16 + s * 14) % 34);
          ctx.beginPath();
          ctx.moveTo(368 + s * 4, sy + 12);
          ctx.quadraticCurveTo(362 + Math.sin(t * 2 + s) * 6, sy, 370 + s * 4, sy - 10);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Blue Tea Tin & Mug
      const mc = objClarity('tea-mug');
      paintBox(ctx, 412, 276, 34, 48, '#5b82a6', mc, { radius: 4, seed: 34 });
      paintBox(ctx, 454, 294, 28, 30, '#f5efe3', mc, { radius: 5, seed: 35 });

      // Reading glasses misplaced in Kitchen on Days 2–4!
      if (d >= 2 && d <= 4 && !state.tasks.glasses) {
        drawGlasses(ctx, 532, 314, objClarity('glasses', true), hoverId === 'glasses');
      }

      // Cream Vintage Fridge + Clara's Sticky Note
      paintBox(ctx, 692, 146, 175, 302, '#ede6d6', roomClarity, { radius: 14, seed: 36 });
      ctx.strokeStyle = inkStyle(roomClarity, 0.35);
      ctx.beginPath();
      ctx.moveTo(692, 260);
      ctx.lineTo(867, 260);
      ctx.stroke();
      paintStickyNote(ctx, 724, 215, 42, objClarity('fridge-note', true), hoverId === 'fridge-note');
    } else if (roomId === 'hallway') {
      paintDoor(ctx, 56, 172, 104, 268, objClarity('door-to-bed'), hoverId === 'door-to-bed', d <= 3 ? 'Bedroom' : '');
      paintDoor(ctx, 840, 172, 104, 268, objClarity('door-to-kitchen'), hoverId === 'door-to-kitchen', d <= 3 ? 'Kitchen' : '');
      paintDoor(ctx, 452, 310, 98, 134, objClarity('door-to-living'), hoverId === 'door-to-living', d <= 3 ? 'Living' : '');

      // 3 Framed Family Photos — faces gently blur into watercolor smudges as days advance!
      const frames = [
        { id: 'photo-1', x: 275, y: 145, w: 108, h: 128, bg: '#bfd8e6', p1: '#c87e62', p2: '#e2b56e' },
        { id: 'photo-2', x: 446, y: 130, w: 108, h: 138, bg: '#ead9be', p1: '#6e7b8a', p2: '#f6f0e4' },
        { id: 'photo-3', x: 618, y: 152, w: 104, h: 122, bg: '#e3c08f', p1: '#869e74', p2: '#c57a52' },
      ];
      for (const fr of frames) {
        const fc = objClarity(fr.id);
        paintBox(ctx, fr.x, fr.y, fr.w, fr.h, '#7e6145', fc, { radius: 3, seed: fr.x });
        paintBox(ctx, fr.x + 9, fr.y + 9, fr.w - 18, fr.h - 18, fr.bg, fc, { radius: 1, noStroke: true });
        // Silhouettes / faces inside the frame
        ctx.save();
        ctx.globalAlpha = clamp(0.18 + fc * 0.72, 0.14, 0.88);
        // Shoulders
        ctx.fillStyle = fadeCol(fr.p1, fc);
        ctx.beginPath();
        ctx.arc(fr.x + fr.w * 0.38, fr.y + fr.h * 0.76, 18, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = fadeCol(fr.p2, fc);
        ctx.beginPath();
        ctx.arc(fr.x + fr.w * 0.64, fr.y + fr.h * 0.78, 16, Math.PI, 0);
        ctx.fill();
        // Heads (crisp on Day 1–2, softly blurred smudges on Day 3–5!)
        const blur = d >= 3 ? (d - 2) * 3.5 : 0;
        ctx.fillStyle = fadeCol('#e7c3a0', fc);
        ctx.shadowColor = fadeCol('#e7c3a0', fc);
        ctx.shadowBlur = blur;
        ctx.beginPath();
        ctx.arc(fr.x + fr.w * 0.38, fr.y + fr.h * 0.50, 12, 0, Math.PI * 2);
        ctx.arc(fr.x + fr.w * 0.64, fr.y + fr.h * 0.54, 10.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        // Eyes & gentle smiles only visible on Days 1–2!
        if (d <= 2) {
          ctx.fillStyle = 'rgba(54,44,34,0.65)';
          ctx.beginPath();
          ctx.arc(fr.x + fr.w * 0.35, fr.y + fr.h * 0.49, 1.3, 0, Math.PI * 2);
          ctx.arc(fr.x + fr.w * 0.41, fr.y + fr.h * 0.49, 1.3, 0, Math.PI * 2);
          ctx.arc(fr.x + fr.w * 0.61, fr.y + fr.h * 0.53, 1.2, 0, Math.PI * 2);
          ctx.arc(fr.x + fr.w * 0.67, fr.y + fr.h * 0.53, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    } else if (roomId === 'living') {
      paintDoor(ctx, 56, 172, 100, 268, objClarity('door-to-hall'), hoverId === 'door-to-hall', d <= 3 ? 'Hallway' : '');
      paintWindow(ctx, 795, 155, 126, 285, objClarity('door-to-porch'), t, { breeze: 0.6 + d * 0.16 });

      // Side table + Vintage Record Player (holds warm color longest!)
      const rc = objClarity('record', true);
      paintBox(ctx, 200, 358, 168, 96, '#9c734c', roomClarity, { radius: 4, seed: 41 });
      paintBox(ctx, 215, 294, 138, 66, '#7b5336', rc, { radius: 6, seed: 42, keepWarm: true });
      // Spinning vinyl record
      ctx.save();
      ctx.translate(284, 326);
      ctx.fillStyle = fadeCol('#2d2926', rc, true);
      ctx.beginPath();
      ctx.ellipse(0, 0, 44, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fadeCol('#d97742', rc, true);
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Floating gentle musical notes when record is playing!
      if (state.tasks.record) {
        ctx.fillStyle = 'rgba(138, 96, 52, 0.72)';
        ctx.font = '18px Georgia, serif';
        const ny1 = -28 - ((t * 14) % 42);
        const ny2 = -18 - (((t + 1.4) * 14) % 42);
        ctx.fillText('♪', -12 + Math.sin(t * 2) * 8, ny1);
        ctx.fillText('♫', 18 + Math.cos(t * 1.7) * 8, ny2);
      }
      ctx.restore();

      // Reading Armchair
      const ac = objClarity('armchair');
      paintBox(ctx, 386, 328, 146, 134, '#c48358', ac, { radius: 18, seed: 43 });
      paintBox(ctx, 376, 382, 26, 80, '#ad6d44', ac, { radius: 10, seed: 44 });
      paintBox(ctx, 514, 382, 26, 80, '#ad6d44', ac, { radius: 10, seed: 45 });

      // Potted Fern on stand
      const fc = objClarity('fern');
      paintBox(ctx, 588, 338, 62, 58, '#c6734e', fc, { radius: 6, seed: 46 });
      ctx.save();
      ctx.strokeStyle = fadeCol(state.tasks.fern ? '#4f8a57' : '#6c8c64', fc);
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      for (let i = -3; i <= 3; i++) {
        const ang = -Math.PI * 0.5 + i * 0.28 + Math.sin(t * 1.2 + i) * 0.03;
        ctx.beginPath();
        ctx.moveTo(619, 338);
        ctx.quadraticCurveTo(619 + Math.cos(ang) * 38, 338 + Math.sin(ang) * 44, 619 + Math.cos(ang) * 62, 338 + Math.sin(ang) * 76);
        ctx.stroke();
      }
      ctx.restore();
    } else if (roomId === 'porch') {
      // Wide sunlit porch windows with billowing sheer curtains
      paintWindow(ctx, 270, 78, 460, 280, objClarity('porch-curtains'), t, { breeze: 0.85 + d * 0.16 });

      // Wicker chair
      paintBox(ctx, 134, 322, 144, 146, '#c9a36f', objClarity('wicker-chair'), { radius: 16, seed: 51 });
      // Small side table + Clara's sticky note
      paintBox(ctx, 738, 356, 86, 94, '#b38b5d', roomClarity, { radius: 4, seed: 52 });
      paintStickyNote(ctx, 760, 318, 42, objClarity('porch-note', true), hoverId === 'porch-note');

      paintDoor(ctx, 842, 172, 102, 268, objClarity('door-to-living'), hoverId === 'door-to-living', d <= 3 ? 'Living' : '');
    } else if (roomId === 'sunlight') {
      // DAY 6: Pure sunlit dissolving room — pale pencil outlines & billowing white curtains
      paintWindow(ctx, 250, 52, 500, 385, 0.18, t, { sunlight: true, breeze: 1.55 });
    }

    // Soft floating sunlit dust motes
    ctx.save();
    for (const m of dustMotes) {
      const mx = ((m.x + t * m.vx) % 1000 + 1000) % 1000;
      const my = ((m.y + Math.sin(t * 0.6 + m.p) * 14) % 600 + 600) % 600;
      ctx.fillStyle = d >= 6 ? 'rgba(255,252,238,0.68)' : `rgba(255,244,208,${(0.28 + m.a * 0.35).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();

    // Soft cream fog vignette around outer edges — grows thicker from Day 2 to Day 6
    const fogStrength = [0.05, 0.14, 0.28, 0.44, 0.62, 0.78][clamp(d - 1, 0, 5)];
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.22, w * 0.5, h * 0.5, Math.max(w, h) * 0.76);
    vig.addColorStop(0, 'rgba(247,243,234,0)');
    vig.addColorStop(1, `rgba(247,243,234,${fogStrength.toFixed(3)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // Final dissolve-to-sunlight whiteout on Day 6
    if (state.endingFade > 0) {
      ctx.fillStyle = `rgba(255, 253, 248, ${clamp(state.endingFade, 0, 1).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }

    return { scale, ox, oy };
  }

  function drawGlasses(ctx, x, y, clarity, hovered) {
    ctx.save();
    ctx.strokeStyle = fadeCol(hovered ? '#b45309' : '#574636', clarity, true);
    ctx.lineWidth = 2.2;
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(x + 16, y + 18, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 48, y + 18, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 28, y + 16);
    ctx.lineTo(x + 36, y + 16);
    ctx.stroke();
    ctx.restore();
  }

  window.MemoryRooms = {
    getRoomDisplayName,
    getRoomHotspots,
    renderRoom,
  };
})();
