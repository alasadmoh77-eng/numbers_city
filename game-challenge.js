/**
 * game-challenge.js - World Challenge Mode (تحدي العالم)
 *
 * 10 mixed questions from all 5 quiz types (recognize, count, match, order, missing).
 * Each question randomly picks a type. Tests all skills in one round.
 * Unlocks after completing all 6 other modes in the world.
 */
const GameChallenge = (() => {
  const area = () => document.getElementById('game-area');
  const TOTAL_QUESTIONS = 10;
  const QUESTION_TYPES = ['count', 'match', 'order', 'missing', 'recognize'];

  let levelDef = null;
  let numbers = [];
  let questions = [];
  let currentQ = 0;
  let firstTryCount = 0;
  let score = 0;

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

  // ---------- GENERATE ----------
  function generateQuestions() {
    const qs = [];
    // 2 questions of each type
    for (let i = 0; i < 2; i++) {
      QUESTION_TYPES.forEach(type => {
        qs.push({ type, numData: pickRandomNumber() });
      });
    }
    // Shuffle
    return qs.sort(() => Math.random() - 0.5);
  }

  function pickRandomNumber() {
    return numbers[Math.floor(Math.random() * numbers.length)];
  }

  // ---------- RENDER QUESTION ----------
  function renderQuestion() {
    const a = area();
    if (!a) return;
    const q = questions[currentQ];
    if (!q) return;
    const pct = Math.round(((currentQ + 1) / TOTAL_QUESTIONS) * 100);
    const nd = q.numData;

    switch (q.type) {
      case 'count':    renderCount(a, q, nd, pct); break;
      case 'match':    renderMatch(a, q, nd, pct); break;
      case 'order':    renderOrder(a, q, nd, pct); break;
      case 'missing':  renderMissing(a, q, nd, pct); break;
      case 'recognize':renderRecognize(a, q, nd, pct); break;
    }
  }

  // ---------- COUNT ----------
  function renderCount(a, q, nd, pct) {
    const count = nd.id;
    const useCompact = count > 10;
    const choices = generateChoices(count, 3);
    const objectsHTML = buildObjectsHTML(count, nd.emoji, useCompact);

    a.innerHTML = buildBaseHTML(pct, 'كم عدد العناصر؟', `
      <div class="challenge-objects-zone">
        ${objectsHTML}
      </div>
      <div class="challenge-choices">
        ${choices.map(c => {
          const d = Levels.getNumberData(c);
          return `<button class="challenge-choice-btn" data-value="${c}">
            <span class="challenge-digit">${d ? d.digit : c}</span>
            <span class="challenge-name">${d ? d.name : ''}</span>
          </button>`;
        }).join('')}
      </div>
    `);

    wireChoices(q.type, count);
    staggerObjects(a, '.count-object, .count-object-sm');
  }

  // ---------- MATCH ----------
  function renderMatch(a, q, nd, pct) {
    const target = nd.id;
    const cards = buildMatchCards(target);

    a.innerHTML = buildBaseHTML(pct, `أي بطاقة فيها ${nd.digit} أشياء؟`, `
      <div class="challenge-target">
        <span class="challenge-target-digit">${nd.digit}</span>
      </div>
      <div class="challenge-cards-row">
        ${cards.map(c => buildMatchCardHTML(c)).join('')}
      </div>
    `);

    wireMatchCards(q.type, target);
    staggerObjects(a, '.match-object, .match-object-sm');
  }

  // ---------- ORDER ----------
  function renderOrder(a, q, nd, pct) {
    const count = numbers.length <= 5 ? 4 : 5;
    const picks = [];
    const pool = [...numbers];
    for (let i = 0; i < count; i++) {
      const idx = Math.floor(Math.random() * pool.length);
      picks.push(pool.splice(idx, 1)[0]);
    }
    picks.sort((a, b) => a.id - b.id);
    const correct = picks.map(p => p.id);
    const shuffled = [...picks].sort(() => Math.random() - 0.5);

    q.orderData = { cards: shuffled, correct, selected: [] };

    a.innerHTML = buildBaseHTML(pct, 'رتّب الأرقام من الأصغر إلى الأكبر', `
      <div class="challenge-order-cards" id="order-cards">
        ${shuffled.map((c, i) => `
          <button class="challenge-order-card" data-id="${c.id}" data-idx="${i}" style="animation-delay:${i * 0.06}s">
            <span class="challenge-order-digit">${c.digit}</span>
          </button>
        `).join('')}
      </div>
      <div class="challenge-selected-row" id="selected-row"></div>
      <div class="challenge-actions">
        <button class="btn btn-primary" id="btn-check-order">✓ تحقق</button>
        <button class="btn btn-ghost" id="btn-clear-order">🔄 مسح</button>
      </div>
    `);

    wireOrder(q);
    staggerOrderCards(a);
  }

  // ---------- MISSING ----------
  function renderMissing(a, q, nd, pct) {
    const seqLength = numbers.length <= 5 ? 4 : 5;
    const min = numbers[0].id;
    const max = numbers[numbers.length - 1].id;
    const maxStart = Math.max(min, max - seqLength + 1);
    const start = min + Math.floor(Math.random() * (maxStart - min + 1));
    const seq = [];
    for (let j = 0; j < seqLength; j++) seq.push(start + j);
    const missingPos = 1 + Math.floor(Math.random() * (seqLength - 2));
    const missingNum = seq[missingPos];
    const choices = generateChoices(missingNum, 3);

    q.missingData = { seq, missingPos, missingNum };

    a.innerHTML = buildBaseHTML(pct, 'اختر الرقم الناقص في التسلسل', `
      <div class="challenge-seq">
        ${seq.map((num, idx) => {
          if (idx === missingPos) {
            return '<span class="challenge-item challenge-missing">؟</span>';
          }
          const d = Levels.getNumberData(num);
          return `<span class="challenge-item">${d ? d.digit : num}</span>`;
        }).join('<span class="challenge-sep">،</span>')}
      </div>
      <div class="challenge-choices">
        ${choices.map(c => {
          const d = Levels.getNumberData(c);
          return `<button class="challenge-choice-btn" data-value="${c}">
            <span class="challenge-digit">${d ? d.digit : c}</span>
            <span class="challenge-name">${d ? d.name : ''}</span>
          </button>`;
        }).join('')}
      </div>
    `);

    wireChoices(q.type, missingNum);
    staggerObjects(a, '.challenge-item');
  }

  // ---------- RECOGNIZE ----------
  function renderRecognize(a, q, nd, pct) {
    const objectsHTML = buildObjectsHTML(nd.id, nd.emoji, nd.id > 10);

    a.innerHTML = buildBaseHTML(pct, 'ما هو هذا الرقم؟', `
      <div class="challenge-recognize-card">
        <span class="challenge-big-digit">${nd.digit}</span>
        <span class="challenge-big-name">${nd.name}</span>
      </div>
      <div class="challenge-objects-zone">
        ${objectsHTML}
      </div>
    `);

    // Auto-advance after 2.5s (this is a "learn" question, no wrong answer)
    setTimeout(() => {
      if (questions[currentQ].answered) return;
      handleCorrect(q);
    }, 2500);

    staggerObjects(a, '.count-object, .count-object-sm');
  }

  // ---------- SHARED HELPERS ----------
  function buildBaseHTML(pct, hint, contentHTML) {
    return `
      <div class="challenge-progress-wrap">
        <span class="challenge-progress-label">السؤال ${UI.toArabicDigits(currentQ + 1)} من ${UI.toArabicDigits(TOTAL_QUESTIONS)}</span>
        <div class="progress-bar"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
        <span class="challenge-score">⭐ ${UI.toArabicDigits(score)} / ${UI.toArabicDigits(currentQ)}</span>
      </div>
      <h3 class="challenge-hint">${hint}</h3>
      ${contentHTML}
      <div class="challenge-feedback hidden" id="challenge-feedback"></div>
      <div class="challenge-mascot-msg">
        <span class="challenge-mascot-avatar">🐰</span>
        <span class="challenge-mascot-text" id="challenge-mascot-text">!هيا نتحدى المهارات</span>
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

  function buildMatchCards(target) {
    const min = numbers[0].id;
    const max = numbers[numbers.length - 1].id;
    const range = max - min;
    const offsets = range <= 5 ? [-2, -1, 1, 2] : [-3, -2, -1, 1, 2, 3];
    const wrong = [];
    const shuffled = [...offsets].sort(() => Math.random() - 0.5);
    for (const off of shuffled) {
      if (wrong.length >= 2) break;
      const c = target + off;
      if (c >= min && c <= max && c !== target && !wrong.includes(c)) wrong.push(c);
    }
    while (wrong.length < 2) {
      const c = min + Math.floor(Math.random() * (max - min + 1));
      if (c !== target && !wrong.includes(c)) wrong.push(c);
    }

    const emojis = ['🍎','⭐','🌸','🐰','🎈','🐣','🌈','🍬','🦋','🐟','🌻','🍇'];
    const cards = [{ qty: target, emoji: emojis[Math.floor(Math.random() * emojis.length)], isCorrect: true }];
    for (const w of wrong) {
      cards.push({ qty: w, emoji: emojis[Math.floor(Math.random() * emojis.length)], isCorrect: false });
    }
    return cards.sort(() => Math.random() - 0.5);
  }

  function buildMatchCardHTML(card) {
    const objectsHTML = buildObjectsHTML(card.qty, card.emoji, card.qty > 10);
    return `<button class="challenge-match-card" data-correct="${card.isCorrect}">
      <div class="match-card-objects">${objectsHTML}</div>
    </button>`;
  }

  function generateChoices(correct, count) {
    const min = numbers[0].id;
    const max = numbers[numbers.length - 1].id;
    const choices = [correct];
    const offsets = [-3, -2, -1, 1, 2, 3].sort(() => Math.random() - 0.5);
    for (const off of offsets) {
      if (choices.length >= count) break;
      const c = correct + off;
      if (c >= min && c <= max && !choices.includes(c)) choices.push(c);
    }
    while (choices.length < count) {
      const c = min + Math.floor(Math.random() * (max - min + 1));
      if (!choices.includes(c)) choices.push(c);
    }
    return choices.sort(() => Math.random() - 0.5);
  }

  // ---------- WIRE EVENTS ----------
  function wireChoices(type, correct) {
    document.querySelectorAll('.challenge-choice-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (questions[currentQ].answered) return;
        const chosen = parseInt(btn.dataset.value);
        if (chosen === correct) {
          btn.classList.add('challenge-choice-correct');
          handleCorrect(questions[currentQ]);
        } else {
          btn.classList.add('challenge-choice-wrong');
          handleWrong(btn);
        }
      });
    });
  }

  function wireMatchCards(type, target) {
    document.querySelectorAll('.challenge-match-card').forEach(card => {
      card.addEventListener('click', () => {
        if (questions[currentQ].answered) return;
        const isCorrect = card.dataset.correct === 'true';
        if (isCorrect) {
          card.classList.add('match-card-correct');
          handleCorrect(questions[currentQ]);
        } else {
          card.classList.add('match-card-wrong');
          handleWrong(card);
        }
      });
    });
  }

  function wireOrder(q) {
    const orderData = q.orderData;
    document.querySelectorAll('.challenge-order-card').forEach(card => {
      card.addEventListener('click', () => {
        if (card.classList.contains('challenge-order-used')) return;
        const id = parseInt(card.dataset.id);
        orderData.selected.push(id);
        card.classList.add('challenge-order-used');
        updateSelectedRow(orderData.selected);
        updateMascotDuring();
      });
    });

    document.getElementById('btn-check-order')?.addEventListener('click', () => {
      if (orderData.selected.length < orderData.correct.length) {
        UI.showToast('اختر كل الأرقام أولاً ⭐', 1500);
        return;
      }
      validateOrder(orderData);
    });

    document.getElementById('btn-clear-order')?.addEventListener('click', () => {
      orderData.selected = [];
      renderQuestion();
    });
  }

  function updateSelectedRow(selected) {
    const row = document.getElementById('selected-row');
    if (!row) return;
    row.innerHTML = selected.map(numId => {
      const d = Levels.getNumberData(numId);
      return `<span class="order-chip">${d ? d.digit : numId}</span>`;
    }).join('');
  }

  function validateOrder(orderData) {
    const correct = orderData.selected.length === orderData.correct.length &&
      orderData.selected.every((v, i) => v === orderData.correct[i]);

    document.querySelectorAll('.challenge-order-card').forEach(c => c.disabled = true);
    document.getElementById('btn-check-order').disabled = true;
    document.getElementById('btn-clear-order').disabled = true;

    if (correct) {
      document.querySelectorAll('.challenge-order-card').forEach(c => c.classList.add('order-correct'));
      handleCorrect(questions[currentQ]);
    } else {
      document.querySelectorAll('.challenge-order-card').forEach(c => c.classList.add('order-wrong'));
      handleWrong(null);
    }
  }

  // ---------- ANSWER HANDLERS ----------
  function handleCorrect(q) {
    q.answered = true;
    if (q.firstTry) { firstTryCount++; score++; }
    showFeedback(true);
    updateMascotText(['!أحسنت يا بطل','!رائع! إجابتك صحيحة','!أنت نجم الأرقام'][Math.floor(Math.random()*3)]);
    AudioManager.playSuccess();
    AudioManager.speakEncouragement(true);
    disableAllChoices();
    setTimeout(() => advanceQuestion(), 1600);
  }

  function handleWrong(btn) {
    const q = questions[currentQ];
    q.firstTry = false;
    showFeedback(false);
    updateMascotText(['!حاول مرة أخرى','!قريب جدًا، جرّب من جديد','!لا بأس، سنتعلم معًا'][Math.floor(Math.random()*3)]);
    AudioManager.playWrong();
    AudioManager.speakEncouragement(false);

    if (btn) {
      setTimeout(() => {
        btn.classList.remove('challenge-choice-wrong', 'match-card-wrong');
        btn.disabled = true;
        btn.style.opacity = '0.4';
      }, 600);
    } else {
      // Order mode: full retry
      setTimeout(() => {
        renderQuestion();
      }, 1500);
    }
  }

  function disableAllChoices() {
    document.querySelectorAll('.challenge-choice-btn, .challenge-match-card, .challenge-order-card').forEach(b => {
      b.disabled = true;
    });
    const checkBtn = document.getElementById('btn-check-order');
    const clearBtn = document.getElementById('btn-clear-order');
    if (checkBtn) checkBtn.disabled = true;
    if (clearBtn) clearBtn.disabled = true;
  }

  // ---------- FEEDBACK ----------
  function showFeedback(isCorrect) {
    const fb = document.getElementById('challenge-feedback');
    if (!fb) return;
    fb.className = 'challenge-feedback';
    fb.classList.add(isCorrect ? 'challenge-fb-success' : 'challenge-fb-retry');
    fb.innerHTML = isCorrect
      ? '<span>✅</span> <span>أحسنت يا بطل! إجابتك صحيحة</span>'
      : '<span>🤔</span> <span>لا بأس، سنتعلم معًا</span>';
  }

  function updateMascotText(msg) {
    const el = document.getElementById('challenge-mascot-text');
    if (el) el.textContent = msg;
  }

  function updateMascotDuring() {
    const el = document.getElementById('challenge-mascot-text');
    if (!el) return;
    const msgs = ['!أحسنت، استمر','!جميل، التالي','!جيد، أكمل'];
    el.textContent = msgs[Math.min(questions[currentQ].orderData.selected.length - 1, msgs.length - 1)];
  }

  // ---------- STAGGER ANIMATIONS ----------
  function staggerObjects(container, selector) {
    const objects = container.querySelectorAll(selector);
    objects.forEach((obj, i) => {
      obj.style.animationDelay = `${i * 0.05}s`;
    });
  }

  function staggerOrderCards(container) {
    const cards = container.querySelectorAll('.challenge-order-card');
    cards.forEach((card, i) => {
      card.style.animationDelay = `${i * 0.06}s`;
    });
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

  // ---------- COMPLETE ----------
  function completeLevel() {
    let earnedStars = 1;
    if (firstTryCount >= 9) earnedStars = 3;
    else if (firstTryCount >= 6) earnedStars = 2;
    else if (firstTryCount >= 3) earnedStars = 1;

    questions.forEach(q => Levels.markNumberLearned(q.numData.id));
    if (levelDef) Levels.updateLevelProgress(levelDef.id, earnedStars);

    let msg;
    if (firstTryCount >= 9) msg = `ممتاز! أجبت ${UI.toArabicDigits(firstTryCount)} من ${UI.toArabicDigits(TOTAL_QUESTIONS)} صحيحة 🏆`;
    else if (firstTryCount >= 6) msg = `جيد! أجبت ${UI.toArabicDigits(firstTryCount)} من ${UI.toArabicDigits(TOTAL_QUESTIONS)} صحيحة 🌟`;
    else msg = `حاول مرة أخرى! أجبت ${UI.toArabicDigits(firstTryCount)} من ${UI.toArabicDigits(TOTAL_QUESTIONS)} صحيحة 💪`;

    window.NumbersGame.showReward(earnedStars, msg);
  }

  return { start, get levelDef() { return levelDef; } };
})();
