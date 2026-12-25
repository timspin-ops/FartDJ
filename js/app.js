/**
 * FartDJ Studio Application Controller
 * Mold Wizard • Interactive Finger Waveform Canvas • Wetness Dial •
 * GarageBand-style Tracks Matrix • Dual Vinyl DJ Booth • Record/Email • Drop The Toot Game
 */
(function () {
  'use strict';

  const { ROLES, getWetnessInfo, computeTemplateMatch, interpolateParams, FartSynthEngine, DEFAULT_INSTRUMENTS, DEFAULT_TRACKS, interpolateCurve } = window.FartDJ;

  const STORAGE_KEY_INST = 'fartdj_instruments_v4';
  const STORAGE_KEY_TRK = 'fartdj_tracks_v4';

  const engine = new FartSynthEngine();

  const state = {
    tab: 'mold',
    wizStep: 1,
    moldMode: 'envelope', // 'envelope' | 'pitch'
    showTemplate: true,
    morphActive: false,
    morphOverrideParams: null,
    morphStepLabel: null,
    morphProgress: 0,
    morphPlayhead: -1,
    manifest: [],
    instruments: loadStored(STORAGE_KEY_INST, DEFAULT_INSTRUMENTS),
    tracks: loadStored(STORAGE_KEY_TRK, DEFAULT_TRACKS),
    activeInstId: null,
    activeTrackId: null,
    activeRawBuffer: null,
    activeRawPeaks: null,

    // Sequencer
    seqPlaying: false,
    seqStep: -1,
    seqTimer: null,
    seqPage: 0, // 0 = beats 1-8, 1 = beats 9-16 on mobile

    // DJ Decks
    decks: {
      A: {
        trackId: null, playing: false, step: -1, timer: null, bus: null,
        tempo: 1.0, filterPos: 0, angle: 0, scratching: false, lastAngle: 0, lastChirp: 0,
      },
      B: {
        trackId: null, playing: false, step: -1, timer: null, bus: null,
        tempo: 1.0, filterPos: 0, angle: 0, scratching: false, lastAngle: 0, lastChirp: 0,
      },
    },
    xfader: 0.5,
  };

  function $(id) { return document.getElementById(id); }

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function loadStored(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {}
    return clone(fallback);
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY_INST, JSON.stringify(state.instruments));
      localStorage.setItem(STORAGE_KEY_TRK, JSON.stringify(state.tracks));
    } catch (_) {}
  }

  function toast(msg) {
    const el = $('status-toast');
    if (el) el.textContent = msg;
  }

  function getInst(id) {
    return state.instruments.find((i) => i.id === id) || state.instruments[0];
  }

  function getTrack(id) {
    return state.tracks.find((t) => t.id === id) || state.tracks[0];
  }

  function wetTierIndex(w) {
    if (w < 0.25) return 0; // Dry
    if (w < 0.50) return 1; // Damp
    if (w < 0.75) return 2; // Juicy
    return 3;               // Swamp
  }

  const WET_TIERS = [
    { idx: 0, label: 'Dusty Dry' },
    { idx: 1, label: 'Damp' },
    { idx: 2, label: 'Juicy' },
    { idx: 3, label: 'Swamp Wet' },
  ];

  /* ================================================================
     INIT
  ================================================================ */
  async function init() {
    state.activeInstId = state.instruments[0].id;
    state.activeTrackId = state.tracks[0].id;
    state.decks.A.trackId = state.tracks[0].id;
    state.decks.B.trackId = (state.tracks[1] || state.tracks[0]).id;

    // iOS Audio Unlock: unlock AudioContext + set audioSession='playback' on ANY first gesture
    const banner = $('btn-audio-unlock-banner');
    const syncBanner = (isRunning) => {
      if (banner) banner.classList.toggle('is-hidden', !!isRunning);
    };
    engine.onAudioStateChange = syncBanner;
    const handleUnlock = () => {
      const ctx = engine.unlockAudio();
      syncBanner(ctx && ctx.state === 'running');
      // Warm/preload default kit once unlocked so iPhone pads fire instantaneously
      if (ctx && !state._warmed) {
        state._warmed = true;
        state.instruments.slice(0, 8).forEach((inst) => {
          engine.loadSampleBuffer(inst.sampleFilename).catch(() => {});
        });
      }
    };
    if (banner) {
      banner.addEventListener('click', () => {
        handleUnlock();
        const info = engine.playTestBeep();
        toast(`Sound ${info.state} (${info.loaded} clips)`);
      });
    }
    const beepBtn = $('btn-audio-beep-test');
    if (beepBtn) {
      beepBtn.addEventListener('click', () => {
        const info = engine.playTestBeep();
        toast(`Beep! ${info.state} • ${info.loaded} clips`);
      });
    }
    document.addEventListener('touchstart', handleUnlock, { passive: true, once: false });
    document.addEventListener('pointerdown', handleUnlock, { passive: true, once: true });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) engine.setPlaybackAudioSession();
    });

    bindTabs();
    bindWizard();
    bindMoldControls();
    bindMoldCanvas();
    bindWetnessDial();
    bindTracksUI();
    bindDJBooth();

    renderRoles();
    renderMoldBank();
    renderMiniKeys();
    syncMoldSliders();
    drawWetnessDial();
    renderTracksSelect();
    renderTracksPalette();
    renderMatrix();
    renderDeckSelects();

    try {
      state.manifest = await engine.loadManifest();
      renderSampleList('');
      renderRawTrackDropdown();
      await selectActiveInstrument(state.activeInstId, false);
      toast(`Loaded ${state.manifest.length} farts`);
    } catch (err) {
      toast('Audio load error');
      console.error(err);
    }

    startAnimLoop();
  }

  /* ================================================================
     TABS
  ================================================================ */
  function stopAllPlayback() {
    if (state.seqPlaying) stopSeq();
    ['A', 'B'].forEach((w) => {
      const d = state.decks[w];
      if (d.playing) {
        d.playing = false;
        if (d.timer) { clearTimeout(d.timer); d.timer = null; }
        const b = $(`btn-deck-${w.toLowerCase()}-play`);
        if (b) b.textContent = `▶ Play ${w}`;
      }
    });
    state.morphActive = false;
  }

  function bindTabs() {
    document.querySelectorAll('.fdj-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.tab;
        if (t !== state.tab) stopAllPlayback();
        state.tab = t;
        document.querySelectorAll('.fdj-tab').forEach((b) => {
          b.classList.toggle('is-active', b.dataset.tab === t);
          b.setAttribute('aria-selected', String(b.dataset.tab === t));
        });
        document.querySelectorAll('.fdj-panel').forEach((p) => {
          p.classList.toggle('is-active', p.id === 'panel-' + t);
        });
        if (t === 'mold') { drawMoldCanvas(); drawWetnessDial(); }
        if (t === 'dj') { drawVinyl('A'); drawVinyl('B'); }
      });
    });
  }

  /* ================================================================
     TAB 1: INSTRUMENT MOLD WIZARD
  ================================================================ */
  function setWizStep(step) {
    state.wizStep = step;
    document.querySelectorAll('.fdj-wiz-step').forEach((b) => b.classList.toggle('is-active', Number(b.dataset.wiz) === step));
    document.querySelectorAll('.fdj-wiz-pane').forEach((p) => p.classList.toggle('is-active', Number(p.dataset.wizPane) === step));
  }

  function bindWizard() {
    document.querySelectorAll('.fdj-wiz-step').forEach((b) => {
      b.addEventListener('click', () => setWizStep(Number(b.dataset.wiz)));
    });
    document.querySelectorAll('[data-goto-wiz]').forEach((b) => {
      b.addEventListener('click', () => setWizStep(Number(b.dataset.gotoWiz)));
    });
    $('sample-search').addEventListener('input', (e) => renderSampleList(e.target.value));
  }

  function renderSampleList(query) {
    const q = (query || '').trim().toLowerCase();
    const inst = getInst(state.activeInstId);
    const list = $('sample-list');
    list.innerHTML = '';
    state.manifest
      .filter((s) => !q || s.name.toLowerCase().includes(q) || s.filename.toLowerCase().includes(q))
      .forEach((s) => {
        const btn = document.createElement('button');
        btn.className = 'fdj-sample-item' + (s.filename === inst.sampleFilename ? ' is-active' : '');
        btn.innerHTML = `<span>${s.name}</span><span class="fdj-sample-dur">${s.durationSec.toFixed(2)}s</span>`;
        btn.addEventListener('click', async () => {
          inst.sampleFilename = s.filename;
          inst.sampleName = s.name;
          try {
            state.activeRawBuffer = await engine.loadSampleBuffer(s.filename);
            state.activeRawPeaks = engine.computePeaksFromBuffer(state.activeRawBuffer, 140);
            drawMoldCanvas();
            renderSampleList($('sample-search').value);
            await engine.playInstrument(inst, { rawBuffer: state.activeRawBuffer });
            toast(`Picked: ${s.name}`);
          } catch (err) {
            toast('Could not decode audio');
          }
        });
        list.appendChild(btn);
      });
  }

  function renderRoles() {
    const inst = getInst(state.activeInstId);
    const grid = $('role-grid');
    grid.innerHTML = '';
    Object.values(ROLES).forEach((role) => {
      const btn = document.createElement('button');
      btn.className = 'fdj-role-btn' + (inst.role === role.id ? ' is-active' : '');
      btn.innerHTML = `
        <div class="fdj-role-top" style="color:${role.color}">${role.icon} ${role.label}</div>
        <div class="fdj-role-desc">${role.desc}</div>
      `;
      btn.addEventListener('click', async () => {
        inst.role = role.id;
        inst.params = clone(role.defaults);
        syncMoldSliders();
        renderRoles();
        renderMoldBank();
        renderTracksPalette();
        drawWetnessDial();
        drawMoldCanvas();
        await engine.playInstrument(inst, { rawBuffer: state.activeRawBuffer || undefined });
        toast(`Molded as ${role.label}`);
      });
      grid.appendChild(btn);
    });
  }

  function renderMoldBank() {
    const grid = $('mold-bank-grid');
    grid.innerHTML = '';
    state.instruments.forEach((inst) => {
      const role = ROLES[inst.role] || ROLES.kick;
      const wet = getWetnessInfo(inst.params.wetness || 0);
      const pad = document.createElement('button');
      pad.className = 'fdj-pad' + (inst.id === state.activeInstId ? ' is-selected' : '');
      pad.style.borderLeft = `4px solid ${role.color}`;
      pad.innerHTML = `
        <span class="fdj-pad-role" style="color:${role.color}">${role.icon} ${role.short}</span>
        <span class="fdj-pad-name">${inst.name}</span>
        <span class="fdj-pad-wet">Wet: ${Math.round((inst.params.wetness || 0) * 100)}% (${wet.badge})</span>
      `;
      pad.addEventListener('click', async () => {
        await selectActiveInstrument(inst.id, true);
      });
      grid.appendChild(pad);
    });
  }

  function renderMiniKeys() {
    const wrap = $('mold-mini-keys');
    wrap.innerHTML = '';
    const notes = [
      { label: 'C', semi: 0 }, { label: 'D', semi: 2 }, { label: 'E', semi: 4 },
      { label: 'F', semi: 5 }, { label: 'G', semi: 7 }, { label: 'A', semi: 9 },
      { label: 'B', semi: 11 }, { label: 'C+', semi: 12 },
    ];
    notes.forEach((n) => {
      const b = document.createElement('button');
      b.className = 'fdj-key-btn';
      b.textContent = n.label;
      b.addEventListener('pointerdown', async () => {
        const inst = getInst(state.activeInstId);
        await engine.playInstrument(inst, { semitoneOffset: n.semi, rawBuffer: state.activeRawBuffer || undefined });
      });
      wrap.appendChild(b);
    });
  }

  async function selectActiveInstrument(id, playIt = true) {
    state.activeInstId = id;
    const inst = getInst(id);
    $('mold-current-name').textContent = inst.name;
    $('input-inst-name').value = inst.name;
    syncMoldSliders();
    renderMoldBank();
    renderRoles();
    renderSampleList($('sample-search').value);
    drawWetnessDial();
    try {
      state.activeRawBuffer = await engine.loadSampleBuffer(inst.sampleFilename);
      state.activeRawPeaks = engine.computePeaksFromBuffer(state.activeRawBuffer, 140);
      drawMoldCanvas();
      if (playIt) await engine.playInstrument(inst, { rawBuffer: state.activeRawBuffer });
    } catch (_) {}
  }

  function syncMoldSliders() {
    const p = getInst(state.activeInstId).params;
    $('input-inst-name').value = getInst(state.activeInstId).name;
    $('mold-current-name').textContent = getInst(state.activeInstId).name;
    $('rng-pitch').value = p.pitch ?? 0;
    $('val-pitch').textContent = `${p.pitch >= 0 ? '+' : ''}${p.pitch ?? 0} st`;
    $('rng-decay').value = p.decay ?? 0.25;
    $('val-decay').textContent = `${Number(p.decay ?? 0.25).toFixed(2)} s`;
    $('rng-stretch').value = p.stretch ?? 1.0;
    $('val-stretch').textContent = `${Math.round((p.stretch ?? 1.0) * 100)}%`;
    $('rng-squeeze').value = p.squeeze ?? 0.3;
    $('val-squeeze').textContent = `${Math.round((p.squeeze ?? 0.3) * 100)}%`;
    $('rng-osc').value = p.oscillations ?? 0.5;
    $('val-osc').textContent = `${Math.round((p.oscillations ?? 0.5) * 100)}%`;
    $('rng-body').value = p.bodyBoost ?? 0.25;
    $('val-body').textContent = `${Math.round((p.bodyBoost ?? 0.25) * 100)}%`;
    $('rng-crackle').value = p.crackle ?? 0.1;
    $('val-crackle').textContent = `${Math.round((p.crackle ?? 0.1) * 100)}%`;
    $('rng-filter').value = p.filterFreq ?? 800;
    $('val-filter').textContent = `${Math.round(p.filterFreq ?? 800)} Hz`;
    $('rng-drive').value = p.drive ?? 0.3;
    $('val-drive').textContent = `${Math.round((p.drive ?? 0.3) * 100)}%`;
    $('rng-reverb').value = p.reverb ?? 0.2;
    $('val-reverb').textContent = `${Math.round((p.reverb ?? 0.2) * 100)}%`;
    $('rng-delay').value = p.delay ?? 0;
    $('val-delay').textContent = `${Math.round((p.delay ?? 0) * 100)}%`;
  }

  function bindMoldControls() {
    document.querySelectorAll('.fdj-mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.moldMode = btn.dataset.moldMode;
        document.querySelectorAll('.fdj-mode-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
        drawMoldCanvas();
      });
    });

    $('btn-mold-preview').addEventListener('click', async () => {
      const inst = getInst(state.activeInstId);
      await engine.playInstrument(inst, { solo: true, rawBuffer: state.activeRawBuffer || undefined });
    });

    $('btn-audition-raw').addEventListener('click', async () => {
      const inst = getInst(state.activeInstId);
      const ctx = engine.ensureContext();
      const buf = state.activeRawBuffer || (await engine.loadSampleBuffer(inst.sampleFilename));
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = 0.95;
      src.connect(g);
      g.connect(engine.compressor);
      src.start();
      src.onended = () => { try { src.disconnect(); g.disconnect(); } catch (_) {} };
      toast(`Raw: ${inst.sampleName}`);
    });

    $('btn-audition-target').addEventListener('click', () => {
      const inst = getInst(state.activeInstId);
      const role = ROLES[inst.role] || ROLES.kick;
      engine.playTargetInstrument(role.id);
      toast(`Target: Real ${role.label}`);
    });

    $('btn-toggle-template').addEventListener('click', (e) => {
      state.showTemplate = !state.showTemplate;
      e.currentTarget.classList.toggle('is-active', state.showTemplate);
      drawMoldCanvas();
    });

    $('btn-morph-demo').addEventListener('click', runMorphDemo);

    $('btn-stretch-pull').addEventListener('click', async () => {
      const inst = getInst(state.activeInstId);
      inst.params.stretch = Math.min(2.1, (inst.params.stretch ?? 1.0) + 0.25);
      inst.params.squeeze = Math.max(0, (inst.params.squeeze ?? 0.3) - 0.14);
      inst.params.trimEnd = Math.min(1, (inst.params.trimEnd ?? 0.6) + 0.14);
      inst.params.decay = Math.min(2.0, (inst.params.decay ?? 0.3) * 1.25);
      syncMoldSliders();
      drawMoldCanvas();
      persist();
      await engine.playInstrument(inst, { solo: true, rawBuffer: state.activeRawBuffer || undefined });
      toast(`Stretched! (${Math.round(inst.params.stretch * 100)}%)`);
    });

    $('btn-squeeze-tight').addEventListener('click', async () => {
      const inst = getInst(state.activeInstId);
      inst.params.squeeze = Math.min(1, (inst.params.squeeze ?? 0.3) + 0.22);
      const span = (inst.params.trimEnd ?? 1) - (inst.params.trimStart ?? 0);
      if (span > 0.28) inst.params.trimEnd = Math.max((inst.params.trimStart ?? 0) + 0.22, (inst.params.trimEnd ?? 1) - 0.14);
      inst.params.decay = Math.max(0.08, (inst.params.decay ?? 0.3) * 0.78);
      syncMoldSliders();
      drawMoldCanvas();
      persist();
      await engine.playInstrument(inst, { solo: true, rawBuffer: state.activeRawBuffer || undefined });
      toast(`Squeezed tight! (${Math.round(inst.params.squeeze * 100)}%)`);
    });

    $('btn-keep-osc').addEventListener('click', async (e) => {
      const inst = getInst(state.activeInstId);
      const next = (inst.params.oscillations ?? 0.5) > 0.72 ? 0.28 : 0.90;
      inst.params.oscillations = next;
      e.currentTarget.classList.toggle('is-on-toggle', next > 0.72);
      syncMoldSliders();
      drawMoldCanvas();
      persist();
      await engine.playInstrument(inst, { solo: true, rawBuffer: state.activeRawBuffer || undefined });
      toast(next > 0.72 ? 'Oscillations boosted!' : 'Oscillations smoothed');
    });

    $('btn-autofit-tpl').addEventListener('click', async () => {
      const inst = getInst(state.activeInstId);
      const role = ROLES[inst.role] || ROLES.kick;
      inst.params.envelope = clone(role.targetCurve);
      inst.params.pitchCurve = clone(role.targetPitch);
      inst.params.trimStart = role.defaults.trimStart;
      inst.params.trimEnd = role.defaults.trimEnd;
      inst.params.decay = role.defaults.decay;
      inst.params.squeeze = role.defaults.squeeze;
      inst.params.oscillations = role.defaults.oscillations;
      syncMoldSliders();
      drawMoldCanvas();
      persist();
      await engine.playInstrument(inst, { solo: true, rawBuffer: state.activeRawBuffer || undefined });
      toast(`Auto-fit to ${role.label} template!`);
    });

    const sliderMap = [
      ['rng-pitch', 'pitch', 'val-pitch', (v) => `${v >= 0 ? '+' : ''}${Math.round(v)} st`],
      ['rng-decay', 'decay', 'val-decay', (v) => `${Number(v).toFixed(2)} s`],
      ['rng-stretch', 'stretch', 'val-stretch', (v) => `${Math.round(v * 100)}%`],
      ['rng-squeeze', 'squeeze', 'val-squeeze', (v) => `${Math.round(v * 100)}%`],
      ['rng-osc', 'oscillations', 'val-osc', (v) => `${Math.round(v * 100)}%`],
      ['rng-body', 'bodyBoost', 'val-body', (v) => `${Math.round(v * 100)}%`],
      ['rng-crackle', 'crackle', 'val-crackle', (v) => `${Math.round(v * 100)}%`],
      ['rng-filter', 'filterFreq', 'val-filter', (v) => `${Math.round(v)} Hz`],
      ['rng-drive', 'drive', 'val-drive', (v) => `${Math.round(v * 100)}%`],
      ['rng-reverb', 'reverb', 'val-reverb', (v) => `${Math.round(v * 100)}%`],
      ['rng-delay', 'delay', 'val-delay', (v) => `${Math.round(v * 100)}%`],
    ];
    sliderMap.forEach(([id, key, valId, fmt]) => {
      $(id).addEventListener('input', (e) => {
        const inst = getInst(state.activeInstId);
        const val = Number(e.target.value);
        inst.params[key] = val;
        $(valId).textContent = fmt(val);
        drawMoldCanvas();
        persist();
      });
    });

    $('input-inst-name').addEventListener('input', (e) => {
      const inst = getInst(state.activeInstId);
      inst.name = e.target.value || 'Custom Toot';
      $('mold-current-name').textContent = inst.name;
      renderMoldBank();
      renderTracksPalette();
      renderMatrix();
      persist();
    });

    $('btn-update-instrument').addEventListener('click', () => {
      persist();
      renderMoldBank();
      renderTracksPalette();
      renderMatrix();
      toast('Saved instrument changes');
    });

    $('btn-save-instrument').addEventListener('click', async () => {
      const base = getInst(state.activeInstId);
      const copy = clone(base);
      copy.id = 'inst_' + Date.now();
      copy.name = base.name + ' Mod';
      state.instruments.push(copy);
      persist();
      await selectActiveInstrument(copy.id, true);
      renderTracksPalette();
      toast(`Created "${copy.name}"`);
    });
  }

  async function runMorphDemo() {
    if (state.morphActive) return;
    state.morphActive = true;
    const btn = $('btn-morph-demo');
    const statusEl = $('morph-status-line');
    const inst = getInst(state.activeInstId);
    const role = ROLES[inst.role] || ROLES.kick;
    btn.disabled = true;

    const steps = [
      { t: 0.00, label: 'Step 1/5 — 0% RAW FART (no edits)' },
      { t: 0.25, label: 'Step 2/5 — 25% Trimmed into window' },
      { t: 0.50, label: 'Step 3/5 — 50% Shaped + Filter Sweep' },
      { t: 0.75, label: 'Step 4/5 — 75% Pitch Slam + Squeezed' },
      { t: 1.00, label: `Step 5/5 — 100% ${role.label.toUpperCase()}!` },
    ];

    try {
      const rawBuf = state.activeRawBuffer || (await engine.loadSampleBuffer(inst.sampleFilename));
      for (let i = 0; i < steps.length; i++) {
        const st = steps[i];
        const prevT = i === 0 ? 0 : steps[i - 1].t;
        const morphed = interpolateParams(inst.params, st.t);
        state.morphStepLabel = `${Math.round(st.t * 100)}% → ${role.short}`;
        const trimPct = Math.round(((morphed.trimEnd ?? 1) - (morphed.trimStart ?? 0)) * 100);
        const pitchVal = Math.round(morphed.pitch || 0);
        const filtVal = Math.round(morphed.filterFreq || 4800);
        statusEl.textContent = `${st.label}  |  Length: ${trimPct}%  •  Pitch: ${pitchVal >= 0 ? '+' : ''}${pitchVal} st  •  Filter: ${filtVal} Hz`;

        // Smooth visual transition into this step (260 ms)
        const transStart = performance.now();
        while (performance.now() - transStart < 260) {
          const u = (performance.now() - transStart) / 260;
          const curT = prevT + (st.t - prevT) * u;
          state.morphProgress = curT;
          state.morphOverrideParams = interpolateParams(inst.params, curT);
          state.morphPlayhead = -1;
          drawMoldCanvas();
          await new Promise((r) => requestAnimationFrame(r));
        }

        // Play the step audibly & animate a live playhead sweeping across the wave!
        state.morphProgress = st.t;
        state.morphOverrideParams = morphed;
        engine.playInstrument(inst, { solo: true, rawBuffer: rawBuf, paramsOverride: morphed });
        const playDurMs = Math.max(260, Math.min(720, Math.round((morphed.decay || 0.35) * 1000)));
        const playStart = performance.now();
        while (performance.now() - playStart < playDurMs) {
          state.morphPlayhead = Math.min(1, (performance.now() - playStart) / playDurMs);
          drawMoldCanvas();
          await new Promise((r) => requestAnimationFrame(r));
        }
        state.morphPlayhead = -1;
        await new Promise((res) => setTimeout(res, 180));
      }
      // Finish with a crisp hit of the real target instrument for comparison!
      statusEl.textContent = `Compare: That was your fart as a ${role.label}! Playing real ${role.label} target...`;
      engine.playTargetInstrument(role.id);
      await new Promise((res) => setTimeout(res, 600));
    } finally {
      state.morphOverrideParams = null;
      state.morphStepLabel = null;
      state.morphProgress = 0;
      state.morphPlayhead = -1;
      state.morphActive = false;
      btn.disabled = false;
      statusEl.innerHTML = 'Drag the <b>green S/E bars</b> to trim • Drag the <b>5 round nodes</b> into the white <b>target instrument</b> shape';
      drawMoldCanvas();
    }
  }

  /* ================================================================
     INTERACTIVE FINGER-TOUCH WAVEFORM MOLD CANVAS
  ================================================================ */
  function drawMoldCanvas() {
    const canvas = $('canvas-mold');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const midY = h / 2;
    const inst = getInst(state.activeInstId);
    const p = state.morphOverrideParams || inst.params;
    const role = ROLES[inst.role] || ROLES.kick;

    // Update Template Match % badge
    const match = computeTemplateMatch(p, inst.role);
    const badge = $('mold-match-badge');
    if (badge) {
      badge.textContent = `Template Match: ${match}%`;
      badge.style.color = match >= 80 ? '#22C55E' : match >= 55 ? '#FACC15' : '#FB7185';
    }

    ctx.clearRect(0, 0, w, h);

    // Subtle studio grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 8; i++) {
      const x = (w / 8) * i;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(0, midY); ctx.lineTo(w, midY); ctx.stroke();

    // 1. REAL TARGET INSTRUMENT SILHOUETTE (White waveform behind your fart so you can drag fart into its shape!)
    const tx0 = (p.trimStart || 0) * w;
    const tx1 = (p.trimEnd != null ? p.trimEnd : 1) * w;
    const spanW = Math.max(18, tx1 - tx0);

    if (state.showTemplate) {
      const tgtPeaks = engine.getTargetInstrumentPeaks(inst.role, 110);
      const tbw = spanW / tgtPeaks.length;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      for (let i = 0; i < tgtPeaks.length; i++) {
        const bh = Math.max(2, tgtPeaks[i] * (h * 0.41));
        ctx.fillRect(tx0 + i * tbw, midY - bh, Math.max(1.2, tbw - 1), bh * 2);
      }
    }

    // 2. Dynamically molded YOUR FART waveform inside trim window
    const molded = state.activeRawBuffer
      ? engine.computeMoldedPreviewPeaks(state.activeRawBuffer, p, 120)
      : null;

    if (molded) {
      const bw = spanW / molded.length;
      ctx.fillStyle = role.color;
      ctx.globalAlpha = 0.88;
      for (let i = 0; i < molded.length; i++) {
        const bh = Math.max(2, molded[i] * (h * 0.41));
        ctx.fillRect(tx0 + i * bw, midY - bh, Math.max(1.5, bw - 1.1), bh * 2);
      }
      ctx.globalAlpha = 1;
    }

    // 2b. Clear top legend so user immediately knows what every color means
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fillRect(8, 6, 404, 22);
    ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(`⬜ Real ${role.label} Shape`, 16, 20);
    ctx.fillStyle = role.color;
    ctx.fillText(`■ Your Fart Wave`, 148, 20);
    ctx.fillStyle = '#FACC15';
    ctx.fillText(`● Drag Dots to Mold`, 262, 20);

    // 2c. Dashed target outline curve
    if (state.showTemplate && role.targetCurve) {
      const tCur = state.moldMode === 'envelope' ? role.targetCurve : role.targetPitch;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      tCur.forEach((v, i) => {
        const nx = tx0 + (i / (tCur.length - 1)) * spanW;
        const ny = state.moldMode === 'envelope'
          ? h - 22 - clamp01(v) * (h - 54)
          : midY - Math.max(-1, Math.min(1, v)) * (h * 0.36);
        if (i === 0) ctx.moveTo(nx, ny); else ctx.lineTo(nx, ny);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Live playhead during Morph Demo
    if (state.morphPlayhead >= 0) {
      const px = tx0 + state.morphPlayhead * spanW;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(px, 28); ctx.lineTo(px, h - 18); ctx.stroke();
    }

    // Shade trimmed-out regions
    ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
    ctx.fillRect(0, 0, tx0, h);
    ctx.fillRect(tx1, 0, w - tx1, h);

    // Trim handles
    [tx0, tx1].forEach((tx, idx) => {
      ctx.strokeStyle = '#22C55E';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(tx, 0); ctx.lineTo(tx, h); ctx.stroke();
      ctx.fillStyle = '#22C55E';
      const capX = idx === 0 ? tx : tx - 16;
      ctx.fillRect(capX, 6, 16, 24);
      ctx.fillStyle = '#052E16';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(idx === 0 ? 'S' : 'E', capX + 4, 22);
    });

    // 3. Draggable 5-point Curve (Shape Envelope or Pitch Bend)
    const isEnv = state.moldMode === 'envelope';
    const curve = isEnv ? (p.envelope || [1, 0.7, 0.4, 0.15, 0]) : (p.pitchCurve || [0, 0, 0, 0, 0]);
    const color = isEnv ? '#FACC15' : '#60A5FA';

    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    curve.forEach((v, i) => {
      const nx = tx0 + (i / (curve.length - 1)) * Math.max(12, tx1 - tx0);
      const ny = isEnv
        ? h - 22 - clamp01(v) * (h - 44)
        : midY - Math.max(-1, Math.min(1, v)) * (h * 0.38);
      if (i === 0) ctx.moveTo(nx, ny); else ctx.lineTo(nx, ny);
    });
    ctx.stroke();

    curve.forEach((v, i) => {
      const nx = tx0 + (i / (curve.length - 1)) * Math.max(12, tx1 - tx0);
      const ny = isEnv
        ? h - 22 - clamp01(v) * (h - 44)
        : midY - Math.max(-1, Math.min(1, v)) * (h * 0.38);
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(nx, ny, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });

    ctx.fillStyle = color;
    ctx.font = '700 12px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(isEnv ? 'VOLUME SHAPE CURVE (drag dots into dashed template)' : 'PITCH BEND CURVE (drag dots into dashed template)', 14, h - 8);

    // Live morph animation step pill overlay
    if (state.morphStepLabel) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2;
      ctx.fillRect(w - 190, 10, 178, 30);
      ctx.strokeRect(w - 190, 10, 178, 30);
      ctx.fillStyle = '#FACC15';
      ctx.font = '800 13px Plus Jakarta Sans, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.morphStepLabel, w - 101, 30);
      ctx.textAlign = 'left';
    }
  }

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function bindMoldCanvas() {
    const canvas = $('canvas-mold');
    let drag = null; // { type: 'trimStart'|'trimEnd'|'node', idx }

    function getPos(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * canvas.width,
        y: ((e.clientY - rect.top) / rect.height) * canvas.height,
      };
    }

    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      const pos = getPos(e);
      const inst = getInst(state.activeInstId);
      const p = inst.params;
      const w = canvas.width;
      const h = canvas.height;
      const tx0 = (p.trimStart || 0) * w;
      const tx1 = (p.trimEnd != null ? p.trimEnd : 1) * w;
      const isEnv = state.moldMode === 'envelope';
      const curve = isEnv ? (p.envelope || (p.envelope = [1, 0.7, 0.4, 0.15, 0])) : (p.pitchCurve || (p.pitchCurve = [0, 0, 0, 0, 0]));

      // Check curve nodes first
      for (let i = 0; i < curve.length; i++) {
        const nx = tx0 + (i / (curve.length - 1)) * Math.max(12, tx1 - tx0);
        const ny = isEnv ? h - 22 - clamp01(curve[i]) * (h - 44) : h / 2 - curve[i] * (h * 0.38);
        if (Math.hypot(pos.x - nx, pos.y - ny) < 26) {
          drag = { type: 'node', idx: i };
          return;
        }
      }

      if (Math.abs(pos.x - tx0) < 26) { drag = { type: 'trimStart' }; return; }
      if (Math.abs(pos.x - tx1) < 26) { drag = { type: 'trimEnd' }; return; }

      // Otherwise grab closest node smoothly for easy finger sculpting
      let best = 0, bestD = Infinity;
      for (let i = 0; i < curve.length; i++) {
        const nx = tx0 + (i / (curve.length - 1)) * Math.max(12, tx1 - tx0);
        const d = Math.abs(pos.x - nx);
        if (d < bestD) { bestD = d; best = i; }
      }
      drag = { type: 'node', idx: best };
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const pos = getPos(e);
      const inst = getInst(state.activeInstId);
      const p = inst.params;
      const w = canvas.width;
      const h = canvas.height;
      if (drag.type === 'trimStart') {
        p.trimStart = Math.max(0, Math.min((p.trimEnd || 1) - 0.1, pos.x / w));
      } else if (drag.type === 'trimEnd') {
        p.trimEnd = Math.min(1, Math.max((p.trimStart || 0) + 0.1, pos.x / w));
      } else if (drag.type === 'node') {
        if (state.moldMode === 'envelope') {
          p.envelope[drag.idx] = clamp01((h - 22 - pos.y) / (h - 44));
        } else {
          p.pitchCurve[drag.idx] = Math.max(-1, Math.min(1, (h / 2 - pos.y) / (h * 0.38)));
        }
      }
      drawMoldCanvas();
    });

    const endDrag = async () => {
      if (!drag) return;
      drag = null;
      persist();
      await engine.playInstrument(getInst(state.activeInstId), { solo: true, rawBuffer: state.activeRawBuffer || undefined });
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
  }

  /* ================================================================
     ACOUSTIC WETNESS DIAL
  ================================================================ */
  function drawWetnessDial() {
    const canvas = $('canvas-wetness-dial');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const cx = w / 2, cy = h / 2, r = w * 0.38;
    const inst = getInst(state.activeInstId);
    const val = clamp01(inst.params.wetness || 0);
    const info = getWetnessInfo(val);

    ctx.clearRect(0, 0, w, h);

    // Track arc
    const startA = Math.PI * 0.75;
    const endA = Math.PI * 2.25;
    ctx.strokeStyle = '#1F2937';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r, startA, endA); ctx.stroke();

    // Active arc
    const valA = startA + val * (endA - startA);
    ctx.strokeStyle = info.color;
    ctx.beginPath(); ctx.arc(cx, cy, r, startA, valA); ctx.stroke();

    // Inner dial cap
    ctx.fillStyle = '#172033';
    ctx.beginPath(); ctx.arc(cx, cy, r - 12, 0, Math.PI * 2); ctx.fill();

    // Indicator pointer
    const px = cx + Math.cos(valA) * (r - 18);
    const py = cy + Math.sin(valA) * (r - 18);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = info.color;
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💧', cx, cy + 1);

    $('wetness-pct').textContent = `${Math.round(val * 100)}%`;
    $('wetness-pct').style.color = info.color;
    $('wetness-badge').textContent = info.label;
    $('wetness-badge').style.color = info.color;
  }

  function bindWetnessDial() {
    const canvas = $('canvas-wetness-dial');
    let active = false, startY = 0, startVal = 0;

    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      active = true;
      startY = e.clientY;
      startVal = clamp01(getInst(state.activeInstId).params.wetness || 0);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!active) return;
      const dy = startY - e.clientY;
      const next = clamp01(startVal + dy / 110);
      getInst(state.activeInstId).params.wetness = next;
      drawWetnessDial();
      drawMoldCanvas();
    });
    const end = async () => {
      if (!active) return;
      active = false;
      persist();
      renderMoldBank();
      await engine.playInstrument(getInst(state.activeInstId), { solo: true, rawBuffer: state.activeRawBuffer || undefined });
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }

  /* ================================================================
     TAB 2: TRACKS / BEAT MATRIX (GARAGEBAND-STYLE)
  ================================================================ */
  function bindTracksUI() {
    $('select-track').addEventListener('change', (e) => {
      state.activeTrackId = e.target.value;
      syncTrackHeader();
      renderMatrix();
    });
    $('btn-bpm-down').addEventListener('click', () => {
      const trk = getTrack(state.activeTrackId);
      trk.bpm = Math.max(70, (trk.bpm || 118) - 2);
      $('rng-bpm').value = trk.bpm;
      $('val-bpm').textContent = trk.bpm;
      persist();
      if (state.seqPlaying) { stopSeq(); startSeq(); }
    });
    $('btn-bpm-up').addEventListener('click', () => {
      const trk = getTrack(state.activeTrackId);
      trk.bpm = Math.min(165, (trk.bpm || 118) + 2);
      $('rng-bpm').value = trk.bpm;
      $('val-bpm').textContent = trk.bpm;
      persist();
      if (state.seqPlaying) { stopSeq(); startSeq(); }
    });
    $('btn-toggle-sound-drawer').addEventListener('click', () => {
      $('tracks-sound-drawer').classList.toggle('hidden');
      $('tracks-menu-drawer').classList.add('hidden');
    });
    $('btn-toggle-track-menu').addEventListener('click', () => {
      $('tracks-menu-drawer').classList.toggle('hidden');
      $('tracks-sound-drawer').classList.add('hidden');
    });
    document.querySelectorAll('.fdj-page-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.seqPage = Number(btn.dataset.page) || 0;
        document.querySelectorAll('.fdj-page-btn').forEach((b) => b.classList.toggle('is-active', Number(b.dataset.page) === state.seqPage));
        renderMatrix();
      });
    });

    $('btn-seq-play').addEventListener('click', toggleSeqPlay);
    $('rng-bpm').addEventListener('input', (e) => {
      const trk = getTrack(state.activeTrackId);
      trk.bpm = Number(e.target.value);
      $('val-bpm').textContent = trk.bpm;
      persist();
      if (state.seqPlaying) { stopSeq(); startSeq(); }
    });
    $('rng-swing').addEventListener('input', (e) => {
      const trk = getTrack(state.activeTrackId);
      trk.swing = Number(e.target.value);
      $('val-swing').textContent = `${Math.round(trk.swing * 100)}%`;
      persist();
    });
    document.querySelectorAll('.fdj-len-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const len = Number(btn.dataset.len);
        const trk = getTrack(state.activeTrackId);
        trk.length = len;
        document.querySelectorAll('.fdj-len-btn').forEach((b) => b.classList.toggle('is-active', Number(b.dataset.len) === len));
        renderMatrix();
        persist();
      });
    });

    $('btn-track-new').addEventListener('click', () => {
      const id = 'trk_' + Date.now();
      const emptyPat = () => Array.from({ length: 16 }, () => ({ active: false, velocity: 0.95, semi: 0 }));
      state.tracks.push({
        id, name: `Custom Track ${state.tracks.length + 1}`, bpm: 116, swing: 0.08, length: 16, tag: 'CUSTOM', color: '#22C55E',
        lanes: [
          { instId: state.instruments[0].id, mute: false, steps: emptyPat() },
          { instId: state.instruments[1].id, mute: false, steps: emptyPat() },
          { instId: state.instruments[2].id, mute: false, steps: emptyPat() },
        ],
      });
      state.activeTrackId = id;
      persist();
      renderTracksSelect();
      renderDeckSelects();
      renderMatrix();
      toast('Created blank track');
    });

    $('btn-track-dup').addEventListener('click', () => {
      const copy = clone(getTrack(state.activeTrackId));
      copy.id = 'trk_' + Date.now();
      copy.name = copy.name + ' Copy';
      state.tracks.push(copy);
      state.activeTrackId = copy.id;
      persist();
      renderTracksSelect();
      renderDeckSelects();
      renderMatrix();
      toast(`Duplicated "${copy.name}"`);
    });

    $('btn-track-clear').addEventListener('click', () => {
      const trk = getTrack(state.activeTrackId);
      trk.lanes.forEach((l) => l.steps.forEach((s) => { s.active = false; }));
      renderMatrix();
      persist();
      toast('Cleared track steps');
    });

    $('btn-send-deck-a').addEventListener('click', () => sendTrackToDeck('A'));
    $('btn-send-deck-b').addEventListener('click', () => sendTrackToDeck('B'));
    $('btn-add-raw-lane').addEventListener('click', addRawFartToTrack);

    // Drag & drop target on matrix
    const matrix = $('seq-matrix');
    matrix.addEventListener('dragover', (e) => { e.preventDefault(); matrix.classList.add('is-drag-over'); });
    matrix.addEventListener('dragleave', () => matrix.classList.remove('is-drag-over'));
    matrix.addEventListener('drop', (e) => {
      e.preventDefault();
      matrix.classList.remove('is-drag-over');
      const instId = e.dataTransfer.getData('text/plain');
      if (instId) addLaneToActiveTrack(instId);
    });
  }

  function renderRawTrackDropdown() {
    const sel = $('select-raw-track-sample');
    if (!sel) return;
    sel.innerHTML = '';
    state.manifest.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s.filename;
      opt.textContent = `${s.name} (${s.durationSec.toFixed(2)}s)`;
      sel.appendChild(opt);
    });
  }

  function addRawFartToTrack() {
    const sel = $('select-raw-track-sample');
    if (!sel || !sel.value) return;
    const sample = state.manifest.find((s) => s.filename === sel.value);
    if (!sample) return;
    const id = 'raw_' + Date.now();
    const rawInst = {
      id,
      name: `${sample.name} (RAW)`,
      role: 'bongo',
      sampleFilename: sample.filename,
      sampleName: sample.name,
      params: {
        trimStart: 0.0, trimEnd: 1.0,
        pitch: 0, pitchDrop: 0.0,
        attack: 0.005, decay: Math.min(2.0, Math.max(0.25, sample.durationSec)),
        filterType: 'allpass', filterFreq: 5000, filterQ: 0.7,
        wetness: 0.0, drive: 0.0, reverb: 0.05, delay: 0.0,
        bodyBoost: 0.0, crackle: 0.0, oscillations: 0.5, squeeze: 0.0,
        envelope: [1, 1, 1, 1, 0.85],
        pitchCurve: [0, 0, 0, 0, 0],
      },
    };
    state.instruments.push(rawInst);
    addLaneToActiveTrack(id);
    renderMoldBank();
    renderTracksPalette();
    toast(`Added RAW: ${sample.name}`);
  }

  function sendTrackToDeck(which) {
    state.decks[which].trackId = state.activeTrackId;
    renderDeckSelects();
    document.querySelector(`.fdj-tab[data-tab="dj"]`).click();
    toast(`Loaded onto Deck ${which}`);
  }

  function addLaneToActiveTrack(instId) {
    const trk = getTrack(state.activeTrackId);
    trk.lanes.push({
      instId, mute: false,
      steps: Array.from({ length: 16 }, () => ({ active: false, velocity: 0.92, semi: 0 })),
    });
    persist();
    renderMatrix();
    const inst = getInst(instId);
    engine.playInstrument(inst);
    toast(`Added ${inst.name}`);
  }

  function renderTracksSelect() {
    const sel = $('select-track');
    sel.innerHTML = '';
    state.tracks.forEach((t) => {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = `${t.name} (${t.bpm} BPM)`;
      if (t.id === state.activeTrackId) opt.selected = true;
      sel.appendChild(opt);
    });
    syncTrackHeader();
  }

  function syncTrackHeader() {
    const trk = getTrack(state.activeTrackId);
    $('rng-bpm').value = trk.bpm;
    $('val-bpm').textContent = trk.bpm;
    $('rng-swing').value = trk.swing || 0;
    $('val-swing').textContent = `${Math.round((trk.swing || 0) * 100)}%`;
    document.querySelectorAll('.fdj-len-btn').forEach((b) => b.classList.toggle('is-active', Number(b.dataset.len) === (trk.length || 16)));
  }

  function renderTracksPalette() {
    const wrap = $('tracks-palette');
    wrap.innerHTML = '';
    state.instruments.forEach((inst) => {
      const role = ROLES[inst.role] || ROLES.kick;
      const chip = document.createElement('div');
      chip.className = 'fdj-chip';
      chip.draggable = true;
      chip.innerHTML = `<span class="fdj-chip-dot" style="background:${role.color}"></span><span>${role.icon} ${inst.name}</span><button class="fdj-chip-add" title="Add lane">+</button>`;
      chip.addEventListener('dragstart', (e) => e.dataTransfer.setData('text/plain', inst.id));
      chip.querySelector('.fdj-chip-add').addEventListener('click', () => addLaneToActiveTrack(inst.id));
      chip.addEventListener('click', (e) => {
        if (e.target.classList.contains('fdj-chip-add')) return;
        engine.playInstrument(inst);
      });
      wrap.appendChild(chip);
    });
  }

  function renderMatrix() {
    const trk = getTrack(state.activeTrackId);
    const len = trk.length || 16;
    const matrix = $('seq-matrix');
    matrix.innerHTML = '';

    trk.lanes.forEach((lane, laneIdx) => {
      const inst = getInst(lane.instId);
      const role = ROLES[inst.role] || ROLES.kick;
      const row = document.createElement('div');
      row.className = 'fdj-lane';

      const head = document.createElement('div');
      head.className = 'fdj-lane-head';
      head.style.borderLeft = `4px solid ${role.color}`;
      head.innerHTML = `
        <div class="fdj-lane-info" title="Tap to preview sound">
          <div class="fdj-lane-name">${inst.name}</div>
          <div class="fdj-lane-role" style="color:${role.color}">${role.short}</div>
        </div>
        <div class="fdj-lane-acts">
          <button class="fdj-mini-btn ${lane.mute ? 'is-muted' : ''}" data-act="mute" title="Mute">M</button>
          <button class="fdj-mini-btn" data-act="del" title="Remove lane">×</button>
        </div>
      `;
      head.querySelector('.fdj-lane-info').addEventListener('click', () => engine.playInstrument(inst));
      head.querySelector('[data-act="mute"]').addEventListener('click', () => { lane.mute = !lane.mute; renderMatrix(); persist(); });
      head.querySelector('[data-act="del"]').addEventListener('click', () => { trk.lanes.splice(laneIdx, 1); renderMatrix(); persist(); });

      const stepsWrap = document.createElement('div');
      stepsWrap.className = 'fdj-steps';
      stepsWrap.style.gridTemplateColumns = `repeat(${len}, minmax(26px, 1fr))`;

      for (let s = 0; s < len; s++) {
        const cell = lane.steps[s] || (lane.steps[s] = { active: false, velocity: 0.92, semi: 0 });
        const pageHidden = len > 10 && Math.floor(s / 8) !== state.seqPage;
        const btn = document.createElement('button');
        btn.className = 'fdj-step'
          + (s % 4 === 0 ? ' is-beat-start' : '')
          + (cell.active ? ' is-active' : '')
          + (cell.active && cell.velocity > 1.05 ? ' is-accent' : '')
          + (s === state.seqStep ? ' is-playhead' : '')
          + (pageHidden ? ' is-page-hidden' : '');
        btn.dataset.step = String(s);
        if (cell.active) btn.style.background = role.color;
        btn.addEventListener('click', () => {
          if (!cell.active) { cell.active = true; cell.velocity = 0.94; engine.playInstrument(inst, { semitoneOffset: cell.semi || 0 }); }
          else if (cell.velocity <= 1.05) { cell.velocity = 1.2; engine.playInstrument(inst, { velocity: 1.2, semitoneOffset: cell.semi || 0 }); }
          else { cell.active = false; }
          renderMatrix();
          persist();
        });
        stepsWrap.appendChild(btn);
      }

      row.appendChild(head);
      row.appendChild(stepsWrap);
      matrix.appendChild(row);
    });
  }

  function toggleSeqPlay() {
    if (state.seqPlaying) stopSeq(); else startSeq();
  }

  function startSeq() {
    engine.ensureContext();
    state.seqPlaying = true;
    state.seqStep = -1;
    $('btn-seq-play').textContent = '⏹ Stop';
    tickSeq();
  }

  function tickSeq() {
    if (!state.seqPlaying) return;
    const trk = getTrack(state.activeTrackId);
    const len = trk.length || 16;
    state.seqStep = (state.seqStep + 1) % len;
    const s = state.seqStep;

    document.querySelectorAll('#seq-matrix .fdj-step').forEach((el) => {
      el.classList.toggle('is-playhead', Number(el.dataset.step) === s);
    });

    trk.lanes.forEach((lane) => {
      if (lane.mute) return;
      const cell = lane.steps[s];
      if (cell && cell.active) {
        engine.playInstrument(getInst(lane.instId), {
          velocity: cell.velocity || 0.95,
          semitoneOffset: cell.semi || 0,
        });
      }
    });

    const stepMs = (60000 / Math.max(60, trk.bpm)) / 4;
    const swingOffset = (s % 2 === 1 ? -1 : 1) * (trk.swing || 0) * stepMs * 0.45;
    state.seqTimer = setTimeout(tickSeq, Math.max(45, stepMs + swingOffset));
  }

  function stopSeq() {
    state.seqPlaying = false;
    state.seqStep = -1;
    if (state.seqTimer) { clearTimeout(state.seqTimer); state.seqTimer = null; }
    $('btn-seq-play').textContent = '▶ Play';
    document.querySelectorAll('#seq-matrix .fdj-step.is-playhead').forEach((el) => el.classList.remove('is-playhead'));
  }

  /* ================================================================
     TAB 3: DUAL VINYL DJ BOOTH
  ================================================================ */
  function ensureDeckBuses() {
    if (!state.decks.A.bus) state.decks.A.bus = engine.createDeckBus();
    if (!state.decks.B.bus) state.decks.B.bus = engine.createDeckBus();
    applyCrossfader(state.xfader);
  }

  function applyCrossfader(val) {
    state.xfader = val;
    if (state.decks.A.bus && state.decks.B.bus) {
      // Equal-power crossfade
      state.decks.A.bus.xfader.gain.value = Math.cos(val * Math.PI * 0.5);
      state.decks.B.bus.xfader.gain.value = Math.sin(val * Math.PI * 0.5);
    }
    const label = val < 0.2 ? 'DECK A' : val > 0.8 ? 'DECK B' : 'CENTER';
    $('val-xfader').textContent = label;
  }

  function renderDeckSelects() {
    ['A', 'B'].forEach((w) => {
      const sel = $('select-deck-' + w.toLowerCase());
      sel.innerHTML = '';
      state.tracks.forEach((t) => {
        const opt = document.createElement('option');
        opt.value = t.id;
        opt.textContent = `${t.name}`;
        if (t.id === state.decks[w].trackId) opt.selected = true;
        sel.appendChild(opt);
      });
    });
  }

  function bindDJBooth() {
    ['A', 'B'].forEach((w) => {
      const lw = w.toLowerCase();
      $('select-deck-' + lw).addEventListener('change', (e) => {
        state.decks[w].trackId = e.target.value;
        state.decks[w].step = -1;
        drawVinyl(w);
      });
      $(`btn-deck-${lw}-play`).addEventListener('click', () => toggleDeck(w));
      $(`btn-deck-${lw}-cue`).addEventListener('click', () => {
        state.decks[w].step = -1;
        state.decks[w].angle = 0;
        drawVinyl(w);
        toast(`Deck ${w} cued`);
      });
      $(`rng-deck-${lw}-tempo`).addEventListener('input', (e) => {
        const v = Number(e.target.value);
        state.decks[w].tempo = v;
        $(`val-deck-${lw}-tempo`).textContent = `${Math.round(v * 100)}%`;
      });
      $(`rng-deck-${lw}-filter`).addEventListener('input', (e) => {
        ensureDeckBuses();
        const v = Number(e.target.value); // -1 (LPF) .. 0 (OPEN) .. +1 (HPF)
        state.decks[w].filterPos = v;
        const f = state.decks[w].bus.filter;
        if (Math.abs(v) < 0.06) {
          f.type = 'lowpass';
          f.frequency.value = 16000;
          f.Q.value = 0.7;
          $(`val-deck-${lw}-filter`).textContent = 'OPEN';
        } else if (v < 0) {
          f.type = 'lowpass';
          const hz = Math.round(180 + Math.pow(1 + v, 2.2) * 8500);
          f.frequency.value = hz;
          f.Q.value = 2.4;
          $(`val-deck-${lw}-filter`).textContent = `LP ${hz} Hz`;
        } else {
          f.type = 'highpass';
          const hz = Math.round(120 + Math.pow(v, 2.0) * 3200);
          f.frequency.value = hz;
          f.Q.value = 2.2;
          $(`val-deck-${lw}-filter`).textContent = `HP ${hz} Hz`;
        }
      });
      ['low', 'mid', 'high'].forEach((band) => {
        $(`rng-deck-${lw}-${band}`).addEventListener('input', (e) => {
          ensureDeckBuses();
          state.decks[w].bus[band].gain.value = Number(e.target.value);
        });
      });

      bindVinylScratch(w);
    });

    $('rng-xfader').addEventListener('input', (e) => applyCrossfader(Number(e.target.value)));

    // Live DJ drop buttons
    document.querySelectorAll('[data-drop]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        ensureDeckBuses();
        const kind = btn.dataset.drop;
        if (kind === 'airhorn') {
          const horn = state.instruments.find((i) => i.role === 'lead') || state.instruments[0];
          for (let i = 0; i < 3; i++) {
            setTimeout(() => engine.playInstrument(horn, { semitoneOffset: 5, wetBoost: 0.2, reverbSend: 0.45 }), i * 130);
          }
        } else if (kind === 'splash') {
          const bongo = state.instruments.find((i) => i.role === 'bongo') || state.instruments[0];
          engine.playInstrument(bongo, { wetBoost: 0.65, reverbSend: 0.6, delaySend: 0.45 });
        } else if (kind === 'riser') {
          const fx = state.instruments.find((i) => i.role === 'riser') || state.instruments[state.instruments.length - 1];
          engine.playInstrument(fx, { wetBoost: 0.35, reverbSend: 0.6 });
        } else if (kind === 'slap') {
          const clap = state.instruments.find((i) => i.role === 'clap') || state.instruments[1];
          engine.playInstrument(clap, { wetBoost: 0.4, velocity: 1.25, reverbSend: 0.55 });
        }
      });
    });

    // Record / Download / Email Mix
    $('btn-dj-record').addEventListener('click', async () => {
      const btn = $('btn-dj-record');
      if (!engine.isRecording) {
        try {
          engine.startRecording();
          btn.textContent = '⏹ Stop Recording';
          btn.classList.add('is-recording');
          $('rec-status').textContent = 'Recording live master mix... Play decks & drop FX!';
        } catch (err) {
          toast('Recorder unavailable');
        }
      } else {
        const res = await engine.stopRecording();
        btn.textContent = '● Record Live Mix';
        btn.classList.remove('is-recording');
        if (res && res.blob.size > 0) {
          $('btn-dj-download').disabled = false;
          $('btn-dj-email').disabled = false;
          $('rec-status').textContent = `Mix captured (${Math.round(res.sizeBytes / 1024)} KB). Ready to download or email!`;
          toast('Mix saved!');
        }
      }
    });

    $('btn-dj-download').addEventListener('click', downloadMix);
    $('btn-dj-email').addEventListener('click', emailMix);
  }

  function downloadMix() {
    if (!engine.lastMixUrl) return;
    const ext = (engine.lastMixBlob.type || '').includes('mp4') ? 'm4a' : 'webm';
    const a = document.createElement('a');
    a.href = engine.lastMixUrl;
    a.download = `FartDJ-Mix-${Date.now()}.${ext}`;
    a.click();
    toast('Downloaded mix file');
  }

  async function emailMix() {
    if (!engine.lastMixBlob) return;
    const deckA = getTrack(state.decks.A.trackId).name;
    const deckB = getTrack(state.decks.B.trackId).name;
    const ext = (engine.lastMixBlob.type || '').includes('mp4') ? 'm4a' : 'webm';
    const fileName = `FartDJ-Mix.${ext}`;
    const file = new File([engine.lastMixBlob], fileName, { type: engine.lastMixBlob.type });

    // Mobile / modern browsers: Share sheet attaches the actual audio file directly!
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: 'My FartDJ Mix',
          text: `Check out my FartDJ mix blending "${deckA}" + "${deckB}"!`,
          files: [file],
        });
        toast('Shared mix!');
        return;
      } catch (_) {}
    }

    // Desktop fallback: download audio file + open pre-filled email draft to attach it
    downloadMix();
    const subject = encodeURIComponent(`My FartDJ Mix: ${deckA} x ${deckB}`);
    const body = encodeURIComponent(
      `Hey!\n\nHere is my latest FartDJ mix blending:\n• Deck A: ${deckA}\n• Deck B: ${deckB}\n\n(I just downloaded "${fileName}" — attach it to this email and crank the speakers!)\n\n— Mixed in FartDJ Studio`
    );
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
    toast('Opened email draft + downloaded mix');
  }

  function toggleDeck(w) {
    ensureDeckBuses();
    const d = state.decks[w];
    const btn = $(`btn-deck-${w.toLowerCase()}-play`);
    if (d.playing) {
      d.playing = false;
      if (d.timer) { clearTimeout(d.timer); d.timer = null; }
      btn.textContent = `▶ Play ${w}`;
    } else {
      d.playing = true;
      btn.textContent = `⏹ Stop ${w}`;
      tickDeck(w);
    }
  }

  function tickDeck(w) {
    const d = state.decks[w];
    if (!d.playing) return;
    const trk = getTrack(d.trackId);
    const len = trk.length || 16;
    d.step = (d.step + 1) % len;
    const s = d.step;

    trk.lanes.forEach((lane) => {
      if (lane.mute) return;
      const cell = lane.steps[s];
      if (cell && cell.active) {
        engine.playInstrument(getInst(lane.instId), {
          velocity: cell.velocity || 0.95,
          semitoneOffset: cell.semi || 0,
          destNode: d.bus.input,
        });
      }
    });

    const stepMs = (60000 / Math.max(60, trk.bpm * d.tempo)) / 4;
    d.timer = setTimeout(() => tickDeck(w), Math.max(40, stepMs));
  }

  function drawVinyl(w) {
    const canvas = $('canvas-vinyl-' + w.toLowerCase());
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const cx = 132;
    const cy = H * 0.51;
    const r = 112;
    const d = state.decks[w];
    const trk = getTrack(d.trackId);
    const accent = w === 'A' ? '#60A5FA' : '#8B5CF6';
    const accentDark = w === 'A' ? '#1E3A8A' : '#4C1D95';

    ctx.clearRect(0, 0, W, H);

    // 1. Realistic brushed aluminum turntable plinth (SL-1200 style)
    const metal = ctx.createLinearGradient(0, 0, W, H);
    metal.addColorStop(0, '#363E4D');
    metal.addColorStop(0.35, '#252C38');
    metal.addColorStop(0.7, '#2F3746');
    metal.addColorStop(1, '#1A202C');
    ctx.fillStyle = metal;
    ctx.fillRect(0, 0, W, H);

    // Subtle horizontal brushed grain lines
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    for (let y = 2; y < H; y += 3) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Outer recessed chassis bevel
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, W - 2, H - 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(5, 5, W - 10, H - 10);

    // Corner hex screws
    [[12, 12], [W - 12, 12], [12, H - 12], [W - 12, H - 12]].forEach(([sx, sy]) => {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath(); ctx.arc(sx, sy, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#64748B';
      ctx.beginPath(); ctx.arc(sx - 0.5, sy - 0.5, 2.2, 0, Math.PI * 2); ctx.fill();
    });

    // Plinth brand plate top-right
    ctx.fillStyle = '#0B1220';
    ctx.fillRect(W - 76, 12, 62, 18);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1;
    ctx.strokeRect(W - 76, 12, 62, 18);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '800 7.5px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FartDJ', W - 45, 20);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '700 5.5px Plus Jakarta Sans, sans-serif';
    ctx.fillText('SL-1200 TOOT', W - 45, 26.5);

    // Model badge bottom-left
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '800 8px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('QUARTZ', 12, H - 36);
    ctx.fillStyle = '#64748B';
    ctx.font = '700 6px Plus Jakarta Sans, sans-serif';
    ctx.fillText('DIRECT DRIVE', 12, H - 28);

    // Tactile Start/Stop button & LED bottom-left
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(12, H - 23, 30, 13);
    ctx.fillStyle = d.playing ? '#22C55E' : '#475569';
    ctx.fillRect(14, H - 21, 26, 9);
    ctx.fillStyle = d.playing ? '#052E16' : '#CBD5E1';
    ctx.font = '800 5.5px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(d.playing ? 'RUN' : 'START', 27, H - 14.5);

    // Strobe illuminator red LED tower
    ctx.fillStyle = '#0F172A';
    ctx.beginPath(); ctx.arc(cx - r + 8, cy + r - 8, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.playing ? '#FB7185' : '#7F1D1D';
    ctx.beginPath(); ctx.arc(cx - r + 8, cy + r - 8, 4.2, 0, Math.PI * 2); ctx.fill();
    if (d.playing) {
      const glow = ctx.createRadialGradient(cx - r + 8, cy + r - 8, 1, cx - r + 8, cy + r - 8, 22);
      glow.addColorStop(0, 'rgba(251, 113, 133, 0.55)');
      glow.addColorStop(1, 'rgba(251, 113, 133, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(cx - r + 8, cy + r - 8, 22, 0, Math.PI * 2); ctx.fill();
    }

    // 2. Platter well & die-cast strobe ring
    ctx.fillStyle = '#090D16';
    ctx.beginPath(); ctx.arc(cx, cy, r + 5, 0, Math.PI * 2); ctx.fill();

    // Rotating strobe dots around die-cast rim
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(d.angle);
    const dotCount = 48;
    for (let i = 0; i < dotCount; i++) {
      const a = (i / dotCount) * Math.PI * 2;
      const dx = Math.cos(a) * (r + 1.5);
      const dy = Math.sin(a) * (r + 1.5);
      ctx.fillStyle = i % 2 === 0 ? '#CBD5E1' : '#64748B';
      ctx.beginPath(); ctx.arc(dx, dy, 1.35, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // 3. Glossy 12-inch vinyl record
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(d.angle);

    // Base black vinyl
    ctx.fillStyle = '#0B0E14';
    ctx.beginPath(); ctx.arc(0, 0, r - 3, 0, Math.PI * 2); ctx.fill();

    // Anisotropic vinyl light sheen wedges (makes it look like real glossy wax!)
    const sheen1 = ctx.createConicGradient ? null : null;
    for (const baseAng of [-0.6, Math.PI - 0.6]) {
      ctx.save();
      ctx.rotate(baseAng);
      const grad = ctx.createLinearGradient(0, -r, 0, r);
      grad.addColorStop(0, 'rgba(255,255,255,0.0)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.13)');
      grad.addColorStop(1, 'rgba(255,255,255,0.0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r - 4, -0.34, 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Concentric micro-grooves
    for (let gr = r * 0.42; gr < r - 6; gr += 3.2) {
      ctx.strokeStyle = (Math.floor(gr) % 6 === 0) ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.035)';
      ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.arc(0, 0, gr, 0, Math.PI * 2); ctx.stroke();
    }

    // Center record label with FartDJ Records logo
    const lr = r * 0.37;
    const lblGrad = ctx.createRadialGradient(-8, -8, 4, 0, 0, lr);
    lblGrad.addColorStop(0, accent);
    lblGrad.addColorStop(1, accentDark);
    ctx.fillStyle = lblGrad;
    ctx.beginPath(); ctx.arc(0, 0, lr, 0, Math.PI * 2); ctx.fill();

    // Label ring & typography
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, 0, lr - 4, 0, Math.PI * 2); ctx.stroke();

    ctx.fillStyle = '#081226';
    ctx.fillRect(-lr + 6, -5, (lr - 6) * 2, 10);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 6.5px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FARTDJ RECORDS', 0, 2.5);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 8px Plus Jakarta Sans, sans-serif';
    ctx.fillText(`SIDE ${w}`, 0, -14);
    ctx.font = '700 6px Plus Jakarta Sans, sans-serif';
    ctx.fillText('33⅓ RPM • STEREO', 0, -22);

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '700 7px Plus Jakarta Sans, sans-serif';
    ctx.fillText((trk.name || '').slice(0, 14), 0, 16);

    // Scratch cue marker stripe
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -lr - 2); ctx.lineTo(0, -r + 8); ctx.stroke();

    // Machined chrome spindle
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath(); ctx.arc(0, 0, 6.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath(); ctx.arc(0, 0, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 4. Heavy S-shaped chrome tonearm & counterweight (right side)
    const pivotX = W - 44;
    const pivotY = 66;
    const armAngle = d.playing ? 0.34 + ((Math.max(0, d.step) % 16) / 16) * 0.14 : 0.04;

    ctx.save();
    ctx.translate(pivotX, pivotY);

    // Gimbal base ring
    ctx.fillStyle = '#0B1220';
    ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Rotating tonearm assembly
    ctx.rotate(armAngle);

    // Arm shadow
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2, -26);
    ctx.lineTo(2, 52);
    ctx.bezierCurveTo(2, 86, -18, 96, -22, 134);
    ctx.stroke();

    // Counterweight cylinder behind pivot
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-10, -34, 20, 18);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-10, -30, 20, 3);

    // S-curved chrome pipe
    const pipeGrad = ctx.createLinearGradient(-10, 0, 10, 0);
    pipeGrad.addColorStop(0, '#64748B');
    pipeGrad.addColorStop(0.5, '#F8FAFC');
    pipeGrad.addColorStop(1, '#475569');
    ctx.strokeStyle = pipeGrad;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, 52);
    ctx.bezierCurveTo(0, 86, -20, 96, -24, 134);
    ctx.stroke();

    // Gimbal cap
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#64748B';
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();

    // Headshell & cartridge
    ctx.translate(-24, 136);
    ctx.rotate(0.28);
    ctx.fillStyle = '#111827';
    ctx.fillRect(-7, -2, 14, 24);
    ctx.fillStyle = '#22C55E';
    ctx.fillRect(-4, 16, 8, 5);
    // Finger lift tab
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(7, 8); ctx.lineTo(14, 5); ctx.stroke();

    ctx.restore();
  }

  function bindVinylScratch(w) {
    const canvas = $('canvas-vinyl-' + w.toLowerCase());
    const d = state.decks[w];
    function ang(e) {
      const r = canvas.getBoundingClientRect();
      return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
    }
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      d.scratching = true;
      d.lastAngle = ang(e);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!d.scratching) return;
      const a = ang(e);
      let delta = a - d.lastAngle;
      if (delta > Math.PI) delta -= Math.PI * 2;
      if (delta < -Math.PI) delta += Math.PI * 2;
      d.angle += delta;
      d.lastAngle = a;
      const now = performance.now();
      if (Math.abs(delta) > 0.045 && now - d.lastChirp > 68) {
        d.lastChirp = now;
        engine.playScratchChirp(delta * 10, 0.5);
      }
      drawVinyl(w);
    });
    const end = () => { d.scratching = false; };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }

  /* ================================================================
     ANIMATION LOOP (Master Meter + Vinyl Spin)
  ================================================================ */
  function startAnimLoop() {
    let last = performance.now();
    function frame(now) {
      const dt = (now - last) / 1000;
      last = now;

      // Vinyl rotation when playing
      ['A', 'B'].forEach((w) => {
        const d = state.decks[w];
        if (d.playing && !d.scratching) {
          d.angle += dt * 1.9 * d.tempo;
          if (state.tab === 'dj') drawVinyl(w);
        }
      });

      // Master VU meter
      const mc = $('canvas-master-meter');
      if (mc) {
        const ctx = mc.getContext('2d');
        const lv = Math.min(1, engine.getMasterLevel() * 2.4);
        ctx.clearRect(0, 0, mc.width, mc.height);
        ctx.fillStyle = '#0B1220';
        ctx.fillRect(0, 0, mc.width, mc.height);
        const bars = 12;
        const bw = (mc.width - 6) / bars;
        for (let i = 0; i < bars; i++) {
          const on = (i + 0.5) / bars <= lv;
          ctx.fillStyle = !on ? '#1E293B' : i > 9 ? '#FB7185' : i > 6 ? '#FACC15' : '#22C55E';
          ctx.fillRect(3 + i * bw, 4, bw - 2, mc.height - 8);
        }
      }

      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener('DOMContentLoaded', init);
})();
