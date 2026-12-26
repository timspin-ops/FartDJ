/**
 * FartDJ v4 Presets:
 *  - 10 Real Studio (non-fart) instruments
 *  - 8 Molded Fart instruments (100% real recordings from Guess the Fart)
 *  - 10 Default Tracks: 5 Pure Non-Fart Beats + 5 Real+Fart Hybrid Tracks
 */
(function (root) {
  'use strict';

  const DEFAULT_INSTRUMENTS = [
    // 10 Real Studio Club Instruments (non-fart)
    { id: 'studio_kick', name: 'Real 808 Kick', role: 'kick', isStudio: true, studioKind: 'studio_kick', sampleFilename: '', sampleName: 'Studio', params: { pitch: 0, wetness: 0 } },
    { id: 'studio_snare', name: 'Real Snare', role: 'snare', isStudio: true, studioKind: 'studio_snare', sampleFilename: '', sampleName: 'Studio', params: { pitch: 0, wetness: 0 } },
    { id: 'studio_hat', name: 'Real Hi-Hat', role: 'hihat', isStudio: true, studioKind: 'studio_hat', sampleFilename: '', sampleName: 'Studio', params: { pitch: 0, wetness: 0 } },
    { id: 'studio_clap', name: 'Real Clap', role: 'clap', isStudio: true, studioKind: 'studio_clap', sampleFilename: '', sampleName: 'Studio', params: { pitch: 0, wetness: 0 } },
    { id: 'studio_bass', name: 'Real Sub Bass', role: 'bass', isStudio: true, studioKind: 'studio_bass', sampleFilename: '', sampleName: 'Studio', params: { pitch: 0, wetness: 0 } },
    { id: 'studio_rim', name: 'Real Rimshot', role: 'bongo', isStudio: true, studioKind: 'studio_rim', sampleFilename: '', sampleName: 'Studio', params: { pitch: 0, wetness: 0 } },
    { id: 'studio_cowbell', name: 'Real Cowbell', role: 'bongo', isStudio: true, studioKind: 'studio_cowbell', sampleFilename: '', sampleName: 'Studio', params: { pitch: 0, wetness: 0 } },
    { id: 'studio_stab', name: 'Synth Chord Stab', role: 'lead', isStudio: true, studioKind: 'studio_stab', sampleFilename: '', sampleName: 'Studio', params: { pitch: 0, wetness: 0 } },
    { id: 'studio_arp', name: 'Arpeggiator Lead', role: 'lead', isStudio: true, studioKind: 'studio_arp', sampleFilename: '', sampleName: 'Studio', params: { pitch: 0, wetness: 0 } },
    { id: 'studio_brass', name: 'Brass Hit', role: 'lead', isStudio: true, studioKind: 'studio_brass', sampleFilename: '', sampleName: 'Studio', params: { pitch: 0, wetness: 0 } },
    { id: 'studio_crash', name: 'Crash Cymbal', role: 'hihat', isStudio: true, studioKind: 'studio_crash', sampleFilename: '', sampleName: 'Studio', params: { pitch: 0, wetness: 0 } },

    // 8 Molded Fart Instruments (all 100% real recordings from Guess the Fart!)
    {
      id: 'inst_kick_sub', name: 'Sub-Cheek 808', role: 'kick',
      sampleFilename: '558128__jixolros__big-realpoot101.wav', sampleName: 'Big Real Poot 101',
      params: { trimStart: 0.0, trimEnd: 0.58, pitch: -7, pitchDrop: 0.55, decay: 0.28, filterType: 'lowpass', filterFreq: 340, wetness: 0.22, drive: 0.30, oscillations: 0.28, squeeze: 0.55, stretch: 1.0, envelope: [1.0, 0.56, 0.22, 0.06, 0.0], pitchCurve: [0.85, 0.15, -0.35, -0.65, -0.75] },
    },
    {
      id: 'inst_snare_crack', name: 'Tile Crack Snare', role: 'snare',
      sampleFilename: '846007__mellonius__ripper.wav', sampleName: 'Ripper',
      params: { trimStart: 0.0, trimEnd: 0.52, pitch: 1, pitchDrop: 0.3, decay: 0.21, filterType: 'bandpass', filterFreq: 1350, wetness: 0.36, drive: 0.34, oscillations: 0.55, squeeze: 0.45, stretch: 1.0, envelope: [1.0, 0.62, 0.30, 0.10, 0.0], pitchCurve: [0.5, 0.12, -0.08, -0.2, -0.28] },
    },
    {
      id: 'inst_hihat_sizzle', name: 'Crisp Puff Hat', role: 'hihat',
      sampleFilename: '879761__binaryoptionsindicatorsignals__fart-classic.mp3', sampleName: 'Fart Classic',
      params: { trimStart: 0.02, trimEnd: 0.45, pitch: 10, pitchDrop: 0.05, decay: 0.095, filterType: 'highpass', filterFreq: 2100, wetness: 0.12, drive: 0.18, oscillations: 0.35, squeeze: 0.72, stretch: 0.85, envelope: [1.0, 0.30, 0.06, 0.01, 0.0], pitchCurve: [0.3, 0.15, 0.05, 0.0, 0.0] },
    },
    {
      id: 'inst_bongo_frog', name: 'Bullfrog Bongo', role: 'bongo',
      sampleFilename: '558488__jixolros__small-realpoot110-bullfrog.wav', sampleName: 'Bullfrog',
      params: { trimStart: 0.0, trimEnd: 0.46, pitch: 3, pitchDrop: 0.32, decay: 0.19, filterType: 'bandpass', filterFreq: 680, wetness: 0.42, drive: 0.16, oscillations: 0.62, squeeze: 0.42, stretch: 1.0, envelope: [0.95, 0.78, 0.42, 0.14, 0.0], pitchCurve: [-0.25, 0.35, 0.2, 0.05, 0.0] },
    },
    {
      id: 'inst_clap_cheek', name: 'Triple Cheek Clap', role: 'clap',
      sampleFilename: '523467__tv_ling__perfect-fart.mp3', sampleName: 'Perfect Fart',
      params: { trimStart: 0.0, trimEnd: 0.72, pitch: 2, pitchDrop: 0.18, decay: 0.25, filterType: 'bandpass', filterFreq: 1650, wetness: 0.42, drive: 0.28, oscillations: 0.68, squeeze: 0.44, stretch: 1.0, envelope: [1.0, 0.18, 0.94, 0.25, 0.03], pitchCurve: [0.2, 0.0, 0.15, -0.08, -0.15] },
    },
    {
      id: 'inst_bass_growl', name: 'Swamp Sub Bass', role: 'bass',
      sampleFilename: '558148__jixolros__medium-realpoot110.wav', sampleName: 'Medium Real Poot 110',
      params: { trimStart: 0.0, trimEnd: 0.82, pitch: -9, pitchDrop: 0.22, decay: 0.48, filterType: 'lowpass', filterFreq: 480, wetness: 0.44, drive: 0.38, oscillations: 0.82, squeeze: 0.18, stretch: 1.25, envelope: [0.92, 0.95, 0.86, 0.56, 0.08], pitchCurve: [0.15, 0.0, -0.05, 0.06, -0.1] },
    },
    {
      id: 'inst_lead_horn', name: 'Brass Toot Lead', role: 'lead',
      sampleFilename: '525113__javonninathanotero__skiddingfart.wav', sampleName: 'Skidding Fart',
      params: { trimStart: 0.04, trimEnd: 0.86, pitch: 4, pitchDrop: 0.25, decay: 0.46, filterType: 'lowpass', filterFreq: 1650, wetness: 0.30, drive: 0.28, oscillations: 0.72, squeeze: 0.15, stretch: 1.15, envelope: [0.78, 1.0, 0.88, 0.54, 0.08], pitchCurve: [-0.1, 0.16, 0.24, 0.08, -0.05] },
    },
    {
      id: 'inst_fx_riser', name: 'Harley Rip Riser', role: 'riser',
      sampleFilename: '523930__moondogg__harley-davidson.m4a', sampleName: 'Harley Davidson',
      params: { trimStart: 0.0, trimEnd: 0.58, pitch: -2, pitchDrop: 0.65, decay: 0.95, filterType: 'lowpass', filterFreq: 1900, wetness: 0.50, drive: 0.26, oscillations: 0.75, squeeze: 0.10, stretch: 1.35, envelope: [0.14, 0.42, 0.74, 1.0, 0.18], pitchCurve: [-0.65, -0.25, 0.15, 0.55, 0.85] },
    },
    {
      id: 'inst_arp_fart', name: 'Fart Arpeggiator', role: 'lead',
      sampleFilename: '558488__jixolros__small-realpoot110-bullfrog.wav', sampleName: 'Bullfrog',
      params: { trimStart: 0.0, trimEnd: 0.6, pitch: 2, pitchDrop: 0.15, decay: 0.19, filterType: 'lowpass', filterFreq: 1800, wetness: 0.34, drive: 0.24, oscillations: 0.5, squeeze: 0.3, stretch: 0.95, arpMode: 'up', envelope: [1.0, 0.72, 0.35, 0.08, 0.0], pitchCurve: [0.1, 0.0, 0.0, 0.0, 0.0] },
    },
  ];

  function pat(str, pitches = null) {
    const out = [];
    for (let i = 0; i < 16; i++) {
      const ch = str[i] || '.';
      out.push({ active: ch === 'x' || ch === 'X', velocity: ch === 'X' ? 1.15 : 0.92, semi: pitches && pitches[i] != null ? pitches[i] : 0 });
    }
    return out;
  }

  const DEFAULT_TRACKS = [
    // ===== 5 HYBRID TRACKS (REAL BEATS + OBVIOUS TUNED FARTS) =====
    {
      id: 'trk_real_house_toot', name: 'House + Toot', bpm: 124, length: 16, tag: 'FART MIX', color: '#22C55E',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X...X...X...X...') },
        { instId: 'studio_clap', mute: false, steps: pat('....X.......X...') },
        { instId: 'studio_hat', mute: false, steps: pat('..x...x...x...x.') },
        { instId: 'studio_bass', mute: false, steps: pat('X..x..x...x..x..', [0,0,0,3,0,0,5,0,0,0,-2,0,0,3,0,0]) },
        { instId: 'studio_arp', mute: false, steps: pat('x.......x.......', [0,0,0,0,0,0,0,0,5,0,0,0,0,0,0,0]) },
        { instId: 'inst_bongo_frog', mute: false, steps: pat('......x.......x.', [0,0,0,0,0,0,5,0,0,0,0,0,0,0,7,0]) },
        { instId: 'inst_lead_horn', mute: false, steps: pat('..x.......x...x.', [0,0,0,0,0,0,0,0,0,0,7,0,0,0,3,0]) },
      ],
    },
    {
      id: 'trk_real_hiphop_rip', name: 'Hip-Hop + Rip', bpm: 94, length: 16, tag: 'FART MIX', color: '#38BDF8',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X..x....X.x.....') },
        { instId: 'studio_snare', mute: false, steps: pat('....X.......X...') },
        { instId: 'studio_hat', mute: false, steps: pat('x.x.x.x.x.x.x.x.') },
        { instId: 'studio_bass', mute: false, steps: pat('X.......X...x...', [0,0,0,0,0,0,0,0,0,0,0,0,-2,0,0,0]) },
        { instId: 'inst_kick_sub', mute: false, steps: pat('......x.......x.', [0,0,0,0,0,0,2,0,0,0,0,0,0,0,-3,0]) },
        { instId: 'inst_bongo_frog', mute: false, steps: pat('..........x.....', [0,0,0,0,0,0,0,0,0,0,4,0,0,0,0,0]) },
      ],
    },
    {
      id: 'trk_real_funk_poot', name: 'Funk + Poot', bpm: 112, length: 16, tag: 'FART MIX', color: '#FACC15',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X..x..x...x.....') },
        { instId: 'studio_snare', mute: false, steps: pat('....X..x....X...') },
        { instId: 'studio_hat', mute: false, steps: pat('x.x.x.x.x.x.x.x.') },
        { instId: 'studio_cowbell', mute: false, steps: pat('..x...x...x...x.') },
        { instId: 'inst_bongo_frog', mute: false, steps: pat('......x...x..x..', [0,0,0,0,0,0,7,0,0,0,3,0,0,5,0,0]) },
        { instId: 'inst_fx_riser', mute: false, steps: pat('..............x.') },
      ],
    },
    {
      id: 'trk_techno_cheek', name: 'Techno + Cheek', bpm: 128, length: 16, tag: 'FART MIX', color: '#F97316',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X...X...X...X...') },
        { instId: 'studio_clap', mute: false, steps: pat('....X.......X..x') },
        { instId: 'studio_hat', mute: false, steps: pat('..X...X...X...X.') },
        { instId: 'studio_stab', mute: false, steps: pat('x.....x...x.....', [0,0,0,0,0,0,3,0,0,0,5,0,0,0,0,0]) },
        { instId: 'inst_bass_growl', mute: false, steps: pat('...x...x...x..x.') },
        { instId: 'inst_clap_cheek', mute: false, steps: pat('..............XX') },
      ],
    },
    {
      id: 'trk_subway_trumpet', name: 'Subway Trumpet', bpm: 98, length: 16, tag: 'FART MIX', color: '#8B5CF6',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X..x....X.x.....') },
        { instId: 'studio_snare', mute: false, steps: pat('....X.......X...') },
        { instId: 'studio_rim', mute: false, steps: pat('..x...x...x...x.') },
        { instId: 'studio_brass', mute: false, steps: pat('X.......x.......', [0,0,0,0,0,0,0,0,5,0,0,0,0,0,0,0]) },
        { instId: 'inst_lead_horn', mute: false, steps: pat('x...x.x...x..x..', [0,0,0,0,3,0,5,0,0,0,7,0,0,5,0,0]) },
        { instId: 'inst_bass_growl', mute: false, steps: pat('X.....x.X...x...') },
      ],
    },

    // ===== 5 PURE REAL INSTRUMENT TRACKS (ZERO FARTS — DROP YOUR OWN IN!) =====
    {
      id: 'trk_pure_house', name: 'Pure Deep House', bpm: 124, length: 16, tag: 'NO FARTS', color: '#22C55E',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X...X...X...X...') },
        { instId: 'studio_clap', mute: false, steps: pat('....X.......X...') },
        { instId: 'studio_hat', mute: false, steps: pat('..X...X...X...X.') },
        { instId: 'studio_bass', mute: false, steps: pat('X..x..x...x..x..', [0,0,0,3,0,0,5,0,0,0,-2,0,0,3,0,0]) },
        { instId: 'studio_stab', mute: false, steps: pat('..x...x...x..x..', [0,0,0,0,0,0,3,0,0,0,5,0,0,0,0,0]) },
        { instId: 'studio_arp', mute: false, steps: pat('x.......x.......', [0,0,0,0,0,0,0,0,3,0,0,0,0,0,0,0]) },
        { instId: 'studio_crash', mute: false, steps: pat('X...............') },
      ],
    },
    {
      id: 'trk_pure_boombap', name: 'Pure Boom-Bap', bpm: 92, length: 16, tag: 'NO FARTS', color: '#38BDF8',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X..x...xX.x.....') },
        { instId: 'studio_snare', mute: false, steps: pat('....X.......X...') },
        { instId: 'studio_hat', mute: false, steps: pat('x.x.x.x.x.x.x.x.') },
        { instId: 'studio_rim', mute: false, steps: pat('..x...x...x...x.') },
        { instId: 'studio_bass', mute: false, steps: pat('X...x...X..x..x.', [0,0,0,0,3,0,0,0,0,0,0,5,0,0,-2,0]) },
        { instId: 'studio_brass', mute: false, steps: pat('X.......x.......') },
      ],
    },
    {
      id: 'trk_pure_techno', name: 'Pure Techno', bpm: 130, length: 16, tag: 'NO FARTS', color: '#F97316',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X...X...X...X...') },
        { instId: 'studio_clap', mute: false, steps: pat('....X.......X...') },
        { instId: 'studio_hat', mute: false, steps: pat('x.xXx.xXx.xXx.xX') },
        { instId: 'studio_cowbell', mute: false, steps: pat('..x...x...x...x.') },
        { instId: 'studio_bass', mute: false, steps: pat('.x.x.x.x.x.x.x.x', [0,0,0,0,0,0,0,0,0,0,0,0,0,3,0,5]) },
        { instId: 'studio_stab', mute: false, steps: pat('x.....x.......x.') },
      ],
    },
    {
      id: 'trk_pure_funk', name: 'Pure Funk Groove', bpm: 110, length: 16, tag: 'NO FARTS', color: '#FACC15',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X..x..x...x.....') },
        { instId: 'studio_snare', mute: false, steps: pat('....X..x....X..x') },
        { instId: 'studio_hat', mute: false, steps: pat('x.x.x.x.x.x.x.x.') },
        { instId: 'studio_cowbell', mute: false, steps: pat('x..x..x.x..x..x.') },
        { instId: 'studio_bass', mute: false, steps: pat('X.x...x.X.x..x..', [0,0,3,0,0,0,5,0,0,0,7,0,0,5,0,0]) },
        { instId: 'studio_brass', mute: false, steps: pat('..x.......x...x.') },
      ],
    },
    {
      id: 'trk_pure_trap', name: 'Pure Trap Beat', bpm: 138, length: 16, tag: 'NO FARTS', color: '#FB7185',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X.....x...X..x..') },
        { instId: 'studio_clap', mute: false, steps: pat('........X.......') },
        { instId: 'studio_hat', mute: false, steps: pat('xxxxxxxxxxxxxxXX') },
        { instId: 'studio_rim', mute: false, steps: pat('..x...x...x...x.') },
        { instId: 'studio_bass', mute: false, steps: pat('X.....x...X.....', [0,0,0,0,0,0,-2,0,0,0,3,0,0,0,0,0]) },
        { instId: 'studio_crash', mute: false, steps: pat('X.......x.......') },
      ],
    },
  ];

  root.FartDJ = root.FartDJ || {};
  root.FartDJ.DEFAULT_INSTRUMENTS = DEFAULT_INSTRUMENTS;
  root.FartDJ.DEFAULT_TRACKS = DEFAULT_TRACKS;
})(typeof window !== 'undefined' ? window : globalThis);
