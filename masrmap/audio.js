/* =============================================================
   MasrMap — procedural audio engine
   -------------------------------------------------------------
   One global: window.MASRAUDIO
   Everything is synthesised at runtime with the Web Audio API.
   No audio files, no network, works offline from file://.

   ── API ─────────────────────────────────────────────────────
     ready                true once the AudioContext exists
     init()               create/resume the AudioContext
                          (MUST be called from a user gesture)
     unlock()             alias of init(), safe to call often
     setMasterVolume(v)   0..1
     setMusicVolume(v)    0..1
     setSfxVolume(v)      0..1
     setMuted(bool)       master on/off
     playMusic(name)      'menu' | 'map' | 'win' | 'lose' | 'reward'
                          a new track crossfades over the old one
     stopMusic(fadeMs)    fade the music out (default 400ms)
     duckMusic(amount,ms) amount = how much to REMOVE (0..1),
                          ms = how long before it comes back
     sfx(name[,arg])      one-shot effect, ignored before init()
     stopAll()            stop music, cancel speech, silence sfx
     speak(text,lang,opts) speechSynthesis wrapper with ducking
                          opts: { rate, pitch, volume, interrupt }
     tracks               array of the known music track names
     effects              array of the known effect names

   ── MUSIC TRACKS (all procedural, all loop unless noted) ────
     menu    "Cairo evening" — a nay phrase over a warm oud and a full
             maqsum groove, in D Hijaz, with sagats answering.
     map     "Nile run" — driving oud ostinato, bass on the downbeat,
             the complete maqsum (dum/tek/ka) and sagats; the nay calls
             from far off once a phrase. Kept quiet for long rounds.
     rush    "Race the clock" — Name Rush's own theme: 128bpm, the oud
             never rests, the bass drives, a nay siren every fourth bar.
     win     ~7s bright celebration fanfare: rising arpeggio, a chord
             hit, a noise sparkle and a darbuka roll.
     lose    ~5s kind descending motif — "try again", never harsh.
     reward  ~2s bell-like FM sparkle with a rising pitch.

   ── SOUND EFFECTS (60–600ms, one-shot) ───────────────────────
     tap pick drop correct wrong combo levelup coin star
     unlock tick whoosh heartbeat crowd page
     sfx('combo', n) rises with the combo count n.
     The gameplay effects wear Egyptian colours: a correct drop is a
     little oud strum, a mistake is a low dum, coins and stars ring
     with sagat shimmers, and level-up rolls into a darbuka hit.

   ── USAGE ───────────────────────────────────────────────────
     <script src="audio.js"></script>
     document.addEventListener('pointerdown', function () {
       MASRAUDIO.init();                 // first gesture
       MASRAUDIO.playMusic('menu');
     }, { once: true });

     MASRAUDIO.sfx('pick');
     MASRAUDIO.playMusic('map');
     MASRAUDIO.speak('القاهرة', 'ar');
   ============================================================= */
