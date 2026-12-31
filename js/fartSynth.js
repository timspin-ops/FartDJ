/**
 * FartDJ v3 — Crash-Proof Pre-Baked Pure-Buffer Audio Engine
 *
 * Engineered specifically for iPhone WKWebView / Capacitor stability:
 *  - 100% REAL fart recordings from Guess the Fart (ZERO fake drum synth oscillators!)
 *  - Pre-bakes each molded instrument into ONE compact MONO AudioBuffer (<= 2.2s)
 *    with pure JS DSP: trim, stretch/pull, squeeze/compress, pitch curve, non-quacky
 *    low-Q filter, acoustic wetness bubble modulation, soft tanh warmth, peak-normalized.
 *  - Playing a note/beat is 100% SYNCHRONOUS (zero await!) and creates ONLY
 *    1 AudioBufferSourceNode + 1 GainNode connected to a permanent deck/master bus.
 *  - Oldest-voice stealing (never permanently locks up) + setTimeout cleanup fallback.
 *  - Native iOS audioSession='playback' + synchronous 1-frame silent unlock on tap.
 *  - Zero eager MediaStreamDestination (lazy on Record only!).
 */
(function (root) {
  'use strict';

  const ROLES = {
    kick: {
      id: 'kick', label: 'Kick', short: 'KICK', color: '#F97316', icon: '🥁',
      targetCurve: [1.0, 0.56, 0.22, 0.06, 0.0],
      targetPitch: [0.85, 0.15, -0.35, -0.65, -0.75],
      defaults: {
        trimStart: 0.0, trimEnd: 0.46, pitch: -7, pitchDrop: 0.55,
        decay: 0.28, filterType: 'lowpass', filterFreq: 360,
        wetness: 0.22, drive: 0.28, oscillations: 0.28, squeeze: 0.55, stretch: 1.0,
        envelope: [1.0, 0.56, 0.22, 0.06, 0.0],
        pitchCurve: [0.85, 0.15, -0.35, -0.65, -0.75],
      },
    },
    snare: {
      id: 'snare', label: 'Snare', short: 'SNARE', color: '#22C55E', icon: '💥',
      targetCurve: [1.0, 0.62, 0.30, 0.10, 0.0],
      targetPitch: [0.5, 0.12, -0.08, -0.2, -0.28],
      defaults: {
        trimStart: 0.0, trimEnd: 0.42, pitch: 1, pitchDrop: 0.3,
        decay: 0.22, filterType: 'bandpass', filterFreq: 1350,
        wetness: 0.36, drive: 0.32, oscillations: 0.55, squeeze: 0.45, stretch: 1.0,
        envelope: [1.0, 0.62, 0.30, 0.10, 0.0],
        pitchCurve: [0.5, 0.12, -0.08, -0.2, -0.28],
      },
    },
    hihat: {
      id: 'hihat', label: 'Hat', short: 'HAT', color: '#60A5FA', icon: '✨',
      targetCurve: [1.0, 0.30, 0.06, 0.01, 0.0],
      targetPitch: [0.3, 0.15, 0.05, 0.0, 0.0],
      defaults: {
        trimStart: 0.04, trimEnd: 0.28, pitch: 9, pitchDrop: 0.05,
        decay: 0.10, filterType: 'highpass', filterFreq: 2100,
        wetness: 0.12, drive: 0.18, oscillations: 0.35, squeeze: 0.72, stretch: 0.85,
        envelope: [1.0, 0.30, 0.06, 0.01, 0.0],
        pitchCurve: [0.3, 0.15, 0.05, 0.0, 0.0],
      },
    },
    bongo: {
      id: 'bongo', label: 'Bongo', short: 'BONGO', color: '#FACC15', icon: '🪘',
      targetCurve: [0.95, 0.78, 0.42, 0.14, 0.0],
      targetPitch: [-0.25, 0.35, 0.2, 0.05, 0.0],
      defaults: {
        trimStart: 0.0, trimEnd: 0.40, pitch: 3, pitchDrop: 0.32,
        decay: 0.20, filterType: 'bandpass', filterFreq: 680,
        wetness: 0.40, drive: 0.16, oscillations: 0.62, squeeze: 0.42, stretch: 1.0,
        envelope: [0.95, 0.78, 0.42, 0.14, 0.0],
        pitchCurve: [-0.25, 0.35, 0.2, 0.05, 0.0],
      },
    },
    clap: {
      id: 'clap', label: 'Clap', short: 'CLAP', color: '#FB7185', icon: '👏',
      targetCurve: [1.0, 0.18, 0.94, 0.25, 0.03],
      targetPitch: [0.2, 0.0, 0.15, -0.08, -0.15],
      defaults: {
        trimStart: 0.02, trimEnd: 0.46, pitch: 2, pitchDrop: 0.18,
        decay: 0.25, filterType: 'bandpass', filterFreq: 1650,
        wetness: 0.42, drive: 0.28, oscillations: 0.68, squeeze: 0.44, stretch: 1.0,
        envelope: [1.0, 0.18, 0.94, 0.25, 0.03],
        pitchCurve: [0.2, 0.0, 0.15, -0.08, -0.15],
      },
    },
    bass: {
      id: 'bass', label: 'Bass', short: 'BASS', color: '#8B5CF6', icon: '🎸',
      targetCurve: [0.92, 0.95, 0.86, 0.56, 0.08],
      targetPitch: [0.15, 0.0, -0.05, 0.06, -0.1],
      defaults: {
        trimStart: 0.0, trimEnd: 0.88, pitch: -9, pitchDrop: 0.22,
        decay: 0.58, filterType: 'lowpass', filterFreq: 480,
        wetness: 0.44, drive: 0.38, oscillations: 0.82, squeeze: 0.18, stretch: 1.25,
        envelope: [0.92, 0.95, 0.86, 0.56, 0.08],
        pitchCurve: [0.15, 0.0, -0.05, 0.06, -0.1],
      },
    },
    lead: {
      id: 'lead', label: 'Lead', short: 'LEAD', color: '#38BDF8', icon: '🎺',
      targetCurve: [0.78, 1.0, 0.88, 0.54, 0.08],
      targetPitch: [-0.1, 0.16, 0.24, 0.08, -0.05],
      defaults: {
        trimStart: 0.04, trimEnd: 0.90, pitch: 4, pitchDrop: 0.25,
        decay: 0.54, filterType: 'lowpass', filterFreq: 1650,
        wetness: 0.30, drive: 0.28, oscillations: 0.72, squeeze: 0.15, stretch: 1.15,
        envelope: [0.78, 1.0, 0.88, 0.54, 0.08],
        pitchCurve: [-0.1, 0.16, 0.24, 0.08, -0.05],
      },
    },
    riser: {
      id: 'riser', label: 'FX', short: 'FX', color: '#F472B6', icon: '🚀',
      targetCurve: [0.14, 0.42, 0.74, 1.0, 0.18],
      targetPitch: [-0.65, -0.25, 0.15, 0.55, 0.85],
      defaults: {
        trimStart: 0.0, trimEnd: 1.0, pitch: -2, pitchDrop: 0.65,
        decay: 1.05, filterType: 'lowpass', filterFreq: 1900,
        wetness: 0.50, drive: 0.26, oscillations: 0.75, squeeze: 0.10, stretch: 1.35,
        envelope: [0.14, 0.42, 0.74, 1.0, 0.18],
        pitchCurve: [-0.65, -0.25, 0.15, 0.55, 0.85],
      },
    },
  };

  const WETNESS_LABELS = [
    { max: 0.18, label: 'DRY', color: '#CBD5E1' },
    { max: 0.42, label: 'DAMP', color: '#60A5FA' },
    { max: 0.68, label: 'JUICY', color: '#22C55E' },
    { max: 0.88, label: 'WET', color: '#FACC15' },
    { max: 1.01, label: 'SWAMP', color: '#F97316' },
  ];

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function getWetnessInfo(w) {
    const val = clamp(Number(w) || 0, 0, 1);
    return WETNESS_LABELS.find((x) => val < x.max) || WETNESS_LABELS[WETNESS_LABELS.length - 1];
  }

  function interpolateCurve(points, normT) {
    const arr = Array.isArray(points) && points.length >= 2 ? points : [1, 0];
    const scaled = clamp(normT, 0, 1) * (arr.length - 1);
    const i0 = Math.floor(scaled);
    const i1 = Math.min(arr.length - 1, i0 + 1);
    return arr[i0] * (1 - (scaled - i0)) + arr[i1] * (scaled - i0);
  }

  function computeTemplateMatch(params, roleId) {
    const role = ROLES[roleId] || ROLES.kick;
    const env = params.envelope || [1, 0.5, 0.2, 0.05, 0];
    let err = 0;
    for (let i = 0; i < 5; i++) err += Math.abs(clamp(env[i] ?? 0, 0, 1) - role.targetCurve[i]);
    const envScore = Math.max(0, 1 - err / 2.2);
    const pCur = params.pitchCurve || [0, 0, 0, 0, 0];
    let pErr = 0;
    for (let i = 0; i < 5; i++) pErr += Math.abs(clamp(pCur[i] ?? 0, -1, 1) - role.targetPitch[i]);
    const pitchScore = Math.max(0, 1 - pErr / 4.0);
    return clamp(Math.round((envScore * 0.72 + pitchScore * 0.28) * 100), 0, 100);
  }

  function interpolateParams(targetParams, amount) {
    const t = clamp(amount, 0, 1);
    const raw = {
      trimStart: 0.0, trimEnd: 1.0, pitch: 0, pitchDrop: 0.0, decay: 0.9,
      filterType: targetParams.filterType || 'lowpass', filterFreq: 6000,
      wetness: 0.05, drive: 0.0, oscillations: 0.5, squeeze: 0.0, stretch: 1.0,
      envelope: [0.95, 1.0, 0.95, 0.88, 0.78],
      pitchCurve: [0.0, 0.0, 0.0, 0.0, 0.0],
    };
    const tgtEnv = targetParams.envelope || [1, 0.5, 0.2, 0.05, 0];
    const tgtPit = targetParams.pitchCurve || [0, 0, 0, 0, 0];
    return {
      trimStart: lerp(raw.trimStart, targetParams.trimStart ?? 0, t),
      trimEnd: lerp(raw.trimEnd, targetParams.trimEnd ?? 1, t),
      pitch: lerp(raw.pitch, targetParams.pitch ?? 0, t),
      pitchDrop: lerp(raw.pitchDrop, targetParams.pitchDrop ?? 0.3, t),
      decay: lerp(raw.decay, targetParams.decay ?? 0.3, t),
      filterType: t < 0.12 ? 'allpass' : (targetParams.filterType || 'lowpass'),
      filterFreq: lerp(raw.filterFreq, targetParams.filterFreq ?? 1000, t),
      wetness: lerp(raw.wetness, targetParams.wetness ?? 0.3, t),
      drive: lerp(raw.drive, targetParams.drive ?? 0.2, t),
      oscillations: lerp(raw.oscillations, targetParams.oscillations ?? 0.5, t),
      squeeze: lerp(raw.squeeze, targetParams.squeeze ?? 0.3, t),
      stretch: lerp(raw.stretch, targetParams.stretch ?? 1.0, t),
      envelope: raw.envelope.map((v, i) => lerp(v, tgtEnv[i] ?? 0, t)),
      pitchCurve: raw.pitchCurve.map((v, i) => lerp(v, tgtPit[i] ?? 0, t)),
    };
  }

  /**
   * Auto-trims dead leading/trailing silence from raw recordings so EVERY fart starts
   * immediately on the real burst (fixes Kick/Snare/Hat baking to 0.002 dead silence!).
   */
  function findActiveBounds(data, sr) {
    let peak = 0;
    for (let i = 0; i < data.length; i++) {
      const a = Math.abs(data[i]);
      if (a > peak) peak = a;
    }
    if (peak < 0.005) return { start: 0, end: data.length, peak };
    const startThr = peak * 0.08;
    const endThr = peak * 0.04;
    let start = 0;
    while (start < data.length && Math.abs(data[start]) < startThr) start++;
    let end = data.length - 1;
    while (end > start && Math.abs(data[end]) < endThr) end--;
    // Small musical pad so we never clip the initial flap transient
    start = Math.max(0, start - Math.floor(0.008 * sr));
    end = Math.min(data.length, end + Math.floor(0.025 * sr));
    if (end - start < Math.floor(0.05 * sr)) {
      start = 0;
      end = data.length;
    }
    return { start, end, peak };
  }

  /**
   * Pure-JS modern warm club instrument baker (NO harsh 1980s unfiltered saw/square buzz!).
   * Every melodic/harmonic voice runs through a warm 1-pole low-pass filter envelope.
   */
  function bakeStudioInstrument(ctx, kind) {
    const sr = ctx.sampleRate || 44100;
    const dur =
      kind === 'studio_hat' ? 0.075 :
      kind === 'studio_rim' ? 0.085 :
      kind === 'studio_cowbell' ? 0.18 :
      kind === 'studio_crash' ? 0.72 :
      kind === 'studio_bass' ? 0.44 :
      kind === 'studio_stab' ? 0.46 :
      kind === 'studio_arp' ? 0.68 :
      kind === 'studio_brass' ? 0.42 : 0.30;
    const len = Math.floor(sr * dur);
    const buf = ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    let p1 = 0, p2 = 0, p3 = 0, lp = 0, lp2 = 0;
    let seed = 1337;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed / 1073741823.5) - 1; };

    for (let i = 0; i < len; i++) {
      const t = i / sr;
      let v = 0;
      if (kind === 'studio_kick') {
        // Punchy modern sub-club kick (tight click + round 52 Hz boom)
        const f = 50 + 145 * Math.exp(-t * 32);
        p1 += (2 * Math.PI * f) / sr;
        const click = rand() * Math.exp(-t * 190) * 0.18;
        v = Math.tanh((Math.sin(p1) * 1.15 + click) * 1.25) * Math.exp(-t * 8.5);
      } else if (kind === 'studio_snare') {
        // Tight modern snare (warm shell + crisp filtered snap)
        p1 += (2 * Math.PI * (185 + 90 * Math.exp(-t * 28))) / sr;
        const n = rand();
        lp += 0.28 * (n - lp);
        const snap = n - lp * 0.4;
        v = (Math.sin(p1) * 0.44 + snap * 0.56) * Math.exp(-t * 15);
      } else if (kind === 'studio_hat') {
        // Silky closed hat
        const n = rand();
        lp += 0.14 * (n - lp);
        const hp = n - lp;
        v = hp * Math.exp(-t * 62) * 0.62;
      } else if (kind === 'studio_clap') {
        // Layered tight house clap
        const b1 = Math.exp(-Math.pow((t - 0.006) / 0.005, 2));
        const b2 = Math.exp(-Math.pow((t - 0.019) / 0.006, 2)) * 0.85;
        const b3 = Math.exp(-Math.pow((t - 0.036) / 0.032, 2)) * 0.92;
        const n = rand();
        lp += 0.22 * (n - lp);
        v = (n - lp * 0.35) * Math.min(1, b1 + b2 + b3) * 0.72;
      } else if (kind === 'studio_bass') {
        // Warm deep-house filtered sub bass (C2) — NO 8-bit buzz!
        p1 += (2 * Math.PI * 65.41) / sr;
        p2 += (2 * Math.PI * 130.82) / sr;
        const raw = Math.sin(p1) * 0.78 + Math.sin(p2) * 0.28;
        const cut = 0.04 + 0.10 * Math.exp(-t * 9);
        lp += cut * (raw - lp);
        v = Math.tanh(lp * 1.8) * Math.min(1, t * 110) * Math.exp(-t * 4.2);
      } else if (kind === 'studio_rim') {
        p1 += (2 * Math.PI * 1180) / sr;
        p2 += (2 * Math.PI * 460) / sr;
        v = (Math.sin(p1) * 0.45 + Math.sin(p2) * 0.35 + rand() * 0.2) * Math.exp(-t * 58);
      } else if (kind === 'studio_cowbell') {
        // Warm filtered metallic woodblock/perc (replaces harsh square-wave buzzer!)
        p1 += (2 * Math.PI * 560) / sr;
        p2 += (2 * Math.PI * 845) / sr;
        const raw = Math.sin(p1) * 0.58 + Math.sin(p2) * 0.42;
        lp += 0.26 * (raw - lp);
        v = lp * Math.exp(-t * 20) * 0.72;
      } else if (kind === 'studio_stab') {
        // Warm Rhodes-style deep house minor-7th chord (C4, Eb4, G4) — silky & lush!
        p1 += (2 * Math.PI * 261.63) / sr;
        p2 += (2 * Math.PI * 311.13) / sr;
        p3 += (2 * Math.PI * 392.00) / sr;
        const bell = Math.sin(p1 * 2) * Math.exp(-t * 14) * 0.16;
        const raw = (Math.sin(p1) + Math.sin(p2) + Math.sin(p3)) * 0.34 + bell;
        const cut = 0.06 + 0.18 * Math.exp(-t * 7);
        lp += cut * (raw - lp);
        v = lp * Math.min(1, t * 120) * Math.exp(-t * 5.2) * 1.15;
      } else if (kind === 'studio_arp') {
        // Warm plucked synth arpeggio (C4 -> Eb4 -> G4 -> Bb4) through soft low-pass!
        const notes = [261.63, 311.13, 392.00, 466.16];
        const stepDur = dur / notes.length;
        const idxN = Math.min(notes.length - 1, Math.floor(t / stepDur));
        const lt = t - idxN * stepDur;
        const f = notes[idxN];
        p1 += (2 * Math.PI * f) / sr;
        p2 += (2 * Math.PI * f * 2) / sr;
        const raw = Math.sin(p1) * 0.72 + Math.sin(p2) * 0.22 * Math.exp(-lt * 16);
        lp += 0.22 * (raw - lp);
        v = lp * Math.min(1, lt * 140) * Math.exp(-lt * 9.5) * 0.95;
      } else if (kind === 'studio_brass') {
        // Warm analog pad/brass hit (low-passed fifth)
        p1 += (2 * Math.PI * 196.0) / sr;
        p2 += (2 * Math.PI * 293.66) / sr;
        const s1 = ((p1 / (2 * Math.PI)) % 1) * 2 - 1;
        const s2 = ((p2 / (2 * Math.PI)) % 1) * 2 - 1;
        const raw = (s1 * 0.55 + s2 * 0.45);
        const cut = 0.05 + 0.16 * Math.exp(-t * 6);
        lp += cut * (raw - lp);
        lp2 += cut * (lp - lp2);
        v = lp2 * Math.min(1, t * 45) * Math.exp(-t * 4.0) * 1.35;
      } else if (kind === 'studio_crash') {
        const n = rand();
        lp += 0.12 * (n - lp);
        v = (n - lp) * Math.exp(-t * 4.6) * 0.58;
      }
      if (i < 32) v *= i / 32;
      d[i] = clamp(v, -0.95, 0.95);
    }
    return buf;
  }

  /**
   * Pure-JS monophonic DSP baker: turns ANY raw fart buffer + mold params
   * into a crisp, loud, non-quacky, crash-proof single AudioBuffer!
   * Costs ZERO ongoing AudioNodes at playback time.
   */
  function bakeMoldedAudioBuffer(ctx, rawBuf, params) {
    const sr = rawBuf.sampleRate;
    const rawData = rawBuf.getChannelData(0);
    const total = rawData.length;
    const p = params || {};

    let s0 = Math.floor(clamp(p.trimStart || 0, 0, 0.90) * total);
    let s1 = Math.max(s0 + 256, Math.floor(clamp(p.trimEnd != null ? p.trimEnd : 1, 0.10, 1.0) * total));
    // Safety guard: if user's trim window caught only silence, fall back to the active fart core!
    let slicePeak = 0;
    for (let i = s0; i < s1; i++) {
      const a = Math.abs(rawData[i]);
      if (a > slicePeak) slicePeak = a;
    }
    if (slicePeak < 0.06) {
      const b = findActiveBounds(rawData, sr);
      s0 = b.start;
      s1 = Math.max(s0 + 256, b.end);
    }
    const sliceLen = s1 - s0;

    const stretch = clamp(p.stretch != null ? p.stretch : 1.0, 0.35, 2.4);
    const decay = clamp(p.decay || 0.35, 0.07, 2.0);
    // Single, predictable duration formula (zero conflicting squeeze multiplier!)
    const outDur = clamp(decay * stretch, 0.07, 2.2);
    const outLen = Math.max(512, Math.floor(outDur * sr));

    const outBuf = ctx.createBuffer(1, outLen, sr);
    const out = outBuf.getChannelData(0);

    const baseRate = clamp(Math.pow(2, (p.pitch || 0) / 12) / Math.pow(stretch, 0.48), 0.28, 3.2);
    const pitchDepth = clamp(p.pitchDrop != null ? p.pitchDrop : 0.28, 0, 1) * 7; // Gentle ±7 st (no duck quack!)
    const envPts = Array.isArray(p.envelope) && p.envelope.length >= 2 ? p.envelope : [1, 0.5, 0];
    const pCurve = Array.isArray(p.pitchCurve) && p.pitchCurve.length >= 2 ? p.pitchCurve : [0, 0];
    const wet = clamp(p.wetness || 0, 0, 1);
    const oscKeep = clamp(p.oscillations != null ? p.oscillations : 0.5, 0, 1);
    const drive = clamp(p.drive || 0, 0, 1);
    const fType = p.filterType || 'lowpass';
    const fFreq = clamp(p.filterFreq || 1200, 120, 8000);

    // Simple 1-pole non-resonant filter coefficient (ZERO duck quack!)
    const rc = 1 / (2 * Math.PI * fFreq);
    const dt = 1 / sr;
    const lpAlpha = clamp(dt / (rc + dt), 0.005, 0.99);
    let lpState = 0;
    let lpWet = 0;
    const wetAlpha = clamp(dt / (1 / (2 * Math.PI * (300 + wet * 280)) + dt), 0.01, 0.95);
    let hpPrevIn = 0;
    let hpPrevOut = 0;
    const hpAlpha = clamp(rc / (rc + dt), 0.01, 0.99);

    let wSeed = 4242;
    const wRand = () => { wSeed = (wSeed * 16807) % 2147483647; return (wSeed / 1073741823.5); };
    // Pre-generate irregular wet bubble pop times for unmistakably squelchy WET / SWAMP farts!
    const bubbleTimes = [];
    if (wet > 0.32) {
      const count = Math.floor(3 + wet * 16);
      for (let b = 0; b < count; b++) {
        bubbleTimes.push({
          t: 0.04 + wRand() * 0.88,
          w: 0.012 + wRand() * 0.022,
          f: 260 + wRand() * 520,
          amp: 0.25 + wRand() * 0.45,
        });
      }
    }

    let readPos = 0;
    const fadeInSamples = Math.min(outLen, Math.max(24, Math.floor(0.003 * sr)));
    const fadeOutSamples = Math.min(outLen, Math.max(48, Math.floor(0.012 * sr)));

    let peak = 0.001;
    const warp = clamp(p.warp || 0, -0.55, 0.55);
    for (let i = 0; i < outLen; i++) {
      const nt = i / (outLen - 1);
      // True horizontal time-warp: negative shifts energy forward (punchy kick), positive shifts late (riser swell!)
      const warpedT = warp === 0 ? nt : Math.pow(clamp(nt, 0.0001, 1), Math.pow(2, warp * 1.9));
      const pVal = clamp(interpolateCurve(pCurve, warpedT), -1, 1);
      // Micro-pitch bubble wobble when wet > 0.35 (makes it gurgle like a real juicy fart!)
      const bubbleWobble = wet > 0.3 ? Math.sin(nt * (24 + wet * 42) * Math.PI * 2) * (wet - 0.25) * 0.14 : 0;
      const rate = baseRate * Math.pow(2, (pVal * pitchDepth) / 12) * (1 + bubbleWobble);

      const idx = s0 + Math.floor(readPos);
      let sample = 0;
      if (idx >= s0 && idx < s1 - 1) {
        const frac = readPos - Math.floor(readPos);
        sample = rawData[idx] * (1 - frac) + rawData[idx + 1] * frac;
      }
      const warpSpeed = warp === 0 ? 1 : (1 + warp * (0.5 - nt) * 1.6);
      readPos += Math.max(0.18, rate * warpSpeed);
      if (readPos >= sliceLen - 1) break;

      // Gentle non-quacky tone shaping blended with raw fart body
      let filtered = sample;
      lpState += lpAlpha * (sample - lpState);
      if (fType === 'lowpass') {
        filtered = lpState * 0.72 + sample * 0.28;
      } else if (fType === 'highpass') {
        const hp = hpAlpha * (hpPrevOut + sample - hpPrevIn);
        hpPrevIn = sample; hpPrevOut = hp;
        filtered = hp * 0.72 + sample * 0.28;
      } else if (fType === 'bandpass') {
        const hp = hpAlpha * (hpPrevOut + lpState - hpPrevIn);
        hpPrevIn = lpState; hpPrevOut = hp;
        filtered = hp * 0.65 + sample * 0.35;
      }

      // REAL Acoustic Wetness (DRY = crisp airy puff <-> SWAMP = unmistakable bubbly squelch pops!)
      if (wet < 0.22) {
        // Dry airy puff: thin out the mud below ~200 Hz so it sounds dusty-dry!
        lpWet += 0.04 * (filtered - lpWet);
        filtered = filtered - lpWet * (0.65 * (1 - wet / 0.22));
      } else {
        // Damp/Juicy/Wet/Swamp: gurgling modulation + irregular wet micro-bubble pops!
        lpWet += wetAlpha * (sample - lpWet);
        const modDepth = (wet - 0.18) * 0.92;
        const gurgle = 1 - modDepth * 0.52 + modDepth * 0.58 * Math.sin(nt * (18 + wet * 36) * Math.PI * 2);
        let popSum = 0;
        for (let b = 0; b < bubbleTimes.length; b++) {
          const bb = bubbleTimes[b];
          const dtB = nt - bb.t;
          if (Math.abs(dtB) < bb.w) {
            const win = 1 - Math.abs(dtB) / bb.w;
            popSum += Math.sin(dtB * bb.f * Math.PI * 2) * win * win * bb.amp;
          }
        }
        filtered = filtered * gurgle + (lpWet * 0.72 + popSum * 0.55) * (wet - 0.15);
      }

      // Optional sphincter oscillation booster
      if (oscKeep > 0.55) {
        const depth = (oscKeep - 0.55) * 0.9;
        const mod = 1 - depth + depth * (0.5 + 0.5 * Math.sin(nt * (14 + oscKeep * 18) * Math.PI * 2));
        filtered *= mod;
      }

      // User-sculpted amplitude envelope + click-free fades
      let env = clamp(interpolateCurve(envPts, nt), 0, 1.05);
      if (i < fadeInSamples) env *= i / fadeInSamples;
      if (i > outLen - fadeOutSamples) env *= (outLen - i) / fadeOutSamples;

      // Warm analog soft saturation
      let y = Math.tanh(filtered * env * (1 + drive * 2.2));
      out[i] = y;
      const a = Math.abs(y);
      if (a > peak) peak = a;
    }

    // Peak-normalize every baked fart so Mold, Tracks & DJ all hit LOUD & evenly!
    const norm = peak > 0.01 ? 0.92 / peak : 1;
    for (let i = 0; i < outLen; i++) out[i] *= norm;

    return outBuf;
  }

  class FartSynthEngine {
    constructor() {
      this.ctx = null;
      this.masterComp = null;
      this.masterGain = null;
      this.masterAnalyser = null;
      this.recordDest = null;

      this.manifest = [];
      this.rawBuffers = new Map();     // filename -> mono AudioBuffer
      this.bakedBuffers = new Map();   // instId -> { sig, buffer, peaks }
      this.activeVoices = [];          // [{ src, gain, cleanup }] for voice-stealing
      this.MAX_VOICES = 14;

      this.recorder = null;
      this.recordChunks = [];
      this.isRecording = false;
      this.lastMixBlob = null;
      this.lastMixUrl = null;
      this.onAudioStateChange = null;
      this.lastError = '';
    }

    setPlaybackAudioSession() {
      try {
        if (typeof navigator !== 'undefined' && navigator.audioSession && navigator.audioSession.type !== 'playback') {
          navigator.audioSession.type = 'playback';
        }
      } catch (_) {}
    }

    unlockAudio() {
      this.setPlaybackAudioSession();
      const ctx = this.ensureContext();
      try {
        if (ctx.state !== 'running') ctx.resume().catch(() => {});
        const silent = ctx.createBuffer(1, 1, ctx.sampleRate || 44100);
        const s = ctx.createBufferSource();
        s.buffer = silent;
        s.connect(ctx.destination);
        s.start(0);
        s.onended = () => { try { s.disconnect(); } catch (_) {} };
      } catch (_) {}
      if (typeof this.onAudioStateChange === 'function') {
        this.onAudioStateChange(ctx.state === 'running', ctx.state);
      }
      return ctx;
    }

    ensureContext() {
      this.setPlaybackAudioSession();
      if (!this.ctx) {
        const Ctx = root.AudioContext || root.webkitAudioContext;
        if (!Ctx) throw new Error('Web Audio unavailable');
        this.ctx = new Ctx({ latencyHint: 'interactive' });

        // Ultra-minimal, iOS-bulletproof master chain: masterGain -> ctx.destination
        this.masterComp = this.ctx.createGain();
        this.masterComp.gain.value = 1.0;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 1.0;

        this.masterComp.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this.ctx.onstatechange = () => {
          if (typeof this.onAudioStateChange === 'function') {
            this.onAudioStateChange(this.ctx.state === 'running', this.ctx.state);
          }
        };
      }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
      return this.ctx;
    }

    async loadManifest() {
      const resp = await fetch('./assets/farts/manifest.json');
      if (!resp.ok) throw new Error('Manifest fetch failed');
      const data = await resp.json();
      // Prioritize iOS-safe codecs (.wav/.mp3/.m4a) cleanly
      this.manifest = (data.files || []).map((f) => ({
        id: f.id,
        name: f.name,
        filename: f.filename,
        ext: (f.ext || '').toLowerCase(),
        durationSec: f.durationSec || 0.5,
        url: './assets/farts/' + encodeURIComponent(f.filename),
      }));
      return this.manifest;
    }

    async fetchBytesLocal(url) {
      // 1. Try fetch() accepting status 0 (common on Capacitor iOS capacitor://localhost!)
      try {
        const resp = await fetch(url);
        if (resp.ok || resp.status === 0 || resp.status === 206) {
          const buf = await resp.arrayBuffer();
          if (buf && buf.byteLength > 64) return buf;
        }
      } catch (_) {}

      // 2. Bulletproof fallback for Capacitor WKWebView / file://: XMLHttpRequest arraybuffer
      return await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', url, true);
        xhr.responseType = 'arraybuffer';
        xhr.onload = () => {
          const ok = xhr.status === 0 || (xhr.status >= 200 && xhr.status < 300);
          if (ok && xhr.response && xhr.response.byteLength > 64) {
            resolve(xhr.response);
          } else {
            reject(new Error(`XHR status=${xhr.status} bytes=${xhr.response ? xhr.response.byteLength : 0}`));
          }
        };
        xhr.onerror = () => reject(new Error(`XHR network error status=${xhr.status}`));
        xhr.send();
      });
    }

    async loadSampleBuffer(filename) {
      if (this.rawBuffers.has(filename)) return this.rawBuffers.get(filename);
      const ctx = this.ensureContext();
      const url = './assets/farts/' + encodeURIComponent(filename);
      let arr;
      try {
        arr = await this.fetchBytesLocal(url);
      } catch (e) {
        throw new Error(`Fetch ${filename}: ${(e && e.message) || e}`);
      }
      const decoded = await new Promise((resolve, reject) => {
        const p = ctx.decodeAudioData(arr.slice(0), resolve, reject);
        if (p && typeof p.then === 'function') p.then(resolve, reject);
      });

      // Downmix to compact MONO buffer, AUTO-TRIM dead silence, & normalize peak!
      const rawLen = decoded.length;
      const chCount = decoded.numberOfChannels || 1;
      const temp = new Float32Array(rawLen);
      for (let i = 0; i < rawLen; i++) {
        let sum = 0;
        for (let ch = 0; ch < chCount; ch++) sum += decoded.getChannelData(ch)[i];
        temp[i] = sum / chCount;
      }
      const bounds = findActiveBounds(temp, decoded.sampleRate);
      const activeLen = Math.min(bounds.end - bounds.start, Math.floor(decoded.sampleRate * 3.0));
      const mono = ctx.createBuffer(1, Math.max(512, activeLen), decoded.sampleRate);
      const dst = mono.getChannelData(0);
      const norm = bounds.peak > 0.001 ? 0.94 / bounds.peak : 1;
      for (let i = 0; i < activeLen; i++) {
        dst[i] = temp[bounds.start + i] * norm;
      }

      this.rawBuffers.set(filename, mono);
      return mono;
    }

    computePeaksFromBuffer(buf, numBars = 110) {
      const data = buf.getChannelData(0);
      const step = Math.max(1, Math.floor(data.length / numBars));
      const peaks = new Float32Array(numBars);
      let maxV = 0.001;
      for (let i = 0; i < numBars; i++) {
        let p = 0;
        const s = i * step;
        const e = Math.min(data.length, s + step);
        for (let j = s; j < e; j++) {
          const a = Math.abs(data[j]);
          if (a > p) p = a;
        }
        peaks[i] = p;
        if (p > maxV) maxV = p;
      }
      for (let i = 0; i < numBars; i++) peaks[i] /= maxV;
      return peaks;
    }

    getTargetInstrumentPeaks(roleId, numBars = 110) {
      const out = new Float32Array(numBars);
      for (let i = 0; i < numBars; i++) {
        const t = i / (numBars - 1);
        let v = 0;
        if (roleId === 'kick') v = Math.exp(-t * 5.2) * (0.7 + 0.3 * Math.abs(Math.sin(t * 26 * (1 - t * 0.5))));
        else if (roleId === 'snare') v = Math.exp(-t * 4.4) * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.7)));
        else if (roleId === 'hihat') v = Math.exp(-t * 9.5) * (0.45 + 0.55 * Math.abs(Math.sin(i * 3.1)));
        else if (roleId === 'bongo') v = Math.exp(-t * 3.6) * (0.55 + 0.45 * Math.abs(Math.sin(t * 34)));
        else if (roleId === 'clap') v = Math.min(1, Math.exp(-Math.pow((t - 0.08) / 0.055, 2)) + Math.exp(-Math.pow((t - 0.24) / 0.06, 2)) * 0.85 + Math.exp(-Math.pow((t - 0.38) / 0.14, 2)) * 0.9);
        else if (roleId === 'bass') v = Math.min(1, t * 10) * Math.pow(1 - t * 0.72, 0.9) * (0.72 + 0.28 * Math.abs(Math.sin(t * 38)));
        else if (roleId === 'lead') v = Math.min(1, t * 7) * (1 - Math.pow(t, 2.4) * 0.8) * (0.68 + 0.32 * Math.abs(Math.sin(t * 52)));
        else v = Math.pow(t, 1.3) * (1 - Math.max(0, (t - 0.86) / 0.14));
        out[i] = clamp(v, 0.02, 1);
      }
      return out;
    }

    /**
     * Bakes an instrument into a single cached mono AudioBuffer (called on load or edit, NOT on every beat!)
     */
    bakeInstrument(inst, rawBufferOverride = null) {
      const ctx = this.ensureContext();
      if (inst.isStudio && inst.studioKind) {
        const buf = bakeStudioInstrument(ctx, inst.studioKind);
        const peaks = this.computePeaksFromBuffer(buf, 110);
        const entry = { buffer: buf, peaks };
        this.bakedBuffers.set(inst.id, entry);
        return entry;
      }
      const raw = rawBufferOverride || this.rawBuffers.get(inst.sampleFilename);
      if (!raw) return null;
      const p = inst.params || (ROLES[inst.role] || ROLES.kick).defaults;
      const buf = bakeMoldedAudioBuffer(ctx, raw, p);
      const peaks = this.computePeaksFromBuffer(buf, 110);
      const entry = { buffer: buf, peaks };
      this.bakedBuffers.set(inst.id, entry);
      return entry;
    }

    getBakedEntry(inst) {
      return this.bakedBuffers.get(inst.id) || null;
    }

    /**
     * ULTRA-LIGHT, 100% SYNCHRONOUS voice trigger!
     * Creates ONLY 1 AudioBufferSourceNode + 1 GainNode — impossible to overload or crash iPhone!
     */
    triggerBuffer(buf, opts = {}) {
      if (!buf) return;
      const ctx = this.ensureContext();
      const t0 = ctx.currentTime;
      const dest = opts.destNode || this.masterComp;
      const vel = clamp(opts.velocity != null ? opts.velocity : 0.9, 0.05, 1.25);
      const gainLevel = (opts.solo ? 0.92 : 0.56) * vel;
      const rate = clamp(Math.pow(2, (opts.semitoneOffset || 0) / 12), 0.35, 3.0);

      // Voice stealing: fade out oldest voice smoothly; onended/setTimeout cleans it up without clicking!
      if (this.activeVoices.length >= this.MAX_VOICES) {
        const oldest = this.activeVoices.shift();
        if (oldest) {
          try {
            oldest.gain.gain.cancelScheduledValues(t0);
            oldest.gain.gain.setValueAtTime(oldest.gain.gain.value, t0);
            oldest.gain.gain.linearRampToValueAtTime(0.0001, t0 + 0.005);
            oldest.src.stop(t0 + 0.008);
          } catch (_) {}
          setTimeout(oldest.cleanup, 30);
        }
      }

      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.setValueAtTime(rate, t0);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gainLevel, t0 + 0.003);
      src.connect(g);
      g.connect(dest);

      let cleaned = false;
      const entry = { src, gain: g, cleanup: null };
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        const idx = this.activeVoices.indexOf(entry);
        if (idx > -1) this.activeVoices.splice(idx, 1);
        try { src.disconnect(); g.disconnect(); } catch (_) {}
      };
      entry.cleanup = cleanup;
      this.activeVoices.push(entry);

      src.onended = cleanup;
      src.start(t0);
      // Fallback cleanup in case iOS suspends context before onended fires
      setTimeout(cleanup, Math.ceil((buf.duration / rate) * 1000) + 180);
    }

    playInstrumentSync(inst, opts = {}) {
      let entry = this.bakedBuffers.get(inst.id);
      if (!entry && this.rawBuffers.has(inst.sampleFilename)) {
        entry = this.bakeInstrument(inst);
      }
      if (!entry || !entry.buffer) return false;

      // Arpeggiator mode for ANY fart sound! Plays a tight pitch-shifting musical pattern.
      const arpMode = (inst.params && inst.params.arpMode) || 'off';
      if (arpMode !== 'off' && !opts.skipArp) {
        const patterns = {
          up: [0, 3, 7, 10],
          down: [10, 7, 3, 0],
          bounce: [0, 4, 7, 12],
        };
        const notes = patterns[arpMode] || patterns.up;
        const stepMs = 110;
        notes.forEach((semi, idx) => {
          setTimeout(() => {
            this.triggerBuffer(entry.buffer, {
              ...opts,
              semitoneOffset: (opts.semitoneOffset || 0) + semi,
              velocity: (opts.velocity != null ? opts.velocity : 0.9) * (idx === 0 ? 1.0 : 0.86),
            });
          }, idx * stepMs);
        });
        return true;
      }

      this.triggerBuffer(entry.buffer, opts);
      return true;
    }

    async playInstrument(inst, opts = {}) {
      try {
        if (opts.paramsOverride) {
          const ctx = this.ensureContext();
          const raw = opts.rawBuffer || (await this.loadSampleBuffer(inst.sampleFilename));
          const tempBuf = bakeMoldedAudioBuffer(ctx, raw, opts.paramsOverride);
          this.triggerBuffer(tempBuf, opts);
          return tempBuf;
        }
        if (this.playInstrumentSync(inst, opts)) return true;
        await this.loadSampleBuffer(inst.sampleFilename);
        this.bakeInstrument(inst);
        return this.playInstrumentSync(inst, opts);
      } catch (e) {
        this.lastError = String(e && e.message || e);
        return false;
      }
    }

    playRawSample(filename, opts = {}) {
      const buf = this.rawBuffers.get(filename);
      if (buf) { this.triggerBuffer(buf, { solo: true, ...opts }); return true; }
      this.loadSampleBuffer(filename)
        .then((b) => this.triggerBuffer(b, { solo: true, ...opts }))
        .catch((e) => { this.lastError = String(e && e.message || e); });
      return false;
    }

    playTestBeep() {
      const ctx = this.unlockAudio();
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, t0);
      osc.frequency.exponentialRampToValueAtTime(783.99, t0 + 0.14);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.45, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.30);
      osc.onended = () => { try { osc.disconnect(); g.disconnect(); } catch (_) {} };
      return {
        state: ctx.state,
        manifest: this.manifest.length,
        loaded: this.rawBuffers.size,
        baked: this.bakedBuffers.size,
        err: this.lastError,
      };
    }

    playNeedleDrop() {
      const ctx = this.unlockAudio();
      const sr = ctx.sampleRate || 44100;
      const len = Math.floor(sr * 0.14);
      const buf = ctx.createBuffer(1, len, sr);
      const d = buf.getChannelData(0);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const thump = Math.sin(2 * Math.PI * (85 * Math.exp(-t * 28)) * t) * Math.exp(-t * 36) * 0.65;
        const n = (Math.random() * 2 - 1);
        lp += 0.3 * (n - lp);
        const crack = (n - lp) * Math.exp(-t * 22) * (Math.random() < 0.08 ? 0.9 : 0.22);
        d[i] = clamp(thump + crack, -0.95, 0.95);
      }
      this.triggerBuffer(buf, { solo: true, velocity: 0.75 });
    }

    playScratchChirp(rate = 1.0, preferredInst = null) {
      const entry = preferredInst ? this.bakedBuffers.get(preferredInst.id) : null;
      const buf = (entry && entry.buffer) || Array.from(this.rawBuffers.values())[0];
      if (!buf) return;
      this.triggerBuffer(buf, {
        velocity: Math.min(0.85, 0.35 + Math.abs(rate) * 0.12),
        semitoneOffset: clamp(rate * 3.5, -10, 10),
      });
    }

    createDeckBus() {
      const ctx = this.ensureContext();
      const input = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 16000;
      filter.Q.value = 0.7;
      const xfader = ctx.createGain();
      xfader.gain.value = 1.0;
      input.connect(filter);
      filter.connect(xfader);
      xfader.connect(this.masterComp);
      return { input, filter, xfader };
    }

    startRecording() {
      const ctx = this.ensureContext();
      if (!this.recordDest) {
        this.recordDest = ctx.createMediaStreamDestination();
        this.masterGain.connect(this.recordDest);
      }
      if (typeof MediaRecorder === 'undefined') throw new Error('Recording unavailable');
      this.recordChunks = [];
      const mimes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      let chosen = '';
      for (const m of mimes) if (MediaRecorder.isTypeSupported(m)) { chosen = m; break; }
      this.recorder = chosen
        ? new MediaRecorder(this.recordDest.stream, { mimeType: chosen })
        : new MediaRecorder(this.recordDest.stream);
      this.recorder.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) this.recordChunks.push(ev.data); };
      this.recorder.start(150);
      this.isRecording = true;
      return { mimeType: this.recorder.mimeType || 'audio/webm' };
    }

    stopRecording() {
      return new Promise((resolve) => {
        if (!this.recorder || !this.isRecording) { resolve(null); return; }
        this.recorder.onstop = () => {
          const type = this.recorder.mimeType || 'audio/webm';
          const blob = new Blob(this.recordChunks, { type });
          if (this.lastMixUrl) URL.revokeObjectURL(this.lastMixUrl);
          this.lastMixBlob = blob;
          this.lastMixUrl = URL.createObjectURL(blob);
          this.isRecording = false;
          resolve({ blob, url: this.lastMixUrl, mimeType: type, sizeBytes: blob.size });
        };
        this.recorder.stop();
      });
    }

    getMasterLevel() {
      if (!this.masterAnalyser) return 0;
      const arr = new Uint8Array(this.masterAnalyser.frequencyBinCount);
      this.masterAnalyser.getByteTimeDomainData(arr);
      let sum = 0;
      for (let i = 0; i < arr.length; i++) {
        const v = (arr[i] - 128) / 128;
        sum += v * v;
      }
      return Math.sqrt(sum / arr.length);
    }
  }

  root.FartDJ = root.FartDJ || {};
  root.FartDJ.ROLES = ROLES;
  root.FartDJ.getWetnessInfo = getWetnessInfo;
  root.FartDJ.computeTemplateMatch = computeTemplateMatch;
  root.FartDJ.interpolateParams = interpolateParams;
  root.FartDJ.bakeMoldedAudioBuffer = bakeMoldedAudioBuffer;
  root.FartDJ.bakeStudioInstrument = bakeStudioInstrument;
  root.FartDJ.FartSynthEngine = FartSynthEngine;
  root.FartDJ.interpolateCurve = interpolateCurve;
})(typeof window !== 'undefined' ? window : globalThis);
