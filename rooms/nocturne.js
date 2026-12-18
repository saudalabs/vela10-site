/* ==========================================================================
   VELA · 10 — TRANSMISSION T-004 · "NOCTURNE IN 640 nm"
   A 3-movement original generative composition (111.9 BPM · 1:52)
   Shared deterministic Web Audio engine for live playback + 44.1kHz WAV export
   Paired with real-time rain-on-borosilicate volumetric light cinema.
   ========================================================================== */

(() => {
  'use strict';

  const canvas = document.getElementById('nocturneCanvas');
  if (!canvas) return;
  const ctx2d = canvas.getContext('2d');

  const btnPlay = document.getElementById('btnNocturnePlay');
  const btnExportWav = document.getElementById('btnNocturneWav');
  const statusEl = document.getElementById('nocturneStatus');
  const timeEl = document.getElementById('nocturneTime');
  const progressBar = document.getElementById('nocturneProgress');
  const progressFill = document.getElementById('nocturneProgressFill');
  const mvBtns = document.querySelectorAll('[data-nocturne-mv]');
  const stemBtns = document.querySelectorAll('[data-stem]');

  // Musical constants — Tempo tied to 6x Vela Pulsar period (89.3ms * 6 = 536ms)
  const BPM = 111.9;
  const BEAT = 60 / BPM;          // ~0.5362s
  const BAR = BEAT * 4;           // ~2.1448s
  const TOTAL_BARS = 52;
  const TOTAL_SEC = TOTAL_BARS * BAR; // ~111.53s (~1:52)

  // Note frequency helper (A4 = 440Hz, Neon 640.2nm reference)
  const NOTE_MAP = {
    D1: 36.71, E1: 41.20, F1: 43.65, G1: 49.00, A1: 55.00, B1: 61.74,
    C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.00, A2: 110.00, B2: 123.47,
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
  };
  const hz = (n) => NOTE_MAP[n] || 440;

  // Chord progression (4-bar cycles, Am9 -> Fmaj7#11 -> Dm9 -> Esus4/E)
  const PROG = [
    { name: 'Am9',      bass: 'A1', pad: ['A2', 'E3', 'B3', 'C4', 'G4'], arp: ['A3', 'E4', 'B4', 'A4', 'C5', 'E4', 'B4', 'G4'] },
    { name: 'Fmaj7#11', bass: 'F1', pad: ['F2', 'C3', 'E3', 'A3', 'B3'], arp: ['F3', 'C4', 'A4', 'E4', 'B4', 'A4', 'E4', 'C4'] },
    { name: 'Dm9',      bass: 'D1', pad: ['D2', 'A2', 'E3', 'F3', 'C4'], arp: ['D3', 'A3', 'E4', 'F4', 'A4', 'C5', 'E4', 'A3'] },
    { name: 'Esus',     bass: 'E1', pad: ['E2', 'B2', 'E3', 'A3', 'B3'], arp: ['E3', 'B3', 'E4', 'A4', 'B4', 'E5', 'B4', 'A4'] },
  ];

  // Lead melody phrases (Movement II peak, Bars 24..37)
  const MELODY = [
    // Bar 24 (Am9)
    { bar: 24.0, dur: 1.5, note: 'E5' },
    { bar: 25.5, dur: 1.0, note: 'D5' },
    { bar: 26.5, dur: 0.75, note: 'C5' },
    { bar: 27.25, dur: 1.25, note: 'B4' },
    // Bar 28 (Fmaj7#11)
    { bar: 28.0, dur: 1.0, note: 'A4' },
    { bar: 29.0, dur: 0.75, note: 'B4' },
    { bar: 29.75, dur: 0.75, note: 'C5' },
    { bar: 30.5, dur: 1.5, note: 'E5' },
    // Bar 32 (Dm9 — Climax)
    { bar: 32.0, dur: 1.5, note: 'A5' },
    { bar: 33.5, dur: 1.0, note: 'G5' },
    { bar: 34.5, dur: 1.5, note: 'E5' },
    // Bar 36 (Esus -> resolution into Afterglow)
    { bar: 36.0, dur: 1.0, note: 'D5' },
    { bar: 37.0, dur: 0.5, note: 'C5' },
    { bar: 37.5, dur: 1.5, note: 'B4' },
    { bar: 38.0, dur: 3.5, note: 'A4' },
  ];

  /* ------------------------------------------------------------------------
     Synthesized Stereo Reverb Impulse Response & Pink Noise Buffer
     ------------------------------------------------------------------------ */
  function createReverbIR(ac, seconds = 3.2, decay = 2.6) {
    const rate = ac.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = ac.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        const white = (Math.random() * 2 - 1) * env;
        lp = lp * 0.68 + white * 0.32; // warm dark concrete room absorption
        data[i] = lp * 0.9;
      }
    }
    return buf;
  }

  function createRainBuffer(ac, seconds = 8) {
    const rate = ac.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = ac.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + w * 0.0990460;
        b1 = 0.96300 * b1 + w * 0.2965164;
        b2 = 0.57000 * b2 + w * 1.0526913;
        b3 = 0.1848 * w;
        let pink = (b0 + b1 + b2 + b3 + b4 + b5) * 0.032;
        b4 = b3;
        b5 = b2 * 0.1;
        // Occasional soft glass raindrop tick
        if (Math.random() < 0.00035) {
          pink += (Math.random() * 2 - 1) * 0.14;
        }
        data[i] = pink;
      }
    }
    return buf;
  }

  /* ------------------------------------------------------------------------
     Shared Deterministic Composition Scheduler (Live OR Offline WAV)
     ------------------------------------------------------------------------ */
  function scheduleNocturne(ac, destNode, startOffsetSec = 0, stemState = { rain: true, pad: true, pulse: true, glass: true }) {
    const t0 = ac.currentTime + 0.04;
    const isOffline = typeof OfflineAudioContext !== 'undefined' && ac instanceof OfflineAudioContext;

    // Master bus + gentle glue compressor
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 18;
    comp.ratio.value = 3.2;
    comp.attack.value = 0.015;
    comp.release.value = 0.22;

    const masterGain = ac.createGain();
    masterGain.gain.value = 0.88;

    // Live interactive tone filter (subtle prism sweep on pointer move)
    const liveTilt = ac.createBiquadFilter();
    liveTilt.type = 'lowpass';
    liveTilt.frequency.value = 14000;
    liveTilt.Q.value = 0.7;

    // Concrete studio reverb send
    const reverb = ac.createConvolver();
    reverb.buffer = createReverbIR(ac, 3.4, 2.5);
    const reverbWet = ac.createGain();
    reverbWet.gain.value = 0.34;

    // Stereo tempo-synced tape delay (dotted eighth)
    const delayL = ac.createDelay(1.0);
    const delayR = ac.createDelay(1.0);
    delayL.delayTime.value = BEAT * 0.75;
    delayR.delayTime.value = BEAT * 1.125;
    const fbL = ac.createGain(); fbL.gain.value = 0.32;
    const fbR = ac.createGain(); fbR.gain.value = 0.28;
    const delayDamp = ac.createBiquadFilter();
    delayDamp.type = 'lowpass';
    delayDamp.frequency.value = 1900;
    const delayOut = ac.createGain();
    delayOut.gain.value = 0.26;

    const merger = ac.createChannelMerger(2);
    delayL.connect(delayDamp).connect(fbL).connect(delayR);
    delayR.connect(fbR).connect(delayL);
    delayL.connect(merger, 0, 0);
    delayR.connect(merger, 0, 1);
    merger.connect(delayOut).connect(liveTilt);

    reverb.connect(reverbWet).connect(liveTilt);
    liveTilt.connect(comp).connect(masterGain).connect(destNode);

    // Individual Stem Buses (mutable in real-time!)
    const stems = {
      rain: ac.createGain(),
      pad: ac.createGain(),
      pulse: ac.createGain(),
      glass: ac.createGain(),
    };
    stems.rain.gain.value = stemState.rain ? 1 : 0.0001;
    stems.pad.gain.value = stemState.pad ? 1 : 0.0001;
    stems.pulse.gain.value = stemState.pulse ? 1 : 0.0001;
    stems.glass.gain.value = stemState.glass ? 1 : 0.0001;

    stems.rain.connect(liveTilt);
    stems.pad.connect(liveTilt);
    stems.pad.connect(reverb);
    stems.pulse.connect(liveTilt);
    stems.glass.connect(liveTilt);
    stems.glass.connect(reverb);
    stems.glass.connect(delayL);

    const stopList = [];
    const when = (songSec) => t0 + (songSec - startOffsetSec);

    // 1. RAIN STEM (continuous stereo rain on studio glass)
    const rainSrc = ac.createBufferSource();
    rainSrc.buffer = createRainBuffer(ac, 8);
    rainSrc.loop = true;
    const rainHp = ac.createBiquadFilter();
    rainHp.type = 'highpass';
    rainHp.frequency.value = 320;
    const rainLp = ac.createBiquadFilter();
    rainLp.type = 'lowpass';
    rainLp.frequency.value = 2600;
    const rainEnv = ac.createGain();

    const endTime = when(TOTAL_SEC);
    if (endTime > t0) {
      rainEnv.gain.setValueAtTime(startOffsetSec < 3 ? 0.001 : 0.34, t0);
      if (startOffsetSec < 3) {
        rainEnv.gain.linearRampToValueAtTime(0.36, when(3.5));
      }
      // Dip slightly during bright Movement II, bloom back in Afterglow
      if (when(34) > t0) rainEnv.gain.setTargetAtTime(0.20, Math.max(t0, when(34)), 1.6);
      if (when(82) > t0) rainEnv.gain.setTargetAtTime(0.36, Math.max(t0, when(82)), 1.8);
      if (when(TOTAL_SEC - 5) > t0) {
        rainEnv.gain.setValueAtTime(0.34, Math.max(t0, when(TOTAL_SEC - 5)));
        rainEnv.gain.linearRampToValueAtTime(0.0001, endTime);
      }
      rainSrc.connect(rainHp).connect(rainLp).connect(rainEnv).connect(stems.rain);
      rainSrc.start(t0);
      rainSrc.stop(endTime + 0.1);
      stopList.push(rainSrc);
    }

    // 2. IGNITION CRACKLE + 60 Hz TRANSFORMER BLOOM (Bar 15.5 — ~33.2s)
    const igniteTime = when(15.5 * BAR);
    if (igniteTime >= t0 - 0.1 && igniteTime < endTime) {
      // Two micro-ignition gas pops
      [0, 0.24].forEach((dt) => {
        const pop = ac.createOscillator();
        const pGain = ac.createGain();
        pop.type = 'sawtooth';
        pop.frequency.setValueAtTime(120 + dt * 180, igniteTime + dt);
        pGain.gain.setValueAtTime(0.0001, igniteTime + dt);
        pGain.gain.linearRampToValueAtTime(0.07, igniteTime + dt + 0.008);
        pGain.gain.exponentialRampToValueAtTime(0.0001, igniteTime + dt + 0.09);
        pop.connect(pGain).connect(stems.glass);
        pop.start(igniteTime + dt);
        pop.stop(igniteTime + dt + 0.11);
        stopList.push(pop);
      });
    }

    // 3. WARM ANALOG FELT-PAD CHORDS (4-bar swells throughout)
    for (let bar = 0; bar < TOTAL_BARS; bar += 4) {
      const songStart = bar * BAR;
      const dur = Math.min(4 * BAR, TOTAL_SEC - songStart);
      if (songStart + dur <= startOffsetSec) continue;

      const chord = PROG[(bar / 4) % PROG.length];
      const st = Math.max(t0, when(songStart));
      const en = when(songStart + dur);
      const isMv2 = bar >= 16 && bar < 38;
      const isTail = bar >= 44;

      const chordFilter = ac.createBiquadFilter();
      chordFilter.type = 'lowpass';
      const peakCutoff = isMv2 ? 1280 : isTail ? 480 : 720;
      chordFilter.frequency.setValueAtTime(260, st);
      chordFilter.frequency.exponentialRampToValueAtTime(peakCutoff, Math.min(en, st + dur * 0.45));
      chordFilter.frequency.exponentialRampToValueAtTime(240, en + 0.6);

      const chordEnv = ac.createGain();
      const peakGain = isTail ? 0.065 : isMv2 ? 0.115 : 0.095;
      chordEnv.gain.setValueAtTime(0.0001, st);
      chordEnv.gain.linearRampToValueAtTime(peakGain, Math.min(en, st + 1.4));
      chordEnv.gain.setValueAtTime(peakGain * 0.88, Math.max(st + 1.5, en - 1.2));
      chordEnv.gain.linearRampToValueAtTime(0.0001, en + 0.9);

      chordFilter.connect(chordEnv).connect(stems.pad);

      chord.pad.forEach((n, idx) => {
        const osc = ac.createOscillator();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sawtooth';
        const detune = (idx - 2) * 3.8;
        osc.frequency.setValueAtTime(hz(n), st);
        osc.detune.setValueAtTime(detune, st);
        const voiceG = ac.createGain();
        voiceG.gain.value = idx === 0 ? 0.34 : 0.20;
        osc.connect(voiceG).connect(chordFilter);
        osc.start(st);
        osc.stop(en + 1.0);
        stopList.push(osc);
      });
    }

    // 4. SPARSE INERT GLASS DROPLETS (Movement I: Bars 2..15 & Movement III: Bars 38..47)
    for (let bar = 2; bar < TOTAL_BARS - 4; bar++) {
      if (bar >= 16 && bar < 38) continue; // Mv II uses main ostinato
      const chord = PROG[Math.floor(bar / 4) % PROG.length];
      const beats = bar < 16 ? [0.5, 2.5] : [0.0, 2.0];
      beats.forEach((bOff, bi) => {
        const songT = (bar + bOff / 4) * BAR;
        if (songT < startOffsetSec) return;
        const st = when(songT);
        const noteName = chord.arp[(bar * 2 + bi * 3) % chord.arp.length];
        const freq = hz(noteName) * (bar >= 38 && bi === 0 ? 1 : 1);

        const osc = ac.createOscillator();
        const over = ac.createOscillator();
        const env = ac.createGain();
        const oEnv = ac.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, st);
        over.type = 'triangle';
        over.frequency.setValueAtTime(freq * 2.003, st);

        const amp = bar >= 44 ? 0.065 : 0.095;
        env.gain.setValueAtTime(0.0001, st);
        env.gain.exponentialRampToValueAtTime(amp, st + 0.025);
        env.gain.exponentialRampToValueAtTime(0.0001, st + 2.6);

        oEnv.gain.setValueAtTime(0.0001, st);
        oEnv.gain.exponentialRampToValueAtTime(amp * 0.25, st + 0.015);
        oEnv.gain.exponentialRampToValueAtTime(0.0001, st + 0.85);

        osc.connect(env).connect(stems.glass);
        over.connect(oEnv).connect(stems.glass);
        osc.start(st); over.start(st);
        osc.stop(st + 2.7); over.stop(st + 0.9);
        stopList.push(osc, over);
      });
    }

    // 5. MOVEMENT II — PULSAR SUB-BASS, FELT KICK & 640nm ARPEGGIO (Bars 16..37)
    for (let bar = 16; bar < 38; bar++) {
      const chord = PROG[Math.floor(bar / 4) % PROG.length];
      const intensity = Math.min(1, (bar - 16) / 14); // builds gracefully toward bar 30

      // 5a. Warm Sub-Bass (2 half-note pulses per bar)
      [0, 2].forEach((b) => {
        const songT = bar * BAR + b * BEAT;
        if (songT < startOffsetSec) return;
        const st = when(songT);
        const bass = ac.createOscillator();
        const subLp = ac.createBiquadFilter();
        const bEnv = ac.createGain();

        bass.type = 'triangle';
        bass.frequency.setValueAtTime(hz(chord.bass) * 2, st); // A2/F2/D2/E2 clean warm fundamental
        subLp.type = 'lowpass';
        subLp.frequency.setValueAtTime(190 + intensity * 120, st);

        bEnv.gain.setValueAtTime(0.0001, st);
        bEnv.gain.exponentialRampToValueAtTime(0.24, st + 0.03);
        bEnv.gain.exponentialRampToValueAtTime(0.0001, st + BEAT * 1.85);

        bass.connect(subLp).connect(bEnv).connect(stems.pulse);
        bass.start(st);
        bass.stop(st + BEAT * 1.9);
        stopList.push(bass);
      });

      // 5b. Muted Felt Heartbeat Kick (beats 0 and 2.5 — subtle syncopation)
      [0, 1.5, 2.5].forEach((b, ki) => {
        if (bar < 20 && ki === 1) return; // simpler pulse first 4 bars
        const songT = bar * BAR + b * BEAT;
        if (songT < startOffsetSec) return;
        const st = when(songT);

        const kick = ac.createOscillator();
        const kEnv = ac.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(ki === 0 ? 115 : 92, st);
        kick.frequency.exponentialRampToValueAtTime(42, st + 0.14);

        const gainAmt = ki === 0 ? 0.28 : 0.15;
        kEnv.gain.setValueAtTime(0.0001, st);
        kEnv.gain.linearRampToValueAtTime(gainAmt, st + 0.006);
        kEnv.gain.exponentialRampToValueAtTime(0.0001, st + 0.26);

        kick.connect(kEnv).connect(stems.pulse);
        kick.start(st);
        kick.stop(st + 0.28);
        stopList.push(kick);
      });

      // 5c. Filament 8th-Note Glass Arpeggio (8 steps per bar)
      for (let step = 0; step < 8; step++) {
        const songT = bar * BAR + step * (BEAT * 0.5);
        if (songT < startOffsetSec) return;
        const st = when(songT);
        const noteName = chord.arp[step % chord.arp.length];
        const freq = hz(noteName);

        const osc = ac.createOscillator();
        const flt = ac.createBiquadFilter();
        const env = ac.createGain();

        osc.type = step % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, st);

        flt.type = 'lowpass';
        const cutoff = 680 + intensity * 2100 + (step % 4 === 0 ? 450 : 0);
        flt.frequency.setValueAtTime(cutoff, st);
        flt.frequency.exponentialRampToValueAtTime(420, st + 0.35);

        const accent = step % 4 === 0 ? 0.125 : 0.085;
        env.gain.setValueAtTime(0.0001, st);
        env.gain.linearRampToValueAtTime(accent, st + 0.008);
        env.gain.exponentialRampToValueAtTime(0.0001, st + 0.42);

        osc.connect(flt).connect(env).connect(stems.glass);
        osc.start(st);
        osc.stop(st + 0.46);
        stopList.push(osc);
      }
    }

    // 6. LEAD 640nm MELODY VOICE (Bars 24..38)
    MELODY.forEach((m) => {
      const songT = m.bar * BAR;
      const dur = m.dur * BEAT;
      if (songT + dur <= startOffsetSec) return;
      const st = Math.max(t0, when(songT));
      const en = when(songT + dur);

      const lead = ac.createOscillator();
      const vib = ac.createOscillator();
      const vibG = ac.createGain();
      const lFlt = ac.createBiquadFilter();
      const lEnv = ac.createGain();

      lead.type = 'triangle';
      lead.frequency.setValueAtTime(hz(m.note), st);

      vib.type = 'sine';
      vib.frequency.setValueAtTime(4.8, st);
      vibG.gain.setValueAtTime(3.2, st);
      vib.connect(vibG).connect(lead.frequency);

      lFlt.type = 'lowpass';
      lFlt.frequency.setValueAtTime(2200, st);

      lEnv.gain.setValueAtTime(0.0001, st);
      lEnv.gain.linearRampToValueAtTime(0.145, Math.min(en, st + 0.11));
      lEnv.gain.setValueAtTime(0.12, Math.max(st + 0.12, en - 0.18));
      lEnv.gain.exponentialRampToValueAtTime(0.0001, en + 0.85);

      lead.connect(lFlt).connect(lEnv).connect(stems.glass);
      lead.start(st); vib.start(st);
      lead.stop(en + 0.9); vib.stop(en + 0.9);
      stopList.push(lead, vib);
    });

    // 7. FINAL SUSPENDED BOROSILICATE CHORD AT BAR 46 (Afterglow farewell)
    const farewellT = when(46 * BAR);
    if (farewellT >= t0 - 0.1 && farewellT < endTime) {
      ['A3', 'E4', 'B4', 'E5'].forEach((n, i) => {
        const osc = ac.createOscillator();
        const env = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(hz(n), farewellT + i * 0.16);
        env.gain.setValueAtTime(0.0001, farewellT + i * 0.16);
        env.gain.exponentialRampToValueAtTime(0.085, farewellT + i * 0.16 + 0.06);
        env.gain.exponentialRampToValueAtTime(0.0001, farewellT + i * 0.16 + 6.5);
        osc.connect(env).connect(stems.glass);
        osc.start(farewellT + i * 0.16);
        osc.stop(farewellT + i * 0.16 + 6.8);
        stopList.push(osc);
      });
    }

    return {
      stems,
      liveTilt,
      stopAll() {
        if (isOffline) return;
        const now = ac.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setTargetAtTime(0.0001, now, 0.04);
        setTimeout(() => {
          stopList.forEach((n) => {
            try { n.stop(); } catch {}
          });
        }, 180);
      },
    };
  }

  /* ------------------------------------------------------------------------
     Studio-Grade 16-bit Stereo PCM WAV Encoder (OfflineAudioContext)
     ------------------------------------------------------------------------ */
  function encodeWav(audioBuffer) {
    const numChannels = audioBuffer.numberOfChannels;
    const sampleRate = audioBuffer.sampleRate;
    const numFrames = audioBuffer.length;
    const bytesPerSample = 2;
    const blockAlign = numChannels * bytesPerSample;
    const dataSize = numFrames * blockAlign;
    const buf = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buf);

    const writeStr = (off, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataSize, true);

    const left = audioBuffer.getChannelData(0);
    const right = numChannels > 1 ? audioBuffer.getChannelData(1) : left;
    let offset = 44;
    for (let i = 0; i < numFrames; i++) {
      const l = Math.max(-1, Math.min(1, left[i]));
      const r = Math.max(-1, Math.min(1, right[i]));
      view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
      offset += 2;
      view.setInt16(offset, r < 0 ? r * 0x8000 : r * 0x7fff, true);
      offset += 2;
    }
    return new Blob([buf], { type: 'audio/wav' });
  }

  /* ------------------------------------------------------------------------
     Live Transport State
     ------------------------------------------------------------------------ */
  let liveAC = null;
  let analyser = null;
  let freqBins = null;
  let activeGraph = null;
  let playing = false;
  let playStartAC = 0;
  let playOffsetSec = 0;
  let currentSongSec = 0;
  const stemState = { rain: true, pad: true, pulse: true, glass: true };

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function getMovementInfo(sec) {
    if (sec < 16 * BAR) return { idx: 0, label: 'I · 0 V Rain on Borosilicate' };
    if (sec < 38 * BAR) return { idx: 1, label: 'II · 10 kV Ignition (640.2 nm)' };
    return { idx: 2, label: 'III · Afterglow (Cooling Glass)' };
  }

  function startPlayback(fromSec = currentSongSec) {
    if (window.VELA_AUDIO) window.VELA_AUDIO.claim('t004');
    stopPlayback(false);
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    if (!liveAC) liveAC = new AudioCtor();
    if (liveAC.state === 'suspended') liveAC.resume().catch(() => {});

    if (!analyser) {
      analyser = liveAC.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.82;
      freqBins = new Uint8Array(analyser.frequencyBinCount);
      analyser.connect(liveAC.destination);
    }

    playOffsetSec = fromSec >= TOTAL_SEC - 0.5 ? 0 : fromSec;
    activeGraph = scheduleNocturne(liveAC, analyser, playOffsetSec, stemState);
    playStartAC = liveAC.currentTime + 0.04;
    playing = true;
    btnPlay.classList.add('on');
    btnPlay.textContent = 'Pause';
  }

  function stopPlayback(resetPos = false) {
    if (activeGraph) {
      activeGraph.stopAll();
      activeGraph = null;
    }
    playing = false;
    if (resetPos) currentSongSec = 0;
    btnPlay.classList.remove('on');
    btnPlay.textContent = 'Play Nocturne';
    if (liveAC && liveAC.state === 'running') {
      setTimeout(() => {
        if (!playing && liveAC && liveAC.state === 'running') {
          try { liveAC.suspend(); } catch {}
        }
      }, 200);
    }
  }

  if (window.VELA_AUDIO) {
    window.VELA_AUDIO.register('t004', () => {
      if (playing || activeGraph) {
        stopPlayback(false);
        statusEl.textContent = `Paused · ${getMovementInfo(currentSongSec).label}`;
      }
    });
  }

  btnPlay.addEventListener('click', () => {
    if (playing) {
      stopPlayback(false);
      statusEl.textContent = `Paused · ${getMovementInfo(currentSongSec).label}`;
    } else {
      startPlayback(currentSongSec);
    }
  });

  mvBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetBar = Number(btn.dataset.nocturneMv);
      currentSongSec = targetBar * BAR;
      startPlayback(currentSongSec);
    });
  });

  progressBar.addEventListener('click', (e) => {
    const rect = progressBar.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    currentSongSec = frac * TOTAL_SEC;
    if (playing) startPlayback(currentSongSec);
    else updateTransportUI();
  });

  stemBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.stem;
      stemState[key] = !stemState[key];
      btn.classList.toggle('on', stemState[key]);
      if (activeGraph && liveAC && activeGraph.stems[key]) {
        activeGraph.stems[key].gain.setTargetAtTime(stemState[key] ? 1 : 0.0001, liveAC.currentTime, 0.08);
      }
    });
  });

  btnExportWav.addEventListener('click', async () => {
    const OfflineCtor = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OfflineCtor) return;
    btnExportWav.disabled = true;
    btnExportWav.textContent = 'Rendering 44.1kHz…';
    statusEl.textContent = 'Mastering stereo 16-bit PCM WAV…';

    try {
      const sampleRate = 44100;
      const offCtx = new OfflineCtor(2, Math.ceil(sampleRate * (TOTAL_SEC + 1.5)), sampleRate);
      scheduleNocturne(offCtx, offCtx.destination, 0, { rain: true, pad: true, pulse: true, glass: true });
      const rendered = await offCtx.startRendering();
      const wavBlob = encodeWav(rendered);
      const url = URL.createObjectURL(wavBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'vela-t004-nocturne-640nm.wav';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      statusEl.textContent = 'Master exported: vela-t004-nocturne-640nm.wav';
    } catch {
      statusEl.textContent = 'WAV export unavailable in this browser';
    } finally {
      btnExportWav.disabled = false;
      btnExportWav.textContent = 'Download Master (.WAV)';
    }
  });

  /* ------------------------------------------------------------------------
     Real-Time Rain-on-Borosilicate & Volumetric 640nm Cinema Renderer
     ------------------------------------------------------------------------ */
  let nw = 900;
  let nh = 440;
  let pointerX = 0.5;
  let pointerY = 0.5;

  const droplets = Array.from({ length: 115 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1.0 + Math.random() * 2.8,
    vy: 0.00035 + Math.random() * 0.0014,
    wobble: Math.random() * Math.PI * 2,
    streak: 4 + Math.random() * 14,
  }));

  function resizeNocturne() {
    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    nw = rect.width;
    nh = rect.height;
    canvas.width = Math.round(nw * dpr);
    canvas.height = Math.round(nh * dpr);
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    pointerX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    pointerY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    if (activeGraph && liveAC) {
      // Gentle interactive optical sheen on the master filter
      const targetHz = 4200 + pointerX * 11800;
      activeGraph.liveTilt.frequency.setTargetAtTime(targetHz, liveAC.currentTime, 0.08);
    }
  });

  function updateTransportUI() {
    const frac = Math.min(1, currentSongSec / TOTAL_SEC);
    progressFill.style.width = `${(frac * 100).toFixed(2)}%`;
    timeEl.textContent = `${fmtTime(currentSongSec)} / ${fmtTime(TOTAL_SEC)}`;
    const mv = getMovementInfo(currentSongSec);
    mvBtns.forEach((b, i) => b.classList.toggle('on', i === mv.idx));
    if (playing) statusEl.textContent = mv.label;
  }

  function drawNocturne(now) {
    const t = now * 0.001;

    if (playing && liveAC) {
      currentSongSec = playOffsetSec + Math.max(0, liveAC.currentTime - playStartAC);
      if (currentSongSec >= TOTAL_SEC) {
        stopPlayback(true);
        statusEl.textContent = 'Transmission complete · 0 V';
      }
      updateTransportUI();
    }

    // Read real-time audio spectrum energy
    let bassEnergy = 0;
    let midEnergy = 0;
    if (playing && analyser && freqBins) {
      analyser.getByteFrequencyData(freqBins);
      for (let i = 1; i < 10; i++) bassEnergy += freqBins[i];
      for (let i = 12; i < 48; i++) midEnergy += freqBins[i];
      bassEnergy = bassEnergy / (9 * 255);
      midEnergy = midEnergy / (36 * 255);
    }

    // Physical voltage curve tied to musical movements
    let voltagePower = 0;
    if (!playing && currentSongSec === 0) {
      // Gentle breathing preview glow when idle
      voltagePower = 0.22 + 0.06 * Math.sin(t * 0.9);
    } else if (currentSongSec < 15.4 * BAR) {
      // Movement I: Inert blue-hour stillness with faint pre-ionization hint
      voltagePower = 0.03 + 0.04 * (currentSongSec / (15.4 * BAR));
    } else if (currentSongSec < 16.0 * BAR) {
      // Gas ignition sputter!
      voltagePower = Math.sin(t * 58) > -0.1 ? 0.65 : 0.08;
    } else if (currentSongSec < 38.0 * BAR) {
      // Movement II: Full luminous 640.2 nm ignition pulsing with bass/mid energy
      const build = Math.min(1, (currentSongSec - 16 * BAR) / (12 * BAR));
      voltagePower = 0.68 + build * 0.28 + bassEnergy * 0.35;
    } else {
      // Movement III: Cooling ruby afterglow back to clear glass
      const cool = Math.max(0, 1 - (currentSongSec - 38 * BAR) / (11 * BAR));
      voltagePower = cool * cool * 0.72 + midEnergy * 0.22;
    }

    // 1. Twilight rain-window backdrop
    const bg = ctx2d.createLinearGradient(0, 0, 0, nh);
    bg.addColorStop(0, '#07090e');
    bg.addColorStop(0.55, '#0c1017');
    bg.addColorStop(1, '#06070a');
    ctx2d.fillStyle = bg;
    ctx2d.fillRect(0, 0, nw, nh);

    // Subtle industrial steel window mullions
    ctx2d.strokeStyle = 'rgba(180, 196, 214, 0.06)';
    ctx2d.lineWidth = 2;
    ctx2d.beginPath();
    ctx2d.moveTo(nw * 0.28, 0); ctx2d.lineTo(nw * 0.28, nh);
    ctx2d.moveTo(nw * 0.72, 0); ctx2d.lineTo(nw * 0.72, nh);
    ctx2d.moveTo(0, nh * 0.64); ctx2d.lineTo(nw, nh * 0.64);
    ctx2d.stroke();

    const tubeX = nw * (0.5 + (pointerX - 0.5) * 0.06);
    const tubeTop = nh * 0.12;
    const tubeBot = nh * 0.88;

    // 2. Volumetric 640nm Atmospheric Glow & Caustic Prism Rings
    if (voltagePower > 0.02) {
      ctx2d.save();
      ctx2d.globalCompositeOperation = 'lighter';

      const rad = Math.max(nw, nh) * (0.28 + voltagePower * 0.36);
      const bloom = ctx2d.createRadialGradient(tubeX, nh * 0.5, 4, tubeX, nh * 0.5, rad);
      bloom.addColorStop(0, `rgba(255, 59, 31, ${Math.min(0.45, 0.36 * voltagePower)})`);
      bloom.addColorStop(0.35, `rgba(255, 59, 31, ${0.14 * voltagePower})`);
      bloom.addColorStop(0.7, `rgba(145, 22, 16, ${0.04 * voltagePower})`);
      bloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx2d.fillStyle = bloom;
      ctx2d.fillRect(0, 0, nw, nh);

      // Reactive harmonic refraction rings synced to FFT
      for (let r = 0; r < 3; r++) {
        const ringR = 52 + r * 58 + bassEnergy * (95 + r * 35) + Math.sin(t * 1.4 + r) * 8;
        ctx2d.strokeStyle = `rgba(255, 76, 36, ${(0.12 - r * 0.03) * voltagePower * (0.6 + midEnergy * 1.4)})`;
        ctx2d.lineWidth = 1.4;
        ctx2d.beginPath();
        ctx2d.ellipse(tubeX, nh * 0.5, ringR * 1.45, ringR * 0.72, (pointerX - 0.5) * 0.2, 0, Math.PI * 2);
        ctx2d.stroke();
      }

      // Live vertical audio waveform shimmer flanking the borosilicate tube
      if (playing && freqBins && voltagePower > 0.15) {
        ctx2d.strokeStyle = `rgba(255, 118, 62, ${0.28 * voltagePower})`;
        ctx2d.lineWidth = 1.2;
        [-1, 1].forEach((side) => {
          ctx2d.beginPath();
          const pts = 44;
          for (let i = 0; i <= pts; i++) {
            const u = i / pts;
            const y = tubeTop + u * (tubeBot - tubeTop);
            const bin = freqBins[Math.min(freqBins.length - 1, 2 + i)];
            const amp = (bin / 255) * (36 + voltagePower * 48) * Math.sin(u * Math.PI);
            const x = tubeX + side * (16 + amp);
            if (i === 0) ctx2d.moveTo(x, y);
            else ctx2d.lineTo(x, y);
          }
          ctx2d.stroke();
        });
      }

      ctx2d.restore();
    }

    // 3. Central Vertical Borosilicate Tube (Inert Clear Glass -> 640nm Plasma)
    ctx2d.lineCap = 'round';
    if (voltagePower > 0.04) {
      ctx2d.save();
      ctx2d.globalCompositeOperation = 'lighter';
      ctx2d.shadowColor = `rgba(255, 59, 31, ${Math.min(1, voltagePower)})`;
      ctx2d.shadowBlur = 24 + voltagePower * 28;
      ctx2d.strokeStyle = `rgba(255, 68, 34, ${Math.min(0.95, 0.85 * voltagePower)})`;
      ctx2d.lineWidth = 7 + voltagePower * 3.5;
      ctx2d.beginPath(); ctx2d.moveTo(tubeX, tubeTop); ctx2d.lineTo(tubeX, tubeBot); ctx2d.stroke();

      ctx2d.shadowColor = `rgba(255, 224, 175, ${Math.min(1, voltagePower)})`;
      ctx2d.shadowBlur = 8;
      ctx2d.strokeStyle = `rgba(255, 242, 220, ${Math.min(0.98, voltagePower * 1.15)})`;
      ctx2d.lineWidth = 2.2 + voltagePower * 1.6;
      ctx2d.beginPath(); ctx2d.moveTo(tubeX, tubeTop); ctx2d.lineTo(tubeX, tubeBot); ctx2d.stroke();
      ctx2d.restore();
    } else {
      // Unlit transparent borosilicate glass
      ctx2d.strokeStyle = 'rgba(205, 218, 232, 0.22)';
      ctx2d.lineWidth = 8;
      ctx2d.beginPath(); ctx2d.moveTo(tubeX, tubeTop); ctx2d.lineTo(tubeX, tubeBot); ctx2d.stroke();
      ctx2d.strokeStyle = 'rgba(255, 255, 255, 0.34)';
      ctx2d.lineWidth = 1.5;
      ctx2d.beginPath(); ctx2d.moveTo(tubeX - 1.5, tubeTop); ctx2d.lineTo(tubeX - 1.5, tubeBot); ctx2d.stroke();
    }

    // End-caps
    [tubeTop, tubeBot].forEach((ey) => {
      ctx2d.fillStyle = '#8e8a84';
      ctx2d.fillRect(tubeX - 5, ey - 3, 10, 6);
    });

    // 4. Rain Droplets on Glass Catching 640nm Specular Glints
    droplets.forEach((d) => {
      d.y += d.vy * (stemState.rain ? 1 : 0.18);
      if (d.y > 1.04) {
        d.y = -0.04;
        d.x = Math.random();
      }
      const px = d.x * nw + Math.sin(t * 0.7 + d.wobble) * 1.4;
      const py = d.y * nh;
      const distX = Math.abs(px - tubeX) / (nw * 0.45);
      const warmHit = Math.max(0, 1 - distX) * voltagePower;

      // Subtle trailing rain streak
      ctx2d.strokeStyle = warmHit > 0.1
        ? `rgba(255, 130, 88, ${0.16 * warmHit})`
        : 'rgba(175, 195, 218, 0.08)';
      ctx2d.lineWidth = Math.max(0.8, d.r * 0.45);
      ctx2d.beginPath();
      ctx2d.moveTo(px, py - d.streak);
      ctx2d.lineTo(px, py);
      ctx2d.stroke();

      // Specular droplet pearl
      ctx2d.fillStyle = warmHit > 0.08
        ? `rgba(255, 190, 145, ${0.28 + warmHit * 0.65})`
        : 'rgba(195, 212, 230, 0.24)';
      ctx2d.beginPath();
      ctx2d.arc(px, py, d.r, 0, Math.PI * 2);
      ctx2d.fill();
    });
  }

  // Expose resize hook for tab switching
  window.resizeNocturneStage = resizeNocturne;
  window.addEventListener('resize', resizeNocturne);
  resizeNocturne();
  updateTransportUI();

  function frame(now) {
    const panel = document.getElementById('panel-t004');
    if (panel && panel.classList.contains('active')) {
      drawNocturne(now);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
