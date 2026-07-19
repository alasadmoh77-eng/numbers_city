/**
 * game-order.js - Arrange Numbers Mode (ترتيب الأرقام)
 *
 * 10 rounds:
 *  - Shows 4-5 shuffled number cards
 *  - Child taps cards into selected-order panel
 *  - Check / Clear buttons
 *  - Gentle feedback, retry on wrong
 */
const GameOrder = (() => {
  const area = () => document.getElementById('game-area');
  const TOTAL_ROUNDS = 10;

  let levelDef = null;
  let numbers = [];
  let rounds = [];
  let currentR = 0;
  let firstTryCount = 0;
  let score = 0;
  let selectedOrder = [];
  let cardCount = 4;

  // ---------- START ----------
  function start(level) {
    if (!area()) return;
    levelDef = level;
    numbers = Levels.getNumbersInRange(level.numRange[0], level.numRange[1]);
    currentR = 0;
    score = 0;
    firstTryCount = 0;
    selectedOrder = [];
    cardCount = numbers.length <= 5 ? 4 : 5;
    rounds = generateRounds();
    renderRound();
  }

  function generateRounds() {
    const rs = [];
    const pool = [...numbers];
    for (let i = 0; i < TOTAL_ROUNDS; i++) {
      if (pool.length < cardCount) pool.push(...numbers);
      const picks = [];
      for (let j = 0; j < cardCount; j++) {
        const idx = Math.floor(Math.random() * pool.length);
        picks.push(pool.splice(idx, 1)[0]);
      }
      picks.sort((a, b) => a.id - b.id);
      const correct = picks.map(p => p.id);
      const shuffled = [...picks].sort(() => Math.random() - 0.5);
      rs.push({ cards: shuffled, correct, firstTry: true });
    }
    return rs;
  }

  // ---------- RENDER ----------
  function renderRound() {
    const a = area();
    if (!a) return;
    const r = rounds[currentR];
    selectedOrder = [];
    const pct = Math.round(((currentR + 1) / TOTAL_ROUNDS) * 100);

    a.innerHTML = `
      <div class="order-progress-wrap">
        <span class="order-progress-label">السؤال ${UI.toArabicDigits(currentR + 1)} من ${UI.toArabicDigits(TOTAL_ROUNDS)}</span>
        <div class="progress-bar"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
        <span class="order-score">⭐ ${UI.toArabicDigits(score)} / ${UI.toArabicDigits(currentR)}</span>
      </div>

      <h3 class="order-hint">اضغط على الأرقام بالترتيب من الأصغر إلى الأكبر</h3>

      <div class="order-cards-grid" id="order-cards">
        ${r.cards.map((nd, i) => `
          <button class="order-card" data-id="${nd.id}" data-idx="${i}" style="animation-delay:${i * 0.08}s">
            <span class="order-digit">${nd.digit}</span>
            <span class="order-name">${nd.name}</span>
          </button>
        `).join('')}
      </div>

      <div class="order-selected-panel">
        <div class="order-selected-label">اختيارك:</div>
        <div class="order-selected-row" id="order-selected-row"></div>
      </div>

      <div class="order-actions">
        <button class="btn btn-primary" id="btn-check-order">✓ تحقق</button>
        <button class="btn btn-ghost" id="btn-clear-order">🔄 مسح الاختيار</button>
      </div>

      <div class="order-feedback hidden" id="order-feedback"></div>

      <div class="order-mascot-msg">
        <span class="order-mascot-avatar">🐰</span>
        <span class="order-mascot-text" id="order-mascot-text">!اضغط على الأرقام بالترتيب</span>
      </div>
    `;

    wireEvents();
  }

  // ---------- WIRE ----------
  function wireEvents() {
    // Card taps
    document.querySelectorAll('.order-card').forEach(card => {
      card.addEventListener('click', () => {
        if (card.classList.contains('order-selected')) return;
        const id = parseInt(card.dataset.id);
        selectCard(id, card);
      });
    });

    // Check button
    document.getElementById('btn-check-order')?.addEventListener('click', () => {
      if (selectedOrder.length < cardCount) {
        UI.showToast('اختر كل الأرقام أولاً ⭐', 1500);
        return;
      }
      validate();
    });

    // Clear button
    document.getElementById('btn-clear-order')?.addEventListener('click', () => {
      selectedOrder = [];
      renderRound();
    });
  }

  function selectCard(numId, cardEl) {
    selectedOrder.push(numId);
    cardEl.classList.add('order-selected');
    UI.sparkleAtElement(cardEl, 4);
    updateSelectedRow();
    updateMascotDuring();
  }

  function updateSelectedRow() {
    const row = document.getElementById('order-selected-row');
    if (!row) return;
    row.innerHTML = selectedOrder.map(numId => {
      const nd = Levels.getNumberData(numId);
      return `<span class="order-chip">${nd ? nd.digit : numId}</span>`;
    }).join('');
  }

  // ---------- VALIDATE ----------
  function validate() {
    const r = rounds[currentR];
    const isCorrect = arraysEqual(selectedOrder, r.correct);

    document.querySelectorAll('.order-card').forEach(c => c.disabled = true);
    document.getElementById('btn-check-order').disabled = true;
    document.getElementById('btn-clear-order').disabled = true;

    if (isCorrect) {
      document.querySelectorAll('.order-card').forEach(c => c.classList.add('order-correct'));
      if (r.firstTry) { firstTryCount++; score++; }
      showFeedback(true);
      updateMascotDone(true);
      AudioManager.playSuccess();
      AudioManager.speakEncouragement(true);
      setTimeout(() => advanceRound(), 1800);
    } else {
      document.querySelectorAll('.order-card').forEach(c => c.classList.add('order-wrong'));
      r.firstTry = false;
      showFeedback(false);
      updateMascotDone(false);
      AudioManager.playWrong();
      AudioManager.speakEncouragement(false);
      setTimeout(() => {
        selectedOrder = [];
        renderRound();
      }, 1500);
    }
  }

  function arraysEqual(a, b) {
    return a.length === b.length && a.every((v, i) => v === b[i]);
  }

  // ---------- FEEDBACK ----------
  function showFeedback(isCorrect) {
    const fb = document.getElementById('order-feedback');
    if (!fb) return;
    fb.className = 'order-feedback';
    fb.classList.add(isCorrect ? 'order-fb-success' : 'order-fb-retry');
    fb.innerHTML = isCorrect
      ? '<span>✅</span> <span>أحسنت يا بطل! الترتيب صحيح</span>'
      : '<span>🔄</span> <span>لا بأس، سنتعلم معًا</span>';
  }

  function updateMascotDuring() {
    const el = document.getElementById('order-mascot-text');
    if (!el) return;
    const msgs = ['!أحسنت، استمر','!جميل، التالي','!جيد، أكمل الترتيب','!ممتاز، وصلت للنصف'];
    el.textContent = msgs[Math.min(selectedOrder.length - 1, msgs.length - 1)];
  }

  function updateMascotDone(isCorrect) {
    const el = document.getElementById('order-mascot-text');
    if (!el) return;
    el.textContent = isCorrect
      ? ['!أحسنت يا بطل','!رائع! إجابتك صحيحة','!أنت نجم الأرقام','!برافو! ترتيب ممتاز'][Math.floor(Math.random()*4)]
      : ['!حاول مرة أخرى','!قريب جدًا، جرّب من جديد','!لا بأس، سنتعلم معًا','!انتبه للترتيب وجرب'][Math.floor(Math.random()*4)];
  }

  // ---------- ADVANCE ----------
  function advanceRound() {
    if (currentR < TOTAL_ROUNDS - 1) {
      currentR++;
      selectedOrder = [];
      renderRound();
      window.scrollTo(0, 0);
    } else {
      completeLevel();
    }
  }

  // ---------- COMPLETE ----------
  function completeLevel() {
    let earnedStars = 1;
    if (firstTryCount >= 9) earnedStars = 3;
    else if (firstTryCount >= 6) earnedStars = 2;
    else if (firstTryCount >= 3) earnedStars = 1;
    else earnedStars = 0;

    rounds.forEach(r => r.cards.forEach(nd => Levels.markNumberLearned(nd.id)));
    if (levelDef) Levels.updateLevelProgress(levelDef.id, earnedStars);

    let msg;
    if (firstTryCount >= 9) msg = `ممتاز! رتبت ${firstTryCount} من ${TOTAL_ROUNDS} صحيحة 🏆`;
    else if (firstTryCount >= 6) msg = `جيد! رتبت ${firstTryCount} من ${TOTAL_ROUNDS} صحيحة 🌟`;
    else msg = `حاول مرة أخرى! رتبت ${firstTryCount} من ${TOTAL_ROUNDS} صحيحة 💪`;

    window.NumbersGame.showReward(earnedStars, msg);
  }

  return { start, get levelDef() { return levelDef; } };
})();
