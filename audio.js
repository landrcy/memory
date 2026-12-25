/* ==========================================================================
   audio.js — Procedural Felt Piano & Quiet Home Foley for MEMORY
   100% Web Audio API, zero external assets, gentle & warm.
   ========================================================================== */

(() => {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let melodyStep = 0;
  let currentDay = 1;
  let recordPlaying = false;
  let breezeNode = null;
  let breezeGain = null;

  // Tender 16-step F-Major / D-Minor waltz-lullaby motif (MIDI notes)
  // Designed to feel immediately warm, nostalgic, and unmistakable even when thinned on Day 5–6.
  const MELODY = [
    65, 69, 72, 74,  72, 69, 67, 0,
    62, 65, 69, 72,  69, 67, 65, 0,
  ];
  const BASS = [
    53, 0, 60, 0,  57, 0, 55, 0,
    50, 0, 57, 0,  55, 0, 53, 0,
  ];

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function midiToHz(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function playFeltNote(midi, opts = {}) {
    if (muted || !midi) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = opts.when || ac.currentTime;
    const dur = opts.dur || 1.75;
    const vol = opts.vol || 0.085;
    const freq = midiToHz(midi);

    const osc = ac.createOscillator();
    const overtone = ac.createOscillator();
    const filter = ac.createBiquadFilter();
    const gain = ac.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, now);

    // Warm felt low-pass filter — gets even softer on later days
    filter.type = 'lowpass';
    const cutoff = Math.max(520, 1450 - (currentDay - 1) * 145);
    filter.frequency.setValueAtTime(cutoff, now);
    filter.Q.value = 0.7;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(vol * 0.42, now + dur * 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const ovGain = ac.createGain();
    ovGain.gain.value = 0.16;

    osc.connect(filter);
    overtone.connect(ovGain);
    ovGain.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + dur + 0.05);
    overtone.stop(now + dur + 0.05);
  }

  function scheduleNextBeat() {
    if (musicTimer) {
      clearTimeout(musicTimer);
      musicTimer = null;
    }
    if (!recordPlaying && currentDay < 5) return;

    const ac = ensureCtx();
    if (ac && !muted) {
      const idx = melodyStep % MELODY.length;
      const m = MELODY[idx];
      const b = BASS[idx];
      const volScale = recordPlaying ? 1.0 : (currentDay === 6 ? 0.85 : 0.55);

      // On Days 4-6, occasionally drop a passing note gently so the melody feels remembered from afar
      const skipChance = currentDay >= 6 ? 0.22 : currentDay === 5 ? 0.12 : 0;
      if (m && Math.random() > skipChance) {
        playFeltNote(m, { dur: 1.9 + currentDay * 0.18, vol: 0.075 * volScale });
      }
      if (b && currentDay <= 4) {
        playFeltNote(b, { dur: 2.3, vol: 0.048 * volScale });
      } else if (b && currentDay === 5 && idx % 4 === 0) {
        playFeltNote(b, { dur: 2.8, vol: 0.038 * volScale });
      }
      melodyStep++;
    }

    // Tempo slows very tenderly from Day 1 (780ms) to Day 6 (1240ms)
    const stepMs = 780 + (currentDay - 1) * 92;
    musicTimer = setTimeout(scheduleNextBeat, stepMs);
  }

  function startBreeze(level) {
    const ac = ensureCtx();
    if (!ac) return;
    if (!breezeNode) {
      const len = ac.sampleRate * 3;
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.025 * white) / 1.025;
        data[i] = last * 2.2;
      }
      const src = ac.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 340;
      filter.Q.value = 0.8;

      const g = ac.createGain();
      g.gain.value = 0.0001;

      src.connect(filter);
      filter.connect(g);
      g.connect(ac.destination);
      src.start();
      breezeNode = src;
      breezeGain = g;
    }
    const target = muted ? 0.0001 : Math.max(0.0001, level);
    breezeGain.gain.cancelScheduledValues(ac.currentTime);
    breezeGain.gain.linearRampToValueAtTime(target, ac.currentTime + 1.4);
  }

  function playNoiseBurst(dur, filterFreq, vol, type = 'bandpass') {
    if (muted) return;
    const ac = ensureCtx();
    if (!ac) return;
    const len = Math.max(256, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.value = filterFreq;
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    src.connect(f);
    f.connect(g);
    g.connect(ac.destination);
    src.start();
  }

  window.MemoryAudio = {
    unlock() {
      ensureCtx();
    },
    setDay(day) {
      currentDay = day;
      if (day >= 5 && !musicTimer) {
        scheduleNextBeat();
      }
      startBreeze(day === 6 ? 0.075 : day === 5 ? 0.03 : 0.008);
    },
    setRecordPlaying(on) {
      recordPlaying = !!on;
      if (recordPlaying && !musicTimer) {
        scheduleNextBeat();
      } else if (!recordPlaying && currentDay < 5 && musicTimer) {
        clearTimeout(musicTimer);
        musicTimer = null;
      }
    },
    isRecordPlaying() {
      return recordPlaying;
    },
    toggleMute() {
      muted = !muted;
      startBreeze(currentDay === 6 ? 0.075 : currentDay === 5 ? 0.03 : 0.008);
      return muted;
    },
    isMuted() {
      return muted;
    },
    sfx: {
      tap() {
        playFeltNote(72, { dur: 0.45, vol: 0.045 });
      },
      paper() {
        playNoiseBurst(0.22, 1900, 0.055, 'highpass');
      },
      door() {
        playNoiseBurst(0.28, 280, 0.06, 'lowpass');
        playFeltNote(48, { dur: 0.35, vol: 0.04 });
      },
      ceramic() {
        playFeltNote(81, { dur: 0.35, vol: 0.065 });
        playFeltNote(86, { dur: 0.4, vol: 0.045, when: (ctx ? ctx.currentTime : 0) + 0.07 });
      },
      kettle() {
        playNoiseBurst(0.65, 2400, 0.04, 'bandpass');
        playFeltNote(77, { dur: 0.7, vol: 0.05 });
      },
      water() {
        playNoiseBurst(0.55, 1100, 0.055, 'bandpass');
      },
      chime() {
        const now = ctx ? ctx.currentTime : 0;
        playFeltNote(77, { dur: 1.4, vol: 0.06, when: now });
        playFeltNote(81, { dur: 1.6, vol: 0.055, when: now + 0.14 });
        playFeltNote(84, { dur: 1.8, vol: 0.05, when: now + 0.28 });
      },
      morning() {
        const now = ctx ? ctx.currentTime : 0;
        playFeltNote(65, { dur: 2.0, vol: 0.065, when: now });
        playFeltNote(69, { dur: 2.2, vol: 0.06, when: now + 0.22 });
        playFeltNote(72, { dur: 2.6, vol: 0.06, when: now + 0.44 });
      },
    },
  };
})();
