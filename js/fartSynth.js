/**
 * FartDJ Acoustic Molding & Wetness DSP Engine (v2 — Zero-Dropout Headroom Edition)
 *
 * Key fixes in v2:
 *  - Proper voice cleanup (disconnects all nodes on voice end — zero zombie node buildup)
 *  - Active voice limiter (MAX_VOICES = 18) + brickwall master soft-limiter so audio NEVER cuts out
 *  - Headroom-staged voice bus (no 2.6x pre-compressor overload pumping/choking)
 *  - Real-fart-first molding: raw fart waveform is the audible hero; envelope, pitch bend,
 *    filter, squeeze, and sphincter oscillation depth make HUGE unmistakable differences.
 *  - Supports interpolated morph steps (0.0 raw -> 1.0 molded) for audible 5-step animation.
 */
(function (root) {
  'use strict';

  const ROLES = {
    kick: {
      id: 'kick',
      label: 'Kick Drum',
      short: 'KICK',
      color: '#F97316',
      icon: '🥁',
      desc: 'Tight low-end punch with rapid downward pitch slam',
      zones: [
        { pos: 0.08, label: 'SNAP' },
        { pos: 0.30, label: 'THUMP' },
        { pos: 0.72, label: 'SHORT TAIL' },
      ],
      targetCurve: [1.0, 0.56, 0.22, 0.06, 0.0],
      targetPitch: [1.0, 0.15, -0.45, -0.8, -0.9],
      defaults: {
        trimStart: 0.0, trimEnd: 0.46,
        pitch: -7, pitchDrop: 0.55,
        attack: 0.002, decay: 0.28,
        filterType: 'lowpass', filterFreq: 340, filterQ: 0.9,
        wetness: 0.22, drive: 0.30, reverb: 0.08, delay: 0.0,
        bodyBoost: 0.22, crackle: 0.02, oscillations: 0.28, squeeze: 0.55, stretch: 1.0,
        envelope: [1.0, 0.56, 0.22, 0.06, 0.0],
        pitchCurve: [0.85, 0.15, -0.35, -0.65, -0.75],
      },
    },
    snare: {
      id: 'snare',
      label: 'Snare',
      short: 'SNARE',
      color: '#22C55E',
      icon: '💥',
      desc: 'Sharp mid-high crack + snappy fluttering rattle',
      zones: [
        { pos: 0.08, label: 'CRACK' },
        { pos: 0.35, label: 'RATTLE' },
        { pos: 0.76, label: 'SNAP TAIL' },
      ],
      targetCurve: [1.0, 0.62, 0.30, 0.10, 0.0],
      targetPitch: [0.65, 0.15, -0.1, -0.25, -0.35],
      defaults: {
        trimStart: 0.0, trimEnd: 0.42,
        pitch: 1, pitchDrop: 0.3,
        attack: 0.002, decay: 0.22,
        filterType: 'bandpass', filterFreq: 1350, filterQ: 0.75,
        wetness: 0.36, drive: 0.34, reverb: 0.16, delay: 0.0,
        bodyBoost: 0.08, crackle: 0.22, oscillations: 0.55, squeeze: 0.45, stretch: 1.0,
        envelope: [1.0, 0.62, 0.30, 0.10, 0.0],
        pitchCurve: [0.5, 0.12, -0.08, -0.2, -0.28],
      },
    },
    hihat: {
      id: 'hihat',
      label: 'Hi-Hat',
      short: 'HAT',
      color: '#60A5FA',
      icon: '✨',
      desc: 'Ultra-tight shimmering sizzle from high-end flutter',
      zones: [
        { pos: 0.10, label: 'TICK' },
        { pos: 0.42, label: 'SIZZLE' },
        { pos: 0.80, label: 'DRY CUT' },
      ],
      targetCurve: [1.0, 0.30, 0.06, 0.01, 0.0],
      targetPitch: [0.5, 0.25, 0.1, 0.0, 0.0],
      defaults: {
        trimStart: 0.04, trimEnd: 0.28,
        pitch: 10, pitchDrop: 0.05,
        attack: 0.001, decay: 0.10,
        filterType: 'highpass', filterFreq: 2100, filterQ: 0.85,
        wetness: 0.12, drive: 0.18, reverb: 0.06, delay: 0.03,
        bodyBoost: 0.0, crackle: 0.26, oscillations: 0.35, squeeze: 0.72, stretch: 0.85,
        envelope: [1.0, 0.30, 0.06, 0.01, 0.0],
        pitchCurve: [0.3, 0.15, 0.05, 0.0, 0.0],
      },
    },
    bongo: {
      id: 'bongo',
      label: 'Bongo',
      short: 'BONGO',
      color: '#FACC15',
      icon: '🪘',
      desc: 'Hollow resonant pop with bouncy upward pitch',
      zones: [
        { pos: 0.10, label: 'POP' },
        { pos: 0.38, label: 'RING' },
        { pos: 0.78, label: 'BOUNCE' },
      ],
      targetCurve: [0.95, 0.78, 0.42, 0.14, 0.0],
      targetPitch: [-0.35, 0.45, 0.25, 0.05, 0.0],
      defaults: {
        trimStart: 0.0, trimEnd: 0.40,
        pitch: 3, pitchDrop: 0.32,
        attack: 0.003, decay: 0.20,
        filterType: 'bandpass', filterFreq: 680, filterQ: 1.15,
        wetness: 0.40, drive: 0.16, reverb: 0.16, delay: 0.06,
        bodyBoost: 0.10, crackle: 0.04, oscillations: 0.62, squeeze: 0.42, stretch: 1.0,
        envelope: [0.95, 0.78, 0.42, 0.14, 0.0],
        pitchCurve: [-0.25, 0.35, 0.2, 0.05, 0.0],
      },
    },
    clap: {
      id: 'clap',
      label: 'Clap',
      short: 'CLAP',
      color: '#FB7185',
      icon: '👏',
      desc: 'Triple-burst cheek slap with airy tile bounce',
      zones: [
        { pos: 0.10, label: 'SLAP 1' },
        { pos: 0.48, label: 'SLAP 2' },
        { pos: 0.82, label: 'ECHO' },
      ],
      targetCurve: [1.0, 0.18, 0.94, 0.25, 0.03],
      targetPitch: [0.25, 0.0, 0.2, -0.1, -0.2],
      defaults: {
        trimStart: 0.02, trimEnd: 0.46,
        pitch: 2, pitchDrop: 0.18,
        attack: 0.002, decay: 0.25,
        filterType: 'bandpass', filterFreq: 1650, filterQ: 0.85,
        wetness: 0.42, drive: 0.28, reverb: 0.22, delay: 0.06,
        bodyBoost: 0.04, crackle: 0.20, oscillations: 0.68, squeeze: 0.44, stretch: 1.0,
        envelope: [1.0, 0.18, 0.94, 0.25, 0.03],
        pitchCurve: [0.2, 0.0, 0.15, -0.08, -0.15],
      },
    },
    bass: {
      id: 'bass',
      label: 'Bass',
      short: 'BASS',
      color: '#8B5CF6',
      icon: '🎸',
      desc: 'Sustained low growl with thick sphincter flap oscillations',
      zones: [
        { pos: 0.12, label: 'ATTACK' },
        { pos: 0.46, label: 'OSCILLATIONS' },
        { pos: 0.84, label: 'RELEASE' },
      ],
      targetCurve: [0.92, 0.95, 0.86, 0.56, 0.08],
      targetPitch: [0.2, 0.0, -0.05, 0.08, -0.12],
      defaults: {
        trimStart: 0.0, trimEnd: 0.88,
        pitch: -9, pitchDrop: 0.22,
        attack: 0.012, decay: 0.58,
        filterType: 'lowpass', filterFreq: 480, filterQ: 1.15,
        wetness: 0.44, drive: 0.38, reverb: 0.10, delay: 0.03,
        bodyBoost: 0.22, crackle: 0.02, oscillations: 0.82, squeeze: 0.18, stretch: 1.25,
        envelope: [0.92, 0.95, 0.86, 0.56, 0.08],
        pitchCurve: [0.15, 0.0, -0.05, 0.06, -0.1],
      },
    },
    lead: {
      id: 'lead',
      label: 'Lead Synth',
      short: 'LEAD',
      color: '#38BDF8',
      icon: '🎺',
      desc: 'Expressive melodic toot horn with lively vocal vibrato',
      zones: [
        { pos: 0.12, label: 'BREATH' },
        { pos: 0.48, label: 'HOLD TONE' },
        { pos: 0.84, label: 'FADE' },
      ],
      targetCurve: [0.78, 1.0, 0.88, 0.54, 0.08],
      targetPitch: [-0.15, 0.22, 0.35, 0.12, -0.08],
      defaults: {
        trimStart: 0.04, trimEnd: 0.90,
        pitch: 4, pitchDrop: 0.25,
        attack: 0.016, decay: 0.54,
        filterType: 'lowpass', filterFreq: 1650, filterQ: 1.05,
        wetness: 0.30, drive: 0.28, reverb: 0.22, delay: 0.16,
        bodyBoost: 0.04, crackle: 0.06, oscillations: 0.72, squeeze: 0.15, stretch: 1.15,
        envelope: [0.78, 1.0, 0.88, 0.54, 0.08],
        pitchCurve: [-0.1, 0.16, 0.24, 0.08, -0.05],
      },
    },
    riser: {
      id: 'riser',
      label: 'FX Riser',
      short: 'FX',
      color: '#F472B6',
      icon: '🚀',
      desc: 'Sweeping build-up into a roaring DJ drop',
      zones: [
        { pos: 0.15, label: 'SWELL' },
        { pos: 0.52, label: 'RISE UP' },
        { pos: 0.86, label: 'PEAK DROP' },
      ],
      targetCurve: [0.14, 0.42, 0.74, 1.0, 0.18],
      targetPitch: [-0.85, -0.35, 0.18, 0.72, 1.0],
      defaults: {
        trimStart: 0.0, trimEnd: 1.0,
        pitch: -2, pitchDrop: 0.65,
        attack: 0.12, decay: 1.05,
        filterType: 'lowpass', filterFreq: 1900, filterQ: 1.1,
        wetness: 0.50, drive: 0.26, reverb: 0.30, delay: 0.18,
        bodyBoost: 0.06, crackle: 0.12, oscillations: 0.75, squeeze: 0.10, stretch: 1.35,
        envelope: [0.14, 0.42, 0.74, 1.0, 0.18],
        pitchCurve: [-0.65, -0.25, 0.15, 0.55, 0.85],
      },
    },
  };

  const WETNESS_LABELS = [
    { max: 0.15, label: 'Dusty Dry', color: '#D1D5DB', badge: 'DRY' },
    { max: 0.38, label: 'Slightly Damp', color: '#60A5FA', badge: 'DAMP' },
    { max: 0.65, label: 'Juicy Bubble', color: '#22C55E', badge: 'JUICY' },
    { max: 0.85, label: 'Prime Squelch', color: '#FACC15', badge: 'WET' },
    { max: 1.01, label: 'Full Swamp', color: '#F97316', badge: 'SWAMP' },
  ];

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function getWetnessInfo(w) {
    const val = clamp(Number(w) || 0, 0, 1);
    return WETNESS_LABELS.find((x) => val < x.max) || WETNESS_LABELS[WETNESS_LABELS.length - 1];
  }

  function makeDistortionCurve(amount) {
    const k = clamp(amount, 0, 1) * 32;
    const n = 256;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = k < 0.01 ? x : ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  function makeSoftLimiterCurve() {
    const n = 512;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = Math.tanh(x * 1.15) * 0.92;
    }
    return curve;
  }

  function buildNoiseBuffer(ctx, durSec = 0.8) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * durSec));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function buildTileReverbIR(ctx, durSec = 0.95) {
    const rate = ctx.sampleRate;
    const len = Math.max(1, Math.floor(rate * durSec));
    const ir = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, 2.8);
        const early = i < rate * 0.07 && (i % Math.floor(rate * 0.014) < 10) ? 0.35 : 0;
        d[i] = ((Math.random() * 2 - 1) * 0.45 + early * (Math.random() * 2 - 1)) * env;
      }
    }
    return ir;
  }

  function interpolateCurve(points, normT) {
    const arr = Array.isArray(points) && points.length >= 2 ? points : [1, 0];
    const scaled = clamp(normT, 0, 1) * (arr.length - 1);
    const i0 = Math.floor(scaled);
    const i1 = Math.min(arr.length - 1, i0 + 1);
    const frac = scaled - i0;
    return arr[i0] * (1 - frac) + arr[i1] * frac;
  }

  /**
   * Computes a 0..100% Match Score comparing user's molded params to the target role's 2D template.
   */
  function computeTemplateMatch(params, roleId) {
    const role = ROLES[roleId] || ROLES.kick;
    const env = params.envelope || [1, 0.5, 0.2, 0.05, 0];
    const tgt = role.targetCurve;
    let err = 0;
    for (let i = 0; i < 5; i++) {
      err += Math.abs(clamp(env[i] ?? 0, 0, 1) - tgt[i]);
    }
    const envScore = Math.max(0, 1 - err / 2.2);

    const pCur = params.pitchCurve || [0, 0, 0, 0, 0];
    const pTgt = role.targetPitch;
    let pErr = 0;
    for (let i = 0; i < 5; i++) {
      pErr += Math.abs(clamp(pCur[i] ?? 0, -1, 1) - pTgt[i]);
    }
    const pitchScore = Math.max(0, 1 - pErr / 4.0);

    const defTrim = (role.defaults.trimEnd || 0.5) - (role.defaults.trimStart || 0);
    const curTrim = (params.trimEnd ?? 1) - (params.trimStart ?? 0);
    const trimScore = Math.max(0, 1 - Math.abs(curTrim - defTrim) / 0.75);

    const total = Math.round((envScore * 0.55 + pitchScore * 0.25 + trimScore * 0.20) * 100);
    return clamp(total, 0, 100);
  }

  /**
   * Interpolates between raw unmolded fart params (amount=0) and target molded params (amount=1).
   */
  function interpolateParams(targetParams, amount) {
    const t = clamp(amount, 0, 1);
    const raw = {
      trimStart: 0.0, trimEnd: 1.0,
      pitch: 0, pitchDrop: 0.0,
      attack: 0.008, decay: 0.85,
      filterType: targetParams.filterType || 'lowpass',
      filterFreq: 4800, filterQ: 0.7,
      wetness: 0.05, drive: 0.0, reverb: 0.0, delay: 0.0,
      bodyBoost: 0.0, crackle: 0.0, oscillations: 0.5, squeeze: 0.0,
      envelope: [0.9, 1.0, 0.95, 0.88, 0.75],
      pitchCurve: [0.0, 0.0, 0.0, 0.0, 0.0],
    };
    const tgtEnv = targetParams.envelope || [1, 0.5, 0.2, 0.05, 0];
    const tgtPit = targetParams.pitchCurve || [0, 0, 0, 0, 0];
    return {
      trimStart: lerp(raw.trimStart, targetParams.trimStart ?? 0, t),
      trimEnd: lerp(raw.trimEnd, targetParams.trimEnd ?? 1, t),
      pitch: lerp(raw.pitch, targetParams.pitch ?? 0, t),
      pitchDrop: lerp(raw.pitchDrop, targetParams.pitchDrop ?? 0.3, t),
      attack: lerp(raw.attack, targetParams.attack ?? 0.004, t),
      decay: lerp(raw.decay, targetParams.decay ?? 0.3, t),
      filterType: t < 0.12 ? 'allpass' : (targetParams.filterType || 'lowpass'),
      filterFreq: lerp(raw.filterFreq, targetParams.filterFreq ?? 800, t),
      filterQ: lerp(raw.filterQ, targetParams.filterQ ?? 1.5, t),
      wetness: lerp(raw.wetness, targetParams.wetness ?? 0.3, t),
      drive: lerp(raw.drive, targetParams.drive ?? 0.25, t),
      reverb: lerp(raw.reverb, targetParams.reverb ?? 0.15, t),
      delay: lerp(raw.delay, targetParams.delay ?? 0, t),
      bodyBoost: lerp(raw.bodyBoost, targetParams.bodyBoost ?? 0.15, t),
      crackle: lerp(raw.crackle, targetParams.crackle ?? 0.1, t),
      oscillations: lerp(raw.oscillations, targetParams.oscillations ?? 0.5, t),
      squeeze: lerp(raw.squeeze, targetParams.squeeze ?? 0.3, t),
      envelope: raw.envelope.map((v, i) => lerp(v, tgtEnv[i] ?? 0, t)),
      pitchCurve: raw.pitchCurve.map((v, i) => lerp(v, tgtPit[i] ?? 0, t)),
    };
  }

  class FartSynthEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.limiter = null;
      this.compressor = null;
      this.masterAnalyser = null;
      this.recordDest = null;
      this.reverbNode = null;
      this.reverbReturn = null;
      this.delayNode = null;
      this.delayFeedback = null;
      this.delayReturn = null;
      this.noiseBuffer = null;

      this.rawBuffers = new Map();
      this.manifest = [];
      this.activeVoices = 0;
      this.MAX_VOICES = 18;
      this.unlocked = false;

      this.recorder = null;
      this.recordChunks = [];
      this.isRecording = false;
      this.lastMixBlob = null;
      this.lastMixUrl = null;
      this.onAudioStateChange = null;
    }

    /**
     * Forces iOS Safari / Capacitor WKWebView to route Web Audio to the loudspeaker
     * EVEN when the iPhone hardware Silent/Mute switch is flipped ON.
     */
    setPlaybackAudioSession() {
      try {
        if (typeof navigator !== 'undefined' && navigator.audioSession) {
          if (navigator.audioSession.type !== 'playback') {
            navigator.audioSession.type = 'playback';
          }
        }
      } catch (_) {}
    }

    /**
     * Must be called SYNCHRONOUSLY inside a touchstart / pointerdown / click handler on iPhone!
     * Plays a 1-sample silent buffer + resumes AudioContext so iOS unlocks the hardware DAC.
     */
    unlockAudio() {
      this.setPlaybackAudioSession();
      const ctx = this.ensureContext();
      try {
        if (ctx.state !== 'running') {
          ctx.resume().catch(() => {});
        }
        // Classic iOS WKWebView unlock: trigger a 1-frame silent buffer synchronously
        const silent = ctx.createBuffer(1, 1, ctx.sampleRate || 44100);
        const s = ctx.createBufferSource();
        s.buffer = silent;
        s.connect(ctx.destination);
        s.start(0);
        s.onended = () => { try { s.disconnect(); } catch (_) {} };
        this.unlocked = true;
        if (typeof this.onAudioStateChange === 'function') {
          this.onAudioStateChange(ctx.state === 'running', ctx.state);
        }
      } catch (_) {}
      return ctx;
    }

    ensureContext() {
      this.setPlaybackAudioSession();
      if (!this.ctx) {
        const Ctx = root.AudioContext || root.webkitAudioContext;
        if (!Ctx) throw new Error('Web Audio API unavailable.');
        this.ctx = new Ctx({ latencyHint: 'interactive' });

        // Loud, punchy headroom-staged master bus: compressor -> soft limiter -> masterGain
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -8;
        this.compressor.knee.value = 12;
        this.compressor.ratio.value = 3.0;
        this.compressor.attack.value = 0.006;
        this.compressor.release.value = 0.14;

        this.limiter = this.ctx.createWaveShaper();
        this.limiter.curve = makeSoftLimiterCurve();
        this.limiter.oversample = 'none';

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 1.15;

        this.masterAnalyser = this.ctx.createAnalyser();
        this.masterAnalyser.fftSize = 256;
        this.masterAnalyser.smoothingTimeConstant = 0.78;

        // NOTE: Do NOT call createMediaStreamDestination() here!
        // On iOS WKWebView, leaving a connected MediaStreamDestination idle can silence/stall playback.
        // We create it lazily ONLY when the user presses Record Live Mix.
        this.recordDest = null;

        // Shared Bathroom Tile Reverb bus
        this.reverbNode = this.ctx.createConvolver();
        this.reverbNode.buffer = buildTileReverbIR(this.ctx, 0.95);
        this.reverbReturn = this.ctx.createGain();
        this.reverbReturn.gain.value = 0.32;
        this.reverbNode.connect(this.reverbReturn);
        this.reverbReturn.connect(this.compressor);

        // Shared Slapback Echo bus
        this.delayNode = this.ctx.createDelay(0.8);
        this.delayNode.delayTime.value = 0.18;
        this.delayFeedback = this.ctx.createGain();
        this.delayFeedback.gain.value = 0.24;
        this.delayReturn = this.ctx.createGain();
        this.delayReturn.gain.value = 0.26;
        this.delayNode.connect(this.delayFeedback);
        this.delayFeedback.connect(this.delayNode);
        this.delayNode.connect(this.delayReturn);
        this.delayReturn.connect(this.compressor);

        this.noiseBuffer = buildNoiseBuffer(this.ctx, 0.65);

        this.compressor.connect(this.limiter);
        this.limiter.connect(this.masterGain);
        this.masterGain.connect(this.masterAnalyser);
        this.masterAnalyser.connect(this.ctx.destination);

        this.ctx.onstatechange = () => {
          if (typeof this.onAudioStateChange === 'function') {
            this.onAudioStateChange(this.ctx.state === 'running', this.ctx.state);
          }
        };
      }

      if (this.ctx.state !== 'running') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    async loadManifest() {
      const resp = await fetch('./assets/farts/manifest.json');
      if (!resp.ok) throw new Error('Could not load fart manifest');
      const data = await resp.json();
      this.manifest = (data.files || []).map((f) => ({
        id: f.id,
        name: f.name,
        filename: f.filename,
        durationSec: f.durationSec || 0.5,
        url: './assets/farts/' + encodeURIComponent(f.filename),
        peaks: f.peaks || [],
      }));
      return this.manifest;
    }

    async loadSampleBuffer(filename) {
      if (this.rawBuffers.has(filename)) return this.rawBuffers.get(filename);
      const ctx = this.ensureContext();
      const url = './assets/farts/' + encodeURIComponent(filename);
      const resp = await fetch(url);
      if (!resp.ok) throw new Error('Failed to fetch ' + filename);
      const arr = await resp.arrayBuffer();
      let buf;
      try {
        buf = await new Promise((resolve, reject) => {
          const maybePromise = ctx.decodeAudioData(arr.slice(0), resolve, reject);
          if (maybePromise && typeof maybePromise.then === 'function') {
            maybePromise.then(resolve, reject);
          }
        });
      } catch (decodeErr) {
        // Fallback: generate a brief low-end thump if iOS refuses .ogg/.flac codecs
        throw new Error(`Unsupported format on this device (${filename})`);
      }
      // Peak-normalize every loaded fart so quiet recordings play loud & even!
      let peak = 0;
      for (let ch = 0; ch < buf.numberOfChannels; ch++) {
        const d = buf.getChannelData(ch);
        for (let i = 0; i < d.length; i++) {
          const a = Math.abs(d[i]);
          if (a > peak) peak = a;
        }
      }
      if (peak > 0.001 && peak < 0.92) {
        const scale = 0.94 / peak;
        for (let ch = 0; ch < buf.numberOfChannels; ch++) {
          const d = buf.getChannelData(ch);
          for (let i = 0; i < d.length; i++) d[i] *= scale;
        }
      }
      this.rawBuffers.set(filename, buf);
      return buf;
    }

    /**
     * Generates a clean 2D reference waveform silhouette of the ACTUAL target instrument
     * (Kick, Snare, Hi-Hat, Bongo, Clap, Bass, Lead, Riser) so users see what shape to drag their fart into!
     */
    getTargetInstrumentPeaks(roleId, numBars = 120) {
      const out = new Float32Array(numBars);
      for (let i = 0; i < numBars; i++) {
        const t = i / (numBars - 1);
        let v = 0;
        if (roleId === 'kick') {
          v = Math.exp(-t * 5.2) * (0.72 + 0.28 * Math.abs(Math.sin(t * 28 * (1 - t * 0.6))));
        } else if (roleId === 'snare') {
          v = Math.exp(-t * 4.4) * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.7 + t * 14)));
        } else if (roleId === 'hihat') {
          v = Math.exp(-t * 9.5) * (0.45 + 0.55 * Math.abs(Math.sin(i * 3.1)));
        } else if (roleId === 'bongo') {
          v = Math.exp(-t * 3.6) * (0.5 + 0.5 * Math.abs(Math.sin(t * 36)));
        } else if (roleId === 'clap') {
          const b1 = Math.exp(-Math.pow((t - 0.08) / 0.055, 2));
          const b2 = Math.exp(-Math.pow((t - 0.22) / 0.06, 2)) * 0.85;
          const b3 = Math.exp(-Math.pow((t - 0.36) / 0.14, 2)) * 0.9;
          v = Math.min(1, b1 + b2 + b3) * (0.68 + 0.32 * Math.abs(Math.sin(i * 2.1)));
        } else if (roleId === 'bass') {
          const env = Math.min(1, t * 10) * Math.pow(1 - t * 0.72, 0.9);
          v = env * (0.7 + 0.3 * Math.abs(Math.sin(t * 42)));
        } else if (roleId === 'lead') {
          const env = Math.min(1, t * 7) * (1 - Math.pow(t, 2.4) * 0.8);
          v = env * (0.65 + 0.35 * Math.abs(Math.sin(t * 58)));
        } else {
          v = Math.pow(t, 1.35) * (1 - Math.max(0, (t - 0.86) / 0.14)) * (0.75 + 0.25 * Math.abs(Math.sin(t * 46)));
        }
        out[i] = clamp(v, 0.02, 1);
      }
      return out;
    }

    /**
     * Plays a clean synthesized reference sound of the real target instrument (Kick/Snare/etc.)
     * so users can A/B compare their molded fart against the real thing!
     */
    playTargetInstrument(roleId) {
      const ctx = this.ensureContext();
      const t0 = ctx.currentTime;
      const g = ctx.createGain();
      g.connect(this.compressor);
      if (roleId === 'kick') {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(160, t0);
        osc.frequency.exponentialRampToValueAtTime(42, t0 + 0.20);
        g.gain.setValueAtTime(0.85, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
        osc.connect(g); osc.start(t0); osc.stop(t0 + 0.30);
        osc.onended = () => { try { osc.disconnect(); g.disconnect(); } catch (_) {} };
      } else if (roleId === 'snare' || roleId === 'clap' || roleId === 'hihat') {
        const n = ctx.createBufferSource();
        n.buffer = this.noiseBuffer;
        const f = ctx.createBiquadFilter();
        f.type = roleId === 'hihat' ? 'highpass' : 'bandpass';
        f.frequency.value = roleId === 'hihat' ? 5200 : roleId === 'clap' ? 1850 : 1500;
        f.Q.value = roleId === 'clap' ? 2.0 : 1.0;
        const dur = roleId === 'hihat' ? 0.10 : 0.24;
        g.gain.setValueAtTime(roleId === 'hihat' ? 0.45 : 0.65, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        n.connect(f); f.connect(g); n.start(t0); n.stop(t0 + dur + 0.02);
        n.onended = () => { try { n.disconnect(); f.disconnect(); g.disconnect(); } catch (_) {} };
      } else if (roleId === 'bongo') {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(210, t0);
        osc.frequency.exponentialRampToValueAtTime(340, t0 + 0.05);
        osc.frequency.exponentialRampToValueAtTime(190, t0 + 0.18);
        g.gain.setValueAtTime(0.75, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
        osc.connect(g); osc.start(t0); osc.stop(t0 + 0.24);
        osc.onended = () => { try { osc.disconnect(); g.disconnect(); } catch (_) {} };
      } else {
        const osc = ctx.createOscillator();
        osc.type = roleId === 'bass' ? 'sawtooth' : 'square';
        const f = ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = roleId === 'bass' ? 420 : 1400;
        osc.frequency.setValueAtTime(roleId === 'bass' ? 65 : roleId === 'riser' ? 180 : 293, t0);
        if (roleId === 'riser') osc.frequency.exponentialRampToValueAtTime(980, t0 + 0.55);
        const dur = roleId === 'riser' ? 0.6 : 0.45;
        g.gain.setValueAtTime(roleId === 'riser' ? 0.05 : 0.45, t0);
        if (roleId === 'riser') g.gain.linearRampToValueAtTime(0.55, t0 + 0.5);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(f); f.connect(g); osc.start(t0); osc.stop(t0 + dur + 0.02);
        osc.onended = () => { try { osc.disconnect(); f.disconnect(); g.disconnect(); } catch (_) {} };
      }
    }

    computePeaksFromBuffer(audioBuffer, numBars = 140) {
      const data = audioBuffer.getChannelData(0);
      const step = Math.max(1, Math.floor(data.length / numBars));
      const peaks = new Float32Array(numBars);
      let maxVal = 0.001;
      for (let i = 0; i < numBars; i++) {
        const start = i * step;
        const end = Math.min(data.length, start + step);
        let peak = 0;
        for (let j = start; j < end; j++) {
          const abs = Math.abs(data[j]);
          if (abs > peak) peak = abs;
        }
        peaks[i] = peak;
        if (peak > maxVal) maxVal = peak;
      }
      for (let i = 0; i < numBars; i++) peaks[i] /= maxVal;
      return peaks;
    }

    computeMoldedPreviewPeaks(rawBuffer, params, numBars = 140) {
      const data = rawBuffer.getChannelData(0);
      const total = data.length;
      const startIdx = Math.floor(clamp(params.trimStart || 0, 0, 0.90) * total);
      const endIdx = Math.max(startIdx + 64, Math.floor(clamp(params.trimEnd != null ? params.trimEnd : 1, 0.10, 1.0) * total));
      const span = endIdx - startIdx;
      const out = new Float32Array(numBars);
      const env = params.envelope || [1, 0.5, 0];
      const wet = clamp(params.wetness || 0, 0, 1);
      const drive = clamp(params.drive || 0, 0, 1);
      const oscKeep = clamp(params.oscillations != null ? params.oscillations : 0.5, 0, 1);
      const sq = clamp(params.squeeze || 0, 0, 1);

      let maxP = 0.001;
      for (let i = 0; i < numBars; i++) {
        const t = i / (numBars - 1);
        // Squeeze visually compresses the wave energy toward the front
        const srcT = Math.pow(t, 1 + sq * 0.65);
        const s0 = startIdx + Math.floor(srcT * span);
        const s1 = Math.min(endIdx, Math.max(s0 + 1, startIdx + Math.floor(Math.min(1, srcT + 1 / numBars) * span)));
        let peak = 0;
        for (let j = s0; j < s1; j++) {
          const a = Math.abs(data[j]);
          if (a > peak) peak = a;
        }
        const eVal = clamp(interpolateCurve(env, t), 0.0, 1.08);
        let molded = peak * eVal;

        // Emphasize or smooth sphincter oscillations visually
        if (oscKeep > 0.3) {
          const flap = 0.55 + 0.45 * Math.sin(t * (28 + oscKeep * 32));
          molded *= lerp(1.0, flap, (oscKeep - 0.3) * 0.85);
        }

        // Wetness bubbles texture
        if (wet > 0.04) {
          const bubble = 0.5 + 0.5 * Math.sin(t * (22 + wet * 44) + Math.sin(t * 15) * 2.0);
          molded *= (1 - wet * 0.22 + wet * 0.52 * bubble);
        }

        // Drive warmth
        molded = Math.tanh(molded * (1 + drive * 2.0));
        out[i] = molded;
        if (molded > maxP) maxP = molded;
      }
      for (let i = 0; i < numBars; i++) out[i] /= maxP;
      return out;
    }

    /**
     * Native HTMLAudioElement fallback so iOS ALWAYS produces sound loudly even if
     * Web Audio graph nodes ever fail or stay interrupted on WKWebView.
     */
    playFallbackAudio(filename) {
      try {
        const a = new Audio('./assets/farts/' + encodeURIComponent(filename));
        a.volume = 1.0;
        const p = a.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (_) {}
    }

    /**
     * Plays a molded fart instrument cleanly with zero node leaks and real-fart-first sculpting.
     */
    async playInstrument(inst, opts = {}) {
      let ctx;
      try {
        ctx = this.ensureContext();
      } catch (e) {
        this.playFallbackAudio(inst.sampleFilename);
        return null;
      }
      if (this.activeVoices >= this.MAX_VOICES) return null;

      let rawBuf;
      try {
        rawBuf = opts.rawBuffer || (await this.loadSampleBuffer(inst.sampleFilename));
      } catch (e) {
        this.playFallbackAudio(inst.sampleFilename);
        return null;
      }
      const p = opts.paramsOverride || inst.params || (ROLES[inst.role] || ROLES.kick).defaults;
      const t0 = Math.max(ctx.currentTime, opts.when || ctx.currentTime);
      const velocity = clamp(opts.velocity != null ? opts.velocity : 0.9, 0.05, 1.25);
      const dest = opts.destNode || this.compressor;
      const effectiveWet = clamp((p.wetness || 0) + (opts.wetBoost || 0), 0, 1);
      const oscKeep = clamp(p.oscillations != null ? p.oscillations : 0.5, 0, 1);
      const squeeze = clamp(p.squeeze || 0, 0, 1);
      const stretch = clamp(p.stretch != null ? p.stretch : 1.0, 0.45, 2.2);

      const semiOffset = (opts.semitoneOffset || 0) + (p.pitch || 0);
      // Stretch/Pull gently slows/speeds the actual fart playback so it stays organic & non-quacky!
      const playbackBase = clamp(Math.pow(2, semiOffset / 12) / Math.pow(stretch, 0.55), 0.25, 3.2);

      const durTotal = rawBuf.duration;
      const sliceStart = clamp(p.trimStart || 0, 0, 0.90) * durTotal;
      const sliceEnd = clamp(p.trimEnd != null ? p.trimEnd : 1, 0.10, 1.0) * durTotal;
      const sliceDur = Math.max(0.05, sliceEnd - sliceStart);
      // Squeeze tightens duration aggressively; Stretch/Pull extends it for juicy rips
      const baseDecay = clamp(p.decay || 0.28, 0.05, 2.4);
      const targetDur = Math.max(0.055, baseDecay * stretch * (1 - squeeze * 0.42));

      const nodesToDisconnect = [];
      const reg = (n) => { nodesToDisconnect.push(n); return n; };

      // 1. Voice envelope (dramatic sculpting — loud & clear on PC speakers!)
      const voiceOut = reg(ctx.createGain());
      const peakGain = (opts.solo ? 0.92 : 0.64) * velocity;
      const atk = clamp(p.attack || 0.003, 0.001, 0.25);
      voiceOut.gain.setValueAtTime(0.0001, t0);
      const envPts = Array.isArray(p.envelope) && p.envelope.length >= 2 ? p.envelope : [1, 0.5, 0.1, 0];
      voiceOut.gain.linearRampToValueAtTime(Math.max(0.0001, peakGain * Math.max(0.05, envPts[0])), t0 + atk);
      const segs = 10;
      for (let i = 1; i <= segs; i++) {
        const nt = i / segs;
        const ev = clamp(interpolateCurve(envPts, nt), 0.0001, 1.05);
        voiceOut.gain.linearRampToValueAtTime(Math.max(0.0001, peakGain * ev), t0 + Math.max(atk + 0.004, nt * targetDur));
      }
      voiceOut.gain.exponentialRampToValueAtTime(0.0001, t0 + targetDur + 0.035);

      // 2. Real Fart Sample Source (the HERO — boosted cleanly!)
      const src = reg(ctx.createBufferSource());
      src.buffer = rawBuf;

      // Controlled pitch curve bend (±8 st max — preserves real fart character, NEVER duck-quacky!)
      const pCurve = Array.isArray(p.pitchCurve) && p.pitchCurve.length >= 2 ? p.pitchCurve : [0, 0];
      const depthSemi = clamp(p.pitchDrop != null ? p.pitchDrop : 0.28, 0, 1) * 8;
      src.playbackRate.setValueAtTime(clamp(playbackBase * Math.pow(2, (pCurve[0] * depthSemi) / 12), 0.22, 3.6), t0);
      for (let i = 1; i <= 6; i++) {
        const nt = i / 6;
        const cv = clamp(interpolateCurve(pCurve, nt), -1, 1);
        src.playbackRate.linearRampToValueAtTime(clamp(playbackBase * Math.pow(2, (cv * depthSemi) / 12), 0.22, 3.6), t0 + nt * targetDur);
      }

      // Tone filter (capped Q so we NEVER create a sharp duck/wah resonance!)
      const mainFilter = reg(ctx.createBiquadFilter());
      mainFilter.type = p.filterType || 'lowpass';
      mainFilter.frequency.setValueAtTime(clamp(p.filterFreq || 900, 80, 9000), t0);
      mainFilter.Q.setValueAtTime(clamp(p.filterQ || 0.9, 0.5, 1.65), t0);

      // Drive / saturator
      const shaper = reg(ctx.createWaveShaper());
      shaper.curve = makeDistortionCurve(p.drive || 0.2);
      shaper.oversample = 'none';

      // Optional sphincter oscillation booster (choppy rhythmic flutter preservation)
      const oscGate = reg(ctx.createGain());
      oscGate.gain.setValueAtTime(1.0, t0);
      let flutterLfo = null;
      if (oscKeep > 0.52) {
        flutterLfo = reg(ctx.createOscillator());
        flutterLfo.type = 'triangle';
        flutterLfo.frequency.setValueAtTime(18 + oscKeep * 26, t0);
        const fDepth = reg(ctx.createGain());
        fDepth.gain.value = (oscKeep - 0.5) * 0.65;
        flutterLfo.connect(fDepth);
        fDepth.connect(oscGate.gain);
        flutterLfo.start(t0);
        flutterLfo.stop(t0 + targetDur + 0.05);
      }

      src.connect(mainFilter);
      mainFilter.connect(shaper);
      shaper.connect(oscGate);
      oscGate.connect(voiceOut);

      // Parallel REAL FART body anchor (keeps raw fartishness alive at ALL settings!)
      const rawAnchor = reg(ctx.createGain());
      rawAnchor.gain.value = 0.34;
      src.connect(rawAnchor);
      rawAnchor.connect(voiceOut);

      // 3. Acoustic Wetness (NON-QUACKY low-mid squelch + soft bubble flutter, NOT a sharp wah bandpass!)
      let wetLfo = null;
      if (effectiveWet > 0.04) {
        const wetFilter = reg(ctx.createBiquadFilter());
        wetFilter.type = 'lowpass';
        wetFilter.frequency.setValueAtTime(280 + effectiveWet * 380, t0);
        wetFilter.Q.setValueAtTime(0.85 + effectiveWet * 0.95, t0);

        const wetMod = reg(ctx.createGain());
        wetMod.gain.setValueAtTime(effectiveWet * 0.52, t0);

        wetLfo = reg(ctx.createOscillator());
        wetLfo.type = 'sine';
        wetLfo.frequency.setValueAtTime(13 + effectiveWet * 22, t0);
        const wetLfoDepth = reg(ctx.createGain());
        wetLfoDepth.gain.value = effectiveWet * 0.28;
        wetLfo.connect(wetLfoDepth);
        wetLfoDepth.connect(wetMod.gain);

        src.connect(wetFilter);
        wetFilter.connect(wetMod);
        wetMod.connect(voiceOut);
        wetLfo.start(t0);
        wetLfo.stop(t0 + targetDur + 0.05);
      }

      // 4. Subtle sub-punch reinforcement (gentle, never drowns out the real fart!)
      const bodyAmt = clamp(p.bodyBoost || 0, 0, 1);
      if (bodyAmt > 0.06) {
        const bodyOsc = reg(ctx.createOscillator());
        bodyOsc.type = 'sine';
        const bodyGain = reg(ctx.createGain());
        const startHz = inst.role === 'kick' ? 148 : 96;
        const endHz = inst.role === 'kick' ? 44 : 50;
        bodyOsc.frequency.setValueAtTime(startHz, t0);
        bodyOsc.frequency.exponentialRampToValueAtTime(endHz, t0 + Math.min(targetDur, 0.16));
        bodyGain.gain.setValueAtTime(bodyAmt * 0.28 * velocity, t0);
        bodyGain.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.min(targetDur + 0.02, 0.22));
        bodyOsc.connect(bodyGain);
        bodyGain.connect(voiceOut);
        bodyOsc.start(t0);
        bodyOsc.stop(t0 + Math.min(targetDur + 0.04, 0.25));
      }

      // 5. Subtle crackle/snap layer (for snare, hat, clap)
      const crackAmt = clamp(p.crackle || 0, 0, 1);
      if (crackAmt > 0.06 && this.noiseBuffer) {
        const nSrc = reg(ctx.createBufferSource());
        nSrc.buffer = this.noiseBuffer;
        const nFilter = reg(ctx.createBiquadFilter());
        nFilter.type = inst.role === 'hihat' ? 'highpass' : 'bandpass';
        nFilter.frequency.value = inst.role === 'hihat' ? 5000 : 2200;
        const nGain = reg(ctx.createGain());
        nGain.gain.setValueAtTime(crackAmt * 0.18 * velocity, t0);
        nGain.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.min(targetDur, 0.12));
        nSrc.connect(nFilter);
        nFilter.connect(nGain);
        nGain.connect(voiceOut);
        nSrc.start(t0);
        nSrc.stop(t0 + Math.min(targetDur + 0.02, 0.14));
      }

      // Connect voice to deck/master & optional FX sends
      voiceOut.connect(dest);

      const revSend = clamp((opts.reverbSend != null ? opts.reverbSend : p.reverb) || 0, 0, 1);
      if (revSend > 0.03) {
        const rg = reg(ctx.createGain());
        rg.gain.value = revSend * 0.34;
        voiceOut.connect(rg);
        rg.connect(this.reverbNode);
      }

      const dlySend = clamp((opts.delaySend != null ? opts.delaySend : p.delay) || 0, 0, 1);
      if (dlySend > 0.03) {
        const dg = reg(ctx.createGain());
        dg.gain.value = dlySend * 0.26;
        voiceOut.connect(dg);
        dg.connect(this.delayNode);
      }

      // Start sample & schedule clean node teardown so memory/CPU NEVER pile up
      this.activeVoices++;
      const totalDur = targetDur + 0.06;
      src.start(t0, sliceStart, Math.min(sliceDur, Math.max(0.05, sliceDur)));
      src.stop(t0 + totalDur);

      const cleanupMs = Math.max(120, Math.round((t0 - ctx.currentTime + totalDur + 0.18) * 1000));
      let cleaned = false;
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        this.activeVoices = Math.max(0, this.activeVoices - 1);
        for (let i = 0; i < nodesToDisconnect.length; i++) {
          try { nodesToDisconnect[i].disconnect(); } catch (_) {}
        }
      };
      src.onended = cleanup;
      setTimeout(cleanup, cleanupMs);

      return { endTime: t0 + totalDur };
    }

    playScratchChirp(rate = 1.0, wetness = 0.5) {
      const ctx = this.ensureContext();
      if (this.activeVoices >= this.MAX_VOICES) return;
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const base = 78 + Math.abs(rate) * 60;
      osc.frequency.setValueAtTime(base, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(42, base * (rate > 0 ? 1.4 : 0.65)), t0 + 0.06);
      filter.type = 'bandpass';
      filter.frequency.value = 340 + wetness * 620;
      filter.Q.value = 2.6 + wetness * 3.0;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.07, t0 + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.compressor);
      osc.start(t0);
      osc.stop(t0 + 0.08);
      osc.onended = () => {
        try { osc.disconnect(); filter.disconnect(); g.disconnect(); } catch (_) {}
      };
    }

    startRecording() {
      const ctx = this.ensureContext();
      if (!this.recordDest) {
        if (typeof ctx.createMediaStreamDestination !== 'function') {
          throw new Error('Recording unavailable.');
        }
        this.recordDest = ctx.createMediaStreamDestination();
        this.masterGain.connect(this.recordDest);
      }
      if (typeof MediaRecorder === 'undefined') {
        throw new Error('Recording unavailable.');
      }
      this.recordChunks = [];
      const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      let chosenMime = '';
      for (const m of mimeCandidates) {
        if (MediaRecorder.isTypeSupported(m)) { chosenMime = m; break; }
      }
      this.recorder = chosenMime
        ? new MediaRecorder(this.recordDest.stream, { mimeType: chosenMime })
        : new MediaRecorder(this.recordDest.stream);
      this.recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) this.recordChunks.push(ev.data);
      };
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
      return { state: ctx.state, rate: ctx.sampleRate, loaded: this.rawBuffers.size };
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

    createDeckBus() {
      const ctx = this.ensureContext();
      const input = ctx.createGain();
      const low = ctx.createBiquadFilter();
      low.type = 'lowshelf'; low.frequency.value = 180;
      const mid = ctx.createBiquadFilter();
      mid.type = 'peaking'; mid.frequency.value = 950; mid.Q.value = 1.0;
      const high = ctx.createBiquadFilter();
      high.type = 'highshelf'; high.frequency.value = 3200;
      const fader = ctx.createGain(); fader.gain.value = 0.92;
      const xfader = ctx.createGain(); xfader.gain.value = 1.0;
      const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 14000; filter.Q.value = 0.8;
      input.connect(low); low.connect(mid); mid.connect(high);
      high.connect(filter); filter.connect(fader); fader.connect(xfader); xfader.connect(this.compressor);
      return { input, low, mid, high, filter, fader, xfader };
    }
  }

  root.FartDJ = root.FartDJ || {};
  root.FartDJ.ROLES = ROLES;
  root.FartDJ.getWetnessInfo = getWetnessInfo;
  root.FartDJ.computeTemplateMatch = computeTemplateMatch;
  root.FartDJ.interpolateParams = interpolateParams;
  root.FartDJ.FartSynthEngine = FartSynthEngine;
  root.FartDJ.interpolateCurve = interpolateCurve;
})(typeof window !== 'undefined' ? window : globalThis);
