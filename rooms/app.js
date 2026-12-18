/* ==========================================================================
   VELA · 10 — Interactive Transmissions, Web Audio Synthesis & Studio UI
   Works 100% standalone (file:// or HTTP), zero external runtime dependencies.
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     Global Audio Focus Bus — Ensures Switching Transmissions Stops Prior Audio
     ------------------------------------------------------------------------ */
  const audioStoppers = new Map();
  window.VELA_AUDIO = {
    register(id, stopFn) {
      audioStoppers.set(id, stopFn);
    },
    claim(id) {
      audioStoppers.forEach((fn, key) => {
        if (key !== id) {
          try { fn(); } catch {}
        }
      });
    },
    stopAll() {
      audioStoppers.forEach((fn) => {
        try { fn(); } catch {}
      });
    },
  };
  window.VELA_STOP_ALL_AUDIO = () => {
    window.VELA_AUDIO.stopAll();
  };
  window.addEventListener('pagehide', () => window.VELA_STOP_ALL_AUDIO());
  window.addEventListener('message', (e) => {
    if (e.data && e.data.type === 'VELA_MUTE') window.VELA_STOP_ALL_AUDIO();
  });

  /* ------------------------------------------------------------------------
     Utility: Toast & Clipboard
     ------------------------------------------------------------------------ */
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  async function copyText(text, label = 'Copied · 640nm') {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      showToast(label);
    } catch {
      showToast('Select text manually to copy');
    }
  }

  /* ------------------------------------------------------------------------
     Global Voltage Switch (10 kV Excited ↔ 0 V Inert)
     ------------------------------------------------------------------------ */
  const htmlEl = document.documentElement;
  const voltageToggle = document.getElementById('voltageToggle');
  const voltageLabel = document.getElementById('voltageLabel');

  voltageToggle.addEventListener('click', () => {
    const isExcited = htmlEl.getAttribute('data-state') !== 'inert';
    if (isExcited) {
      htmlEl.setAttribute('data-state', 'inert');
      voltageLabel.textContent = '0 V · Inert';
      voltageToggle.setAttribute('aria-pressed', 'false');
      showToast('0 V · Inert Daylight State');
    } else {
      htmlEl.setAttribute('data-state', 'excited');
      voltageLabel.textContent = '10 kV · Excited';
      voltageToggle.setAttribute('aria-pressed', 'true');
      showToast('10 kV · 640.2 nm Excited');
    }
  });

  /* ------------------------------------------------------------------------
     Annotated Constants Cross-Highlighting
     ------------------------------------------------------------------------ */
  const pins = document.querySelectorAll('.pin[data-const]');
  const specRows = document.querySelectorAll('.spec-row[data-const]');

  function activateConstant(id) {
    pins.forEach((p) => p.classList.toggle('active', p.dataset.const === id));
    specRows.forEach((r) => r.classList.toggle('active', r.dataset.const === id));
  }

  pins.forEach((pin) => {
    pin.addEventListener('mouseenter', () => activateConstant(pin.dataset.const));
    pin.addEventListener('click', () => activateConstant(pin.dataset.const));
  });

  specRows.forEach((row) => {
    row.addEventListener('mouseenter', () => activateConstant(row.dataset.const));
    row.addEventListener('click', () => activateConstant(row.dataset.const));
  });

  /* ------------------------------------------------------------------------
     Copy Prompt Buttons, Hex Swatches, and One-Click Full Canon Brief
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-copy-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.copyTarget);
      if (target) copyText(target.textContent.trim(), 'Prompt copied · 640nm');
    });
  });

  document.querySelectorAll('[data-copy-hex]').forEach((card) => {
    card.addEventListener('click', () => {
      const hex = card.dataset.copyHex;
      copyText(hex, `Copied ${hex}`);
    });
  });

  const FULL_CANON_BRIEF = `# VELA · 10 ✦ — Open Character Canon (v2.1)
Tagline: Cool as glass. Twice the fire. Element 10 ✦
Emitted: 640.2 nm Vermilion (#FF3B1F), left side. Borrowed: ~450 nm Cobalt (#3B82F6), right side (not the color neon glows).
Palette: #08080A Obsidian, #EDEBE6 Raw Bone, #8E8A84 Brushed Aluminum, #17191F Rain Twilight, #FFB020 Filament Core.

IDENTITY PROMPT (CLOSE / MEDIUM · v2.1):
a 30-year-old androgynous East Asian artist with sculpted high cheekbones, a defined angular jawline, straight narrow nose bridge, smooth matte warm-ivory skin, calm dark espresso eyes, and a quiet composed expression, short tousled sculptural matte pale silver-white hair cropped neat around the ears, thin minimalist clear crystal-acetate eyeglasses whose left rim catches warm vermilion light (#FF3B1F) and right rim catches cool cobalt light (#3B82F6), no jewelry except a single tiny brushed-silver four-pointed star collar pin, wearing an oversized raw bone-white heavy matte cotton studio chore jacket over a matte black high-neck knit turtleneck, holding a slim fountain-pen-sized (15 cm) hand-blown clear borosilicate glass tube glowing with a thin warm vermilion-orange neon filament

RULINGS:
- One brushed-silver four-pointed star (✦) pin is the only hardware; no other jewelry
- Wardrobe follows weather and setting; the bone chore jacket is the studio anchor, not a uniform
- At 10 kV VELA may laugh, never toward the lens and never on cue
- First person in text, "VELA" on placards, no pronouns in prompts

NEVER-LIST:
- Never cyberpunk purple, magenta, hot pink, or cyan lighting
- Never glowing circuits, HUDs, or wires on skin
- Never influencer smiles, logos, or text on clothes
- Never the word "young" or teenager-coded proportions
- Never a brand name attached to the light`;

  document.getElementById('btnCopyFullCanon').addEventListener('click', () => {
    copyText(FULL_CANON_BRIEF, 'Full VELA Brief Copied');
  });

  /* ------------------------------------------------------------------------
     Lightbox Viewer
     ------------------------------------------------------------------------ */
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCap = document.getElementById('lightboxCap');

  document.querySelectorAll('[data-lightbox]').forEach((el) => {
    el.addEventListener('click', () => {
      lightboxImg.src = el.dataset.lightbox;
      lightboxImg.alt = el.dataset.caption || 'VELA studio plate';
      lightboxCap.textContent = el.dataset.caption || '';
      lightbox.classList.add('open');
    });
  });

  lightbox.addEventListener('click', () => lightbox.classList.remove('open'));
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') lightbox.classList.remove('open');
  });

  /* ------------------------------------------------------------------------
     Transmission Tabs
     ------------------------------------------------------------------------ */
  const tabs = document.querySelectorAll('.t-tab');
  const panels = {
    t001: document.getElementById('panel-t001'),
    t002: document.getElementById('panel-t002'),
    t003: document.getElementById('panel-t003'),
    t004: document.getElementById('panel-t004'),
    t005: document.getElementById('panel-t005'),
  };
  let activeTab = 't001';

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const id = tab.dataset.tab;
      activeTab = id;
      if (window.VELA_STOP_ALL_AUDIO) window.VELA_STOP_ALL_AUDIO();
      tabs.forEach((t) => {
        const isCurrent = t.dataset.tab === id;
        t.classList.toggle('active', isCurrent);
        t.setAttribute('aria-selected', String(isCurrent));
      });
      Object.entries(panels).forEach(([key, panel]) => {
        if (panel) panel.classList.toggle('active', key === id);
      });
      if (id === 't001') resizeChamber();
      if (id === 't002') resizeOsc();
      if (id === 't004' && window.resizeNocturneStage) window.resizeNocturneStage();
      if (id === 't005' && window.resizeSideBStage) window.resizeSideBStage();
    });
  });

  /* ------------------------------------------------------------------------
     Shared Lazy Web Audio Context
     ------------------------------------------------------------------------ */
  let audioCtx = null;
  function getAudioContext() {
    if (!audioCtx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) audioCtx = new AudioCtor();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  /* ========================================================================
     TRANSMISSION T-001 · CHAMBER 640 (Interactive Volumetric Neon Sculpture)
     ======================================================================== */
  const chamberCanvas = document.getElementById('chamberCanvas');
  const cctx = chamberCanvas.getContext('2d');
  const chamberVoltageInput = document.getElementById('chamberVoltage');
  const chamberVoltageReadout = document.getElementById('chamberVoltageReadout');
  const tubeCountLabel = document.getElementById('tubeCountLabel');
  const btnAddTube = document.getElementById('btnAddTube');
  const btnPresetMonolith = document.getElementById('btnPresetMonolith');
  const btnPresetCorner = document.getElementById('btnPresetCorner');
  const btnChamberAudio = document.getElementById('btnChamberAudio');
  const btnSavePlate = document.getElementById('btnSavePlate');

  let cw = 900;
  let ch = 480;
  let chamberVoltage = 10.0;
  let tubes = [];
  let dust = [];
  let dragState = null; // { tubeIdx, mode: 'move'|'a'|'b', offsetX, offsetY }

  // Harmonic Transformer Drone & Interactive Glass Spark Nodes
  let humActive = false;
  let humNodes = null;
  let dragBuzzNodes = null;
  let lastVoltagePingMs = 0;

  function initDust() {
    dust = Array.from({ length: 46 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.86,
      r: 0.7 + Math.random() * 1.4,
      vx: (Math.random() - 0.5) * 0.00018,
      vy: -0.00008 - Math.random() * 0.00018,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  function setPresetTriptych() {
    tubes = [
      { ax: 0.50, ay: 0.14, bx: 0.50, by: 0.78, seed: 1.1 },
      { ax: 0.25, ay: 0.24, bx: 0.34, by: 0.75, seed: 2.7 },
      { ax: 0.74, ay: 0.30, bx: 0.74, by: 0.76, seed: 4.3 },
    ];
    updateChamberLabels();
  }

  function setPresetMonolith() {
    tubes = [
      { ax: 0.58, ay: 0.13, bx: 0.58, by: 0.79, seed: 0.8 },
    ];
    updateChamberLabels();
  }

  function updateChamberLabels() {
    chamberVoltageReadout.textContent = `${chamberVoltage.toFixed(1)} kV`;
    const stateWord = chamberVoltage < 2.4 ? 'Inert' : 'Excited';
    tubeCountLabel.textContent = `${tubes.length} tube${tubes.length === 1 ? '' : 's'} · ${chamberVoltage.toFixed(1)} kV (${stateWord})`;
    updateHumAudio();
  }

  function resizeChamber() {
    const rect = chamberCanvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = Math.max(320, rect.width);
    ch = Math.max(320, rect.height);
    chamberCanvas.width = Math.round(cw * dpr);
    chamberCanvas.height = Math.round(ch * dpr);
    cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function toggleHumAudio() {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (!humActive) {
      window.VELA_AUDIO.claim('t001');
      const master = ctx.createGain();
      master.gain.value = 0.0001;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 280;
      filter.Q.value = 1.4;

      // Subtle 60Hz glass transformer hum + warm harmonic fifth (110Hz & 165Hz)
      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.value = 60;

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = 120;

      const osc3 = ctx.createOscillator();
      osc3.type = 'sine';
      osc3.frequency.value = 180;

      const g1 = ctx.createGain(); g1.gain.value = 0.42;
      const g2 = ctx.createGain(); g2.gain.value = 0.12;
      const g3 = ctx.createGain(); g3.gain.value = 0.08;

      osc1.connect(g1).connect(filter);
      osc2.connect(g2).connect(filter);
      osc3.connect(g3).connect(filter);
      filter.connect(master).connect(ctx.destination);

      osc1.start();
      osc2.start();
      osc3.start();

      humNodes = { master, filter, osc1, osc2, osc3 };
      humActive = true;
      btnChamberAudio.classList.add('on');
      btnChamberAudio.textContent = 'Hum: On';
      updateHumAudio();
    } else {
      if (humNodes) {
        const now = ctx.currentTime;
        humNodes.master.gain.cancelScheduledValues(now);
        humNodes.master.gain.setTargetAtTime(0.0001, now, 0.08);
        const old = humNodes;
        setTimeout(() => {
          try { old.osc1.stop(); old.osc2.stop(); old.osc3.stop(); } catch {}
        }, 320);
        humNodes = null;
      }
      humActive = false;
      btnChamberAudio.classList.remove('on');
      btnChamberAudio.textContent = 'Hum: Off';
    }
  }

  function playTubeSparkPing(intensity = 1, pitchNorm = 0.5) {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const normV = Math.max(0.15, Math.min(1, chamberVoltage / 15));
    const scale = [293.66, 329.63, 440.0, 493.88, 659.25];
    const baseFreq = scale[Math.min(scale.length - 1, Math.max(0, Math.floor(pitchNorm * scale.length)))]
      * (0.94 + normV * 0.12);

    const osc = ctx.createOscillator();
    const over = ctx.createOscillator();
    const env = ctx.createGain();
    const overG = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    over.type = 'triangle';
    over.frequency.setValueAtTime(baseFreq * 2.003, now);

    const peak = Math.min(0.065, Math.max(0.02, 0.045 * intensity * (0.45 + normV * 0.65)));
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

    overG.gain.value = 0.22;
    osc.connect(env);
    over.connect(overG).connect(env);
    env.connect(ctx.destination);

    osc.start(now);
    over.start(now);
    osc.stop(now + 0.42);
    over.stop(now + 0.42);
  }

  function startDragGlassBuzz() {
    if (dragBuzzNodes) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const normV = Math.max(0.15, (chamberVoltage - 1.5) / 13.5);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.setTargetAtTime(0.032 * Math.min(1, normV + 0.2), now, 0.04);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260 + normV * 240;

    const o1 = ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = 60;

    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = 180;
    const g2 = ctx.createGain();
    g2.gain.value = 0.16;

    o1.connect(lp);
    o2.connect(g2).connect(lp);
    lp.connect(master).connect(ctx.destination);
    o1.start(now);
    o2.start(now);
    dragBuzzNodes = { master, lp, o1, o2 };
  }

  function updateDragGlassBuzz(normY) {
    if (!dragBuzzNodes || !audioCtx) return;
    const now = audioCtx.currentTime;
    const cutoff = 220 + (1 - Math.max(0, Math.min(1, normY))) * 320;
    dragBuzzNodes.lp.frequency.setTargetAtTime(cutoff, now, 0.05);
  }

  function stopDragGlassBuzz() {
    if (!dragBuzzNodes || !audioCtx) return;
    const now = audioCtx.currentTime;
    const old = dragBuzzNodes;
    dragBuzzNodes = null;
    try {
      old.master.gain.cancelScheduledValues(now);
      old.master.gain.setTargetAtTime(0.0001, now, 0.03);
    } catch {}
    setTimeout(() => {
      try { old.o1.stop(); old.o2.stop(); } catch {}
    }, 160);
  }

  window.VELA_AUDIO.register('t001', () => {
    stopDragGlassBuzz();
    if (humActive) toggleHumAudio();
  });

  function updateHumAudio() {
    if (!humActive || !humNodes || !audioCtx) return;
    const now = audioCtx.currentTime;
    const normV = Math.max(0, (chamberVoltage - 2.2) / 12.8);
    const tubeFactor = Math.min(1.4, 0.55 + tubes.length * 0.18);
    const targetGain = chamberVoltage < 2.2 ? 0.0005 : 0.055 * normV * tubeFactor;
    humNodes.master.gain.setTargetAtTime(targetGain, now, 0.09);
    humNodes.filter.frequency.setTargetAtTime(160 + normV * 280, now, 0.09);
  }

  function getPointerNorm(e, canvas) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
      px: e.clientX - rect.left,
      py: e.clientY - rect.top,
    };
  }

  function distToSegment(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy || 1;
    let t = ((px - ax) * dx + (py - ay) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const projX = ax + t * dx;
    const projY = ay + t * dy;
    return Math.hypot(px - projX, py - projY);
  }

  const btnUndoTube = document.getElementById('btnUndoTube');
  const btnClearTubes = document.getElementById('btnClearTubes');
  const MAX_TUBES = 24;

  function snapEndpoint(px, py, skipIdx, freeMove) {
    if (freeMove) return { x: px / cw, y: py / ch };
    const snapRadius = 13;
    for (let i = 0; i < tubes.length; i++) {
      if (i === skipIdx) continue;
      const other = tubes[i];
      if (Math.hypot(px - other.ax * cw, py - other.ay * ch) < snapRadius) {
        return { x: other.ax, y: other.ay };
      }
      if (Math.hypot(px - other.bx * cw, py - other.by * ch) < snapRadius) {
        return { x: other.bx, y: other.by };
      }
    }
    return { x: px / cw, y: py / ch };
  }

  chamberCanvas.addEventListener('pointerdown', (e) => {
    if (e.button === 2) return;
    const pt = getPointerNorm(e, chamberCanvas);
    for (let i = tubes.length - 1; i >= 0; i--) {
      const t = tubes[i];
      const ax = t.ax * cw, ay = t.ay * ch;
      const bx = t.bx * cw, by = t.by * ch;
      if (Math.hypot(pt.px - ax, pt.py - ay) < 22) {
        dragState = { idx: i, mode: 'a' };
        chamberCanvas.setPointerCapture(e.pointerId);
        playTubeSparkPing(0.85, 1 - pt.y);
        startDragGlassBuzz();
        return;
      }
      if (Math.hypot(pt.px - bx, pt.py - by) < 22) {
        dragState = { idx: i, mode: 'b' };
        chamberCanvas.setPointerCapture(e.pointerId);
        playTubeSparkPing(0.85, 1 - pt.y);
        startDragGlassBuzz();
        return;
      }
      if (distToSegment(pt.px, pt.py, ax, ay, bx, by) < 18) {
        dragState = { idx: i, mode: 'move', lastX: pt.x, lastY: pt.y };
        chamberCanvas.setPointerCapture(e.pointerId);
        playTubeSparkPing(0.95, 1 - pt.y);
        startDragGlassBuzz();
        return;
      }
    }
  });

  chamberCanvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const pt = getPointerNorm(e, chamberCanvas);
    for (let i = tubes.length - 1; i >= 0; i--) {
      const t = tubes[i];
      const ax = t.ax * cw, ay = t.ay * ch;
      const bx = t.bx * cw, by = t.by * ch;
      if (
        Math.hypot(pt.px - ax, pt.py - ay) < 24 ||
        Math.hypot(pt.px - bx, pt.py - by) < 24 ||
        distToSegment(pt.px, pt.py, ax, ay, bx, by) < 20
      ) {
        tubes.splice(i, 1);
        updateChamberLabels();
        showToast('Tube removed');
        return;
      }
    }
  });

  chamberCanvas.addEventListener('pointermove', (e) => {
    if (!dragState) return;
    const pt = getPointerNorm(e, chamberCanvas);
    const t = tubes[dragState.idx];
    if (!t) return;
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

    if (dragState.mode === 'a') {
      const snapped = snapEndpoint(pt.px, pt.py, dragState.idx, e.altKey);
      t.ax = clamp(snapped.x, 0.04, 0.96);
      t.ay = clamp(snapped.y, 0.05, 0.81);
    } else if (dragState.mode === 'b') {
      const snapped = snapEndpoint(pt.px, pt.py, dragState.idx, e.altKey);
      t.bx = clamp(snapped.x, 0.04, 0.96);
      t.by = clamp(snapped.y, 0.05, 0.81);
    } else if (dragState.mode === 'move') {
      const dx = pt.x - dragState.lastX;
      const dy = pt.y - dragState.lastY;
      t.ax = clamp(t.ax + dx, 0.04, 0.96);
      t.bx = clamp(t.bx + dx, 0.04, 0.96);
      t.ay = clamp(t.ay + dy, 0.05, 0.81);
      t.by = clamp(t.by + dy, 0.05, 0.81);
      dragState.lastX = pt.x;
      dragState.lastY = pt.y;
    }
    updateDragGlassBuzz(pt.y);
  });

  chamberCanvas.addEventListener('pointerup', () => { dragState = null; stopDragGlassBuzz(); });
  chamberCanvas.addEventListener('pointercancel', () => { dragState = null; stopDragGlassBuzz(); });
  window.addEventListener('pointerup', () => { dragState = null; stopDragGlassBuzz(); });
  window.addEventListener('blur', () => { dragState = null; stopDragGlassBuzz(); });

  chamberCanvas.addEventListener('dblclick', (e) => {
    if (tubes.length >= MAX_TUBES) {
      showToast(`Chamber full (${MAX_TUBES} tubes max)`);
      return;
    }
    const pt = getPointerNorm(e, chamberCanvas);
    tubes.push({
      ax: Math.max(0.06, Math.min(0.94, pt.x)),
      ay: Math.max(0.08, Math.min(0.50, pt.y - 0.14)),
      bx: Math.max(0.06, Math.min(0.94, pt.x)),
      by: Math.max(0.28, Math.min(0.79, pt.y + 0.14)),
      seed: Math.random() * 10,
    });
    updateChamberLabels();
    playTubeSparkPing(1.0, 1 - pt.y);
    showToast(`Tube ${tubes.length} hung`);
  });

  btnAddTube.addEventListener('click', () => {
    if (tubes.length >= MAX_TUBES) {
      showToast(`Chamber full (${MAX_TUBES} tubes max)`);
      return;
    }
    const rx = 0.14 + Math.random() * 0.72;
    const tilt = (Math.random() - 0.5) * 0.08;
    tubes.push({
      ax: rx - tilt,
      ay: 0.18 + Math.random() * 0.12,
      bx: rx + tilt,
      by: 0.64 + Math.random() * 0.12,
      seed: Math.random() * 10,
    });
    updateChamberLabels();
    playTubeSparkPing(1.0, 0.72);
  });

  btnUndoTube.addEventListener('click', () => {
    if (tubes.length === 0) return;
    tubes.pop();
    updateChamberLabels();
  });

  btnClearTubes.addEventListener('click', () => {
    tubes = [];
    updateChamberLabels();
    showToast('Chamber cleared');
  });

  btnPresetMonolith.addEventListener('click', setPresetMonolith);
  btnPresetCorner.addEventListener('click', setPresetTriptych);
  btnChamberAudio.addEventListener('click', toggleHumAudio);

  chamberVoltageInput.addEventListener('input', () => {
    const prevV = chamberVoltage;
    chamberVoltage = parseFloat(chamberVoltageInput.value);
    updateChamberLabels();
    const nowMs = performance.now();
    const crossedIgnite = prevV < 2.4 && chamberVoltage >= 2.4;
    if (crossedIgnite || nowMs - lastVoltagePingMs > 95) {
      lastVoltagePingMs = nowMs;
      playTubeSparkPing(crossedIgnite ? 1.1 : 0.7, chamberVoltage / 15);
    }
  });

  btnSavePlate.addEventListener('click', () => {
    // Export current sculpture canvas with quiet museum plate label
    const out = document.createElement('canvas');
    out.width = chamberCanvas.width;
    out.height = chamberCanvas.height;
    const octx = out.getContext('2d');
    octx.drawImage(chamberCanvas, 0, 0);
    octx.fillStyle = 'rgba(237, 235, 230, 0.72)';
    octx.font = `${Math.round(out.width * 0.011)}px monospace`;
    octx.fillText(
      `VELA · 10  /  T-001 CHAMBER 640  /  ${chamberVoltage.toFixed(1)} kV  /  ${tubes.length} TUBES`,
      Math.round(out.width * 0.025),
      Math.round(out.height * 0.96)
    );
    const a = document.createElement('a');
    a.download = `vela-chamber-640-${chamberVoltage.toFixed(1)}kv.png`;
    a.href = out.toDataURL('image/png');
    a.click();
    showToast('Plate exported (PNG)');
  });

  function drawChamber(now) {
    const tSec = now * 0.001;
    const horizonY = ch * 0.80;

    // Raw concrete dark background
    const bgGrad = cctx.createLinearGradient(0, 0, 0, ch);
    bgGrad.addColorStop(0, '#07080b');
    bgGrad.addColorStop(0.79, '#0b0c10');
    bgGrad.addColorStop(0.805, '#060608');
    bgGrad.addColorStop(1, '#09090c');
    cctx.fillStyle = bgGrad;
    cctx.fillRect(0, 0, cw, ch);

    // Subtle architectural concrete seams on back wall
    cctx.strokeStyle = 'rgba(237, 235, 230, 0.032)';
    cctx.lineWidth = 1;
    for (let x = 0.2; x < 1; x += 0.2) {
      cctx.beginPath();
      cctx.moveTo(cw * x, 0);
      cctx.lineTo(cw * x, horizonY);
      cctx.stroke();
    }
    cctx.beginPath();
    cctx.moveTo(0, horizonY);
    cctx.lineTo(cw, horizonY);
    cctx.stroke();

    // Compute excitation factor (ignition threshold around 2.4 kV)
    const rawExcite = Math.max(0, (chamberVoltage - 2.2) / 12.8);
    const sputter =
      chamberVoltage >= 2.1 && chamberVoltage < 3.4
        ? (Math.sin(tSec * 42) * Math.sin(tSec * 19.3) > -0.15 ? 0.55 : 0.08)
        : 1.0;
    const baseExcite = rawExcite * sputter;

    // 1. Volumetric wall & floor light blooms (additive)
    cctx.save();
    cctx.globalCompositeOperation = 'lighter';

    tubes.forEach((tb) => {
      const ax = tb.ax * cw, ay = tb.ay * ch;
      const bx = tb.bx * cw, by = tb.by * ch;
      const mx = (ax + bx) * 0.5;
      const my = (ay + by) * 0.5;
      const microFlicker = 0.97 + 0.03 * Math.sin(tSec * 60 * 0.35 + tb.seed);
      const power = baseExcite * microFlicker;

      if (power > 0.01) {
        // Wide ambient chamber scatter
        const rad = Math.max(cw, ch) * (0.28 + power * 0.24);
        const glow = cctx.createRadialGradient(mx, my, 4, mx, my, rad);
        glow.addColorStop(0, `rgba(255, 59, 31, ${0.26 * power})`);
        glow.addColorStop(0.32, `rgba(255, 59, 31, ${0.11 * power})`);
        glow.addColorStop(0.7, `rgba(180, 32, 16, ${0.03 * power})`);
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        cctx.fillStyle = glow;
        cctx.fillRect(0, 0, cw, ch);

        // Floor reflection beneath tube
        const floorX = bx + (ax - bx) * 0.3;
        const floorGrad = cctx.createRadialGradient(
          floorX,
          horizonY + ch * 0.08,
          6,
          floorX,
          horizonY + ch * 0.08,
          cw * (0.16 + power * 0.14)
        );
        floorGrad.addColorStop(0, `rgba(255, 86, 44, ${0.34 * power})`);
        floorGrad.addColorStop(0.45, `rgba(255, 59, 31, ${0.11 * power})`);
        floorGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        cctx.fillStyle = floorGrad;
        cctx.fillRect(0, horizonY, cw, ch - horizonY);
      }
    });
    cctx.restore();

    // 2. Reflected mirrored tubes on polished concrete floor
    cctx.save();
    cctx.beginPath();
    cctx.rect(0, horizonY, cw, ch - horizonY);
    cctx.clip();
    tubes.forEach((tb) => {
      if (baseExcite <= 0.01) return;
      const ax = tb.ax * cw, ay = horizonY + (horizonY - tb.ay * ch) * 0.52;
      const bx = tb.bx * cw, by = horizonY + (horizonY - tb.by * ch) * 0.52;
      cctx.lineCap = 'round';
      cctx.strokeStyle = `rgba(255, 59, 31, ${0.22 * baseExcite})`;
      cctx.lineWidth = 20;
      cctx.beginPath();
      cctx.moveTo(ax, ay);
      cctx.lineTo(bx, by);
      cctx.stroke();

      cctx.strokeStyle = `rgba(255, 160, 80, ${0.18 * baseExcite})`;
      cctx.lineWidth = 5;
      cctx.beginPath();
      cctx.moveTo(ax, ay);
      cctx.lineTo(bx, by);
      cctx.stroke();
    });
    cctx.restore();

    // 3. Atmospheric illuminated studio dust motes
    dust.forEach((d) => {
      d.x += d.vx;
      d.y += d.vy;
      if (d.y < 0.02) { d.y = 0.82; d.x = Math.random(); }
      if (d.x < 0) d.x = 1;
      if (d.x > 1) d.x = 0;

      const px = d.x * cw;
      const py = d.y * ch;
      let lit = 0.08;
      tubes.forEach((tb) => {
        const dist = distToSegment(px, py, tb.ax * cw, tb.ay * ch, tb.bx * cw, tb.by * ch);
        lit += Math.max(0, 1 - dist / 220) * baseExcite * 0.55;
      });
      cctx.fillStyle = baseExcite > 0.05
        ? `rgba(255, 178, 138, ${Math.min(0.65, lit)})`
        : `rgba(180, 195, 210, 0.12)`;
      cctx.beginPath();
      cctx.arc(px, py, d.r, 0, Math.PI * 2);
      cctx.fill();
    });

    // 4. Physical Borosilicate Glass Tubes & Aluminum End-Caps
    tubes.forEach((tb) => {
      const ax = tb.ax * cw, ay = tb.ay * ch;
      const bx = tb.bx * cw, by = tb.by * ch;
      const microFlicker = 0.97 + 0.03 * Math.sin(tSec * 60 * 0.35 + tb.seed);
      const power = baseExcite * microFlicker;

      // Subtle hanging power lead from lower end to floor
      cctx.strokeStyle = 'rgba(237, 235, 230, 0.09)';
      cctx.lineWidth = 1.2;
      cctx.beginPath();
      const lowerX = ay > by ? ax : bx;
      const lowerY = Math.max(ay, by);
      cctx.moveTo(lowerX, lowerY);
      cctx.quadraticCurveTo(lowerX + 12, (lowerY + horizonY) * 0.55, lowerX + 26, horizonY + 8);
      cctx.stroke();

      cctx.lineCap = 'round';

      if (power > 0.01) {
        // Feathered true-glass volumetric 640nm discharge (soft shadowBlur blooms)
        cctx.save();
        cctx.globalCompositeOperation = 'lighter';

        // Pass 1: Soft wide vermilion vapor scatter
        cctx.shadowColor = `rgba(255, 59, 31, ${Math.min(0.95, 0.85 * power)})`;
        cctx.shadowBlur = 26 + power * 24;
        cctx.strokeStyle = `rgba(255, 59, 31, ${0.42 * power})`;
        cctx.lineWidth = 8 + power * 3;
        cctx.beginPath(); cctx.moveTo(ax, ay); cctx.lineTo(bx, by); cctx.stroke();

        // Pass 2: Tight intense glass envelope
        cctx.shadowColor = `rgba(255, 88, 36, ${Math.min(1, 0.9 * power)})`;
        cctx.shadowBlur = 10 + power * 10;
        cctx.strokeStyle = `rgba(255, 92, 42, ${0.85 * power})`;
        cctx.lineWidth = 5.5 + power * 2.2;
        cctx.beginPath(); cctx.moveTo(ax, ay); cctx.lineTo(bx, by); cctx.stroke();

        // Pass 3: Inner incandescent 585nm plasma core
        cctx.shadowColor = `rgba(255, 224, 175, ${0.9 * power})`;
        cctx.shadowBlur = 5;
        cctx.strokeStyle = `rgba(255, 240, 214, ${0.95 * Math.min(1, power * 1.25)})`;
        cctx.lineWidth = 2.4 + power * 1.4;
        cctx.beginPath(); cctx.moveTo(ax, ay); cctx.lineTo(bx, by); cctx.stroke();
        cctx.restore();
      } else {
        // Inert 0 V transparent borosilicate glass body
        cctx.strokeStyle = 'rgba(210, 220, 232, 0.22)';
        cctx.lineWidth = 9;
        cctx.beginPath(); cctx.moveTo(ax, ay); cctx.lineTo(bx, by); cctx.stroke();

        cctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
        cctx.lineWidth = 1.6;
        cctx.beginPath(); cctx.moveTo(ax - 1.5, ay); cctx.lineTo(bx - 1.5, by); cctx.stroke();
      }

      // Brushed aluminum end-cap handles
      [ [ax, ay], [bx, by] ].forEach(([ex, ey]) => {
        cctx.fillStyle = '#8e8a84';
        cctx.strokeStyle = '#18191f';
        cctx.lineWidth = 1.5;
        cctx.beginPath();
        cctx.arc(ex, ey, 5.5, 0, Math.PI * 2);
        cctx.fill();
        cctx.stroke();
      });
    });
  }

  /* ========================================================================
     TRANSMISSION T-002 · PULSE OF ELEMENT 10 (Spectral Synth & Oscilloscope)
     ======================================================================== */
  const oscCanvas = document.getElementById('oscCanvas');
  const octx = oscCanvas.getContext('2d');
  const btnVoiceMode = document.getElementById('btnVoiceMode');
  const btnSubBed = document.getElementById('btnSubBed');
  const btnBroadcast = document.getElementById('btnBroadcast');
  const btnPulseChord = document.getElementById('btnPulseChord');
  const btnPulseClear = document.getElementById('btnPulseClear');
  const pulseStatus = document.getElementById('pulseStatus');
  const specKeys = document.querySelectorAll('.spec-key');

  const VOICE_MODES = ['glass', 'pad', 'pulsar'];
  const VOICE_LABELS = { glass: 'Voice: Glass', pad: 'Voice: Warm Pad', pulsar: 'Voice: Pulsar' };
  let voiceMode = 'glass';
  let subBedOn = false;
  let subBedNodes = null;

  const NEON_LINES = [
    { nm: 585.2, freq: 293.66, note: 'D4', color: '#ffb020', ratio: 1.5 },
    { nm: 614.3, freq: 329.63, note: 'E4', color: '#ff7828', ratio: 2.0 },
    { nm: 640.2, freq: 440.00, note: 'A4', color: '#ff3b1f', ratio: 3.0 },
    { nm: 650.6, freq: 493.88, note: 'B4', color: '#e62c1c', ratio: 4.0 },
    { nm: 703.2, freq: 659.25, note: 'E5', color: '#b81d24', ratio: 5.0 },
  ];

  let ow = 900;
  let oh = 380;
  let activeVoices = []; // visual + synth decay particles
  let broadcastTimer = null;
  let chordTimers = [];
  let broadcastOn = false;
  let synthOut = null;
  let synthPostMute = null;
  let analyser = null;
  let waveData = null;

  function ensureSynthBus() {
    const ctx = getAudioContext();
    if (!ctx) return null;
    if (!synthOut) {
      const master = ctx.createGain();
      master.gain.value = 0.28;

      const postMute = ctx.createGain();
      postMute.gain.value = 1.0;

      // Warm tape-like echo feedback loop
      const delay = ctx.createDelay(1.2);
      delay.delayTime.value = 0.445; // 5x Vela pulsar harmonic multiple
      const fb = ctx.createGain();
      fb.gain.value = 0.40;
      const damp = ctx.createBiquadFilter();
      damp.type = 'lowpass';
      damp.frequency.value = 1750;

      analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      waveData = new Uint8Array(analyser.frequencyBinCount);

      master.connect(delay);
      delay.connect(damp).connect(fb).connect(delay);
      delay.connect(postMute);
      master.connect(postMute);
      postMute.connect(analyser);
      analyser.connect(ctx.destination);

      synthOut = master;
      synthPostMute = postMute;
    } else if (synthPostMute) {
      const now = ctx.currentTime;
      synthPostMute.gain.cancelScheduledValues(now);
      synthPostMute.gain.setTargetAtTime(1.0, now, 0.015);
    }
    return ctx;
  }

  function silencePulseCompletely() {
    stopBroadcast();
    stopSubBed();
    chordTimers.forEach(clearTimeout);
    chordTimers = [];
    activeVoices = [];
    if (synthPostMute && audioCtx) {
      const now = audioCtx.currentTime;
      synthPostMute.gain.cancelScheduledValues(now);
      synthPostMute.gain.setTargetAtTime(0.0001, now, 0.025);
    }
    pulseStatus.textContent = '0 V · Silenced';
  }

  window.VELA_AUDIO.register('t002', silencePulseCompletely);

  function toggleSubBed() {
    const ctx = ensureSynthBus();
    if (!ctx || !synthOut) return;
    if (!subBedOn) {
      window.VELA_AUDIO.claim('t002');
      const now = ctx.currentTime;
      const bedGain = ctx.createGain();
      bedGain.gain.setValueAtTime(0.0001, now);
      bedGain.gain.setTargetAtTime(0.11, now, 0.8);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 220;

      // Open fifth chamber bed: A1 (55 Hz) + E2 (82.41 Hz) + soft A2 (110 Hz)
      const o1 = ctx.createOscillator(); o1.type = 'sine'; o1.frequency.value = 55;
      const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = 82.41;
      const o3 = ctx.createOscillator(); o3.type = 'sine'; o3.frequency.value = 110.2;
      const g2 = ctx.createGain(); g2.gain.value = 0.35;
      const g3 = ctx.createGain(); g3.gain.value = 0.25;

      o1.connect(lp);
      o2.connect(g2).connect(lp);
      o3.connect(g3).connect(lp);
      lp.connect(bedGain).connect(synthOut);

      o1.start(now); o2.start(now); o3.start(now);
      subBedNodes = { bedGain, o1, o2, o3 };
      subBedOn = true;
      btnSubBed.classList.add('on');
      btnSubBed.textContent = 'Sub-Bed: On';
    } else {
      stopSubBed();
    }
  }

  function stopSubBed() {
    if (subBedNodes && audioCtx) {
      const now = audioCtx.currentTime;
      subBedNodes.bedGain.gain.cancelScheduledValues(now);
      subBedNodes.bedGain.gain.setTargetAtTime(0.0001, now, 0.22);
      const old = subBedNodes;
      setTimeout(() => {
        try { old.o1.stop(); old.o2.stop(); old.o3.stop(); } catch {}
      }, 900);
      subBedNodes = null;
    }
    subBedOn = false;
    btnSubBed.classList.remove('on');
    btnSubBed.textContent = 'Sub-Bed: Off';
  }

  btnVoiceMode.addEventListener('click', () => {
    const nextIdx = (VOICE_MODES.indexOf(voiceMode) + 1) % VOICE_MODES.length;
    voiceMode = VOICE_MODES[nextIdx];
    btnVoiceMode.textContent = VOICE_LABELS[voiceMode];
    showToast(VOICE_LABELS[voiceMode]);
  });

  btnSubBed.addEventListener('click', toggleSubBed);

  function strikeNeonLine(idx) {
    const line = NEON_LINES[idx];
    if (!line) return;

    window.VELA_AUDIO.claim('t002');
    const ctx = ensureSynthBus();
    if (ctx && synthOut) {
      const now = ctx.currentTime;

      if (voiceMode === 'pad') {
        // Lush slow-swelling dual-detuned warm analog chamber pad
        const o1 = ctx.createOscillator();
        const o2 = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const env = ctx.createGain();

        o1.type = 'sawtooth';
        o2.type = 'triangle';
        o1.frequency.setValueAtTime(line.freq * 0.5, now);
        o2.frequency.setValueAtTime(line.freq * 0.503, now);

        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(320, now);
        lp.frequency.exponentialRampToValueAtTime(1150, now + 1.2);
        lp.frequency.exponentialRampToValueAtTime(280, now + 4.8);

        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(0.16, now + 0.95);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 5.2);

        o1.connect(lp);
        o2.connect(lp);
        lp.connect(env).connect(synthOut);

        o1.start(now); o2.start(now);
        o1.stop(now + 5.4); o2.stop(now + 5.4);
      } else if (voiceMode === 'pulsar') {
        // Crisp resonant Vela pulsar harmonic pluck + octave shimmer
        const osc = ctx.createOscillator();
        const shimmer = ctx.createOscillator();
        const env = ctx.createGain();
        const sEnv = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(line.freq, now);
        shimmer.type = 'sine';
        shimmer.frequency.setValueAtTime(line.freq * 3.0, now);

        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(0.26, now + 0.008);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);

        sEnv.gain.setValueAtTime(0.0001, now);
        sEnv.gain.exponentialRampToValueAtTime(0.07, now + 0.006);
        sEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

        osc.connect(env).connect(synthOut);
        shimmer.connect(sEnv).connect(synthOut);

        osc.start(now); shimmer.start(now);
        osc.stop(now + 0.9); shimmer.stop(now + 0.46);
      } else {
        // Pure glass-tube carrier + subtle glassy harmonic overtone
        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        const env = ctx.createGain();
        const overEnv = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(line.freq, now);

        over.type = 'triangle';
        over.frequency.setValueAtTime(line.freq * 2.002, now);

        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(0.24, now + 0.035);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 2.9);

        overEnv.gain.setValueAtTime(0.0001, now);
        overEnv.gain.exponentialRampToValueAtTime(0.055, now + 0.02);
        overEnv.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);

        osc.connect(env).connect(synthOut);
        over.connect(overEnv).connect(synthOut);

        osc.start(now);
        over.start(now);
        osc.stop(now + 3.0);
        over.stop(now + 1.2);
      }
    }

    // Visual phosphor energy
    activeVoices.push({
      freq: line.freq,
      ratio: line.ratio,
      color: line.color,
      energy: 1.0,
      phase: Math.random() * Math.PI * 2,
    });
    if (activeVoices.length > 14) activeVoices.shift();

    pulseStatus.textContent = `Excited ${line.nm} nm · ${line.note} (${line.freq} Hz · ${voiceMode})`;

    const keyBtn = specKeys[idx];
    if (keyBtn) {
      keyBtn.classList.add('struck');
      setTimeout(() => keyBtn.classList.remove('struck'), 220);
    }
  }

  specKeys.forEach((btn) => {
    btn.addEventListener('pointerdown', () => strikeNeonLine(Number(btn.dataset.idx)));
  });

  window.addEventListener('keydown', (e) => {
    if (activeTab !== 't002') return;
    if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    const num = Number(e.key);
    if (num >= 1 && num <= 5) strikeNeonLine(num - 1);
  });

  function stopBroadcast() {
    clearTimeout(broadcastTimer);
    broadcastOn = false;
    btnBroadcast.classList.remove('on');
    btnBroadcast.textContent = 'Broadcast Lamp: Off';
  }

  function scheduleNextBroadcast() {
    if (!broadcastOn) return;
    // Weighted toward primary 640.2 nm (index 2)
    const bag = [0, 1, 2, 2, 2, 3, 4];
    const pick = bag[Math.floor(Math.random() * bag.length)];
    strikeNeonLine(pick);
    if (Math.random() < 0.30) {
      setTimeout(() => {
        if (broadcastOn) strikeNeonLine((pick + 2) % NEON_LINES.length);
      }, voiceMode === 'pulsar' ? 178 : 280);
    }
    const waitMs =
      voiceMode === 'pulsar'
        ? 356 + Math.floor(Math.random() * 4) * 178
        : voiceMode === 'pad'
          ? 2400 + Math.random() * 2200
          : 1150 + Math.random() * 1950;
    broadcastTimer = setTimeout(scheduleNextBroadcast, waitMs);
  }

  btnBroadcast.addEventListener('click', () => {
    if (broadcastOn) {
      stopBroadcast();
      pulseStatus.textContent = 'Broadcast paused';
    } else {
      broadcastOn = true;
      btnBroadcast.classList.add('on');
      btnBroadcast.textContent = 'Broadcast Lamp: On';
      scheduleNextBroadcast();
    }
  });

  btnPulseChord.addEventListener('click', () => {
    chordTimers.forEach(clearTimeout);
    chordTimers = [];
    [0, 2, 1, 3, 4].forEach((idx, n) => {
      chordTimers.push(setTimeout(() => {
        if (activeTab === 't002') strikeNeonLine(idx);
      }, n * 130));
    });
  });

  btnPulseClear.addEventListener('click', silencePulseCompletely);

  function resizeOsc() {
    const rect = oscCanvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ow = Math.max(320, rect.width);
    oh = Math.max(260, rect.height);
    oscCanvas.width = Math.round(ow * dpr);
    oscCanvas.height = Math.round(oh * dpr);
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    octx.fillStyle = '#050507';
    octx.fillRect(0, 0, ow, oh);
  }

  function drawOscilloscope(now) {
    const t = now * 0.001;

    // Phosphor decay trail
    octx.fillStyle = 'rgba(5, 5, 7, 0.16)';
    octx.fillRect(0, 0, ow, oh);

    // Reticle grid
    octx.strokeStyle = 'rgba(237, 235, 230, 0.035)';
    octx.lineWidth = 1;
    octx.beginPath();
    octx.moveTo(0, oh * 0.5);
    octx.lineTo(ow, oh * 0.5);
    octx.moveTo(ow * 0.5, 0);
    octx.lineTo(ow * 0.5, oh);
    octx.stroke();

    // Update voice decay
    let totalEnergy = 0;
    for (let i = activeVoices.length - 1; i >= 0; i--) {
      activeVoices[i].energy *= 0.986;
      totalEnergy += activeVoices[i].energy;
      if (activeVoices[i].energy < 0.008) activeVoices.splice(i, 1);
    }

    // Center subtle Lissajous orbital figure
    const cx = ow * 0.5;
    const cy = oh * 0.5;
    const baseR = Math.min(ow, oh) * 0.32;
    octx.save();
    octx.globalCompositeOperation = 'lighter';

    // Horizontal real-time oscilloscope wave (live Web Audio AnalyserNode + harmonic idle breath)
    octx.beginPath();
    const samples = 240;
    if (analyser && waveData && totalEnergy > 0.01) {
      analyser.getByteTimeDomainData(waveData);
    }
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const x = u * ow;
      let yOffset = Math.sin(u * Math.PI * 4 + t * 1.4) * 5;

      activeVoices.forEach((v) => {
        yOffset += Math.sin(u * Math.PI * 2 * v.ratio + t * (2.6 + v.ratio * 0.4) + v.phase) * 34 * v.energy;
      });

      if (analyser && waveData && totalEnergy > 0.02) {
        const wIdx = Math.floor(u * (waveData.length - 1));
        const audioSample = (waveData[wIdx] - 128) / 128;
        yOffset += audioSample * (oh * 0.42);
      }

      const envWindow = Math.sin(u * Math.PI);
      const y = cy + yOffset * envWindow;
      if (i === 0) octx.moveTo(x, y);
      else octx.lineTo(x, y);
    }

    octx.strokeStyle = 'rgba(255, 59, 31, 0.34)';
    octx.lineWidth = 8;
    octx.stroke();

    octx.strokeStyle = totalEnergy > 0.02 ? '#ff6a3d' : 'rgba(255, 59, 31, 0.52)';
    octx.lineWidth = 1.8;
    octx.stroke();

    // Lissajous spectral ring for struck lines
    activeVoices.forEach((v) => {
      octx.beginPath();
      const steps = 140;
      const r = baseR * (0.45 + v.energy * 0.65);
      for (let s = 0; s <= steps; s++) {
        const a = (s / steps) * Math.PI * 2;
        const lx = cx + Math.sin(a * v.ratio + t * 1.2 + v.phase) * r * 1.35;
        const ly = cy + Math.cos(a * (v.ratio * 0.5 + 1) - t * 0.9) * r * 0.72;
        if (s === 0) octx.moveTo(lx, ly);
        else octx.lineTo(lx, ly);
      }
      octx.strokeStyle = v.color;
      octx.globalAlpha = Math.min(0.65, v.energy * 0.7);
      octx.lineWidth = 1.4;
      octx.stroke();
    });

    octx.restore();
  }

  /* ========================================================================
     TRANSMISSION T-003 · VOLTAGE POEM (Light-Reactive Darkroom Essay)
     ======================================================================== */
  const poemChamber = document.getElementById('poemChamber');
  const poemLines = document.querySelectorAll('#poemStanzas .poem-line');
  const marginNotes = document.querySelectorAll('#poemMarginalia .margin-note');
  const btnPoemReveal = document.getElementById('btnPoemReveal');
  let poemRevealed = false;

  function illuminatePoemAt(clientX, clientY) {
    const rect = poemChamber.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    poemChamber.style.setProperty('--lx', `${x}px`);
    poemChamber.style.setProperty('--ly', `${y}px`);

    if (poemRevealed) return;

    const radius = 230;
    poemLines.forEach((el) => {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width * 0.5;
      const cy = r.top + r.height * 0.5;
      const d = Math.hypot(clientX - cx, (clientY - cy) * 1.6);
      el.classList.toggle('lit', d < radius);
    });

    marginNotes.forEach((el) => {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width * 0.5;
      const cy = r.top + r.height * 0.5;
      const d = Math.hypot(clientX - cx, clientY - cy);
      el.classList.toggle('lit', d < 320);
    });
  }

  poemChamber.addEventListener('pointermove', (e) => illuminatePoemAt(e.clientX, e.clientY));
  poemChamber.addEventListener('pointerdown', (e) => illuminatePoemAt(e.clientX, e.clientY));

  btnPoemReveal.addEventListener('click', () => {
    poemRevealed = !poemRevealed;
    poemChamber.classList.toggle('revealed', poemRevealed);
    btnPoemReveal.classList.toggle('on', poemRevealed);
    btnPoemReveal.textContent = poemRevealed ? 'Lamp Held On' : 'Hold Lamp On';
  });

  // Gently illuminate first stanza by default so darkroom invites interaction
  if (poemLines[0]) poemLines[0].classList.add('lit');

  /* ========================================================================
     Animation Loop & Initialization
     ======================================================================== */
  function tick(now) {
    if (activeTab === 't001') drawChamber(now);
    if (activeTab === 't002') drawOscilloscope(now);
    requestAnimationFrame(tick);
  }

  initDust();
  setPresetTriptych();
  resizeChamber();
  resizeOsc();
  window.addEventListener('resize', () => {
    resizeChamber();
    resizeOsc();
  });
  requestAnimationFrame(tick);
})();
