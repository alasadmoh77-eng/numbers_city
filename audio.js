/**
 * audio.js - Sound system: Web Speech API (TTS) + Web Audio API (SFX)
 *
 * Settings stored in localStorage key "numbersCity_audio":
 *   { sfx: bool, speech: bool }
 */
const AudioManager = (() => {
  const STORAGE_KEY = 'numbersCity_audio';

  // ---- State ----
  let synth = null;
  let voice = null;
  let audioCtx = null;
  let sfxEnabled = true;
  let speechEnabled = true;

  // ---- Init ----
  function init() {
    loadSettings();

    if (typeof window !== 'undefined' && window.speechSynthesis) {
      synth = window.speechSynthesis;
      loadArabicVoice();
    }

    // AudioContext lazy-init on first user gesture
  }

  function ensureAudioCtx() {
    if (!audioCtx) {
      try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        // Web Audio not supported
      }
    }
    // Resume if suspended (browser autoplay policy)
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  // ---- Settings ----
  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        sfxEnabled = s.sfx !== undefined ? s.sfx : true;
        speechEnabled = s.speech !== undefined ? s.speech : true;
      }
    } catch (e) { /* defaults */ }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ sfx: sfxEnabled, speech: speechEnabled }));
    } catch (e) { /* */ }
  }

  function setSfxEnabled(v) { sfxEnabled = v; saveSettings(); }
  function setSpeechEnabled(v) { speechEnabled = v; if (!v && synth) synth.cancel(); saveSettings(); }

  function isSfxEnabled() { return sfxEnabled; }
  function isSpeechEnabled() { return speechEnabled; }
  function isEnabled() { return sfxEnabled || speechEnabled; }

  function toggleAll() {
    const newState = !(sfxEnabled || speechEnabled);
    sfxEnabled = newState;
    speechEnabled = newState;
    if (!speechEnabled && synth) synth.cancel();
    saveSettings();
    return newState;
  }

  // ---- TTS (Web Speech API) ----
  function loadArabicVoice() {
    if (!synth) return;
    const voices = synth.getVoices();
    if (voices.length > 0) selectBestVoice(voices);
    synth.onvoiceschanged = () => selectBestVoice(synth.getVoices());
  }

  function selectBestVoice(voices) {
    const arabicVoices = voices.filter(v => v.lang.startsWith('ar'));
    if (arabicVoices.length === 0) return;

    // Try to find the most natural/neural ar-SA voice, then general ar, then fallback
    const best = arabicVoices.find(v => v.lang === 'ar-SA' && (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Premium') || v.name.includes('Neural')))
              || arabicVoices.find(v => v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Premium') || v.name.includes('Neural'))
              || arabicVoices.find(v => v.lang === 'ar-SA')
              || arabicVoices[0];

    voice = best;
  }

  function speak(text, options = {}) {
    if (!speechEnabled || !synth) return Promise.resolve();
    try { synth.cancel(); } catch (e) { /* */ }
    return new Promise((resolve) => {
      setTimeout(() => {
        try {
          const u = new SpeechSynthesisUtterance(text);
          u.lang = 'ar-SA';
          u.rate = options.rate || 0.82; // Slower rate so children can hear phonemes clearly
          u.pitch = options.pitch || 1.15; // Warm, slightly high friendly pitch
          u.volume = options.volume !== undefined ? options.volume : 1;
          if (voice) u.voice = voice;
          u.onend = () => resolve();
          u.onerror = () => resolve();
          synth.speak(u);
        } catch (e) { resolve(); }
      }, 50);
    });
  }

  // ---- Audio File Player with Fallback ----
  const PHRASE_FILES = {
    'مرحباً بك في مدينة الأرقام!': 'welcome',
    'اختر عالماً من العوالم': 'choose_world',
    'حان وقت الراحة الآن يا بطل! لقد لعبنا بما يكفي اليوم.': 'time_rest',
    'مبروك! لقد تعلمت الأرقام من واحد إلى عشرين!': 'congrats_all',
    'أحسنت! لقد أكملت عالم البداية 🌟': 'world1_complete',
    'رائع! لقد أكملت عالم الاكتشاف 🌿': 'world2_complete',
    'جميل! لقد أكملت عالم المغامرة 🌊': 'world3_complete',
    'بطل! لقد أكملت عالم الأبطال 🚀': 'world4_complete',
    'أنت بطل الأرقام من ١ إلى ٢٠ 👑': 'world5_complete'
  };

  function playAudioFile(filePath, options = {}) {
    if (!speechEnabled) return Promise.resolve();
    // Cancel any ongoing TTS to prevent overlap
    if (synth) { try { synth.cancel(); } catch (e) {} }

    return new Promise((resolve) => {
      const audio = new Audio(filePath);
      let resolved = false;

      const done = () => {
        if (resolved) return;
        resolved = true;
        resolve();
      };

      audio.onended = done;
      audio.onerror = done; // silent fail - no TTS fallback

      audio.play().catch(done);

      // Safety timeout (4 seconds)
      setTimeout(() => { if (!resolved) done(); }, 4000);
    });
  }

  function speakNumber(num) {
    const path = `assets/sounds/numbers/${num}.mp3`;
    return playAudioFile(path);
  }

  function speakPhrase(phrase) {
    const cleanKey = phrase.trim();
    
    // 1. Direct match in static phrases
    if (PHRASE_FILES[cleanKey]) {
      const filename = PHRASE_FILES[cleanKey];
      return playAudioFile(`assets/sounds/phrases/${filename}.mp3`);
    }

    // 2. Dynamic Level Intros: e.g., "تعرّف على الأرقام، عالم البداية"
    const modePattern = /^(تعرّف على الأرقام|عد الأشياء|توصيل الأرقام|ترتيب الأرقام|الرقم المفقود|تتبع الأرقام|فرقعة البالونات|الأرقام المخفية|إطعام الأرنب|تحدي العالم)، (عالم البداية|عالم الاكتشاف|عالم المغامرة|عالم الأبطال|عالم المراجعة)$/;
    const match = cleanKey.match(modePattern);
    if (match) {
      const modeNames = {
        'تعرّف على الأرقام': 'recognize',
        'عد الأشياء': 'count',
        'توصيل الأرقام': 'match',
        'ترتيب الأرقام': 'order',
        'الرقم المفقود': 'missing',
        'تتبع الأرقام': 'trace',
        'فرقعة البالونات': 'balloon',
        'الأرقام المخفية': 'hidden',
        'إطعام الأرنب': 'feed',
        'تحدي العالم': 'challenge'
      };
      const worldNames = {
        'عالم البداية': 'world1',
        'عالم الاكتشاف': 'world2',
        'عالم المغامرة': 'world3',
        'عالم الأبطال': 'world4',
        'عالم المراجعة': 'world5'
      };
      const modeKey = modeNames[match[1]];
      const worldKey = worldNames[match[2]];
      if (modeKey && worldKey) {
        return playAudioFile(`assets/sounds/phrases/mode_${modeKey}_${worldKey}.mp3`);
      }
    }

    // 3. Dynamic Balloon target phrase: "فرقع البالون الذي يحمل الرقم ..."
    if (cleanKey.startsWith('فرقع البالون الذي يحمل الرقم')) {
      const numName = cleanKey.replace('فرقع البالون الذي يحمل الرقم', '').trim();
      const names = ['واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر', 'عشرون'];
      const numId = names.indexOf(numName) + 1;
      if (numId > 0) {
        return playAudioFile(`assets/sounds/phrases/balloon_target_${numId}.mp3`);
      }
    }

    // 4. Dynamic Feed target phrase: "أنا جائع جداً، أطعمني ..."
    if (cleanKey.startsWith('أنا جائع جداً، أطعمني') || cleanKey.startsWith('أنا جائع جداً! هل يمكنك إطعامي')) {
      const names = ['واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر', 'عشرون'];
      const foundName = names.find(n => cleanKey.includes(n));
      if (foundName) {
        const numId = names.indexOf(foundName) + 1;
        return playAudioFile(`assets/sounds/phrases/feed_target_${numId}.mp3`);
      }
    }

    // No match - play nothing (no TTS fallback to prevent robot voice overlap)
    return Promise.resolve();
  }

  function speakEncouragement(isCorrect) {
    if (isCorrect) {
      const idx = Math.floor(Math.random() * 5) + 1; // 1 to 5
      return playAudioFile(`assets/sounds/encouragements/correct_${idx}.mp3`);
    } else {
      const idx = Math.floor(Math.random() * 3) + 1; // 1 to 3
      return playAudioFile(`assets/sounds/encouragements/wrong_${idx}.mp3`);
    }
  }

  function speakWithDelay(text, delayMs = 300) {
    return new Promise(r => setTimeout(async () => { await speakPhrase(text); r(); }, delayMs));
  }

  // ---- SFX (Web Audio API) ----
  function playTone(freq, duration, type = 'sine', vol = 0.3) {
    if (!sfxEnabled) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
  }

  function playSuccess() {
    if (!sfxEnabled) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523, 659, 784].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.12);
      gain.gain.setValueAtTime(0.25, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.25);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.3);
    });
  }

  function playWrong() {
    if (!sfxEnabled) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.linearRampToValueAtTime(200, now + 0.25);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.35);
  }

  function playClick() {
    playTone(800, 0.08, 'sine', 0.15);
  }

  function playReward() {
    if (!sfxEnabled) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.15);
      gain.gain.setValueAtTime(0.3, now + i * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.15 + 0.4);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now + i * 0.15);
      osc.stop(now + i * 0.15 + 0.45);
    });
  }

  const NOTE_FREQS = {
    1: 261.63, 2: 293.66, 3: 329.63, 4: 349.23, 5: 392.00,
    6: 440.00, 7: 493.88, 8: 523.25, 9: 587.33, 10: 659.25,
    11: 698.46, 12: 783.99, 13: 880.00, 14: 987.77, 15: 1046.50,
    16: 1174.66, 17: 1318.51, 18: 1396.91, 19: 1567.98, 20: 1760.00
  };

  function playPianoNote(num, inst = 'piano') {
    if (!sfxEnabled) return;
    const freq = NOTE_FREQS[num];
    if (!freq) return;

    const ctx = ensureAudioCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (inst === 'piano') {
      // Soft attack & smooth decay triangle wave
      osc.type = 'triangle';
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.05); // soft attack
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85); // smooth decay
      osc.frequency.setValueAtTime(freq, now);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.9);
      
      // Warm second harmonic
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, now);
      gain2.gain.setValueAtTime(0.001, now);
      gain2.gain.linearRampToValueAtTime(0.06, now + 0.05);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now);
      osc2.stop(now + 0.6);

    } else if (inst === 'xylophone') {
      // Bright, short sine wave
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3); // quick decay
      osc.frequency.setValueAtTime(freq, now);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.35);

      // Bright transient tone (3rd harmonic)
      const oscClick = ctx.createOscillator();
      const gainClick = ctx.createGain();
      oscClick.type = 'sine';
      oscClick.frequency.setValueAtTime(freq * 3, now);
      gainClick.gain.setValueAtTime(0.08, now);
      gainClick.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      oscClick.connect(gainClick);
      gainClick.connect(ctx.destination);
      oscClick.start(now);
      oscClick.stop(now + 0.06);

    } else if (inst === 'synth') {
      // Playful electronic square wave
      osc.type = 'square';
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      osc.frequency.setValueAtTime(freq, now);
      
      // Simple pitch vibrato
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 8; // 8 Hz vibrato
      lfoGain.gain.value = 10; // pitch shift depth
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      lfo.start(now);
      osc.start(now);
      
      lfo.stop(now + 1.0);
      osc.stop(now + 1.0);
    }
  }

  // ---- Children's Number Song (Web Audio API full song) ----
  /**
   * Plays a complete musical children's song for numbers 1-10 or 11-20.
   * @param {Function} onNumber  - called with num at the right musical beat
   * @param {Function} onComplete - called when song ends
   * @param {number} startNum - 1 for range 1-10, 11 for range 11-20
   * @returns {number[]} array of setTimeout IDs (cancel with clearTimeout to stop)
   */
  function playNumberSong(onNumber, onComplete, startNum = 1) { const ctx = ensureAudioCtx();
    if (!ctx) { if (onComplete) onComplete(); return []; }

    const BPM  = 108;
    const B    = 60 / BPM;           // seconds per beat ≈ 0.556s
    const T0   = ctx.currentTime + 0.15; // start offset to avoid glitches
    const ids  = [];

    // ── Melody note (triangle wave – warm & bright) ──
    function mel(freq, beat, beats, vol = 0.26) {
      const t = T0 + beat * B;
      const d = beats * B;
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(vol,   t + 0.015);
      gain.gain.setValueAtTime(vol, Math.max(t + 0.016, t + d - 0.05));
      gain.gain.exponentialRampToValueAtTime(0.001, t + d + 0.01);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(t); osc.stop(t + d + 0.06);
    }

    // ── Bass note (sine wave – deep) ──
    function bass(freq, beat, beats, vol = 0.17) {
      const t = T0 + beat * B;
      const d = beats * B;
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + d);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(t); osc.stop(t + d + 0.05);
    }

    // ── Bell / sparkle (short sine – shiny) ──
    function bell(freq, beat, vol = 0.18) {
      const t = T0 + beat * B;
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.42);
    }

    // ── Hi-hat (white noise + high-pass) ──
    function hat(beat, vol = 0.055) {
      const t    = T0 + beat * B;
      const size = Math.floor(ctx.sampleRate * 0.042);
      const buf  = ctx.createBuffer(1, size, ctx.sampleRate);
      const d    = buf.getChannelData(0);
      for (let i = 0; i < size; i++) d[i] = Math.random() * 2 - 1;
      const src  = ctx.createBufferSource(); src.buffer = buf;
      const hpf  = ctx.createBiquadFilter();
      hpf.type = 'highpass'; hpf.frequency.value = 7500;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.042);
      src.connect(hpf); hpf.connect(g); g.connect(ctx.destination);
      src.start(t);
    }

    // ── Kick drum (pitched sine drop) ──
    function kick(beat, vol = 0.28) {
      const t   = T0 + beat * B;
      const osc = ctx.createOscillator();
      const g   = ctx.createGain();
      osc.type  = 'sine';
      osc.frequency.setValueAtTime(155, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.18);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.3);
    }

    // ── Snare (noise + medium-pass) ──
    function snare(beat, vol = 0.12) {
      const t    = T0 + beat * B;
      const size = Math.floor(ctx.sampleRate * 0.08);
      const buf  = ctx.createBuffer(1, size, ctx.sampleRate);
      const d    = buf.getChannelData(0);
      for (let i = 0; i < size; i++) d[i] = Math.random() * 2 - 1;
      const src  = ctx.createBufferSource(); src.buffer = buf;
      const bpf  = ctx.createBiquadFilter();
      bpf.type = 'bandpass'; bpf.frequency.value = 800; bpf.Q.value = 0.5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      src.connect(bpf); bpf.connect(g); g.connect(ctx.destination);
      src.start(t);
    }

    // ── Frequencies ──
    const N = {
      C3:130.81, F3:174.61, G3:196.00, A3:220.00,
      C4:261.63, D4:293.66, E4:329.63, G4:392.00,
      C5:523.25, D5:587.33, E5:659.25, F5:698.46,
      G5:783.99, A5:880.00, B5:987.77,
      C6:1046.50, D6:1174.66, E6:1318.51
    };

    // ══════════════════════════════════════════
    //  INTRO  (beats 0–3): fanfare arpeggio
    // ══════════════════════════════════════════
    mel(N.C5, 0,    0.5, 0.30); mel(N.E5, 0.5,  0.5, 0.28);
    mel(N.G5, 1,    0.5, 0.28); mel(N.C6, 1.5,  0.5, 0.32);
    mel(N.G5, 2,    0.5, 0.26); mel(N.E5, 2.5,  0.5, 0.26);
    mel(N.D5, 3,    0.5, 0.24); mel(N.C5, 3.5,  0.5, 0.26);
    bass(N.C3, 0, 2, 0.22); bass(N.G3, 2, 2, 0.20);
    bell(N.C6, 0, 0.22); bell(N.G5, 2, 0.16);
    kick(0); hat(0.5); hat(1); snare(1.5);
    kick(2); hat(2.5); hat(3); snare(3.5);

    // ══════════════════════════════════════════
    //  NUMBERS  (beats 4–23, 2 beats each)
    // ══════════════════════════════════════════
    // Melody data for numbers 1-10 (ascending then descending arc)
    const nums1to10 = [
      { b: N.C3, m: [[N.C5,0,0.5],[N.E5,0.5,0.5],[N.G5,1,0.8]], v: 1.2 },        // 1
      { b: N.G3, m: [[N.D5,0,0.5],[N.F5,0.5,0.5],[N.A5,1,0.8]], v: 1.2 },        // 2
      { b: N.C3, m: [[N.E5,0,0.5],[N.G5,0.5,0.5],[N.C6,1,0.8]], v: 1.2 },        // 3
      { b: N.F3, m: [[N.F5,0,0.5],[N.A5,0.5,0.5],[N.C6,1,0.8]], v: 1.2 },        // 4
      { b: N.G3, m: [[N.G5,0,0.5],[N.B5,0.5,0.5],[N.D6,1,0.8]], v: 1.2 },        // 5 – climax
      { b: N.A3, m: [[N.A5,0,0.5],[N.G5,0.5,0.5],[N.E5,1,0.8]], v: 1.2 },        // 6 – descend
      { b: N.G3, m: [[N.G5,0,0.5],[N.F5,0.5,0.5],[N.D5,1,0.8]], v: 1.2 },        // 7
      { b: N.F3, m: [[N.F5,0,0.5],[N.E5,0.5,0.5],[N.C5,1,0.8]], v: 1.2 },        // 8
      { b: N.G3, m: [[N.E5,0,0.5],[N.D5,0.5,0.5],[N.B5,1,0.8]], v: 1.2 },        // 9
      { b: N.C3, m: [[N.C5,0,0.25],[N.E5,0.25,0.25],[N.G5,0.5,0.25],[N.C6,0.75,1.05]], v: 1.5 }, // 10
    ];

    // Melody data for numbers 11-20 (richer, slightly different feel)
    const nums11to20 = [
      { b: N.C3, m: [[N.E5,0,0.5],[N.G5,0.5,0.5],[N.C6,1,0.8]], v: 1.2 },        // 11
      { b: N.G3, m: [[N.G5,0,0.5],[N.A5,0.5,0.5],[N.D6,1,0.8]], v: 1.2 },        // 12
      { b: N.C3, m: [[N.A5,0,0.5],[N.C6,0.5,0.5],[N.E6,1,0.8]], v: 1.2 },        // 13
      { b: N.F3, m: [[N.C6,0,0.5],[N.B5,0.5,0.5],[N.G5,1,0.8]], v: 1.2 },        // 14
      { b: N.G3, m: [[N.D6,0,0.5],[N.C6,0.5,0.5],[N.A5,1,0.8]], v: 1.2 },        // 15 – peak
      { b: N.A3, m: [[N.C6,0,0.5],[N.A5,0.5,0.5],[N.G5,1,0.8]], v: 1.2 },        // 16 – descend
      { b: N.G3, m: [[N.A5,0,0.5],[N.G5,0.5,0.5],[N.E5,1,0.8]], v: 1.2 },        // 17
      { b: N.F3, m: [[N.G5,0,0.5],[N.F5,0.5,0.5],[N.D5,1,0.8]], v: 1.2 },        // 18
      { b: N.G3, m: [[N.F5,0,0.5],[N.E5,0.5,0.5],[N.C5,1,0.8]], v: 1.2 },        // 19
      { b: N.C3, m: [[N.E5,0,0.25],[N.G5,0.25,0.25],[N.C6,0.5,0.25],[N.E6,0.75,1.05]], v: 1.5 }, // 20
    ];

    const nums = startNum === 11 ? nums11to20 : nums1to10;

    nums.forEach(({ b, m, v }, i) => {
      const sb  = 4 + i * 2;
      const vol = i === 4 ? 0.33 : i === 9 ? 0.35 : 0.26;

      // Bass root
      bass(b, sb, 2);

      // Melody phrase
      m.forEach(([freq, rel, dur]) => mel(freq, sb + rel, dur, vol));

      // Bell accent on beat 1 of each number
      bell(m[0][0], sb, 0.13);

      // Rhythm
      kick(sb); hat(sb + 0.5); snare(sb + 1); hat(sb + 1.5);

      // Voice callback – fires at voice beat so it "answers" melody
      const numToSpeak = startNum + i;
      const delayMs = Math.max(0, (T0 - ctx.currentTime + (sb + v) * B) * 1000);
      ids.push(setTimeout(() => { if (onNumber) onNumber(numToSpeak); }, delayMs));
    });

    // ══════════════════════════════════════════
    //  OUTRO  (beats 24–27): triumphant close
    // ══════════════════════════════════════════
    const ot = 24;
    mel(N.G5, ot,      0.5, 0.30); mel(N.E5, ot+0.5, 0.5, 0.28);
    mel(N.D5, ot+1,    0.5, 0.26); mel(N.C5, ot+1.5, 0.5, 0.26);
    mel(N.C5, ot+2,    2,   0.35); // long hold
    bass(N.C3, ot, 2, 0.22); bass(N.G3, ot+2, 1, 0.18); bass(N.C3, ot+3, 1, 0.22);
    bell(N.C6, ot, 0.24); bell(N.G5, ot+1, 0.18); bell(N.C5, ot+2, 0.26);
    kick(ot); snare(ot+1); kick(ot+2); snare(ot+3);

    // Complete callback
    const totalMs = Math.max(0, (T0 - ctx.currentTime + (ot + 4) * B) * 1000);
    ids.push(setTimeout(() => { if (onComplete) onComplete(); }, totalMs));

    return ids; // caller can clearTimeout(id) to stop
  }

  // ---- Init on load ----
  init();

  return {
    init, ensureAudioCtx,
    speak, speakNumber, speakPhrase, speakEncouragement, speakWithDelay,
    playSuccess, playWrong, playClick, playReward, playPianoNote, playNumberSong,
    setSfxEnabled, setSpeechEnabled, toggleAll,
    isSfxEnabled, isSpeechEnabled, isEnabled,
    get sfxEnabled() { return sfxEnabled; },
    get speechEnabled() { return speechEnabled; }
  };
})();
