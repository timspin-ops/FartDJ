/**
 * FartDJ v3 Application Controller
 * Zero-Scroll • Icon-First • Sci-Fi Oscilloscope • Pre-Baked Buffer Engine • Side-by-Side DJ Booth
 */
(function () {
  'use strict';

  const { ROLES, getWetnessInfo, computeTemplateMatch, interpolateParams, FartSynthEngine, DEFAULT_INSTRUMENTS, DEFAULT_TRACKS } = window.FartDJ;

  const KEY_INST = 'fartdj_inst_v10';
  const KEY_TRK = 'fartdj_trk_v10';
  const engine = new FartSynthEngine();

  const state = {
    tab: 'mold',
    moldMode: 'envelope', // 'envelope' | 'pitch'
    manifest: [],
    instruments: loadStored(KEY_INST, DEFAULT_INSTRUMENTS),
    tracks: loadStored(KEY_TRK, DEFAULT_TRACKS),
    activeInstId: null,
    activeTrackId: null,
    fartCat: 'short',

    // Sequencer
    seqPlaying: false,
    seqStep: -1,
    seqTimer: null,
    seqPage: 0,

    // Morph demo
    morphActive: false,
    morphPeaks: null,
    morphPlayhead: -1,
    morphLabel: null,
    sculptX: -1, // Active finger X highlight (0..1) while molding the wave directly!

    // DJ Decks
    djView: 'both',
    xfader: 0.5,
    decks: {
      A: { trackId: null, playing: false, step: -1, timer: null, bus: null, tempo: 1.0, angle: 0, scratching: false, lastAngle: 0, lastChirp: 0 },
      B: { trackId: null, playing: false, step: -1, timer: null, bus: null, tempo: 1.0, angle: 0, scratching: false, lastAngle: 0, lastChirp: 0 },
    },
  };

  let bakeTimer = null;
  function $(id) { return document.getElementById(id); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function loadStored(k, fb) {
    try {
      const r = localStorage.getItem(k);
      if (r) { const p = JSON.parse(r); if (Array.isArray(p) && p.length) return p; }
    } catch (_) {}
    return clone(fb);
  }
  function persist() {
    try {
      localStorage.setItem(KEY_INST, JSON.stringify(state.instruments));
      localStorage.setItem(KEY_TRK, JSON.stringify(state.tracks));
    } catch (_) {}
  }
  function getInst(id) { return state.instruments.find((i) => i.id === id) || state.instruments[0]; }
  function getTrack(id) { return state.tracks.find((t) => t.id === id) || state.tracks[0]; }

  function fitCanvasDPR(canvas) {
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(20, Math.round(rect.width));
    const h = Math.max(20, Math.round(rect.height));
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const bw = Math.round(w * dpr);
    const bh = Math.round(h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, W: w, H: h };
  }

  function updateAudioPill(ok, label) {
    const el = $('audio-pill');
    if (el) el.textContent = ok ? 'ON' : (label ? label.slice(0, 4).toUpperCase() : 'TAP');
  }

  /* ================================================================
     INIT & SPLASH
  ================================================================ */
  async function init() {
    const firstFart = state.instruments.find((i) => !i.isStudio) || state.instruments[0];
    state.activeInstId = firstFart.id;
    state.activeTrackId = state.tracks[0].id;
    state.decks.A.trackId = state.tracks[0].id;
    state.decks.B.trackId = (state.tracks[1] || state.tracks[0]).id;

    engine.onAudioStateChange = (ok, s) => updateAudioPill(ok, s);

    // Splash button unlocks iOS AudioContext synchronously + preloads default kit!
    $('btn-enter-studio').addEventListener('click', async () => {
      engine.unlockAudio();
      engine.playTestBeep();
      $('splash-screen').classList.add('hidden');
      drawMoldScope();
      drawWetnessDial();
      drawVinyl('A');
      drawVinyl('B');
      await preloadDefaultKit();
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) engine.setPlaybackAudioSession();
    });

    // Re-fit Retina canvases cleanly on rotation or window resize (zero stretching/blur!)
    const handleResize = () => {
      if (state.tab === 'mold') { drawMoldScope(); drawWetnessDial(); }
      if (state.tab === 'dj') { drawVinyl('A'); drawVinyl('B'); }
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', () => setTimeout(handleResize, 120));

    bindNav();
    bindMold();
    bindMoldCanvas();
    bindWetnessDial();
    bindTracks();
    bindDJ();
    bindModals();

    renderRoles();
    renderTrackSelect();
    renderDeckSelects();
    renderMatrix();
    drawWetnessDial();
    syncTuneReadout();

    try {
      state.manifest = await engine.loadManifest();
      renderRawDropdown();
      renderFartPickerGrid();
      const inst = getInst(state.activeInstId);
      $('mold-sample-name').textContent = inst.sampleName || 'Fart';
    } catch (e) {
      engine.lastError = String((e && e.message) || e);
      updateAudioPill(false, 'ERR');
    }

    startAnimLoop();
  }

  async function preloadDefaultKit() {
    let ok = 0;
    let fail = 0;
    await Promise.all(state.instruments.map(async (inst) => {
      try {
        if (!inst.isStudio) {
          await engine.loadSampleBuffer(inst.sampleFilename);
        }
        engine.bakeInstrument(inst);
        ok++;
      } catch (e) {
        fail++;
        engine.lastError = String((e && e.message) || e);
      }
    }));
    updateAudioPill(ok > 0, fail > 0 ? `${ok}/${ok + fail}` : 'ON');
    drawMoldScope();
  }

  function scheduleBakeAndPlay(playAfter = false) {
    const inst = getInst(state.activeInstId);
    clearTimeout(bakeTimer);
    bakeTimer = setTimeout(() => {
      engine.bakeInstrument(inst);
      drawMoldScope();
      persist();
      if (playAfter) engine.playInstrumentSync(inst, { solo: true });
    }, 35);
  }

  /* ================================================================
     NAVIGATION (Stops all playback on tab switch!)
  ================================================================ */
  function stopAll() {
    if (state.seqPlaying) stopSeq();
    ['A', 'B'].forEach((w) => {
      const d = state.decks[w];
      if (d.playing) {
        d.playing = false;
        if (d.timer) { clearTimeout(d.timer); d.timer = null; }
        $(`btn-deck-${w.toLowerCase()}-play`).textContent = '▶';
      }
    });
    state.morphActive = false;
  }

  function bindNav() {
    document.querySelectorAll('.fdj-nav-btn[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.tab;
        if (t !== state.tab) stopAll();
        state.tab = t;
        document.querySelectorAll('.fdj-nav-btn[data-tab]').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
          b.setAttribute('aria-selected', String(b === btn));
        });
        document.querySelectorAll('.fdj-panel').forEach((p) => p.classList.toggle('is-active', p.id === 'panel-' + t));
        if (t === 'mold') { drawMoldScope(); drawWetnessDial(); }
        if (t === 'dj') { drawVinyl('A'); drawVinyl('B'); }
      });
    });

    $('btn-audio-beep').addEventListener('click', () => {
      const info = engine.playTestBeep();
      updateAudioPill(info.state === 'running' && info.loaded > 0, info.loaded > 0 ? 'ON' : `${info.loaded}`);
      const first = state.instruments[0];
      const played = engine.playInstrumentSync(first, { solo: true });
      if (!played || info.loaded === 0 || info.err) {
        alert(`Audio: ${info.state}\nManifest: ${info.manifest}\nLoaded: ${info.loaded}\nBaked: ${info.baked}\nFartPlayed: ${played}\nErr: ${info.err || 'none'}`);
      }
    });
  }

  /* ================================================================
     SCREEN 1: MOLD (SCI-FI OSCILLOSCOPE)
  ================================================================ */
  function syncTuneReadout() {
    const p = (getInst(state.activeInstId) || {}).params || {};
    const st = Math.round(p.pitch || 0);
    const el = $('val-tune-st');
    if (el) el.textContent = `${st >= 0 ? '+' : ''}${st} st`;
  }

  function bindMold() {
    $('btn-tune-down').addEventListener('click', () => {
      const p = getInst(state.activeInstId).params;
      p.pitch = Math.max(-18, (p.pitch || 0) - 1);
      syncTuneReadout();
      scheduleBakeAndPlay(true);
    });
    $('btn-tune-up').addEventListener('click', () => {
      const p = getInst(state.activeInstId).params;
      p.pitch = Math.min(18, (p.pitch || 0) + 1);
      syncTuneReadout();
      scheduleBakeAndPlay(true);
    });
    document.querySelectorAll('.fdj-note-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const inst = getInst(state.activeInstId);
        const semi = Number(b.dataset.semi) || 0;
        engine.playInstrumentSync(inst, { solo: true, semitoneOffset: semi });
      });
    });
    $('btn-sample-prev').addEventListener('click', () => stepSpecimen(-1));
    $('btn-sample-next').addEventListener('click', () => stepSpecimen(1));
    $('btn-open-fart-picker').addEventListener('click', () => {
      renderFartPickerGrid();
      $('modal-fart-picker').classList.remove('hidden');
    });

    $('btn-audition-raw').addEventListener('click', () => {
      engine.playRawSample(getInst(state.activeInstId).sampleFilename);
    });
    $('btn-audition-target').addEventListener('click', () => {
      const role = getInst(state.activeInstId).role || 'kick';
      const studioMap = { kick: 'studio_kick', snare: 'studio_snare', hihat: 'studio_hat', bongo: 'studio_rim', clap: 'studio_clap', bass: 'studio_bass', lead: 'studio_arp', riser: 'studio_crash' };
      const tgt = state.instruments.find((i) => i.id === studioMap[role]) || state.instruments.find((i) => i.isStudio);
      if (tgt) engine.playInstrumentSync(tgt, { solo: true });
    });
    $('btn-mold-preview').addEventListener('click', () => {
      engine.playInstrument(getInst(state.activeInstId), { solo: true });
    });
    $('btn-morph-demo').addEventListener('click', runMorphDemo);
    $('btn-mode-toggle').addEventListener('click', (e) => {
      state.moldMode = state.moldMode === 'envelope' ? 'pitch' : 'envelope';
      e.currentTarget.innerHTML = state.moldMode === 'envelope' ? '∿<span>Shape</span>' : '↗<span>Pitch</span>';
      drawMoldScope();
    });
    $('btn-stretch-pull').addEventListener('click', () => {
      const p = getInst(state.activeInstId).params;
      p.stretch = Math.min(2.1, (p.stretch ?? 1.0) + 0.22);
      p.squeeze = Math.max(0, (p.squeeze ?? 0.3) - 0.14);
      p.trimEnd = Math.min(1, (p.trimEnd ?? 0.6) + 0.12);
      scheduleBakeAndPlay(true);
    });
    $('btn-squeeze-tight').addEventListener('click', () => {
      const p = getInst(state.activeInstId).params;
      p.squeeze = Math.min(1, (p.squeeze ?? 0.3) + 0.22);
      p.stretch = Math.max(0.55, (p.stretch ?? 1.0) - 0.12);
      if ((p.trimEnd ?? 1) - (p.trimStart ?? 0) > 0.26) p.trimEnd -= 0.12;
      scheduleBakeAndPlay(true);
    });
    $('btn-keep-osc').addEventListener('click', (e) => {
      const p = getInst(state.activeInstId).params;
      const hi = (p.oscillations ?? 0.5) < 0.72;
      p.oscillations = hi ? 0.92 : 0.25;
      e.currentTarget.classList.toggle('is-on', hi);
      scheduleBakeAndPlay(true);
    });
    $('btn-autofit-tpl').addEventListener('click', () => {
      const inst = getInst(state.activeInstId);
      const r = ROLES[inst.role] || ROLES.kick;
      inst.params.envelope = clone(r.targetCurve);
      inst.params.pitchCurve = clone(r.targetPitch);
      inst.params.trimStart = r.defaults.trimStart;
      inst.params.trimEnd = r.defaults.trimEnd;
      inst.params.decay = r.defaults.decay;
      inst.params.squeeze = r.defaults.squeeze;
      inst.params.warp = 0;
      const tgtDur = getTargetDurationSec(inst.role);
      const baseD = Math.max(0.07, inst.params.decay);
      inst.params.stretch = Math.max(0.35, Math.min(2.4, tgtDur / baseD));
      scheduleBakeAndPlay(true);
    });
    $('btn-arp-toggle').addEventListener('click', (e) => {
      const p = getInst(state.activeInstId).params;
      const modes = ['off', 'up', 'down', 'bounce'];
      const labels = { off: 'Arp', up: 'Arp ↑', down: 'Arp ↓', bounce: 'Arp ⇅' };
      const cur = p.arpMode || 'off';
      const next = modes[(modes.indexOf(cur) + 1) % modes.length];
      p.arpMode = next;
      e.currentTarget.classList.toggle('is-on', next !== 'off');
      e.currentTarget.innerHTML = `🎼<span>${labels[next]}</span>`;
      persist();
      engine.playInstrumentSync(getInst(state.activeInstId), { solo: true });
    });
    $('btn-save-inst').addEventListener('click', () => {
      const copy = clone(getInst(state.activeInstId));
      copy.id = 'inst_' + Date.now();
      copy.name = copy.name.replace(/ Mod$/, '') + ' Mod';
      state.instruments.push(copy);
      state.activeInstId = copy.id;
      engine.bakeInstrument(copy);
      persist();
      renderAddSoundGrid();
      engine.playInstrumentSync(copy, { solo: true });
    });
  }

  async function stepSpecimen(dir) {
    if (!state.manifest.length) return;
    const inst = getInst(state.activeInstId);
    const idx = Math.max(0, state.manifest.findIndex((s) => s.filename === inst.sampleFilename));
    const next = state.manifest[(idx + dir + state.manifest.length) % state.manifest.length];
    await pickSpecimen(next);
  }

  async function pickSpecimen(sample) {
    const inst = getInst(state.activeInstId);
    inst.sampleFilename = sample.filename;
    inst.sampleName = sample.name;
    $('mold-sample-name').textContent = sample.name;
    try {
      await engine.loadSampleBuffer(sample.filename);
      engine.bakeInstrument(inst);
      drawMoldScope();
      persist();
      engine.playInstrumentSync(inst, { solo: true });
    } catch (_) {}
  }

  function renderRoles() {
    const wrap = $('role-strip');
    wrap.innerHTML = '';
    const inst = getInst(state.activeInstId);
    Object.values(ROLES).forEach((role) => {
      const b = document.createElement('button');
      b.className = 'fdj-role-pill' + (inst.role === role.id ? ' is-active' : '');
      b.style.borderColor = inst.role === role.id ? role.color : '';
      b.textContent = role.icon;
      b.title = role.label;
      b.addEventListener('click', async () => {
        inst.role = role.id;
        inst.params = clone(role.defaults);
        renderRoles();
        drawWetnessDial();
        await engine.playInstrument(inst, { solo: true });
        drawMoldScope();
        persist();
      });
      wrap.appendChild(b);
    });
  }

  async function runMorphDemo() {
    if (state.morphActive) return;
    state.morphActive = true;
    const inst = getInst(state.activeInstId);
    const role = ROLES[inst.role] || ROLES.kick;
    const steps = [0.0, 0.25, 0.5, 0.75, 1.0];
    try {
      const raw = await engine.loadSampleBuffer(inst.sampleFilename);
      for (const t of steps) {
        if (!state.morphActive) break;
        const p = interpolateParams(inst.params, t);
        state.morphLabel = `${Math.round(t * 100)}% ${role.short}`;
        const buf = await engine.playInstrument(inst, { solo: true, rawBuffer: raw, paramsOverride: p });
        if (buf && buf.getChannelData) state.morphPeaks = engine.computePeaksFromBuffer(buf, 110);
        const start = performance.now();
        while (performance.now() - start < 480 && state.morphActive) {
          state.morphPlayhead = Math.min(1, (performance.now() - start) / 480);
          drawMoldScope();
          await new Promise((r) => requestAnimationFrame(r));
        }
        state.morphPlayhead = -1;
        await new Promise((r) => setTimeout(r, 140));
      }
    } finally {
      state.morphActive = false;
      state.morphPeaks = null;
      state.morphPlayhead = -1;
      state.morphLabel = null;
      drawMoldScope();
    }
  }

  function getTargetDurationSec(roleId) {
    return roleId === 'hihat' ? 0.12 : roleId === 'kick' ? 0.28 : roleId === 'snare' ? 0.24 : roleId === 'bongo' ? 0.22 : roleId === 'clap' ? 0.26 : roleId === 'bass' ? 0.56 : roleId === 'lead' ? 0.52 : 1.05;
  }

  function getActiveDurationSec(p) {
    const stretch = Math.max(0.35, Math.min(2.4, p.stretch != null ? p.stretch : 1.0));
    const decay = Math.max(0.07, Math.min(2.0, p.decay || 0.35));
    return Math.max(0.07, Math.min(2.2, decay * stretch));
  }

  function drawMoldScope() {
    const canvas = $('canvas-mold');
    const fit = fitCanvasDPR(canvas);
    if (!fit) return;
    const { ctx, W, H } = fit;
    const mid = H / 2;
    const inst = getInst(state.activeInstId);
    const role = ROLES[inst.role] || ROLES.kick;
    const p = inst.params;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#050A14';
    ctx.fillRect(0, 0, W, H);

    // LOCKED steady time ruler per role (zero rubbery auto-zoom while dragging!)
    const padX = 18;
    const plotW = Math.max(40, W - padX * 2);
    const maxAmp = Math.max(24, H * 0.34);
    const tgtDur = getTargetDurationSec(inst.role);
    const curDur = getActiveDurationSec(p);
    const scopeMaxDur = Math.max(0.55, tgtDur * 2.1);
    const durToW = (sec) => Math.max(24, Math.min(plotW, (sec / scopeMaxDur) * plotW));

    const tgtW = durToW(tgtDur);
    const curW = durToW(curDur);
    state._lastScopeMetrics = { padX, plotW, scopeMaxDur, curW, tgtDur, curDur };

    // Time ticks along bottom (e.g. 0 ms, 250 ms, 500 ms...)
    ctx.strokeStyle = 'rgba(56,189,248,0.08)';
    ctx.fillStyle = 'rgba(148,163,184,0.68)';
    ctx.font = '700 9.5px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'center';
    const ticks = 4;
    for (let i = 0; i <= ticks; i++) {
      const gx = padX + (i / ticks) * plotW;
      ctx.beginPath(); ctx.moveTo(gx, 16); ctx.lineTo(gx, H - 16); ctx.stroke();
      ctx.fillText(`${Math.round((i / ticks) * scopeMaxDur * 1000)}ms`, gx, H - 4);
    }
    ctx.strokeStyle = 'rgba(56,189,248,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, Math.round(mid) + 0.5); ctx.lineTo(W, Math.round(mid) + 0.5); ctx.stroke();

    // Update HUD labels
    const match = Math.max(0, Math.min(100, Math.round((1 - Math.abs(curDur - tgtDur) / Math.max(tgtDur, 0.35)) * 100)));
    $('hud-wave-lbl').textContent = `${Math.round(curDur * 1000)}ms ${role.short}`;
    $('hud-wave-lbl').style.color = role.color;
    $('mold-match-badge').textContent = `${match}% FIT`;
    $('mold-match-badge').style.color = match >= 82 ? '#22C55E' : match >= 55 ? '#FACC15' : '#FB7185';

    // BRIGHT Target Instrument Silhouette plotted at its REAL duration (tgtW)!
    const tgt = engine.getTargetInstrumentPeaks(inst.role, 80);
    ctx.strokeStyle = 'rgba(255,255,255,0.82)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < tgt.length; i++) {
      const x = padX + (i / (tgt.length - 1)) * tgtW;
      const bh = tgt[i] * maxAmp;
      if (i === 0) ctx.moveTo(x, mid - bh); else ctx.lineTo(x, mid - bh);
    }
    for (let i = tgt.length - 1; i >= 0; i--) {
      const x = padX + (i / (tgt.length - 1)) * tgtW;
      const bh = tgt[i] * maxAmp;
      ctx.lineTo(x, mid + bh);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.stroke();

    // ACTUAL BAKED FART WAVE plotted at its REAL squeezed/stretched duration (curW)!
    const baked = state.morphPeaks || (engine.getBakedEntry(inst) && engine.getBakedEntry(inst).peaks);
    if (baked) {
      const step = curW / baked.length;
      const barW = Math.max(1.2, Math.min(2.8, step * 0.68));
      ctx.fillStyle = role.color;
      for (let i = 0; i < baked.length; i++) {
        const x = padX + i * step;
        const bh = Math.max(1.5, baked[i] * maxAmp);
        ctx.fillRect(x, mid - bh, barW, bh * 2);
      }
    }

    // DRAGGABLE RIGHT SQUEEZE/STRETCH HANDLE (pull left = squeeze tight, pull right = stretch long!)
    const handleX = padX + curW;
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(handleX, 20); ctx.lineTo(handleX, H - 18); ctx.stroke();

    ctx.fillStyle = '#FACC15';
    const gripY = mid - 22;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(handleX - 11, gripY, 22, 44, 7);
    else ctx.rect(handleX - 11, gripY, 22, 44);
    ctx.fill();
    ctx.fillStyle = '#090F1A';
    ctx.font = '800 13px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⇄', handleX, mid);
    ctx.textBaseline = 'alphabetic';

    // Clear 1-line guided coaching cue right on the scope!
    const diffRatio = (curDur - tgtDur) / Math.max(0.12, tgtDur);
    const guideText = state.sculptModeLabel
      || (diffRatio > 0.16 ? `Drag ⇄ LEFT to match ${role.label}` : diffRatio < -0.16 ? `Drag ⇄ RIGHT to match ${role.label}` : `✓ Matched ${role.label}! Tap Play or 🎯 Target`);
    ctx.fillStyle = 'rgba(7,12,23,0.86)';
    ctx.fillRect(padX + 2, 22, Math.min(plotW - 4, 240), 20);
    ctx.fillStyle = Math.abs(diffRatio) <= 0.16 && !state.sculptModeLabel ? '#22C55E' : '#FACC15';
    ctx.font = '800 10px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(guideText, padX + 8, 35);

    // Morph playhead
    if (state.morphPlayhead >= 0) {
      const px = padX + state.morphPlayhead * curW;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(px, 16); ctx.lineTo(px, H - 16); ctx.stroke();
    }
    if (state.morphLabel) {
      ctx.fillStyle = 'rgba(7,12,23,0.90)';
      ctx.fillRect(W / 2 - 58, H - 42, 116, 22);
      ctx.fillStyle = '#FACC15';
      ctx.font = '800 11px Plus Jakarta Sans, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.morphLabel, W / 2, H - 27);
    }
  }

  function bindMoldCanvas() {
    const canvas = $('canvas-mold');
    const pointers = new Map();
    let dragMode = null; // 'edge' | 'body' | 'pinch'
    let startX = 0, startY = 0, startStretch = 1, startWarp = 0, startDrive = 0.25, startPinchDist = 0;

    function refreshLive() {
      engine.bakeInstrument(getInst(state.activeInstId));
      drawMoldScope();
    }

    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const p = getInst(state.activeInstId).params;

      if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        startPinchDist = Math.max(10, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
        startStretch = p.stretch ?? 1.0;
        dragMode = 'pinch';
        state.sculptModeLabel = 'PINCH: SQUEEZE / PULL';
        return;
      }

      const r = canvas.getBoundingClientRect();
      const lx = e.clientX - r.left;
      const m = state._lastScopeMetrics || { padX: 18, curW: r.width * 0.6 };
      const handleX = m.padX + m.curW;
      startX = e.clientX;
      startY = e.clientY;
      startStretch = p.stretch ?? 1.0;
      startWarp = p.warp ?? 0;
      startDrive = p.drive ?? 0.25;

      // Within 34px of the yellow ⇄ handle -> TRUE Accordion Squeeze/Stretch!
      if (Math.abs(lx - handleX) <= 36) {
        dragMode = 'edge';
        state.sculptModeLabel = 'SQUEEZE ⇄ STRETCH';
      } else {
        // Grab inside the wave body -> Horizontal Time-Warp + Vertical Thickness/Drive!
        dragMode = 'body';
        state.sculptModeLabel = 'WARP ⇄  •  THICK ↕';
      }
      drawMoldScope();
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const p = getInst(state.activeInstId).params;

      if (dragMode === 'pinch' && pointers.size >= 2) {
        const pts = Array.from(pointers.values());
        const d = Math.max(10, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
        p.stretch = Math.max(0.35, Math.min(2.4, startStretch * (d / startPinchDist)));
        p.squeeze = p.stretch < 1 ? Math.min(1, (1 - p.stretch) * 1.1) : 0;
        state.sculptModeLabel = `STRETCH ${Math.round(p.stretch * 100)}%`;
        refreshLive();
        return;
      }

      if (dragMode === 'edge') {
        const m = state._lastScopeMetrics || { plotW: 300, scopeMaxDur: 0.8 };
        const dx = e.clientX - startX;
        const deltaDur = (dx / Math.max(60, m.plotW)) * m.scopeMaxDur;
        const decay = Math.max(0.07, p.decay || 0.35);
        const nextStretch = Math.max(0.35, Math.min(2.4, startStretch + deltaDur / decay));
        p.stretch = nextStretch;
        p.squeeze = nextStretch < 1 ? Math.min(0.85, (1 - nextStretch) * 0.9) : 0;
        state.sculptModeLabel = `${Math.round(getActiveDurationSec(p) * 1000)}ms (${Math.round(nextStretch * 100)}%)`;
        refreshLive();
      } else if (dragMode === 'body') {
        const dx = e.clientX - startX;
        const dy = startY - e.clientY;
        p.warp = Math.max(-0.55, Math.min(0.55, startWarp + dx / 180));
        p.drive = Math.max(0, Math.min(1, startDrive + dy / 140));
        state.sculptModeLabel = `WARP ${Math.round(p.warp * 100)}% • DRIVE ${Math.round(p.drive * 100)}%`;
        refreshLive();
      }
    });

    const end = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size === 0 && dragMode) {
        dragMode = null;
        state.sculptModeLabel = null;
        drawMoldScope();
        scheduleBakeAndPlay(true);
      }
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }

  function drawWetnessDial() {
    const c = $('canvas-wetness-dial');
    const fit = fitCanvasDPR(c);
    if (!fit) return;
    const { ctx, W, H } = fit;
    const cx = W / 2, cy = H / 2, r = Math.min(W, H) * 0.39;
    const w = clamp01(getInst(state.activeInstId).params.wetness || 0);
    const info = getWetnessInfo(w);
    ctx.clearRect(0, 0, W, H);
    const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
    ctx.lineCap = 'round'; ctx.lineWidth = 8;
    ctx.strokeStyle = '#1E293B'; ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1); ctx.stroke();
    ctx.strokeStyle = info.color; ctx.beginPath(); ctx.arc(cx, cy, r, a0, a0 + w * (a1 - a0)); ctx.stroke();
    ctx.fillStyle = info.color; ctx.font = '800 17px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(w * 100)}`, cx, cy);
    $('wetness-label').textContent = info.label;
    $('wetness-label').style.color = info.color;
  }

  function bindWetnessDial() {
    const c = $('canvas-wetness-dial');
    let on = false, y0 = 0, v0 = 0;
    c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); on = true; y0 = e.clientY; v0 = clamp01(getInst(state.activeInstId).params.wetness || 0); });
    c.addEventListener('pointermove', (e) => {
      if (!on) return;
      getInst(state.activeInstId).params.wetness = clamp01(v0 + (y0 - e.clientY) / 100);
      drawWetnessDial();
    });
    const end = () => { if (!on) return; on = false; scheduleBakeAndPlay(true); };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
  }

  /* ================================================================
     SCREEN 2: TRACKS (STRICT 1 ROW PER INSTRUMENT)
  ================================================================ */
  function bindTracks() {
    $('select-track').addEventListener('change', (e) => { state.activeTrackId = e.target.value; syncBpm(); renderMatrix(); });
    $('btn-seq-play').addEventListener('click', toggleSeq);
    $('btn-bpm-down').addEventListener('click', () => changeBpm(-3));
    $('btn-bpm-up').addEventListener('click', () => changeBpm(3));
    document.querySelectorAll('.fdj-page-seg .fdj-seg-btn').forEach((b) => {
      b.addEventListener('click', () => {
        state.seqPage = Number(b.dataset.page);
        document.querySelectorAll('.fdj-page-seg .fdj-seg-btn').forEach((x) => x.classList.toggle('is-active', x === b));
        renderMatrix();
      });
    });
    $('btn-open-sound-modal').addEventListener('click', () => { renderAddSoundGrid(); $('modal-add-sound').classList.remove('hidden'); });
    $('btn-open-trk-menu').addEventListener('click', () => $('modal-trk-menu').classList.remove('hidden'));
    $('btn-add-raw-lane').addEventListener('click', addRawLane);
    $('btn-track-new').addEventListener('click', () => {
      const id = 'trk_' + Date.now();
      const empty = () => Array.from({ length: 16 }, () => ({ active: false, velocity: 0.92, semi: 0 }));
      state.tracks.push({ id, name: `Beat ${state.tracks.length + 1}`, bpm: 118, length: 16, lanes: [{ instId: state.instruments[0].id, mute: false, steps: empty() }, { instId: state.instruments[1].id, mute: false, steps: empty() }, { instId: state.instruments[2].id, mute: false, steps: empty() }] });
      state.activeTrackId = id; persist(); renderTrackSelect(); renderDeckSelects(); renderMatrix(); $('modal-trk-menu').classList.add('hidden');
    });
    $('btn-track-dup').addEventListener('click', () => {
      const copy = clone(getTrack(state.activeTrackId));
      copy.id = 'trk_' + Date.now(); copy.name += ' 2';
      state.tracks.push(copy); state.activeTrackId = copy.id; persist(); renderTrackSelect(); renderDeckSelects(); renderMatrix(); $('modal-trk-menu').classList.add('hidden');
    });
    $('btn-track-del').addEventListener('click', () => {
      if (state.tracks.length <= 1) return;
      const idx = state.tracks.findIndex((t) => t.id === state.activeTrackId);
      if (idx > -1) state.tracks.splice(idx, 1);
      state.activeTrackId = state.tracks[0].id;
      if (state.decks.A.trackId && !state.tracks.some((t) => t.id === state.decks.A.trackId)) state.decks.A.trackId = state.tracks[0].id;
      if (state.decks.B.trackId && !state.tracks.some((t) => t.id === state.decks.B.trackId)) state.decks.B.trackId = (state.tracks[1] || state.tracks[0]).id;
      persist(); renderTrackSelect(); renderDeckSelects(); renderMatrix(); $('modal-trk-menu').classList.add('hidden');
    });
    $('btn-track-clear').addEventListener('click', () => {
      getTrack(state.activeTrackId).lanes.forEach((l) => l.steps.forEach((s) => { s.active = false; }));
      persist(); renderMatrix(); $('modal-trk-menu').classList.add('hidden');
    });
    $('btn-send-deck-a').addEventListener('click', () => sendToDeck('A'));
    $('btn-send-deck-b').addEventListener('click', () => sendToDeck('B'));
  }

  function changeBpm(d) {
    const trk = getTrack(state.activeTrackId);
    trk.bpm = Math.max(70, Math.min(165, (trk.bpm || 118) + d));
    $('val-bpm').textContent = trk.bpm; persist();
    if (state.seqPlaying) { stopSeq(); startSeq(); }
  }
  function sendToDeck(w) {
    state.decks[w].trackId = state.activeTrackId;
    renderDeckSelects();
    $('modal-trk-menu').classList.add('hidden');
    document.querySelector('.fdj-nav-btn[data-tab="dj"]').click();
  }
  function renderTrackSelect() {
    const sel = $('select-track'); sel.innerHTML = '';
    state.tracks.forEach((t) => { const o = document.createElement('option'); o.value = t.id; o.textContent = t.name; if (t.id === state.activeTrackId) o.selected = true; sel.appendChild(o); });
    syncBpm();
  }
  function syncBpm() { $('val-bpm').textContent = getTrack(state.activeTrackId).bpm; }

  function renderMatrix() {
    const trk = getTrack(state.activeTrackId);
    const wrap = $('seq-matrix'); wrap.innerHTML = '';
    trk.lanes.forEach((lane) => {
      const inst = getInst(lane.instId);
      const role = ROLES[inst.role] || ROLES.kick;
      const row = document.createElement('div'); row.className = 'fdj-lane';
      const badge = document.createElement('button');
      badge.className = 'fdj-lane-badge' + (lane.mute ? ' is-muted' : '');
      badge.style.borderLeft = `4px solid ${role.color}`;
      badge.textContent = role.icon;
      badge.title = `${inst.name} (tap to mute/unmute)`;
      badge.addEventListener('click', () => {
        lane.mute = !lane.mute;
        if (!lane.mute) engine.playInstrumentSync(inst);
        renderMatrix(); persist();
      });
      const steps = document.createElement('div'); steps.className = 'fdj-steps';
      for (let s = 0; s < 16; s++) {
        const cell = lane.steps[s] || (lane.steps[s] = { active: false, velocity: 0.92, semi: 0 });
        const b = document.createElement('button');
        b.className = 'fdj-step' + (s % 4 === 0 ? ' is-beat-start' : '') + (cell.active ? ' is-active' : '') + (cell.active && cell.velocity > 1.05 ? ' is-accent' : '') + (s === state.seqStep ? ' is-playhead' : '') + (Math.floor(s / 8) !== state.seqPage ? ' is-page-hidden' : '');
        b.dataset.step = String(s);
        if (cell.active) b.style.background = role.color;
        b.addEventListener('click', () => {
          cell.active = !cell.active;
          if (cell.active) engine.playInstrumentSync(inst, { semitoneOffset: cell.semi || 0 });
          renderMatrix(); persist();
        });
        steps.appendChild(b);
      }
      row.appendChild(badge); row.appendChild(steps); wrap.appendChild(row);
    });
  }

  function toggleSeq() { if (state.seqPlaying) stopSeq(); else startSeq(); }
  function startSeq() {
    engine.unlockAudio();
    state.seqPlaying = true; state.seqStep = -1;
    $('btn-seq-play').textContent = '■';
    tickSeq();
  }
  function tickSeq() {
    if (!state.seqPlaying) return;
    const trk = getTrack(state.activeTrackId);
    state.seqStep = (state.seqStep + 1) % 16;
    const s = state.seqStep;
    document.querySelectorAll('#seq-matrix .fdj-step').forEach((el) => el.classList.toggle('is-playhead', Number(el.dataset.step) === s));
    trk.lanes.forEach((l) => {
      if (l.mute) return;
      const cell = l.steps[s];
      if (cell && cell.active) engine.playInstrumentSync(getInst(l.instId), { velocity: cell.velocity || 0.9, semitoneOffset: cell.semi || 0 });
    });
    const ms = (60000 / Math.max(60, trk.bpm)) / 4;
    state.seqTimer = setTimeout(tickSeq, ms);
  }
  function stopSeq() {
    state.seqPlaying = false; state.seqStep = -1;
    clearTimeout(state.seqTimer); state.seqTimer = null;
    $('btn-seq-play').textContent = '▶';
    document.querySelectorAll('#seq-matrix .is-playhead').forEach((el) => el.classList.remove('is-playhead'));
  }

  /* ================================================================
     SCREEN 3: DJ BOOTH (SIDE-BY-SIDE + SWAP A/B)
  ================================================================ */
  function ensureDeckBuses() {
    if (!state.decks.A.bus) state.decks.A.bus = engine.createDeckBus();
    if (!state.decks.B.bus) state.decks.B.bus = engine.createDeckBus();
    applyCrossfader(state.xfader);
  }
  function applyCrossfader(v) {
    state.xfader = v;
    if (state.decks.A.bus && state.decks.B.bus) {
      state.decks.A.bus.xfader.gain.value = Math.cos(v * Math.PI * 0.5);
      state.decks.B.bus.xfader.gain.value = Math.sin(v * Math.PI * 0.5);
    }
  }
  function renderDeckSelects() {
    ['A', 'B'].forEach((w) => {
      const sel = $('select-deck-' + w.toLowerCase()); sel.innerHTML = '';
      state.tracks.forEach((t) => { const o = document.createElement('option'); o.value = t.id; o.textContent = t.name; if (t.id === state.decks[w].trackId) o.selected = true; sel.appendChild(o); });
    });
  }
  function bindDJ() {
    document.querySelectorAll('.fdj-dj-focus-bar .fdj-seg-btn').forEach((b) => {
      b.addEventListener('click', () => {
        state.djView = b.dataset.djview;
        $('dj-grid').dataset.view = state.djView;
        document.querySelectorAll('.fdj-dj-focus-bar .fdj-seg-btn').forEach((x) => x.classList.toggle('is-active', x === b));
      });
    });
    $('btn-sync-decks').addEventListener('click', () => {
      const trkA = getTrack(state.decks.A.trackId);
      const trkB = getTrack(state.decks.B.trackId);
      const liveBpmA = trkA.bpm * state.decks.A.tempo;
      const newTempoB = Math.max(0.65, Math.min(1.45, liveBpmA / Math.max(1, trkB.bpm)));
      state.decks.B.tempo = newTempoB;
      state.decks.B.step = state.decks.A.step; // Phase-align beats!
      const rngB = $('rng-deck-b-tempo');
      if (rngB) rngB.value = newTempoB.toFixed(2);
      const btn = $('btn-sync-decks');
      btn.textContent = 'SYNC ✓';
      setTimeout(() => { btn.textContent = 'SYNC'; }, 900);
    });
    $('btn-swap-decks').addEventListener('click', () => {
      const tmp = state.decks.A.trackId;
      state.decks.A.trackId = state.decks.B.trackId;
      state.decks.B.trackId = tmp;
      renderDeckSelects();
      drawVinyl('A'); drawVinyl('B');
    });
    ['A', 'B'].forEach((w) => {
      const lw = w.toLowerCase();
      $('select-deck-' + lw).addEventListener('change', (e) => { state.decks[w].trackId = e.target.value; drawVinyl(w); });
      $(`btn-deck-${lw}-play`).addEventListener('click', () => toggleDeck(w));
      $(`rng-deck-${lw}-tempo`).addEventListener('input', (e) => { state.decks[w].tempo = Number(e.target.value); });
      $(`rng-deck-${lw}-filter`).addEventListener('input', (e) => {
        ensureDeckBuses();
        const v = Number(e.target.value);
        const f = state.decks[w].bus.filter;
        if (Math.abs(v) < 0.06) { f.type = 'lowpass'; f.frequency.value = 16000; }
        else if (v < 0) { f.type = 'lowpass'; f.frequency.value = 200 + Math.pow(1 + v, 2.2) * 8000; }
        else { f.type = 'highpass'; f.frequency.value = 140 + Math.pow(v, 2.0) * 3200; }
      });
      bindScratch(w);
    });
    $('rng-xfader').addEventListener('input', (e) => applyCrossfader(Number(e.target.value)));
    document.querySelectorAll('.fdj-drop-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const role = b.dataset.drop === 'airhorn' ? 'lead' : b.dataset.drop === 'riser' ? 'riser' : 'clap';
        const inst = state.instruments.find((i) => i.role === role) || state.instruments[0];
        engine.playInstrumentSync(inst, { solo: true });
      });
    });
    $('btn-dj-record').addEventListener('click', async () => {
      const btn = $('btn-dj-record');
      if (!engine.isRecording) {
        try { engine.startRecording(); btn.textContent = '■ STOP'; btn.classList.add('is-recording'); } catch (_) {}
      } else {
        const res = await engine.stopRecording();
        btn.textContent = '● REC'; btn.classList.remove('is-recording');
        if (res && res.blob.size > 0) $('btn-dj-email').disabled = false;
      }
    });
    $('btn-dj-email').addEventListener('click', async () => {
      if (!engine.lastMixBlob) return;
      const ext = (engine.lastMixBlob.type || '').includes('mp4') ? 'm4a' : 'webm';
      const file = new File([engine.lastMixBlob], `FartDJ-Mix.${ext}`, { type: engine.lastMixBlob.type });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ title: 'FartDJ Mix', files: [file] }); return; } catch (_) {}
      }
      const a = document.createElement('a'); a.href = engine.lastMixUrl; a.download = `FartDJ-Mix.${ext}`; a.click();
      window.location.href = `mailto:?subject=${encodeURIComponent('My FartDJ Mix')}&body=${encodeURIComponent('Attach the downloaded FartDJ mix file!')}`;
    });
  }

  function toggleDeck(w) {
    ensureDeckBuses();
    const d = state.decks[w];
    const btn = $(`btn-deck-${w.toLowerCase()}-play`);
    if (d.playing) { d.playing = false; clearTimeout(d.timer); d.timer = null; btn.textContent = '▶'; }
    else { d.playing = true; btn.textContent = '■'; tickDeck(w); }
  }
  function tickDeck(w) {
    const d = state.decks[w];
    if (!d.playing) return;
    const trk = getTrack(d.trackId);
    d.step = (d.step + 1) % 16;
    trk.lanes.forEach((l) => {
      if (l.mute) return;
      const c = l.steps[d.step];
      if (c && c.active) engine.playInstrumentSync(getInst(l.instId), { velocity: c.velocity || 0.85, semitoneOffset: c.semi || 0, destNode: d.bus.input });
    });
    d.timer = setTimeout(() => tickDeck(w), Math.max(45, (60000 / Math.max(60, trk.bpm * d.tempo)) / 4));
  }

  function drawVinyl(w) {
    const canvas = $('canvas-vinyl-' + w.toLowerCase());
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height, cx = 132, cy = H / 2, r = 108;
    const d = state.decks[w];
    const trk = getTrack(d.trackId);
    const accent = w === 'A' ? '#38BDF8' : '#8B5CF6';
    const metal = ctx.createLinearGradient(0, 0, W, H);
    metal.addColorStop(0, '#363E4D'); metal.addColorStop(1, '#1A202C');
    ctx.fillStyle = metal; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 2; ctx.strokeRect(2, 2, W - 4, H - 4);
    ctx.fillStyle = '#0B1220'; ctx.fillRect(W - 70, 10, 58, 18);
    ctx.fillStyle = '#E2E8F0'; ctx.font = '800 8px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('FartDJ', W - 41, 22);
    ctx.fillStyle = '#090D16'; ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(d.angle);
    ctx.fillStyle = '#070B12'; ctx.beginPath(); ctx.arc(0, 0, r - 2, 0, Math.PI * 2); ctx.fill();
    for (let gr = r * 0.42; gr < r - 6; gr += 4) { ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, gr, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#081226'; ctx.fillRect(-34, -5, 68, 11);
    ctx.fillStyle = '#fff'; ctx.font = '800 6.5px Plus Jakarta Sans, sans-serif'; ctx.fillText('FARTDJ', 0, 3);
    ctx.fillStyle = '#fff'; ctx.font = '700 7px Plus Jakarta Sans, sans-serif'; ctx.fillText((trk.name || '').slice(0, 11), 0, 18);
    ctx.strokeStyle = '#FACC15'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -r * 0.38); ctx.lineTo(0, -r + 6); ctx.stroke();
    ctx.fillStyle = '#94A3B8'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Chrome S-arm
    const armA = d.playing ? 0.35 + ((Math.max(0, d.step) % 16) / 16) * 0.14 : 0.04;
    ctx.save(); ctx.translate(W - 42, 62); ctx.rotate(armA);
    ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 48); ctx.bezierCurveTo(0, 82, -18, 92, -22, 128); ctx.stroke();
    ctx.fillStyle = '#111827'; ctx.fillRect(-29, 128, 14, 22);
    ctx.fillStyle = '#22C55E'; ctx.fillRect(-26, 144, 8, 5);
    ctx.restore();
  }

  function bindScratch(w) {
    const c = $('canvas-vinyl-' + w.toLowerCase());
    const d = state.decks[w];
    const ang = (e) => { const r = c.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)); };
    c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); d.scratching = true; d.lastAngle = ang(e); });
    c.addEventListener('pointermove', (e) => {
      if (!d.scratching) return;
      const a = ang(e); let delta = a - d.lastAngle;
      if (delta > Math.PI) delta -= Math.PI * 2; if (delta < -Math.PI) delta += Math.PI * 2;
      d.angle += delta; d.lastAngle = a;
      if (Math.abs(delta) > 0.05 && performance.now() - d.lastChirp > 90) { d.lastChirp = performance.now(); engine.playScratchChirp(delta * 8); }
      drawVinyl(w);
    });
    const end = () => { d.scratching = false; };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
  }

  /* ================================================================
     MODALS (4-Category Real Fart Picker & Add Sound)
  ================================================================ */
  function bindModals() {
    document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => $(b.dataset.close).classList.add('hidden')));
    document.querySelectorAll('#fart-cat-tabs .fdj-seg-btn').forEach((b) => {
      b.addEventListener('click', () => {
        state.fartCat = b.dataset.cat;
        document.querySelectorAll('#fart-cat-tabs .fdj-seg-btn').forEach((x) => x.classList.toggle('is-active', x === b));
        renderFartPickerGrid();
      });
    });
  }

  function renderFartPickerGrid() {
    const grid = $('fart-picker-grid'); grid.innerHTML = '';
    const inst = getInst(state.activeInstId);
    const items = state.manifest.filter((s) => {
      if (state.fartCat === 'short') return s.durationSec < 0.55;
      if (state.fartCat === 'med') return s.durationSec >= 0.55 && s.durationSec < 1.25;
      if (state.fartCat === 'long') return s.durationSec >= 1.25;
      return true;
    });
    items.forEach((s) => {
      const b = document.createElement('button');
      b.className = 'fdj-tile' + (s.filename === inst.sampleFilename ? ' is-active' : '');
      b.textContent = s.name;
      b.addEventListener('click', async () => { await pickSpecimen(s); $('modal-fart-picker').classList.add('hidden'); });
      grid.appendChild(b);
    });
  }

  function renderAddSoundGrid() {
    const grid = $('add-sound-grid'); grid.innerHTML = '';
    state.instruments.forEach((inst) => {
      const r = ROLES[inst.role] || ROLES.kick;
      const b = document.createElement('button'); b.className = 'fdj-tile';
      b.style.borderLeft = `4px solid ${r.color}`;
      b.textContent = `${r.icon} ${inst.name}`;
      b.addEventListener('click', () => {
        getTrack(state.activeTrackId).lanes.push({ instId: inst.id, mute: false, steps: Array.from({ length: 16 }, () => ({ active: false, velocity: 0.92, semi: 0 })) });
        persist(); renderMatrix(); engine.playInstrumentSync(inst); $('modal-add-sound').classList.add('hidden');
      });
      grid.appendChild(b);
    });
  }

  function renderRawDropdown() {
    const sel = $('select-raw-track-sample'); sel.innerHTML = '';
    state.manifest.forEach((s) => { const o = document.createElement('option'); o.value = s.filename; o.textContent = s.name; sel.appendChild(o); });
  }

  async function addRawLane() {
    const sel = $('select-raw-track-sample');
    const s = state.manifest.find((x) => x.filename === sel.value);
    if (!s) return;
    const id = 'raw_' + Date.now();
    const rawInst = {
      id, name: s.name, role: 'bongo', sampleFilename: s.filename, sampleName: s.name,
      params: { trimStart: 0, trimEnd: 1, pitch: 0, pitchDrop: 0, decay: Math.min(2.0, s.durationSec), filterType: 'allpass', filterFreq: 6000, wetness: 0, drive: 0, oscillations: 0.5, squeeze: 0, stretch: 1, envelope: [1, 1, 1, 1, 0.9], pitchCurve: [0, 0, 0, 0, 0] },
    };
    state.instruments.push(rawInst);
    await engine.loadSampleBuffer(s.filename);
    engine.bakeInstrument(rawInst);
    getTrack(state.activeTrackId).lanes.push({ instId: id, mute: false, steps: Array.from({ length: 16 }, () => ({ active: false, velocity: 0.92, semi: 0 })) });
    persist(); renderMatrix(); engine.playInstrumentSync(rawInst, { solo: true }); $('modal-add-sound').classList.add('hidden');
  }

  function startAnimLoop() {
    let last = performance.now();
    function tick(now) {
      const dt = (now - last) / 1000; last = now;
      if (state.tab === 'dj') {
        ['A', 'B'].forEach((w) => {
          const d = state.decks[w];
          if (d.playing && !d.scratching) { d.angle += dt * 1.9 * d.tempo; drawVinyl(w); }
        });
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  window.addEventListener('DOMContentLoaded', init);
})();
