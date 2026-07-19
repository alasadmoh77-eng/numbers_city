/**
 * game-balloon.js - Balloon Pop Mode (فرقعة البالونات)
 * 
 * 10 questions per round:
 *  - Spawns floating balloons from the bottom of the screen
 *  - Mascot tells the child which number balloon to pop (Audio + Visual)
 *  - Popping the correct balloon plays success effects and advances
 *  - Popping wrong balloon shakes and gives gentle feedback
 */
const GameBalloon = (() => {
  const area = () => document.getElementById('game-area');
  const TOTAL_QUESTIONS = 10;
  
  // Custom colors for balloons
  const BALLOON_COLORS = [
    '#EF5350', '#EC407A', '#AB47BC', '#7E57C2', 
    '#5C6BC0', '#42A5F5', '#26C6DA', '#26A69A', 
    '#66BB6A', '#9CCC65', '#FFCA28', '#FFA726', '#FF7043'
  ];

  let levelDef = null;
  let numbersInRange = [];
  let currentQ = 0;
  let score = 0;
  let firstTryCount = 0;
  
  let targetNumber = null;
  let spawnInterval = null;
  let activeBalloons = [];
  let isRoundActive = false;
  let isAnswered = false;

  // ---------- START ----------
  function start(level) {
    if (!area()) return;
    levelDef = level;
    numbersInRange = Levels.getNumbersInRange(level.numRange[0], level.numRange[1]);
    
    currentQ = 0;
    score = 0;
    firstTryCount = 0;
    activeBalloons = [];
    isRoundActive = true;
    
    setupGameField();
    startQuestion();
  }

  // ---------- SETUP FIELD ----------
  function setupGameField() {
    const a = area();
    if (!a) return;

    a.innerHTML = `
      <div class="count-progress-wrap">
        <span class="count-progress-label" id="balloon-q-label">السؤال ١ من ١٠</span>
        <div class="progress-bar">
          <div class="progress-bar-fill" id="balloon-bar" style="width:10%"></div>
        </div>
        <span class="count-score" id="balloon-score-label">⭐ ٠ / ٠</span>
      </div>

      <div class="balloon-game-container" id="balloon-container">
        <!-- Clouds background decor -->
        <span class="balloon-cloud-decor balloon-cloud-1">☁️</span>
        <span class="balloon-cloud-decor balloon-cloud-2">☁️</span>
        <span class="balloon-cloud-decor balloon-cloud-3">☁️</span>

        <!-- Target area -->
        <div class="balloon-target-area">
          <div class="balloon-target-prompt">
            <span class="balloon-target-mascot">🐰</span>
            <span class="balloon-target-text" id="balloon-prompt-text">فرقع البالون:</span>
          </div>
          <div class="balloon-target-val" id="balloon-target-val">
            <span class="balloon-target-digit" id="balloon-target-digit">؟</span>
            <span class="balloon-target-name" id="balloon-target-name">...</span>
          </div>
        </div>

        <!-- Play field where balloons float -->
        <div class="balloon-play-field" id="balloon-play-field"></div>
      </div>

      <div class="count-mascot-msg">
        <span class="count-mascot-avatar">🎈</span>
        <span class="count-mascot-text" id="balloon-mascot-bubble">انتظر البالونات وفرقع الرقم المطلوب!</span>
      </div>
    `;

    // Clear any previous loop
    if (spawnInterval) clearInterval(spawnInterval);
    
    // Spawn a balloon every 1.6 seconds
    spawnInterval = setInterval(spawnBalloon, 1600);
  }

  // ---------- START QUESTION ----------
  function startQuestion() {
    isAnswered = false;
    
    // Pick random target number from the world's numbers
    const idx = Math.floor(Math.random() * numbersInRange.length);
    targetNumber = numbersInRange[idx];

    // Update target displays
    const digitEl = document.getElementById('balloon-target-digit');
    const nameEl = document.getElementById('balloon-target-name');
    const promptTextEl = document.getElementById('balloon-prompt-text');
    const qLabel = document.getElementById('balloon-q-label');
    const scoreLabel = document.getElementById('balloon-score-label');
    const bar = document.getElementById('balloon-bar');

    if (digitEl) digitEl.textContent = targetNumber.digit;
    if (nameEl) nameEl.textContent = targetNumber.name;
    if (promptTextEl) promptTextEl.textContent = `فرقع الرقم:`;
    
    if (qLabel) qLabel.textContent = `السؤال ${UI.toArabicDigits(currentQ + 1)} من ١٠`;
    if (scoreLabel) scoreLabel.textContent = `⭐ ${UI.toArabicDigits(score)} / ${UI.toArabicDigits(currentQ)}`;
    if (bar) bar.style.width = `${((currentQ + 1) / TOTAL_QUESTIONS) * 100}%`;

    const bubble = document.getElementById('balloon-mascot-bubble');
    if (bubble) bubble.textContent = `فرقع البالون الذي يحمل الرقم ${targetNumber.name}! 🎈`;

    // Pronounce the phrase for children
    AudioManager.speakPhrase(`فرقع البالون الذي يحمل الرقم ${targetNumber.name}`);

    // Track first try on this question
    targetNumber.firstTry = true;
  }

  // ---------- SPAWN BALLOON ----------
  function spawnBalloon() {
    if (!isRoundActive) return;
    
    const playField = document.getElementById('balloon-play-field');
    if (!playField) return;

    // Pick a random number to display on balloon
    // 45% chance to spawn the target number if not answered yet, to keep it fun and engaging
    let numToShow;
    if (!isAnswered && Math.random() < 0.45) {
      numToShow = targetNumber;
    } else {
      const idx = Math.floor(Math.random() * numbersInRange.length);
      numToShow = numbersInRange[idx];
    }

    if (!numToShow) return;

    // Create balloon DOM element
    const balloon = document.createElement('div');
    balloon.className = 'balloon-element';
    
    // Position randomly on X axis
    const containerWidth = playField.getBoundingClientRect().width || 320;
    const maxX = containerWidth - 85; // Balloon width is 75px + margin
    const randomX = Math.max(10, Math.floor(Math.random() * maxX));
    balloon.style.left = `${randomX}px`;

    // Random friendly color
    const color = BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)];
    balloon.style.backgroundColor = color;
    balloon.style.color = color; // Used by border-bottom triangle hack via inherit

    // Random float speed (between 4.5s and 7.5s)
    const duration = 4.5 + Math.random() * 3;
    balloon.style.animationDuration = `${duration}s`;

    // Add number digit
    balloon.innerHTML = `<span class="balloon-digit">${numToShow.digit}</span>`;
    
    // Store reference properties
    balloon.dataset.value = numToShow.id;
    balloon.dataset.digit = numToShow.digit;

    // Event listener
    balloon.addEventListener('click', (e) => {
      e.stopPropagation();
      handleBalloonClick(balloon, numToShow.id);
    });

    playField.appendChild(balloon);
    activeBalloons.push(balloon);

    // Auto-remove balloon when animation ends (reaches top)
    balloon.addEventListener('animationend', () => {
      balloon.remove();
      activeBalloons = activeBalloons.filter(b => b !== balloon);
    });
  }

  // ---------- HANDLE CLICK ----------
  function handleBalloonClick(balloonEl, clickedVal) {
    if (isAnswered) return; // Ignore clicks if already solved

    const isCorrect = clickedVal === targetNumber.id;

    if (isCorrect) {
      isAnswered = true;
      balloonEl.classList.add('balloon-popped');
      UI.sparkleAtElement(balloonEl, 12);
      
      if (targetNumber.firstTry) {
        firstTryCount++;
        score++;
      }

      AudioManager.playSuccess();
      AudioManager.speakEncouragement(true);

      const bubble = document.getElementById('balloon-mascot-bubble');
      if (bubble) bubble.textContent = `رائع! فرقعت الرقم ${targetNumber.name} بنجاح! 🎉`;

      // Clear all other balloons after 300ms
      setTimeout(() => {
        activeBalloons.forEach(b => {
          if (b !== balloonEl) {
            b.classList.add('balloon-popped');
            setTimeout(() => b.remove(), 250);
          }
        });
        activeBalloons = [];
      }, 300);

      // Advance question
      setTimeout(() => {
        advanceQuestion();
      }, 1800);

    } else {
      // Wrong balloon clicked
      targetNumber.firstTry = false;
      
      balloonEl.classList.add('balloon-shake');
      AudioManager.playWrong();
      AudioManager.speakEncouragement(false);

      const bubble = document.getElementById('balloon-mascot-bubble');
      if (bubble) bubble.textContent = `هذا هو الرقم ${Levels.getNumberData(clickedVal).name}، ابحث عن الرقم ${targetNumber.name}!`;

      // Remove shake class after animation completes so it can be clicked again
      setTimeout(() => {
        balloonEl.classList.remove('balloon-shake');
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

  // ---------- COMPLETE LEVEL ----------
  function completeLevel() {
    isRoundActive = false;
    if (spawnInterval) {
      clearInterval(spawnInterval);
      spawnInterval = null;
    }

    // Clean up any remaining balloons
    activeBalloons.forEach(b => b.remove());
    activeBalloons = [];

    // Calculate stars
    let earnedStars = 1;
    if (firstTryCount >= 9) earnedStars = 3;
    else if (firstTryCount >= 6) earnedStars = 2;
    else if (firstTryCount >= 3) earnedStars = 1;
    else earnedStars = 0;

    // Save progress
    if (levelDef) {
      Levels.updateLevelProgress(levelDef.id, earnedStars);
      // Mark all range numbers as learned
      numbersInRange.forEach(n => Levels.markNumberLearned(n.id));
    }

    // Reward message
    const arabicFirstTry = UI.toArabicDigits(firstTryCount);
    let msg;
    if (firstTryCount >= 9) {
      msg = `ممتاز! فرقعت ${arabicFirstTry} من أصل ١٠ بالونات صحيحة من أول محاولة! 🏆`;
    } else if (firstTryCount >= 6) {
      msg = `عمل رائع! فرقعت ${arabicFirstTry} من أصل ١٠ بالونات صحيحة! 🌟`;
    } else {
      msg = `أحسنت! فرقعت ${arabicFirstTry} بالونات صحيحة. حاول مجدداً للحصول على نجوم أكثر! 💪`;
    }

    window.NumbersGame.showReward(earnedStars, msg);
  }

  // Clean up loop on leave
  function cleanup() {
    isRoundActive = false;
    if (spawnInterval) {
      clearInterval(spawnInterval);
      spawnInterval = null;
    }
    activeBalloons.forEach(b => b.remove());
    activeBalloons = [];
  }

  // Add cleanup to window events or route changes
  window.addEventListener('beforeunload', cleanup);

  return {
    start,
    cleanup,
    get levelDef() { return levelDef; },
    get currentQ() { return currentQ; },
    get score() { return score; }
  };
})();
