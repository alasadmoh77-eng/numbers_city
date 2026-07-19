/**
 * game-recognize.js - Learn Numbers Mode (تعرف على الأرقام)
 *
 * Displays numbers one-by-one with:
 *  - Large digit + Arabic name
 *  - Object emojis matching the quantity
 *  - Speaker button (TTS)
 *  - Prev/Next navigation
 *  - Progress indicator
 *  - Mascot encouragement messages
 *  - Completion reward at final number
 */
const GameRecognize = (() => {
  const area = () => document.getElementById('game-area');
  let numbers = [];
  let currentIdx = 0;
  let levelDef = null;

  // ---------- START ----------
  function start(level) {
    if (!area()) return;
    levelDef = level;
    numbers = Levels.getNumbersInRange(level.numRange[0], level.numRange[1]);
    currentIdx = 0;
    render();
  }

  // ---------- MAIN RENDER ----------
  function render() {
    const a = area();
    if (!a) return;

    const numData = numbers[currentIdx];
    if (!numData) return;

    const total = numbers.length;
    const isFirst = currentIdx === 0;
    const isLast  = currentIdx === total - 1;

    a.innerHTML = buildHTML(numData, total, isFirst, isLast);
    animateEntrance(a);
    wireGameEvents();

    // Speak the number automatically
    setTimeout(() => {
      AudioManager.speakNumber(numData.id);
    }, 400);
  }

  // ---------- BUILD HTML ----------
  function buildHTML(numData, total, isFirst, isLast) {
    const n = numData.id;
    const pct = Math.round(((currentIdx + 1) / total) * 100);
    const objectsHTML = buildObjectsHTML(n, numData.emoji);

    return `
      <!-- Progress -->
      <div class="ln-progress-wrap">
        <span class="ln-progress-label">الرقم ${currentIdx + 1} من ${total}</span>
        <div class="progress-bar">
          <div class="progress-bar-fill" style="width:${pct}%"></div>
        </div>
      </div>

      <!-- Number display area -->
      <div class="ln-number-zone">
        <div class="ln-number-card" id="ln-big-number">
          <span class="ln-digit">${numData.digit}</span>
        </div>
        <h2 class="ln-number-name" id="ln-name">${numData.name}</h2>
      </div>

      <!-- Speaker button -->
      <button class="btn btn-secondary ln-speaker-btn" id="btn-speak" title="استمع إلى الرقم">
        🔊 <span>استمع</span>
      </button>

      <!-- Objects grid -->
      <div class="ln-objects-section">
        <p class="ln-objects-hint">${numData.objectName} ${numData.name}</p>
        <div class="ln-objects-grid ${n > 10 ? 'ln-objects-double' : ''}" id="ln-objects">
          ${objectsHTML}
        </div>
      </div>

      <!-- Mascot message -->
      <div class="ln-mascot-msg">
        <span class="ln-mascot-avatar">🐰</span>
        <span class="ln-mascot-text" id="ln-mascot-text">
          ${getMascotMessage(numData)}
        </span>
      </div>

      <!-- Navigation -->
      <div class="ln-nav">
        <button class="btn btn-ghost ${isFirst ? 'btn-disabled' : ''}" id="btn-prev" ${isFirst ? 'disabled' : ''}>
          ◀ السابق
        </button>
        ${isLast ? `
          <button class="btn btn-primary btn-bounce" id="btn-finish">
            🎉 أكملت! <span class="btn-icon">🏆</span>
          </button>
        ` : `
          <button class="btn btn-primary" id="btn-next">
            التالي ▶
          </button>
        `}
      </div>
    `;
  }

  // ---------- OBJECTS GRID ----------
  function buildObjectsHTML(count, emoji) {
    let html = '';

    for (let i = 0; i < count; i++) {
      const delay = i * 0.06;
      html += `<span class="ln-object" style="animation-delay:${delay.toFixed(2)}s">${emoji}</span>`;
    }

    return html;
  }

  // ---------- ANIMATE ENTRANCE ----------
  function animateEntrance(container) {
    // Number card pop-in
    const numCard = container.querySelector('#ln-big-number');
    if (numCard) {
      numCard.style.animation = 'none';
      void numCard.offsetWidth; // force reflow
      numCard.style.animation = 'lnNumberPop 0.45s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards';
    }

    // Objects appear one-by-one
    const objects = container.querySelectorAll('.ln-object');
    objects.forEach((obj, i) => {
      obj.style.opacity = '0';
      obj.style.transform = 'scale(0)';
      obj.style.animation = `lnObjectPop 0.35s ease forwards`;
    });
  }

  // ---------- MASCOT MESSAGES ----------
  function getMascotMessage(numData) {
    const messages = [
      `!رائع! هذا هو الرقم ${numData.name}`,
      `!أحسنت! ${numData.name} يا بطل`,
      `!${numData.name} ${numData.objectName}، عدها معي`,
      `!ممتاز! الرقم ${numData.name} جميل`,
      `!${numData.digit} هو ${numData.name}، تذكر جيداً`
    ];
    return messages[currentIdx % messages.length];
  }

  function updateMascot(numData) {
    const textEl = document.getElementById('ln-mascot-text');
    if (textEl) {
      textEl.textContent = getMascotMessage(numData);
    }
  }

  // ---------- WIRE EVENTS (called once after render) ----------
  function wireGameEvents() {
    // Speaker button
    const speakBtn = document.getElementById('btn-speak');
    if (speakBtn) {
      speakBtn.addEventListener('click', () => {
        if (numbers[currentIdx]) {
          const el = document.getElementById('ln-big-number');
          UI.sparkleAtElement(el || speakBtn, 8);
          AudioManager.speakNumber(numbers[currentIdx].id);
        }
      });
    }

    // Previous button
    const prevBtn = document.getElementById('btn-prev');
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (currentIdx > 0) {
          currentIdx--;
          render();
          window.scrollTo(0, 0);
        }
      });
    }

    // Next button
    const nextBtn = document.getElementById('btn-next');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (currentIdx < numbers.length - 1) {
          Levels.markNumberLearned(numbers[currentIdx].id);
          currentIdx++;
          render();
          window.scrollTo(0, 0);
        }
      });
    }

    // Finish button
    const finishBtn = document.getElementById('btn-finish');
    if (finishBtn) {
      finishBtn.addEventListener('click', () => {
        completeLevel();
      });
    }
  }

  // ---------- COMPLETE LEVEL ----------
  function completeLevel() {
    // Mark all numbers as learned
    numbers.forEach(n => Levels.markNumberLearned(n.id));

    // Calculate stars (1-3 based on range size)
    const total = numbers.length;
    let earnedStars = 1;
    if (total >= 20) earnedStars = 3;
    else if (total >= 10) earnedStars = 2;
    else if (total >= 5) earnedStars = 2;
    else earnedStars = 1;

    // Save progress
    if (levelDef) {
      Levels.updateLevelProgress(levelDef.id, earnedStars);
    }

    // Show reward
    const msg = total >= 20
      ? 'أحسنت! تعلمت الأرقام من ١ إلى ٢٠ 🎉'
      : `أحسنت! تعلمت ${total} أرقام جديدة 🌟`;

    window.NumbersGame.showReward(earnedStars, msg);
  }

  // ---------- PUBLIC API ----------
  return {
    start,
    get levelDef() { return levelDef; },
    get numbers() { return numbers; },
    get currentIdx() { return currentIdx; }
  };
})();
