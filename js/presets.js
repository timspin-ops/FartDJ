/**
 * Default molded fart instruments and multi-track grooves for instant play & DJ mixing.
 * All sample filenames come straight from Guess the Fart's VaultPreLoads library.
 */
(function (root) {
  'use strict';

  const DEFAULT_INSTRUMENTS = [
    // Real Studio Club Instruments (so obvious tuned farts pop right inside real beats!)
    { id: 'studio_kick', name: 'Real 808 Kick', role: 'kick', isStudio: true, studioKind: 'studio_kick', sampleFilename: '', sampleName: 'Real Studio', params: { pitch: 0, wetness: 0 } },
    { id: 'studio_snare', name: 'Real Snare', role: 'snare', isStudio: true, studioKind: 'studio_snare', sampleFilename: '', sampleName: 'Real Studio', params: { pitch: 0, wetness: 0 } },
    { id: 'studio_hat', name: 'Real Hi-Hat', role: 'hihat', isStudio: true, studioKind: 'studio_hat', sampleFilename: '', sampleName: 'Real Studio', params: { pitch: 0, wetness: 0 } },
    { id: 'studio_clap', name: 'Real Clap', role: 'clap', isStudio: true, studioKind: 'studio_clap', sampleFilename: '', sampleName: 'Real Studio', params: { pitch: 0, wetness: 0 } },
    { id: 'studio_bass', name: 'Real Sub Bass', role: 'bass', isStudio: true, studioKind: 'studio_bass', sampleFilename: '', sampleName: 'Real Studio', params: { pitch: 0, wetness: 0 } },
    { id: 'studio_rim', name: 'Real Rimshot', role: 'bongo', isStudio: true, studioKind: 'studio_rim', sampleFilename: '', sampleName: 'Real Studio', params: { pitch: 0, wetness: 0 } },
    { id: 'studio_cowbell', name: 'Real Cowbell', role: 'bongo', isStudio: true, studioKind: 'studio_cowbell', sampleFilename: '', sampleName: 'Real Studio', params: { pitch: 0, wetness: 0 } },
    { id: 'studio_stab', name: 'Synth Chord Stab', role: 'lead', isStudio: true, studioKind: 'studio_stab', sampleFilename: '', sampleName: 'Real Studio', params: { pitch: 0, wetness: 0 } },
    { id: 'studio_brass', name: 'Brass Hit', role: 'lead', isStudio: true, studioKind: 'studio_brass', sampleFilename: '', sampleName: 'Real Studio', params: { pitch: 0, wetness: 0 } },
    { id: 'studio_crash', name: 'Crash Cymbal', role: 'hihat', isStudio: true, studioKind: 'studio_crash', sampleFilename: '', sampleName: 'Real Studio', params: { pitch: 0, wetness: 0 } },
    // Molded Fart Instruments (all 100% real recordings from Guess the Fart!)
    {
      id: 'inst_kick_sub',
      name: 'Sub-Cheek 808',
      role: 'kick',
      sampleFilename: '558128__jixolros__big-realpoot101.wav',
      sampleName: 'Big Real Poot 101',
      params: {
        trimStart: 0.0, trimEnd: 0.58,
        pitch: -7, pitchDrop: 0.55,
        attack: 0.002, decay: 0.28,
        filterType: 'lowpass', filterFreq: 340, filterQ: 0.9,
        wetness: 0.22, drive: 0.30, reverb: 0.08, delay: 0.0,
        bodyBoost: 0.22, crackle: 0.02, oscillations: 0.28, squeeze: 0.55, stretch: 1.0,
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
        pitch: 1, pitchDrop: 0.3,
        attack: 0.002, decay: 0.21,
        filterType: 'bandpass', filterFreq: 1350, filterQ: 0.75,
        wetness: 0.36, drive: 0.34, reverb: 0.18, delay: 0.0,
        bodyBoost: 0.08, crackle: 0.22, oscillations: 0.55, squeeze: 0.45, stretch: 1.0,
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
        pitch: 10, pitchDrop: 0.05,
        attack: 0.001, decay: 0.095,
        filterType: 'highpass', filterFreq: 2100, filterQ: 0.85,
        wetness: 0.12, drive: 0.18, reverb: 0.06, delay: 0.04,
        bodyBoost: 0.0, crackle: 0.26, oscillations: 0.35, squeeze: 0.72, stretch: 0.85,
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
        pitch: 3, pitchDrop: 0.32,
        attack: 0.003, decay: 0.19,
        filterType: 'bandpass', filterFreq: 680, filterQ: 1.15,
        wetness: 0.42, drive: 0.16, reverb: 0.16, delay: 0.08,
        bodyBoost: 0.10, crackle: 0.04, oscillations: 0.62, squeeze: 0.42, stretch: 1.0,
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
        pitch: 2, pitchDrop: 0.18,
        attack: 0.002, decay: 0.25,
        filterType: 'bandpass', filterFreq: 1650, filterQ: 0.85,
        wetness: 0.42, drive: 0.28, reverb: 0.22, delay: 0.06,
        bodyBoost: 0.04, crackle: 0.20, oscillations: 0.68, squeeze: 0.44, stretch: 1.0,
        envelope: [1.0, 0.24, 0.94, 0.32, 0.05],
        pitchCurve: [0.22, 0.0, 0.16, -0.1, -0.2],
      },
    },
    {
      id: 'inst_bass_growl',
      name: 'Swamp Sub Bass',
      role: 'bass',
      sampleFilename: '558148__jixolros__medium-realpoot110.wav',
      sampleName: 'Medium Real Poot 110',
      params: {
        trimStart: 0.0, trimEnd: 0.82,
        pitch: -9, pitchDrop: 0.22,
        attack: 0.012, decay: 0.48,
        filterType: 'lowpass', filterFreq: 480, filterQ: 1.15,
        wetness: 0.44, drive: 0.38, reverb: 0.10, delay: 0.04,
        bodyBoost: 0.22, crackle: 0.02, oscillations: 0.82, squeeze: 0.18, stretch: 1.25,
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
        pitch: 4, pitchDrop: 0.25,
        attack: 0.016, decay: 0.46,
        filterType: 'lowpass', filterFreq: 1650, filterQ: 1.05,
        wetness: 0.30, drive: 0.28, reverb: 0.22, delay: 0.16,
        bodyBoost: 0.04, crackle: 0.06, oscillations: 0.72, squeeze: 0.15, stretch: 1.15,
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
        pitch: -2, pitchDrop: 0.65,
        attack: 0.12, decay: 0.95,
        filterType: 'lowpass', filterFreq: 1900, filterQ: 1.1,
        wetness: 0.50, drive: 0.26, reverb: 0.30, delay: 0.18,
        bodyBoost: 0.06, crackle: 0.12, oscillations: 0.75, squeeze: 0.10, stretch: 1.35,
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
      id: 'trk_real_house_toot',
      name: 'House + Toot',
      bpm: 124,
      swing: 0.08,
      length: 16,
      tag: 'REAL + FART',
      color: '#22C55E',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X...X...X...X...') },
        { instId: 'studio_clap', mute: false, steps: pat('....X.......X...') },
        { instId: 'studio_hat', mute: false, steps: pat('..x...x...x...x.') },
        { instId: 'studio_bass', mute: false, steps: pat('X..x..x...x..x..', [0, 0, 0, 3, 0, 0, 5, 0, 0, 0, -2, 0, 0, 3, 0, 0]) },
        { instId: 'inst_bongo_frog', mute: false, steps: pat('......x.......x.', [0, 0, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0, 0, 0, 7, 0]) },
        { instId: 'inst_lead_horn', mute: false, steps: pat('..x.......x...x.', [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 7, 0, 0, 0, 3, 0]) },
      ],
    },
    {
      id: 'trk_real_hiphop_rip',
      name: 'Hip-Hop + Rip',
      bpm: 94,
      swing: 0.22,
      length: 16,
      tag: 'REAL + FART',
      color: '#38BDF8',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X..x....X.x.....') },
        { instId: 'studio_snare', mute: false, steps: pat('....X.......X...') },
        { instId: 'studio_hat', mute: false, steps: pat('x.x.x.x.x.x.x.x.') },
        { instId: 'studio_bass', mute: false, steps: pat('X.......X...x...', [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -2, 0, 0, 0]) },
        { instId: 'inst_kick_sub', mute: false, steps: pat('......x.......x.', [0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, -3, 0]) },
        { instId: 'inst_bongo_frog', mute: false, steps: pat('..........x.....', [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 0, 0, 0, 0, 0]) },
      ],
    },
    {
      id: 'trk_real_funk_poot',
      name: 'Funk + Poot',
      bpm: 112,
      swing: 0.14,
      length: 16,
      tag: 'REAL + FART',
      color: '#FACC15',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X..x..x...x.....') },
        { instId: 'studio_snare', mute: false, steps: pat('....X..x....X...') },
        { instId: 'studio_hat', mute: false, steps: pat('x.x.x.x.x.x.x.x.') },
        { instId: 'studio_bass', mute: false, steps: pat('X.x...x.X.x...x.', [0, 0, 3, 0, 0, 0, 5, 0, 0, 0, 7, 0, 0, 0, 5, 0]) },
        { instId: 'inst_bongo_frog', mute: false, steps: pat('..x...x...x..x..', [0, 0, 0, 0, 0, 0, 7, 0, 0, 0, 3, 0, 0, 5, 0, 0]) },
        { instId: 'inst_fx_riser', mute: false, steps: pat('..............x.') },
      ],
    },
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
