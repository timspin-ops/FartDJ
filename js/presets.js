/**
 * Default molded fart instruments and multi-track grooves for instant play & DJ mixing.
 * All sample filenames come straight from Guess the Fart's VaultPreLoads library.
 */
(function (root) {
  'use strict';

  const DEFAULT_INSTRUMENTS = [
    {
      id: 'inst_kick_sub',
      name: 'Sub-Cheek 808',
      role: 'kick',
      sampleFilename: '558128__jixolros__big-realpoot101.wav',
      sampleName: 'Big Real Poot 101',
      params: {
        trimStart: 0.0, trimEnd: 0.58,
        pitch: -11, pitchDrop: 0.72,
        attack: 0.003, decay: 0.30,
        filterType: 'lowpass', filterFreq: 290, filterQ: 2.6,
        wetness: 0.24, drive: 0.42, reverb: 0.12, delay: 0.0,
        bodyBoost: 0.34, crackle: 0.04, oscillations: 0.18, squeeze: 0.65,
        envelope: [1.0, 0.72, 0.36, 0.14, 0.02],
        pitchCurve: [1.0, 0.22, -0.35, -0.7, -0.85],
      },
    },
    {
      id: 'inst_snare_crack',
      name: 'Tile Crack Snare',
      role: 'snare',
      sampleFilename: '846007__mellonius__ripper.wav',
      sampleName: 'Ripper',
      params: {
        trimStart: 0.0, trimEnd: 0.52,
        pitch: 2, pitchDrop: 0.35,
        attack: 0.002, decay: 0.21,
        filterType: 'bandpass', filterFreq: 1520, filterQ: 1.15,
        wetness: 0.46, drive: 0.48, reverb: 0.28, delay: 0.0,
        bodyBoost: 0.14, crackle: 0.36, oscillations: 0.55, squeeze: 0.50,
        envelope: [1.0, 0.56, 0.32, 0.12, 0.0],
        pitchCurve: [0.6, 0.12, -0.1, -0.25, -0.3],
      },
    },
    {
      id: 'inst_hihat_sizzle',
      name: 'Crisp Puff Hat',
      role: 'hihat',
      sampleFilename: '879761__binaryoptionsindicatorsignals__fart-classic.mp3',
      sampleName: 'Fart Classic',
      params: {
        trimStart: 0.02, trimEnd: 0.45,
        pitch: 15, pitchDrop: 0.0,
        attack: 0.001, decay: 0.088,
        filterType: 'highpass', filterFreq: 2850, filterQ: 1.9,
        wetness: 0.18, drive: 0.28, reverb: 0.12, delay: 0.08,
        bodyBoost: 0.0, crackle: 0.42, oscillations: 0.35, squeeze: 0.82,
        envelope: [1.0, 0.38, 0.1, 0.02, 0.0],
        pitchCurve: [0.4, 0.2, 0.1, 0.0, 0.0],
      },
    },
    {
      id: 'inst_bongo_frog',
      name: 'Bullfrog Bongo',
      role: 'bongo',
      sampleFilename: '558488__jixolros__small-realpoot110-bullfrog.wav',
      sampleName: 'Small Real Poot 110 Bullfrog',
      params: {
        trimStart: 0.0, trimEnd: 0.46,
        pitch: 4, pitchDrop: -0.38,
        attack: 0.003, decay: 0.19,
        filterType: 'bandpass', filterFreq: 690, filterQ: 3.6,
        wetness: 0.62, drive: 0.2, reverb: 0.24, delay: 0.14,
        bodyBoost: 0.18, crackle: 0.08, oscillations: 0.68, squeeze: 0.45,
        envelope: [0.95, 0.82, 0.46, 0.15, 0.0],
        pitchCurve: [-0.28, 0.38, 0.22, 0.06, 0.0],
      },
    },
    {
      id: 'inst_clap_cheek',
      name: 'Triple Cheek Clap',
      role: 'clap',
      sampleFilename: '523467__tv_ling__perfect-fart.mp3',
      sampleName: 'Perfect Fart',
      params: {
        trimStart: 0.0, trimEnd: 0.72,
        pitch: 5, pitchDrop: 0.12,
        attack: 0.002, decay: 0.25,
        filterType: 'bandpass', filterFreq: 1920, filterQ: 1.4,
        wetness: 0.54, drive: 0.4, reverb: 0.38, delay: 0.1,
        bodyBoost: 0.06, crackle: 0.32, oscillations: 0.74, squeeze: 0.48,
        envelope: [1.0, 0.24, 0.94, 0.32, 0.05],
        pitchCurve: [0.22, 0.0, 0.16, -0.1, -0.2],
      },
    },
    {
      id: 'inst_bass_growl',
      name: 'Swamp Sub Bass',
      role: 'bass',
      sampleFilename: '573745__unfa__authentic-fart.flac',
      sampleName: 'Authentic Fart',
      params: {
        trimStart: 0.0, trimEnd: 0.82,
        pitch: -12, pitchDrop: 0.15,
        attack: 0.012, decay: 0.48,
        filterType: 'lowpass', filterFreq: 460, filterQ: 4.2,
        wetness: 0.72, drive: 0.56, reverb: 0.18, delay: 0.08,
        bodyBoost: 0.36, crackle: 0.04, oscillations: 0.88, squeeze: 0.22,
        envelope: [0.95, 0.9, 0.78, 0.48, 0.06],
        pitchCurve: [0.18, 0.0, -0.05, 0.08, -0.12],
      },
    },
    {
      id: 'inst_lead_horn',
      name: 'Brass Toot Lead',
      role: 'lead',
      sampleFilename: '525113__javonninathanotero__skiddingfart.wav',
      sampleName: 'Skidding Fart',
      params: {
        trimStart: 0.04, trimEnd: 0.86,
        pitch: 7, pitchDrop: -0.1,
        attack: 0.016, decay: 0.46,
        filterType: 'bandpass', filterFreq: 1020, filterQ: 3.1,
        wetness: 0.44, drive: 0.42, reverb: 0.34, delay: 0.28,
        bodyBoost: 0.08, crackle: 0.12, oscillations: 0.78, squeeze: 0.18,
        envelope: [0.82, 1.0, 0.84, 0.48, 0.06],
        pitchCurve: [-0.08, 0.18, 0.28, 0.12, -0.04],
      },
    },
    {
      id: 'inst_fx_riser',
      name: 'Harley Rip Riser',
      role: 'riser',
      sampleFilename: '523930__moondogg__harley-davidson.m4a',
      sampleName: 'Harley Davidson',
      params: {
        trimStart: 0.0, trimEnd: 0.58,
        pitch: 0, pitchDrop: -0.82,
        attack: 0.16, decay: 0.95,
        filterType: 'bandpass', filterFreq: 1250, filterQ: 2.6,
        wetness: 0.68, drive: 0.36, reverb: 0.46, delay: 0.34,
        bodyBoost: 0.10, crackle: 0.22, oscillations: 0.82, squeeze: 0.10,
        envelope: [0.16, 0.45, 0.78, 1.0, 0.2],
        pitchCurve: [-0.82, -0.35, 0.18, 0.68, 1.0],
      },
    },
  ];

  // Helper to build a 16-step pattern concisely ('.' = off, 'x' = on, 'X' = accent)
  function pat(str, pitches = null) {
    const out = [];
    for (let i = 0; i < 16; i++) {
      const ch = str[i] || '.';
      out.push({
        active: ch === 'x' || ch === 'X',
        velocity: ch === 'X' ? 1.18 : 0.92,
        semi: pitches && pitches[i] != null ? pitches[i] : 0,
      });
    }
    return out;
  }

  const DEFAULT_TRACKS = [
    {
      id: 'trk_bathroom_bounce',
      name: 'Bathroom Bounce',
      bpm: 118,
      swing: 0.16,
      length: 16,
      tag: 'CLUB GROOVE',
      color: '#22C55E',
      lanes: [
        { instId: 'inst_kick_sub', mute: false, steps: pat('X...x...X..x..x.') },
        { instId: 'inst_snare_crack', mute: false, steps: pat('....X.......X...') },
        { instId: 'inst_hihat_sizzle', mute: false, steps: pat('x.x.x.x.x.x.x.xX') },
        { instId: 'inst_bongo_frog', mute: false, steps: pat('..x...x...x..x..') },
        { instId: 'inst_bass_growl', mute: false, steps: pat('X..x..x.X..x..x.', [0, 0, 0, 3, 0, 0, 5, 0, 0, 0, 0, -2, 0, 0, 3, 0]) },
        { instId: 'inst_lead_horn', mute: false, steps: pat('..x...x...x.x...', [0, 0, 7, 0, 0, 0, 10, 0, 0, 0, 12, 0, 7, 0, 0, 0]) },
      ],
    },
    {
      id: 'trk_two_cheek_techno',
      name: 'Two-Cheek Techno',
      bpm: 128,
      swing: 0.04,
      length: 16,
      tag: 'TECHNO',
      color: '#F97316',
      lanes: [
        { instId: 'inst_kick_sub', mute: false, steps: pat('X...X...X...X...') },
        { instId: 'inst_clap_cheek', mute: false, steps: pat('....X.......X..x') },
        { instId: 'inst_hihat_sizzle', mute: false, steps: pat('..X...X...X...X.') },
        { instId: 'inst_snare_crack', mute: false, steps: pat('..............XX') },
        { instId: 'inst_bass_growl', mute: false, steps: pat('x.xx..x.x.xx..x.', [0, 0, 0, 0, 0, 0, -2, 0, 0, 0, 3, 0, 0, 0, 5, 0]) },
        { instId: 'inst_fx_riser', mute: false, steps: pat('........x.......') },
      ],
    },
    {
      id: 'trk_subway_trumpet',
      name: 'Subway Trumpet',
      bpm: 96,
      swing: 0.24,
      length: 16,
      tag: 'BOOM-BAP',
      color: '#60A5FA',
      lanes: [
        { instId: 'inst_kick_sub', mute: false, steps: pat('X..x....X.x.....') },
        { instId: 'inst_snare_crack', mute: false, steps: pat('....X.......X...') },
        { instId: 'inst_hihat_sizzle', mute: false, steps: pat('x.x.x.x.x.x.x.x.') },
        { instId: 'inst_bongo_frog', mute: false, steps: pat('..x....x......x.') },
        { instId: 'inst_lead_horn', mute: false, steps: pat('x...x.x...x..x..', [0, 0, 0, 0, 3, 0, 5, 0, 0, 0, 7, 0, 0, 5, 0, 0]) },
        { instId: 'inst_bass_growl', mute: false, steps: pat('X.....x.X...x...', [0, 0, 0, 0, 0, 0, -2, 0, 0, 0, 0, 0, 3, 0, 0, 0]) },
      ],
    },
    {
      id: 'trk_cheeky_reggae',
      name: 'Cheeky Reggae',
      bpm: 104,
      swing: 0.12,
      length: 16,
      tag: 'SKANK',
      color: '#8B5CF6',
      lanes: [
        { instId: 'inst_kick_sub', mute: false, steps: pat('X.......X.......') },
        { instId: 'inst_clap_cheek', mute: false, steps: pat('..X...X...X...X.') },
        { instId: 'inst_hihat_sizzle', mute: false, steps: pat('x.x.x.x.x.x.x.x.') },
        { instId: 'inst_bongo_frog', mute: false, steps: pat('...x..x...x..x..') },
        { instId: 'inst_bass_growl', mute: false, steps: pat('X..x..x...X..x..', [0, 0, 0, 5, 0, 0, 3, 0, 0, 0, 0, 0, 0, -2, 0, 0]) },
        { instId: 'inst_lead_horn', mute: false, steps: pat('..x.......x.....', [0, 0, 7, 0, 0, 0, 0, 0, 0, 0, 10, 0, 0, 0, 0, 0]) },
      ],
    },
  ];

  root.FartDJ = root.FartDJ || {};
  root.FartDJ.DEFAULT_INSTRUMENTS = DEFAULT_INSTRUMENTS;
  root.FartDJ.DEFAULT_TRACKS = DEFAULT_TRACKS;
})(typeof window !== 'undefined' ? window : globalThis);
