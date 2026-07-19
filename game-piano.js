/**
 * game-piano.js - Educational Numbers Piano
 * 
 * Includes tabs split (1-10 vs 11-20), selected number display card,
 * object quantity counting layout, instrument selectors, and autoplay melody.
 */
const GamePiano = (() => {
  let activeInstrument = 'piano';
  let activeTabRange = '1-10'; // '1-10' or '11-20'
  let isMelodyPlaying = false;
  let songTimeoutIds = []; // holds IDs returned by playNumberSong for cancellation

  // The 20 numbers dataset
  const NUMBERS_DATA = {
    1: { value: 1, digit: '١', name: 'وَاحِد', plainName: 'واحد', color: '#EF5350', object: '⭐' },
    2: { value: 2, digit: '٢', name: 'اِثْنَان', plainName: 'اثنان', color: '#FF7043', object: '🍎' },
    3: { value: 3, digit: '٣', name: 'ثَلَاثَة', plainName: 'ثلاثة', color: '#FFCA28', object: '🍌' },
    4: { value: 4, digit: '٤', name: 'أَرْبَعَة', plainName: 'أربعة', color: '#66BB6A', object: '🍓' },
    5: { value: 5, digit: '٥', name: 'خَمْسَة', plainName: 'خمسة', color: '#42A5F5', object: '🍒' },
    6: { value: 6, digit: '٦', name: 'سِتَّة', plainName: 'ستة', color: '#AB47BC', object: '🍊' },
    7: { value: 7, digit: '٧', name: 'سَبْعَة', plainName: 'سبعة', color: '#EC407A', object: '🌸' },
    8: { value: 8, digit: '٨', name: 'ثَمَانِيَة', plainName: 'ثمانية', color: '#00ACC1', object: '🎈' },
    9: { value: 9, digit: '٩', name: 'تِسْعَة', plainName: 'تسعة', color: '#26A69A', object: '🧸' },
    10: { value: 10, digit: '١٠', name: 'عَشَرَة', plainName: 'عشرة', color: '#FFB300', object: '⭐' },
    11: { value: 11, digit: '١١', name: 'أَحَدَ عَشَر', plainName: 'أحد عشر', color: '#E57373', object: '⭐' },
    12: { value: 12, digit: '١٢', name: 'اِثْنَا عَشَر', plainName: 'اثنا عشر', color: '#FF8A65', object: '🍎' },
    13: { value: 13, digit: '١٣', name: 'ثَلَاثَةَ عَشَر', plainName: 'ثلاثة عشر', color: '#FDD835', object: '🍌' },
    14: { value: 14, digit: '١٤', name: 'أَرْبَعَةَ عَشَر', plainName: 'أربعة عشر', color: '#81C784', object: '🍓' },
    15: { value: 15, digit: '١٥', name: 'خَمْسَةَ عَشَر', plainName: 'خمسة عشر', color: '#64B5F6', object: '🍒' },
    16: { value: 16, digit: '١٦', name: 'سِتَّةَ عَشَر', plainName: 'ستة عشر', color: '#BA68C8', object: '🍊' },
    17: { value: 17, digit: '١٧', name: 'سَبْعَةَ عَشَر', plainName: 'سبعة عشر', color: '#F06292', object: '🌸' },
    18: { value: 18, digit: '١٨', name: 'ثَمَانِيَةَ عَشَر', plainName: 'ثمانية عشر', color: '#4DD0E1', object: '🎈' },
    19: { value: 19, digit: '١٩', name: 'تِسْعَةَ عَشَر', plainName: 'تسعة عشر', color: '#4DB6AC', object: '🧸' },
    20: { value: 20, digit: '٢٠', name: 'عِشْرُونَ', plainName: 'عشرون', color: '#FFD54F', object: '⭐' }
  };

  // ---------- INITIALIZATION ----------
  function init() {
    isMelodyPlaying = false;
    // Cancel any running song
    songTimeoutIds.forEach(id => clearTimeout(id));
    songTimeoutIds = [];

    // Set defaults
    activeTabRange = '1-10';

    setupInstrumentSelectors();
    setupMelodyControls();
    setupTabs();
    setupBackNavigation();

    // Reset display card state
    resetDisplayCard();

    // Render keys
    renderNumberPiano();
  }

  // ---------- INSTRUMENTS ----------
  function setupInstrumentSelectors() {
    const btns = document.querySelectorAll('.piano-inst-btn[data-inst]');
    btns.forEach(btn => {
      btn.onclick = (e) => {
        if (isMelodyPlaying) return; // Disable changes during melody playback
        
        btns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeInstrument = btn.dataset.inst || 'piano';
        AudioManager.playClick();
        
        // Voice response
        let phrase = 'تم اختيار آلة البيانو';
        if (activeInstrument === 'xylophone') phrase = 'تم اختيار آلة الإكسيلوفون';
        if (activeInstrument === 'synth') phrase = 'تم اختيار آلة السينث الإلكتروني';
        
        AudioManager.speakPhrase(phrase);
      };
    });
  }

  // ---------- TABS (1-10 vs 11-20) ----------
  function setupTabs() {
    const tabBtns = document.querySelectorAll('.piano-tab-btn');
    tabBtns.forEach(btn => {
      btn.onclick = (e) => {
        if (isMelodyPlaying) return; // Prevent switching during melody

        tabBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeTabRange = btn.dataset.range || '1-10';
        AudioManager.playClick();

        // Rerender keys
        renderNumberPiano();
      };
    });
  }

  // ---------- MELODY CONTROLS ----------
  function setupMelodyControls() {
    const playBtn = document.getElementById('btn-piano-play');
    const stopBtn = document.getElementById('btn-piano-stop');

    if (playBtn) {
      playBtn.onclick = (e) => {
        e.stopPropagation();
        AudioManager.ensureAudioCtx();

        if (isMelodyPlaying) return;
        playNumbersMelody();
      };
    }

    if (stopBtn) {
      stopBtn.onclick = (e) => {
        e.stopPropagation();
        stopNumbersMelody(true);
      };
    }
  }

  // ---------- BACK BUTTON NAVIGATION ----------
  function setupBackNavigation() {
    const backBtn = document.querySelector('#screen-piano .btn-back');
    if (backBtn) {
      backBtn.onclick = (e) => {
        e.stopPropagation();
        
        // Stop audio & timers immediately
        stopNumbersMelody(false);

        // Return home
        UI.clearStack();
        UI.showScreen('screen-home', false);
      };
    }
  }

  // ---------- RESET DISPLAY ----------
  function resetDisplayCard() {
    const placeholder = document.getElementById('piano-display-placeholder');
    const content = document.getElementById('piano-display-content');
    
    if (placeholder) placeholder.classList.remove('hidden');
    if (content) content.classList.add('hidden');
  }

  // ---------- RENDER PIANO KEYS ----------
  function renderNumberPiano() {
    const container = document.getElementById('piano-keys-container');
    if (!container) return;

    container.innerHTML = '';

    const startIdx = activeTabRange === '1-10' ? 1 : 11;
    const endIdx = activeTabRange === '1-10' ? 10 : 20;

    for (let i = startIdx; i <= endIdx; i++) {
      const data = NUMBERS_DATA[i];
      if (!data) continue;

      const key = document.createElement('div');
      key.className = 'piano-key';
      key.dataset.number = i;
      key.style.backgroundColor = data.color;

      key.innerHTML = `
        <span class="piano-key-digit">${data.digit}</span>
        <span class="piano-key-emoji">${data.object}</span>
        <span class="piano-key-label">${data.name}</span>
      `;

      const handlePress = (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (isMelodyPlaying) return;

        // Ensure browser audio is unblocked
        AudioManager.ensureAudioCtx();

        selectPianoNumber(i);
      };

      key.addEventListener('mousedown', handlePress);
      key.addEventListener('touchstart', handlePress, { passive: false });

      container.appendChild(key);
    }
  }

  // ---------- SELECT PIANO NUMBER ----------
  function selectPianoNumber(num) {
    const data = NUMBERS_DATA[num];
    if (!data) return;

    // 1. Highlight key
    highlightPianoKey(num);
    setTimeout(() => {
      clearPianoHighlights();
    }, 200);

    // 2. Play note tone
    playPianoNote(num);

    // 3. Render visual display information
    renderSelectedNumberInfo(num);

    // 4. Render stars/fruits quantity
    renderQuantityObjects(num);

    // 5. Play the number's voice MP3 directly
    if (AudioManager.speechEnabled) {
      AudioManager.speakNumber(num);
    }
  }

  // ---------- PLAY NOTE TONE ----------
  function playPianoNote(num) {
    AudioManager.playPianoNote(num, activeInstrument);
  }

  // ---------- RENDER SELECTED NUMBER DETAILS ----------
  function renderSelectedNumberInfo(num) {
    const placeholder = document.getElementById('piano-display-placeholder');
    const content = document.getElementById('piano-display-content');
    
    if (placeholder) placeholder.classList.add('hidden');
    if (content) content.classList.remove('hidden');

    const data = NUMBERS_DATA[num];
    if (!data) return;

    const digitEl = document.getElementById('piano-display-digit');
    const nameEl = document.getElementById('piano-display-name');
    const messageEl = document.getElementById('piano-display-message');

    if (digitEl) {
      digitEl.textContent = data.digit;
      digitEl.style.color = data.color;
    }
    if (nameEl) nameEl.textContent = data.name;
    if (messageEl) messageEl.textContent = `رائع! هذا هو الرقم ${data.name} 🌟`;
  }

  // ---------- RENDER QUANTITY OBJECTS ----------
  function renderQuantityObjects(num) {
    const objectsArea = document.getElementById('piano-display-objects');
    if (!objectsArea) return;

    objectsArea.innerHTML = '';

    const data = NUMBERS_DATA[num];
    if (!data) return;

    // Draw objects
    for (let i = 1; i <= num; i++) {
      const item = document.createElement('span');
      item.className = 'piano-object-item';
      item.textContent = data.object;

      // Add a slight stagger delay to bounce
      item.style.animationDelay = `${(i - 1) * 0.05}s`;

      objectsArea.appendChild(item);
    }
  }

  // ---------- PLAY SEQUENCE MELODY (1 TO 10) ----------
  function playNumbersMelody() {
    isMelodyPlaying = true;

    // Disable play button
    const playBtn = document.getElementById('btn-piano-play');
    if (playBtn) {
      playBtn.disabled = true;
      playBtn.textContent = 'اللحن قيد التشغيل';
      playBtn.style.opacity = '0.6';
    }


    // Run the full musical song for the active range
    AudioManager.ensureAudioCtx();
    const startNum = activeTabRange === '11-20' ? 11 : 1;
    songTimeoutIds = AudioManager.playNumberSong(
      // onNumber: called at the right beat for each number in the range
      (num) => {
        if (!isMelodyPlaying) return;
        highlightPianoKey(num);
        AudioManager.speakNumber(num);
        renderSelectedNumberInfo(num);
        renderQuantityObjects(num);
        setTimeout(() => clearPianoHighlights(), 600);
      },
      // onComplete: song has finished
      () => {
        stopNumbersMelody(false);
      },
      startNum  // 1 for 1-10, 11 for 11-20
    );
  }

  // ---------- STOP MELODY ----------
  function stopNumbersMelody(userTriggered = false) {
    isMelodyPlaying = false;

    // Cancel all pending song timeouts
    songTimeoutIds.forEach(id => clearTimeout(id));
    songTimeoutIds = [];

    // Remove highlights
    clearPianoHighlights();

    // Enable play button
    const playBtn = document.getElementById('btn-piano-play');
    if (playBtn) {
      playBtn.disabled = false;
      playBtn.textContent = '🎵 تشغيل لحن الأرقام';
      playBtn.style.opacity = '1';
    }

    // Update display card message
    const messageEl = document.getElementById('piano-display-message');
    if (messageEl) {
      messageEl.textContent = userTriggered ? 'تم إيقاف اللحن ⏹️' : 'انتهى اللحن! أحسنت 🎉';
    }
  }

  // ---------- HIGHLIGHT KEY ----------
  function highlightPianoKey(num) {
    clearPianoHighlights();
    const key = document.querySelector(`.piano-key[data-number="${num}"]`);
    if (key) {
      key.classList.add('active');
      
      // Spawn animated flying music note particle
      spawnMusicNote(key);
    }
  }

  function clearPianoHighlights() {
    document.querySelectorAll('.piano-key').forEach(k => k.classList.remove('active'));
  }

  // ---------- FLYING NOTES SPARKLES ----------
  function spawnMusicNote(keyEl) {
    const screen = document.getElementById('screen-piano');
    if (!screen) return;

    const note = document.createElement('span');
    note.className = 'piano-flying-note';
    note.textContent = ['🎵', '🎶', '♩', '♪'][Math.floor(Math.random() * 4)];
    
    const rect = keyEl.getBoundingClientRect();
    const screenRect = screen.getBoundingClientRect();
    
    const x = rect.left - screenRect.left + (rect.width / 2) - 12;
    const y = rect.top - screenRect.top - 15;

    note.style.left = `${x}px`;
    note.style.top = `${y}px`;

    screen.appendChild(note);

    setTimeout(() => {
      note.remove();
    }, 1200);
  }

  return {
    init,
    renderNumberPiano,
    selectPianoNumber,
    playPianoNote,
    renderSelectedNumberInfo,
    renderQuantityObjects,
    playNumbersMelody,
    stopNumbersMelody,
    highlightPianoKey,
    clearPianoHighlights,
    get activeInstrument() { return activeInstrument; },
    get activeTabRange() { return activeTabRange; },
    get isMelodyPlaying() { return isMelodyPlaying; }
  };
})();
