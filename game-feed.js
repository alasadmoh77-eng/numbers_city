/**
 * game-feed.js - Feed the Bunny Mode (إطعام الأرنب الجائع)
 * 
 * 5 questions per round:
 *  - Renders a cute hungry bunny mascot with an open mouth in the center.
 *  - Provides a tray of food items (Carrot, Apple, Strawberry, Pear, Cupcake) depending on the world.
 *  - Child taps on food items to feed the bunny one by one.
 *  - Bunny chews (chomp animation + sound) and counts up out loud.
 *  - Completing the target count makes the bunny jump and do a happy spin.
 *  - Overfeeding triggers a funny stuffed stomach wobble and resets count.
 */
const GameFeed = (() => {
  const area = () => document.getElementById('game-area');
  const TOTAL_QUESTIONS = 5;

  // Food configurations by world
  const WORLD_FOODS = {
    1: { emoji: '🥕', name: 'جزرة', plural: 'جزرات', vocab: 'جزر' },
    2: { emoji: '🍎', name: 'تفاحة', plural: 'تفاحات', vocab: 'تفاح' },
    3: { emoji: '🍓', name: 'فراولة', plural: 'فراولات', vocab: 'فراولة' },
    4: { emoji: '🍐', name: 'إجاصة', plural: 'إجاصات', vocab: 'إجاص' },
    5: { emoji: '🧁', name: 'كعكة', plural: 'كعكات', vocab: 'كعك' }
  };

  let levelDef = null;
  let numbersInRange = [];
  let currentQ = 0;
  let score = 0;
  let firstTryCount = 0;

  let targetNumber = null;
  let currentFedCount = 0;
  let isRoundActive = false;
  let isAnswered = false;
  let foodType = WORLD_FOODS[1];

  // ---------- START ----------
  function start(level) {
    if (!area()) return;
    levelDef = level;
    numbersInRange = Levels.getNumbersInRange(level.numRange[0], level.numRange[1]);
    
    // Choose food type based on world
    const worldId = level.worldId || 1;
    foodType = WORLD_FOODS[worldId] || WORLD_FOODS[1];

    currentQ = 0;
    score = 0;
    firstTryCount = 0;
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
        <span class="count-progress-label" id="feed-q-label">السؤال ١ من ٥</span>
        <div class="progress-bar">
          <div class="progress-bar-fill" id="feed-bar" style="width:20%"></div>
        </div>
        <span class="count-score" id="feed-score-label">⭐ ٠ / ٠</span>
      </div>

      <div class="feed-game-container">
        <!-- Center Bunny Zone -->
        <div class="feed-bunny-zone">
          <div class="feed-bunny-avatar" id="feed-bunny-avatar">
            🐰
            <div class="feed-bunny-mouth-container feed-bunny-mouth-open" id="feed-bunny-mouth"></div>
          </div>
        </div>

        <!-- Food tray -->
        <div class="feed-basket-tray" id="feed-basket-tray">
          <!-- Food items generated dynamically -->
        </div>
      </div>

      <div class="count-mascot-msg">
        <span class="count-mascot-avatar">🥕</span>
        <span class="count-mascot-text" id="feed-mascot-bubble">انتظر التوجيه...</span>
      </div>
    `;
  }

  // ---------- START QUESTION ----------
  function startQuestion() {
    isAnswered = false;
    currentFedCount = 0;

    // Pick random target number
    const idx = Math.floor(Math.random() * numbersInRange.length);
    targetNumber = numbersInRange[idx];

    // Reset mascot state classes
    const bunnyAvatar = document.getElementById('feed-bunny-avatar');
    const bunnyMouth = document.getElementById('feed-bunny-mouth');
    if (bunnyAvatar) {
      bunnyAvatar.className = 'feed-bunny-avatar';
    }
    if (bunnyMouth) {
      bunnyMouth.className = 'feed-bunny-mouth-container feed-bunny-mouth-open';
    }

    // Determine correct Arabic plural grammar for food
    let foodString = foodType.emoji;
    let pluralWord = foodType.plural;
    if (targetNumber.value === 1) pluralWord = foodType.name;
    else if (targetNumber.value === 2) {
      if (foodType.emoji === '🥕') pluralWord = 'جزرتين';
      else if (foodType.emoji === '🍎') pluralWord = 'تفاحتين';
      else if (foodType.emoji === '🍓') pluralWord = 'فراولتين';
      else if (foodType.emoji === '🍐') pluralWord = 'إجاصتين';
      else pluralWord = 'كعكتين';
    }

    const qtyText = targetNumber.value > 2 ? `${targetNumber.name} ${pluralWord}` : pluralWord;

    // Update progress label & bubble
    const qLabel = document.getElementById('feed-q-label');
    const scoreLabel = document.getElementById('feed-score-label');
    const bar = document.getElementById('feed-bar');
    const bubble = document.getElementById('feed-mascot-bubble');

    if (qLabel) qLabel.textContent = `السؤال ${UI.toArabicDigits(currentQ + 1)} من ٥`;
    if (scoreLabel) scoreLabel.textContent = `⭐ ${UI.toArabicDigits(score)} / ${UI.toArabicDigits(currentQ)}`;
    if (bar) bar.style.width = `${((currentQ + 1) / TOTAL_QUESTIONS) * 100}%`;

    const instructions = `أنا جائع جداً! هل يمكنك إطعامي ${qtyText}؟ ${foodString}`;
    if (bubble) bubble.textContent = instructions;

    // Speak prompt
    AudioManager.speakPhrase(`أنا جائع جداً، أطعمني ${qtyText}`);

    // Render food items (target value + 3 extra to verify stop correctness)
    renderFoodBasket(targetNumber.value + 3);

    targetNumber.firstTry = true;
  }

  // ---------- RENDER BASKET ----------
  function renderFoodBasket(count) {
    const basket = document.getElementById('feed-basket-tray');
    if (!basket) return;

    basket.innerHTML = '';

    for (let i = 1; i <= count; i++) {
      const item = document.createElement('span');
      item.className = 'feed-food-item';
      item.textContent = foodType.emoji;
      item.dataset.index = i;

      item.onclick = (e) => {
        e.stopPropagation();
        feedItemToBunny(item);
      };

      basket.appendChild(item);
    }
  }

  // ---------- FEED ITEM ----------
  function feedItemToBunny(foodItemEl) {
    if (isAnswered) return;

    const gameContainer = document.querySelector('.feed-game-container');
    const bunnyMouth = document.getElementById('feed-bunny-mouth');
    const bunnyAvatar = document.getElementById('feed-bunny-avatar');
    
    if (!gameContainer || !bunnyMouth || !bunnyAvatar) return;

    // Make sure AudioContext is active
    AudioManager.ensureAudioCtx();

    // 1. Calculate positions for flight animation
    const rectFood = foodItemEl.getBoundingClientRect();
    const rectMouth = bunnyMouth.getBoundingClientRect();
    const rectContainer = gameContainer.getBoundingClientRect();

    const startX = rectFood.left - rectContainer.left;
    const startY = rectFood.top - rectContainer.top;
    
    const endX = rectMouth.left - rectContainer.left + (rectMouth.width / 2) - 15;
    const endY = rectMouth.top - rectContainer.top + (rectMouth.height / 2) - 15;

    const dx = endX - startX;
    const dy = endY - startY;

    // Remove the item from tray
    foodItemEl.style.visibility = 'hidden';
    foodItemEl.style.pointerEvents = 'none';

    // Create flying clone
    const flying = document.createElement('span');
    flying.className = 'feed-flying-food';
    flying.textContent = foodType.emoji;
    flying.style.left = `${startX}px`;
    flying.style.top = `${startY}px`;
    flying.style.setProperty('--dx', `${dx}px`);
    flying.style.setProperty('--dy', `${dy}px`);

    gameContainer.appendChild(flying);

    // 2. Play flight and bite timing
    setTimeout(() => {
      // Reached mouth: chew animation
      flying.remove();
      
      // Close mouth & chew
      bunnyMouth.classList.remove('feed-bunny-mouth-open');
      bunnyMouth.classList.add('chewing-mouth');
      
      // Synthesize chew sound (rapid short clicks)
      playChewSound();

      setTimeout(() => {
        bunnyMouth.classList.remove('chewing-mouth');
        bunnyMouth.classList.add('feed-bunny-mouth-open');
      }, 400);

      // Increment count
      currentFedCount++;
      AudioManager.speakNumber(currentFedCount);

      // Update mascot bubble
      const bubble = document.getElementById('feed-mascot-bubble');
      if (bubble) {
        bubble.textContent = `همم! أكلتُ ${UI.toArabicDigits(currentFedCount)} ${foodType.emoji}`;
      }

      // Check count
      checkFeedingState();
      
    }, 550); // Flight animation duration is 0.6s
  }

  // ---------- CHECK STATE ----------
  function checkFeedingState() {
    const bunnyAvatar = document.getElementById('feed-bunny-avatar');
    const bunnyMouth = document.getElementById('feed-bunny-mouth');
    const bubble = document.getElementById('feed-mascot-bubble');

    if (currentFedCount === targetNumber.value) {
      // Success! Satisfied.
      isAnswered = true;
      
      if (targetNumber.firstTry) {
        score++;
        firstTryCount++;
      }

      setTimeout(() => {
        // Happy jump
        if (bunnyAvatar) bunnyAvatar.classList.add('bunny-jump-happy');
        if (bunnyMouth) bunnyMouth.classList.remove('feed-bunny-mouth-open');

        AudioManager.playSuccess();
        AudioManager.speakEncouragement(true);

        if (bubble) bubble.textContent = `شكرًا لك! لقد شبعتُ تماماً! 🎉`;

        setTimeout(() => {
          advanceQuestion();
        }, 1800);
      }, 500);

    } else if (currentFedCount > targetNumber.value) {
      // Overfed! Stuffed reset loop.
      isAnswered = true;
      targetNumber.firstTry = false;

      setTimeout(() => {
        if (bunnyAvatar) bunnyAvatar.classList.add('bunny-stuffed-wobble');
        AudioManager.playWrong();
        
        const phrase = 'يا إلهي! لقد أطعمتني أكثر من اللازم!';
        if (bubble) bubble.textContent = `${phrase} 😵`;
        AudioManager.speakPhrase(phrase);

        // Reset round count after 2 seconds
        setTimeout(() => {
          currentFedCount = 0;
          isAnswered = false;
          if (bunnyAvatar) bunnyAvatar.classList.remove('bunny-stuffed-wobble');
          
          // Re-render fresh basket
          renderFoodBasket(targetNumber.value + 3);
          
          // Restate question prompt
          let pluralWord = foodType.plural;
          if (targetNumber.value === 1) pluralWord = foodType.name;
          else if (targetNumber.value === 2) {
            if (foodType.emoji === '🥕') pluralWord = 'جزرتين';
            else if (foodType.emoji === '🍎') pluralWord = 'تفاحتين';
            else if (foodType.emoji === '🍓') pluralWord = 'فراولتين';
            else if (foodType.emoji === '🍐') pluralWord = 'إجاصتين';
            else pluralWord = 'كعكتين';
          }
          const qtyText = targetNumber.value > 2 ? `${targetNumber.name} ${pluralWord}` : pluralWord;
          if (bubble) bubble.textContent = `حاول مجدداً، أطعمني ${qtyText} فقط!`;
          AudioManager.speakPhrase(`أطعمني ${qtyText} فقط`);
        }, 2200);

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
    isRoundActive = false;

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

    const arabicFirstTry = UI.toArabicDigits(firstTryCount);
    let msg;
    if (firstTryCount >= 5) {
      msg = `ممتاز! أطعمت الأرنب الأعداد الـ ٥ كاملة دون خطأ! 🏆`;
    } else if (firstTryCount >= 3) {
      msg = `عمل رائع! لقد شبع الأرنب وسعد جداً بمساعدتك! 🌟`;
    } else {
      msg = `أحسنت! شبع الأرنب الجائع. تدرب مجدداً لتكون دقيقاً في العد! 💪`;
    }

    window.NumbersGame.showReward(earnedStars, msg);
  }

  // ---------- SFX SYNTHESIS ----------
  function playChewSound() {
    const ctx = AudioManager.ensureAudioCtx();
    if (!ctx || !AudioManager.sfxEnabled) return;
    const now = ctx.currentTime;

    // Generate 3 rapid biting clicks
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.12;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140 - (i * 30), t); // descending pitch crunch
      
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + 0.09);
    }
  }

  return {
    start,
    get levelDef() { return levelDef; },
    get currentQ() { return currentQ; },
    get score() { return score; }
  };
})();
