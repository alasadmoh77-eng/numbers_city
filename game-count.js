/**
 * game-count.js - Count Objects Mode (عد الأشياء)
 *
 * 10 questions per round:
 *  - Shows random quantity of emoji objects
 *  - Child picks the correct number from 3 choices
 *  - Gentle feedback, no punishment
 *  - Rewards at end based on first-try accuracy
 */
const GameCount = (() => {
  const area = () => document.getElementById('game-area');
  const TOTAL_QUESTIONS = 10;

  let levelDef = null;
  let numbers = [];
  let questions = [];
  let currentQ = 0;
  let score = 0;
  let firstTryCount = 0;

  // ---------- START ----------
  function start(level) {
    if (!area()) return;
    levelDef = level;
    numbers = Levels.getNumbersInRange(level.numRange[0], level.numRange[1]);
    currentQ = 0;
    score = 0;
    firstTryCount = 0;
    questions = generateQuestions();
    renderQuestion();
  }

  // ---------- GENERATE QUESTIONS ----------
  function generateQuestions() {
    const qs = [];
    const pool = [...numbers];

    for (let i = 0; i < TOTAL_QUESTIONS; i++) {
      // Pick random number, ensure variety
      if (pool.length === 0) pool.push(...numbers);
      const idx = Math.floor(Math.random() * pool.length);
      const numData = pool.splice(idx, 1)[0];

      const choices = generateChoices(numData.id);
      qs.push({
        numData,
        correct: numData.id,
        choices,
        answered: false,
        firstTry: true
      });
    }
    return qs;
  }

  function generateChoices(correct) {
    const choices = [correct];
    const min = numbers[0].id;
    const max = numbers[numbers.length - 1].id;
    const range = max - min;

    // Generate 2 wrong answers close to correct
    const offsets = range <= 5
      ? [-2, -1, 1, 2]
      : [-3, -2, -1, 1, 2, 3];

    // Shuffle offsets
    const shuffled = offsets.sort(() => Math.random() - 0.5);

    for (const offset of shuffled) {
      if (choices.length >= 3) break;
      const candidate = correct + offset;
      if (candidate >= min && candidate <= max && !choices.includes(candidate)) {
        choices.push(candidate);
      }
    }

    // If still not enough, try random
    while (choices.length < 3) {
      const candidate = min + Math.floor(Math.random() * (max - min + 1));
      if (!choices.includes(candidate)) {
        choices.push(candidate);
      }
    }

    // Shuffle final order
    return choices.sort(() => Math.random() - 0.5);
  }

  // ---------- RENDER QUESTION ----------
  function renderQuestion() {
    const a = area();
    if (!a) return;

    const q = questions[currentQ];
    if (!q) return;

    const pct = Math.round(((currentQ + 1) / TOTAL_QUESTIONS) * 100);
    const numData = q.numData;
    const count = numData.id;
    const useCompact = count > 10;

    a.innerHTML = buildQuestionHTML(q, pct, numData, count, useCompact);
    staggerAnimations(a);
    wireEvents();

    document.getElementById('count-mascot-text').textContent = getInitialMessage();
  }

  // ---------- BUILD HTML ----------
  function buildQuestionHTML(q, pct, numData, count, useCompact) {
    const objectsHTML = buildObjectsHTML(count, numData.emoji, useCompact);

    return `
      <div class="count-progress-wrap">
        <span class="count-progress-label">السؤال ${UI.toArabicDigits(currentQ + 1)} من ${UI.toArabicDigits(TOTAL_QUESTIONS)}</span>
        <div class="progress-bar">
          <div class="progress-bar-fill" id="count-bar" style="width:${pct}%"></div>
        </div>
        <span class="count-score">⭐ ${UI.toArabicDigits(score)} / ${UI.toArabicDigits(currentQ)}</span>
      </div>

      <div class="count-objects-zone" id="count-objects-zone">
        ${objectsHTML}
      </div>

      <h3 class="count-question">عدّ الأشياء واختر الرقم الصحيح</h3>

      <div class="count-choices" id="count-choices">
        ${q.choices.map(c => {
          const nd = Levels.getNumberData(c);
          return `
            <button class="count-choice-btn" data-value="${c}">
              <span class="count-choice-digit">${nd ? nd.digit : c}</span>
              <span class="count-choice-name">${nd ? nd.name : ''}</span>
            </button>
          `;
        }).join('')}
      </div>

      <div class="count-feedback hidden" id="count-feedback"></div>

      <div class="count-mascot-msg">
        <span class="count-mascot-avatar">🐰</span>
        <span class="count-mascot-text" id="count-mascot-text"></span>
      </div>
    `;
  }

  function buildObjectsHTML(count, emoji, compact) {
    const cls = compact ? 'count-object count-object-sm' : 'count-object';
    let html = '';
    for (let i = 0; i < count; i++) {
      html += `<span class="${cls}">${emoji}</span>`;
    }
    return `<div class="count-objects-grid ${compact ? 'count-objects-compact' : ''}">${html}</div>`;
  }

  // ---------- WIRE EVENTS ----------
  function wireEvents() {
    const buttons = document.querySelectorAll('.count-choice-btn');
    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        if (questions[currentQ].answered) return;
        handleAnswer(parseInt(btn.dataset.value), btn);
      });
    });
  }

  // ---------- HANDLE ANSWER ----------
  function handleAnswer(chosen, btnEl) {
    const q = questions[currentQ];
    const correct = q.correct;
    const isCorrect = chosen === correct;

    // Highlight choice
    if (isCorrect) {
      btnEl.classList.add('count-choice-correct');
      UI.sparkleAtElement(btnEl, 10);

      if (q.firstTry) {
        firstTryCount++;
        score++;
      }

      q.answered = true;

      // Show success feedback
      showFeedback(true);
      updateMascot(true);

      AudioManager.playSuccess();
      AudioManager.speakEncouragement(true);

      // Auto-advance after delay
      setTimeout(() => {
        advanceQuestion();
      }, 1800);

      // Disable all buttons
      document.querySelectorAll('.count-choice-btn').forEach(b => {
        b.disabled = true;
        if (parseInt(b.dataset.value) === correct) {
          b.classList.add('count-choice-correct');
        }
      });

    } else {
      btnEl.classList.add('count-choice-wrong');
      q.firstTry = false;

      showFeedback(false);
      updateMascot(false);

      AudioManager.playWrong();
      AudioManager.speakEncouragement(false);

      // Remove wrong highlight after shake
      setTimeout(() => {
        btnEl.classList.remove('count-choice-wrong');
        btnEl.disabled = true;
        btnEl.style.opacity = '0.45';
      }, 600);
    }
  }

  // ---------- FEEDBACK ----------
  function showFeedback(isCorrect) {
    const fb = document.getElementById('count-feedback');
    if (!fb) return;

    fb.className = 'count-feedback';
    if (isCorrect) {
      fb.classList.add('count-fb-success');
      fb.innerHTML = '<span>✅</span> <span>أحسنت يا بطل! إجابتك صحيحة</span>';
    } else {
      fb.classList.add('count-fb-retry');
      fb.innerHTML = '<span>🤔</span> <span>لا بأس، سنتعلم معًا</span>';
    }
  }

  function updateMascot(isCorrect) {
    const el = document.getElementById('count-mascot-text');
    if (!el) return;

    const correctMsgs = [
      '!أحسنت يا بطل',
      '!رائع! إجابتك صحيحة',
      '!أنت نجم الأرقام',
      '!برافو! عددتها صح'
    ];
    const retryMsgs = [
      '!حاول مرة أخرى',
      '!قريب جدًا، جرّب من جديد',
      '!لا بأس، سنتعلم معًا',
      '!فكر قليلاً وحاول'
    ];

    el.textContent = isCorrect
      ? correctMsgs[Math.floor(Math.random() * correctMsgs.length)]
      : retryMsgs[Math.floor(Math.random() * retryMsgs.length)];
  }

  function getInitialMessage() {
    const msgs = ['!كم عددها؟', '!عد بتركيز', '!عد واحدة واحدة', '!كم ترى؟'];
    return msgs[Math.floor(Math.random() * msgs.length)];
  }

  // ---------- ADVANCE ----------
  function advanceQuestion() {
    if (currentQ < TOTAL_QUESTIONS - 1) {
      currentQ++;
      renderQuestion();
      window.scrollTo(0, 0);
    } else {
      completeLevel();
    }
  }

  // ---------- STAGGER ANIMATIONS ----------
  function staggerAnimations(container) {
    const objects = container.querySelectorAll('.count-object, .count-object-sm');
    objects.forEach((obj, i) => {
      obj.style.animationDelay = `${i * 0.05}s`;
    });
  }

  // ---------- COMPLETE ----------
  function completeLevel() {
    // Calculate stars
    let earnedStars = 1;
    if (firstTryCount >= 9) earnedStars = 3;
    else if (firstTryCount >= 6) earnedStars = 2;
    else if (firstTryCount >= 3) earnedStars = 1;
    else earnedStars = 0;

    // Mark numbers as learned
    questions.forEach(q => Levels.markNumberLearned(q.numData.id));

    if (levelDef) {
      Levels.updateLevelProgress(levelDef.id, earnedStars);
    }

    // Build reward message
    const pct = Math.round((firstTryCount / TOTAL_QUESTIONS) * 100);
    let msg;
    if (firstTryCount >= 9) msg = `ممتاز! أجبت ${UI.toArabicDigits(firstTryCount)} من ${UI.toArabicDigits(TOTAL_QUESTIONS)} صحيحة 🏆`;
    else if (firstTryCount >= 6) msg = `جيد! أجبت ${UI.toArabicDigits(firstTryCount)} من ${UI.toArabicDigits(TOTAL_QUESTIONS)} صحيحة 🌟`;
    else msg = `حاول مرة أخرى! أجبت ${UI.toArabicDigits(firstTryCount)} من ${UI.toArabicDigits(TOTAL_QUESTIONS)} صحيحة 💪`;

    window.NumbersGame.showReward(earnedStars, msg);
  }

  // ---------- PUBLIC ----------
  return {
    start,
    get levelDef() { return levelDef; },
    get questions() { return questions; },
    get currentQ() { return currentQ; }
  };
})();
