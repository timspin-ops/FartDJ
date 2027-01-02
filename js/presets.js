/**
 * FartDJ v7 Presets:
 *  - 14 Upgraded Studio Club Instruments (fat 808s, wire snare, metallic hats, Rhodes chords, organ, brass)
 *  - 8 Signature Molded Fart Instruments (used in banger tracks!)
 *  - 4 Curated Pad Banks (32 distinct real farts 1 tap away!) + ⭐ Mine + All 48 Crate
 *  - 8 One-Tap Magic Mold Presets
 *  - 10 Groovy, Swung, Multi-Chord Beat Tracks (6 Fart Bangers + 4 Clean Beatz)
 */
(function (root) {
  'use strict';

  const DEFAULT_INSTRUMENTS = [
    // Studio Club Instruments
    { id: 'studio_kick', name: 'Club Kick', isStudio: true, studioKind: 'studio_kick' },
    { id: 'studio_snare', name: 'Wire Snare', isStudio: true, studioKind: 'studio_snare' },
    { id: 'studio_hat', name: 'Closed Hat', isStudio: true, studioKind: 'studio_hat' },
    { id: 'studio_ohat', name: 'Open Hat', isStudio: true, studioKind: 'studio_ohat' },
    { id: 'studio_clap', name: 'House Clap', isStudio: true, studioKind: 'studio_clap' },
    { id: 'studio_shaker', name: 'Shaker', isStudio: true, studioKind: 'studio_shaker' },
    { id: 'studio_rim', name: 'Rimshot', isStudio: true, studioKind: 'studio_rim' },
    { id: 'studio_cowbell', name: 'Cowbell', isStudio: true, studioKind: 'studio_cowbell' },
    { id: 'studio_bass', name: 'House Bass', isStudio: true, studioKind: 'studio_bass' },
    { id: 'studio_808', name: 'Trap 808', isStudio: true, studioKind: 'studio_808' },
    { id: 'studio_chord', name: 'Rhodes Chord', isStudio: true, studioKind: 'studio_chord' },
    { id: 'studio_stab', name: 'Chord Stab', isStudio: true, studioKind: 'studio_stab' },
    { id: 'studio_organ', name: 'Disco Organ', isStudio: true, studioKind: 'studio_organ' },
    { id: 'studio_arp', name: 'Pluck Arp', isStudio: true, studioKind: 'studio_arp' },
    { id: 'studio_brass', name: 'Brass Hit', isStudio: true, studioKind: 'studio_brass' },
    { id: 'studio_crash', name: 'Crash', isStudio: true, studioKind: 'studio_crash' },

    // Signature Fart Instruments for Beat Bangers
    {
      id: 'inst_bullfrog', name: 'Bullfrog Bongo', ico: '🐸', color: '#22C55E',
      sampleFilename: '558488__jixolros__small-realpoot110-bullfrog.wav',
      params: { trimStart: 0, trimEnd: 1, pitch: 2, stretch: 1.0, wetness: 0.45, subBass: 0.15, drive: 0.15, oscillations: 0.0, tone: 0.85, echo: 0.12, reverse: false, arpMode: 'off' },
    },
    {
      id: 'inst_ripper', name: 'Ripper Snare', ico: '💥', color: '#F97316',
      sampleFilename: '846007__mellonius__ripper.wav',
      params: { trimStart: 0, trimEnd: 1, pitch: 0, stretch: 1.0, wetness: 0.35, subBass: 0.25, drive: 0.25, oscillations: 0.0, tone: 0.9, echo: 0.18, reverse: false, arpMode: 'off' },
    },
    {
      id: 'inst_sub_poot', name: 'Sub-Cheek 808', ico: '💣', color: '#8B5CF6',
      sampleFilename: '558128__jixolros__big-realpoot101.wav',
      params: { trimStart: 0, trimEnd: 1, pitch: -5, stretch: 1.0, wetness: 0.28, subBass: 0.55, drive: 0.22, oscillations: 0.0, tone: 0.65, echo: 0.1, reverse: false, arpMode: 'off' },
    },
    {
      id: 'inst_skid_horn', name: 'Skid Trumpet', ico: '🎺', color: '#FACC15',
      sampleFilename: '525113__javonninathanotero__skiddingfart.wav',
      params: { trimStart: 0, trimEnd: 1, pitch: 3, stretch: 1.0, wetness: 0.25, subBass: 0.0, drive: 0.15, oscillations: 0.0, tone: 0.88, echo: 0.24, reverse: false, arpMode: 'off' },
    },
    {
      id: 'inst_harley_riser', name: 'Harley Rip', ico: '🏍️', color: '#38BDF8',
      sampleFilename: '523930__moondogg__harley-davidson.m4a',
      params: { trimStart: 0, trimEnd: 0.62, pitch: -2, stretch: 1.05, wetness: 0.42, subBass: 0.35, drive: 0.25, oscillations: 0.0, tone: 0.8, echo: 0.28, reverse: false, arpMode: 'off' },
    },
    {
      id: 'inst_classic_pop', name: 'Classic Pop', ico: '👑', color: '#E2E8F0',
      sampleFilename: '879761__binaryoptionsindicatorsignals__fart-classic.mp3',
      params: { trimStart: 0, trimEnd: 1, pitch: 2, stretch: 1.0, wetness: 0.2, subBass: 0.1, drive: 0.12, oscillations: 0.0, tone: 0.92, echo: 0.08, reverse: false, arpMode: 'off' },
    },
    {
      id: 'inst_zort_wet', name: 'Swamp Zort', ico: '⚡', color: '#FB7185',
      sampleFilename: '324451__baturkmez__zort2.mp3',
      params: { trimStart: 0, trimEnd: 0.72, pitch: 0, stretch: 1.0, wetness: 0.68, subBass: 0.2, drive: 0.2, oscillations: 0.0, tone: 0.84, echo: 0.22, reverse: false, arpMode: 'off' },
    },
    {
      id: 'inst_bad_squeak', name: 'Squeaker', ico: '🐭', color: '#14B8A6',
      sampleFilename: '523999__javonninathanotero__badfart8.wav',
      params: { trimStart: 0, trimEnd: 1, pitch: 5, stretch: 1.0, wetness: 0.12, subBass: 0.0, drive: 0.1, oscillations: 0.0, tone: 0.95, echo: 0.18, reverse: false, arpMode: 'off' },
    },
  ];

  // Clean helper for default fart params
  function fp(over = {}) {
    return {
      trimStart: 0, trimEnd: 1, pitch: 0, stretch: 1.0,
      wetness: 0.22, subBass: 0.0, drive: 0.08, oscillations: 0.0,
      tone: 0.9, echo: 0.08, reverse: false, arpMode: 'off',
      ...over,
    };
  }

  // 4 Curated Banks x 8 Pads = 32 DISTINCT REAL FARTS right on the main screen!
  const PAD_BANKS = {
    hits: {
      label: '🔥 Hits',
      pads: [
        { id: 'pad_h0', name: 'Bullfrog', ico: '🐸', color: '#22C55E', sampleFilename: '558488__jixolros__small-realpoot110-bullfrog.wav', params: fp({ wetness: 0.35 }) },
        { id: 'pad_h1', name: 'Ripper', ico: '💥', color: '#F97316', sampleFilename: '846007__mellonius__ripper.wav', params: fp({ wetness: 0.25, subBass: 0.2, drive: 0.18 }) },
        { id: 'pad_h2', name: 'Harley', ico: '🏍️', color: '#38BDF8', sampleFilename: '523930__moondogg__harley-davidson.m4a', params: fp({ pitch: -1, subBass: 0.22, echo: 0.18 }) },
        { id: 'pad_h3', name: 'Big Poot', ico: '💣', color: '#8B5CF6', sampleFilename: '558128__jixolros__big-realpoot101.wav', params: fp({ pitch: -2, subBass: 0.38, drive: 0.15 }) },
        { id: 'pad_h4', name: 'Skid', ico: '🎺', color: '#FACC15', sampleFilename: '525113__javonninathanotero__skiddingfart.wav', params: fp({ pitch: 2, echo: 0.16 }) },
        { id: 'pad_h5', name: 'Zort', ico: '⚡', color: '#FB7185', sampleFilename: '324451__baturkmez__zort2.mp3', params: fp({ wetness: 0.45, echo: 0.14 }) },
        { id: 'pad_h6', name: 'Chair', ico: '🪑', color: '#14B8A6', sampleFilename: '266450__ezcah__chair-fart.wav', params: fp({ echo: 0.2 }) },
        { id: 'pad_h7', name: 'Classic', ico: '👑', color: '#E2E8F0', sampleFilename: '879761__binaryoptionsindicatorsignals__fart-classic.mp3', params: fp() },
      ],
    },
    short: {
      label: '⚡ Short',
      pads: [
        { id: 'pad_s0', name: 'Perfect', ico: '👌', color: '#22C55E', sampleFilename: '523467__tv_ling__perfect-fart.mp3', params: fp() },
        { id: 'pad_s1', name: 'Bad #8', ico: '🐭', color: '#FACC15', sampleFilename: '523999__javonninathanotero__badfart8.wav', params: fp({ pitch: 2 }) },
        { id: 'pad_s2', name: 'Close Mic', ico: '🎤', color: '#FB7185', sampleFilename: '874487__sadiquecat__fart-close-recording.wav', params: fp({ subBass: 0.25 }) },
        { id: 'pad_s3', name: 'Adult', ico: '🧔', color: '#F97316', sampleFilename: '673243__solomonnathan__adult-farting.wav', params: fp() },
        { id: 'pad_s4', name: 'Sm. 105', ico: '💨', color: '#38BDF8', sampleFilename: '558131__jixolros__small-realpoot105.wav', params: fp() },
        { id: 'pad_s5', name: 'Sm. 114', ico: '🫛', color: '#14B8A6', sampleFilename: '558474__jixolros__small-realpoot114.wav', params: fp() },
        { id: 'pad_s6', name: 'Flatulent', ico: '🔔', color: '#8B5CF6', sampleFilename: '737546__itinerantmonk108__flatulence.wav', params: fp() },
        { id: 'pad_s7', name: 'Poot #3', ico: '✨', color: '#E2E8F0', sampleFilename: '616782__wkg-518__fart.mp3', params: fp() },
      ],
    },
    wet: {
      label: '💧 Juicy',
      pads: [
        { id: 'pad_w0', name: 'Med 110', ico: '🫧', color: '#22C55E', sampleFilename: '558148__jixolros__medium-realpoot110.wav', params: fp({ wetness: 0.58 }) },
        { id: 'pad_w1', name: 'Med 109', ico: '💦', color: '#38BDF8', sampleFilename: '558149__jixolros__medium-realpoot109.wav', params: fp({ wetness: 0.55 }) },
        { id: 'pad_w2', name: 'Med 111', ico: '🌊', color: '#14B8A6', sampleFilename: '558476__jixolros__medium-realpoot111.wav', params: fp({ wetness: 0.62 }) },
        { id: 'pad_w3', name: 'Very Bad', ico: '☣️', color: '#F97316', sampleFilename: '524114__javonninathanotero__verybadfart.wav', params: fp({ wetness: 0.68, subBass: 0.25 }) },
        { id: 'pad_w4', name: 'Sm. 111', ico: '🐸', color: '#FACC15', sampleFilename: '558134__jixolros__small-realpoot111.wav', params: fp({ wetness: 0.52 }) },
        { id: 'pad_w5', name: 'Sm. 112', ico: '🧪', color: '#8B5CF6', sampleFilename: '558133__jixolros__small-realpoot112.wav', params: fp({ wetness: 0.58 }) },
        { id: 'pad_w6', name: 'Fart 5', ico: '🔥', color: '#FB7185', sampleFilename: '792812__bipolarbad__2025-fart-5.mp3', params: fp({ wetness: 0.5 }) },
        { id: 'pad_w7', name: 'Leo', ico: '🎺', color: '#E2E8F0', sampleFilename: '234284__leosalom__fart.wav', params: fp({ wetness: 0.45 }) },
      ],
    },
    long: {
      label: '🎺 Epic',
      pads: [
        { id: 'pad_l0', name: 'Big 102', ico: '🌋', color: '#F97316', sampleFilename: '558127__jixolros__big-realpoot102.wav', params: fp({ subBass: 0.3, echo: 0.22 }) },
        { id: 'pad_l1', name: 'Gilbert', ico: '🎭', color: '#8B5CF6', sampleFilename: '519498__chartertechfilms__fart-gilbert.mp3', params: fp({ echo: 0.22 }) },
        { id: 'pad_l2', name: 'Fart 1', ico: '📣', color: '#38BDF8', sampleFilename: '518700__samuelgremaud__fart-1.wav', params: fp({ echo: 0.16 }) },
        { id: 'pad_l3', name: 'Long Odd', ico: '🌀', color: '#14B8A6', sampleFilename: '561286__jixolros__long-odd-realpoot100.wav', params: fp({ wetness: 0.42 }) },
        { id: 'pad_l4', name: 'Very Loud', ico: '📢', color: '#FB7185', sampleFilename: '672206__squallar1__real-very-loud-fart.mp3', params: fp({ drive: 0.2, subBass: 0.25 }) },
        { id: 'pad_l5', name: 'Fart Real', ico: '🦖', color: '#22C55E', sampleFilename: '465486__shaundoogan__fart-real.mp3', params: fp({ pitch: -1, subBass: 0.2 }) },
        { id: 'pad_l6', name: 'Fart 2', ico: '🌪️', color: '#FACC15', sampleFilename: '190484__smokevhstapes__fart-2.mp3', params: fp({ echo: 0.18 }) },
        { id: 'pad_l7', name: 'Med 118', ico: '🥁', color: '#E2E8F0', sampleFilename: '561204__jixolros__medium-realpoot118.wav', params: fp() },
      ],
    },
  };

  // 8 Instant One-Tap Magic Mold Presets!
  const MOLD_PRESETS = [
    { id: 'natural', label: 'Natural', ico: '💨', params: { pitch: 0, stretch: 1.0, wetness: 0.2, subBass: 0.0, drive: 0.05, oscillations: 0.0, tone: 0.92, echo: 0.0, reverse: false, arpMode: 'off' } },
    { id: 'sub808', label: 'Sub 808', ico: '💣', params: { pitch: -9, stretch: 1.15, wetness: 0.22, subBass: 0.85, drive: 0.35, oscillations: 0.0, tone: 0.42, echo: 0.12, reverse: false, arpMode: 'off' } },
    { id: 'tileecho', label: 'Tile Echo', ico: '🚽', params: { pitch: -2, stretch: 1.0, wetness: 0.3, subBass: 0.22, drive: 0.1, oscillations: 0.0, tone: 0.88, echo: 0.92, reverse: false, arpMode: 'off' } },
    { id: 'swamp', label: 'Swamp', ico: '🫧', params: { pitch: -3, stretch: 1.2, wetness: 0.96, subBass: 0.25, drive: 0.22, oscillations: 0.35, tone: 0.72, echo: 0.32, reverse: false, arpMode: 'off' } },
    { id: 'squeak', label: 'Squeaker', ico: '🐭', params: { pitch: 9, stretch: 0.72, wetness: 0.1, subBass: 0.0, drive: 0.14, oscillations: 0.0, tone: 0.98, echo: 0.18, reverse: false, arpMode: 'off' } },
    { id: 'reverse', label: 'Reverse', ico: '⏪', params: { pitch: 0, stretch: 1.1, wetness: 0.28, subBass: 0.18, drive: 0.18, oscillations: 0.0, tone: 0.9, echo: 0.45, reverse: true, arpMode: 'off' } },
    { id: 'turborip', label: 'Turbo Rip', ico: '🔥', params: { pitch: -4, stretch: 0.82, wetness: 0.38, subBass: 0.48, drive: 0.78, oscillations: 0.42, tone: 0.86, echo: 0.16, reverse: false, arpMode: 'off' } },
    { id: 'arptoot', label: 'Arp Horn', ico: '🎼', params: { pitch: 3, stretch: 0.85, wetness: 0.25, subBass: 0.0, drive: 0.2, oscillations: 0.0, tone: 0.9, echo: 0.25, reverse: false, arpMode: 'bounce' } },
  ];

  const INSTRUMENT_ICONS = ['💨', '🐸', '💥', '💣', '🎺', '🏍️', '🫧', '🔥', '⚡', '🪑', '🚽', '🐭', '🦖', '🌋', '👑', '🎉'];
  const INSTRUMENT_COLORS = ['#22C55E', '#F97316', '#38BDF8', '#8B5CF6', '#FACC15', '#FB7185', '#14B8A6', '#E2E8F0'];

  function pat(str, pitches = null, velScale = 1.0) {
    const out = [];
    for (let i = 0; i < 16; i++) {
      const ch = str[i] || '.';
      const active = ch === 'x' || ch === 'X' || ch === 'o';
      const v = ch === 'X' ? 1.12 : ch === 'o' ? 0.65 : 0.88;
      out.push({ active, velocity: v * velScale, semi: pitches && pitches[i] != null ? pitches[i] : 0 });
    }
    return out;
  }

  // 10 Groovy, Swung, Musical Beat Tracks!
  const DEFAULT_TRACKS = [
    // ===== 6 FART BANGERS (Hilarious, punchy, catchy immediately!) =====
    {
      id: 'trk_disco_toot', name: 'Disco Toot Fever', bpm: 122, swing: 0.09, length: 16, tag: 'FART BANGER', color: '#22C55E',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X...X...X...X...') },
        { instId: 'studio_clap', mute: false, steps: pat('....X.......X...') },
        { instId: 'studio_ohat', mute: false, steps: pat('..x...x...x...x.', null, 0.72) },
        { instId: 'studio_shaker', mute: false, steps: pat('o.o.o.o.o.o.o.o.', null, 0.75) },
        { instId: 'studio_bass', mute: false, steps: pat('X.x.o.x.X.x.o.x.', [0,0,12,0,3,0,5,0, -2,0,10,0,3,0,7,0], 0.92) },
        { instId: 'studio_organ', mute: false, steps: pat('..x...x...x..x..', [0,0,0,0,0,0,3,0, 0,0,-2,0,0,5,0,0], 0.62) },
        { instId: 'inst_bullfrog', mute: false, steps: pat('......x.......x.', [0,0,0,0,0,0,3,0, 0,0,0,0,0,0,7,0], 0.95) },
        { instId: 'inst_skid_horn', mute: false, steps: pat('..........x...o.', [0,0,0,0,0,0,0,0, 0,0,5,0,0,0,2,0], 0.78) },
      ],
    },
    {
      id: 'trk_taco_trap', name: 'Taco Tuesday Trap', bpm: 136, swing: 0.04, length: 16, tag: 'FART BANGER', color: '#F97316',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X.....x...X..x..') },
        { instId: 'studio_clap', mute: false, steps: pat('........X.......') },
        { instId: 'studio_hat', mute: false, steps: pat('xoxoxoxoxoxoxxXX', null, 0.68) },
        { instId: 'studio_808', mute: false, steps: pat('X.....x...X...o.', [0,0,0,0,0,0,-2,0, 0,0,3,0,0,0,5,0], 1.0) },
        { instId: 'studio_brass', mute: false, steps: pat('X...........x...', [0,0,0,0,0,0,0,0, 0,0,0,0,3,0,0,0], 0.58) },
        { instId: 'inst_sub_poot', mute: false, steps: pat('......x.......X.', [0,0,0,0,0,0,0,0, 0,0,0,0,0,0,-3,0], 0.95) },
        { instId: 'inst_ripper', mute: false, steps: pat('....x.........o.', [0,0,0,0,2,0,0,0, 0,0,0,0,0,0,5,0], 0.85) },
      ],
    },
    {
      id: 'trk_reggaeton_toot', name: 'Elevator Reggaeton', bpm: 98, swing: 0.05, length: 16, tag: 'FART BANGER', color: '#FACC15',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X...X...X...X...') },
        { instId: 'studio_snare', mute: false, steps: pat('...x..x....x..x.', null, 0.95) },
        { instId: 'studio_hat', mute: false, steps: pat('x.o.x.o.x.o.x.o.', null, 0.62) },
        { instId: 'studio_bass', mute: false, steps: pat('X..o..x.X..o..x.', [0,0,0,3,0,0,5,0, -4,0,0,-2,0,0,3,0], 0.95) },
        { instId: 'studio_chord', mute: false, steps: pat('x.......x.......', [0,0,0,0,0,0,0,0, -4,0,0,0,0,0,0,0], 0.62) },
        { instId: 'inst_bullfrog', mute: false, steps: pat('......X.......o.', [0,0,0,0,0,0,0,0, 0,0,0,0,0,0,5,0], 0.92) },
        { instId: 'inst_classic_pop', mute: false, steps: pat('..o.......x...x.', [0,0,4,0,0,0,0,0, 0,0,0,0,0,0,7,0], 0.82) },
      ],
    },
    {
      id: 'trk_boombap_bath', name: 'Boom-Bap Bathroom', bpm: 92, swing: 0.16, length: 16, tag: 'FART BANGER', color: '#38BDF8',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X..o...xX.x.....') },
        { instId: 'studio_snare', mute: false, steps: pat('....X.......X..o') },
        { instId: 'studio_hat', mute: false, steps: pat('x.o.x.o.x.o.x.x.', null, 0.68) },
        { instId: 'studio_rim', mute: false, steps: pat('..o.......o.....', null, 0.55) },
        { instId: 'studio_bass', mute: false, steps: pat('X...o...X..x..o.', [0,0,0,0,3,0,0,0, -2,0,0,3,0,0,5,0], 0.92) },
        { instId: 'studio_chord', mute: false, steps: pat('X.....o...x.....', [0,0,0,0,0,0,3,0, 0,0,-4,0,0,0,0,0], 0.68) },
        { instId: 'inst_zort_wet', mute: false, steps: pat('..........x.....', [0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0], 0.8) },
        { instId: 'inst_bad_squeak', mute: false, steps: pat('..............x.', [0,0,0,0,0,0,0,0, 0,0,0,0,0,0,2,0], 0.78) },
      ],
    },
    {
      id: 'trk_rave_cheek', name: 'Rave Cheek Techno', bpm: 130, swing: 0.02, length: 16, tag: 'FART BANGER', color: '#8B5CF6',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X...X...X...X...') },
        { instId: 'studio_clap', mute: false, steps: pat('....X.......X...') },
        { instId: 'studio_ohat', mute: false, steps: pat('..X...X...X...X.', null, 0.75) },
        { instId: 'studio_hat', mute: false, steps: pat('x.x.x.x.x.x.x.xx', null, 0.48) },
        { instId: 'studio_bass', mute: false, steps: pat('..x...x...x..x..', [0,0,0,0,0,0,0,0, 0,0,-2,0,0,3,0,0], 0.96) },
        { instId: 'studio_stab', mute: false, steps: pat('x..o..x...o...x.', [0,0,0,3,0,0,5,0, 0,0,0,0,0,0,7,0], 0.62) },
        { instId: 'inst_harley_riser', mute: false, steps: pat('............x...', null, 0.72) },
        { instId: 'inst_ripper', mute: false, steps: pat('..............XX', [0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,4], 0.86) },
      ],
    },
    {
      id: 'trk_funky_bean', name: 'Funky Bean Parade', bpm: 112, swing: 0.14, length: 16, tag: 'FART BANGER', color: '#FB7185',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X..x..x...x.....') },
        { instId: 'studio_snare', mute: false, steps: pat('....X..o....X..o') },
        { instId: 'studio_hat', mute: false, steps: pat('x.o.x.x.x.o.x.x.', null, 0.68) },
        { instId: 'studio_cowbell', mute: false, steps: pat('X.o.x..x..o.x..o', null, 0.7) },
        { instId: 'studio_bass', mute: false, steps: pat('X.x...x.X.x..x..', [0,0,3,0,0,0,5,0, -2,0,0,0,0,5,0,0], 0.96) },
        { instId: 'studio_brass', mute: false, steps: pat('..x.......x.....', [0,0,0,0,0,0,0,0, 0,0,5,0,0,0,0,0], 0.68) },
        { instId: 'inst_bullfrog', mute: false, steps: pat('......X...x...o.', [0,0,0,0,0,0,5,0, 0,0,2,0,0,0,7,0], 0.95) },
      ],
    },

    // ===== 4 CLEAN BEATZ (0% fart — ready for your own live fart solos!) =====
    {
      id: 'trk_clean_house', name: 'Deep House Groove', bpm: 124, swing: 0.08, length: 16, tag: 'CLEAN BEAT', color: '#22C55E',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X...X...X...X...') },
        { instId: 'studio_clap', mute: false, steps: pat('....X.......X...') },
        { instId: 'studio_ohat', mute: false, steps: pat('..X...X...X...X.', null, 0.68) },
        { instId: 'studio_shaker', mute: false, steps: pat('o.x.o.x.o.x.o.x.', null, 0.65) },
        { instId: 'studio_bass', mute: false, steps: pat('X..x..x...x..x..', [0,0,0,3,0,0,5,0, -4,0,0,0,0,3,0,0], 0.94) },
        { instId: 'studio_chord', mute: false, steps: pat('..x...x...x..o..', [0,0,0,0,0,0,3,0, 0,0,-4,0,0,-2,0,0], 0.72) },
        { instId: 'studio_arp', mute: false, steps: pat('x.......x.......', [0,0,0,0,0,0,0,0, 3,0,0,0,0,0,0,0], 0.6) },
        { instId: 'studio_crash', mute: false, steps: pat('X...............', null, 0.45) },
      ],
    },
    {
      id: 'trk_clean_lofi', name: 'Late Night Lo-Fi', bpm: 86, swing: 0.18, length: 16, tag: 'CLEAN BEAT', color: '#38BDF8',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X......x..X.....') },
        { instId: 'studio_snare', mute: false, steps: pat('....X.......X...') },
        { instId: 'studio_hat', mute: false, steps: pat('x.o.x.o.x.o.x.o.', null, 0.56) },
        { instId: 'studio_rim', mute: false, steps: pat('..o.......o...o.', null, 0.52) },
        { instId: 'studio_bass', mute: false, steps: pat('X.......x...o...', [0,0,0,0,0,0,0,0, -4,0,0,0,-2,0,0,0], 0.85) },
        { instId: 'studio_chord', mute: false, steps: pat('X.......x.....o.', [0,0,0,0,0,0,0,0, -4,0,0,0,0,0,-2,0], 0.74) },
      ],
    },
    {
      id: 'trk_clean_trap', name: 'Club Trap Starter', bpm: 138, swing: 0.04, length: 16, tag: 'CLEAN BEAT', color: '#F97316',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X.....x...X..x..') },
        { instId: 'studio_clap', mute: false, steps: pat('........X.......') },
        { instId: 'studio_hat', mute: false, steps: pat('xxxxxxxxxxxxxxXX', null, 0.62) },
        { instId: 'studio_rim', mute: false, steps: pat('..x...x...x...x.', null, 0.55) },
        { instId: 'studio_808', mute: false, steps: pat('X.....x...X.....', [0,0,0,0,0,0,-2,0, 0,0,3,0,0,0,0,0], 1.0) },
        { instId: 'studio_brass', mute: false, steps: pat('X.......x.......', [0,0,0,0,0,0,0,0, 3,0,0,0,0,0,0,0], 0.6) },
      ],
    },
    {
      id: 'trk_clean_funk', name: 'Funk Machine', bpm: 110, swing: 0.14, length: 16, tag: 'CLEAN BEAT', color: '#FACC15',
      lanes: [
        { instId: 'studio_kick', mute: false, steps: pat('X..x..x...x.....') },
        { instId: 'studio_snare', mute: false, steps: pat('....X..o....X..o') },
        { instId: 'studio_hat', mute: false, steps: pat('x.o.x.x.x.o.x.x.', null, 0.66) },
        { instId: 'studio_cowbell', mute: false, steps: pat('x..x..x.x..x..x.', null, 0.62) },
        { instId: 'studio_bass', mute: false, steps: pat('X.x...x.X.x..x..', [0,0,3,0,0,0,5,0, 0,0,7,0,0,5,0,0], 0.94) },
        { instId: 'studio_organ', mute: false, steps: pat('..x...o...x...x.', [0,0,0,0,0,0,3,0, 0,0,5,0,0,0,0,0], 0.66) },
      ],
    },
  ];

  root.FartDJ = root.FartDJ || {};
  root.FartDJ.DEFAULT_INSTRUMENTS = DEFAULT_INSTRUMENTS;
  root.FartDJ.PAD_BANKS = PAD_BANKS;
  root.FartDJ.MOLD_PRESETS = MOLD_PRESETS;
  root.FartDJ.INSTRUMENT_ICONS = INSTRUMENT_ICONS;
  root.FartDJ.INSTRUMENT_COLORS = INSTRUMENT_COLORS;
  root.FartDJ.DEFAULT_TRACKS = DEFAULT_TRACKS;
})(typeof window !== 'undefined' ? window : globalThis);