(function () {
  'use strict';

  /* ───────────────────────────── constants ───────────────────────────── */

  const LOOKAHEAD_MS = 40;    // scheduler tick interval (A Tale of Two Clocks)
  const SCHEDULE_AHEAD = 0.22; // seconds of notes scheduled in advance — the
                               // extra headroom absorbs main-thread jank, so
                               // notes never arrive late and stutter
  const MAX_CATCHUP = 4;       // never schedule more than this many steps in one tick
  const CROSSFADE = 0.55;      // seconds, music → music crossfade
  const DUCK_FADE = 0.12;      // seconds, duck attack/release

  const DEFAULT_MASTER = 0.85;
  const DEFAULT_MUSIC = 0.6;
  const DEFAULT_SFX = 0.75;

  // D Hijaz: D Eb F# G A Bb C — the maqam the oud plays everywhere in Egypt.
  const SCALE_PHRYGIAN = [0, 1, 4, 5, 7, 8, 10];
  const ROOT_PHRYGIAN = 62;    // D4
  // Plain major, used by the bright celebration tracks.
  const SCALE_MAJOR = [0, 2, 4, 5, 7, 9, 11];
  const ROOT_MAJOR = 60;       // C4

  /* the maqsum groove ('D' = dum, 'T' = tek, '.' = rest) — the heartbeat of
     Egyptian folk rhythm */
  const MENU_ARP = [0, 2, 4, 5, 4, 2, 1, 3];
  const MENU_CHORDS = [[0, 2, 4], [0, 2, 5], [0, 2, 4], [0, 2, 5]];
  const MENU_BASS = [0, 0, 4, 3];

  const MAP_BASS = [0, 4, 2, 5];
  const MAP_FIGURES = [[0, 2, 4, 3], [4, 3, 2, 0], [2, 4, 5, 4], [3, 2, 0, 2]];

  const RUSH_BASS = [0, 0, 3, 4, 0, 5, 4, 1];
  const RUSH_RISE = [0, 2, 4, 7, 5, 4, 2, 0, 1, 3, 5, 8, 7, 5, 3, 1];

  const WIN_RISE = [0, 1, 2, 4, 5, 6, 7];
  const WIN_CHORD = [0, 2, 4, 6];

  const LOSE_MOTIF = [4, 3, 2, 1, 0];
  const LOSE_SLOTS = [0, 3, 6, 9, 12];

  const REWARD_SLOTS = [0, 3, 6, 9];
  const REWARD_FREQS = [880, 1108.73, 1318.51, 1760];

  /* ───────────────────────────── state ───────────────────────────── */

  let ctx = null;
  let master = null;
  let musicBus = null;
  let sfxBus = null;
  let noiseBuf = null;
  let ready = false;
  let warned = false;
  let MASRAUDIO = null;   // the public object, assigned at the bottom

  let masterVol = DEFAULT_MASTER;
  let musicVol = DEFAULT_MUSIC;
  let sfxVol = DEFAULT_SFX;
  let muted = false;

  let duckAmount = 0;
  let duckToken = 0;

  let voices = [];
  let timer = null;
  let currentTrack = null;
  let requestedTrack = null;

  let voiceList = [];
  let voiceCache = {};   // {langCode|pref: voice} — one stable voice per language
  let arabicVoicePref = 'auto';   // 'auto' | 'male' | 'female' — the narrator's choice

  /* ───────────────────────────── helpers ───────────────────────────── */

  function clamp01(v) {
    const n = Number(v);
    if (!isFinite(n)) return 0;
    return n < 0 ? 0 : n > 1 ? 1 : n;
  }
  function clamp(v, lo, hi) {
    const n = Number(v);
    if (!isFinite(n)) return lo;
    return n < lo ? lo : n > hi ? hi : n;
  }
  function ct() {
    return (ctx && typeof ctx.currentTime === 'number') ? ctx.currentTime : 0;
  }
  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }
  /* scale degree → Hz (degrees may run past the octave in either direction) */
  function scaleFreq(degree) {
    const oct = Math.floor(degree / SCALE_PHRYGIAN.length);
    const idx = degree - oct * SCALE_PHRYGIAN.length;
    return midiToFreq(ROOT_PHRYGIAN + oct * 12 + SCALE_PHRYGIAN[idx]);
  }
  function majorFreq(degree) {
    const oct = Math.floor(degree / SCALE_MAJOR.length);
    const idx = degree - oct * SCALE_MAJOR.length;
    return midiToFreq(ROOT_MAJOR + oct * 12 + SCALE_MAJOR[idx]);
  }
  function rnd() {
    return Math.random();
  }
  function disconnect(node) {
    try { if (node && typeof node.disconnect === 'function') node.disconnect(); } catch (e) { /* noop */ }
  }
  /* smooth a param to a new value without clicks */
  function rampParam(param, value, t, dur) {
    if (!param) return;
    try {
      const d = Math.max(0.01, dur || 0.05);
      if (typeof param.cancelAndHoldAtTime === 'function') {
        param.cancelAndHoldAtTime(t);
      } else {
        const v = typeof param.value === 'number' ? param.value : 0;
        param.cancelScheduledValues(t);
        param.setValueAtTime(v, t);
      }
      param.linearRampToValueAtTime(value, t + d);
    } catch (e) { /* noop */ }
  }

  /* ───────────────────────────── context ───────────────────────────── */

  function makeNoise() {
    try {
      const sr = ctx.sampleRate || 44100;
      const len = Math.max(1, Math.floor(sr * 2));
      const buf = ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      return buf;
    } catch (e) {
      return null;
    }
  }

  function resumeCtx() {
    try {
      if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        const p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(function () { /* blocked until a gesture */ });
      }
    } catch (e) { /* noop */ }
  }

  function warnOnce() {
    if (warned) return;
    warned = true;
    try {
      if (typeof console !== 'undefined' && console.warn) {
        console.warn('MASRAUDIO: Web Audio API unavailable — MasrMap runs silently.');
      }
    } catch (e) { /* noop */ }
  }

  /* `ready` mirrors the real context state on the public object */
  function setReady(v) {
    ready = !!v;
    if (MASRAUDIO) { try { MASRAUDIO.ready = ready; } catch (e) { /* noop */ } }
  }

  function init() {
    try {
      if (ctx) { resumeCtx(); return true; }
      const AC = (typeof window !== 'undefined') && (window.AudioContext || window.webkitAudioContext);
      if (!AC) { warnOnce(); return false; }
      ctx = new AC();
    } catch (e) {
      ctx = null;
      warnOnce();
      return false;
    }
    try {
      master = ctx.createGain();
      musicBus = ctx.createGain();
      sfxBus = ctx.createGain();
      musicBus.connect(master);
      sfxBus.connect(master);
      master.connect(ctx.destination);
      master.gain.value = muted ? 0 : masterVol;
      musicBus.gain.value = musicVol * (1 - duckAmount);
      sfxBus.gain.value = sfxVol;
      noiseBuf = makeNoise();
      setReady(true);
      resumeCtx();
      if (requestedTrack) {
        const n = requestedTrack;
        requestedTrack = null;
        playMusic(n);
      }
      return true;
    } catch (e) {
      ctx = null;
      setReady(false);
      return false;
    }
  }

  /* suspend while the page is hidden, resume on return */
  function onVisibility() {
    if (!ctx) return;
    try {
      if (typeof document === 'undefined') return;
      if (document.hidden) {
        if (ctx.state === 'running') ctx.suspend();
      } else {
        if (ctx.state === 'suspended') resumeCtx();
      }
    } catch (e) { /* noop */ }
  }
  if (typeof document !== 'undefined' && document.addEventListener) {
    try { document.addEventListener('visibilitychange', onVisibility); } catch (e) { /* noop */ }
  }

  /* ───────────────────────────── bus / volumes ───────────────────────────── */

  function applyMusicGain() {
    if (!musicBus) return;
    rampParam(musicBus.gain, musicVol * (1 - duckAmount), ct(), DUCK_FADE);
  }
  function applyMasterGain() {
    if (!master) return;
    rampParam(master.gain, muted ? 0 : masterVol, ct(), 0.05);
  }

  function setMasterVolume(v) {
    try {
      masterVol = clamp01(v);
      applyMasterGain();
    } catch (e) { /* noop */ }
  }
  function setMusicVolume(v) {
    try {
      musicVol = clamp01(v);
      applyMusicGain();
    } catch (e) { /* noop */ }
  }
  function setSfxVolume(v) {
    try {
      sfxVol = clamp01(v);
      if (sfxBus) rampParam(sfxBus.gain, sfxVol, ct(), 0.05);
    } catch (e) { /* noop */ }
  }
  function setMuted(on) {
    try {
      muted = !!on;
      applyMasterGain();
    } catch (e) { /* noop */ }
  }

  /* ───────────────────────────── voice helpers ───────────────────────────── */

  /* A single shaped oscillator note. */
  function playTone(o) {
    if (!ctx || !o) return null;
    try {
      const t = Math.max(o.time || 0, ct());
      const dur = Math.max(0.02, o.dur || 0.2);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(o.freq, t);
      if (o.glideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.glideTo), t + (o.glideTime || dur * 0.85));
      }
      if (o.detune) osc.detune.setValueAtTime(o.detune, t);
      const peak = o.gain == null ? 0.15 : o.gain;
      const atk = o.attack == null ? 0.008 : o.attack;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + Math.max(0.002, atk));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      let node = osc;
      if (o.filter) {
        const bq = ctx.createBiquadFilter();
        bq.type = o.filter.type || 'lowpass';
        bq.frequency.setValueAtTime(o.filter.freq || 1000, t);
        if (o.filter.to) bq.frequency.exponentialRampToValueAtTime(Math.max(40, o.filter.to), t + dur);
        bq.Q.setValueAtTime(o.filter.q == null ? 1 : o.filter.q, t);
        node.connect(bq);
        node = bq;
      }
      node.connect(g);
      g.connect(o.dest || sfxBus);
      osc.start(t);
      osc.stop(t + dur + 0.03);
      osc.onended = function () { disconnect(g); disconnect(node); };
      return osc;
    } catch (e) {
      return null;
    }
  }

  /* A shaped burst of the shared noise buffer (percussion, whooshes). */
  function playNoise(o) {
    if (!ctx || !noiseBuf || !o) return null;
    try {
      const t = Math.max(o.time || 0, ct());
      const dur = Math.max(0.02, o.dur || 0.15);
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const bq = ctx.createBiquadFilter();
      bq.type = o.type || 'bandpass';
      bq.frequency.setValueAtTime(o.freq || 1000, t);
      if (o.to) bq.frequency.exponentialRampToValueAtTime(Math.max(40, o.to), t + dur);
      bq.Q.setValueAtTime(o.q == null ? 1 : o.q, t);
      const g = ctx.createGain();
      const peak = o.gain == null ? 0.08 : o.gain;
      const atk = o.attack == null ? 0.004 : o.attack;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + Math.max(0.002, atk));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(bq);
      bq.connect(g);
      g.connect(o.dest || sfxBus);
      src.start(t);
      src.stop(t + dur + 0.03);
      src.onended = function () { disconnect(g); disconnect(bq); disconnect(src); };
      return src;
    } catch (e) {
      return null;
    }
  }

  /* Bell-like FM ping: carrier + fast-decaying modulator. */
  function playBell(freq, t, dur, peak, dest, ratio) {
    if (!ctx) return null;
    try {
      const car = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();
      const amp = ctx.createGain();
      car.type = 'sine';
      car.frequency.setValueAtTime(freq, t);
      mod.type = 'sine';
      mod.frequency.setValueAtTime(freq * (ratio || 2.4), t);
      modGain.gain.setValueAtTime(freq * (peak || 0.1) * 2.4, t);
      modGain.gain.exponentialRampToValueAtTime(Math.max(1, freq * 0.02), t + Math.min(0.35, dur * 0.5));
      amp.gain.setValueAtTime(0.0001, t);
      amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak || 0.1), t + 0.006);
      amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      mod.connect(modGain);
      modGain.connect(car.frequency);
      car.connect(amp);
      amp.connect(dest || sfxBus);
      mod.start(t);
      car.start(t);
      mod.stop(t + dur + 0.03);
      car.stop(t + dur + 0.03);
      car.onended = function () { disconnect(amp); disconnect(car); disconnect(mod); disconnect(modGain); };
      return car;
    } catch (e) {
      return null;
    }
  }

  /* frame-drum voices */
  function drumDum(t, peak, dest) {
    playTone({ freq: 92, time: t, dur: 0.26, type: 'sine', gain: peak, glideTo: 52, glideTime: 0.12, attack: 0.002, dest: dest });
    playTone({ freq: 180, time: t, dur: 0.08, type: 'sine', gain: peak * 0.3, glideTo: 90, glideTime: 0.06, attack: 0.002, dest: dest });
  }
  function drumTek(t, peak, dest) {
    playNoise({ time: t, dur: 0.07, gain: peak, type: 'highpass', freq: 3200, q: 0.8, attack: 0.001, dest: dest });
    playTone({ freq: 1400, time: t, dur: 0.04, type: 'triangle', gain: peak * 0.25, glideTo: 900, attack: 0.001, dest: dest });
  }
  /* ka — the muted slap on the rim */
  function drumKa(t, peak, dest) {
    playNoise({ time: t, dur: 0.05, gain: peak, type: 'bandpass', freq: 1500, q: 1.6, attack: 0.001, dest: dest });
  }
  /* sagat — the metal finger cymbals of the folk band */
  function sagat(t, peak, dest) {
    playNoise({ time: t, dur: 0.09, gain: peak, type: 'highpass', freq: 6500, q: 1.2, attack: 0.001, dest: dest });
    playTone({ freq: 5200, time: t, dur: 0.06, type: 'square', gain: peak * 0.10, attack: 0.001, dest: dest });
  }
  /* the oud — a pair of detuned saws swept through a lowpass: plucked strings */
  function oud(t, freq, dur, peak, dest) {
    playTone({ freq: freq, time: t, dur: dur, type: 'sawtooth', gain: peak, attack: 0.004,
      filter: { type: 'lowpass', freq: Math.min(6500, freq * 6), to: Math.min(2400, freq * 1.5) }, dest: dest });
    playTone({ freq: freq, time: t, dur: dur * 0.8, type: 'sawtooth', gain: peak * 0.5, attack: 0.004, detune: 9,
      filter: { type: 'lowpass', freq: Math.min(5600, freq * 5), to: Math.min(2100, freq * 1.4) }, dest: dest });
    playTone({ freq: freq * 2, time: t, dur: dur * 0.45, type: 'triangle', gain: peak * 0.28, attack: 0.003, dest: dest });
  }
  /* the nay — a breathy reed: a soft sine plus a whisper of air */
  function nay(t, freq, dur, peak, dest) {
    playTone({ freq: freq, time: t, dur: dur, type: 'sine', gain: peak, attack: 0.09,
      filter: { type: 'lowpass', freq: 2600 }, dest: dest });
    playTone({ freq: freq * 2.01, time: t, dur: dur * 0.9, type: 'sine', gain: peak * 0.2, attack: 0.12, dest: dest });
    playNoise({ time: t, dur: Math.min(0.5, dur * 0.55), gain: peak * 0.09, type: 'bandpass', freq: Math.min(9000, freq * 2.4), q: 2.2, attack: 0.07, dest: dest });
  }

  /* ───────────────────────────── music engine ───────────────────────────── */

  /* ── Cairo evening (menu) ──
     A nay phrase over a warm oud and a maqsum groove, all in D Hijaz —
     the sound of the river after dark. */
  const MAQSUM = 'DT.TD.T.';                 // dum tek . tek dum . tek .
  const MENU_NAY = [[0, 4], [1, 3], [4, 2], [2, 5]];   // [degree, length in bars] x phrase
  function playMenu(step, t, dest) {
    const bar = Math.floor(step / 8);
    const slot = step % 8;

    // the groove: full maqsum, with sagats answering every other bar
    const d = MAQSUM[slot];
    if (d === 'D') drumDum(t, 0.17, dest);
    else if (d === 'T') drumTek(t, 0.06, dest);
    if (slot === 2 || slot === 6) sagat(t, bar % 2 ? 0.035 : 0.02, dest);

    // warm pad — one detuned chord per bar
    if (slot === 0) {
      const chord = MENU_CHORDS[bar % MENU_CHORDS.length];
      for (let i = 0; i < chord.length; i++) {
        playTone({
          freq: scaleFreq(chord[i]), time: t + i * 0.02, dur: 3.0, type: 'triangle', gain: 0.040,
          attack: 0.7, filter: { type: 'lowpass', freq: 1100, to: 700 }, dest: dest
        });
        playTone({
          freq: scaleFreq(chord[i]) * 2.004, time: t + i * 0.02, dur: 2.4, type: 'sawtooth', gain: 0.011,
          attack: 0.9, filter: { type: 'lowpass', freq: 900 }, detune: 6, dest: dest
        });
      }
      // the oud walks a low root at the top of every bar
      oud(t, scaleFreq(MENU_BASS[bar % MENU_BASS.length]) / 2, 1.6, 0.055, dest);
    }

    // the nay sings a slow phrase over the top
    const phr = MENU_NAY[bar % MENU_NAY.length];
    if (slot === 0) {
      nay(t, scaleFreq(phr[0]) * 2, phr[1] * (60 / 76) * 1.7, 0.052, dest);
    }

    // oud arpeggio answers mid-bar
    if (slot === 4 || slot === 5) {
      const deg = MENU_ARP[bar % MENU_ARP.length] + (slot - 4);
      oud(t, scaleFreq(deg) * 2, 0.5, 0.038, dest);
    }
  }

  /* ── Nile run (map) ──
     The playing board: a driving oud ostinato with the full maqsum under it,
     the nay calling from far off — kept quiet so it never fatigues. */
  function playMap(step, t, dest) {
    const bar = Math.floor(step / 8);
    const slot = step % 8;

    // the groove, complete with ka slaps
    const d = MAQSUM[slot];
    if (d === 'D') drumDum(t, 0.13, dest);
    else if (d === 'T') drumTek(t, 0.05, dest);
    if (slot === 3) drumKa(t, 0.035, dest);
    if (slot === 2 || slot === 6) sagat(t, 0.028, dest);

    // one bass note per bar
    if (slot === 0) {
      const deg = MAP_BASS[bar % MAP_BASS.length];
      playTone({
        freq: scaleFreq(deg) / 2, time: t, dur: 2.0, type: 'sine', gain: 0.10, attack: 0.03,
        filter: { type: 'lowpass', freq: 420 }, dest: dest
      });
      playTone({ freq: scaleFreq(deg) / 2, time: t, dur: 1.2, type: 'triangle', gain: 0.028, attack: 0.04, dest: dest });
    }

    // the oud ostinato — plucked, alive, every second slot
    if (slot % 2 === 0) {
      const fig = MAP_FIGURES[bar % MAP_FIGURES.length];
      const deg = fig[slot / 2];
      oud(t, scaleFreq(deg) * 2, 0.30, 0.042, dest);
    }

    // the nay calls from the distance once a phrase
    if (bar % 4 === 3 && slot === 0) {
      nay(t, scaleFreq(MAP_BASS[(bar + 1) % MAP_BASS.length]) * 2, 2.2, 0.030, dest);
    }
  }

  /* ── Race the clock (rush) ──
     Name Rush: everything a step up — the oud tremolo doubles, the groove
     pushes, and the bass drives like a train leaving the station. */
  function playRush(step, t, dest) {
    const bar = Math.floor(step / 8);
    const slot = step % 8;

    // the pushing groove: maqsum with an extra dum on the last eighth
    const d = slot === 7 ? 'D' : MAQSUM[slot];
    if (d === 'D') drumDum(t, 0.16, dest);
    else if (d === 'T') drumTek(t, 0.058, dest);
    if (slot === 2 || slot === 6) sagat(t, 0.034, dest);
    if (slot === 5) drumKa(t, 0.04, dest);

    // driving bass, changing every bar
    if (slot === 0) {
      const deg = RUSH_BASS[bar % RUSH_BASS.length];
      playTone({
        freq: scaleFreq(deg) / 2, time: t, dur: 1.6, type: 'sawtooth', gain: 0.085, attack: 0.02,
        filter: { type: 'lowpass', freq: 500, to: 260 }, dest: dest
      });
    }

    // the oud never rests: a tremolo of rising plucks
    const deg = RUSH_RISE[(bar * 8 + slot) % RUSH_RISE.length];
    oud(t, scaleFreq(deg) * 2, 0.16, 0.040, dest);

    // a high nay siren every fourth bar — the clock is ticking
    if (bar % 4 === 2 && slot === 0) {
      nay(t, scaleFreq(7) * 2, 1.4, 0.034, dest);
    }
  }

  function playWin(step, t, dest) {
    // drum roll
    if (step <= 10) {
      const g = 0.05 + step * 0.011;
      drumTek(t, g, dest);
      if (step % 2 === 0) drumDum(t, g * 0.7, dest);
    }

    // rising arpeggio
    if (step >= 4 && step <= 16 && (step - 4) % 2 === 0) {
      const deg = WIN_RISE[(step - 4) / 2];
      playTone({ freq: majorFreq(deg), time: t, dur: 0.45, type: 'triangle', gain: 0.095, attack: 0.006, dest: dest });
      playTone({ freq: majorFreq(deg) * 2, time: t, dur: 0.30, type: 'sine', gain: 0.028, attack: 0.004, dest: dest });
    }

    // chord hit
    if (step === 18) {
      for (let i = 0; i < WIN_CHORD.length; i++) {
        playTone({ freq: majorFreq(WIN_CHORD[i]), time: t + i * 0.012, dur: 1.6, type: 'triangle', gain: 0.085, attack: 0.008, dest: dest });
        playTone({ freq: majorFreq(WIN_CHORD[i]) * 2, time: t + i * 0.012, dur: 1.1, type: 'sine', gain: 0.020, attack: 0.010, dest: dest });
      }
      drumDum(t, 0.20, dest);
    }

    // sparkle
    if (step >= 19 && step <= 27) {
      playTone({ freq: 2200 + rnd() * 2600, time: t, dur: 0.18, type: 'sine', gain: 0.026, attack: 0.003, dest: dest });
    }
  }

  function playLose(step, t, dest) {
    const i = LOSE_SLOTS.indexOf(step);
    if (i >= 0) {
      const deg = LOSE_MOTIF[i];
      playTone({
        freq: scaleFreq(deg), time: t, dur: 1.1, type: 'triangle', gain: 0.08, attack: 0.05,
        filter: { type: 'lowpass', freq: 1000, to: 620 }, dest: dest
      });
      playTone({ freq: scaleFreq(deg) * 0.5, time: t, dur: 1.3, type: 'sine', gain: 0.045, attack: 0.06, dest: dest });
    }
    // warm closing dyad — hopeful, not a punishment
    if (step === 14) {
      playTone({ freq: scaleFreq(0), time: t, dur: 2.0, type: 'triangle', gain: 0.07, attack: 0.12, dest: dest });
      playTone({ freq: scaleFreq(4), time: t, dur: 2.0, type: 'sine', gain: 0.04, attack: 0.14, dest: dest });
    }
  }

  function playReward(step, t, dest) {
    const i = REWARD_SLOTS.indexOf(step);
    if (i >= 0) {
      playBell(REWARD_FREQS[i], t, 0.9, 0.09, dest, 2.4);
      playNoise({ time: t, dur: 0.22, gain: 0.018, type: 'highpass', freq: 4000 + i * 900, q: 0.7, attack: 0.01, dest: dest });
    }
  }

  /* ── Regional sound identities ────────────────────────────────
     Every governorate gets its own mode, tempo, lead voice and percussion
     figure. These are original procedural motifs, not recordings: they keep
     working offline and share the same music bus as the rest of the game. */
  const REGION_ORDER = [
    'al-sharqia', 'alexandria', 'aswan', 'asyut', 'beheira', 'beni-suef',
    'cairo', 'dakahlia', 'damietta', 'faiyum', 'gharbia', 'giza',
    'ismailia', 'kafr-el-sheikh', 'luxor', 'matrouh', 'minya', 'monufia',
    'new-valley', 'north-sinai', 'port-said', 'qalyubia', 'qena', 'red-sea',
    'sohag', 'south-sinai', 'suez'
  ];
  const REGION_MODES = [
    [0, 2, 3, 5, 7, 8, 10], [0, 2, 4, 5, 7, 9, 11],
    [0, 1, 4, 5, 7, 8, 10], [0, 2, 3, 5, 7, 9, 10],
    [0, 2, 4, 6, 7, 9, 11], [0, 1, 3, 5, 7, 8, 11]
  ];
  const REGION_RHYTHMS = ['DT.TD.T.', 'D..T.D..', 'D.T.D.T.', 'DT..D.T.', 'D.T..D.T'];
  const REGION_ACTIVITY = {
    cairo: 'city', giza: 'temple', alexandria: 'water', aswan: 'water',
    luxor: 'temple', suez: 'water', 'port-said': 'water', ismailia: 'water',
    'north-sinai': 'desert', 'south-sinai': 'desert', matrouh: 'desert',
    'new-valley': 'desert', 'red-sea': 'reef', faiyum: 'farm',
    dakahlia: 'farm', damietta: 'farm', beheira: 'farm', gharbia: 'farm',
    monufia: 'farm', qalyubia: 'farm', 'al-sharqia': 'farm',
    'kafr-el-sheikh': 'farm', minya: 'farm', 'beni-suef': 'farm',
    asyut: 'farm', sohag: 'farm', qena: 'farm'
  };
  function regionIndex(id) {
    const i = REGION_ORDER.indexOf(id);
    return i < 0 ? 0 : i;
  }
  function regionalTheme(id) {
    const i = regionIndex(id);
    const theme = {
      id: id,
      root: 50 + ((i * 7) % 12),
      mode: REGION_MODES[i % REGION_MODES.length],
      bpm: 82 + ((i * 13) % 37),
      lead: ['oud', 'nay', 'triangle', 'bell'][i % 4],
      rhythm: REGION_RHYTHMS[i % REGION_RHYTHMS.length],
      activity: REGION_ACTIVITY[id] || 'city'
    };
    // When the campaign database is present, its province-specific motif is
    // authoritative for tempo, scale and lead timbre. The procedural
    // fallbacks keep audio.js usable on its own.
    try {
      const list = window.MASRCAMPAIGN_DATA && window.MASRCAMPAIGN_DATA.PROVINCES;
      const province = (list || []).find(p => p.id === id || p.gov === id);
      if (province && province.audio) {
        if (province.audio.tempo) theme.bpm = province.audio.tempo;
        if (Array.isArray(province.audio.scale) && province.audio.scale.length) theme.mode = province.audio.scale;
        if (province.audio.waveform === 'sine') theme.lead = 'nay';
        else if (province.audio.waveform === 'triangle') theme.lead = 'triangle';
      }
      if (province && province.activity) {
        const sound = String(province.activity.sound || '').toLowerCase();
        if (/reef|coral/.test(sound)) theme.activity = 'reef';
        else if (/sea|river|water|wave|felucca/.test(sound)) theme.activity = 'water';
        else if (/desert|wind|sand/.test(sound)) theme.activity = 'desert';
        else if (/field|harvest|insect|farm|rice|cotton/.test(sound)) theme.activity = 'farm';
        else if (/temple|ancient|pharaoh/.test(sound)) theme.activity = 'temple';
        else if (/city|metro|market|street/.test(sound)) theme.activity = 'city';
        else theme.activity = sound || theme.activity;
      }
    } catch (e) { /* use the procedural fallback */ }
    return theme;
  }
  function regionalFreq(theme, degree, octave) {
    const n = theme.mode.length;
    const oct = Math.floor(degree / n) + (octave || 0);
    const idx = ((degree % n) + n) % n;
    return 440 * Math.pow(2, (theme.root + oct * 12 + theme.mode[idx] - 69) / 12);
  }
  function regionalLead(theme, degree, t, dur, dest, gain) {
    const f = regionalFreq(theme, degree, 1);
    if (theme.lead === 'nay') nay(t, f, dur, gain || 0.035, dest);
    else if (theme.lead === 'bell') playBell(f, t, dur, gain || 0.045, dest, 2.1);
    else if (theme.lead === 'triangle') playTone({ freq: f, time: t, dur: dur, type: 'triangle', gain: gain || 0.04, attack: 0.025, dest: dest });
    else oud(t, f, dur, gain || 0.035, dest);
  }
  function playRegional(step, t, dest, theme) {
    const slot = step % 16;
    const bar = Math.floor(step / 16);
    const beat = slot % 8;
    const rhythm = theme.rhythm;
    const hit = rhythm[beat];
    if (hit === 'D') drumDum(t, 0.105, dest);
    else if (hit === 'T') drumTek(t, 0.042, dest);
    if (slot === 3 || slot === 11) drumKa(t, 0.026, dest);
    if (slot === 6 || slot === 14) sagat(t, 0.022, dest);
    if (slot === 0) {
      const bass = regionalFreq(theme, [0, 0, 3, 4][bar % 4], -1);
      playTone({ freq: bass, time: t, dur: 1.7, type: 'sine', gain: 0.065, attack: 0.04, filter: { type: 'lowpass', freq: 420 }, dest: dest });
    }
    if (slot % 2 === 0) {
      const figure = [0, 2, 4, 1, 3, 5, 2, 4];
      regionalLead(theme, figure[(slot / 2 + bar) % figure.length], t, 0.28, dest, 0.027);
    }
    if (slot === 0 && bar % 2 === 1) regionalLead(theme, 4, t, 1.4, dest, 0.025);
    // A small activity signature makes each province recognizable even when
    // the player has muted the main melody.
    if (slot === 0 && bar % 4 === 0) {
      if (theme.activity === 'water') playNoise({ time: t, dur: 0.65, gain: 0.018, type: 'bandpass', freq: 900, to: 1800, q: 1.4, attack: 0.08, dest: dest });
      else if (theme.activity === 'desert') playNoise({ time: t, dur: 0.8, gain: 0.014, type: 'bandpass', freq: 500, to: 1100, q: 0.8, attack: 0.18, dest: dest });
      else if (theme.activity === 'reef') playBell(regionalFreq(theme, 6, 1), t, 0.5, 0.025, dest, 3.2);
      else if (theme.activity === 'farm') drumTek(t + 0.12, 0.025, dest);
      else if (theme.activity === 'temple') playTone({ freq: regionalFreq(theme, 0, 1), time: t, dur: 1.1, type: 'sine', gain: 0.025, attack: 0.15, dest: dest });
      else if (theme.activity === 'city') playTone({ freq: regionalFreq(theme, 4, 1), time: t, dur: 0.18, type: 'square', gain: 0.012, attack: 0.005, dest: dest });
    }
  }
  function makeRegionalTrack(id) {
    const theme = regionalTheme(id);
    return {
      name: 'region:' + id, bpm: theme.bpm, steps: 32, loop: true, gain: 0.52,
      play: function (step, t, dest) { playRegional(step, t, dest, theme); }
    };
  }
  function playRegionalActivity(id, activity) {
    if (!ctx) return false;
    const theme = regionalTheme(id);
    if (activity) theme.activity = activity;
    const now = ct() + 0.035;
    for (let i = 0; i < 4; i++) regionalLead(theme, [0, 2, 4, 5][i], now + i * 0.16, 0.32, musicBus, 0.045);
    if (theme.activity === 'water' || theme.activity === 'reef') {
      playNoise({ time: now, dur: 0.65, gain: 0.035, type: 'bandpass', freq: 1200, to: 2400, q: 1.2, attack: 0.04, dest: musicBus });
    } else if (theme.activity === 'desert') {
      playNoise({ time: now, dur: 0.8, gain: 0.028, type: 'bandpass', freq: 600, to: 1400, q: 0.8, attack: 0.15, dest: musicBus });
    } else if (theme.activity === 'city') {
      drumDum(now, 0.09, musicBus); drumTek(now + 0.18, 0.04, musicBus);
    } else if (theme.activity === 'temple') {
      playBell(regionalFreq(theme, 0, 1), now, 0.8, 0.05, musicBus, 2.4);
    } else {
      oud(now, regionalFreq(theme, 0, 0), 0.7, 0.05, musicBus);
    }
    return true;
  }

  const TRACKS = {
    menu: { name: 'menu', bpm: 76, steps: 32, loop: true, gain: 0.9, play: playMenu },
    map: { name: 'map', bpm: 106, steps: 32, loop: true, gain: 0.62, play: playMap },
    rush: { name: 'rush', bpm: 128, steps: 32, loop: true, gain: 0.72, play: playRush },
    win: { name: 'win', bpm: 128, steps: 30, loop: false, gain: 1.0, tail: 1.8, play: playWin },
    lose: { name: 'lose', bpm: 96, steps: 16, loop: false, gain: 0.85, tail: 1.4, play: playLose },
    reward: { name: 'reward', bpm: 150, steps: 10, loop: false, gain: 0.8, tail: 0.5, play: playReward }
  };

  function startTimer() {
    if (timer != null) return;
    try { timer = setInterval(tick, LOOKAHEAD_MS); } catch (e) { timer = null; }
  }
  function stopTimer() {
    if (timer != null) {
      try { clearInterval(timer); } catch (e) { /* noop */ }
      timer = null;
    }
  }

  function finishVoice(v, atTime) {
    const t = Math.max(atTime, ct());
    rampParam(v.gain.gain, 0, t, 0.25);
    v.stopping = true;
    v.stopAt = t + 0.25;
  }

  /* the single lookahead scheduler */
  function tick() {
    if (!ctx) return;
    const now = ct();
    const horizon = now + SCHEDULE_AHEAD;
    for (let i = 0; i < voices.length; i++) {
      const v = voices[i];
      if (v.dead || v.stopping) continue;
      // after a stall (a backgrounded tab, a heavy frame) the clock may have
      // run far ahead of the schedule: jump to now instead of firing a burst
      // of late notes all at once — that burst is what sounded like jitter
      if (v.nextTime < now - 0.25) v.nextTime = now + 0.05;
      let guard = 0;
      while (v.nextTime < horizon && guard++ < MAX_CATCHUP * 8) {
        try { v.track.play(v.step, v.nextTime, v.gain); } catch (e) { /* never break the music */ }
        v.step++;
        v.nextTime += v.stepDur;
        if (!v.track.loop && v.step >= v.track.steps) {
          finishVoice(v, v.nextTime + (v.track.tail || 0));
          break;
        }
      }
    }
    for (let i = voices.length - 1; i >= 0; i--) {
      const v = voices[i];
      if (v.dead || (v.stopping && now >= v.stopAt + 0.2)) {
        disconnect(v.gain);
        voices.splice(i, 1);
      }
    }
    if (!voices.length) {
      stopTimer();
      currentTrack = null;
    }
  }

  function playMusic(name) {
    try {
      const track = TRACKS[name] || (String(name).indexOf('region:') === 0 ? makeRegionalTrack(String(name).slice(7)) : null);
      if (!track) return false;
      requestedTrack = name;
      if (!ctx) return false;
      if (currentTrack === name && voices.length) return true;

      const now = ct();

      // fade the old track out
      for (let i = 0; i < voices.length; i++) {
        const v = voices[i];
        if (v.stopping) continue;
        rampParam(v.gain.gain, 0, now, CROSSFADE);
        v.stopping = true;
        v.stopAt = now + CROSSFADE;
      }

      // bring the new track in
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(track.gain, now + CROSSFADE);
      g.connect(musicBus);
      voices.push({
        track: track,
        gain: g,
        step: 0,
        nextTime: now + 0.06,
        stepDur: 30 / track.bpm,
        stopping: false,
        stopAt: 0,
        dead: false
      });
      currentTrack = name;
      startTimer();
      return true;
    } catch (e) {
      return false;
    }
  }

  function stopMusic(fadeMs) {
    try {
      const fade = clamp(fadeMs == null ? 400 : fadeMs, 0, 10000) / 1000;
      requestedTrack = null;
      const now = ct();
      for (let i = 0; i < voices.length; i++) {
        const v = voices[i];
        rampParam(v.gain.gain, 0, now, fade || 0.01);
        v.stopping = true;
        v.stopAt = now + fade;
      }
      currentTrack = null;
      if (!voices.length) stopTimer();
    } catch (e) { /* noop */ }
  }

  /* amount = fraction of the music to REMOVE (0..1); ms = auto-restore delay */
  function applyDuck(amount, ms) {
    duckToken++;
    const token = duckToken;
    duckAmount = clamp01(amount);
    applyMusicGain();
    if (ms && ms > 0) {
      setTimeout(function () {
        if (token === duckToken) { duckAmount = 0; applyMusicGain(); }
      }, ms);
    }
    return function restore() {
      if (token === duckToken) { duckAmount = 0; applyMusicGain(); }
    };
  }

  function duckMusic(amount, ms) {
    try {
      applyDuck(amount == null ? 0.7 : amount, ms == null ? 900 : ms);
    } catch (e) { /* noop */ }
  }

  /* ───────────────────────────── sound effects ───────────────────────────── */

  /* how far the music ducks under each effect, and for how long: the big
     moments get out of the way of the music, small taps barely touch it */
  const SFX_DUCK = {
    correct: [0.22, 450],
    combo: [0.30, 500],
    wrong: [0.18, 320],
    drop: [0.14, 260],
    pick: [0.10, 200],
    coin: [0.18, 350],
    star: [0.50, 1000],
    levelup: [0.55, 1400],
    unlock: [0.50, 1100],
    crowd: [0.60, 1600],
    heartbeat: [0.25, 500]
  };

  function sfx(name, arg) {
    if (!ctx || !name) return;
    try {
      const d = SFX_DUCK[name];
      if (d) duckMusic(d[0], d[1]);   // keep the band under the effect
      const t = ct() + 0.002;
      switch (name) {
        case 'tap':
          playTone({ freq: 520, time: t, dur: 0.05, type: 'triangle', gain: 0.06, attack: 0.004, dest: sfxBus });
          playTone({ freq: 780, time: t + 0.015, dur: 0.04, type: 'sine', gain: 0.03, attack: 0.003, dest: sfxBus });
          break;

        case 'pick':
          playTone({ freq: 420, time: t, dur: 0.13, type: 'triangle', gain: 0.10, glideTo: 880, glideTime: 0.09, attack: 0.003, dest: sfxBus });
          playNoise({ time: t, dur: 0.035, gain: 0.035, type: 'highpass', freq: 2600, q: 0.8, attack: 0.001, dest: sfxBus });
          break;

        case 'drop':
          playTone({ freq: 200, time: t, dur: 0.20, type: 'sine', gain: 0.13, glideTo: 90, glideTime: 0.12, attack: 0.003, dest: sfxBus });
          playNoise({ time: t, dur: 0.10, gain: 0.045, type: 'lowpass', freq: 500, q: 0.7, attack: 0.002, dest: sfxBus });
          break;

        case 'correct': {
          // a short oud strum on the Hijaz triad — a tiny mazmour of "yes"
          const root = 587.33;                    // D5
          [0, 1, 4].forEach(function (iv, i) {
            oud(t + i * 0.045, root * Math.pow(2, iv / 12), 0.34, 0.075, sfxBus);
          });
          sagat(t + 0.14, 0.05, sfxBus);
          break;
        }

        case 'wrong':
          // a low dum and a flat second — the darbuka says "not there"
          drumDum(t, 0.16, sfxBus);
          playTone({ freq: 233.08, time: t, dur: 0.22, type: 'triangle', gain: 0.06, glideTo: 207.65, glideTime: 0.18, attack: 0.02, filter: { type: 'lowpass', freq: 800 }, dest: sfxBus });
          break;

        case 'combo': {
          const n = Math.max(1, Math.min(12, Number(arg) || 2));
          const base = 587.33 * Math.pow(2, (n - 1) / 12);   // rising through Hijaz
          oud(t, base, 0.14, 0.075, sfxBus);
          oud(t + 0.06, base * 1.414, 0.2, 0.065, sfxBus);   // the jins fifth
          sagat(t + 0.10, 0.045, sfxBus);
          break;
        }

        case 'levelup':
          [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) {
            playTone({ freq: f, time: t + i * 0.07, dur: 0.32, type: 'triangle', gain: 0.085, attack: 0.005, dest: sfxBus });
          });
          // the darbuka roll into the hit
          for (let i = 0; i < 4; i++) drumTek(t + i * 0.055, 0.05 + i * 0.02, sfxBus);
          drumDum(t + 0.24, 0.2, sfxBus);
          sagat(t + 0.24, 0.07, sfxBus);
          playNoise({ time: t + 0.28, dur: 0.35, gain: 0.035, type: 'highpass', freq: 4200, to: 8000, q: 0.6, attack: 0.02, dest: sfxBus });
          break;

        case 'coin':
          sagat(t, 0.075, sfxBus);
          playTone({ freq: 987.77, time: t + 0.01, dur: 0.06, type: 'triangle', gain: 0.06, attack: 0.002, dest: sfxBus });
          playTone({ freq: 1318.51, time: t + 0.055, dur: 0.20, type: 'triangle', gain: 0.06, attack: 0.002, dest: sfxBus });
          break;

        case 'star':
          sagat(t, 0.09, sfxBus);
          sagat(t + 0.07, 0.06, sfxBus);
          playBell(1318.51, t, 0.65, 0.10, sfxBus, 3.0);
          playTone({ freq: 2637, time: t, dur: 0.28, type: 'sine', gain: 0.028, attack: 0.003, dest: sfxBus });
          break;

        case 'unlock':
          playTone({ freq: 440, time: t, dur: 0.26, type: 'sine', gain: 0.075, glideTo: 880, glideTime: 0.22, attack: 0.01, dest: sfxBus });
          playTone({ freq: 1318.51, time: t + 0.18, dur: 0.36, type: 'triangle', gain: 0.06, attack: 0.005, dest: sfxBus });
          playNoise({ time: t + 0.05, dur: 0.42, gain: 0.030, type: 'highpass', freq: 2200, to: 6500, q: 0.6, attack: 0.05, dest: sfxBus });
          break;

        case 'tick':
          playNoise({ time: t, dur: 0.025, gain: 0.05, type: 'highpass', freq: 5200, q: 0.8, attack: 0.001, dest: sfxBus });
          playTone({ freq: 1600, time: t, dur: 0.03, type: 'sine', gain: 0.028, attack: 0.001, dest: sfxBus });
          break;

        case 'whoosh':
          playNoise({ time: t, dur: 0.48, gain: 0.075, type: 'bandpass', freq: 300, to: 3800, q: 1.1, attack: 0.06, dest: sfxBus });
          playNoise({ time: t + 0.20, dur: 0.28, gain: 0.045, type: 'bandpass', freq: 3600, to: 700, q: 1.2, attack: 0.03, dest: sfxBus });
          break;

        case 'heartbeat':
          playTone({ freq: 72, time: t, dur: 0.18, type: 'sine', gain: 0.16, glideTo: 46, glideTime: 0.13, attack: 0.01, dest: sfxBus });
          playTone({ freq: 64, time: t + 0.24, dur: 0.20, type: 'sine', gain: 0.11, glideTo: 40, glideTime: 0.14, attack: 0.012, dest: sfxBus });
          break;

        case 'crowd':
          playNoise({ time: t, dur: 1.15, gain: 0.075, type: 'bandpass', freq: 900, to: 1500, q: 0.7, attack: 0.28, dest: sfxBus });
          playNoise({ time: t + 0.06, dur: 0.9, gain: 0.045, type: 'bandpass', freq: 2400, to: 1200, q: 0.9, attack: 0.3, dest: sfxBus });
          for (let i = 0; i < 3; i++) {
            const f = 420 + rnd() * 380;
            playTone({
              freq: f, time: t + 0.05 + i * 0.16, dur: 0.34, type: 'sawtooth', gain: 0.018,
              glideTo: f * (1.25 + rnd() * 0.4), glideTime: 0.28,
              filter: { type: 'bandpass', freq: f * 2, q: 4 }, dest: sfxBus
            });
          }
          break;

        case 'page':
          playNoise({ time: t, dur: 0.20, gain: 0.055, type: 'highpass', freq: 2400, to: 5200, q: 0.6, attack: 0.008, dest: sfxBus });
          playNoise({ time: t + 0.07, dur: 0.12, gain: 0.030, type: 'highpass', freq: 3600, to: 2000, q: 0.6, attack: 0.006, dest: sfxBus });
          break;

        default:
          break;
      }
    } catch (e) { /* one broken effect must never break the game */ }
  }

  function stopAll() {
    try {
      stopMusic(250);
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        try { window.speechSynthesis.cancel(); } catch (e) { /* noop */ }
      }
      duckToken++;
      duckAmount = 0;
      applyMusicGain();
      if (ctx && sfxBus) {
        rampParam(sfxBus.gain, 0, ct(), 0.05);
        setTimeout(function () {
          if (ctx && sfxBus) rampParam(sfxBus.gain, sfxVol, ct(), 0.08);
        }, 140);
      }
    } catch (e) { /* noop */ }
  }

  /* ───────────────────────────── speech ───────────────────────────── */

  function normLang(lang) {
    const l = String(lang == null ? '' : lang).toLowerCase().replace('_', '-');
    if (!l || l.indexOf('ar') === 0) return 'ar-EG';
    if (l.indexOf('en') === 0) return 'en-US';
    return l;
  }
  function normVoiceLang(lang) {
    return String(lang == null ? '' : lang).toLowerCase().replace('_', '-');
  }
  function refreshVoices() {
    try {
      const synth = (typeof window !== 'undefined') ? window.speechSynthesis : null;
      if (synth && typeof synth.getVoices === 'function') {
        const list = synth.getVoices();
        if (list && list.length) {
          voiceList = list;
          voiceCache = {};   // re-pick: a better voice may have just loaded
        }
      }
    } catch (e) { /* noop */ }
  }
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    try {
      if (typeof window.speechSynthesis.addEventListener === 'function') {
        window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
      } else {
        window.speechSynthesis.onvoiceschanged = refreshVoices;
      }
    } catch (e) { /* noop */ }
    refreshVoices();
  }

  /* Voice scoring — the modern voice pick. Engines differ wildly: Chrome
     ships "Google …" voices, Edge has online "Natural"/"Neural" voices,
     Safari has "Premium"/"Enhanced" downloads. Score everything and keep
     the best, with a stable cache so the voice never changes mid-round. */
  function voiceScore(v, base, code) {
    let s = 0;
    const lang = normVoiceLang(v.lang || '');
    if (lang === code) s += 40;                 // exact locale: ar-EG beats ar-SA
    else if (lang.indexOf(base + '-') === 0) s += 24;
    else if (lang.indexOf(base) === 0) s += 8;
    const name = String(v.name || '').toLowerCase();
    // the modern neural voices first
    if (name.indexOf('natural') >= 0) s += 36;   // Edge online voices
    if (name.indexOf('neural') >= 0) s += 36;
    if (base === 'ar' && (name.indexOf('natural') >= 0 || name.indexOf('neural') >= 0)) s += 10; // the most natural Arabic first
    if (name.indexOf('premium') >= 0) s += 30;   // Safari downloads
    if (name.indexOf('enhanced') >= 0) s += 30;
    if (name.indexOf('siri') >= 0) s += 26;
    if (name.indexOf('google') >= 0) s += 24;
    if (name.indexOf('eloquence') >= 0) s -= 20;
    if (name.indexOf('compact') >= 0) s -= 18;   // macOS legacy fallback
    if (name.indexOf('espeak') >= 0) s -= 30;
    if (name.indexOf('novelty') >= 0) s -= 40;   // whisper/bells/fun voices
    if (name.indexOf('whisper') >= 0) s -= 40;
    if (name.indexOf('(fun)') >= 0) s -= 40;
    if (v.default) s += 4;
    if (v.localService) s += 3;                  // offline voices are dependable
    return s;
  }
  /* the gender of a voice, from the names Arabic TTS engines give their
     voices (Edge neural tokens like ar-EG-ShakirNeural, Windows names…) */
  const VOICE_MALE = ['shakir', 'hamed', 'naayf', 'hamdan', 'taisir', 'fahed', 'rami', 'jamal', 'moaz', 'laith', 'islem', 'salem', 'omar', 'majed', 'yasser', 'tarek', 'khaled', 'ahmed', 'mohamed', 'mohammed', 'said', 'hani', 'waleed', 'bilal', 'saad', 'nabil', 'fadi', 'ghassan', 'maher', 'mazen', 'ziad', 'adib', 'basil', 'tareq'];
  const VOICE_FEMALE = ['salma', 'hoda', 'zariyah', 'fatima', 'amina', 'layla', 'lana', 'mouna', 'amal', 'yamama', 'noor', 'noura', 'leila', 'aisha', 'maryam', 'hind', 'rania', 'yasmin', 'dalia', 'sahar', 'reem', 'sama', 'tala', 'lina', 'mariam', 'nour', 'heba', 'dina', 'mara', 'sara', 'salwa', 'basma'];
  function voiceGender(v) {
    const n = String(v.name || '').toLowerCase();
    // the neural token after the locale: ar-EG-ShakirNeural
    const m = n.match(/ar-[a-z]{2}-([a-z]+?)neural/);
    const token = m ? m[1] : n;
    for (let i = 0; i < VOICE_MALE.length; i++) {
      const w = VOICE_MALE[i];
      if (token.indexOf(w) >= 0 || n.indexOf(w) >= 0) return 'male';
    }
    for (let i = 0; i < VOICE_FEMALE.length; i++) {
      const w = VOICE_FEMALE[i];
      if (token.indexOf(w) >= 0 || n.indexOf(w) >= 0) return 'female';
    }
    return 'unknown';
  }
  function setArabicVoice(pref) {
    arabicVoicePref = (pref === 'male' || pref === 'female') ? pref : 'auto';
    voiceCache = {};   // re-pick under the new preference
  }
  function pickVoice(code) {
    if (!voiceList.length) refreshVoices();
    if (!voiceList.length) return null;
    const base = code.indexOf('ar') === 0 ? 'ar' : (code.indexOf('en') === 0 ? 'en' : code.split('-')[0]);
    const cacheKey = code + '|' + (base === 'ar' ? arabicVoicePref : '');
    if (voiceCache[cacheKey] && voiceList.indexOf(voiceCache[cacheKey]) >= 0) return voiceCache[cacheKey];
    let pool = voiceList;
    if (base === 'ar' && arabicVoicePref !== 'auto') {
      const matched = voiceList.filter(v => voiceGender(v) === arabicVoicePref);
      if (matched.length) pool = matched;   // respect the choice when such a voice exists
    }
    let best = null, bestScore = -1;
    for (let i = 0; i < pool.length; i++) {
      const s = voiceScore(pool[i], base, code);
      if (s > bestScore) { bestScore = s; best = pool[i]; }
    }
    if (best && bestScore > 0) voiceCache[cacheKey] = best;
    return best;
  }

  function speak(text, lang, opts) {
    try {
      if (!text) return false;
      const synth = (typeof window !== 'undefined') ? window.speechSynthesis : null;
      if (!synth || typeof synth.speak !== 'function') return false;
      const Utt = window.SpeechSynthesisUtterance || window.webkitSpeechSynthesisUtterance;
      if (!Utt) return false;

      const code = normLang(lang);
      const u = new Utt(text);
      u.lang = code;
      // Arabic voices rush the vowels: a touch slower than English
      let rate = (opts && opts.rate != null) ? opts.rate : 0.95;
      if (code.indexOf('ar') === 0) rate = Math.min(rate, 0.9);
      u.rate = clamp(rate, 0.1, 3);
      u.pitch = clamp(opts && opts.pitch != null ? opts.pitch : 1, 0, 2);
      u.volume = clamp(opts && opts.volume != null ? opts.volume : 1, 0, 1);

      const v = pickVoice(code);
      if (v) u.voice = v;

      if (!opts || opts.interrupt !== false) {
        try { synth.cancel(); } catch (e) { /* noop */ }
      }

      // duck the music while talking, restore it when the utterance ends
      const restore = applyDuck(0.7, 0);
      let done = false;
      let safety = null;
      const finish = function () {
        if (done) return;
        done = true;
        if (safety) { try { clearTimeout(safety); } catch (e) { /* noop */ } safety = null; }
        restore();
      };
      u.onend = finish;
      u.onerror = finish;
      safety = setTimeout(finish, 20000);
      synth.speak(u);
      return true;
    } catch (e) {
      return false;
    }
  }

  /* Narrator lines use the same voice picker and music ducking as place
     names, with a slightly more measured delivery for story scenes. */
  function narrate(text, lang, opts) {
    const options = Object.assign({ rate: 0.88, pitch: 0.98, interrupt: true }, opts || {});
    return speak(text, lang || 'en', options);
  }

  /* ───────────────────────────── public API ───────────────────────────── */

  MASRAUDIO = {
    ready: false,
    init: function () {
      return init();
    },
    unlock: function () {
      return init();
    },

    setMasterVolume: function (v) { setMasterVolume(v); },
    setMusicVolume: function (v) { setMusicVolume(v); },
    setSfxVolume: function (v) { setSfxVolume(v); },
    setMuted: function (on) { setMuted(on); },

    playMusic: function (name) { return playMusic(name); },
    playRegion: function (id) { return playMusic('region:' + id); },
    playActivity: function (id, activity) { return playRegionalActivity(id, activity); },
    narrate: function (text, lang, opts) { return narrate(text, lang, opts); },
    stopMusic: function (fadeMs) { stopMusic(fadeMs); },
    duckMusic: function (amount, ms) { duckMusic(amount, ms); },
    setArabicVoice: function (pref) { setArabicVoice(pref); },
    pickVoice: function (code) { return pickVoice(code); },
    voiceGender: function (v) { return voiceGender(v); },

    sfx: function (name, arg) { sfx(name, arg); },
    stopAll: function () { stopAll(); },

    speak: function (text, lang, opts) { return speak(text, lang, opts); },

    tracks: ['menu', 'map', 'rush', 'win', 'lose', 'reward'],
    regionalThemes: REGION_ORDER.slice(),
    effects: ['tap', 'pick', 'drop', 'correct', 'wrong', 'combo', 'levelup', 'coin', 'star', 'unlock', 'tick', 'whoosh', 'heartbeat', 'crowd', 'page']
  };

  /* `ready` stays false until init() has built the graph */
  setReady(false);

  window.MASRAUDIO = MASRAUDIO;
})();
