/**
 * FartDJ v7 — Fun, Easy, Very Farty!
 *  - Play: 8 Huge Pads x 4 Curated Banks (32 farts) + Saved Mine + All 48 Crate + Groovy Swing Beat Bus
 *  - Lab:  Mold & Save Studio (trim handles, 8 presets, reverb/reverse/sub, Save/Update/Delete) + All 48 Crate
 *  - DJ:   True bidirectional vinyl scratching + Scratch Fart picker + 4 Scratch Macros + Rec/Share
 */
(function () {
  'use strict';

  const {
    getWetnessInfo,
    FartSynthEngine,
    DEFAULT_INSTRUMENTS,
    PAD_BANKS,
    MOLD_PRESETS,
    INSTRUMENT_ICONS,
    INSTRUMENT_COLORS,
    DEFAULT_TRACKS,
  } = window.FartDJ;

  const engine = new FartSynthEngine();

  const KEY_BANKS = 'fartdj_banks_v2';
  const KEY_TRK = 'fartdj_bus_trk_v2';
  const KEY_SAVED = 'fartdj_saved_instruments_v1';
  const KEY_COACH = 'fartdj_coach_hidden_v1';

  const SHORT_ICONS = ['💨', '🐸', '💥', '⚡', '🎺', '🫧', '🔥', '👑', '💣', '🐭', '🪑', '🚽'];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function $(id) { return document.getElementById(id); }

  function loadStored(k, fb) {
    try {
      const r = localStorage.getItem(k);
      if (r) {
        const p = JSON.parse(r);
        if (p != null) return p;
      }
    } catch (_) {}
    return clone(fb);
  }

  function persist() {
    try {
      localStorage.setItem(KEY_BANKS, JSON.stringify(state.banks));
      localStorage.setItem(KEY_TRK, JSON.stringify(state.tracks));
      localStorage.setItem(KEY_SAVED, JSON.stringify(state.savedInstruments));
    } catch (_) {}
  }

  function defaultBanksMap() {
    const out = {};
    Object.keys(PAD_BANKS).forEach((k) => { out[k] = clone(PAD_BANKS[k].pads); });
    return out;
  }

  function defaultParams(over = {}) {
    return {
      trimStart: 0, trimEnd: 1, pitch: 0, stretch: 1.0,
      wetness: 0.22, subBass: 0.0, drive: 0.08, oscillations: 0.0,
      tone: 0.9, echo: 0.08, reverse: false, arpMode: 'off',
      ...over,
    };
  }

  const state = {
    tab: 'play',
    manifest: [],
    instruments: clone(DEFAULT_INSTRUMENTS),
    tracks: loadStored(KEY_TRK, DEFAULT_TRACKS),
    banks: loadStored(KEY_BANKS, defaultBanksMap()),
    savedInstruments: loadStored(KEY_SAVED, []),
    activeBank: 'hits',
    selectedPadId: 'pad_h0',
    activeTrackId: null,

    // Picker / Crate filters
    pickerCat: 'all',
    pickerQuery: '',
    crateFilter: 'all',
    crateQuery: '',

    // Coach progress
    coach: { play: false, tap: false, loop: false },

    // Bus playback
    busPlaying: false,
    busStep: -1,
    busTimer: null,
    overdub: false,

    // Mold & Save Lab draft
    mold: {
      editingSavedId: null,
      sampleFilename: '558488__jixolros__small-realpoot110-bullfrog.wav',
      sampleName: 'Bullfrog',
      ico: '🐸',
      color: '#22C55E',
      params: defaultParams({ wetness: 0.35 }),
      draftId: '__mold_preview__',
      draggingHandle: null,
      activePresetId: 'natural',
    },

    // DJ Booth
    djView: 'both',
    xfader: 0.5,
    scratchFartKey: 'pad_h0',
    decks: {
      A: { trackId: null, playing: false, needleDown: true, step: -1, timer: null, bus: null, tempo: 1.0, angle: 0, scratching: false, draggingArm: false, lastAngle: 0, lastMoveTime: 0, scratchDir: 0, scrubGlow: 0 },
      B: { trackId: null, playing: false, needleDown: true, step: -1, timer: null, bus: null, tempo: 1.0, angle: 0, scratching: false, draggingArm: false, lastAngle: 0, lastMoveTime: 0, scratchDir: 0, scrubGlow: 0 },
    },
  };

  let toastTimer = null;
  function showToast(msg) {
    const el = $('fdj-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  function updateAudioPill(ok, label) {
    const el = $('audio-pill');
    if (el) el.textContent = ok ? 'ON' : (label ? String(label).slice(0, 4).toUpperCase() : 'TAP');
  }

  function allBankPads() {
    const list = [];
    Object.values(state.banks).forEach((arr) => { if (Array.isArray(arr)) list.push(...arr); });
    return list;
  }

  function getActivePadsList() {
    if (state.activeBank === 'mine') return state.savedInstruments;
    return state.banks[state.activeBank] || state.banks.hits || [];
  }

  function getPad(id) {
    return getActivePadsList().find((p) => p.id === id)
      || allBankPads().find((p) => p.id === id)
      || state.savedInstruments.find((p) => p.id === id)
      || (state.banks.hits && state.banks.hits[0]);
  }

  function getInst(id) {
    return state.instruments.find((i) => i.id === id)
      || state.savedInstruments.find((i) => i.id === id)
      || allBankPads().find((p) => p.id === id)
      || state.instruments[0];
  }

  function getTrack(id) {
    return state.tracks.find((t) => t.id === id) || state.tracks[0];
  }

  function findManifestItem(filename) {
    return state.manifest.find((s) => s.filename === filename) || null;
  }

  function fmtDur(sec) {
    const n = Number(sec) || 0;
    return n >= 1 ? `${n.toFixed(1)}s` : `${Math.round(n * 1000)}ms`;
  }

  /* ================================================================
     INIT & SPLASH
  ================================================================ */
  async function init() {
    if (!Array.isArray(state.tracks) || !state.tracks.length) state.tracks = clone(DEFAULT_TRACKS);
    if (!state.banks || !state.banks.hits) state.banks = defaultBanksMap();
    if (!Array.isArray(state.savedInstruments)) state.savedInstruments = [];

    state.activeTrackId = state.tracks[0].id;
    state.decks.A.trackId = state.tracks[0].id;
    state.decks.B.trackId = (state.tracks[1] || state.tracks[0]).id;
    state.selectedPadId = state.banks.hits[0].id;

    if (localStorage.getItem(KEY_COACH) === '1') {
      $('coach-bar').classList.add('hidden');
    }

    engine.onAudioStateChange = (ok, s) => updateAudioPill(ok, s);

    $('btn-enter-studio').addEventListener('click', async () => {
      engine.unlockAudio();
      $('splash-screen').classList.add('hidden');
      drawVinyl('A'); drawVinyl('B');
      await preloadCore();
      // Fun tiny welcome toot so user instantly feels it's alive!
      engine.playInstrumentSync(state.banks.hits[0], { solo: true, velocity: 0.72 });
      showToast('Hit ▶ Play, then tap any fart pad!');
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) engine.setPlaybackAudioSession();
    });

    bindNav();
    bindPlayAndBus();
    bindLab();
    bindDJ();
    bindPickerModal();

    renderBusSelect();
    renderStepDots();
    updateMineCounts();
    renderPads();
    syncPadStrip();
    renderMoldPresets();
    renderSaveSelectors();
    syncMoldUI();
    renderDeckSelects();
    renderScratchSelect();

    try {
      state.manifest = await engine.loadManifest();
      const firstInfo = findManifestItem(state.mold.sampleFilename);
      if (firstInfo) state.mold.sampleName = firstInfo.name;
      syncMoldUI();
      renderCrateGrid();
      renderFartPickerGrid();
      renderScratchSelect();
    } catch (e) {
      engine.lastError = String((e && e.message) || e);
      updateAudioPill(false, 'ERR');
    }

    startAnimLoop();
  }

  async function preloadCore() {
    const items = [
      ...state.instruments,
      ...(state.banks.hits || []),
      ...state.savedInstruments,
    ];
    let ok = 0;
    await Promise.all(items.map(async (item) => {
      try {
        if (!item.isStudio && item.sampleFilename) {
          await engine.loadSampleBuffer(item.sampleFilename);
        }
        engine.bakeInstrument(item);
        ok++;
      } catch (_) {}
    }));
    // Warm the mold preview too
    await bakeMoldDraft();
    updateAudioPill(ok > 0, ok > 0 ? 'ON' : 'TAP');
  }

  async function preloadBank(bankKey) {
    const list = bankKey === 'mine' ? state.savedInstruments : (state.banks[bankKey] || []);
    await Promise.all(list.map(async (p) => {
      try {
        if (p.sampleFilename) await engine.loadSampleBuffer(p.sampleFilename);
        engine.bakeInstrument(p);
      } catch (_) {}
    }));
  }

  /* ================================================================
     NAV
  ================================================================ */
  function stopAll() {
    if (state.busPlaying) stopBus();
    ['A', 'B'].forEach((w) => {
      const d = state.decks[w];
      if (d.playing) {
        d.playing = false;
        clearTimeout(d.timer); d.timer = null;
        $(`btn-deck-${w.toLowerCase()}-play`).textContent = '▶';
      }
    });
    engine.endScratch();
  }

  function switchTab(t) {
    if (t !== state.tab && t === 'dj') stopAll();
    if (t !== state.tab && state.tab === 'dj') stopAll();
    state.tab = t;
    document.querySelectorAll('.fdj-nav-btn[data-tab]').forEach((b) => {
      const active = b.dataset.tab === t;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.fdj-panel').forEach((p) => p.classList.toggle('is-active', p.id === 'panel-' + t));
    if (t === 'lab') {
      requestAnimationFrame(() => drawMoldWave());
      renderCrateGrid();
    } else if (t === 'dj') {
      renderDeckSelects();
      renderScratchSelect();
      drawVinyl('A'); drawVinyl('B');
    } else if (t === 'play') {
      document.querySelectorAll('#bank-tabs .fdj-bank-btn').forEach((x) => x.classList.toggle('is-active', x.dataset.bank === state.activeBank));
      renderPads();
      syncPadStrip();
      renderStepDots();
    }
  }

  function bindNav() {
    document.querySelectorAll('.fdj-nav-btn[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    $('btn-audio-beep').addEventListener('click', () => {
      const info = engine.playTestBeep();
      updateAudioPill(info.state === 'running' && info.loaded > 0, info.loaded > 0 ? 'ON' : `${info.loaded}`);
      engine.playInstrumentSync(getPad(state.selectedPadId), { solo: true });
      showToast(`Audio ${info.state} • ${info.loaded}/48 loaded`);
    });
  }

  function markCoach(step) {
    state.coach[step] = true;
    const el = $('coach-' + step);
    if (el) el.classList.add('is-done');
    if (state.coach.play && state.coach.tap && state.coach.loop) {
      setTimeout(() => $('coach-bar').classList.add('hidden'), 1800);
    }
  }

  /* ================================================================
     TAB 1: PLAY & LOOP
  ================================================================ */
  function bindPlayAndBus() {
    $('btn-coach-close').addEventListener('click', () => {
      $('coach-bar').classList.add('hidden');
      try { localStorage.setItem(KEY_COACH, '1'); } catch (_) {}
    });

    $('select-bus-track').addEventListener('change', (e) => {
      state.activeTrackId = e.target.value;
      $('val-bpm').textContent = getTrack(state.activeTrackId).bpm;
      renderStepDots();
      showToast(`Loaded "${getTrack(state.activeTrackId).name}"`);
    });
    $('btn-bus-play').addEventListener('click', () => {
      if (state.busPlaying) stopBus();
      else { startBus(); markCoach('play'); }
    });
    $('btn-bpm-down').addEventListener('click', () => changeBpm(-4));
    $('btn-bpm-up').addEventListener('click', () => changeBpm(4));
    $('btn-bus-overdub').addEventListener('click', (e) => {
      state.overdub = !state.overdub;
      e.currentTarget.classList.toggle('is-on', state.overdub);
      $('rec-banner').classList.toggle('hidden', !state.overdub);
      if (state.overdub) {
        markCoach('loop');
        if (!state.busPlaying) { startBus(); markCoach('play'); }
        showToast('Loop recording ON — tap farts!');
      }
    });
    $('btn-bus-random').addEventListener('click', dropRandomFartFill);
    $('btn-bus-undo').addEventListener('click', () => {
      const trk = getTrack(state.activeTrackId);
      const had = trk.lanes.some((l) => l.isOverdub);
      trk.lanes = trk.lanes.filter((l) => !l.isOverdub);
      persist(); renderStepDots();
      showToast(had ? 'Cleared your recorded farts!' : 'No recorded farts to clear');
    });

    // Bank tabs
    document.querySelectorAll('#bank-tabs .fdj-bank-btn').forEach((b) => {
      b.addEventListener('click', async () => {
        state.activeBank = b.dataset.bank;
        document.querySelectorAll('#bank-tabs .fdj-bank-btn').forEach((x) => x.classList.toggle('is-active', x === b));
        const list = getActivePadsList();
        if (list.length) state.selectedPadId = list[0].id;
        renderPads(); syncPadStrip();
        await preloadBank(state.activeBank);
      });
    });

    $('btn-open-all48').addEventListener('click', () => openPickerModal(`Pick Any Fart for "${(getPad(state.selectedPadId) || {}).name || 'Pad'}"`, 'all'));

    // Selected pad quick controls
    $('btn-pad-mold').addEventListener('click', () => {
      const pad = getPad(state.selectedPadId);
      if (pad) loadPadIntoMold(pad);
      switchTab('lab');
    });
    $('btn-pad-swap').addEventListener('click', () => {
      const pad = getPad(state.selectedPadId);
      if (!pad || state.activeBank === 'mine') { switchTab('lab'); return; }
      openPickerModal(`Swap Fart on "${pad.name}"`, 'all');
    });
    $('btn-tune-down').addEventListener('click', () => tunePad(-1));
    $('btn-tune-up').addEventListener('click', () => tunePad(1));
    document.querySelectorAll('.fdj-note-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const pad = getPad(state.selectedPadId);
        if (!pad) return;
        const semi = Number(b.dataset.semi) || 0;
        engine.playInstrument(pad, { solo: true, semitoneOffset: semi });
        recordOverdubIfArmed(pad, semi);
        markCoach('tap');
      });
    });
    $('btn-pad-arp').addEventListener('click', () => {
      const pad = getPad(state.selectedPadId); if (!pad) return;
      const modes = ['off', 'up', 'down', 'bounce'];
      pad.params = pad.params || defaultParams();
      pad.params.arpMode = modes[(modes.indexOf(pad.params.arpMode || 'off') + 1) % modes.length];
      syncPadStrip(); persist();
      engine.playInstrument(pad, { solo: true });
    });
    $('btn-pad-wet').addEventListener('click', () => {
      const pad = getPad(state.selectedPadId); if (!pad) return;
      const levels = [0.05, 0.30, 0.56, 0.80, 0.96];
      pad.params = pad.params || defaultParams();
      const cur = pad.params.wetness || 0;
      pad.params.wetness = levels.find((l) => l > cur + 0.08) ?? levels[0];
      engine.bakeInstrument(pad);
      syncPadStrip(); renderPads(); persist();
      engine.playInstrument(pad, { solo: true });
    });
    $('btn-pad-echo').addEventListener('click', () => {
      const pad = getPad(state.selectedPadId); if (!pad) return;
      pad.params = pad.params || defaultParams();
      pad.params.echo = (pad.params.echo || 0) > 0.35 ? 0.0 : 0.78;
      syncPadStrip(); renderPads(); persist();
      engine.playInstrument(pad, { solo: true });
      showToast(pad.params.echo > 0.35 ? '🚽 Bathroom Tile Echo ON!' : 'Tile Echo OFF');
    });
  }

  function dropRandomFartFill() {
    const trk = getTrack(state.activeTrackId);
    const pool = getActivePadsList().length ? getActivePadsList() : state.banks.hits;
    const spots = [2, 6, 7, 10, 13, 14, 15].sort(() => Math.random() - 0.5).slice(0, 3);
    spots.forEach((s) => {
      const p = pool[Math.floor(Math.random() * pool.length)];
      let lane = trk.lanes.find((l) => l.isOverdub && l.instId === p.id);
      if (!lane) {
        lane = { instId: p.id, isOverdub: true, mute: false, steps: Array.from({ length: 16 }, () => ({ active: false, velocity: 1, semi: 0 })) };
        trk.lanes.push(lane);
      }
      lane.steps[s] = { active: true, velocity: 1.0, semi: [0, 2, 3, 5, 7][Math.floor(Math.random() * 5)] };
      engine.playInstrument(p, { solo: false, velocity: 0.7 });
    });
    persist(); renderStepDots();
    if (!state.busPlaying) { startBus(); markCoach('play'); }
    showToast('🎲 Dropped a random fart fill!');
  }

  function tunePad(delta) {
    const pad = getPad(state.selectedPadId); if (!pad) return;
    pad.params = pad.params || defaultParams();
    pad.params.pitch = Math.max(-16, Math.min(16, (pad.params.pitch || 0) + delta));
    engine.bakeInstrument(pad);
    syncPadStrip(); renderPads(); persist();
    engine.playInstrument(pad, { solo: true });
  }

  function changeBpm(d) {
    const trk = getTrack(state.activeTrackId);
    trk.bpm = Math.max(70, Math.min(165, (trk.bpm || 120) + d));
    $('val-bpm').textContent = trk.bpm;
    persist();
  }

  function renderBusSelect() {
    const sel = $('select-bus-track'); sel.innerHTML = '';
    state.tracks.forEach((t) => {
      const o = document.createElement('option');
      o.value = t.id;
      o.textContent = `${t.tag === 'CLEAN BEAT' ? '🎵 ' : '🔥 '}${t.name} (${t.bpm})`;
      if (t.id === state.activeTrackId) o.selected = true;
      sel.appendChild(o);
    });
    $('val-bpm').textContent = getTrack(state.activeTrackId).bpm;
  }

  function renderStepDots() {
    const wrap = $('bus-step-dots'); wrap.innerHTML = '';
    const trk = getTrack(state.activeTrackId);
    for (let s = 0; s < 16; s++) {
      const d = document.createElement('div');
      const hasMyFart = trk.lanes.some((l) => l.isOverdub && l.steps[s] && l.steps[s].active);
      const hasPresetFart = !hasMyFart && trk.lanes.some((l) => !l.isOverdub && !getInst(l.instId).isStudio && l.steps[s] && l.steps[s].active);
      d.className = 'fdj-dot'
        + (s % 4 === 0 ? ' is-beat' : '')
        + (hasPresetFart ? ' is-preset-fart' : '')
        + (hasMyFart ? ' is-has-fart' : '')
        + (s === state.busStep ? ' is-now' : '');
      d.dataset.s = String(s);
      d.textContent = String(s + 1);
      d.title = hasMyFart ? 'Tap to remove your fart on beat ' + (s + 1) : 'Beat ' + (s + 1);
      d.addEventListener('click', () => {
        if (hasMyFart) {
          trk.lanes.forEach((l) => { if (l.isOverdub && l.steps[s]) l.steps[s].active = false; });
          persist(); renderStepDots();
          showToast(`Removed fart on beat ${s + 1}`);
        } else {
          const pad = getPad(state.selectedPadId);
          if (pad) {
            let lane = trk.lanes.find((l) => l.isOverdub && l.instId === pad.id);
            if (!lane) {
              lane = { instId: pad.id, isOverdub: true, mute: false, steps: Array.from({ length: 16 }, () => ({ active: false, velocity: 1, semi: 0 })) };
              trk.lanes.push(lane);
            }
            lane.steps[s] = { active: true, velocity: 1.0, semi: 0 };
            persist(); renderStepDots();
            engine.playInstrument(pad, { solo: true });
          }
        }
      });
      wrap.appendChild(d);
    }
  }

  function updateMineCounts() {
    const n = String(state.savedInstruments.length);
    if ($('mine-count')) $('mine-count').textContent = n;
    if ($('crate-mine-count')) $('crate-mine-count').textContent = n;
  }

  function spawnPuff(btn, ico) {
    const el = document.createElement('span');
    el.className = 'fdj-puff';
    el.textContent = ico || '💨';
    el.style.left = (35 + Math.random() * 30) + '%';
    el.style.top = '52%';
    btn.appendChild(el);
    setTimeout(() => el.remove(), 580);
  }

  function renderPads() {
    const grid = $('fart-pad-grid'); grid.innerHTML = '';
    const list = getActivePadsList();

    if (state.activeBank === 'mine' && !list.length) {
      const empty = document.createElement('div');
      empty.className = 'fdj-empty-mine';
      empty.innerHTML = `
        <div style="font-size:2.4rem">🧪</div>
        <b>No saved custom farts yet!</b>
        <span>Pick any of the 48 farts, twist it in the Lab, name it, and click Save.</span>
        <button id="btn-go-lab-empty" class="fdj-pill-cta is-primary" type="button">Open Lab &amp; Mold One</button>
      `;
      grid.appendChild(empty);
      $('btn-go-lab-empty').addEventListener('click', () => switchTab('lab'));
      return;
    }

    list.forEach((pad) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const selected = pad.id === state.selectedPadId;
      btn.className = 'fdj-fart-pad' + (selected ? ' is-selected' : '');
      btn.style.background = `linear-gradient(150deg, ${pad.color || '#22C55E'}38, #0D1628 78%)`;
      btn.style.borderColor = selected ? '#FACC15' : (pad.color || '#22C55E');

      const p = pad.params || {};
      const wet = getWetnessInfo(p.wetness || 0);
      const mInfo = findManifestItem(pad.sampleFilename);
      const durBadge = mInfo ? `<span class="fdj-pad-badge">${fmtDur(mInfo.durationSec)}</span>` : '';
      const echoBadge = (p.echo || 0) > 0.35 ? `<span class="fdj-pad-badge">🚽</span>` : '';
      const revBadge = p.reverse ? `<span class="fdj-pad-badge">⏪</span>` : '';
      const pitchBadge = p.pitch ? `<span class="fdj-pad-badge">${p.pitch > 0 ? '+' : ''}${p.pitch}st</span>` : '';

      btn.innerHTML = `
        <span class="fdj-fart-pad-ico">${pad.ico || '💨'}</span>
        <span class="fdj-fart-pad-name">${pad.name}</span>
        <span class="fdj-fart-pad-meta" style="color:${pad.color || '#22C55E'}">
          <span>${wet.label}</span>${durBadge}${pitchBadge}${echoBadge}${revBadge}
        </span>
      `;
      btn.addEventListener('pointerdown', () => {
        state.selectedPadId = pad.id;
        syncPadStrip();
        document.querySelectorAll('.fdj-fart-pad').forEach((x) => {
          x.classList.toggle('is-selected', x === btn);
          x.style.borderColor = x === btn ? '#FACC15' : (x.dataset.col || '#22C55E');
        });
        btn.classList.add('is-hit');
        spawnPuff(btn, pad.ico || '💨');
        setTimeout(() => btn.classList.remove('is-hit'), 110);
        engine.playInstrument(pad, { solo: true });
        recordOverdubIfArmed(pad, 0);
        markCoach('tap');
      });
      btn.dataset.col = pad.color || '#22C55E';
      grid.appendChild(btn);
    });
  }

  function recordOverdubIfArmed(pad, semi = 0) {
    if (!state.overdub || !state.busPlaying || state.busStep < 0) return;
    const trk = getTrack(state.activeTrackId);
    let lane = trk.lanes.find((l) => l.isOverdub && l.instId === pad.id);
    if (!lane) {
      lane = { instId: pad.id, isOverdub: true, mute: false, steps: Array.from({ length: 16 }, () => ({ active: false, velocity: 1.0, semi: 0 })) };
      trk.lanes.push(lane);
    }
    lane.steps[state.busStep] = { active: true, velocity: 1.05, semi };
    persist();
    renderStepDots();
  }

  function syncPadStrip() {
    const pad = getPad(state.selectedPadId);
    if (!pad) return;
    const p = pad.params || {};
    const st = Math.round(p.pitch || 0);
    $('val-tune-st').textContent = `${st >= 0 ? '+' : ''}${st}`;
    const arpLabels = { off: 'Arp', up: '↑', down: '↓', bounce: '⇅' };
    $('lbl-pad-arp').textContent = arpLabels[p.arpMode || 'off'];
    $('btn-pad-arp').classList.toggle('is-on', (p.arpMode || 'off') !== 'off');
    $('lbl-pad-wet').textContent = getWetnessInfo(p.wetness || 0).label;
    const echoOn = (p.echo || 0) > 0.35;
    $('lbl-pad-echo').textContent = echoOn ? 'ON' : 'Echo';
    $('btn-pad-echo').classList.toggle('is-on', echoOn);
  }

  function startBus() {
    engine.unlockAudio();
    state.busPlaying = true; state.busStep = -1;
    $('btn-bus-play').textContent = '■ Stop';
    tickBus();
  }
  function tickBus() {
    if (!state.busPlaying) return;
    const trk = getTrack(state.activeTrackId);
    state.busStep = (state.busStep + 1) % 16;
    const s = state.busStep;
    document.querySelectorAll('#bus-step-dots .fdj-dot').forEach((d) => d.classList.toggle('is-now', Number(d.dataset.s) === s));
    trk.lanes.forEach((l) => {
      if (l.mute) return;
      const cell = l.steps[s];
      if (cell && cell.active) {
        engine.playInstrumentSync(getInst(l.instId), { velocity: cell.velocity || 0.9, semitoneOffset: cell.semi || 0 });
      }
    });
    const baseMs = (60000 / Math.max(60, trk.bpm)) / 4;
    const swing = trk.swing || 0;
    const stepMs = s % 2 === 0 ? baseMs * (1 + swing) : baseMs * (1 - swing);
    state.busTimer = setTimeout(tickBus, Math.max(40, stepMs));
  }
  function stopBus() {
    state.busPlaying = false; state.busStep = -1;
    clearTimeout(state.busTimer); state.busTimer = null;
    $('btn-bus-play').textContent = '▶ Play';
    document.querySelectorAll('#bus-step-dots .is-now').forEach((d) => d.classList.remove('is-now'));
  }

  /* ================================================================
     TAB 2: LAB (MOLD & SAVE STUDIO + ALL 48 CRATE)
  ================================================================ */
  function bindLab() {
    const map = [
      ['rng-s-pitch', 'pitch', 'lbl-s-pitch', (v) => `${v > 0 ? '+' : ''}${Math.round(v)} st`],
      ['rng-s-stretch', 'stretch', 'lbl-s-stretch', (v) => `${Number(v).toFixed(2)}×`],
      ['rng-s-wet', 'wetness', 'lbl-s-wet', (v) => getWetnessInfo(v).label],
      ['rng-s-sub', 'subBass', 'lbl-s-sub', (v) => `${Math.round(v * 100)}%`],
      ['rng-s-drive', 'drive', 'lbl-s-drive', (v) => `${Math.round(v * 100)}%`],
      ['rng-s-osc', 'oscillations', 'lbl-s-osc', (v) => `${Math.round(v * 100)}%`],
      ['rng-s-tone', 'tone', 'lbl-s-tone', (v) => `${Math.round(v * 100)}%`],
      ['rng-s-echo', 'echo', 'lbl-s-echo', (v) => `${Math.round(v * 100)}%`],
    ];
    map.forEach(([id, key, lblId, fmt]) => {
      $(id).addEventListener('input', async (e) => {
        const val = Number(e.target.value);
        state.mold.params[key] = val;
        state.mold.activePresetId = null;
        $(lblId).textContent = fmt(val);
        document.querySelectorAll('.fdj-preset-chip').forEach((c) => c.classList.remove('is-active'));
        await bakeMoldDraft();
      });
    });

    $('btn-mold-reverse').addEventListener('click', async () => {
      state.mold.params.reverse = !state.mold.params.reverse;
      syncMoldUI();
      await bakeMoldDraft();
      playMoldDraft();
    });
    $('btn-mold-arp').addEventListener('click', () => {
      const modes = ['off', 'up', 'down', 'bounce'];
      state.mold.params.arpMode = modes[(modes.indexOf(state.mold.params.arpMode || 'off') + 1) % modes.length];
      syncMoldUI();
      playMoldDraft();
    });
    $('btn-mold-raw').addEventListener('click', () => {
      engine.playRawSample(state.mold.sampleFilename);
    });
    $('btn-mold-play').addEventListener('click', async () => {
      await bakeMoldDraft();
      playMoldDraft();
    });
    $('btn-mold-reset').addEventListener('click', async () => {
      state.mold.editingSavedId = null;
      state.mold.params = defaultParams();
      state.mold.activePresetId = 'natural';
      $('inp-inst-name').value = '';
      syncMoldUI();
      await bakeMoldDraft();
      playMoldDraft();
    });
    $('btn-mold-random').addEventListener('click', async () => {
      if (state.manifest.length) {
        const pick = state.manifest[Math.floor(Math.random() * state.manifest.length)];
        state.mold.sampleFilename = pick.filename;
        state.mold.sampleName = pick.name;
      }
      state.mold.editingSavedId = null;
      state.mold.params = defaultParams({
        pitch: Math.floor(Math.random() * 21) - 10,
        stretch: +(0.6 + Math.random() * 1.1).toFixed(2),
        wetness: +Math.random().toFixed(2),
        subBass: +(Math.random() * 0.75).toFixed(2),
        drive: +(Math.random() * 0.65).toFixed(2),
        oscillations: +(Math.random() * 0.55).toFixed(2),
        tone: +(0.35 + Math.random() * 0.65).toFixed(2),
        echo: +(Math.random() < 0.45 ? 0.5 + Math.random() * 0.45 : Math.random() * 0.25).toFixed(2),
        reverse: Math.random() < 0.25,
        arpMode: Math.random() < 0.2 ? 'bounce' : 'off',
      });
      state.mold.ico = INSTRUMENT_ICONS[Math.floor(Math.random() * INSTRUMENT_ICONS.length)];
      state.mold.color = INSTRUMENT_COLORS[Math.floor(Math.random() * INSTRUMENT_COLORS.length)];
      syncMoldUI();
      await bakeMoldDraft();
      playMoldDraft();
    });

    $('btn-save-inst').addEventListener('click', () => saveMoldAsInstrument(false));
    $('btn-update-inst').addEventListener('click', () => saveMoldAsInstrument(true));
    $('btn-send-to-pad').addEventListener('click', sendMoldToActivePad);

    // Crate filters
    document.querySelectorAll('#crate-tabs .fdj-seg-btn').forEach((b) => {
      b.addEventListener('click', () => {
        state.crateFilter = b.dataset.crate;
        document.querySelectorAll('#crate-tabs .fdj-seg-btn').forEach((x) => x.classList.toggle('is-active', x === b));
        renderCrateGrid();
      });
    });
    $('inp-crate-search').addEventListener('input', (e) => {
      state.crateQuery = e.target.value.trim().toLowerCase();
      renderCrateGrid();
    });

    bindTrimHandles();
  }

  function renderMoldPresets() {
    const row = $('mold-presets-row'); row.innerHTML = '';
    MOLD_PRESETS.forEach((pr) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'fdj-preset-chip' + (state.mold.activePresetId === pr.id ? ' is-active' : '');
      b.textContent = `${pr.ico} ${pr.label}`;
      b.addEventListener('click', async () => {
        state.mold.params = { ...state.mold.params, ...pr.params };
        state.mold.activePresetId = pr.id;
        syncMoldUI();
        await bakeMoldDraft();
        playMoldDraft();
      });
      row.appendChild(b);
    });
  }

  function renderSaveSelectors() {
    const icoRow = $('save-icon-row'); icoRow.innerHTML = '';
    INSTRUMENT_ICONS.slice(0, 10).forEach((ico) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'fdj-pick-ico' + (state.mold.ico === ico ? ' is-active' : '');
      b.textContent = ico;
      b.addEventListener('click', () => {
        state.mold.ico = ico;
        renderSaveSelectors();
      });
      icoRow.appendChild(b);
    });
    const colRow = $('save-color-row'); colRow.innerHTML = '';
    INSTRUMENT_COLORS.forEach((col) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'fdj-pick-col' + (state.mold.color === col ? ' is-active' : '');
      b.style.background = col;
      b.addEventListener('click', () => {
        state.mold.color = col;
        renderSaveSelectors();
      });
      colRow.appendChild(b);
    });
  }

  function syncMoldUI() {
    const m = state.mold;
    const p = m.params;
    $('mold-heading').textContent = m.editingSavedId ? `✏️ Editing "${$('inp-inst-name').value || m.sampleName}"` : '🧪 Mold & Save';
    const info = findManifestItem(m.sampleFilename);
    $('mold-source-label').textContent = `Source: ${m.sampleName}${info ? ` (${fmtDur(info.durationSec)} • ${(info.meta && info.meta.profileTag) || 'Real Fart'})` : ''}`;

    $('rng-s-pitch').value = p.pitch ?? 0;
    $('lbl-s-pitch').textContent = `${(p.pitch || 0) > 0 ? '+' : ''}${Math.round(p.pitch || 0)} st`;
    $('rng-s-stretch').value = p.stretch ?? 1;
    $('lbl-s-stretch').textContent = `${Number(p.stretch ?? 1).toFixed(2)}×`;
    $('rng-s-wet').value = p.wetness ?? 0.22;
    $('lbl-s-wet').textContent = getWetnessInfo(p.wetness ?? 0.22).label;
    $('rng-s-sub').value = p.subBass ?? 0;
    $('lbl-s-sub').textContent = `${Math.round((p.subBass ?? 0) * 100)}%`;
    $('rng-s-drive').value = p.drive ?? 0.08;
    $('lbl-s-drive').textContent = `${Math.round((p.drive ?? 0.08) * 100)}%`;
    $('rng-s-osc').value = p.oscillations ?? 0;
    $('lbl-s-osc').textContent = `${Math.round((p.oscillations ?? 0) * 100)}%`;
    $('rng-s-tone').value = p.tone ?? 0.9;
    $('lbl-s-tone').textContent = `${Math.round((p.tone ?? 0.9) * 100)}%`;
    $('rng-s-echo').value = p.echo ?? 0.08;
    $('lbl-s-echo').textContent = `${Math.round((p.echo ?? 0.08) * 100)}%`;

    $('btn-mold-reverse').classList.toggle('is-on', Boolean(p.reverse));
    const arpMap = { off: 'Off', up: 'Up', down: 'Down', bounce: 'Bounce' };
    $('lbl-mold-arp').textContent = arpMap[p.arpMode || 'off'];
    $('btn-mold-arp').classList.toggle('is-on', (p.arpMode || 'off') !== 'off');

    $('btn-update-inst').classList.toggle('hidden', !m.editingSavedId);
    renderMoldPresets();
    renderSaveSelectors();
  }

  function loadPadIntoMold(pad) {
    state.mold.editingSavedId = String(pad.id || '').startsWith('saved_') ? pad.id : null;
    state.mold.sampleFilename = pad.sampleFilename;
    const info = findManifestItem(pad.sampleFilename);
    state.mold.sampleName = info ? info.name : pad.name;
    state.mold.ico = pad.ico || '💨';
    state.mold.color = pad.color || '#22C55E';
    state.mold.params = defaultParams(clone(pad.params || {}));
    state.mold.activePresetId = null;
    $('inp-inst-name').value = state.mold.editingSavedId ? pad.name : '';
    syncMoldUI();
    bakeMoldDraft();
  }

  function draftAsInst() {
    return {
      id: state.mold.draftId,
      name: $('inp-inst-name').value.trim() || state.mold.sampleName,
      sampleFilename: state.mold.sampleFilename,
      params: state.mold.params,
      ico: state.mold.ico,
      color: state.mold.color,
    };
  }

  async function bakeMoldDraft() {
    try {
      await engine.loadSampleBuffer(state.mold.sampleFilename);
      engine.bakeInstrument(draftAsInst());
      drawMoldWave();
    } catch (e) {
      showToast(`Couldn't load audio: ${(e && e.message) || 'format error'}`);
    }
  }

  function playMoldDraft() {
    engine.playInstrumentSync(draftAsInst(), { solo: true });
  }

  function saveMoldAsInstrument(updateExisting) {
    const rawName = $('inp-inst-name').value.trim();
    const defaultName = `${state.mold.sampleName} Mod`.slice(0, 20);
    const name = rawName || defaultName;

    if (updateExisting && state.mold.editingSavedId) {
      const target = state.savedInstruments.find((x) => x.id === state.mold.editingSavedId);
      if (target) {
        target.name = name;
        target.sampleFilename = state.mold.sampleFilename;
        target.ico = state.mold.ico;
        target.color = state.mold.color;
        target.params = clone(state.mold.params);
        engine.bakeInstrument(target);
        persist(); updateMineCounts(); renderCrateGrid(); renderPads(); renderScratchSelect();
        showToast(`Updated "${name}"!`);
        playMoldDraft();
        return;
      }
    }

    const newInst = {
      id: 'saved_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      name,
      ico: state.mold.ico,
      color: state.mold.color,
      sampleFilename: state.mold.sampleFilename,
      params: clone(state.mold.params),
      savedAt: Date.now(),
    };
    state.savedInstruments.unshift(newInst);
    state.mold.editingSavedId = newInst.id;
    $('inp-inst-name').value = name;
    engine.bakeInstrument(newInst);
    persist();
    updateMineCounts();
    renderScratchSelect();
    syncMoldUI();

    // Jump Crate to Mine so the user immediately sees their saved creation!
    state.crateFilter = 'mine';
    document.querySelectorAll('#crate-tabs .fdj-seg-btn').forEach((x) => x.classList.toggle('is-active', x.dataset.crate === 'mine'));
    renderCrateGrid();
    engine.playInstrumentSync(newInst, { solo: true });
    showToast(`💾 Saved "${name}" to ⭐ Mine!`);
  }

  function sendMoldToActivePad() {
    if (state.activeBank === 'mine') state.activeBank = 'hits';
    const list = state.banks[state.activeBank] || state.banks.hits;
    const pad = list.find((p) => p.id === state.selectedPadId) || list[0];
    if (!pad) return;
    pad.name = $('inp-inst-name').value.trim() || state.mold.sampleName.split(' ').slice(0, 2).join(' ');
    pad.ico = state.mold.ico;
    pad.color = state.mold.color;
    pad.sampleFilename = state.mold.sampleFilename;
    pad.params = clone(state.mold.params);
    engine.bakeInstrument(pad);
    persist(); renderPads(); syncPadStrip(); renderScratchSelect();
    showToast(`Loaded "${pad.name}" onto active pad!`);
    switchTab('play');
    engine.playInstrumentSync(pad, { solo: true });
  }

  function drawMoldWave() {
    const c = $('canvas-sculpt'); if (!c) return;
    const rect = c.getBoundingClientRect();
    if (rect.width < 10) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    c.width = Math.round(rect.width * dpr);
    c.height = Math.round(rect.height * dpr);
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = rect.width, H = rect.height, mid = H / 2;

    ctx.fillStyle = '#050A14';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(56,189,248,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, mid); ctx.lineTo(W, mid); ctx.stroke();

    // Draw raw silhouette in muted blue so trim handles map 1:1!
    const raw = engine.rawBuffers.get(state.mold.sampleFilename);
    const baked = engine.getBakedEntry(draftAsInst());
    const peaks = raw ? engine.computePeaksFromBuffer(raw, 96) : (baked ? baked.peaks : null);
    const t0 = state.mold.params.trimStart || 0;
    const t1 = state.mold.params.trimEnd != null ? state.mold.params.trimEnd : 1;

    if (peaks) {
      const len = peaks.length;
      const step = (W - 16) / len;
      const bw = Math.max(1.5, step * 0.66);
      for (let i = 0; i < len; i++) {
        const frac = i / len;
        const inside = frac >= t0 && frac <= t1;
        ctx.fillStyle = inside ? (state.mold.color || '#22C55E') : 'rgba(148,163,184,0.24)';
        const bh = Math.max(2, peaks[i] * H * 0.42);
        ctx.fillRect(8 + i * step, mid - bh, bw, bh * 2);
      }
    }

    // Dim trimmed-out areas & draw draggable handles!
    const x0 = 8 + t0 * (W - 16);
    const x1 = 8 + t1 * (W - 16);
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.fillRect(0, 0, x0, H);
    ctx.fillRect(x1, 0, W - x1, H);

    [x0, x1].forEach((x) => {
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(x - 2, 0, 4, H);
      ctx.beginPath();
      ctx.roundRect(x - 8, 4, 16, 18, 5);
      ctx.fill();
      ctx.fillStyle = '#052E16';
      ctx.fillRect(x - 1, 8, 2, 10);
    });
  }

  function bindTrimHandles() {
    const c = $('canvas-sculpt');
    const getNorm = (e) => {
      const r = c.getBoundingClientRect();
      return Math.max(0, Math.min(1, ((e.clientX - r.left) - 8) / Math.max(1, r.width - 16)));
    };
    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
      const n = getNorm(e);
      const t0 = state.mold.params.trimStart || 0;
      const t1 = state.mold.params.trimEnd != null ? state.mold.params.trimEnd : 1;
      state.mold.draggingHandle = Math.abs(n - t0) <= Math.abs(n - t1) ? 'start' : 'end';
      updateTrim(n);
    });
    c.addEventListener('pointermove', (e) => {
      if (!state.mold.draggingHandle) return;
      updateTrim(getNorm(e));
    });
    const end = async () => {
      if (!state.mold.draggingHandle) return;
      state.mold.draggingHandle = null;
      await bakeMoldDraft();
      playMoldDraft();
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);

    function updateTrim(n) {
      if (state.mold.draggingHandle === 'start') {
        state.mold.params.trimStart = Math.min(n, (state.mold.params.trimEnd ?? 1) - 0.08);
      } else {
        state.mold.params.trimEnd = Math.max(n, (state.mold.params.trimStart || 0) + 0.08);
      }
      drawMoldWave();
    }
  }

  function miniWaveHtml(peaks, color = '#38BDF8') {
    const arr = Array.isArray(peaks) && peaks.length ? peaks : [20, 60, 80, 45, 70, 30, 50, 15];
    const bars = [];
    const stride = Math.max(1, Math.floor(arr.length / 24));
    for (let i = 0; i < arr.length; i += stride) {
      const h = Math.max(14, Math.min(96, Number(arr[i]) || 10));
      bars.push(`<span class="fdj-cc-bar" style="height:${h}%;background:${color}"></span>`);
    }
    return `<div class="fdj-cc-wave">${bars.join('')}</div>`;
  }

  function renderCrateGrid() {
    const grid = $('crate-grid'); if (!grid) return;
    grid.innerHTML = '';
    const q = state.crateQuery;

    if (state.crateFilter === 'mine') {
      const items = state.savedInstruments.filter((x) => !q || x.name.toLowerCase().includes(q));
      if (!items.length) {
        grid.innerHTML = `<div class="fdj-empty-mine" style="grid-column:1/-1"><b>No saved instruments yet</b><span>Twist any fart on the left, give it a name, and click <b>💾 Save</b>!</span></div>`;
        return;
      }
      items.forEach((inst) => {
        const card = document.createElement('div');
        card.className = 'fdj-crate-card is-saved';
        const wet = getWetnessInfo((inst.params && inst.params.wetness) || 0);
        const info = findManifestItem(inst.sampleFilename);
        card.innerHTML = `
          <div class="fdj-cc-top">
            <span class="fdj-cc-name">${inst.ico || '⭐'} ${inst.name}</span>
            <span class="fdj-cc-dur" style="color:${inst.color || '#FACC15'}">${wet.label}</span>
          </div>
          <div class="fdj-cc-tag">Saved from ${info ? info.name : 'Fart'}</div>
          ${miniWaveHtml(info ? info.peaks : null, inst.color || '#FACC15')}
          <div class="fdj-cc-actions">
            <button class="fdj-cc-btn is-play" data-act="play" type="button">▶</button>
            <button class="fdj-cc-btn" data-act="edit" type="button">Edit</button>
            <button class="fdj-cc-btn" data-act="pad" type="button">→ Pad</button>
            <button class="fdj-cc-btn" data-act="scratch" type="button">💿</button>
            <button class="fdj-cc-btn is-del" data-act="del" type="button">🗑</button>
          </div>
        `;
        card.querySelector('[data-act="play"]').addEventListener('click', () => engine.playInstrument(inst, { solo: true }));
        card.querySelector('[data-act="edit"]').addEventListener('click', () => loadPadIntoMold(inst));
        card.querySelector('[data-act="pad"]').addEventListener('click', () => putSampleOnActivePad(inst, true));
        card.querySelector('[data-act="scratch"]').addEventListener('click', () => {
          state.scratchFartKey = inst.id;
          switchTab('dj');
          showToast(`Loaded "${inst.name}" onto DJ Scratch!`);
        });
        card.querySelector('[data-act="del"]').addEventListener('click', () => {
          state.savedInstruments = state.savedInstruments.filter((x) => x.id !== inst.id);
          if (state.mold.editingSavedId === inst.id) state.mold.editingSavedId = null;
          persist(); updateMineCounts(); renderCrateGrid(); renderScratchSelect(); syncMoldUI();
          showToast(`Deleted "${inst.name}"`);
        });
        grid.appendChild(card);
      });
      return;
    }

    const items = state.manifest.filter((s) => {
      if (state.crateFilter === 'short' && s.durationSec >= 0.55) return false;
      if (state.crateFilter === 'mid' && (s.durationSec < 0.55 || s.durationSec >= 1.25)) return false;
      if (state.crateFilter === 'long' && s.durationSec < 1.25) return false;
      if (q) {
        const hay = `${s.name} ${(s.meta && s.meta.profileTag) || ''} ${(s.meta && s.meta.pitchLabel) || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    items.forEach((s, idx) => {
      const card = document.createElement('div');
      card.className = 'fdj-crate-card' + (s.filename === state.mold.sampleFilename && !state.mold.editingSavedId ? ' is-selected' : '');
      const tag = (s.meta && s.meta.profileTag) || (s.meta && s.meta.pitchLabel) || s.ext.toUpperCase();
      card.innerHTML = `
        <div class="fdj-cc-top">
          <span class="fdj-cc-name">${SHORT_ICONS[idx % SHORT_ICONS.length]} ${s.name}</span>
          <span class="fdj-cc-dur">${fmtDur(s.durationSec)}</span>
        </div>
        <div class="fdj-cc-tag">${tag}</div>
        ${miniWaveHtml(s.peaks, '#38BDF8')}
        <div class="fdj-cc-actions">
          <button class="fdj-cc-btn is-play" data-act="play" type="button">▶</button>
          <button class="fdj-cc-btn" data-act="mold" type="button">Mold</button>
          <button class="fdj-cc-btn" data-act="pad" type="button">→ Pad</button>
        </div>
      `;
      card.querySelector('[data-act="play"]').addEventListener('click', () => {
        engine.playRawSample(s.filename);
      });
      card.querySelector('[data-act="mold"]').addEventListener('click', async () => {
        state.mold.editingSavedId = null;
        state.mold.sampleFilename = s.filename;
        state.mold.sampleName = s.name;
        state.mold.params = defaultParams();
        state.mold.activePresetId = 'natural';
        $('inp-inst-name').value = '';
        syncMoldUI();
        renderCrateGrid();
        await bakeMoldDraft();
        playMoldDraft();
      });
      card.querySelector('[data-act="pad"]').addEventListener('click', () => putSampleOnActivePad(s, false));
      grid.appendChild(card);
    });
  }

  async function putSampleOnActivePad(item, isSaved) {
    if (state.activeBank === 'mine') state.activeBank = 'hits';
    const list = state.banks[state.activeBank] || state.banks.hits;
    const pad = list.find((p) => p.id === state.selectedPadId) || list[0];
    if (!pad) return;
    pad.sampleFilename = item.filename || item.sampleFilename;
    pad.name = isSaved ? item.name : item.name.split(' ').slice(0, 2).join(' ');
    if (isSaved) {
      pad.ico = item.ico || '⭐';
      pad.color = item.color || '#FACC15';
      pad.params = clone(item.params || defaultParams());
    } else {
      pad.params = defaultParams();
    }
    try {
      await engine.loadSampleBuffer(pad.sampleFilename);
      engine.bakeInstrument(pad);
      engine.playInstrumentSync(pad, { solo: true });
    } catch (_) {
      showToast('Format unsupported on this device');
      return;
    }
    persist(); renderPads(); syncPadStrip(); renderScratchSelect();
    showToast(`Put "${pad.name}" on pad!`);
  }

  /* ================================================================
     MODAL: ALL 48 + MINE SWAP PICKER
  ================================================================ */
  function openPickerModal(title, cat = 'all') {
    $('picker-title').textContent = title;
    state.pickerCat = cat;
    state.pickerQuery = '';
    $('inp-picker-search').value = '';
    document.querySelectorAll('#fart-cat-tabs .fdj-seg-btn').forEach((x) => x.classList.toggle('is-active', x.dataset.cat === cat));
    renderFartPickerGrid();
    $('modal-fart-picker').classList.remove('hidden');
  }

  function bindPickerModal() {
    document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => $(b.dataset.close).classList.add('hidden')));
    document.querySelectorAll('#fart-cat-tabs .fdj-seg-btn').forEach((b) => {
      b.addEventListener('click', () => {
        state.pickerCat = b.dataset.cat;
        document.querySelectorAll('#fart-cat-tabs .fdj-seg-btn').forEach((x) => x.classList.toggle('is-active', x === b));
        renderFartPickerGrid();
      });
    });
    $('inp-picker-search').addEventListener('input', (e) => {
      state.pickerQuery = e.target.value.trim().toLowerCase();
      renderFartPickerGrid();
    });
  }

  function renderFartPickerGrid() {
    const grid = $('fart-picker-grid'); if (!grid) return;
    grid.innerHTML = '';
    const q = state.pickerQuery;
    const activePad = getPad(state.selectedPadId);

    if (state.pickerCat === 'mine') {
      const items = state.savedInstruments.filter((x) => !q || x.name.toLowerCase().includes(q));
      if (!items.length) {
        grid.innerHTML = `<div class="fdj-empty-mine" style="grid-column:1/-1"><b>No saved instruments yet</b><span>Go to Lab to mold &amp; save your own!</span></div>`;
        return;
      }
      items.forEach((inst) => {
        const tile = document.createElement('div');
        tile.className = 'fdj-tile';
        tile.innerHTML = `
          <div class="fdj-tile-top"><span>${inst.ico || '⭐'} ${inst.name}</span><span class="fdj-cc-dur">${getWetnessInfo((inst.params && inst.params.wetness) || 0).label}</span></div>
          <div class="fdj-tile-btns">
            <button class="fdj-cc-btn is-play" type="button">▶</button>
            <button class="fdj-cc-btn" type="button">Use on Pad</button>
          </div>
        `;
        tile.querySelector('.is-play').addEventListener('click', () => engine.playInstrument(inst, { solo: true }));
        tile.querySelectorAll('.fdj-cc-btn')[1].addEventListener('click', async () => {
          await putSampleOnActivePad(inst, true);
          $('modal-fart-picker').classList.add('hidden');
        });
        grid.appendChild(tile);
      });
      return;
    }

    const items = state.manifest.filter((s) => {
      if (state.pickerCat === 'short' && s.durationSec >= 0.55) return false;
      if (state.pickerCat === 'med' && (s.durationSec < 0.55 || s.durationSec >= 1.25)) return false;
      if (state.pickerCat === 'long' && s.durationSec < 1.25) return false;
      if (q) {
        const hay = `${s.name} ${(s.meta && s.meta.profileTag) || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    items.forEach((s) => {
      const tile = document.createElement('div');
      tile.className = 'fdj-tile' + (activePad && s.filename === activePad.sampleFilename ? ' is-active' : '');
      const tag = (s.meta && s.meta.profileTag) || s.ext.toUpperCase();
      tile.innerHTML = `
        <div class="fdj-tile-top"><span>${s.name}</span><span class="fdj-cc-dur">${fmtDur(s.durationSec)}</span></div>
        <div class="fdj-tile-sub">${tag}</div>
        <div class="fdj-tile-btns">
          <button class="fdj-cc-btn is-play" type="button">▶</button>
          <button class="fdj-cc-btn" type="button">Use</button>
        </div>
      `;
      tile.querySelector('.is-play').addEventListener('click', (e) => {
        e.stopPropagation();
        engine.playRawSample(s.filename);
      });
      tile.querySelectorAll('.fdj-cc-btn')[1].addEventListener('click', async () => {
        await putSampleOnActivePad(s, false);
        $('modal-fart-picker').classList.add('hidden');
      });
      grid.appendChild(tile);
    });
  }

  /* ================================================================
     TAB 3: DJ BOOTH (TRUE BIDIRECTIONAL SCRATCH ENGINE!)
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
      state.tracks.forEach((t) => {
        const o = document.createElement('option');
        o.value = t.id;
        o.textContent = `${t.tag === 'CLEAN BEAT' ? '🎵 ' : '🔥 '}${t.name}`;
        if (t.id === state.decks[w].trackId) o.selected = true;
        sel.appendChild(o);
      });
    });
  }
  function renderScratchSelect() {
    const sel = $('select-scratch-fart'); if (!sel) return;
    sel.innerHTML = '';
    if (state.savedInstruments.length) {
      const gMine = document.createElement('optgroup');
      gMine.label = '⭐ My Saved Farts';
      state.savedInstruments.forEach((inst) => {
        const o = document.createElement('option');
        o.value = inst.id; o.textContent = `${inst.ico || '⭐'} ${inst.name}`;
        if (o.value === state.scratchFartKey) o.selected = true;
        gMine.appendChild(o);
      });
      sel.appendChild(gMine);
    }
    const gHits = document.createElement('optgroup');
    gHits.label = '🔥 Quick Pads';
    (state.banks.hits || []).forEach((p) => {
      const o = document.createElement('option');
      o.value = p.id; o.textContent = `${p.ico} ${p.name}`;
      if (o.value === state.scratchFartKey) o.selected = true;
      gHits.appendChild(o);
    });
    sel.appendChild(gHits);

    if (state.manifest.length) {
      const gAll = document.createElement('optgroup');
      gAll.label = '📦 All 48 Real Farts';
      state.manifest.forEach((s) => {
        const o = document.createElement('option');
        o.value = 'file:' + s.filename;
        o.textContent = `${s.name} (${fmtDur(s.durationSec)})`;
        if (o.value === state.scratchFartKey) o.selected = true;
        gAll.appendChild(o);
      });
      sel.appendChild(gAll);
    }
  }

  async function resolveScratchInst() {
    const key = state.scratchFartKey || '';
    if (key.startsWith('file:')) {
      const filename = key.slice(5);
      await engine.loadSampleBuffer(filename);
      return { id: key, sampleFilename: filename };
    }
    const inst = getInst(key) || (state.banks.hits && state.banks.hits[0]);
    if (inst && !inst.isStudio && inst.sampleFilename) {
      await engine.loadSampleBuffer(inst.sampleFilename);
      if (!engine.getBakedEntry(inst)) engine.bakeInstrument(inst);
    }
    return inst;
  }

  function resolveScratchInstSync() {
    const key = state.scratchFartKey || '';
    if (key.startsWith('file:')) {
      return { id: key, sampleFilename: key.slice(5) };
    }
    return getInst(key) || (state.banks.hits && state.banks.hits[0]);
  }

  function bindDJ() {
    document.querySelectorAll('.fdj-dj-focus-bar .fdj-seg-btn').forEach((b) => {
      b.addEventListener('click', () => {
        state.djView = b.dataset.djview;
        $('dj-grid').dataset.view = state.djView;
        document.querySelectorAll('.fdj-dj-focus-bar .fdj-seg-btn').forEach((x) => x.classList.toggle('is-active', x === b));
      });
    });
    $('select-scratch-fart').addEventListener('change', async (e) => {
      state.scratchFartKey = e.target.value;
      const inst = await resolveScratchInst();
      if (inst) {
        engine.ensureScratchPair(inst);
        engine.playAutoScratch('wikka', inst);
      }
    });
    $('btn-sync-decks').addEventListener('click', () => {
      const tA = getTrack(state.decks.A.trackId);
      const tB = getTrack(state.decks.B.trackId);
      const next = Math.max(0.65, Math.min(1.45, (tA.bpm * state.decks.A.tempo) / Math.max(1, tB.bpm)));
      state.decks.B.tempo = next; state.decks.B.step = state.decks.A.step;
      $('rng-deck-b-tempo').value = next.toFixed(2);
      const btn = $('btn-sync-decks'); btn.textContent = 'SYNC ✓'; setTimeout(() => { btn.textContent = 'SYNC'; }, 850);
    });
    $('btn-swap-decks').addEventListener('click', () => {
      const tmp = state.decks.A.trackId; state.decks.A.trackId = state.decks.B.trackId; state.decks.B.trackId = tmp;
      renderDeckSelects(); drawVinyl('A'); drawVinyl('B');
    });
    ['A', 'B'].forEach((w) => {
      const lw = w.toLowerCase();
      $('select-deck-' + lw).addEventListener('change', (e) => { state.decks[w].trackId = e.target.value; drawVinyl(w); });
      $(`btn-deck-${lw}-play`).addEventListener('click', () => toggleDeck(w));
      $(`rng-deck-${lw}-tempo`).addEventListener('input', (e) => { state.decks[w].tempo = Number(e.target.value); });
      $(`rng-deck-${lw}-filter`).addEventListener('input', (e) => {
        ensureDeckBuses();
        const v = Number(e.target.value); const f = state.decks[w].bus.filter;
        if (Math.abs(v) < 0.06) { f.type = 'lowpass'; f.frequency.value = 18000; }
        else if (v < 0) { f.type = 'lowpass'; f.frequency.value = 180 + Math.pow(1 + v, 2.2) * 9000; }
        else { f.type = 'highpass'; f.frequency.value = 140 + Math.pow(v, 2.0) * 3200; }
      });
      bindScratch(w);
    });
    $('rng-xfader').addEventListener('input', (e) => applyCrossfader(Number(e.target.value)));
    document.querySelectorAll('.fdj-drop-btn').forEach((b) => {
      b.addEventListener('click', async () => {
        const inst = await resolveScratchInst();
        if (inst) engine.playAutoScratch(b.dataset.macro, inst);
        if (b.dataset.macro === 'backspin') {
          state.decks.A.angle -= 5.2; drawVinyl('A');
        }
      });
    });
    $('btn-dj-record').addEventListener('click', async () => {
      const btn = $('btn-dj-record');
      if (!engine.isRecording) {
        try { engine.startRecording(); btn.textContent = '■ STOP'; btn.classList.add('is-recording'); }
        catch (_) { showToast('Recording not supported in this browser'); }
      } else {
        const res = await engine.stopRecording();
        btn.textContent = '● REC'; btn.classList.remove('is-recording');
        if (res && res.blob.size > 0) {
          $('btn-dj-email').disabled = false;
          showToast('Mix recorded! Click ✉ to share.');
        }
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
      showToast('Downloaded your FartDJ Mix!');
    });
  }

  function toggleDeck(w) {
    ensureDeckBuses();
    const d = state.decks[w]; const btn = $(`btn-deck-${w.toLowerCase()}-play`);
    if (d.playing) {
      d.playing = false; clearTimeout(d.timer); d.timer = null; btn.textContent = '▶';
    } else {
      if (!d.needleDown) { d.needleDown = true; engine.playNeedleDrop(); }
      d.playing = true; btn.textContent = '■'; tickDeck(w);
    }
    drawVinyl(w);
  }
  function tickDeck(w) {
    const d = state.decks[w]; if (!d.playing) return;
    const trk = getTrack(d.trackId);
    // When hand holds the record (scratching), pause beat groove under that deck!
    if (d.needleDown && !d.scratching) {
      d.step = (d.step + 1) % 16;
      trk.lanes.forEach((l) => {
        if (l.mute) return;
        const c = l.steps[d.step];
        if (c && c.active) {
          engine.playInstrumentSync(getInst(l.instId), { velocity: c.velocity || 0.85, semitoneOffset: c.semi || 0, destNode: d.bus.input });
        }
      });
    }
    const baseMs = (60000 / Math.max(60, trk.bpm * d.tempo)) / 4;
    const swing = trk.swing || 0;
    const stepMs = d.step % 2 === 0 ? baseMs * (1 + swing) : baseMs * (1 - swing);
    d.timer = setTimeout(() => tickDeck(w), Math.max(40, stepMs));
  }

  function drawVinyl(w) {
    const canvas = $('canvas-vinyl-' + w.toLowerCase()); if (!canvas) return;
    const ctx = canvas.getContext('2d'); const W = canvas.width, H = canvas.height, cx = 132, cy = 130, r = 108;
    const d = state.decks[w]; const trk = getTrack(d.trackId); const accent = w === 'A' ? '#38BDF8' : '#8B5CF6';

    const metal = ctx.createLinearGradient(0, 0, W, H);
    metal.addColorStop(0, '#363E4D'); metal.addColorStop(1, '#1A202C');
    ctx.fillStyle = metal; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = d.scratching ? accent : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = d.scratching ? 3 : 2;
    ctx.strokeRect(2, 2, W - 4, H - 4);

    // Top-right badge
    ctx.fillStyle = '#0B1220'; ctx.fillRect(W - 70, 10, 58, 18);
    ctx.fillStyle = d.scratching ? '#FACC15' : '#E2E8F0';
    ctx.font = '800 8px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(d.scratching ? (d.scratchDir >= 0 ? '↻ FWD' : '↺ REV') : 'FartDJ', W - 41, 22);

    // Platter ring glow when scratching!
    if (d.scratching) {
      ctx.save();
      ctx.strokeStyle = accent;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 16;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(cx, cy, r + 5, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#090D16'; ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 36; i++) {
      const sa = (i / 36) * Math.PI * 2 + d.angle;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(226,232,240,0.45)' : 'rgba(148,163,184,0.22)';
      ctx.beginPath(); ctx.arc(cx + Math.cos(sa) * (r + 1), cy + Math.sin(sa) * (r + 1), 1.4, 0, Math.PI * 2); ctx.fill();
    }

    ctx.save(); ctx.translate(cx, cy); ctx.rotate(d.angle);
    ctx.fillStyle = '#070B12'; ctx.beginPath(); ctx.arc(0, 0, r - 2, 0, Math.PI * 2); ctx.fill();
    for (let gr = r * 0.42; gr < r - 6; gr += 4) {
      ctx.strokeStyle = d.scratching ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, gr, 0, Math.PI * 2); ctx.stroke();
    }
    // Label: banner cleanly ABOVE spindle, track name cleanly BELOW spindle!
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(0, 0, r * 0.39, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#081226'; ctx.beginPath(); ctx.roundRect(-29, -24, 58, 13, 3); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 7px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(d.scratching ? 'SCRATCH!' : 'FARTDJ', 0, -15);
    ctx.fillStyle = '#05111F'; ctx.font = '800 6.8px Plus Jakarta Sans, sans-serif';
    ctx.fillText((trk.name || '').slice(0, 15), 0, 21);
    // Bold bright marker stripe so spinning & scratching angle is super obvious!
    ctx.strokeStyle = '#FACC15'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -r * 0.40); ctx.lineTo(0, -r + 5); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, r * 0.40); ctx.lineTo(0, r - 12); ctx.stroke();
    ctx.fillStyle = '#0F172A'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#CBD5E1'; ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Subtle cue when deck is idle
    if (!d.playing && !d.scratching) {
      ctx.fillStyle = 'rgba(250,204,21,0.88)';
      ctx.font = '800 8px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('GRAB TO SCRATCH', 10, H - 10);
    }

    // Interactive S-arm Tonearm
    const armA = d.needleDown ? (0.34 + ((Math.max(0, d.step) % 16) / 16) * 0.22) : -0.08;
    ctx.save(); ctx.translate(W - 42, 62);
    ctx.strokeStyle = d.needleDown ? 'rgba(34,197,94,0.45)' : 'rgba(250,204,21,0.55)';
    ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.rotate(armA);
    ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 48); ctx.bezierCurveTo(0, 82, -18, 92, -22, 128); ctx.stroke();
    ctx.fillStyle = '#111827'; ctx.fillRect(-29, 128, 14, 22);
    ctx.fillStyle = d.needleDown ? '#22C55E' : '#FACC15'; ctx.fillRect(-26, 144, 8, 5);
    ctx.restore();

    ctx.fillStyle = d.needleDown ? 'rgba(34,197,94,0.85)' : 'rgba(250,204,21,0.92)';
    ctx.font = '800 8px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(d.needleDown ? 'NEEDLE ON' : 'DROP ARM', W - 10, H - 10);
  }

  function bindScratch(w) {
    const c = $('canvas-vinyl-' + w.toLowerCase());
    const d = state.decks[w];
    const CX = 132, CY = 130;

    const localPt = (e) => {
      const r = c.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) / r.width) * c.width,
        y: ((e.clientY - r.top) / r.height) * c.height,
      };
    };
    const ang = (pt) => Math.atan2(pt.y - CY, pt.x - CX);

    c.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      c.setPointerCapture(e.pointerId);
      ensureDeckBuses();
      engine.unlockAudio();
      const pt = localPt(e);

      if (pt.x > c.width * 0.74) {
        d.draggingArm = true;
        return;
      }

      d.scratching = true;
      d.lastAngle = ang(pt);
      d.lastMoveTime = performance.now();
      d.scratchDir = 1;
      const inst = resolveScratchInstSync();
      engine.beginScratch(inst, null);
      drawVinyl(w);
    });

    c.addEventListener('pointermove', (e) => {
      const pt = localPt(e);
      if (d.draggingArm) {
        if (pt.x < c.width * 0.76) {
          const dist = Math.hypot(pt.x - CX, pt.y - CY);
          const norm = Math.max(0, Math.min(1, 1 - (dist - 40) / 72));
          d.step = Math.floor(norm * 15);
          if (!d.needleDown) { d.needleDown = true; engine.playNeedleDrop(); }
          drawVinyl(w);
        }
        return;
      }
      if (!d.scratching) return;

      const a = ang(pt);
      let delta = a - d.lastAngle;
      if (delta > Math.PI) delta -= Math.PI * 2;
      if (delta < -Math.PI) delta += Math.PI * 2;

      const now = performance.now();
      const dtSec = Math.max(0.008, (now - d.lastMoveTime) / 1000);
      d.lastMoveTime = now;
      d.lastAngle = a;
      d.angle += delta;

      const velocity = delta / dtSec; // rad/sec (+ forward, - reverse!)
      if (Math.abs(velocity) > 0.25) d.scratchDir = velocity >= 0 ? 1 : -1;
      engine.updateScratch(velocity);
      drawVinyl(w);
    });

    const end = (e) => {
      if (d.draggingArm) {
        const pt = localPt(e);
        d.draggingArm = false;
        if (pt.x > c.width * 0.74) {
          d.needleDown = !d.needleDown;
          if (d.needleDown) {
            engine.playNeedleDrop();
            if (!d.playing) toggleDeck(w);
          }
        }
        drawVinyl(w);
      }
      if (d.scratching) {
        d.scratching = false;
        engine.endScratch();
        drawVinyl(w);
      }
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
  }

  function startAnimLoop() {
    let last = performance.now();
    function tick(now) {
      const dt = (now - last) / 1000; last = now;
      if (state.tab === 'dj') {
        ['A', 'B'].forEach((w) => {
          const d = state.decks[w];
          if (d.playing && !d.scratching) {
            d.angle += dt * 1.9 * d.tempo;
            drawVinyl(w);
          }
        });
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  window.addEventListener('DOMContentLoaded', init);
})();
