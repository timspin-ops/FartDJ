/**
 * FartDJ v7 — Punchy Pre-Baked Studio + Real-Fart Audio Engine + True Vinyl Scratching
 *
 * Highlights:
 *  - All 48 real fart recordings supported up to 4.8s (no chopping off Harley / Big Poot 102!)
 *  - True Bathroom Tile Reverb (procedural convolution IR), Reverse, Sub-Bass Booster,
 *    Wetness gurgle + bubble pops, Drive warmth, non-quacky low-Q tone shaping
 *  - Modern club studio instruments (layered punchy 808 kick, wire snare, metallic hats,
 *    lush Rhodes minor-7th chords, organ stabs, sliding 808 sub, funky cowbell, brass!)
 *  - Master DynamicsCompressor glue so beats hit warm, full, and loud without clipping
 *  - TRUE bidirectional vinyl scratching (real-time forward/reverse buffer scrubbing!)
 *  - iOS WKWebView safe: single-buffer voices, voice stealing, playback audioSession,
 *    status-0 fetch + XHR fallback, graceful decode error reporting
 */
(function (root) {
  'use strict';

  const WETNESS_LABELS = [
    { max: 0.16, label: 'DRY', color: '#CBD5E1' },
    { max: 0.40, label: 'DAMP', color: '#60A5FA' },
    { max: 0.65, label: 'JUICY', color: '#22C55E' },
    { max: 0.86, label: 'WET', color: '#FACC15' },
    { max: 1.01, label: 'SWAMP', color: '#F97316' },
  ];

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function getWetnessInfo(w) {
    const val = clamp(Number(w) || 0, 0, 1);
    return WETNESS_LABELS.find((x) => val < x.max) || WETNESS_LABELS[WETNESS_LABELS.length - 1];
  }

  function findActiveBounds(data, sr) {
    let peak = 0;
    for (let i = 0; i < data.length; i++) {
      const a = Math.abs(data[i]);
      if (a > peak) peak = a;
    }
    if (peak < 0.005) return { start: 0, end: data.length, peak };
    const startThr = peak * 0.055;
    const endThr = peak * 0.028;
    let start = 0;
    while (start < data.length && Math.abs(data[start]) < startThr) start++;
    let end = data.length - 1;
    while (end > start && Math.abs(data[end]) < endThr) end--;
    start = Math.max(0, start - Math.floor(0.012 * sr));
    end = Math.min(data.length, end + Math.floor(0.04 * sr));
    if (end - start < Math.floor(0.05 * sr)) {
      start = 0;
      end = data.length;
    }
    return { start, end, peak };
  }

  /**
   * Procedural "Tiled Bathroom Stall" impulse response — hilarious, crisp, surprisingly musical!
   */
  function createBathroomReverbIR(ctx, durSec = 1.15) {
    const sr = ctx.sampleRate || 44100;
    const len = Math.floor(sr * durSec);
    const ir = ctx.createBuffer(2, len, sr);
    let seed = 9001;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed / 1073741823.5) - 1; };

    // Crisp early tile slapback reflections
    const earlyMs = [9, 17, 29, 43, 61, 83, 113];
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      let lp = 0;
      earlyMs.forEach((ms, idx) => {
        const pos = Math.floor(((ms + ch * 3.5) / 1000) * sr);
        if (pos < len) {
          d[pos] += (ch === 0 ? 0.55 : 0.5) * Math.pow(0.76, idx);
        }
      });
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const n = rand();
        lp += (0.28 - t * 0.16) * (n - lp);
        const env = Math.pow(1 - t, 2.35) * (i < 48 ? i / 48 : 1);
        d[i] += lp * env * 0.42;
      }
    }
    return ir;
  }

  /**
   * Modern, warm, punchy pure-JS studio instrument baker!
   * Every melodic sound is tuned cleanly to C root and responds musically to `semitoneOffset`.
   */
  function bakeStudioInstrument(ctx, kind) {
    const sr = ctx.sampleRate || 44100;
    const durMap = {
      studio_kick: 0.38,
      studio_snare: 0.24,
      studio_hat: 0.068,
      studio_ohat: 0.26,
      studio_clap: 0.26,
      studio_shaker: 0.08,
      studio_rim: 0.085,
      studio_cowbell: 0.21,
      studio_bass: 0.46,
      studio_808: 0.68,
      studio_chord: 0.56,
      studio_organ: 0.34,
      studio_stab: 0.48,
      studio_arp: 0.64,
      studio_brass: 0.46,
      studio_crash: 0.95,
    };
    const dur = durMap[kind] || 0.32;
    const len = Math.floor(sr * dur);
    const buf = ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);

    let p1 = 0, p2 = 0, p3 = 0, p4 = 0, lp = 0, lp2 = 0, hpPrevIn = 0, hpPrevOut = 0;
    let seed = 2027 + kind.length * 97;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed / 1073741823.5) - 1; };

    for (let i = 0; i < len; i++) {
      const t = i / sr;
      let v = 0;

      if (kind === 'studio_kick') {
        // Fat club kick: snappy click + punchy chest + round 49 Hz sub
        const f = 49 + 165 * Math.exp(-t * 36) + 42 * Math.exp(-t * 110);
        p1 += (2 * Math.PI * f) / sr;
        const body = Math.sin(p1) * Math.exp(-t * 6.8);
        const punch = Math.sin(p1 * 2) * Math.exp(-t * 48) * 0.22;
        const click = rand() * Math.exp(-t * 240) * 0.26;
        v = Math.tanh((body * 1.35 + punch + click) * 1.28);
      } else if (kind === 'studio_snare') {
        // Layered studio snare: tuned shell + crisp snappy wires
        const f = 188 + 110 * Math.exp(-t * 42);
        p1 += (2 * Math.PI * f) / sr;
        p2 += (2 * Math.PI * 332) / sr;
        const shell = (Math.sin(p1) * 0.65 + Math.sin(p2) * 0.25) * Math.exp(-t * 22);
        const n = rand();
        lp += 0.38 * (n - lp);
        const hp = 0.82 * (hpPrevOut + lp - hpPrevIn);
        hpPrevIn = lp; hpPrevOut = hp;
        const wires = hp * Math.exp(-t * 14.5) * 0.85;
        const crack = rand() * Math.exp(-t * 130) * 0.28;
        v = Math.tanh((shell + wires + crack) * 1.25);
      } else if (kind === 'studio_hat' || kind === 'studio_ohat') {
        // Crisp 6-partial metallic hi-hat shimmer (sounds WAY better than plain noise!)
        const freqs = [312, 468, 622, 811, 1084, 1528];
        let metal = 0;
        for (let k = 0; k < freqs.length; k++) {
          metal += Math.sin(2 * Math.PI * freqs[k] * t * 3.1) > 0 ? 1 : -1;
        }
        metal /= freqs.length;
        const raw = metal * 0.55 + rand() * 0.45;
        const hp = 0.88 * (hpPrevOut + raw - hpPrevIn);
        hpPrevIn = raw; hpPrevOut = hp;
        const decayRate = kind === 'studio_hat' ? 68 : 11.5;
        v = hp * Math.exp(-t * decayRate) * (kind === 'studio_hat' ? 0.62 : 0.48);
      } else if (kind === 'studio_shaker') {
        const n = rand();
        const hp = 0.85 * (hpPrevOut + n - hpPrevIn);
        hpPrevIn = n; hpPrevOut = hp;
        const env = Math.sin(Math.min(1, t / dur) * Math.PI);
        v = hp * env * env * 0.44;
      } else if (kind === 'studio_clap') {
        // Thick multi-hand club clap + airy tail
        const b1 = Math.exp(-Math.pow((t - 0.004) / 0.0045, 2));
        const b2 = Math.exp(-Math.pow((t - 0.015) / 0.005, 2)) * 0.88;
        const b3 = Math.exp(-Math.pow((t - 0.026) / 0.0055, 2)) * 0.92;
        const tail = Math.exp(-Math.max(0, t - 0.032) * 18) * (t > 0.028 ? 0.86 : 0);
        const n = rand();
        lp += 0.34 * (n - lp);
        const hp = 0.78 * (hpPrevOut + lp - hpPrevIn);
        hpPrevIn = lp; hpPrevOut = hp;
        v = Math.tanh(hp * (b1 + b2 + b3 + tail) * 1.4);
      } else if (kind === 'studio_rim') {
        p1 += (2 * Math.PI * 1680) / sr;
        p2 += (2 * Math.PI * 490) / sr;
        const body = Math.sin(p1) * 0.5 + Math.sin(p2) * 0.48;
        v = Math.tanh((body + rand() * 0.25) * Math.exp(-t * 62) * 1.5);
      } else if (kind === 'studio_cowbell') {
        // Classic 808-style cowbell tuned slightly warmer
        p1 += (2 * Math.PI * 545) / sr;
        p2 += (2 * Math.PI * 816) / sr;
        const sq1 = Math.sin(p1) >= 0 ? 1 : -1;
        const sq2 = Math.sin(p2) >= 0 ? 1 : -1;
        const raw = (sq1 + sq2) * 0.45;
        lp += 0.22 * (raw - lp);
        const hp = 0.78 * (hpPrevOut + lp - hpPrevIn);
        hpPrevIn = lp; hpPrevOut = hp;
        v = hp * Math.exp(-t * 20) * 0.88;
      } else if (kind === 'studio_bass') {
        // Punchy warm deep-house bass (C2 = 65.41 Hz) with plucked harmonic filter envelope
        const f = 65.41;
        p1 += (2 * Math.PI * f) / sr;
        p2 += (2 * Math.PI * f * 2) / sr;
        const saw = ((p1 / (2 * Math.PI)) % 1) * 2 - 1;
        const raw = Math.sin(p1) * 0.72 + saw * 0.42 + Math.sin(p2) * 0.22;
        const cut = 0.045 + 0.22 * Math.exp(-t * 14);
        lp += cut * (raw - lp);
        lp2 += cut * (lp - lp2);
        v = Math.tanh(lp2 * 2.1) * Math.min(1, t * 180) * Math.exp(-t * 4.4);
      } else if (kind === 'studio_808') {
        // Huge booming trap 808 sub (C1/C2 sweet spot) with pitch punch
        const f = 55 + 68 * Math.exp(-t * 46);
        p1 += (2 * Math.PI * f) / sr;
        const sub = Math.sin(p1) + 0.22 * Math.sin(p1 * 2);
        const env = Math.min(1, t * 240) * Math.exp(-t * 2.75);
        v = Math.tanh(sub * 1.45) * env;
      } else if (kind === 'studio_chord' || kind === 'studio_stab') {
        // Silky Rhodes-style minor-7th chord (C4, Eb4, G4, Bb4) with gentle warmth!
        p1 += (2 * Math.PI * 261.63) / sr;
        p2 += (2 * Math.PI * 311.13) / sr;
        p3 += (2 * Math.PI * 392.00) / sr;
        p4 += (2 * Math.PI * 466.16) / sr;
        const tine = Math.sin(p1 * 3) * Math.exp(-t * 18) * 0.14;
        const raw = (Math.sin(p1) + Math.sin(p2) * 0.92 + Math.sin(p3) * 0.9 + Math.sin(p4) * 0.65) * 0.28 + tine;
        const cut = 0.07 + 0.28 * Math.exp(-t * 8.5);
        lp += cut * (raw - lp);
        v = Math.tanh(lp * 1.65) * Math.min(1, t * 140) * Math.exp(-t * (kind === 'studio_stab' ? 6.2 : 4.2));
      } else if (kind === 'studio_organ') {
        // Bouncy funky M1-style disco/house organ stab!
        p1 += (2 * Math.PI * 261.63) / sr;
        p2 += (2 * Math.PI * 523.25) / sr;
        p3 += (2 * Math.PI * 311.13) / sr;
        p4 += (2 * Math.PI * 392.00) / sr;
        const raw = Math.sin(p1) * 0.4 + Math.sin(p2) * 0.25 + Math.sin(p3) * 0.35 + Math.sin(p4) * 0.35;
        const click = Math.exp(-t * 180) * 0.15;
        lp += 0.22 * (raw - lp);
        v = Math.tanh((lp + click * Math.sin(p2)) * 1.3) * Math.min(1, t * 220) * Math.exp(-t * 9.5);
      } else if (kind === 'studio_arp') {
        const notes = [261.63, 311.13, 392.00, 523.25];
        const stepDur = dur / notes.length;
        const idxN = Math.min(notes.length - 1, Math.floor(t / stepDur));
        const lt = t - idxN * stepDur;
        const f = notes[idxN];
        p1 += (2 * Math.PI * f) / sr;
        p2 += (2 * Math.PI * f * 2) / sr;
        const raw = Math.sin(p1) * 0.72 + Math.sin(p2) * 0.24 * Math.exp(-lt * 16);
        lp += 0.24 * (raw - lp);
        v = lp * Math.min(1, lt * 180) * Math.exp(-lt * 8.5) * 0.96;
      } else if (kind === 'studio_brass') {
        // Fat warm brass horn stab (saw unison, low-pass swept!)
        const f = 196.0;
        p1 += (2 * Math.PI * f) / sr;
        p2 += (2 * Math.PI * (f * 1.006)) / sr;
        p3 += (2 * Math.PI * (f * 1.498)) / sr;
        const s1 = ((p1 / (2 * Math.PI)) % 1) * 2 - 1;
        const s2 = ((p2 / (2 * Math.PI)) % 1) * 2 - 1;
        const s3 = ((p3 / (2 * Math.PI)) % 1) * 2 - 1;
        const raw = s1 * 0.42 + s2 * 0.36 + s3 * 0.34;
        const cut = 0.06 + 0.26 * Math.exp(-t * 7);
        lp += cut * (raw - lp);
        lp2 += cut * (lp - lp2);
        v = Math.tanh(lp2 * 1.7) * Math.min(1, t * 75) * Math.exp(-t * 4.4);
      } else if (kind === 'studio_crash') {
        const raw = rand() * 0.7 + Math.sin(2 * Math.PI * 3420 * t) * 0.15 + Math.sin(2 * Math.PI * 5180 * t) * 0.15;
        const hp = 0.86 * (hpPrevOut + raw - hpPrevIn);
        hpPrevIn = raw; hpPrevOut = hp;
        v = hp * Math.exp(-t * 3.8) * 0.56;
      }

      if (i < 24) v *= i / 24;
      d[i] = clamp(v, -0.96, 0.96);
    }
    return buf;
  }

  /**
   * Pure-JS Fart Sculptor & Baker!
   * Preserves ALL the hilarious real character of the 48 recordings (up to 4.8s!)
   * while letting you mold Pitch, Stretch/Length, Trim, Wetness, Sub Bass, Drive,
   * Flap/Wobble, Tone, and Reverse!
   */
  function bakeMoldedAudioBuffer(ctx, rawBuf, params) {
    const sr = rawBuf.sampleRate;
    const rawData = rawBuf.getChannelData(0);
    const total = rawData.length;
    const p = params || {};

    let s0 = Math.floor(clamp(p.trimStart != null ? p.trimStart : 0, 0, 0.92) * total);
    let s1 = Math.max(s0 + 256, Math.floor(clamp(p.trimEnd != null ? p.trimEnd : 1, 0.08, 1.0) * total));
    const sliceLen = s1 - s0;

    // Smart natural duration! Respects long epic farts up to 4.8s!
    const stretch = clamp(p.stretch != null ? p.stretch : 1.0, 0.3, 2.5);
    const baseRate = clamp(Math.pow(2, (p.pitch || 0) / 12) / Math.pow(stretch, 0.55), 0.25, 3.2);
    const rawSliceSec = sliceLen / sr;
    const naturalOutSec = rawSliceSec / baseRate;
    const maxCap = p.decay && p.decay > 0 ? clamp(p.decay * stretch, 0.12, 4.8) : 4.8;
    const outDur = clamp(p.useFullLength !== false ? Math.min(naturalOutSec, 4.8) : Math.min(naturalOutSec, maxCap), 0.09, 4.8);
    const outLen = Math.max(512, Math.floor(outDur * sr));

    const outBuf = ctx.createBuffer(1, outLen, sr);
    const out = outBuf.getChannelData(0);

    const wet = clamp(p.wetness != null ? p.wetness : 0.2, 0, 1);
    const oscKeep = clamp(p.oscillations != null ? p.oscillations : 0.0, 0, 1);
    const drive = clamp(p.drive != null ? p.drive : 0.0, 0, 1);
    const subBass = clamp(p.subBass != null ? p.subBass : 0.0, 0, 1);
    const tone = clamp(p.tone != null ? p.tone : 0.72, 0.08, 1.0); // 0=dark muffled, 1=wide open crisp
    const reverse = Boolean(p.reverse);

    // Non-quacky gentle tone filter (keeps natural fart body when tone is high!)
    const fFreq = 260 + Math.pow(tone, 2.2) * 8600;
    const dt = 1 / sr;
    const rc = 1 / (2 * Math.PI * fFreq);
    const lpAlpha = clamp(dt / (rc + dt), 0.01, 0.99);
    let lpState = 0;
    let lpWet = 0;
    const wetAlpha = clamp(dt / (1 / (2 * Math.PI * (280 + wet * 320)) + dt), 0.01, 0.95);

    // Wetness bubble pops (procedural squelch!)
    let wSeed = 4242;
    const wRand = () => { wSeed = (wSeed * 16807) % 2147483647; return (wSeed / 1073741823.5); };
    const bubbleTimes = [];
    if (wet > 0.34) {
      const count = Math.floor(3 + wet * 18);
      for (let b = 0; b < count; b++) {
        bubbleTimes.push({
          t: 0.05 + wRand() * 0.88,
          w: 0.01 + wRand() * 0.024,
          f: 240 + wRand() * 540,
          amp: 0.25 + wRand() * 0.5,
        });
      }
    }

    let readPos = reverse ? (sliceLen - 2) : 0;
    const fadeIn = Math.min(outLen, Math.max(20, Math.floor(0.003 * sr)));
    const fadeOut = Math.min(outLen, Math.max(48, Math.floor(0.018 * sr)));
    let subPhase = 0;
    let envFollow = 0;
    let peak = 0.001;

    for (let i = 0; i < outLen; i++) {
      const nt = i / Math.max(1, outLen - 1);
      const bubbleWobble = wet > 0.32 ? Math.sin(nt * (20 + wet * 42) * Math.PI * 2) * (wet - 0.28) * 0.14 : 0;
      const stepRate = Math.max(0.18, baseRate * (1 + bubbleWobble));

      const idx = s0 + Math.floor(readPos);
      let sample = 0;
      if (idx >= s0 && idx < s1 - 1) {
        const frac = readPos - Math.floor(readPos);
        sample = rawData[idx] * (1 - frac) + rawData[idx + 1] * frac;
      }
      readPos += reverse ? -stepRate : stepRate;
      if ((!reverse && readPos >= sliceLen - 1) || (reverse && readPos <= 0)) break;

      // Envelope follower for sub-harmonic butt-bass layer!
      const absS = Math.abs(sample);
      envFollow = envFollow * 0.992 + absS * 0.008;

      // Gentle tone filter (bypassed near tone=1 so natural farts stay crisp & real!)
      let filtered = sample;
      if (tone < 0.96) {
        lpState += lpAlpha * (sample - lpState);
        filtered = lpState * (1 - tone * 0.35) + sample * (tone * 0.35);
      }

      // Wetness sculpting: DRY = airy crisp puff <-> SWAMP = juicy gurgle + bubble pops!
      if (wet < 0.16) {
        lpWet += 0.045 * (filtered - lpWet);
        filtered = filtered - lpWet * (0.55 * (1 - wet / 0.16));
      } else if (wet > 0.30) {
        lpWet += wetAlpha * (sample - lpWet);
        const modDepth = (wet - 0.24) * 0.92;
        const gurgle = 1 - modDepth * 0.48 + modDepth * 0.56 * Math.sin(nt * (16 + wet * 34) * Math.PI * 2);
        let popSum = 0;
        for (let b = 0; b < bubbleTimes.length; b++) {
          const bb = bubbleTimes[b];
          const dtB = nt - bb.t;
          if (Math.abs(dtB) < bb.w) {
            const win = 1 - Math.abs(dtB) / bb.w;
            popSum += Math.sin(dtB * bb.f * Math.PI * 2) * win * win * bb.amp;
          }
        }
        filtered = filtered * gurgle + (lpWet * 0.65 + popSum * 0.52) * (wet - 0.22);
      }

      // Optional Flap / Cheek-Oscillation modulator
      if (oscKeep > 0.08) {
        const depth = oscKeep * 0.78;
        const mod = 1 - depth + depth * (0.5 + 0.5 * Math.sin(nt * (9 + oscKeep * 28) * Math.PI * 2));
        filtered *= mod;
      }

      // Optional Sub-Harmonic 808 Butt-Bass layer (tracks fart loudness!)
      if (subBass > 0.02) {
        const subFreq = 58 + (p.pitch || 0) * 1.8;
        subPhase += (2 * Math.PI * Math.max(36, Math.min(120, subFreq))) / sr;
        filtered += Math.sin(subPhase) * Math.min(1, envFollow * 2.8) * subBass * 1.05;
      }

      // Gentle click-free fade in/out
      let env = 1;
      if (i < fadeIn) env *= i / fadeIn;
      if (i > outLen - fadeOut) env *= (outLen - i) / fadeOut;

      // Drive warmth (clean when drive=0!)
      let y = drive > 0.02
        ? Math.tanh(filtered * env * (1 + drive * 3.4))
        : filtered * env;

      out[i] = y;
      const a = Math.abs(y);
      if (a > peak) peak = a;
    }

    const norm = peak > 0.01 ? 0.92 / peak : 1;
    for (let i = 0; i < outLen; i++) out[i] *= norm;
    return outBuf;
  }

  /**
   * Creates a reversed clone of a mono AudioBuffer for REAL backward vinyl scratching!
   */
  function reverseBuffer(ctx, srcBuf) {
    const rev = ctx.createBuffer(1, srcBuf.length, srcBuf.sampleRate);
    const s = srcBuf.getChannelData(0);
    const d = rev.getChannelData(0);
    for (let i = 0; i < s.length; i++) {
      d[i] = s[s.length - 1 - i];
    }
    return rev;
  }

  class FartSynthEngine {
    constructor() {
      this.ctx = null;
      this.masterComp = null;
      this.masterGain = null;
      this.reverbNode = null;
      this.reverbSend = null;
      this.recordDest = null;

      this.manifest = [];
      this.rawBuffers = new Map();
      this.bakedBuffers = new Map();
      this.scratchPairs = new Map();   // key -> { fwd, rev, duration }
      this.activeVoices = [];
      this.MAX_VOICES = 18;

      // Live turntable scratch session state
      this.scratchState = {
        active: false,
        src: null,
        gain: null,
        hissSrc: null,
        hissGain: null,
        dir: 0,           // 1 fwd, -1 rev
        pair: null,
        posSec: 0,        // playback head inside fwd buffer [0..dur]
        stopTimer: null,
      };
      this.hissBuffer = null;

      this.recorder = null;
      this.recordChunks = [];
      this.isRecording = false;
      this.lastMixBlob = null;
      this.lastMixUrl = null;
      this.onAudioStateChange = null;
      this.lastError = '';
      this.failedSamples = new Set();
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

        // Warm club DynamicsCompressor glue + Master Gain
        this.masterComp = this.ctx.createDynamicsCompressor();
        this.masterComp.threshold.value = -13;
        this.masterComp.knee.value = 18;
        this.masterComp.ratio.value = 4.2;
        this.masterComp.attack.value = 0.006;
        this.masterComp.release.value = 0.14;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 1.08;

        this.masterComp.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        // Shared Bathroom Tile Reverb bus!
        try {
          this.reverbSend = this.ctx.createGain();
          this.reverbSend.gain.value = 1.0;
          this.reverbNode = this.ctx.createConvolver();
          this.reverbNode.buffer = createBathroomReverbIR(this.ctx, 1.15);
          const revOut = this.ctx.createGain();
          revOut.gain.value = 0.58;
          this.reverbSend.connect(this.reverbNode);
          this.reverbNode.connect(revOut);
          revOut.connect(this.masterComp);
        } catch (_) {
          this.reverbSend = null;
        }

        // Loopable vinyl surface hiss buffer for tactile scratching!
        const sr = this.ctx.sampleRate || 44100;
        this.hissBuffer = this.ctx.createBuffer(1, sr, sr);
        const hd = this.hissBuffer.getChannelData(0);
        let lp = 0;
        for (let i = 0; i < sr; i++) {
          const n = Math.random() * 2 - 1;
          lp += 0.25 * (n - lp);
          const pop = Math.random() < 0.0012 ? (Math.random() * 2 - 1) * 0.65 : 0;
          hd[i] = (n - lp) * 0.14 + pop;
        }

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
      this.manifest = (data.files || []).map((f) => ({
        id: f.id,
        name: f.name,
        filename: f.filename,
        ext: (f.ext || '').toLowerCase(),
        durationSec: f.durationSec || 0.5,
        peaks: Array.isArray(f.peaks) ? f.peaks : [],
        meta: f.meta || {},
        url: './assets/farts/' + encodeURIComponent(f.filename),
      }));
      return this.manifest;
    }

    async fetchBytesLocal(url) {
      try {
        const resp = await fetch(url);
        if (resp.ok || resp.status === 0 || resp.status === 206) {
          const buf = await resp.arrayBuffer();
          if (buf && buf.byteLength > 64) return buf;
        }
      } catch (_) {}

      return await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', url, true);
        xhr.responseType = 'arraybuffer';
        xhr.onload = () => {
          const ok = xhr.status === 0 || (xhr.status >= 200 && xhr.status < 300);
          if (ok && xhr.response && xhr.response.byteLength > 64) resolve(xhr.response);
          else reject(new Error(`XHR status=${xhr.status}`));
        };
        xhr.onerror = () => reject(new Error(`XHR error`));
        xhr.send();
      });
    }

    async loadSampleBuffer(filename) {
      if (this.rawBuffers.has(filename)) return this.rawBuffers.get(filename);
      if (this.failedSamples.has(filename)) throw new Error(`Unsupported codec: ${filename}`);
      const ctx = this.ensureContext();
      const url = './assets/farts/' + encodeURIComponent(filename);
      let arr;
      try {
        arr = await this.fetchBytesLocal(url);
      } catch (e) {
        this.failedSamples.add(filename);
        throw new Error(`Fetch ${filename}: ${(e && e.message) || e}`);
      }
      let decoded;
      try {
        decoded = await new Promise((resolve, reject) => {
          const p = ctx.decodeAudioData(arr.slice(0), resolve, reject);
          if (p && typeof p.then === 'function') p.then(resolve, reject);
        });
      } catch (e) {
        this.failedSamples.add(filename);
        throw new Error(`Decode failed (${filename})`);
      }

      const rawLen = decoded.length;
      const chCount = decoded.numberOfChannels || 1;
      const temp = new Float32Array(rawLen);
      for (let i = 0; i < rawLen; i++) {
        let sum = 0;
        for (let ch = 0; ch < chCount; ch++) sum += decoded.getChannelData(ch)[i];
        temp[i] = sum / chCount;
      }
      const bounds = findActiveBounds(temp, decoded.sampleRate);
      // Keep up to 5.5 seconds so epic real farts stay EPIC!
      const activeLen = Math.min(bounds.end - bounds.start, Math.floor(decoded.sampleRate * 5.5));
      const mono = ctx.createBuffer(1, Math.max(512, activeLen), decoded.sampleRate);
      const dst = mono.getChannelData(0);
      const norm = bounds.peak > 0.001 ? 0.94 / bounds.peak : 1;
      for (let i = 0; i < activeLen; i++) {
        dst[i] = temp[bounds.start + i] * norm;
      }
      this.rawBuffers.set(filename, mono);
      return mono;
    }

    computePeaksFromBuffer(buf, numBars = 96) {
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

    bakeInstrument(inst, rawBufferOverride = null) {
      const ctx = this.ensureContext();
      if (inst.isStudio && inst.studioKind) {
        const buf = bakeStudioInstrument(ctx, inst.studioKind);
        const peaks = this.computePeaksFromBuffer(buf, 96);
        const entry = { buffer: buf, peaks };
        this.bakedBuffers.set(inst.id, entry);
        return entry;
      }
      const raw = rawBufferOverride || this.rawBuffers.get(inst.sampleFilename);
      if (!raw) return null;
      const p = inst.params || {};
      const buf = bakeMoldedAudioBuffer(ctx, raw, p);
      const peaks = this.computePeaksFromBuffer(buf, 96);
      const entry = { buffer: buf, peaks };
      this.bakedBuffers.set(inst.id, entry);
      // Clear cached scratch pair if re-baked
      this.scratchPairs.delete(inst.id);
      return entry;
    }

    getBakedEntry(inst) {
      return this.bakedBuffers.get(inst.id) || null;
    }

    triggerBuffer(buf, opts = {}) {
      if (!buf) return;
      const ctx = this.ensureContext();
      const t0 = ctx.currentTime;
      const dest = opts.destNode || this.masterComp;
      const vel = clamp(opts.velocity != null ? opts.velocity : 0.9, 0.05, 1.3);
      const gainLevel = (opts.solo ? 0.94 : 0.62) * vel;
      const rate = clamp(Math.pow(2, (opts.semitoneOffset || 0) / 12), 0.25, 3.2);
      const echo = clamp(opts.echo || 0, 0, 1);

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

      let echoGain = null;
      if (echo > 0.04 && this.reverbSend) {
        echoGain = ctx.createGain();
        echoGain.gain.value = echo * 0.95;
        g.connect(echoGain);
        echoGain.connect(this.reverbSend);
      }

      let cleaned = false;
      const entry = { src, gain: g, cleanup: null };
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        const idx = this.activeVoices.indexOf(entry);
        if (idx > -1) this.activeVoices.splice(idx, 1);
        try { src.disconnect(); g.disconnect(); if (echoGain) echoGain.disconnect(); } catch (_) {}
      };
      entry.cleanup = cleanup;
      this.activeVoices.push(entry);

      src.onended = cleanup;
      src.start(t0);
      setTimeout(cleanup, Math.ceil((buf.duration / rate) * 1000) + 200);
    }

    playInstrumentSync(inst, opts = {}) {
      if (!inst) return false;
      let entry = this.bakedBuffers.get(inst.id);
      if (!entry && inst.isStudio && inst.studioKind) {
        entry = this.bakeInstrument(inst);
      } else if (!entry && this.rawBuffers.has(inst.sampleFilename)) {
        entry = this.bakeInstrument(inst);
      }
      if (!entry || !entry.buffer) return false;

      const echo = opts.echo != null ? opts.echo : ((inst.params && inst.params.echo) || 0);
      const arpMode = (inst.params && inst.params.arpMode) || 'off';
      if (arpMode !== 'off' && !opts.skipArp) {
        const patterns = {
          up: [0, 3, 7, 10],
          down: [10, 7, 3, 0],
          bounce: [0, 4, 7, 12],
        };
        const notes = patterns[arpMode] || patterns.up;
        notes.forEach((semi, idx) => {
          setTimeout(() => {
            this.triggerBuffer(entry.buffer, {
              ...opts,
              echo,
              semitoneOffset: (opts.semitoneOffset || 0) + semi,
              velocity: (opts.velocity != null ? opts.velocity : 0.9) * (idx === 0 ? 1.0 : 0.84),
            });
          }, idx * 96);
        });
        return true;
      }

      this.triggerBuffer(entry.buffer, { ...opts, echo });
      return true;
    }

    async playInstrument(inst, opts = {}) {
      try {
        if (!inst) return false;
        if (this.playInstrumentSync(inst, opts)) return true;
        if (!inst.isStudio && inst.sampleFilename) {
          await this.loadSampleBuffer(inst.sampleFilename);
          this.bakeInstrument(inst);
          return this.playInstrumentSync(inst, opts);
        }
        return false;
      } catch (e) {
        this.lastError = String((e && e.message) || e);
        return false;
      }
    }

    async playRawSample(filename, opts = {}) {
      try {
        const buf = this.rawBuffers.get(filename) || await this.loadSampleBuffer(filename);
        this.triggerBuffer(buf, { solo: true, ...opts });
        return true;
      } catch (e) {
        this.lastError = String((e && e.message) || e);
        return false;
      }
    }

    /* =====================================================================
       TRUE BIDIRECTIONAL VINYL SCRATCH ENGINE
       Scrubs forward (clockwise) AND backward (counter-clockwise) in real time
       using a matched { fwd, rev } pair + velocity-mapped playbackRate & hiss!
    ===================================================================== */
    ensureScratchPair(inst) {
      const ctx = this.ensureContext();
      let srcBuf = null;
      let key = 'default';
      if (inst) {
        key = inst.id || inst.sampleFilename || 'default';
        if (this.scratchPairs.has(key)) return this.scratchPairs.get(key);
        const baked = this.bakedBuffers.get(inst.id);
        if (baked && baked.buffer) srcBuf = baked.buffer;
        else if (inst.sampleFilename && this.rawBuffers.has(inst.sampleFilename)) {
          srcBuf = this.rawBuffers.get(inst.sampleFilename);
        }
      }
      if (!srcBuf) {
        srcBuf = Array.from(this.rawBuffers.values())[0] || null;
      }
      if (!srcBuf) return null;

      // Trim scratch loop to the juiciest ~1.4s core so back-and-forth wikka scratches feel super tight!
      const maxLen = Math.min(srcBuf.length, Math.floor(srcBuf.sampleRate * 1.6));
      let fwd = srcBuf;
      if (srcBuf.length > maxLen) {
        fwd = ctx.createBuffer(1, maxLen, srcBuf.sampleRate);
        fwd.getChannelData(0).set(srcBuf.getChannelData(0).subarray(0, maxLen));
      }
      const rev = reverseBuffer(ctx, fwd);
      const pair = { fwd, rev, duration: fwd.duration };
      this.scratchPairs.set(key, pair);
      return pair;
    }

    beginScratch(inst, destNode = null) {
      const ctx = this.unlockAudio();
      this.endScratch();
      const pair = this.ensureScratchPair(inst);
      if (!pair) return false;

      const s = this.scratchState;
      s.active = true;
      s.pair = pair;
      s.dir = 0;
      s.posSec = 0;
      s.dest = destNode || this.masterComp;

      // Tactile continuous vinyl hiss modulated by hand speed!
      if (this.hissBuffer) {
        s.hissSrc = ctx.createBufferSource();
        s.hissSrc.buffer = this.hissBuffer;
        s.hissSrc.loop = true;
        s.hissGain = ctx.createGain();
        s.hissGain.gain.value = 0.0;
        s.hissSrc.connect(s.hissGain);
        s.hissGain.connect(this.masterComp);
        s.hissSrc.start(0);
      }
      return true;
    }

    updateScratch(velocityRadPerSec) {
      const s = this.scratchState;
      if (!s.active || !s.pair) return;
      const ctx = this.ensureContext();
      const t0 = ctx.currentTime;
      const absV = Math.abs(velocityRadPerSec);

      clearTimeout(s.stopTimer);

      // Hand paused / super slow -> mute cleanly so real stop-and-go "wikka-pause-wikka" works!
      if (absV < 0.35) {
        if (s.gain) {
          s.gain.gain.cancelScheduledValues(t0);
          s.gain.gain.setTargetAtTime(0.0001, t0, 0.015);
        }
        if (s.hissGain) s.hissGain.gain.setTargetAtTime(0.0, t0, 0.018);
        return;
      }

      const newDir = velocityRadPerSec >= 0 ? 1 : -1;
      // Map hand angular velocity to realistic DJ turntable pitch/rate (0.35x .. 3.2x)
      const rate = clamp(absV * 0.24, 0.35, 3.2);
      const targetVol = clamp(0.42 + absV * 0.085, 0.42, 0.98);

      // Advance tracked playhead inside [0, duration)
      s.posSec = (s.posSec + newDir * rate * 0.025) % s.pair.duration;
      if (s.posSec < 0) s.posSec += s.pair.duration;

      // Switch between forward buffer & reversed buffer immediately on direction change!
      if (newDir !== s.dir || !s.src) {
        if (s.src) {
          const oldSrc = s.src;
          const oldGain = s.gain;
          try {
            oldGain.gain.cancelScheduledValues(t0);
            oldGain.gain.setTargetAtTime(0.0001, t0, 0.004);
            oldSrc.stop(t0 + 0.018);
          } catch (_) {}
          setTimeout(() => { try { oldSrc.disconnect(); oldGain.disconnect(); } catch (_) {} }, 50);
        }

        const src = ctx.createBufferSource();
        src.buffer = newDir === 1 ? s.pair.fwd : s.pair.rev;
        src.loop = true;
        src.playbackRate.setValueAtTime(rate, t0);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(targetVol, t0 + 0.006);

        src.connect(g);
        g.connect(s.dest || this.masterComp);

        // Start from mirrored offset so direction changes scrub the EXACT same groove spot!
        const startOffset = newDir === 1
          ? clamp(s.posSec, 0, Math.max(0, s.pair.duration - 0.02))
          : clamp(s.pair.duration - s.posSec, 0, Math.max(0, s.pair.duration - 0.02));
        src.start(t0, startOffset);

        s.src = src;
        s.gain = g;
        s.dir = newDir;
      } else {
        s.src.playbackRate.setTargetAtTime(rate, t0, 0.012);
        s.gain.gain.setTargetAtTime(targetVol, t0, 0.01);
      }

      if (s.hissGain) {
        s.hissGain.gain.setTargetAtTime(clamp(absV * 0.028, 0.04, 0.24), t0, 0.012);
      }

      // Auto-silence 65ms after hand stops moving (even if finger is still holding the record!)
      s.stopTimer = setTimeout(() => {
        if (s.gain && this.ctx) {
          s.gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.015);
        }
        if (s.hissGain && this.ctx) {
          s.hissGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.018);
        }
      }, 65);
    }

    endScratch() {
      const s = this.scratchState;
      clearTimeout(s.stopTimer);
      s.active = false;
      s.dir = 0;
      const t0 = this.ctx ? this.ctx.currentTime : 0;
      if (s.src) {
        const os = s.src, og = s.gain;
        try {
          og.gain.cancelScheduledValues(t0);
          og.gain.setTargetAtTime(0.0001, t0, 0.008);
          os.stop(t0 + 0.03);
        } catch (_) {}
        setTimeout(() => { try { os.disconnect(); og.disconnect(); } catch (_) {} }, 60);
        s.src = null;
        s.gain = null;
      }
      if (s.hissSrc) {
        const hs = s.hissSrc, hg = s.hissGain;
        try {
          hg.gain.setTargetAtTime(0.0, t0, 0.008);
          hs.stop(t0 + 0.03);
        } catch (_) {}
        setTimeout(() => { try { hs.disconnect(); hg.disconnect(); } catch (_) {} }, 60);
        s.hissSrc = null;
        s.hissGain = null;
      }
    }

    /**
     * 1-Tap hilarious DJ Scratch Macros!
     */
    playAutoScratch(macro, inst) {
      const ctx = this.unlockAudio();
      const pair = this.ensureScratchPair(inst);
      if (!pair) return false;
      const t0 = ctx.currentTime;

      if (macro === 'wikka') {
        // Classic hip-hop baby-scratch wikka-wikka-PFRRT!
        const seq = [
          { d: 1, t: 0.00, dur: 0.085, r: 1.55, g: 0.85 },
          { d: -1, t: 0.09, dur: 0.08, r: 1.75, g: 0.8 },
          { d: 1, t: 0.175, dur: 0.085, r: 1.85, g: 0.9 },
          { d: -1, t: 0.265, dur: 0.075, r: 1.6, g: 0.78 },
          { d: 1, t: 0.35, dur: 0.24, r: 1.0, g: 0.95 },
        ];
        seq.forEach((step) => {
          const src = ctx.createBufferSource();
          src.buffer = step.d === 1 ? pair.fwd : pair.rev;
          src.playbackRate.setValueAtTime(step.r, t0 + step.t);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t0 + step.t);
          g.gain.linearRampToValueAtTime(step.g, t0 + step.t + 0.008);
          g.gain.linearRampToValueAtTime(0.0001, t0 + step.t + step.dur);
          src.connect(g); g.connect(this.masterComp);
          src.start(t0 + step.t, 0, Math.min(step.dur + 0.03, src.buffer.duration));
          src.onended = () => { try { src.disconnect(); g.disconnect(); } catch (_) {} };
        });
        return true;
      }

      if (macro === 'backspin') {
        // Dramatic turntable power-down backspin rip!
        const src = ctx.createBufferSource();
        src.buffer = pair.rev;
        src.playbackRate.setValueAtTime(2.6, t0);
        src.playbackRate.exponentialRampToValueAtTime(0.28, t0 + 0.85);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.92, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.9);
        src.connect(g); g.connect(this.masterComp);
        if (this.reverbSend) {
          const eg = ctx.createGain();
          eg.gain.value = 0.5;
          g.connect(eg); eg.connect(this.reverbSend);
        }
        src.start(t0);
        src.onended = () => { try { src.disconnect(); g.disconnect(); } catch (_) {} };
        return true;
      }

      if (macro === 'airhorn') {
        // Classic DJ triple-stab: BWWAA-BWWAA-BWAAAA!
        [0, 0.14, 0.28].forEach((dt, idx) => {
          setTimeout(() => {
            this.triggerBuffer(pair.fwd, {
              solo: true,
              semitoneOffset: idx === 2 ? 2 : 0,
              velocity: idx === 2 ? 1.15 : 0.92,
              echo: idx === 2 ? 0.6 : 0.15,
            });
          }, dt * 1000);
        });
        return true;
      }

      if (macro === 'boom') {
        // Huge bathroom-tile echo bass drop fart!
        this.triggerBuffer(pair.fwd, { solo: true, semitoneOffset: -5, velocity: 1.15, echo: 0.95 });
        return true;
      }
      return false;
    }

    playNeedleDrop() {
      const ctx = this.unlockAudio();
      const sr = ctx.sampleRate || 44100;
      const len = Math.floor(sr * 0.15);
      const buf = ctx.createBuffer(1, len, sr);
      const d = buf.getChannelData(0);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const thump = Math.sin(2 * Math.PI * (82 * Math.exp(-t * 26)) * t) * Math.exp(-t * 32) * 0.68;
        const n = Math.random() * 2 - 1;
        lp += 0.3 * (n - lp);
        const crack = (n - lp) * Math.exp(-t * 18) * (Math.random() < 0.09 ? 0.9 : 0.24);
        d[i] = clamp(thump + crack, -0.95, 0.95);
      }
      this.triggerBuffer(buf, { solo: true, velocity: 0.8 });
    }

    playTestBeep() {
      const ctx = this.unlockAudio();
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, t0);
      osc.frequency.exponentialRampToValueAtTime(783.99, t0 + 0.12);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.32, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.26);
      osc.onended = () => { try { osc.disconnect(); g.disconnect(); } catch (_) {} };
      return {
        state: ctx.state,
        manifest: this.manifest.length,
        loaded: this.rawBuffers.size,
        baked: this.bakedBuffers.size,
        err: this.lastError,
      };
    }

    createDeckBus() {
      const ctx = this.ensureContext();
      const input = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 18000;
      filter.Q.value = 0.8;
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
  }

  root.FartDJ = root.FartDJ || {};
  root.FartDJ.getWetnessInfo = getWetnessInfo;
  root.FartDJ.bakeMoldedAudioBuffer = bakeMoldedAudioBuffer;
  root.FartDJ.bakeStudioInstrument = bakeStudioInstrument;
  root.FartDJ.FartSynthEngine = FartSynthEngine;
})(typeof window !== 'undefined' ? window : globalThis);
