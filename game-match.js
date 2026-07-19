/**
 * game-match.js - Match Number to Quantity Mode (توصيل الأرقام)
 *
 * 10 questions per round:
 *  - Shows a BIG target number at top
 *  - Shows 3 object-group cards (one correct, two wrong)
 *  - Child taps the card with matching quantity
 *  - Gentle feedback, no punishment
 */
const GameMatch = (() => {
  const area = () => document.getElementById('game-area');
  const TOTAL_QUESTIONS = 10;

  let levelDef = null;
  let numbers = [];
  let questions = [];
  let currentQ = 0;
  let firstTryCount = 0;
  let score = 0;

  // Variety emoji pool for wrong cards
  const DEFAULT_EMOJIS = ['🍎','⭐','🌸','🐰','🎈','🐣','🌈','🍬','🦋','🐟','🌻','🍇','🚗','🏀','🐶','🌺','🦄','🎵','🍕','🌙'];

  function getWorldEmojis() {
    if (!levelDef) return DEFAULT_EMOJIS;
    const world = Levels.getWorldById(levelDef.worldId);
    return world && world.objects ? world.objects : DEFAULT_EMOJIS;
  }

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
      if (pool.length === 0) pool.push(...numbers);
      const idx = Math.floor(Math.random() * pool.length);
      const numData = pool.splice(idx, 1)[0];
      const target = numData.id;

      const wrongNums = generateWrongNumbers(target);
      const cards = buildCards(target, wrongNums);

      qs.push({ numData, target, cards, answered: false, firstTry: true });
    }
    return qs;
  }

  function generateWrongNumbers(correct) {
    const min = numbers[0].id;
    const max = numbers[numbers.length - 1].id;
    const range = max - min;
    const offsets = range <= 5
      ? [-2, -1, 1, 2]
      : [-3, -2, -1, 1, 2, 3];

    const wrong = [];
    const shuffled = [...offsets].sort(() => Math.random() - 0.5);

    for (const off of shuffled) {
      if (wrong.length >= 2) break;
      const c = correct + off;
      if (c >= min && c <= max && c !== correct && !wrong.includes(c)) {
        wrong.push(c);
      }
    }

    while (wrong.length < 2) {
      const c = min + Math.floor(Math.random() * (max - min + 1));
      if (c !== correct && !wrong.includes(c)) wrong.push(c);
    }

    return wrong;
  }

  function buildCards(target, wrongNums) {
    const cards = [];
    const usedEmojis = new Set();

    // Correct card
    const correctEmoji = Levels.getNumberData(target)?.emoji || '🍎';
    usedEmojis.add(correctEmoji);
    cards.push({ qty: target, emoji: correctEmoji, isCorrect: true });

    // Wrong cards with different emojis
    for (const w of wrongNums) {
      let emoji = pickDistinctEmoji(usedEmojis);
      usedEmojis.add(emoji);
      cards.push({ qty: w, emoji, isCorrect: false });
    }

    return cards.sort(() => Math.random() - 0.5);
  }

  function pickDistinctEmoji(used) {
    const pool = getWorldEmojis();
    const available = pool.filter(e => !used.has(e));
    if (available.length === 0) return pool[Math.floor(Math.random() * pool.length)];
    return available[Math.floor(Math.random() * available.length)];
  }

  // ---------- RENDER QUESTION ----------
  function renderQuestion() {
    const a = area();
    if (!a) return;

    const q = questions[currentQ];
    if (!q) return;

    const pct = Math.round(((currentQ + 1) / TOTAL_QUESTIONS) * 100);
    const nd = q.numData;
    const useCompact = q.target > 10;

    a.innerHTML = buildHTML(q, nd, pct, useCompact);
    wireEvents();
    staggerEntrance(a);
    AudioManager.speakNumber(nd.id);
  }

  function buildHTML(q, nd, pct, useCompact) {
    return `
      <div class="match-progress-wrap">
        <span class="match-progress-label">السؤال ${UI.toArabicDigits(currentQ + 1)} من ${UI.toArabicDigits(TOTAL_QUESTIONS)}</span>
        <div class="progress-bar">
          <div class="progress-bar-fill" style="width:${pct}%"></div>
        </div>
        <span class="match-score">⭐ ${UI.toArabicDigits(score)} / ${UI.toArabicDigits(currentQ)}</span>
      </div>

      <div class="match-target-zone">
        <div class="match-target-card" id="match-target">
          <span class="match-target-digit">${nd.digit}</span>
          <span class="match-target-name">${nd.name}</span>
        </div>
        <p class="match-hint">اختر البطاقة التي فيها ${nd.digit} أشياء</p>
      </div>

      <div class="match-cards-row">
        ${q.cards.map((c, i) => buildCardHTML(c, i, useCompact)).join('')}
      </div>

      <div class="match-feedback hidden" id="match-feedback"></div>

      <div class="match-mascot-msg">
        <span class="match-mascot-avatar">🐰</span>
        <span class="match-mascot-text" id="match-mascot-text">${initialMessage()}</span>
      </div>
    `;
  }

  function buildCardHTML(card, index, compact) {
    const objectsHTML = buildObjectsHTML(card.qty, card.emoji, compact);
    return `
      <button class="match-card" data-correct="${card.isCorrect}" data-index="${index}">
        <div class="match-card-objects">${objectsHTML}</div>
      </button>
    `;
  }

  function buildObjectsHTML(count, emoji, compact) {
    const rowSize = compact ? 6 : 5;
    let html = '';
    // Build in rows for readability
    const rows = [];
    for (let i = 0; i < count; i++) {
      if (i % rowSize === 0) rows.push([]);
      rows[rows.length - 1].push(i);
    }

    for (const row of rows) {
      html += '<div class="match-object-row">';
      for (const idx of row) {
        html += `<span class="match-object ${compact ? 'match-object-sm' : ''}">${emoji}</span>`;
      }
      html += '</div>';
    }
    return html;
  }

  // ---------- WIRE EVENTS ----------
  function wireEvents() {
    document.querySelectorAll('.match-card').forEach(card => {
      card.addEventListener('click', () => {
        if (questions[currentQ].answered) return;
        const isCorrect = card.dataset.correct === 'true';
        handleAnswer(isCorrect, card);
      });
    });
  }

  // ---------- HANDLE ANSWER ----------
  function handleAnswer(isCorrect, cardEl) {
    const q = questions[currentQ];

    if (isCorrect) {
      cardEl.classList.add('match-card-correct');
      UI.sparkleAtElement(cardEl, 12);

      if (q.firstTry) { firstTryCount++; score++; }
      q.answered = true;

      showFeedback(true);
      updateMascot(true);
      AudioManager.playSuccess();
      AudioManager.speakEncouragement(true);

      // Highlight all cards
      document.querySelectorAll('.match-card').forEach(c => {
        c.disabled = true;
        if (c.dataset.correct === 'true') c.classList.add('match-card-correct');
        else c.style.opacity = '0.5';
      });

      setTimeout(() => advanceQuestion(), 1800);

    } else {
      cardEl.classList.add('match-card-wrong');
      q.firstTry = false;

      showFeedback(false);
      updateMascot(false);
      AudioManager.playWrong();
      AudioManager.speakEncouragement(false);

      setTimeout(() => {
        cardEl.classList.remove('match-card-wrong');
        cardEl.disabled = true;
        cardEl.style.opacity = '0.4';
      }, 600);
    }
  }

  // ---------- FEEDBACK & MASCOT ----------
  function showFeedback(isCorrect) {
    const fb = document.getElementById('match-feedback');
    if (!fb) return;

    fb.className = 'match-feedback';
    if (isCorrect) {
      fb.classList.add('match-fb-success');
      fb.innerHTML = '<span>✅</span> <span>أحسنت يا بطل! إجابتك صحيحة</span>';
    } else {
      fb.classList.add('match-fb-retry');
      fb.innerHTML = '<span>🤔</span> <span>لا بأس، سنتعلم معًا</span>';
    }
  }

  function updateMascot(isCorrect) {
    const el = document.getElementById('match-mascot-text');
    if (!el) return;
    const good = ['!أحسنت يا بطل','!رائع! إجابتك صحيحة','!أنت نجم الأرقام','!برافو! وصلتها صح'];
    const retry = ['!حاول مرة أخرى','!قريب جدًا، جرّب من جديد','!لا بأس، سنتعلم معًا','!جرّب مرة ثانية'];
    el.textContent = isCorrect
      ? good[Math.floor(Math.random() * good.length)]
      : retry[Math.floor(Math.random() * retry.length)];
  }

  function initialMessage() {
    return ['!أين المجموعة الصحيحة؟','!وصل الرقم مع الكمية','!ابحث عن العدد الصحيح','!أي مجموعة تطابق الرقم؟'][Math.floor(Math.random() * 4)];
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

  // ---------- STAGGER ENTRANCE ----------
  function staggerEntrance(container) {
    // Number card pop-in
    const target = container.querySelector('#match-target');
    if (target) {
      target.style.animation = 'none';
      void target.offsetWidth;
      target.style.animation = 'lnNumberPop 0.45s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards';
    }
    // Stagger object appearances
    const objects = container.querySelectorAll('.match-object, .match-object-sm');
    objects.forEach((obj, i) => {
      obj.style.animationDelay = `${i * 0.04}s`;
    });
  }

  // ---------- COMPLETE ----------
  function completeLevel() {
    let earnedStars = 1;
    if (firstTryCount >= 9) earnedStars = 3;
    else if (firstTryCount >= 6) earnedStars = 2;
    else if (firstTryCount >= 3) earnedStars = 1;
    else earnedStars = 0;

    questions.forEach(q => Levels.markNumberLearned(q.target));
    if (levelDef) Levels.updateLevelProgress(levelDef.id, earnedStars);

    let msg;
    if (firstTryCount >= 9) msg = `ممتاز! أجبت ${firstTryCount} من ${TOTAL_QUESTIONS} صحيحة 🏆`;
    else if (firstTryCount >= 6) msg = `جيد! أجبت ${firstTryCount} من ${TOTAL_QUESTIONS} صحيحة 🌟`;
    else msg = `حاول مرة أخرى! أجبت ${firstTryCount} من ${TOTAL_QUESTIONS} صحيحة 💪`;

    window.NumbersGame.showReward(earnedStars, msg);
  }

  return { start, get levelDef() { return levelDef; } };
})();
