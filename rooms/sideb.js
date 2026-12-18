/* ==========================================================================
   VELA · 10 — TRANSMISSION T-005 · "SIDE B: STATIC & ORANGES"
   94 BPM · ~2:08 · Chromatic mediant tape piece with:
   - Real 3-formant vocal choir synthesis (oo -> oh -> ah -> eh vowel morphs)
   - Detuned felt/Wurlitzer electric piano & crooked dawn melody
   - Human-swung found-sound groove (wool thud, paper brush, metallic ping)
   - Real-time tape saturation, dual-LFO wow & flutter, cassette motor stop
   - Interactive Tape Age control + 44.1kHz 16-bit stereo WAV master export
   ========================================================================== */

(() => {
  'use strict';

  const canvas = document.getElementById('sidebCanvas');
  if (!canvas) return;
  const ctx2d = canvas.getContext('2d');

  const btnPlay = document.getElementById('btnSideBPlay');
  const btnWav = document.getElementById('btnSideBWav');
  const statusEl = document.getElementById('sidebStatus');
  const timeEl = document.getElementById('sidebTime');
  const progressBar = document.getElementById('sidebProgress');
  const progressFill = document.getElementById('sidebProgressFill');
  const tapeAgeInput = document.getElementById('sidebTapeAge');
  const tapeAgeReadout = document.getElementById('sidebTapeAgeReadout');
  const mvBtns = document.querySelectorAll('[data-sideb-mv]');
  const stemBtns = document.querySelectorAll('[data-sideb-stem]');

  const BPM = 94;
  const BEAT = 60 / BPM;          // ~0.6383s
  const BAR = BEAT * 4;           // ~2.5532s
  const TOTAL_BARS = 50;
  const TOTAL_SEC = TOTAL_BARS * BAR; // ~127.66s (~2:08)

  // Chromatic pitch table (Hz)
  const P = {
    C2: 65.41, Db2: 69.30, D2: 73.42, Eb2: 77.78, E2: 82.41, F2: 87.31, G2: 98.00, Ab2: 103.83, A2: 110.00, Bb2: 116.54, B2: 123.47,
    C3: 130.81, Db3: 138.59, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, G3: 196.00, Ab3: 207.65, A3: 220.00, Bb3: 233.08, B3: 246.94,
    C4: 261.63, Db4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, G4: 392.00, Ab4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
    C5: 523.25, Db5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, G5: 783.99, Ab5: 830.61, A5: 880.00, Bb5: 932.33,
  };
  const hz = (n) => P[n] || 261.63;

  // Human vowel formant centers [F1, F2, F3]
  const VOWELS = {
    oo: [310, 870, 2250],
    oh: [480, 960, 2550],
    ah: [710, 1120, 2480],
    eh: [530, 1820, 2490],
    mm: [240, 720, 1900],
  };

  // Main chromatic-mediant harmonic progression (4-bar cycles, Bars 0..31)
  const PROG_MAIN = [
    { name: 'Fmaj9',      bass: 'F2',  keys: ['F3', 'A3', 'C4', 'E4', 'G4'],   choir: ['C4', 'E4', 'A4'],  v1: 'oo', v2: 'oh' },
    { name: 'Dbmaj7#11',  bass: 'Db2', keys: ['Db3', 'F3', 'Ab3', 'C4', 'G4'], choir: ['Db4', 'F4', 'Ab4'], v1: 'oh', v2: 'ah' },
    { name: 'Eb6/9',      bass: 'Eb2', keys: ['Eb3', 'G3', 'Bb3', 'C4', 'F4'], choir: ['Bb3', 'Eb4', 'G4'], v1: 'ah', v2: 'eh' },
    { name: 'Gm11 / C9',  bass: 'G2',  keys: ['G3', 'Bb3', 'C4', 'D4', 'F4'],  choir: ['C4', 'F4', 'A4'],   v1: 'eh', v2: 'oo' },
  ];

  // Sunlit Overpass Bridge progression (Bars 32..41 — joyful harmonic opening)
  const PROG_BRIDGE = [
    { name: 'Bbmaj9',     bass: 'Bb2', keys: ['Bb3', 'D4', 'F4', 'A4', 'C5'],  choir: ['D4', 'F4', 'A4'],   v1: 'ah', v2: 'eh' },
    { name: 'Am7(11)',    bass: 'A2',  keys: ['A3', 'C4', 'E4', 'G4', 'D5'],   choir: ['C4', 'E4', 'G4'],   v1: 'eh', v2: 'oh' },
    { name: 'Dbmaj9',     bass: 'Db2', keys: ['Db3', 'F3', 'Ab3', 'C4', 'Eb4'],choir: ['F4', 'Ab4', 'C5'],  v1: 'oh', v2: 'ah' },
    { name: 'Cmaj9',      bass: 'C2',  keys: ['C3', 'E3', 'G3', 'B3', 'D4'],   choir: ['E4', 'G4', 'B4'],   v1: 'ah', v2: 'oo' },
  ];

  // Crooked, slightly hesitant, whistling-at-2AM melody phrases
  const CROOKED_MELODY = [
    // Bars 8..15 (first quiet motif in Section A)
    { bar: 8.5,   dur: 0.75, note: 'A4' },
    { bar: 9.25,  dur: 0.5,  note: 'G4' },
    { bar: 9.75,  dur: 1.5,  note: 'E4' },
    { bar: 11.5,  dur: 1.25, note: 'C4' },
    { bar: 12.75, dur: 0.75, note: 'G4' },
    { bar: 13.5,  dur: 1.25, note: 'F4' },
    { bar: 14.75, dur: 1.0,  note: 'Eb4' },

    // Bars 20..31 (calling back over the formant choir & groove)
    { bar: 20.25, dur: 0.75, note: 'C5' },
    { bar: 21.0,  dur: 0.5,  note: 'A4' },
    { bar: 21.5,  dur: 1.25, note: 'G4' },
    { bar: 23.0,  dur: 0.75, note: 'F4' },
    { bar: 24.5,  dur: 1.25, note: 'Ab4' },
    { bar: 25.75, dur: 0.75, note: 'G4' },
    { bar: 26.5,  dur: 1.5,  note: 'F4' },
    { bar: 28.25, dur: 0.75, note: 'Bb4' },
    { bar: 29.0,  dur: 0.5,  note: 'G4' },
    { bar: 29.5,  dur: 1.75, note: 'F4' },

    // Bars 32..41 (5:40 AM Overpass — sunlit lift)
    { bar: 32.0,  dur: 1.0,  note: 'D5' },
    { bar: 33.0,  dur: 0.5,  note: 'C5' },
    { bar: 33.5,  dur: 1.25, note: 'A4' },
    { bar: 34.75, dur: 0.75, note: 'G4' },
    { bar: 35.5,  dur: 1.5,  note: 'E5' },
    { bar: 37.0,  dur: 0.75, note: 'D5' },
    { bar: 37.75, dur: 1.0,  note: 'C5' },
    { bar: 38.75, dur: 1.25, note: 'Eb5' },
    { bar: 40.0,  dur: 1.0,  note: 'D5' },
    { bar: 41.0,  dur: 1.5,  note: 'B4' },

    // Bars 42..46 (fragile wind-down)
    { bar: 42.5,  dur: 1.25, note: 'A4' },
    { bar: 43.75, dur: 0.75, note: 'G4' },
    { bar: 44.5,  dur: 2.25, note: 'E4' },
  ];

  // Deterministic pseudo-random helper so live playback & WAV export match closely
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ------------------------------------------------------------------------
     Analog Tape Saturation Curve, Warm Hall Reverb IR, Cassette Hiss Buffer
     ------------------------------------------------------------------------ */
  function makeTapeCurve(drive = 1.6) {
    const n = 2048;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = Math.tanh(x * drive) / Math.tanh(drive);
    }
    return curve;
  }

  function makeWarmHallIR(ac, seconds = 2.9) {
    const sr = ac.sampleRate;
    const len = Math.floor(sr * seconds);
    const buf = ac.createBuffer(2, len, sr);
    const rng = mulberry32(64010);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, 2.35);
        const raw = (rng() * 2 - 1) * env;
        lp = lp * 0.74 + raw * 0.26;
        d[i] = lp * 0.85;
      }
    }
    return buf;
  }

  function makeCassetteHiss(ac, seconds = 6) {
    const sr = ac.sampleRate;
    const len = Math.floor(sr * seconds);
    const buf = ac.createBuffer(2, len, sr);
    const rng = mulberry32(941997);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = rng() * 2 - 1;
        b0 = 0.996 * b0 + w * 0.055;
        b1 = 0.94 * b1 + w * 0.14;
        b2 = 0.65 * b2 + w * 0.24;
        let sample = (b0 + b1 * 0.5 + b2 * 0.28) * 0.045;
        // Tiny thrift-store cassette dust pop
        if (rng() < 0.00018) sample += (rng() * 2 - 1) * 0.16;
        d[i] = sample;
      }
    }
    return buf;
  }

  function makeShortNoise(ac, seconds = 0.25) {
    const len = Math.floor(ac.sampleRate * seconds);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    const rng = mulberry32(1337);
    for (let i = 0; i < len; i++) d[i] = rng() * 2 - 1;
    return buf;
  }

  /* ------------------------------------------------------------------------
     Shared Deterministic Scheduler (Live AudioContext OR OfflineAudioContext)
     ------------------------------------------------------------------------ */
  function scheduleSideB(ac, destNode, startOffsetSec = 0, stemState = { keys: true, voice: true, groove: true, tape: true }, tapeAge = 0.55) {
    const t0 = ac.currentTime + 0.04;
    const isOffline = typeof OfflineAudioContext !== 'undefined' && ac instanceof OfflineAudioContext;
    const rng = mulberry32(5402026);
    const stopList = [];
    const when = (songSec) => t0 + (songSec - startOffsetSec);
    const endTime = when(TOTAL_SEC);

    // Master Tape Bus: Saturation -> Wow/Flutter Delay -> Warm Tone LP -> Compressor -> Out
    const tapeBus = ac.createGain();
    tapeBus.gain.value = 0.95;

    const shaper = ac.createWaveShaper();
    shaper.curve = makeTapeCurve(1.25 + tapeAge * 1.35);
    shaper.oversample = '2x';

    // Real-time dual-LFO tape wow & flutter (pitch warble via micro-modulated delay!)
    const tapeDelay = ac.createDelay(0.25);
    tapeDelay.delayTime.setValueAtTime(0.015, t0);

    const wowLfo = ac.createOscillator();
    wowLfo.type = 'sine';
    wowLfo.frequency.value = 0.43;
    const wowDepth = ac.createGain();
    wowDepth.gain.value = 0.0008 + tapeAge * 0.0028;

    const flutterLfo = ac.createOscillator();
    flutterLfo.type = 'triangle';
    flutterLfo.frequency.value = 3.9;
    const flutterDepth = ac.createGain();
    flutterDepth.gain.value = 0.00012 + tapeAge * 0.00055;

    wowLfo.connect(wowDepth).connect(tapeDelay.delayTime);
    flutterLfo.connect(flutterDepth).connect(tapeDelay.delayTime);
    wowLfo.start(t0);
    flutterLfo.start(t0);
    wowLfo.stop(endTime + 1.5);
    flutterLfo.stop(endTime + 1.5);
    stopList.push(wowLfo, flutterLfo);

    // Walkman Motor Wind-Down in the final 2.6 seconds (ramps delayTime up -> real tape pitch sag!)
    const windStart = when(TOTAL_SEC - 2.6);
    if (windStart > t0 && endTime > t0) {
      tapeDelay.delayTime.setValueAtTime(0.015, windStart);
      tapeDelay.delayTime.exponentialRampToValueAtTime(0.19, endTime);
    }

    const tapeTone = ac.createBiquadFilter();
    tapeTone.type = 'lowpass';
    tapeTone.frequency.setValueAtTime(11500 - tapeAge * 5800, t0);
    if (windStart > t0) {
      tapeTone.frequency.setValueAtTime(11500 - tapeAge * 5800, windStart);
      tapeTone.frequency.exponentialRampToValueAtTime(650, endTime);
    }

    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -13;
    comp.knee.value = 16;
    comp.ratio.value = 3.0;

    const masterGain = ac.createGain();
    masterGain.gain.value = 0.90;
    if (endTime > t0) {
      masterGain.gain.setValueAtTime(0.90, Math.max(t0, endTime - 0.5));
      masterGain.gain.linearRampToValueAtTime(0.0001, endTime + 0.05);
    }

    // Warm Reverb Send
    const reverb = ac.createConvolver();
    reverb.buffer = makeWarmHallIR(ac, 2.9);
    const revWet = ac.createGain();
    revWet.gain.value = 0.34;
    reverb.connect(revWet).connect(tapeBus);

    tapeBus.connect(shaper).connect(tapeDelay).connect(tapeTone).connect(comp).connect(masterGain).connect(destNode);

    // Stem Buses
    const stems = {
      keys: ac.createGain(),
      voice: ac.createGain(),
      groove: ac.createGain(),
      tape: ac.createGain(),
    };
    stems.keys.gain.value = stemState.keys ? 1 : 0.0001;
    stems.voice.gain.value = stemState.voice ? 1 : 0.0001;
    stems.groove.gain.value = stemState.groove ? 1 : 0.0001;
    stems.tape.gain.value = stemState.tape ? 1 : 0.0001;

    stems.keys.connect(tapeBus);
    stems.keys.connect(reverb);
    stems.voice.connect(tapeBus);
    stems.voice.connect(reverb);
    stems.groove.connect(tapeBus);
    stems.tape.connect(tapeBus);

    const shortNoiseBuf = makeShortNoise(ac, 0.25);

    // 1. CASSETTE HISS + MECHANICAL PLAY/STOP CLICKS (Tape Stem)
    if (endTime > t0) {
      const hiss = ac.createBufferSource();
      hiss.buffer = makeCassetteHiss(ac, 6);
      hiss.loop = true;
      const hissGain = ac.createGain();
      hissGain.gain.value = 0.22 + tapeAge * 0.55;
      hiss.connect(hissGain).connect(stems.tape);
      hiss.start(t0);
      hiss.stop(endTime + 0.1);
      stopList.push(hiss);

      // Mechanical cassette STOP clunk at very end
      const stopClickT = endTime - 0.08;
      if (stopClickT > t0) {
        const clunk = ac.createBufferSource();
        clunk.buffer = shortNoiseBuf;
        const cBp = ac.createBiquadFilter();
        cBp.type = 'bandpass';
        cBp.frequency.value = 820;
        cBp.Q.value = 2.5;
        const cEnv = ac.createGain();
        cEnv.gain.setValueAtTime(0.0001, stopClickT);
        cEnv.gain.linearRampToValueAtTime(0.35, stopClickT + 0.004);
        cEnv.gain.exponentialRampToValueAtTime(0.0001, stopClickT + 0.055);
        clunk.connect(cBp).connect(cEnv).connect(destNode);
        clunk.start(stopClickT);
        clunk.stop(stopClickT + 0.06);
        stopList.push(clunk);
      }
    }

    // Helper: get chord object for any bar 0..49
    function chordForBar(bar) {
      if (bar < 32) return PROG_MAIN[Math.floor(bar / 4) % 4];
      if (bar < 42) return PROG_BRIDGE[Math.min(3, Math.floor((bar - 32) / 2.5))];
      return PROG_MAIN[0]; // Return to home Fmaj9 for quiet coda
    }

    // Helper: schedule one detuned Wurlitzer / Felt Electric Piano note
    function scheduleFeltKey(songSec, freq, durSec, velocity = 0.12) {
      if (songSec < startOffsetSec - 0.05 || songSec >= TOTAL_SEC - 1.5) return;
      const st = Math.max(t0, when(songSec));
      const detuneCents = (rng() - 0.5) * (7 + tapeAge * 12);

      const fund = ac.createOscillator();
      const tine = ac.createOscillator();
      fund.type = 'sine';
      tine.type = 'triangle';
      fund.frequency.setValueAtTime(freq, st);
      tine.frequency.setValueAtTime(freq * 2.0, st);
      fund.detune.setValueAtTime(detuneCents, st);
      tine.detune.setValueAtTime(detuneCents + 2.5, st);

      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1600 + velocity * 3500, st);
      lp.frequency.exponentialRampToValueAtTime(420, st + Math.max(0.3, durSec));

      const env = ac.createGain();
      env.gain.setValueAtTime(0.0001, st);
      env.gain.linearRampToValueAtTime(velocity, st + 0.014);
      env.gain.exponentialRampToValueAtTime(velocity * 0.45, st + Math.min(0.45, durSec * 0.4));
      env.gain.exponentialRampToValueAtTime(0.0001, st + durSec + 0.45);

      const tineG = ac.createGain();
      tineG.gain.setValueAtTime(0.28, st);
      tineG.gain.exponentialRampToValueAtTime(0.02, st + 0.22);

      fund.connect(lp);
      tine.connect(tineG).connect(lp);
      lp.connect(env).connect(stems.keys);

      fund.start(st); tine.start(st);
      fund.stop(st + durSec + 0.55); tine.stop(st + durSec + 0.55);
      stopList.push(fund, tine);
    }

    // Helper: schedule one 3-Formant Ghost Vocal Choir Voice (morphing vowel1 -> vowel2!)
    function scheduleFormantVoice(songStart, durSec, freq, vStartName, vEndName, gainPeak = 0.095) {
      if (songStart + durSec <= startOffsetSec) return;
      const st = Math.max(t0, when(songStart));
      const en = when(Math.min(TOTAL_SEC - 1.0, songStart + durSec));
      if (en <= st + 0.1) return;

      const fStart = VOWELS[vStartName] || VOWELS.oo;
      const fEnd = VOWELS[vEndName] || VOWELS.ah;

      // Glottal source: warm sawtooth + slight human delayed vibrato
      const src = ac.createOscillator();
      src.type = 'sawtooth';
      src.frequency.setValueAtTime(freq, st);
      src.detune.setValueAtTime((rng() - 0.5) * 8, st);

      const vib = ac.createOscillator();
      vib.type = 'sine';
      vib.frequency.setValueAtTime(5.1 + (rng() - 0.5) * 0.4, st);
      const vibG = ac.createGain();
      vibG.gain.setValueAtTime(0.01, st);
      vibG.gain.linearRampToValueAtTime(3.6, Math.min(en, st + 0.9));
      vib.connect(vibG).connect(src.frequency);

      // Voice amplitude envelope (soft breath-in, gentle swell, long fade)
      const env = ac.createGain();
      env.gain.setValueAtTime(0.0001, st);
      env.gain.linearRampToValueAtTime(gainPeak, Math.min(en, st + 1.15));
      env.gain.setValueAtTime(gainPeak * 0.88, Math.max(st + 1.2, en - 1.1));
      env.gain.linearRampToValueAtTime(0.0001, en + 0.35);

      // 3 Parallel Resonant Bandpass Formant Cavities
      const formantGains = [1.0, 0.65, 0.32];
      const formantQs = [6.5, 8.5, 10.0];
      for (let k = 0; k < 3; k++) {
        const bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = formantQs[k];
        bp.frequency.setValueAtTime(fStart[k], st);
        bp.frequency.exponentialRampToValueAtTime(fEnd[k], en);

        const fg = ac.createGain();
        fg.gain.value = formantGains[k];
        src.connect(bp).connect(fg).connect(env);
      }

      env.connect(stems.voice);
      src.start(st); vib.start(st);
      src.stop(en + 0.45); vib.stop(en + 0.45);
      stopList.push(src, vib);
    }

    // 2. WURLITZER / FELT CHORDS (warm rolling voicings across all 48 bars)
    for (let bar = 0; bar < 48; bar++) {
      const chord = chordForBar(bar);
      const isChordStart =
        (bar < 32 && bar % 4 === 0) ||
        (bar >= 32 && bar < 42 && (bar === 32 || bar === 35 || bar === 37 || bar === 40)) ||
        bar === 42 || bar === 45;

      if (isChordStart) {
        // Rolled broken-chord strum like real hands on a felt keyboard
        chord.keys.forEach((n, idx) => {
          const strumOff = idx * (0.042 + rng() * 0.016);
          scheduleFeltKey(bar * BAR + strumOff, hz(n), BAR * 2.4, idx === 0 ? 0.11 : 0.075);
        });
      } else if (bar < 44 && bar % 2 === 1) {
        // Gentle syncopated mid-phrase answer (beat 2.5)
        const pickA = chord.keys[1 + (bar % 2)];
        const pickB = chord.keys[chord.keys.length - 1];
        scheduleFeltKey(bar * BAR + BEAT * 2.5 + 0.018, hz(pickA), BEAT * 1.8, 0.068);
        scheduleFeltKey(bar * BAR + BEAT * 3.5 + 0.012, hz(pickB), BEAT * 1.4, 0.056);
      }

      // Warm tape bass root on downbeats (Bars 4..43)
      if (bar >= 4 && bar < 44 && (bar % 2 === 0 || bar >= 16)) {
        const songT = bar * BAR + (bar % 2 === 1 ? BEAT * 2.5 : 0);
        if (songT >= startOffsetSec) {
          const st = when(songT);
          const bass = ac.createOscillator();
          const bLp = ac.createBiquadFilter();
          const bEnv = ac.createGain();
          bass.type = 'triangle';
          bass.frequency.setValueAtTime(hz(chord.bass), st);
          bLp.type = 'lowpass';
          bLp.frequency.value = 210;
          bEnv.gain.setValueAtTime(0.0001, st);
          bEnv.gain.linearRampToValueAtTime(0.24, st + 0.04);
          bEnv.gain.exponentialRampToValueAtTime(0.0001, st + BAR * 0.92);
          bass.connect(bLp).connect(bEnv).connect(stems.keys);
          bass.start(st);
          bass.stop(st + BAR * 0.95);
          stopList.push(bass);
        }
      }
    }

    // 3. CROOKED LEAD MELODY (Wurlitzer + soft warm flute overtone)
    CROOKED_MELODY.forEach((m) => {
      const jitter = (rng() - 0.5) * 0.018;
      const songT = m.bar * BAR + jitter;
      scheduleFeltKey(songT, hz(m.note), m.dur * BEAT * 1.25, 0.135);
      // Occasional fragile octave ghost sparkle in Overpass section
      if (m.bar >= 32 && m.bar < 42 && rng() < 0.45) {
        scheduleFeltKey(songT + 0.03, hz(m.note) * 2, m.dur * BEAT * 0.7, 0.038);
      }
    });

    // 4. GHOST VOCAL FORMANT CHOIR (Bars 16..46 — "The Voice Through the Wall")
    const choirBlocks = [
      { bar: 16, len: 4, chord: PROG_MAIN[0] },
      { bar: 20, len: 4, chord: PROG_MAIN[1] },
      { bar: 24, len: 4, chord: PROG_MAIN[2] },
      { bar: 28, len: 4, chord: PROG_MAIN[3] },
      { bar: 32, len: 3, chord: PROG_BRIDGE[0] },
      { bar: 35, len: 2, chord: PROG_BRIDGE[1] },
      { bar: 37, len: 3, chord: PROG_BRIDGE[2] },
      { bar: 40, len: 2, chord: PROG_BRIDGE[3] },
      { bar: 42, len: 5, chord: { choir: ['C4', 'E4', 'A4'], v1: 'oo', v2: 'mm' } },
    ];
    choirBlocks.forEach((blk) => {
      blk.chord.choir.forEach((noteName, vi) => {
        const gainAmt = blk.bar >= 32 && blk.bar < 42 ? 0.11 : 0.088;
        scheduleFormantVoice(
          blk.bar * BAR + vi * 0.06,
          blk.len * BAR,
          hz(noteName),
          blk.chord.v1,
          blk.chord.v2,
          gainAmt
        );
      });
    });

    // 5. HUMAN-SWUNG FOUND-SOUND GROOVE (Bars 12..41 — Laundry Thud, Paper Brush, Metallic Chair Ping!)
    for (let bar = 12; bar < 42; bar++) {
      const sparseIntro = bar < 16;
      const overpassOpen = bar >= 32;

      // 16th-note grid with organic swing (+22ms on off-16ths) and hand micro-jitter
      for (let step = 0; step < 16; step++) {
        const swing = step % 2 === 1 ? 0.022 : 0;
        const jitter = (rng() - 0.5) * 0.011;
        const songT = bar * BAR + step * (BEAT * 0.25) + swing + jitter;
        if (songT < startOffsetSec) continue;
        const st = when(songT);

        // 5a. Warm Wool-Mallet / Laundry Drum Thud (steps 0, 7, 10)
        if (step === 0 || (!sparseIntro && (step === 7 || (step === 10 && (bar % 2 === 0 || overpassOpen))))) {
          const thud = ac.createOscillator();
          const tEnv = ac.createGain();
          thud.type = 'sine';
          thud.frequency.setValueAtTime(step === 0 ? 102 : 84, st);
          thud.frequency.exponentialRampToValueAtTime(44, st + 0.11);
          const v = step === 0 ? 0.29 : 0.18;
          tEnv.gain.setValueAtTime(0.0001, st);
          tEnv.gain.linearRampToValueAtTime(v, st + 0.006);
          tEnv.gain.exponentialRampToValueAtTime(0.0001, st + 0.21);
          thud.connect(tEnv).connect(stems.groove);
          thud.start(st); thud.stop(st + 0.23);
          stopList.push(thud);
        }

        // 5b. Paper-Brush Snare (steps 4 and 12)
        if (!sparseIntro && (step === 4 || step === 12)) {
          const brush = ac.createBufferSource();
          brush.buffer = shortNoiseBuf;
          const bp = ac.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1750 + rng() * 350;
          bp.Q.value = 1.4;
          const bEnv = ac.createGain();
          bEnv.gain.setValueAtTime(0.0001, st);
          bEnv.gain.linearRampToValueAtTime(overpassOpen ? 0.15 : 0.11, st + 0.008);
          bEnv.gain.exponentialRampToValueAtTime(0.0001, st + 0.11);
          brush.connect(bp).connect(bEnv).connect(stems.groove);
          brush.start(st); brush.stop(st + 0.12);
          stopList.push(brush);
        }

        // 5c. Tactile Found-Sound Metallic Chair/Coin Ping (Alberto Balsalm spirit! Steps 2, 6, 11, 14)
        if ((step === 2 || step === 11 || (overpassOpen && step === 14)) && rng() < 0.72) {
          const car = ac.createOscillator();
          const mod = ac.createOscillator();
          const modG = ac.createGain();
          const pEnv = ac.createGain();

          const baseF = step === 11 ? 740 : 1180 + (bar % 3) * 140;
          car.type = 'sine';
          mod.type = 'triangle';
          car.frequency.setValueAtTime(baseF, st);
          mod.frequency.setValueAtTime(baseF * 2.71, st); // inharmonic metal ratio
          modG.gain.setValueAtTime(baseF * 1.4, st);
          modG.gain.exponentialRampToValueAtTime(10, st + 0.06);

          pEnv.gain.setValueAtTime(0.0001, st);
          pEnv.gain.linearRampToValueAtTime(0.065, st + 0.003);
          pEnv.gain.exponentialRampToValueAtTime(0.0001, st + 0.075);

          mod.connect(modG).connect(car.frequency);
          car.connect(pEnv).connect(stems.groove);
          car.start(st); mod.start(st);
          car.stop(st + 0.085); mod.stop(st + 0.085);
          stopList.push(car, mod);
        }
      }
    }

    return {
      stems,
      updateTapeAge(newAge) {
        if (isOffline) return;
        const now = ac.currentTime;
        wowDepth.gain.setTargetAtTime(0.0008 + newAge * 0.0028, now, 0.08);
        flutterDepth.gain.setTargetAtTime(0.00012 + newAge * 0.00055, now, 0.08);
        tapeTone.frequency.setTargetAtTime(11500 - newAge * 5800, now, 0.1);
        shaper.curve = makeTapeCurve(1.25 + newAge * 1.35);
      },
      stopAll() {
        if (isOffline) return;
        const now = ac.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setTargetAtTime(0.0001, now, 0.035);
        setTimeout(() => {
          stopList.forEach((n) => { try { n.stop(); } catch {} });
        }, 160);
      },
    };
  }

  /* ------------------------------------------------------------------------
     16-Bit Stereo PCM WAV Exporter
     ------------------------------------------------------------------------ */
  function encodeWav(audioBuffer) {
    const chs = audioBuffer.numberOfChannels;
    const sr = audioBuffer.sampleRate;
    const frames = audioBuffer.length;
    const blockAlign = chs * 2;
    const dataSize = frames * blockAlign;
    const buf = new ArrayBuffer(44 + dataSize);
    const v = new DataView(buf);
    const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };

    ws(0, 'RIFF'); v.setUint32(4, 36 + dataSize, true); ws(8, 'WAVE');
    ws(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
    v.setUint16(22, chs, true); v.setUint32(24, sr, true);
    v.setUint32(28, sr * blockAlign, true); v.setUint16(32, blockAlign, true);
    v.setUint16(34, 16, true); ws(36, 'data'); v.setUint32(40, dataSize, true);

    const L = audioBuffer.getChannelData(0);
    const R = chs > 1 ? audioBuffer.getChannelData(1) : L;
    let off = 44;
    for (let i = 0; i < frames; i++) {
      const l = Math.max(-1, Math.min(1, L[i]));
      const r = Math.max(-1, Math.min(1, R[i]));
      v.setInt16(off, l < 0 ? l * 0x8000 : l * 0x7fff, true); off += 2;
      v.setInt16(off, r < 0 ? r * 0x8000 : r * 0x7fff, true); off += 2;
    }
    return new Blob([buf], { type: 'audio/wav' });
  }

  /* ------------------------------------------------------------------------
     Live Transport & Global Audio Focus Registration
     ------------------------------------------------------------------------ */
  let liveAC = null;
  let analyser = null;
  let freqData = null;
  let activeGraph = null;
  let playing = false;
  let playStartAC = 0;
  let playOffsetSec = 0;
  let currentSec = 0;
  let tapeAge = 0.55;
  const stemState = { keys: true, voice: true, groove: true, tape: true };

  function fmtTime(s) {
    const t = Math.max(0, Math.floor(s));
    return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  }

  function getMvInfo(sec) {
    const bar = sec / BAR;
    if (bar < 16) return { idx: 0, label: 'I · Laundromat Tape (Fmaj9 → Dbmaj7#11)' };
    if (bar < 32) return { idx: 1, label: 'II · Voice Through the Wall (Formant Choir)' };
    if (bar < 42) return { idx: 2, label: 'III · 5:40 AM Overpass (Sunlit Lift)' };
    return { idx: 3, label: 'IV · Motor Stop (Side B Ends)' };
  }

  function stopPlayback(resetPos = false) {
    if (activeGraph) {
      activeGraph.stopAll();
      activeGraph = null;
    }
    playing = false;
    if (resetPos) currentSec = 0;
    btnPlay.classList.remove('on');
    btnPlay.textContent = 'Play Side B';
    if (liveAC && liveAC.state === 'running') {
      setTimeout(() => {
        if (!playing && liveAC && liveAC.state === 'running') {
          try { liveAC.suspend(); } catch {}
        }
      }, 180);
    }
  }

  function startPlayback(fromSec = currentSec) {
    if (window.VELA_AUDIO) window.VELA_AUDIO.claim('t005');
    stopPlayback(false);

    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    if (!liveAC) liveAC = new AudioCtor();
    if (liveAC.state === 'suspended') liveAC.resume().catch(() => {});

    if (!analyser) {
      analyser = liveAC.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.80;
      freqData = new Uint8Array(analyser.frequencyBinCount);
      analyser.connect(liveAC.destination);
    }

    playOffsetSec = fromSec >= TOTAL_SEC - 0.5 ? 0 : fromSec;
    activeGraph = scheduleSideB(liveAC, analyser, playOffsetSec, stemState, tapeAge);
    playStartAC = liveAC.currentTime + 0.04;
    playing = true;
    btnPlay.classList.add('on');
    btnPlay.textContent = 'Pause';
  }

  if (window.VELA_AUDIO) {
    window.VELA_AUDIO.register('t005', () => {
      if (playing || activeGraph) {
        stopPlayback(false);
        statusEl.textContent = `Paused · ${getMvInfo(currentSec).label}`;
      }
    });
  }

  btnPlay.addEventListener('click', () => {
    if (playing) {
      stopPlayback(false);
      statusEl.textContent = `Paused · ${getMvInfo(currentSec).label}`;
    } else {
      startPlayback(currentSec);
    }
  });

  mvBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentSec = Number(btn.dataset.sidebMv) * BAR;
      startPlayback(currentSec);
    });
  });

  progressBar.addEventListener('click', (e) => {
    const rect = progressBar.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    currentSec = frac * TOTAL_SEC;
    if (playing) startPlayback(currentSec);
    else updateUI();
  });

  stemBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.sidebStem;
      stemState[k] = !stemState[k];
      btn.classList.toggle('on', stemState[k]);
      if (activeGraph && liveAC && activeGraph.stems[k]) {
        activeGraph.stems[k].gain.setTargetAtTime(stemState[k] ? 1 : 0.0001, liveAC.currentTime, 0.07);
      }
    });
  });

  tapeAgeInput.addEventListener('input', () => {
    tapeAge = parseFloat(tapeAgeInput.value) / 100;
    tapeAgeReadout.textContent = `${Math.round(tapeAge * 100)}%`;
    if (activeGraph) activeGraph.updateTapeAge(tapeAge);
  });

  btnWav.addEventListener('click', async () => {
    const OfflineCtor = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OfflineCtor) return;
    btnWav.disabled = true;
    btnWav.textContent = 'Rendering 44.1kHz…';
    statusEl.textContent = 'Mastering Side B to 16-bit stereo WAV…';
    try {
      const sr = 44100;
      const off = new OfflineCtor(2, Math.ceil(sr * (TOTAL_SEC + 1.2)), sr);
      scheduleSideB(off, off.destination, 0, { keys: true, voice: true, groove: true, tape: true }, tapeAge);
      const rendered = await off.startRendering();
      const blob = encodeWav(rendered);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'vela-t005-side-b-static-and-oranges.wav';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      statusEl.textContent = 'Exported: vela-t005-side-b-static-and-oranges.wav';
    } catch {
      statusEl.textContent = 'WAV export unavailable in this browser';
    } finally {
      btnWav.disabled = false;
      btnWav.textContent = 'Download Side B (.WAV)';
    }
  });

  /* ------------------------------------------------------------------------
     Cassette Window & Pool-Caustic Analog VU Visualizer
     ------------------------------------------------------------------------ */
  let sw = 900;
  let sh = 420;
  let reelAngle = 0;

  function resizeSideB() {
    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    sw = rect.width;
    sh = rect.height;
    canvas.width = Math.round(sw * dpr);
    canvas.height = Math.round(sh * dpr);
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function updateUI() {
    const frac = Math.min(1, currentSec / TOTAL_SEC);
    progressFill.style.width = `${(frac * 100).toFixed(2)}%`;
    timeEl.textContent = `${fmtTime(currentSec)} / ${fmtTime(TOTAL_SEC)}`;
    const mv = getMvInfo(currentSec);
    mvBtns.forEach((b, i) => b.classList.toggle('on', i === mv.idx));
    if (playing) statusEl.textContent = mv.label;
  }

  function drawReel(cx, cy, outerR, angle, tapeFraction) {
    // Dark amber chrome tape pack
    const packR = outerR * (0.44 + tapeFraction * 0.48);
    ctx2d.beginPath();
    ctx2d.arc(cx, cy, packR, 0, Math.PI * 2);
    ctx2d.fillStyle = '#1b1410';
    ctx2d.fill();
    ctx2d.strokeStyle = 'rgba(255, 168, 92, 0.22)';
    ctx2d.lineWidth = 1.2;
    ctx2d.stroke();

    // Subtle concentric tape grooves
    ctx2d.strokeStyle = 'rgba(237, 235, 230, 0.045)';
    for (let r = outerR * 0.46; r < packR - 2; r += 6) {
      ctx2d.beginPath();
      ctx2d.arc(cx, cy, r, 0, Math.PI * 2);
      ctx2d.stroke();
    }

    // Center aluminum hub
    const hubR = outerR * 0.34;
    ctx2d.beginPath();
    ctx2d.arc(cx, cy, hubR, 0, Math.PI * 2);
    ctx2d.fillStyle = '#0c0d11';
    ctx2d.fill();
    ctx2d.strokeStyle = '#9b968e';
    ctx2d.lineWidth = 2;
    ctx2d.stroke();

    // 6 rotating cassette sprocket teeth
    for (let i = 0; i < 6; i++) {
      const a = angle + (i * Math.PI) / 3;
      const x1 = cx + Math.cos(a) * (hubR * 0.56);
      const y1 = cy + Math.sin(a) * (hubR * 0.56);
      const x2 = cx + Math.cos(a) * (hubR * 0.92);
      const y2 = cy + Math.sin(a) * (hubR * 0.92);
      ctx2d.strokeStyle = '#d4cfc6';
      ctx2d.lineWidth = 3;
      ctx2d.beginPath();
      ctx2d.moveTo(x1, y1);
      ctx2d.lineTo(x2, y2);
      ctx2d.stroke();
    }
  }

  function drawSideB(now) {
    const t = now * 0.001;

    if (playing && liveAC) {
      currentSec = playOffsetSec + Math.max(0, liveAC.currentTime - playStartAC);
      if (currentSec >= TOTAL_SEC) {
        stopPlayback(true);
        statusEl.textContent = 'Side B ended · Click Play to flip again';
      }
      updateUI();
    }

    // Live audio levels for VU meters & caustic shimmer
    let lowE = 0, midE = 0, highE = 0;
    if (playing && analyser && freqData) {
      analyser.getByteFrequencyData(freqData);
      for (let i = 1; i < 10; i++) lowE += freqData[i];
      for (let i = 10; i < 42; i++) midE += freqData[i];
      for (let i = 42; i < 90; i++) highE += freqData[i];
      lowE /= (9 * 255);
      midE /= (32 * 255);
      highE /= (48 * 255);
    }

    // Background — warm twilight teal-amber (pool water meets laundromat tungsten)
    const bar = currentSec / BAR;
    const isOverpass = bar >= 32 && bar < 42;
    const bg = ctx2d.createLinearGradient(0, 0, sw, sh);
    if (isOverpass) {
      bg.addColorStop(0, '#12151e');
      bg.addColorStop(0.55, '#1d191c');
      bg.addColorStop(1, '#101218');
    } else {
      bg.addColorStop(0, '#090e12');
      bg.addColorStop(0.55, '#0e1318');
      bg.addColorStop(1, '#0c0b0e');
    }
    ctx2d.fillStyle = bg;
    ctx2d.fillRect(0, 0, sw, sh);

    // Subtle organic water/tungsten caustic ribbons driven by vocal formants
    ctx2d.save();
    ctx2d.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const yBase = sh * (0.22 + i * 0.19);
      ctx2d.beginPath();
      for (let x = 0; x <= sw; x += 18) {
        const wave =
          Math.sin(x * 0.008 + t * (0.7 + i * 0.22) + i) * (14 + midE * 46) +
          Math.cos(x * 0.015 - t * 0.5) * (7 + lowE * 22);
        const y = yBase + wave;
        if (x === 0) ctx2d.moveTo(x, y);
        else ctx2d.lineTo(x, y);
      }
      ctx2d.strokeStyle = isOverpass
        ? `rgba(255, 178, 130, ${0.07 + midE * 0.16})`
        : i % 2 === 0
          ? `rgba(96, 178, 175, ${0.065 + midE * 0.15})`
          : `rgba(255, 138, 66, ${0.065 + lowE * 0.18})`;
      ctx2d.lineWidth = 2.2;
      ctx2d.stroke();
    }
    ctx2d.restore();

    // Central Cassette Shell Frame
    const shellW = Math.min(sw * 0.74, 560);
    const shellH = Math.min(sh * 0.68, 250);
    const sx = (sw - shellW) * 0.5;
    const sy = (sh - shellH) * 0.5 - 6;

    ctx2d.fillStyle = 'rgba(13, 14, 18, 0.86)';
    ctx2d.strokeStyle = 'rgba(237, 235, 230, 0.18)';
    ctx2d.lineWidth = 1.2;
    ctx2d.fillRect(sx, sy, shellW, shellH);
    ctx2d.strokeRect(sx, sy, shellW, shellH);

    // Handwritten-style cream cassette sticker bar along top
    const labelH = shellH * 0.24;
    ctx2d.fillStyle = '#e6e1d5';
    ctx2d.fillRect(sx + 16, sy + 14, shellW - 32, labelH);
    ctx2d.fillStyle = '#ff3b1f';
    ctx2d.fillRect(sx + 16, sy + 14 + labelH - 4, shellW - 32, 4);

    ctx2d.fillStyle = '#18181b';
    ctx2d.font = '500 12px monospace';
    ctx2d.fillText('SIDE B  —  STATIC & ORANGES  (DO NOT ERASE)', sx + 28, sy + 14 + labelH * 0.56);
    ctx2d.fillStyle = '#6c6862';
    ctx2d.font = '10px monospace';
    ctx2d.fillText('94 BPM · CrO2', sx + shellW - 118, sy + 14 + labelH * 0.56);

    // Dual Reels inside transparent viewing window
    const progress = Math.min(1, currentSec / TOTAL_SEC);
    const windFactor = currentSec > TOTAL_SEC - 2.6 ? Math.max(0.08, (TOTAL_SEC - currentSec) / 2.6) : 1;
    const wobble = 1 + Math.sin(t * 2.7) * tapeAge * 0.18;
    if (playing) reelAngle -= 0.028 * windFactor * wobble;

    const reelY = sy + shellH * 0.63;
    const leftX = sx + shellW * 0.30;
    const rightX = sx + shellW * 0.70;
    const maxR = Math.min(shellH * 0.28, shellW * 0.15);

    drawReel(leftX, reelY, maxR, reelAngle, 1 - progress * 0.78);
    drawReel(rightX, reelY, maxR, reelAngle * 1.15, 0.22 + progress * 0.78);

    // Center Tape Window Ruler + Live Mini Waveform
    const winW = shellW * 0.22;
    const winX = (sw - winW) * 0.5;
    const winY = reelY - 22;
    ctx2d.fillStyle = 'rgba(6, 7, 10, 0.9)';
    ctx2d.strokeStyle = 'rgba(237, 235, 230, 0.14)';
    ctx2d.fillRect(winX, winY, winW, 44);
    ctx2d.strokeRect(winX, winY, winW, 44);

    if (playing && freqData) {
      ctx2d.strokeStyle = isOverpass ? '#ffb870' : '#ff6b3d';
      ctx2d.lineWidth = 1.4;
      ctx2d.beginPath();
      for (let i = 0; i < 32; i++) {
        const u = i / 31;
        const x = winX + 6 + u * (winW - 12);
        const amp = (freqData[i * 2] / 255) * 16;
        const y = winY + 22 + (i % 2 === 0 ? -amp : amp);
        if (i === 0) ctx2d.moveTo(x, y);
        else ctx2d.lineTo(x, y);
      }
      ctx2d.stroke();
    }

    // Twin Analog VU Needles at bottom corners
    const vuY = sy + shellH + 22;
    [ { x: sx + 74, val: lowE * 0.8 + midE * 0.4, tag: 'VU · L' },
      { x: sx + shellW - 74, val: midE * 0.7 + highE * 0.6, tag: 'VU · R' } ].forEach((m) => {
      const ang = -Math.PI * 0.78 + Math.min(1, m.val * 1.4) * (Math.PI * 0.56);
      ctx2d.strokeStyle = 'rgba(237, 235, 230, 0.18)';
      ctx2d.lineWidth = 1;
      ctx2d.beginPath();
      ctx2d.arc(m.x, vuY + 14, 34, -Math.PI * 0.82, -Math.PI * 0.18);
      ctx2d.stroke();

      ctx2d.strokeStyle = m.val > 0.55 ? '#ff3b1f' : '#e6dfd4';
      ctx2d.lineWidth = 1.6;
      ctx2d.beginPath();
      ctx2d.moveTo(m.x, vuY + 14);
      ctx2d.lineTo(m.x + Math.cos(ang) * 32, vuY + 14 + Math.sin(ang) * 32);
      ctx2d.stroke();

      ctx2d.fillStyle = '#8e8a84';
      ctx2d.font = '9.5px monospace';
      ctx2d.fillText(m.tag, m.x - 16, vuY + 26);
    });
  }

  window.resizeSideBStage = resizeSideB;
  window.addEventListener('resize', resizeSideB);
  resizeSideB();
  updateUI();

  function tick(now) {
    const panel = document.getElementById('panel-t005');
    if (panel && panel.classList.contains('active')) {
      drawSideB(now);
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
