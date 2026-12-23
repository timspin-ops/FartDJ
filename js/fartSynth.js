/**
 * FartDJ Acoustic Molding & Wetness DSP Engine
 * Turns raw fart recordings into punchy percussion (Kick, Snare, Hi-Hat, Bongo, Clap),
 * Bass, Lead, and FX Riser instruments — with real-time Acoustic Wetness synthesis
 * (bubbly squelch modulation, wet flutter harmonics, and resonant flap sheen),
 * NOT just generic reverb dry/wet.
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
      desc: 'Low-end sub thump with tight chest-shaking punch',
      defaults: {
        trimStart: 0.0, trimEnd: 0.65,
        pitch: -10, pitchDrop: 0.65,
        attack: 0.004, decay: 0.28,
        filterType: 'lowpass', filterFreq: 320, filterQ: 2.2,
        wetness: 0.28, drive: 0.35, reverb: 0.12, delay: 0.0,
        bodyBoost: 0.72, crackle: 0.05,
        envelope: [1.0, 0.72, 0.42, 0.18, 0.02],
        pitchCurve: [1.0, 0.25, -0.3, -0.65, -0.8],
      },
    },
    snare: {
      id: 'snare',
      label: 'Snare',
      short: 'SNARE',
      color: '#22C55E',
      icon: '💥',
      desc: 'Crisp crack + noisy rattle with snappy tail',
      defaults: {
        trimStart: 0.0, trimEnd: 0.48,
        pitch: 2, pitchDrop: 0.35,
        attack: 0.002, decay: 0.22,
        filterType: 'bandpass', filterFreq: 1450, filterQ: 1.1,
        wetness: 0.42, drive: 0.45, reverb: 0.24, delay: 0.0,
        bodyBoost: 0.35, crackle: 0.68,
        envelope: [1.0, 0.58, 0.34, 0.14, 0.0],
        pitchCurve: [0.6, 0.15, -0.1, -0.25, -0.3],
      },
    },
    hihat: {
      id: 'hihat',
      label: 'Hi-Hat',
      short: 'HAT',
      color: '#60A5FA',
      icon: '✨',
      desc: 'Tight metallic sizzle sculpted from top-end flutter',
      defaults: {
        trimStart: 0.05, trimEnd: 0.34,
        pitch: 14, pitchDrop: 0.0,
        attack: 0.001, decay: 0.095,
        filterType: 'highpass', filterFreq: 2600, filterQ: 1.8,
        wetness: 0.2, drive: 0.25, reverb: 0.1, delay: 0.08,
        bodyBoost: 0.0, crackle: 0.85,
        envelope: [1.0, 0.42, 0.12, 0.02, 0.0],
        pitchCurve: [0.4, 0.2, 0.1, 0.0, 0.0],
      },
    },
    bongo: {
      id: 'bongo',
      label: 'Bongo',
      short: 'BONGO',
      color: '#FACC15',
      icon: '🪘',
      desc: 'Bouncy hollow skin pop with playful upward pitch',
      defaults: {
        trimStart: 0.0, trimEnd: 0.42,
        pitch: 5, pitchDrop: -0.35,
        attack: 0.003, decay: 0.18,
        filterType: 'bandpass', filterFreq: 680, filterQ: 3.4,
        wetness: 0.5, drive: 0.18, reverb: 0.22, delay: 0.12,
        bodyBoost: 0.48, crackle: 0.15,
        envelope: [0.95, 0.8, 0.45, 0.16, 0.0],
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
      defaults: {
        trimStart: 0.02, trimEnd: 0.45,
        pitch: 4, pitchDrop: 0.1,
        attack: 0.002, decay: 0.24,
        filterType: 'bandpass', filterFreq: 1850, filterQ: 1.5,
        wetness: 0.55, drive: 0.38, reverb: 0.36, delay: 0.1,
        bodyBoost: 0.15, crackle: 0.58,
        envelope: [1.0, 0.25, 0.92, 0.32, 0.05],
        pitchCurve: [0.2, 0.0, 0.15, -0.1, -0.2],
      },
    },
    bass: {
      id: 'bass',
      label: 'Bass',
      short: 'BASS',
      color: '#8B5CF6',
      icon: '🎸',
      desc: 'Thick sub-harmonic growl that rumbles the floor',
      defaults: {
        trimStart: 0.0, trimEnd: 0.9,
        pitch: -12, pitchDrop: 0.12,
        attack: 0.015, decay: 0.55,
        filterType: 'lowpass', filterFreq: 480, filterQ: 4.0,
        wetness: 0.48, drive: 0.52, reverb: 0.16, delay: 0.08,
        bodyBoost: 0.85, crackle: 0.08,
        envelope: [0.95, 0.92, 0.82, 0.55, 0.08],
        pitchCurve: [0.15, 0.0, -0.05, 0.08, -0.15],
      },
    },
    lead: {
      id: 'lead',
      label: 'Lead Synth',
      short: 'LEAD',
      color: '#38BDF8',
      icon: '🎺',
      desc: 'Playable melodic fart horn with vibrant harmonic edge',
      defaults: {
        trimStart: 0.05, trimEnd: 0.92,
        pitch: 7, pitchDrop: -0.08,
        attack: 0.018, decay: 0.52,
        filterType: 'bandpass', filterFreq: 980, filterQ: 3.0,
        wetness: 0.36, drive: 0.4, reverb: 0.34, delay: 0.28,
        bodyBoost: 0.22, crackle: 0.22,
        envelope: [0.8, 1.0, 0.85, 0.52, 0.08],
        pitchCurve: [-0.1, 0.15, 0.3, 0.1, -0.05],
      },
    },
    riser: {
      id: 'riser',
      label: 'FX Riser',
      short: 'FX',
      color: '#F472B6',
      icon: '🚀',
      desc: 'Building whoosh-to-rip sweep for DJ drops',
      defaults: {
        trimStart: 0.0, trimEnd: 1.0,
        pitch: 0, pitchDrop: -0.85,
        attack: 0.18, decay: 1.1,
        filterType: 'bandpass', filterFreq: 1200, filterQ: 2.8,
        wetness: 0.65, drive: 0.35, reverb: 0.48, delay: 0.35,
        bodyBoost: 0.25, crackle: 0.4,
        envelope: [0.15, 0.42, 0.72, 1.0, 0.18],
        pitchCurve: [-0.8, -0.35, 0.15, 0.65, 1.0],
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

  function getWetnessInfo(w) {
    const val = clamp(Number(w) || 0, 0, 1);
    return WETNESS_LABELS.find((x) => val < x.max) || WETNESS_LABELS[WETNESS_LABELS.length - 1];
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function makeDistortionCurve(amount) {
    const k = clamp(amount, 0, 1) * 48;
    const n = 256;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = k < 0.01 ? x : ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  function buildNoiseBuffer(ctx, durSec = 0.8) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * durSec));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  function buildTileReverbIR(ctx, durSec = 1.15) {
    const rate = ctx.sampleRate;
    const len = Math.max(1, Math.floor(rate * durSec));
    const ir = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      // Tiled bathroom early reflections + smooth tail
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, 2.35);
        const early = i < rate * 0.08 && (i % Math.floor(rate * 0.013) < 12) ? 0.55 : 0;
        d[i] = ((Math.random() * 2 - 1) * 0.65 + early * (Math.random() * 2 - 1)) * env;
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

  class FartSynthEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.compressor = null;
      this.masterAnalyser = null;
      this.recordDest = null;
      this.reverbNode = null;
      this.reverbReturn = null;
      this.delayNode = null;
      this.delayFeedback = null;
      this.delayReturn = null;
      this.noiseBuffer = null;

      this.rawBuffers = new Map(); // filename -> AudioBuffer
      this.moldedCache = new Map(); // key -> { buffer, peaks }
      this.manifest = [];

      this.recorder = null;
      this.recordChunks = [];
      this.isRecording = false;
      this.lastMixBlob = null;
      this.lastMixUrl = null;
    }

    ensureContext() {
      if (!this.ctx) {
        const Ctx = root.AudioContext || root.webkitAudioContext;
        if (!Ctx) throw new Error('Web Audio API is not supported in this browser.');
        this.ctx = new Ctx();

        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -12;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 4.5;
        this.compressor.attack.value = 0.004;
        this.compressor.release.value = 0.14;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.92;

        this.masterAnalyser = this.ctx.createAnalyser();
        this.masterAnalyser.fftSize = 256;
        this.masterAnalyser.smoothingTimeConstant = 0.78;

        this.recordDest = this.ctx.createMediaStreamDestination();

        // Shared Bathroom Tile Reverb bus
        this.reverbNode = this.ctx.createConvolver();
        this.reverbNode.buffer = buildTileReverbIR(this.ctx, 1.25);
        this.reverbReturn = this.ctx.createGain();
        this.reverbReturn.gain.value = 0.52;
        this.reverbNode.connect(this.reverbReturn);
        this.reverbReturn.connect(this.compressor);

        // Shared Slapback Echo bus
        this.delayNode = this.ctx.createDelay(1.0);
        this.delayNode.delayTime.value = 0.19;
        this.delayFeedback = this.ctx.createGain();
        this.delayFeedback.gain.value = 0.34;
        this.delayReturn = this.ctx.createGain();
        this.delayReturn.gain.value = 0.45;
        this.delayNode.connect(this.delayFeedback);
        this.delayFeedback.connect(this.delayNode);
        this.delayNode.connect(this.delayReturn);
        this.delayReturn.connect(this.compressor);

        this.noiseBuffer = buildNoiseBuffer(this.ctx, 1.2);

        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.masterAnalyser);
        this.masterAnalyser.connect(this.ctx.destination);
        this.masterGain.connect(this.recordDest);
      }

      if (this.ctx.state === 'suspended') {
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
      if (this.rawBuffers.has(filename)) {
        return this.rawBuffers.get(filename);
      }
      const ctx = this.ensureContext();
      const url = './assets/farts/' + encodeURIComponent(filename);
      const resp = await fetch(url);
      if (!resp.ok) throw new Error('Failed to fetch ' + filename);
      const arr = await resp.arrayBuffer();
      const buf = await ctx.decodeAudioData(arr);
      this.rawBuffers.set(filename, buf);
      return buf;
    }

    /**
     * Extracts normalized waveform peaks for drawing raw or molded waveforms.
     */
    computePeaksFromBuffer(audioBuffer, numBars = 120) {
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
      for (let i = 0; i < numBars; i++) {
        peaks[i] = peaks[i] / maxVal;
      }
      return peaks;
    }

    /**
     * Computes a real-time preview waveform of what the molded instrument looks like,
     * showing trim, envelope curve, pitch squeeze, and wetness bubble texture.
     */
    computeMoldedPreviewPeaks(rawBuffer, params, numBars = 140) {
      const data = rawBuffer.getChannelData(0);
      const total = data.length;
      const startIdx = Math.floor(clamp(params.trimStart, 0, 0.92) * total);
      const endIdx = Math.max(startIdx + 64, Math.floor(clamp(params.trimEnd, 0.08, 1.0) * total));
      const span = endIdx - startIdx;
      const out = new Float32Array(numBars);
      const env = params.envelope || [1, 0.5, 0];
      const wet = clamp(params.wetness || 0, 0, 1);
      const drive = clamp(params.drive || 0, 0, 1);
      const crackle = clamp(params.crackle || 0, 0, 1);

      let maxP = 0.001;
      for (let i = 0; i < numBars; i++) {
        const t = i / (numBars - 1);
        const s0 = startIdx + Math.floor(t * span);
        const s1 = Math.min(endIdx, Math.max(s0 + 1, startIdx + Math.floor(((i + 1) / numBars) * span)));
        let peak = 0;
        for (let j = s0; j < s1; j++) {
          const a = Math.abs(data[j]);
          if (a > peak) peak = a;
        }
        // Apply user-sculpted envelope
        const eVal = clamp(interpolateCurve(env, t), 0.02, 1.1);
        let molded = peak * eVal;

        // Show acoustic wetness bubbles/squelch modulation
        if (wet > 0.02) {
          const bubble = 0.5 + 0.5 * Math.sin(t * (26 + wet * 48) + Math.sin(t * 17) * 2.2);
          molded = molded * (1 - wet * 0.25 + wet * 0.58 * bubble);
        }

        // Show body punch on early transient
        if (params.bodyBoost > 0.05) {
          const punch = Math.exp(-t * 4.5) * params.bodyBoost * 0.55;
          molded = Math.max(molded, punch * eVal);
        }

        // Show crackle / hat shimmer density
        if (crackle > 0.1) {
          const fuzz = 0.85 + 0.3 * Math.abs(Math.sin(i * 1.97));
          molded *= fuzz;
        }

        // Soft saturation visual boost
        molded = Math.tanh(molded * (1 + drive * 2.4));
        out[i] = molded;
        if (molded > maxP) maxP = molded;
      }
      for (let i = 0; i < numBars; i++) {
        out[i] = out[i] / maxP;
      }
      return out;
    }

    /**
     * Play a molded instrument right now (or scheduled at `when` for tight step sequencing).
     * Optional `semitoneOffset` lets Lead/Bass play melodies, and `destNode` lets DJ decks route through EQ/crossfader.
     */
    async playInstrument(inst, opts = {}) {
      const ctx = this.ensureContext();
      const rawBuf = opts.rawBuffer || (await this.loadSampleBuffer(inst.sampleFilename));
      const p = inst.params || (ROLES[inst.role] || ROLES.kick).defaults;
      const t0 = Math.max(ctx.currentTime, opts.when || ctx.currentTime);
      const velocity = clamp(opts.velocity != null ? opts.velocity : 1.0, 0.05, 1.4);
      const dest = opts.destNode || this.compressor;
      const wetBoost = clamp(opts.wetBoost != null ? opts.wetBoost : 0, -0.5, 0.8);
      const effectiveWet = clamp((p.wetness || 0) + wetBoost, 0, 1);
      const semiOffset = (opts.semitoneOffset || 0) + (p.pitch || 0);
      const playbackBase = Math.pow(2, semiOffset / 12);

      // Determine sample slice
      const durTotal = rawBuf.duration;
      const sliceStart = clamp(p.trimStart || 0, 0, 0.92) * durTotal;
      const sliceEnd = clamp(p.trimEnd != null ? p.trimEnd : 1, 0.08, 1.0) * durTotal;
      const sliceDur = Math.max(0.04, sliceEnd - sliceStart);
      const targetDur = clamp(p.decay || 0.25, 0.05, 2.8);

      // Output bus for this voice
      const voiceOut = ctx.createGain();
      voiceOut.gain.setValueAtTime(0.0001, t0);
      voiceOut.gain.linearRampToValueAtTime(0.88 * velocity, t0 + clamp(p.attack || 0.004, 0.001, 0.35));

      // Apply user-sculpted multi-point envelope curve
      const envPts = Array.isArray(p.envelope) && p.envelope.length >= 2 ? p.envelope : [1, 0.5, 0.1, 0];
      const steps = 12;
      for (let i = 1; i <= steps; i++) {
        const nt = i / steps;
        const val = Math.max(0.0001, interpolateCurve(envPts, nt) * 0.88 * velocity);
        voiceOut.gain.linearRampToValueAtTime(val, t0 + Math.max(0.008, nt * targetDur));
      }
      voiceOut.gain.exponentialRampToValueAtTime(0.0001, t0 + targetDur + 0.045);

      // Main sample source
      const src = ctx.createBufferSource();
      src.buffer = rawBuf;

      // Apply user-sculpted pitch curve over the note
      const pCurve = Array.isArray(p.pitchCurve) && p.pitchCurve.length >= 2 ? p.pitchCurve : [0, 0];
      const pitchDepth = clamp(p.pitchDrop != null ? p.pitchDrop : 0.2, -1, 1);
      src.playbackRate.setValueAtTime(clamp(playbackBase * Math.pow(2, (pCurve[0] * 12 * Math.abs(pitchDepth)) / 12), 0.18, 4.5), t0);
      for (let i = 1; i <= 6; i++) {
        const nt = i / 6;
        const curveVal = interpolateCurve(pCurve, nt);
        const rate = clamp(playbackBase * Math.pow(2, (curveVal * 12 * Math.abs(pitchDepth)) / 12), 0.18, 4.5);
        src.playbackRate.linearRampToValueAtTime(rate, t0 + nt * targetDur);
      }

      // Main tone filter
      const mainFilter = ctx.createBiquadFilter();
      mainFilter.type = p.filterType || 'lowpass';
      const baseFreq = clamp(p.filterFreq || 800, 75, 10000);
      mainFilter.frequency.setValueAtTime(baseFreq, t0);
      mainFilter.Q.setValueAtTime(clamp(p.filterQ || 1.4, 0.4, 12), t0);

      // WETNESS DSP (Acoustic Wetness: bubbly resonant formant sweep + squelch LFO + wet splash harmonics)
      const wetFilter = ctx.createBiquadFilter();
      wetFilter.type = 'bandpass';
      wetFilter.frequency.setValueAtTime(340 + effectiveWet * 620, t0);
      wetFilter.Q.setValueAtTime(1.2 + effectiveWet * 7.5, t0);

      const wetLfo = ctx.createOscillator();
      wetLfo.type = 'sine';
      wetLfo.frequency.setValueAtTime(14 + effectiveWet * 28, t0);
      const wetLfoDepth = ctx.createGain();
      wetLfoDepth.gain.setValueAtTime(effectiveWet * (220 + effectiveWet * 520), t0);
      wetLfo.connect(wetLfoDepth);
      wetLfoDepth.connect(wetFilter.frequency);

      // Second bubble chirp oscillator modulated for squelchy moisture
      const wetSubOsc = ctx.createOscillator();
      wetSubOsc.type = 'triangle';
      wetSubOsc.frequency.setValueAtTime(110 + effectiveWet * 140, t0);
      wetSubOsc.frequency.exponentialRampToValueAtTime(65 + effectiveWet * 90, t0 + Math.min(targetDur, 0.3));
      const bubbleLfo = ctx.createOscillator();
      bubbleLfo.type = 'sine';
      bubbleLfo.frequency.setValueAtTime(19 + effectiveWet * 33, t0);
      const bubbleDepth = ctx.createGain();
      bubbleDepth.gain.setValueAtTime(45 + effectiveWet * 180, t0);
      bubbleLfo.connect(bubbleDepth);
      bubbleDepth.connect(wetSubOsc.frequency);

      const wetGain = ctx.createGain();
      wetGain.gain.setValueAtTime(effectiveWet * 0.72, t0);
      const wetSubGain = ctx.createGain();
      wetSubGain.gain.setValueAtTime(effectiveWet * effectiveWet * 0.24, t0);

      // Drive / Saturator (warm analog crunch so farts aren't thin/dry)
      const shaper = ctx.createWaveShaper();
      shaper.curve = makeDistortionCurve(p.drive || 0.25);
      shaper.oversample = '2x';

      // Connect main sample path
      src.connect(mainFilter);
      mainFilter.connect(shaper);
      shaper.connect(voiceOut);

      // Parallel acoustic wetness squelch path
      src.connect(wetFilter);
      wetFilter.connect(wetGain);
      wetGain.connect(shaper);

      wetSubOsc.connect(wetSubGain);
      wetSubGain.connect(wetFilter);

      // Sub Body Punch synthesizer (makes Kick & Bass hit like a real club drum!)
      let bodyOsc = null;
      if ((p.bodyBoost || 0) > 0.04) {
        bodyOsc = ctx.createOscillator();
        bodyOsc.type = 'sine';
        const bodyGain = ctx.createGain();
        const startHz = inst.role === 'kick' ? 165 : inst.role === 'bass' ? 98 * Math.pow(2, (opts.semitoneOffset || 0) / 12) : 210;
        const endHz = inst.role === 'kick' ? 42 : inst.role === 'bass' ? 48 * Math.pow(2, (opts.semitoneOffset || 0) / 12) : 115;
        bodyOsc.frequency.setValueAtTime(startHz, t0);
        bodyOsc.frequency.exponentialRampToValueAtTime(Math.max(30, endHz), t0 + Math.min(targetDur, 0.22));
        bodyGain.gain.setValueAtTime(clamp(p.bodyBoost, 0, 1) * 0.65 * velocity, t0);
        bodyGain.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.min(targetDur + 0.03, 0.42));
        bodyOsc.connect(bodyGain);
        bodyGain.connect(voiceOut);
        bodyOsc.start(t0);
        bodyOsc.stop(t0 + Math.min(targetDur + 0.06, 0.46));
      }

      // Crackle / Air sizzle layer (makes Hi-Hat, Snare, Clap snap!)
      let noiseSrc = null;
      if ((p.crackle || 0) > 0.04 && this.noiseBuffer) {
        noiseSrc = ctx.createBufferSource();
        noiseSrc.buffer = this.noiseBuffer;
        const nFilter = ctx.createBiquadFilter();
        nFilter.type = inst.role === 'hihat' ? 'highpass' : 'bandpass';
        nFilter.frequency.setValueAtTime(inst.role === 'hihat' ? 5200 : 2100 + effectiveWet * 900, t0);
        nFilter.Q.setValueAtTime(inst.role === 'hihat' ? 1.2 : 0.9, t0);
        const nGain = ctx.createGain();
        const crackAmt = clamp(p.crackle, 0, 1) * 0.36 * velocity;
        nGain.gain.setValueAtTime(crackAmt, t0);
        nGain.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.min(targetDur, inst.role === 'hihat' ? 0.09 : 0.22));
        noiseSrc.connect(nFilter);
        nFilter.connect(nGain);
        nGain.connect(voiceOut);
        noiseSrc.start(t0);
        noiseSrc.stop(t0 + Math.min(targetDur + 0.04, 0.28));
      }

      // Route to destination + FX sends
      voiceOut.connect(dest);

      const revSend = clamp((opts.reverbSend != null ? opts.reverbSend : p.reverb) || 0, 0, 1);
      if (revSend > 0.02) {
        const rg = ctx.createGain();
        rg.gain.value = revSend * 0.58;
        voiceOut.connect(rg);
        rg.connect(this.reverbNode);
      }

      const dlySend = clamp((opts.delaySend != null ? opts.delaySend : p.delay) || 0, 0, 1);
      if (dlySend > 0.02) {
        const dg = ctx.createGain();
        dg.gain.value = dlySend * 0.45;
        voiceOut.connect(dg);
        dg.connect(this.delayNode);
      }

      const playDur = Math.max(targetDur + 0.06, Math.min(sliceDur / playbackBase, targetDur + 0.1));
      src.start(t0, sliceStart, Math.min(sliceDur, Math.max(0.05, sliceDur)));
      src.stop(t0 + playDur);
      wetLfo.start(t0);
      wetLfo.stop(t0 + playDur);
      bubbleLfo.start(t0);
      bubbleLfo.stop(t0 + playDur);
      wetSubOsc.start(t0);
      wetSubOsc.stop(t0 + playDur);

      return { endTime: t0 + playDur };
    }

    /**
     * Play a quick DJ airhorn-style fart drop or vinyl scratch chirp
     */
    playScratchChirp(rate = 1.0, wetness = 0.5) {
      const ctx = this.ensureContext();
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const base = 75 + Math.abs(rate) * 68;
      osc.frequency.setValueAtTime(base, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(42, base * (rate > 0 ? 1.45 : 0.62)), t0 + 0.065);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(340 + wetness * 680, t0);
      filter.Q.setValueAtTime(2.8 + wetness * 3.5, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.09, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.075);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.compressor);
      osc.start(t0);
      osc.stop(t0 + 0.085);
    }

    /**
     * Live master mix recording (WebM/Ogg/MP4 via MediaRecorder)
     */
    startRecording() {
      const ctx = this.ensureContext();
      if (!this.recordDest || typeof MediaRecorder === 'undefined') {
        throw new Error('Recording is not supported in this browser.');
      }
      this.recordChunks = [];
      const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      let chosenMime = '';
      for (const m of mimeCandidates) {
        if (MediaRecorder.isTypeSupported(m)) {
          chosenMime = m;
          break;
        }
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
        if (!this.recorder || !this.isRecording) {
          resolve(null);
          return;
        }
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

    getMasterSpectrum() {
      if (!this.masterAnalyser) return null;
      const arr = new Uint8Array(this.masterAnalyser.frequencyBinCount);
      this.masterAnalyser.getByteFrequencyData(arr);
      return arr;
    }

    createDeckBus() {
      const ctx = this.ensureContext();
      const input = ctx.createGain();
      const low = ctx.createBiquadFilter();
      low.type = 'lowshelf';
      low.frequency.value = 180;
      const mid = ctx.createBiquadFilter();
      mid.type = 'peaking';
      mid.frequency.value = 950;
      mid.Q.value = 1.0;
      const high = ctx.createBiquadFilter();
      high.type = 'highshelf';
      high.frequency.value = 3200;
      const fader = ctx.createGain();
      fader.gain.value = 0.85;
      const xfader = ctx.createGain();
      xfader.gain.value = 1.0;

      input.connect(low);
      low.connect(mid);
      mid.connect(high);
      high.connect(fader);
      fader.connect(xfader);
      xfader.connect(this.compressor);

      return { input, low, mid, high, fader, xfader };
    }
  }

  root.FartDJ = root.FartDJ || {};
  root.FartDJ.ROLES = ROLES;
  root.FartDJ.getWetnessInfo = getWetnessInfo;
  root.FartDJ.FartSynthEngine = FartSynthEngine;
  root.FartDJ.interpolateCurve = interpolateCurve;
})(typeof window !== 'undefined' ? window : globalThis);
