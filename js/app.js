/**
 * FartDJ — Live Fart Pads + Beat Bus Edition
 * Real farts are the front-and-center playable star; real club beats ride underneath as the bus!
 */
(function () {
  'use strict';

  const { getWetnessInfo, FartSynthEngine, DEFAULT_INSTRUMENTS, DEFAULT_TRACKS } = window.FartDJ;
  const engine = new FartSynthEngine();

  const KEY_PADS = 'fartdj_pads_v1';
  const KEY_TRK = 'fartdj_bus_trk_v1';

  // 8 iconic real farts loaded on the big center-stage pads by default!
  const DEFAULT_PADS = [
    { id: 'pad_0', name: 'Bullfrog', ico: '🐸', color: '#22C55E', sampleFilename: '558488__jixolros__small-realpoot110-bullfrog.wav', params: { trimStart: 0, trimEnd: 1, pitch: 0, decay: 0.45, stretch: 1.0, wetness: 0.42, drive: 0.18, oscillations: 0.65, filterType: 'lowpass', filterFreq: 3200, arpMode: 'off', envelope: [1, 0.95, 0.85, 0.6, 0.1], pitchCurve: [0, 0, 0, 0, 0] } },
    { id: 'pad_1', name: 'Ripper', ico: '💥', color: '#F97316', sampleFilename: '846007__mellonius__ripper.wav', params: { trimStart: 0, trimEnd: 1, pitch: 0, decay: 0.42, stretch: 1.0, wetness: 0.35, drive: 0.28, oscillations: 0.55, filterType: 'lowpass', filterFreq: 3800, arpMode: 'off', envelope: [1, 0.95, 0.85, 0.55, 0.1], pitchCurve: [0, 0, 0, 0, 0] } },
    { id: 'pad_2', name: 'Harley', ico: '🏍️', color: '#38BDF8', sampleFilename: '523930__moondogg__harley-davidson.m4a', params: { trimStart: 0, trimEnd: 1, pitch: -2, decay: 0.95, stretch: 1.0, wetness: 0.45, drive: 0.32, oscillations: 0.72, filterType: 'lowpass', filterFreq: 3000, arpMode: 'off', envelope: [1, 0.95, 0.88, 0.65, 0.15], pitchCurve: [0, 0, 0, 0, 0] } },
    { id: 'pad_3', name: 'Big Poot', ico: '💣', color: '#8B5CF6', sampleFilename: '558128__jixolros__big-realpoot101.wav', params: { trimStart: 0, trimEnd: 1, pitch: -3, decay: 0.65, stretch: 1.0, wetness: 0.32, drive: 0.28, oscillations: 0.5, filterType: 'lowpass', filterFreq: 2600, arpMode: 'off', envelope: [1, 0.95, 0.85, 0.55, 0.1], pitchCurve: [0, 0, 0, 0, 0] } },
    { id: 'pad_4', name: 'Skid', ico: '🎺', color: '#FACC15', sampleFilename: '525113__javonninathanotero__skiddingfart.wav', params: { trimStart: 0, trimEnd: 1, pitch: 2, decay: 0.55, stretch: 1.0, wetness: 0.3, drive: 0.22, oscillations: 0.6, filterType: 'lowpass', filterFreq: 3400, arpMode: 'up', envelope: [1, 0.9, 0.75, 0.45, 0.08], pitchCurve: [0, 0, 0, 0, 0] } },
    { id: 'pad_5', name: 'Zort', ico: '⚡', color: '#FB7185', sampleFilename: '324451__baturkmez__zort2.mp3', params: { trimStart: 0, trimEnd: 1, pitch: 0, decay: 0.65, stretch: 1.0, wetness: 0.48, drive: 0.25, oscillations: 0.62, filterType: 'lowpass', filterFreq: 3600, arpMode: 'off', envelope: [1, 0.95, 0.8, 0.5, 0.1], pitchCurve: [0, 0, 0, 0, 0] } },
    { id: 'pad_6', name: 'Chair', ico: '🪑', color: '#14B8A6', sampleFilename: '266450__ezcah__chair-fart.wav', params: { trimStart: 0, trimEnd: 1, pitch: 0, decay: 0.7, stretch: 1.0, wetness: 0.28, drive: 0.22, oscillations: 0.55, filterType: 'lowpass', filterFreq: 3200, arpMode: 'off', envelope: [1, 0.92, 0.82, 0.52, 0.1], pitchCurve: [0, 0, 0, 0, 0] } },
    { id: 'pad_7', name: 'Classic', ico: '👑', color: '#E2E8F0', sampleFilename: '879761__binaryoptionsindicatorsignals__fart-classic.mp3', params: { trimStart: 0, trimEnd: 1, pitch: 0, decay: 0.35, stretch: 1.0, wetness: 0.25, drive: 0.2, oscillations: 0.5, filterType: 'lowpass', filterFreq: 4200, arpMode: 'off', envelope: [1, 0.9, 0.7, 0.4, 0.05], pitchCurve: [0, 0, 0, 0, 0] } },
  ];

  // Put Pure Real Beats FIRST so farts pop hilariously over real music!
  const ORDERED_DEFAULT_TRACKS = [
    ...DEFAULT_TRACKS.filter((t) => t.tag === 'NO FARTS'),
    ...DEFAULT_TRACKS.filter((t) => t.tag !== 'NO FARTS'),
  ];

  const state = {
    tab: 'pads',
    manifest: [],
    instruments: clone(DEFAULT_INSTRUMENTS),
    tracks: loadStored(KEY_TRK, ORDERED_DEFAULT_TRACKS),
    pads: loadStored(KEY_PADS, DEFAULT_PADS),
    selectedPadId: 'pad_0',
    activeTrackId: null,
    fartCat: 'short',

    // Bus playback & live fart overdub
    busPlaying: false,
    busStep: -1,
    busTimer: null,
    overdub: false,

    // DJ Booth
    djView: 'both',
    xfader: 0.5,
    decks: {
      A: { trackId: null, playing: false, needleDown: true, step: -1, timer: null, bus: null, tempo: 1.0, angle: 0, scratching: false, draggingArm: false, lastAngle: 0, lastChirp: 0 },
      B: { trackId: null, playing: false, needleDown: true, step: -1, timer: null, bus: null, tempo: 1.0, angle: 0, scratching: false, draggingArm: false, lastAngle: 0, lastChirp: 0 },
    },
  };

  function $(id) { return document.getElementById(id); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function loadStored(k, fb) {
    try { const r = localStorage.getItem(k); if (r) { const p = JSON.parse(r); if (Array.isArray(p) && p.length) return p; } } catch (_) {}
    return clone(fb);
  }
  function persist() {
    try {
      localStorage.setItem(KEY_PADS, JSON.stringify(state.pads));
      localStorage.setItem(KEY_TRK, JSON.stringify(state.tracks));
    } catch (_) {}
  }
  function getPad(id) { return state.pads.find((p) => p.id === id) || state.pads[0]; }
  function getInst(id) { return state.instruments.find((i) => i.id === id) || state.pads.find((p) => p.id === id) || state.instruments[0]; }
  function getTrack(id) { return state.tracks.find((t) => t.id === id) || state.tracks[0]; }

  function updateAudioPill(ok, label) {
    const el = $('audio-pill');
    if (el) el.textContent = ok ? 'ON' : (label ? String(label).slice(0, 4).toUpperCase() : 'TAP');
  }

  /* ================================================================
     INIT & SPLASH
  ================================================================ */
  async function init() {
    state.activeTrackId = state.tracks[0].id;
    state.decks.A.trackId = state.tracks[0].id;
    state.decks.B.trackId = (state.tracks[1] || state.tracks[0]).id;

    engine.onAudioStateChange = (ok, s) => updateAudioPill(ok, s);

    $('btn-enter-studio').addEventListener('click', async () => {
      engine.unlockAudio();
      engine.playTestBeep();
      $('splash-screen').classList.add('hidden');
      drawVinyl('A'); drawVinyl('B');
      await preloadAll();
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) engine.setPlaybackAudioSession();
    });

    bindNav();
    bindPadsAndBus();
    bindDJ();
    bindModals();

    renderBusSelect();
    renderStepDots();
    renderPads();
    syncPadStrip();
    renderDeckSelects();

    try {
      state.manifest = await engine.loadManifest();
      renderFartPickerGrid();
    } catch (e) {
      engine.lastError = String((e && e.message) || e);
      updateAudioPill(false, 'ERR');
    }

    startAnimLoop();
  }

  async function preloadAll() {
    let ok = 0, fail = 0;
    const allItems = [...state.instruments, ...state.pads];
    await Promise.all(allItems.map(async (item) => {
      try {
        if (!item.isStudio && item.sampleFilename) {
          await engine.loadSampleBuffer(item.sampleFilename);
        }
        engine.bakeInstrument(item);
        ok++;
      } catch (e) {
        fail++;
        engine.lastError = String((e && e.message) || e);
      }
    }));
    updateAudioPill(ok > 0, fail > 0 ? `${ok}/${ok + fail}` : 'ON');
  }

  /* ================================================================
     NAV (Stops playback cleanly when switching Pads <-> DJ)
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
        if (t === 'dj') { drawVinyl('A'); drawVinyl('B'); }
      });
    });

    $('btn-audio-beep').addEventListener('click', () => {
      const info = engine.playTestBeep();
      updateAudioPill(info.state === 'running' && info.loaded > 0, info.loaded > 0 ? 'ON' : `${info.loaded}`);
      const p0 = state.pads[0];
      const played = engine.playInstrumentSync(p0, { solo: true });
      if (!played || info.loaded === 0 || info.err) {
        alert(`Audio: ${info.state}\nManifest: ${info.manifest}\nLoaded: ${info.loaded}\nBaked: ${info.baked}\nFartPlayed: ${played}\nErr: ${info.err || 'none'}`);
      }
    });
  }

  /* ================================================================
     TAB 1: LIVE FART PADS + BEAT BUS
  ================================================================ */
  function bindPadsAndBus() {
    $('select-bus-track').addEventListener('change', (e) => {
      state.activeTrackId = e.target.value;
      $('val-bpm').textContent = getTrack(state.activeTrackId).bpm;
      renderStepDots();
    });
    $('btn-bus-play').addEventListener('click', () => { if (state.busPlaying) stopBus(); else startBus(); });
    $('btn-bpm-down').addEventListener('click', () => changeBpm(-3));
    $('btn-bpm-up').addEventListener('click', () => changeBpm(3));
    $('btn-bus-overdub').addEventListener('click', (e) => {
      state.overdub = !state.overdub;
      e.currentTarget.classList.toggle('is-on', state.overdub);
      if (state.overdub && !state.busPlaying) startBus();
    });
    $('btn-bus-undo').addEventListener('click', () => {
      const trk = getTrack(state.activeTrackId);
      trk.lanes = trk.lanes.filter((l) => !l.isOverdub);
      persist();
      renderStepDots();
    });

    // Quick strip for selected pad
    $('btn-pad-swap').addEventListener('click', () => {
      $('picker-title').textContent = `Swap Fart on "${getPad(state.selectedPadId).name}"`;
      renderFartPickerGrid();
      $('modal-fart-picker').classList.remove('hidden');
    });
    $('btn-tune-down').addEventListener('click', () => tunePad(-1));
    $('btn-tune-up').addEventListener('click', () => tunePad(1));
    document.querySelectorAll('.fdj-note-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const pad = getPad(state.selectedPadId);
        const semi = Number(b.dataset.semi) || 0;
        engine.playInstrumentSync(pad, { solo: true, semitoneOffset: semi });
        recordOverdubIfArmed(pad, semi);
      });
    });
    $('btn-pad-arp').addEventListener('click', () => {
      const pad = getPad(state.selectedPadId);
      const modes = ['off', 'up', 'down', 'bounce'];
      pad.params.arpMode = modes[(modes.indexOf(pad.params.arpMode || 'off') + 1) % modes.length];
      syncPadStrip(); persist();
      engine.playInstrumentSync(pad, { solo: true });
    });
    $('btn-pad-wet').addEventListener('click', () => {
      const pad = getPad(state.selectedPadId);
      const levels = [0.05, 0.30, 0.55, 0.78, 0.96];
      const cur = pad.params.wetness || 0;
      const next = levels.find((l) => l > cur + 0.08) ?? levels[0];
      pad.params.wetness = next;
      engine.bakeInstrument(pad);
      syncPadStrip(); persist();
      engine.playInstrumentSync(pad, { solo: true });
    });
    $('btn-pad-sculpt').addEventListener('click', openSculptModal);
  }

  function tunePad(delta) {
    const pad = getPad(state.selectedPadId);
    pad.params.pitch = Math.max(-18, Math.min(18, (pad.params.pitch || 0) + delta));
    engine.bakeInstrument(pad);
    syncPadStrip(); persist();
    engine.playInstrumentSync(pad, { solo: true });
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
      o.textContent = `${t.tag === 'NO FARTS' ? '🎵 ' : '💨 '}${t.name}`;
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
      const hasFart = trk.lanes.some((l) => l.isOverdub && l.steps[s] && l.steps[s].active);
      d.className = 'fdj-dot' + (s % 4 === 0 ? ' is-beat' : '') + (hasFart ? ' is-has-fart' : '') + (s === state.busStep ? ' is-now' : '');
      d.dataset.s = String(s);
      d.textContent = String(s + 1);
      d.addEventListener('click', () => {
        if (!hasFart) return;
        trk.lanes.forEach((l) => { if (l.isOverdub && l.steps[s]) l.steps[s].active = false; });
        persist(); renderStepDots();
      });
      wrap.appendChild(d);
    }
  }

  function renderPads() {
    const grid = $('fart-pad-grid'); grid.innerHTML = '';
    state.pads.forEach((pad) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fdj-fart-pad' + (pad.id === state.selectedPadId ? ' is-selected' : '');
      btn.style.background = `linear-gradient(145deg, ${pad.color}33, #0E1729)`;
      btn.style.borderColor = pad.id === state.selectedPadId ? '#FACC15' : pad.color;
      const wet = getWetnessInfo(pad.params.wetness || 0);
      const arpTag = pad.params.arpMode && pad.params.arpMode !== 'off' ? ' • ARP' : '';
      btn.innerHTML = `
        <span class="fdj-fart-pad-ico">${pad.ico}</span>
        <span class="fdj-fart-pad-name">${pad.name}</span>
        <span class="fdj-fart-pad-meta" style="color:${pad.color}">${wet.label}${arpTag}</span>
      `;
      btn.addEventListener('pointerdown', () => {
        state.selectedPadId = pad.id;
        syncPadStrip();
        document.querySelectorAll('.fdj-fart-pad').forEach((x) => {
          x.classList.toggle('is-selected', x === btn);
        });
        btn.classList.add('is-hit');
        setTimeout(() => btn.classList.remove('is-hit'), 110);
        engine.playInstrumentSync(pad, { solo: true });
        recordOverdubIfArmed(pad, 0);
      });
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
    const st = Math.round(pad.params.pitch || 0);
    $('val-tune-st').textContent = `${st >= 0 ? '+' : ''}${st}`;
    const arpLabels = { off: 'Arp', up: '↑', down: '↓', bounce: '⇅' };
    $('lbl-pad-arp').textContent = arpLabels[pad.params.arpMode || 'off'];
    $('btn-pad-arp').classList.toggle('is-on', (pad.params.arpMode || 'off') !== 'off');
    $('lbl-pad-wet').textContent = getWetnessInfo(pad.params.wetness || 0).label;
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
    state.busTimer = setTimeout(tickBus, Math.max(45, (60000 / Math.max(60, trk.bpm)) / 4));
  }
  function stopBus() {
    state.busPlaying = false; state.busStep = -1;
    clearTimeout(state.busTimer); state.busTimer = null;
    $('btn-bus-play').textContent = '▶ Beat';
    document.querySelectorAll('#bus-step-dots .is-now').forEach((d) => d.classList.remove('is-now'));
  }

  /* ================================================================
     TAB 2: DJ BOOTH (Twin SL-1200 Turntables + SYNC + Swap)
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
        if (Math.abs(v) < 0.06) { f.type = 'lowpass'; f.frequency.value = 16000; }
        else if (v < 0) { f.type = 'lowpass'; f.frequency.value = 200 + Math.pow(1 + v, 2.2) * 8000; }
        else { f.type = 'highpass'; f.frequency.value = 140 + Math.pow(v, 2.0) * 3200; }
      });
      bindScratch(w);
    });
    $('rng-xfader').addEventListener('input', (e) => applyCrossfader(Number(e.target.value)));
    document.querySelectorAll('.fdj-drop-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const idx = b.dataset.drop === 'airhorn' ? 4 : b.dataset.drop === 'riser' ? 2 : 1;
        engine.playInstrumentSync(state.pads[idx] || state.pads[0], { solo: true });
      });
    });
    $('btn-dj-record').addEventListener('click', async () => {
      const btn = $('btn-dj-record');
      if (!engine.isRecording) { try { engine.startRecording(); btn.textContent = '■ STOP'; btn.classList.add('is-recording'); } catch (_) {} }
      else { const res = await engine.stopRecording(); btn.textContent = '● REC'; btn.classList.remove('is-recording'); if (res && res.blob.size > 0) $('btn-dj-email').disabled = false; }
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
    const d = state.decks[w]; const btn = $(`btn-deck-${w.toLowerCase()}-play`);
    if (d.playing) { d.playing = false; clearTimeout(d.timer); d.timer = null; btn.textContent = '▶'; }
    else {
      if (!d.needleDown) { d.needleDown = true; engine.playNeedleDrop(); }
      d.playing = true; btn.textContent = '■'; tickDeck(w);
    }
    drawVinyl(w);
  }
  function tickDeck(w) {
    const d = state.decks[w]; if (!d.playing) return;
    const trk = getTrack(d.trackId); d.step = (d.step + 1) % 16;
    if (d.needleDown) {
      trk.lanes.forEach((l) => {
        if (l.mute) return; const c = l.steps[d.step];
        if (c && c.active) engine.playInstrumentSync(getInst(l.instId), { velocity: c.velocity || 0.85, semitoneOffset: c.semi || 0, destNode: d.bus.input });
      });
    }
    d.timer = setTimeout(() => tickDeck(w), Math.max(45, (60000 / Math.max(60, trk.bpm * d.tempo)) / 4));
  }
  function drawVinyl(w) {
    const canvas = $('canvas-vinyl-' + w.toLowerCase()); if (!canvas) return;
    const ctx = canvas.getContext('2d'); const W = canvas.width, H = canvas.height, cx = 132, cy = H / 2, r = 108;
    const d = state.decks[w]; const trk = getTrack(d.trackId); const accent = w === 'A' ? '#38BDF8' : '#8B5CF6';
    const metal = ctx.createLinearGradient(0, 0, W, H); metal.addColorStop(0, '#363E4D'); metal.addColorStop(1, '#1A202C');
    ctx.fillStyle = metal; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 2; ctx.strokeRect(2, 2, W - 4, H - 4);
    ctx.fillStyle = '#0B1220'; ctx.fillRect(W - 70, 10, 58, 18);
    ctx.fillStyle = '#E2E8F0'; ctx.font = '800 8px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('FartDJ', W - 41, 22);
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
    // Interactive draggable S-arm tonearm! Lift off to rest, drop on outer/mid/inner groove!
    const armA = d.needleDown ? (0.34 + ((Math.max(0, d.step) % 16) / 16) * 0.22) : -0.08;
    ctx.save(); ctx.translate(W - 42, 62);
    // Subtle gold ring cue around pivot showing tonearm is interactive
    ctx.strokeStyle = d.needleDown ? 'rgba(34,197,94,0.45)' : 'rgba(250,204,21,0.55)';
    ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.rotate(armA);
    ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 48); ctx.bezierCurveTo(0, 82, -18, 92, -22, 128); ctx.stroke();
    ctx.fillStyle = '#111827'; ctx.fillRect(-29, 128, 14, 22);
    ctx.fillStyle = d.needleDown ? '#22C55E' : '#FACC15'; ctx.fillRect(-26, 144, 8, 5);
    ctx.restore();
    // Tiny label cue for tonearm lift/drop
    ctx.fillStyle = d.needleDown ? 'rgba(34,197,94,0.85)' : 'rgba(250,204,21,0.92)';
    ctx.font = '800 8px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(d.needleDown ? 'NEEDLE ON' : 'DROP ARM', W - 10, H - 10);
  }
  function bindScratch(w) {
    const c = $('canvas-vinyl-' + w.toLowerCase()); const d = state.decks[w];
    const localPt = (e) => {
      const r = c.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
    };
    const ang = (e) => { const r = c.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)); };

    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
      const pt = localPt(e);
      // Right-hand side of deck = Tonearm / Drop the Needle!
      if (pt.x > c.width * 0.72) {
        d.draggingArm = true;
        return;
      }
      d.scratching = true;
      d.lastAngle = ang(e);
    });
    c.addEventListener('pointermove', (e) => {
      if (d.draggingArm) {
        const pt = localPt(e);
        if (pt.x < c.width * 0.76) {
          // Dropping/dragging needle across outer -> inner groove seeks step 0..15!
          const distFromCenter = Math.hypot(pt.x - 132, pt.y - c.height / 2);
          const norm = Math.max(0, Math.min(1, 1 - (distFromCenter - 40) / 72));
          d.step = Math.floor(norm * 15);
          if (!d.needleDown) { d.needleDown = true; engine.playNeedleDrop(); }
          drawVinyl(w);
        }
        return;
      }
      if (!d.scratching) return;
      const a = ang(e); let delta = a - d.lastAngle;
      if (delta > Math.PI) delta -= Math.PI * 2; if (delta < -Math.PI) delta += Math.PI * 2;
      d.angle += delta; d.lastAngle = a;
      if (Math.abs(delta) > 0.045 && performance.now() - d.lastChirp > 75) {
        d.lastChirp = performance.now();
        // Scratch using the track's actual fart/lead instrument!
        const trk = getTrack(d.trackId);
        const fartLane = trk.lanes.find((l) => !getInst(l.instId).isStudio) || trk.lanes[0];
        const scratchInst = fartLane ? getInst(fartLane.instId) : state.pads[0];
        engine.playScratchChirp(delta * 9, scratchInst);
      }
      drawVinyl(w);
    });
    const end = (e) => {
      if (d.draggingArm) {
        const pt = localPt(e);
        d.draggingArm = false;
        // Quick tap on tonearm toggles needle lifted/dropped with vinyl crackle!
        if (pt.x > c.width * 0.72) {
          d.needleDown = !d.needleDown;
          if (d.needleDown) {
            engine.playNeedleDrop();
            if (!d.playing) toggleDeck(w);
          }
        }
        drawVinyl(w);
      }
      d.scratching = false;
    };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
  }

  /* ================================================================
     MODALS: 48-Fart Swap Picker & Quick Sculpt Sheet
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
    const syncSculpt = () => {
      const pad = getPad(state.selectedPadId);
      pad.params.stretch = Number($('rng-sculpt-stretch').value);
      pad.params.wetness = Number($('rng-sculpt-wet').value);
      pad.params.drive = Number($('rng-sculpt-drive').value);
      pad.params.oscillations = Number($('rng-sculpt-osc').value);
      engine.bakeInstrument(pad);
      drawSculptWave();
      syncPadStrip();
      persist();
    };
    ['rng-sculpt-stretch', 'rng-sculpt-wet', 'rng-sculpt-drive', 'rng-sculpt-osc'].forEach((id) => {
      $(id).addEventListener('input', syncSculpt);
    });
    $('btn-sculpt-raw').addEventListener('click', () => engine.playRawSample(getPad(state.selectedPadId).sampleFilename));
    $('btn-sculpt-play').addEventListener('click', () => engine.playInstrumentSync(getPad(state.selectedPadId), { solo: true }));
  }

  function renderFartPickerGrid() {
    const grid = $('fart-picker-grid'); grid.innerHTML = '';
    const pad = getPad(state.selectedPadId);
    const items = state.manifest.filter((s) => {
      if (state.fartCat === 'short') return s.durationSec < 0.55;
      if (state.fartCat === 'med') return s.durationSec >= 0.55 && s.durationSec < 1.25;
      if (state.fartCat === 'long') return s.durationSec >= 1.25;
      return true;
    });
    items.forEach((s) => {
      const b = document.createElement('button');
      b.className = 'fdj-tile' + (s.filename === pad.sampleFilename ? ' is-active' : '');
      b.textContent = s.name;
      b.addEventListener('click', async () => {
        pad.sampleFilename = s.filename;
        pad.name = s.name.split(' ').slice(0, 2).join(' ');
        try {
          await engine.loadSampleBuffer(s.filename);
          engine.bakeInstrument(pad);
          engine.playInstrumentSync(pad, { solo: true });
        } catch (_) {}
        renderPads(); syncPadStrip(); persist();
        $('modal-fart-picker').classList.add('hidden');
      });
      grid.appendChild(b);
    });
  }

  function openSculptModal() {
    const pad = getPad(state.selectedPadId);
    $('sculpt-title').textContent = `${pad.ico} Sculpt "${pad.name}"`;
    $('rng-sculpt-stretch').value = pad.params.stretch ?? 1.0;
    $('rng-sculpt-wet').value = pad.params.wetness ?? 0.35;
    $('rng-sculpt-drive').value = pad.params.drive ?? 0.25;
    $('rng-sculpt-osc').value = pad.params.oscillations ?? 0.5;
    $('modal-sculpt').classList.remove('hidden');
    requestAnimationFrame(drawSculptWave);
  }

  function drawSculptWave() {
    const c = $('canvas-sculpt'); if (!c) return;
    const rect = c.getBoundingClientRect();
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    c.width = Math.max(20, Math.round(rect.width * dpr));
    c.height = Math.max(20, Math.round(rect.height * dpr));
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = rect.width, H = rect.height, mid = H / 2;
    ctx.fillStyle = '#050A14'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(56,189,248,0.28)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, mid); ctx.lineTo(W, mid); ctx.stroke();
    const pad = getPad(state.selectedPadId);
    const baked = engine.getBakedEntry(pad);
    if (baked && baked.peaks) {
      const len = baked.peaks.length;
      const bw = Math.max(1.2, (W - 24) / len * 0.65);
      const step = (W - 24) / len;
      ctx.fillStyle = pad.color || '#22C55E';
      for (let i = 0; i < len; i++) {
        const bh = Math.max(1.5, baked.peaks[i] * H * 0.42);
        ctx.fillRect(12 + i * step, mid - bh, bw, bh * 2);
      }
    }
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
