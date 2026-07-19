/**
 * game-hidden.js - Hidden Numbers Mode (البحث عن الأرقام المخفية)
 * 
 * 5 questions per round:
 *  - Renders a themed landscape (Room, Garden, Ocean, Space, Celebration) based on the world.
 *  - Hides the target number + 2 decoy numbers as semi-transparent digits in the scenery.
 *  - Mascot prompts child: "ابحث عن الرقم سبعة المخفي!"
 *  - Finding correct number reveals it in full scale and color, plays rewards, and advances.
 */
const GameHidden = (() => {
  const area = () => document.getElementById('game-area');
  const TOTAL_QUESTIONS = 5;

  // Colors that blend well into different backgrounds
  const TEXT_COLORS = [
    '#5D4037', '#455A64', '#00796B', '#E65100', '#303F9F', '#388E3C', '#C2185B'
  ];

  // Predefined coordinates to prevent overlapping
  // Normalized as percentage positions
  const POSITIONS = [
    { x: 15, y: 22 }, { x: 48, y: 18 }, { x: 78, y: 25 },
    { x: 20, y: 52 }, { x: 50, y: 45 }, { x: 80, y: 48 },
    { x: 30, y: 76 }, { x: 68, y: 78 }, { x: 12, y: 74 }
  ];

  // Scenery items by theme
  const THEME_DECOR = {
    1: { // Playroom
      cls: 'hidden-theme-room',
      bgDecor: ['🧸', '🧱', '🚂', '🎨', '📦', '⚽', '🚗', '🦄'],
      prompt: 'ابحث عن الرقم المخفي في غرفة الألعاب!'
    },
    2: { // Garden
      cls: 'hidden-theme-garden',
      bgDecor: ['🌸', '🌿', '🌳', '🦋', '🐌', '🍀', '🌻', '🐞'],
      prompt: 'ابحث عن الرقم المخفي في الحديقة!'
    },
    3: { // Ocean
      cls: 'hidden-theme-ocean',
      bgDecor: ['🐟', '🐙', '🐚', '🦀', '🌊', '🐳', '🐬', '🏝️'],
      prompt: 'ابحث عن الرقم المخفي في أعماق البحار!'
    },
    4: { // Space
      cls: 'hidden-theme-space',
      bgDecor: ['🚀', '🪐', '🌙', '☄️', '🛸', '🛰️', '⭐', '👽'],
      prompt: 'ابحث عن الرقم المخفي بين الكواكب والنجوم!'
    },
    5: { // Celebration
      cls: 'hidden-theme-celebration',
      bgDecor: ['🎉', '🎁', '🎈', '🍰', '👑', '🥳', '🍬', '🌟'],
      prompt: 'ابحث عن الرقم المخفي في حفلة الأرقام!'
    }
  };

  let levelDef = null;
  let numbersInRange = [];
  let currentQ = 0;
  let score = 0;
  let firstTryCount = 0;
  
  let targetNumber = null;
  let isAnswered = false;

  // ---------- START ----------
  function start(level) {
    if (!area()) return;
    levelDef = level;
    numbersInRange = Levels.getNumbersInRange(level.numRange[0], level.numRange[1]);
    
    currentQ = 0;
    score = 0;
    firstTryCount = 0;
    
    setupGameField();
    startQuestion();
  }

  // ---------- SETUP FIELD ----------
  function setupGameField() {
    const a = area();
    if (!a) return;

    a.innerHTML = `
      <div class="count-progress-wrap">
        <span class="count-progress-label" id="hidden-q-label">السؤال ١ من ٥</span>
        <div class="progress-bar">
          <div class="progress-bar-fill" id="hidden-bar" style="width:20%"></div>
        </div>
        <span class="count-score" id="hidden-score-label">⭐ ٠ / ٠</span>
      </div>

      <div class="hidden-game-container" id="hidden-board-container">
        <!-- Play field where items are rendered -->
        <div class="hidden-play-field" id="hidden-play-field"></div>
      </div>

      <div class="count-mascot-msg">
        <span class="count-mascot-avatar">🔍</span>
        <span class="count-mascot-text" id="hidden-mascot-bubble">ابحث بتركيز! الأرقام تختبئ جيداً.</span>
      </div>
    `;
  }

  // ---------- START QUESTION ----------
  function startQuestion() {
    isAnswered = false;

    // Pick random target number
    const idx = Math.floor(Math.random() * numbersInRange.length);
    targetNumber = numbersInRange[idx];

    // Pick 2 decoy numbers (different from target)
    const decoys = [];
    const pool = numbersInRange.filter(n => n.id !== targetNumber.id);
    while (decoys.length < 2 && pool.length > 0) {
      const dIdx = Math.floor(Math.random() * pool.length);
      decoys.push(pool.splice(dIdx, 1)[0]);
    }
    // If pool empty (e.g. range only 1 number), fallback to any numbers from 1..20
    while (decoys.length < 2) {
      const fallbackId = Math.floor(Math.random() * 20) + 1;
      if (fallbackId !== targetNumber.id && !decoys.some(d => d.id === fallbackId)) {
        decoys.push(Levels.getNumberData(fallbackId));
      }
    }

    // Render themed scenery and place numbers
    renderSceneryAndNumbers(decoys);

    // Update progress details
    const qLabel = document.getElementById('hidden-q-label');
    const scoreLabel = document.getElementById('hidden-score-label');
    const bar = document.getElementById('hidden-bar');
    const bubble = document.getElementById('hidden-mascot-bubble');

    if (qLabel) qLabel.textContent = `السؤال ${UI.toArabicDigits(currentQ + 1)} من ٥`;
    if (scoreLabel) scoreLabel.textContent = `⭐ ${UI.toArabicDigits(score)} / ${UI.toArabicDigits(currentQ)}`;
    if (bar) bar.style.width = `${((currentQ + 1) / TOTAL_QUESTIONS) * 100}%`;
    
    if (bubble) {
      bubble.textContent = `ابحث عن الرقم المكتوب كـ "${targetNumber.name}" (${targetNumber.digit})! 🔍`;
    }

    // TTS prompt
    AudioManager.speakPhrase(`ابحث عن الرقم ${targetNumber.name} المخفي`);

    targetNumber.firstTry = true;
  }

  // ---------- RENDER SCENERY ----------
  function renderSceneryAndNumbers(decoys) {
    const playField = document.getElementById('hidden-play-field');
    const boardContainer = document.getElementById('hidden-board-container');
    if (!playField || !boardContainer) return;

    // Get theme properties
    const worldId = levelDef ? levelDef.worldId : 1;
    const theme = THEME_DECOR[worldId] || THEME_DECOR[1];

    // Apply theme container class
    boardContainer.className = 'hidden-game-container';
    boardContainer.classList.add(theme.cls);

    // Clear board
    playField.innerHTML = '';

    // 1. Render decorative scenery elements (8 elements)
    const positionsPool = [...POSITIONS];
    
    // Shuffle positions
    positionsPool.sort(() => Math.random() - 0.5);

    // Render scenery items in 5 of these positions
    for (let i = 0; i < 5; i++) {
      const pos = positionsPool.pop();
      if (!pos) break;

      const emoji = theme.bgDecor[Math.floor(Math.random() * theme.bgDecor.length)];
      const el = document.createElement('span');
      el.className = 'hidden-scenery-element';
      
      // Apply sway/float/flicker classes depending on theme
      if (worldId === 2 || worldId === 3) el.classList.add('scenery-sway');
      else if (worldId === 4) el.classList.add('scenery-flicker');
      else el.classList.add('scenery-float');

      // Random slightly larger sizes for scenery
      const size = 2.2 + Math.random() * 1.5;
      el.style.fontSize = `${size}rem`;
      el.style.left = `${pos.x}%`;
      el.style.top = `${pos.y}%`;
      el.style.transform = `rotate(${(Math.random() - 0.5) * 20}deg)`;
      el.textContent = emoji;

      playField.appendChild(el);
    }

    // 2. Place target and decoy digits in the remaining positions
    const numbersToPlace = [
      { num: targetNumber, isTarget: true },
      { num: decoys[0], isTarget: false },
      { num: decoys[1], isTarget: false }
    ];

    // Shuffle placement order
    numbersToPlace.sort(() => Math.random() - 0.5);

    numbersToPlace.forEach(item => {
      const pos = positionsPool.pop();
      if (!pos) return;

      const digitEl = document.createElement('span');
      digitEl.className = 'hidden-digit-element unrevealed';
      
      // Random tilt and slight offsets so it looks organic
      const tilt = Math.floor((Math.random() - 0.5) * 35);
      digitEl.style.left = `${pos.x + (Math.random() - 0.5) * 5}%`;
      digitEl.style.top = `${pos.y + (Math.random() - 0.5) * 5}%`;
      digitEl.style.transform = `rotate(${tilt}deg)`;
      
      // Set random color from the blend-pool
      const color = TEXT_COLORS[Math.floor(Math.random() * TEXT_COLORS.length)];
      digitEl.style.color = color;
      
      digitEl.textContent = item.num.digit;
      digitEl.dataset.id = item.num.id;

      digitEl.addEventListener('click', (e) => {
        e.stopPropagation();
        handleNumberClick(digitEl, item.isTarget, item.num);
      });

      playField.appendChild(digitEl);
    });
  }

  // ---------- HANDLE CLICK ----------
  function handleNumberClick(el, isTarget, numData) {
    if (isAnswered) return;

    if (isTarget) {
      isAnswered = true;
      el.className = 'hidden-digit-element revealed';
      UI.sparkleAtElement(el, 15);

      if (targetNumber.firstTry) {
        firstTryCount++;
        score++;
      }

      AudioManager.playSuccess();
      AudioManager.speakEncouragement(true);

      const bubble = document.getElementById('hidden-mascot-bubble');
      if (bubble) bubble.textContent = `ممتاز! عثرت على الرقم ${targetNumber.name} (${targetNumber.digit}) 🎉`;

      // Advance question
      setTimeout(() => {
        advanceQuestion();
      }, 2000);

    } else {
      // Clicked wrong/decoy number
      targetNumber.firstTry = false;
      el.classList.add('wrong-shake');
      
      AudioManager.playWrong();
      AudioManager.speakEncouragement(false);

      const bubble = document.getElementById('hidden-mascot-bubble');
      if (bubble) {
        bubble.textContent = `هذا هو الرقم ${numData.name} (${numData.digit})، ابحث عن الرقم ${targetNumber.name} المخفي!`;
      }

      // Remove shake class after animation
      setTimeout(() => {
        el.classList.remove('wrong-shake');
      }, 500);
    }
  }

  // ---------- ADVANCE ----------
  function advanceQuestion() {
    if (currentQ < TOTAL_QUESTIONS - 1) {
      currentQ++;
      startQuestion();
    } else {
      completeLevel();
    }
  }

  // ---------- COMPLETE ----------
  function completeLevel() {
    // Calculate stars
    let earnedStars = 1;
    if (firstTryCount >= 5) earnedStars = 3;
    else if (firstTryCount >= 3) earnedStars = 2;
    else if (firstTryCount >= 1) earnedStars = 1;
    else earnedStars = 0;

    // Save progress
    if (levelDef) {
      Levels.updateLevelProgress(levelDef.id, earnedStars);
      numbersInRange.forEach(n => Levels.markNumberLearned(n.id));
    }

    // Arabic first try count
    const arabicFirstTry = UI.toArabicDigits(firstTryCount);
    let msg;
    if (firstTryCount >= 5) {
      msg = `بطل الملاحظة! عثرت على كل الأرقام الـ ٥ المخفية من المحاولة الأولى! 🏆`;
    } else if (firstTryCount >= 3) {
      msg = `عمل رائع! عثرت على الأرقام المخفية بنجاح! 🌟`;
    } else {
      msg = `أحسنت! عثرت على الأرقام المخفية. جرّب اللعب مجدداً لتكون أسرع! 💪`;
    }

    window.NumbersGame.showReward(earnedStars, msg);
  }

  return {
    start,
    get levelDef() { return levelDef; },
    get currentQ() { return currentQ; },
    get score() { return score; }
  };
})();
