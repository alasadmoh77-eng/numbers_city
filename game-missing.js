/**
 * game-missing.js - Missing Number Mode (الرقم المفقود)
 *
 * 10 questions:
 *  - Shows a sequence with one missing number (؟)
 *  - Child picks the correct number from 3 choices
 */
const GameMissing = (() => {
  const area = () => document.getElementById('game-area');
  const TOTAL_QUESTIONS = 10;

  let levelDef = null;
  let numbers = [];
  let questions = [];
  let currentQ = 0;
  let firstTryCount = 0;
  let score = 0;
  let seqLength = 4;

  // ---------- START ----------
  function start(level) {
    if (!area()) return;
    levelDef = level;
    numbers = Levels.getNumbersInRange(level.numRange[0], level.numRange[1]);
    currentQ = 0;
    score = 0;
    firstTryCount = 0;
    seqLength = numbers.length <= 5 ? 4 : 5;
    questions = generateQuestions();
    renderQuestion();
  }

  // ---------- GENERATE ----------
  function generateQuestions() {
    const qs = [];
    const min = numbers[0].id;
    const max = numbers[numbers.length - 1].id;
    const maxStart = max - seqLength + 1;

    for (let i = 0; i < TOTAL_QUESTIONS; i++) {
      // Pick a random starting point for the sequence
      const start = min + Math.floor(Math.random() * (maxStart - min + 1));

      // Build sequence: start, start+1, start+2, ..., start+seqLength-1
      const seq = [];
      for (let j = 0; j < seqLength; j++) {
        seq.push(start + j);
      }

      // Pick a random missing position (avoid first and last for easier)
      const missingPos = 1 + Math.floor(Math.random() * (seqLength - 2));
      const missingNum = seq[missingPos];

      const choices = generateChoices(missingNum, min, max);
      qs.push({ seq, missingPos, missingNum, choices, answered: false, firstTry: true });
    }
    return qs;
  }

  function generateChoices(correct, min, max) {
    const choices = [correct];
    const offsets = [-3, -2, -1, 1, 2, 3].sort(() => Math.random() - 0.5);

    for (const off of offsets) {
      if (choices.length >= 3) break;
      const c = correct + off;
      if (c >= min && c <= max && !choices.includes(c)) choices.push(c);
    }

    while (choices.length < 3) {
      const c = min + Math.floor(Math.random() * (max - min + 1));
      if (!choices.includes(c)) choices.push(c);
    }
    return choices.sort(() => Math.random() - 0.5);
  }

  // ---------- RENDER ----------
  function renderQuestion() {
    const a = area();
    if (!a) return;
    const q = questions[currentQ];
    const pct = Math.round(((currentQ + 1) / TOTAL_QUESTIONS) * 100);

    a.innerHTML = `
      <div class="miss-progress-wrap">
        <span class="miss-progress-label">السؤال ${UI.toArabicDigits(currentQ + 1)} من ${UI.toArabicDigits(TOTAL_QUESTIONS)}</span>
        <div class="progress-bar"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
        <span class="miss-score">⭐ ${UI.toArabicDigits(score)} / ${UI.toArabicDigits(currentQ)}</span>
      </div>

      <div class="miss-question-zone">
        <h3 class="miss-hint">اختر الرقم الناقص في التسلسل</h3>
        <div class="miss-sequence" id="miss-seq">
          ${q.seq.map((num, idx) => {
            if (idx === q.missingPos) {
              return '<span class="miss-item miss-missing">؟</span>';
            }
            const nd = Levels.getNumberData(num);
            return `<span class="miss-item">${nd ? nd.digit : num}</span>`;
          }).join('<span class="miss-sep">،</span>')}
        </div>
      </div>

      <div class="miss-choices">
        ${q.choices.map(c => {
          const nd = Levels.getNumberData(c);
          return `
            <button class="miss-choice-btn" data-value="${c}">
              <span class="miss-digit">${nd ? nd.digit : c}</span>
              <span class="miss-name">${nd ? nd.name : ''}</span>
            </button>
          `;
        }).join('')}
      </div>

      <div class="miss-feedback hidden" id="miss-feedback"></div>

      <div class="miss-mascot-msg">
        <span class="miss-mascot-avatar">🐰</span>
        <span class="miss-mascot-text" id="miss-mascot-text">!فكر جيداً... ما هو الرقم الناقص؟</span>
      </div>
    `;

    wireEvents();
    animateSeq();
  }

  // ---------- WIRE ----------
  function wireEvents() {
    document.querySelectorAll('.miss-choice-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (questions[currentQ].answered) return;
        handleAnswer(parseInt(btn.dataset.value), btn);
      });
    });
  }

  function handleAnswer(chosen, btnEl) {
    const q = questions[currentQ];
    const isCorrect = chosen === q.missingNum;

    if (isCorrect) {
      btnEl.classList.add('miss-choice-correct');
      UI.sparkleAtElement(btnEl, 10);

      if (q.firstTry) { firstTryCount++; score++; }
      q.answered = true;

      // Reveal the missing number in the sequence
      const missingEl = document.querySelector('.miss-missing');
      if (missingEl) {
        const nd = Levels.getNumberData(q.missingNum);
        missingEl.textContent = nd ? nd.digit : q.missingNum;
        missingEl.classList.add('miss-revealed');
      }

      showFeedback(true);
      updateMascot(true);
      AudioManager.playSuccess();
      AudioManager.speakEncouragement(true);

      document.querySelectorAll('.miss-choice-btn').forEach(b => {
        b.disabled = true;
        if (parseInt(b.dataset.value) === q.missingNum) {
          b.classList.add('miss-choice-correct');
        }
      });

      setTimeout(() => advanceQuestion(), 1800);

    } else {
      btnEl.classList.add('miss-choice-wrong');
      q.firstTry = false;
      showFeedback(false);
      updateMascot(false);
      AudioManager.playWrong();
      AudioManager.speakEncouragement(false);
      setTimeout(() => {
        btnEl.classList.remove('miss-choice-wrong');
        btnEl.disabled = true;
        btnEl.style.opacity = '0.4';
      }, 600);
    }
  }

  // ---------- FEEDBACK ----------
  function showFeedback(isCorrect) {
    const fb = document.getElementById('miss-feedback');
    if (!fb) return;
    fb.className = 'miss-feedback';
    fb.classList.add(isCorrect ? 'miss-fb-success' : 'miss-fb-retry');
    fb.innerHTML = isCorrect
      ? '<span>✅</span> <span>أحسنت يا بطل! هذا هو الرقم الناقص</span>'
      : '<span>🤔</span> <span>لا بأس، سنتعلم معًا</span>';
  }

  function updateMascot(isCorrect) {
    const el = document.getElementById('miss-mascot-text');
    if (!el) return;
    const good = ['!أحسنت يا بطل','!رائع! إجابتك صحيحة','!أنت نجم الأرقام','!ممتاز! اكتشفت الرقم'];
    const retry = ['!حاول مرة أخرى','!قريب جدًا، جرّب من جديد','!لا بأس، سنتعلم معًا','!انظر للأرقام وجرب'];
    el.textContent = isCorrect
      ? good[Math.floor(Math.random()*good.length)]
      : retry[Math.floor(Math.random()*retry.length)];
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

  function animateSeq() {
    document.querySelectorAll('.miss-item').forEach((el, i) => {
      el.style.animationDelay = `${i * 0.1}s`;
    });
  }

  // ---------- COMPLETE ----------
  function completeLevel() {
    let earnedStars = 1;
    if (firstTryCount >= 9) earnedStars = 3;
    else if (firstTryCount >= 6) earnedStars = 2;
    else if (firstTryCount >= 3) earnedStars = 1;
    else earnedStars = 0;

    questions.forEach(q => Levels.markNumberLearned(q.missingNum));
    if (levelDef) Levels.updateLevelProgress(levelDef.id, earnedStars);

    let msg;
    if (firstTryCount >= 9) msg = `ممتاز! وجدت ${firstTryCount} من ${TOTAL_QUESTIONS} أرقام 🏆`;
    else if (firstTryCount >= 6) msg = `جيد! وجدت ${firstTryCount} من ${TOTAL_QUESTIONS} أرقام 🌟`;
    else msg = `حاول مرة أخرى! وجدت ${firstTryCount} من ${TOTAL_QUESTIONS} 💪`;

    window.NumbersGame.showReward(earnedStars, msg);
  }

  return { start, get levelDef() { return levelDef; } };
})();
