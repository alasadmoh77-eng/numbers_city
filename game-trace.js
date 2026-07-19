/**
 * game-trace.js - Number Tracing Mode (تتبع الأرقام) with quality detection
 *
 *  - Shows a large outline number as a tracing guide
 *  - Canvas overlay for finger/mouse drawing
 *  - Tracks points inside/outside guide area
 *  - Quality check: accepts if mostly on-guide, shows retry if scribbling outside
 *  - Clear, Done, Next/Prev navigation
 */
const GameTrace = (() => {
  const area = () => document.getElementById('game-area');

  // Quality thresholds (forgiving for children)
  const MIN_POINTS = 20;
  const MIN_DISTANCE = 120;
  const MAX_OUTSIDE_RATIO = 0.45;

  let levelDef = null;
  let numbers = [];
  let currentIdx = 0;
  let canvas = null;
  let ctx = null;
  let drawing = false;
  let hasDrawn = false;
  let tracedCount = 0;

  // Point tracking
  let insidePoints = 0;
  let outsidePoints = 0;
  let totalPoints = 0;
  let totalDistance = 0;
  let lastX = 0;
  let lastY = 0;
  let retryShown = false;

  // ---------- START ----------
  function start(level) {
    if (!area()) return;
    levelDef = level;
    numbers = Levels.getNumbersInRange(level.numRange[0], level.numRange[1]);
    currentIdx = 0;
    tracedCount = 0;
    render();
  }

  // ---------- RESET TRACKING ----------
  function resetTracking() {
    insidePoints = 0;
    outsidePoints = 0;
    totalPoints = 0;
    totalDistance = 0;
    retryShown = false;
    hasDrawn = false;
  }

  // ---------- RENDER ----------
  function render() {
    const a = area();
    if (!a) return;
    const nd = numbers[currentIdx];
    if (!nd) return;
    resetTracking();

    a.innerHTML = buildHTML(nd);
    setupCanvas();
    wireEvents();
  }

  function buildHTML(nd) {
    const total = numbers.length;
    const pct = Math.round(((currentIdx + 1) / total) * 100);
    const isFirst = currentIdx === 0;
    const isLast  = currentIdx === total - 1;

    return `
      <div class="trace-progress-wrap">
        <span class="trace-progress-label">الرقم ${currentIdx + 1} من ${total}</span>
        <div class="progress-bar">
          <div class="progress-bar-fill" style="width:${pct}%"></div>
        </div>
        <span class="trace-count">✏️ ${tracedCount} / ${total}</span>
      </div>

      <p class="trace-instruction">تتبع الرقم بإصبعك</p>

      <div class="trace-canvas-wrap" id="trace-canvas-wrap">
        <span class="trace-guide" id="trace-guide">${nd.digit}</span>
        <canvas id="trace-canvas"></canvas>
      </div>

      <h3 class="trace-name">${nd.name}</h3>

      <div class="trace-buttons">
        <button class="btn btn-ghost" id="btn-clear" title="مسح">
          🧹 مسح
        </button>
        <button class="btn btn-primary" id="btn-done" title="انتهيت">
          ✓ تم
        </button>
        <button class="btn btn-ghost ${isLast ? 'btn-disabled' : ''}"
                id="btn-next-trace" ${isLast ? 'disabled' : ''}>
          التالي ▶
        </button>
      </div>

      <div class="trace-prev-row">
        ${!isFirst ? `<button class="btn btn-ghost" id="btn-prev-trace">◀ السابق</button>` : ''}
      </div>

      <div class="trace-feedback hidden" id="trace-feedback"></div>

      <div class="trace-mascot-msg">
        <span class="trace-mascot-avatar">🐰</span>
        <span class="trace-mascot-text" id="trace-mascot-text">
          !ارسم الرقم ${nd.name} على الشكل
        </span>
      </div>

      ${isLast ? `
        <button class="btn btn-primary btn-xl" id="btn-finish-trace">
          🎉 أنهيت كل الأرقام! <span class="btn-icon">🏆</span>
        </button>
      ` : ''}
    `;
  }

  // ---------- CANVAS SETUP ----------
  function setupCanvas() {
    canvas = document.getElementById('trace-canvas');
    if (!canvas) return;

    const wrap = document.getElementById('trace-canvas-wrap');
    if (!wrap) return;

    const rect = wrap.getBoundingClientRect();
    const size = Math.min(rect.width, rect.height, 320);
    const dpr = window.devicePixelRatio || 1;

    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = size + 'px';
    canvas.style.height = size + 'px';

    ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.strokeStyle = '#FF7043';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  // ---------- POINT CHECK ----------
  function isPointInsideGuide(x, y) {
    const guide = document.getElementById('trace-guide');
    if (!guide || !canvas) return true; // forgiving if elements missing

    const guideRect = guide.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    
    // Get padding based on parent settings difficulty
    const difficulty = typeof Levels !== 'undefined' ? Levels.getTracingDifficulty() : 'easy';
    let padding = 50; // normal
    if (difficulty === 'easy') padding = 65; // very forgiving
    else if (difficulty === 'hard') padding = 25; // strict outline tracing

    const left   = guideRect.left - canvasRect.left - padding;
    const right  = guideRect.right - canvasRect.left + padding;
    const top    = guideRect.top - canvasRect.top - padding;
    const bottom = guideRect.bottom - canvasRect.top + padding;

    return x >= left && x <= right && y >= top && y <= bottom;
  }

  // ---------- DRAWING EVENTS ----------
  function getPos(e) {
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  }

  function startDraw(e) {
    e.preventDefault();
    drawing = true;
    hasDrawn = true;
    const pos = getPos(e);
    lastX = pos.x;
    lastY = pos.y;
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    // Count first point
    trackPoint(pos.x, pos.y);
  }

  function draw(e) {
    if (!drawing) return;
    e.preventDefault();
    const pos = getPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);

    // Track point
    trackPoint(pos.x, pos.y);
    lastX = pos.x;
    lastY = pos.y;
  }

  function endDraw(e) {
    if (!drawing) return;
    drawing = false;
    ctx.beginPath();
  }

  function trackPoint(x, y) {
    totalPoints++;
    const dx = x - lastX;
    const dy = y - lastY;
    totalDistance += Math.sqrt(dx * dx + dy * dy);
    if (isPointInsideGuide(x, y)) {
      insidePoints++;
    } else {
      outsidePoints++;
    }
  }

  // ---------- CLEAR ----------
  function clearCanvas() {
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    resetTracking();

    // Hide any feedback
    const fb = document.getElementById('trace-feedback');
    if (fb) fb.className = 'trace-feedback hidden';

    // Re-enable done button
    const doneBtn = document.getElementById('btn-done');
    if (doneBtn) { doneBtn.disabled = false; doneBtn.style.opacity = '1'; }

    updateMascotNormal();

    UI.showToast('تم مسح الرسم ✨', 1000);
  }

  // ---------- QUALITY CHECK ----------
  function checkTraceQuality() {
    if (totalPoints < MIN_POINTS) return 'too_little';
    
    const nd = numbers[currentIdx];
    const baseMinDistance = minDistanceForNumber(nd ? nd.id : 1);
    
    // Adjust minimum distance by difficulty
    const difficulty = typeof Levels !== 'undefined' ? Levels.getTracingDifficulty() : 'easy';
    let minDistance = baseMinDistance;
    if (difficulty === 'easy') minDistance = baseMinDistance * 0.8;
    else if (difficulty === 'hard') minDistance = baseMinDistance * 1.25;

    if (totalDistance < minDistance) return 'too_little';

    const validPoints = insidePoints + outsidePoints;
    if (validPoints === 0) return 'too_little';

    // Adjust max outside ratio by difficulty
    let maxOutsideRatio = 0.45; // normal
    if (difficulty === 'easy') maxOutsideRatio = 0.55; // very forgiving of scribbling outside
    else if (difficulty === 'hard') maxOutsideRatio = 0.25; // must be mostly on-outline

    const outsideRatio = outsidePoints / validPoints;
    if (outsideRatio > maxOutsideRatio) return 'outside';

    return 'good';
  }

  function minDistanceForNumber(num) {
    // Bigger numbers need slightly more drawing
    return num <= 5 ? 100 : num <= 10 ? 120 : 140;
  }

  // ---------- WIRE EVENTS ----------
  function wireEvents() {
    canvas = document.getElementById('trace-canvas');
    if (!canvas) return;

    canvas.addEventListener('mousedown', startDraw);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', endDraw);
    canvas.addEventListener('mouseleave', endDraw);

    canvas.addEventListener('touchstart', startDraw, { passive: false });
    canvas.addEventListener('touchmove', draw, { passive: false });
    canvas.addEventListener('touchend', endDraw);

    document.getElementById('btn-clear')?.addEventListener('click', clearCanvas);

    // Done button - quality check
    document.getElementById('btn-done')?.addEventListener('click', () => {
      const nd = numbers[currentIdx];
      const quality = checkTraceQuality();

      if (quality === 'too_little') {
        showTooLittleFeedback();
        return;
      }

      if (quality === 'outside') {
        showRetryFeedback(nd);
        return;
      }

      // Quality is good
      onNumberTraced();
    });

    document.getElementById('btn-next-trace')?.addEventListener('click', () => {
      if (currentIdx < numbers.length - 1) {
        currentIdx++;
        render();
        window.scrollTo(0, 0);
      }
    });

    document.getElementById('btn-prev-trace')?.addEventListener('click', () => {
      if (currentIdx > 0) {
        currentIdx--;
        render();
        window.scrollTo(0, 0);
      }
    });

    document.getElementById('btn-finish-trace')?.addEventListener('click', () => {
      if (tracedCount === 0) {
        UI.showToast('تتبع رقم واحد على الأقل ⭐', 2000);
        return;
      }
      completeLevel();
    });
  }

  // ---------- FEEDBACK ----------
  function showTooLittleFeedback() {
    const fb = document.getElementById('trace-feedback');
    if (!fb) return;
    fb.className = 'trace-feedback trace-fb-retry';
    fb.innerHTML = '<span>✏️</span> <span>ارسم فوق الرقم يا بطل</span>';
    updateMascotText('!تابع التتبع حتى النهاية');
  }

  function showRetryFeedback(nd) {
    if (retryShown) return; // prevent spamming
    retryShown = true;

    const fb = document.getElementById('trace-feedback');
    if (!fb) return;
    fb.className = 'trace-feedback trace-fb-retry';
    fb.innerHTML = '<span>🔄</span> <span>حاول مرة أخرى يا بطل، ارسم فوق الرقم</span>';

    updateMascotText('!اضغط مسح وجرّب من جديد');

    AudioManager.playWrong();
    AudioManager.speakEncouragement(false);

    // Auto-clear after 1.5s to let child retry
    setTimeout(() => {
      if (!hasDrawn) return; // already cleared
      clearCanvas();
    }, 1500);
  }

  // ---------- SUCCESS ----------
  function onNumberTraced() {
    if (!hasDrawn) return;
    hasDrawn = false;
    const nd = numbers[currentIdx];
    tracedCount++;
    Levels.markNumberLearned(nd.id);

    const fb = document.getElementById('trace-feedback');
    if (fb) {
      fb.className = 'trace-feedback trace-fb-success';
      fb.innerHTML = '<span>✅</span> <span>أحسنت! تتبعت الرقم بنجاح</span>';
    }

    AudioManager.playSuccess();
    AudioManager.speakEncouragement(true);

    if (canvas) {
      canvas.style.pointerEvents = 'none';
      canvas.style.opacity = '0.6';
    }

    const doneBtn = document.getElementById('btn-done');
    if (doneBtn) { doneBtn.disabled = true; doneBtn.style.opacity = '0.6'; }

    const nextBtn = document.getElementById('btn-next-trace');
    if (nextBtn && currentIdx < numbers.length - 1) {
      nextBtn.classList.add('btn-bounce');
    }

    updateMascotText(`!رائع! رسمت الرقم ${nd.name}`);

    // Auto-advance after 1.2s
    setTimeout(() => {
      if (currentIdx < numbers.length - 1) {
        currentIdx++;
        render();
        window.scrollTo(0, 0);
      }
    }, 1200);
  }

  // ---------- MASCOT HELPERS ----------
  function updateMascotText(msg) {
    const el = document.getElementById('trace-mascot-text');
    if (el) el.textContent = msg;
  }

  function updateMascotNormal() {
    const nd = numbers[currentIdx];
    if (nd) updateMascotText(`!ارسم الرقم ${nd.name} على الشكل`);
  }

  // ---------- COMPLETE ----------
  function completeLevel() {
    numbers.forEach(n => Levels.markNumberLearned(n.id));

    const total = numbers.length;
    let earnedStars = 1;
    if (tracedCount >= total) earnedStars = 3;
    else if (tracedCount >= total * 0.6) earnedStars = 2;
    else if (tracedCount >= 1) earnedStars = 1;

    if (levelDef) Levels.updateLevelProgress(levelDef.id, earnedStars);

    const msg = tracedCount >= total
      ? `ممتاز! تتبعت كل ${total} أرقام 🎨`
      : `جيد! تتبعت ${tracedCount} من ${total} أرقام ✏️`;

    window.NumbersGame.showReward(earnedStars, msg);
  }

  return { start, get levelDef() { return levelDef; } };
})();
