/**
 * main.js - App entry point
 * Wires all screens, worlds, categories, events
 */
(function () {
  'use strict';

  let hasInteracted = false;

  function markInteraction() {
    if (!hasInteracted) {
      hasInteracted = true;
      AudioManager.init();
    }
  }

  // ---------- WIRE SCREEN EVENTS ----------
  function wireEvents() {

    document.addEventListener('click', markInteraction, { once: true });
    document.addEventListener('touchstart', markInteraction, { once: true });

    // ---- SPLASH → HOME ----
    document.getElementById('btn-splash-start')?.addEventListener('click', () => {
      UI.clearStack();
      UI.showScreen('screen-home');
      AudioManager.speakPhrase('مرحباً بك في مدينة الأرقام!');
    });

    // ---- HOME: Play All (ابدأ اللعب) → worlds ----
    document.getElementById('btn-play-all')?.addEventListener('click', () => {
      UI.showScreen('screen-levels');
      Levels.renderWorlds();
      AudioManager.speakPhrase('اختر عالماً من العوالم');
    });

    // ---- HOME: Category cards → filtered levels ----
    document.querySelectorAll('.cat-card[data-category]').forEach(card => {
      card.addEventListener('click', () => {
        const category = card.dataset.category;
        UI.sparkleAtElement(card, 8);
        const worlds = Levels.WORLDS;
        for (const world of worlds) {
          if (!Levels.isWorldUnlocked(world.id)) continue;
          const worldLevels = Levels.getWorldLevels(world.id);
          const hasAvailable = worldLevels.some(l => l.mode === category && Levels.isLevelUnlocked(l));
          if (hasAvailable) {
            UI.showScreen('screen-levels');
            Levels.renderWorldLevels(world.id);
            return;
          }
        }
        UI.showScreen('screen-levels');
        Levels.renderWorlds();
      });
    });

    // ---- HOME: Achievements & Settings ----
    document.querySelectorAll('.cat-card[data-screen]').forEach(card => {
      card.addEventListener('click', () => {
        const screenId = card.dataset.screen;
        if (screenId === 'screen-achievements') {
          UI.showScreen('screen-achievements');
          renderAchievements();
        } else if (screenId === 'screen-settings') {
          UI.showScreen('screen-settings');
          Settings.render();
        } else if (screenId === 'screen-piano') {
          UI.showScreen('screen-piano');
          if (typeof GamePiano !== 'undefined') {
            GamePiano.init();
          }
        }
      });
    });

    // ---- LEVELS: Back button (worlds ↔ sub-levels ↔ home) ----
    const levelsBackBtn = document.getElementById('levels-back-btn');
    if (levelsBackBtn) {
      levelsBackBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (Levels.isViewingWorld()) {
          Levels.goBackToWorlds();
          levelsBackBtn.style.display = 'none';
        } else {
          UI.clearStack();
          UI.showScreen('screen-home');
        }
      });
    }

    // ---- GAME: Back button (with confirmation) ----
    const gameBackBtn = document.getElementById('game-back-btn');
    if (gameBackBtn) {
      gameBackBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        handleGameBack();
      });
    }

    // ---- REWARD buttons ----
    document.getElementById('btn-replay')?.addEventListener('click', () => {
      const level = window._currentLevel;
      if (level) Levels.startLevel(level);
    });

    document.getElementById('btn-next')?.addEventListener('click', () => {
      const level = window._currentLevel;
      if (!level) return;
      const worldLevels = Levels.getWorldLevels(level.worldId);
      const currentIndex = worldLevels.findIndex(l => l.id === level.id);
      let nextLevel = null;

      if (currentIndex >= 0 && currentIndex < worldLevels.length - 1) {
        nextLevel = worldLevels[currentIndex + 1];
        if (Levels.isLevelUnlocked(nextLevel)) {
          Levels.startLevel(nextLevel);
          return;
        }
      }

      const nextWorldId = level.worldId + 1;
      if (nextWorldId <= 5) {
        const nextWorldLevels = Levels.getWorldLevels(nextWorldId);
        nextLevel = nextWorldLevels[0];
        if (nextLevel && Levels.isLevelUnlocked(nextLevel)) {
          Levels.startLevel(nextLevel);
          return;
        }
      }

      returnToLevels();
    });

    document.getElementById('btn-reward-levels')?.addEventListener('click', () => {
      returnToLevels();
    });

    // ---- HOME: Parents gate ----
    document.getElementById('btn-parents-gate')?.addEventListener('click', (e) => {
      e.stopPropagation();
      promptParentsGate();
    });

    // ---- PARENTS SCREEN events ----
    document.getElementById('parents-back-btn')?.addEventListener('click', () => {
      UI.clearStack();
      UI.showScreen('screen-home');
    });

    // Tab buttons switching
    document.querySelectorAll('.parents-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.parents-tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.parents-tab-content').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        const contentId = btn.dataset.tab;
        const contentEl = document.getElementById(contentId);
        if (contentEl) contentEl.classList.add('active');
      });
    });

    // Radio option: Playtime limit
    document.querySelectorAll('input[name="playtime-limit"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        Levels.setPlayTimeLimit(e.target.value);
        UI.showToast('تم حفظ حد وقت اللعب 🕒', 1500);
      });
    });

    // Radio option: Tracing difficulty
    document.querySelectorAll('input[name="trace-diff"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        Levels.setTracingDifficulty(e.target.value);
        UI.showToast('تم حفظ صعوبة الكتابة ✏️', 1500);
      });
    });

    // Reset button in Parents Area
    document.getElementById('btn-parents-reset')?.addEventListener('click', () => {
      UI.showModal(`
        <h3 style="color:#C62828;margin-bottom:0.5rem;">⚠️ تأكيد الحذف النهائي</h3>
        <p style="color:var(--text-muted);margin-bottom:1rem;">هل تريد حذف كل التقدم والنجوم وإحصائيات وقت اللعب؟ لا يمكن التراجع عن هذا الإجراء!</p>
        <div style="display:flex;gap:0.5rem;justify-content:center;">
          <button class="btn btn-ghost" id="modal-parents-cancel-reset" style="padding:0.5rem 1.2rem;">إلغاء</button>
          <button class="btn btn-primary" id="modal-parents-confirm-reset" style="padding:0.5rem 1.2rem;background:#C62828;">حذف نهائي</button>
        </div>
      `);
      document.getElementById('modal-parents-cancel-reset').addEventListener('click', UI.hideModal);
      document.getElementById('modal-parents-confirm-reset').addEventListener('click', () => {
        window.NumbersGame.resetAllProgress();
        UI.hideModal();
        UI.showScreen('screen-home');
      });
    });

    // ---- TIME LOCK screen ----
    document.getElementById('btn-extend-playtime')?.addEventListener('click', () => {
      promptParentsGate(() => {
        // Successful unlock: open parents settings directly so they can increase/disable time limit
        openParentsScreen();
        // Switch to the settings tab directly
        const settingsTab = document.querySelector('.parents-tab-btn[data-tab="tab-parent-settings"]');
        if (settingsTab) settingsTab.click();
      });
    });
  }

  // ---------- GAME BACK HANDLER ----------
  function handleGameBack() {
    const level = window._currentLevel;
    if (!level) {
      returnToLevels();
      return;
    }

    // Show confirmation before leaving
    UI.confirmExitModal(
      () => {
        // Confirmed: go back to stages
        returnToLevels();
      },
      () => {
        // Cancelled: stay in game
      }
    );
  }

  // ---------- RETURN TO LEVELS (stage selection for current world) ----------
  function returnToLevels() {
    const level = window._currentLevel;
    UI.clearStack();
    UI.showScreen('screen-levels');

    if (level && level.worldId) {
      // Show the sub-levels for the current world
      Levels.renderWorldLevels(level.worldId);
    } else {
      Levels.renderWorlds();
    }
  }

  // ---------- ACHIEVEMENTS RENDERING ----------
  function renderAchievements() {
    const container = document.getElementById('achievements-content');
    if (!container) return;

    const totalStars = Levels.getTotalStars();
    const learnedCount = Levels.getLearnedNumbers().length;
    const progress = Levels.loadProgress();
    const completedLevels = Object.values(progress.levels).filter(l => l.completed).length;
    const totalLevels = Levels.ALL_LEVELS.length;
    const progressPct = totalLevels > 0 ? Math.round((completedLevels / totalLevels) * 100) : 0;

    // World completion
    const worldsCompleted = Levels.WORLDS.filter(w => {
      const wp = Levels.getWorldProgress(w.id);
      return wp.completed >= wp.total;
    }).length;

    const achievements = [
      { id: 'first-star',    icon: '⭐', name: 'أول نجمة',        desc: 'احصل على أول نجمة',             cond: totalStars >= 1 },
      { id: 'five-stars',    icon: '🌟', name: 'خمس نجمات',       desc: 'اجمع ٥ نجمات',                  cond: totalStars >= 5 },
      { id: 'ten-stars',     icon: '💫', name: 'عشر نجمات',       desc: 'اجمع ١٠ نجمات',                  cond: totalStars >= 10 },
      { id: 'twenty-stars',  icon: '🏅', name: 'عشرون نجمة',      desc: 'اجمع ٢٠ نجمة',                   cond: totalStars >= 20 },
      { id: 'fifty-stars',   icon: '🏆', name: 'خمسون نجمة',      desc: 'اجمع ٥٠ نجمة',                   cond: totalStars >= 50 },
      { id: 'first-level',   icon: '🎯', name: 'أول مرحلة',       desc: 'أكمل أول مرحلة',                  cond: completedLevels >= 1 },
      { id: 'five-levels',   icon: '🎮', name: 'خمس مراحل',       desc: 'أكمل ٥ مراحل',                    cond: completedLevels >= 5 },
      { id: 'half-done',     icon: '🔥', name: 'منتصف الطريق',    desc: 'أكمل نصف المراحل',                cond: completedLevels >= totalLevels / 2 },
      { id: 'world-master',  icon: '🌍', name: 'فاتح العوالم',    desc: 'أكمل ٣ عوالم كاملة',              cond: worldsCompleted >= 3 },
      { id: 'all-done',      icon: '👑', name: 'بطل الأرقام',     desc: 'أكمل جميع المراحل',               cond: completedLevels >= totalLevels },
      { id: 'five-numbers',  icon: '5️⃣', name: 'تعلم ٥ أرقام',  desc: 'تعلم ٥ أرقام مختلفة',             cond: learnedCount >= 5 },
      { id: 'ten-numbers',   icon: '🔟', name: 'تعلم ١٠ أرقام',  desc: 'تعلم ١٠ أرقام مختلفة',            cond: learnedCount >= 10 },
      { id: 'twenty-nums',   icon: '💯', name: 'كل الأرقام',      desc: 'تعلم الأرقام من ١ إلى ٢٠',        cond: learnedCount >= 20 },
      { id: 'perfect',       icon: '💎', name: 'التميز',          desc: 'أكمل مرحلة بثلاث نجمات',           cond: hasPerfectLevel() }
    ];

    container.innerHTML = `
      <div class="ach-stats">
        <div class="ach-stat">
          <span class="ach-stat-value">${totalStars}</span>
          <span class="ach-stat-label">نجمة</span>
        </div>
        <div class="ach-stat">
          <span class="ach-stat-value">${completedLevels}/${totalLevels}</span>
          <span class="ach-stat-label">مرحلة</span>
        </div>
        <div class="ach-stat">
          <span class="ach-stat-value">${learnedCount}/20</span>
          <span class="ach-stat-label">رقم</span>
        </div>
        <div class="ach-stat">
          <span class="ach-stat-value">${worldsCompleted}/5</span>
          <span class="ach-stat-label">عالم</span>
        </div>
      </div>
      <div style="text-align:center;margin-bottom:0.5rem;">
        <span style="font-size:0.85rem;font-weight:700;color:var(--text-muted);">التقدم: ${progressPct}%</span>
        <div class="progress-bar" style="margin-top:4px;">
          <div class="progress-bar-fill" style="width:${progressPct}%"></div>
        </div>
      </div>
      <div class="ach-list">
        ${achievements.map(a => `
          <div class="ach-item ${a.cond ? 'earned' : 'locked-ach'}">
            <span class="ach-item-icon">${a.cond ? a.icon : '🔒'}</span>
            <div class="ach-item-info">
              <div class="ach-item-name">${a.name}</div>
              <div class="ach-item-desc">${a.desc}</div>
            </div>
            ${a.cond ? '<span>✅</span>' : ''}
          </div>
        `).join('')}
      </div>
    `;
  }

  function hasPerfectLevel() {
    const progress = Levels.loadProgress();
    return Object.values(progress.levels).some(p => p.stars >= 3);
  }

  // ---------- HOME STARS ----------
  function refreshHomeStars() {
    UI.updateStarCounter('home-total-stars', Levels.getTotalStars());
  }

  // ---------- SERVICE WORKER REGISTRATION (PWA) ----------
  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('service-worker.js')
        .then((registration) => {
          console.log('✅ PWA جاهز - يمكن تثبيت التطبيق');
          console.log('📱 نطاق التخزين:', registration.scope);
        })
        .catch((error) => {
          console.log('⚠️ فشل تسجيل Service Worker:', error);
        });
    }
  }

  // ---------- INIT ----------
  function init() {
    UI.init();
    UI.updateSoundIcon();
    Levels.init();
    wireEvents();
    refreshHomeStars();
    registerServiceWorker();
    startPlayTimeTracker();
    checkPlayTimeLimit();

    const greetings = [
      '!هيا نتعلم الأرقام',
      '!مرحباً يا بطل',
      '!جاهز للتعلم',
      '!يلا بينا نلعب'
    ];
    const bubble = document.getElementById('home-bubble-text');
    if (bubble) {
      bubble.textContent = greetings[Math.floor(Math.random() * greetings.length)];
    }

    // Hide sub-level back button by default
    const levelsBackBtn = document.getElementById('levels-back-btn');
    if (levelsBackBtn) levelsBackBtn.style.display = 'none';

    console.log('🏙️ مدينة الأرقام للأطفال - جاهزة!');
    console.log('🌍 ٥ عوالم | 🔢 ٢٠ رقم | 🎮 ٢٠ مرحلة');
  }

  // ---------- WORLD COMPLETION ----------
  function checkWorldCompletion() {
    const level = window._currentLevel;
    if (!level) return;

    const worldId = level.worldId;
    if (!Levels.isWorldCompleted(worldId)) return;

    const world = Levels.WORLDS.find(w => w.id === worldId);
    if (!world) return;

    // Check if this was just completed (avoid re-showing)
    if (window._worldCompletionShown === worldId) return;
    window._worldCompletionShown = worldId;

    // Show world completion screen
    setTimeout(() => {
      if (Levels.isAllWorldsCompleted()) {
        showFinalCompletion(world);
      } else {
        showWorldCompletion(world);
      }
    }, 2000);
  }

  function showWorldCompletion(world) {
    const wp = Levels.getWorldProgress(world.id);

    document.getElementById('world-done-icon').textContent = world.icon;
    document.getElementById('world-done-title').textContent = 'أحسنت يا بطل!';
    document.getElementById('world-done-message').textContent = world.messages.complete;
    document.getElementById('world-done-stars').textContent = `⭐ × ${wp.stars}`;

    // Next world button
    const nextWorldId = Levels.getNextWorldId(world.id);
    const nextWorldBtn = document.getElementById('btn-next-world');
    if (nextWorldBtn) {
      if (nextWorldId) {
        const nextWorld = Levels.WORLDS.find(w => w.id === nextWorldId);
        nextWorldBtn.style.display = '';
        nextWorldBtn.innerHTML = `🚀 ${nextWorld.name}`;
        nextWorldBtn.onclick = () => {
          UI.showScreen('screen-levels');
          Levels.renderWorldLevels(nextWorldId);
        };
      } else {
        nextWorldBtn.style.display = 'none';
      }
    }

    UI.celebrate('big');
    AudioManager.playReward();
    AudioManager.speakPhrase(world.messages.complete);
    UI.showScreen('screen-world-done');
  }

  function showFinalCompletion() {
    const totalStars = Levels.getTotalStars();
    document.getElementById('final-total').textContent = `حصلت على ${totalStars} نجمة`;

    const starDisplay = document.getElementById('final-stars');
    starDisplay.innerHTML = '⭐⭐⭐';

    UI.celebrate('big');
    AudioManager.playReward();
    AudioManager.speakPhrase('مبروك! لقد تعلمت الأرقام من واحد إلى عشرين!');
    UI.showScreen('screen-final-done');
  }

  // Wire world completion buttons
  document.getElementById('btn-world-done-levels')?.addEventListener('click', () => {
    UI.showScreen('screen-levels');
    Levels.renderWorlds();
  });

  document.getElementById('btn-world-done-home')?.addEventListener('click', () => {
    UI.clearStack();
    UI.showScreen('screen-home');
  });

  document.getElementById('btn-final-home')?.addEventListener('click', () => {
    UI.clearStack();
    UI.showScreen('screen-home');
  });

  // ---------- PARENTS GATE LOGIC ----------
  function promptParentsGate(onSuccess) {
    const num1 = Math.floor(Math.random() * 8) + 2; // 2 to 9
    const num2 = Math.floor(Math.random() * 8) + 2; // 2 to 9
    const correctAnswer = num1 + num2;

    const arabicNum1 = UI.toArabicDigits(num1);
    const arabicNum2 = UI.toArabicDigits(num2);

    UI.showModal(`
      <div class="parents-gate-title">👨‍👩‍👦 بوابة الوالدين والأمان</div>
      <p class="parents-gate-desc">الرجاء إدخال الإجابة الصحيحة للتأكد من أنك شخص بالغ:</p>
      <div class="parents-gate-eq" dir="ltr">${arabicNum1} + ${arabicNum2} = ؟</div>
      <input type="number" id="parents-gate-input" class="parents-gate-input" placeholder="الإجابة بالأرقام" autofocus>
      <button class="btn btn-primary" id="btn-parents-gate-confirm" style="width:100%;">تأكيد الدخول</button>
    `);

    // Focus input
    setTimeout(() => {
      document.getElementById('parents-gate-input')?.focus();
    }, 150);

    const checkAnswer = () => {
      const inputEl = document.getElementById('parents-gate-input');
      const val = parseInt(inputEl.value);
      const normalizedVal = isNaN(val) ? 0 : val;

      if (normalizedVal === correctAnswer) {
        UI.hideModal();
        if (onSuccess) {
          onSuccess();
        } else {
          openParentsScreen();
        }
      } else {
        UI.showToast('إجابة غير صحيحة، حاول مجدداً ❌', 1500);
        inputEl.value = '';
        inputEl.focus();
      }
    };

    document.getElementById('btn-parents-gate-confirm')?.addEventListener('click', checkAnswer);
    document.getElementById('parents-gate-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') checkAnswer();
    });
  }

  function openParentsScreen() {
    UI.showScreen('screen-parents');
    renderParentsStats();
  }

  function renderParentsStats() {
    const playtimeSeconds = Levels.getPlayTime();
    const playtimeMinutes = Math.round(playtimeSeconds / 60);
    const arabicPlaytime = UI.toArabicDigits(playtimeMinutes);

    document.getElementById('parent-stat-playtime').textContent = `${arabicPlaytime} دقيقة`;
    document.getElementById('parent-stat-stars').textContent = `⭐ ${UI.toArabicDigits(Levels.getTotalStars())}`;

    const totalLevels = Levels.ALL_LEVELS.length;
    const progress = Levels.loadProgress();
    const completedCount = Object.values(progress.levels).filter(l => l.completed).length;
    document.getElementById('parent-stat-levels').textContent = `${UI.toArabicDigits(completedCount)} / ${UI.toArabicDigits(totalLevels)}`;

    // Render learned numbers grid
    const learnedGrid = document.getElementById('parent-learned-grid');
    if (learnedGrid) {
      learnedGrid.innerHTML = '';
      const learnedList = Levels.getLearnedNumbers();

      for (let i = 1; i <= 20; i++) {
        const nd = Levels.getNumberData(i);
        if (!nd) continue;

        const isLearned = learnedList.includes(i);
        const chip = document.createElement('div');
        chip.className = `parent-num-chip ${isLearned ? 'learned' : ''}`;
        if (isLearned) {
          chip.style.background = `${nd.color}15`;
          chip.style.borderColor = nd.color;
          chip.innerHTML = `
            <span class="parent-num-chip-emoji">${nd.emoji}</span>
            <span class="parent-num-chip-digit">${nd.digit}</span>
          `;
        } else {
          chip.innerHTML = `
            <span class="parent-num-chip-emoji" style="filter:grayscale(1);opacity:0.3;">🔒</span>
            <span class="parent-num-chip-digit" style="color:var(--gray-400);">${nd.digit}</span>
          `;
        }
        learnedGrid.appendChild(chip);
      }
    }

    // Set radios playTimeLimit
    const limit = Levels.getPlayTimeLimit();
    const radioLimit = document.querySelector(`input[name="playtime-limit"][value="${limit}"]`);
    if (radioLimit) radioLimit.checked = true;

    // Set radios tracing difficulty
    const diff = Levels.getTracingDifficulty();
    const radioDiff = document.querySelector(`input[name="trace-diff"][value="${diff}"]`);
    if (radioDiff) radioDiff.checked = true;
  }

  // ---------- PLAYTIME LIMITER ENGINE ----------
  function startPlayTimeTracker() {
    setInterval(() => {
      const activeScreen = UI.getCurrentScreen();
      // Only track time if user is actually in the game screens, not splash or lock screen
      if (activeScreen && activeScreen !== 'screen-splash' && activeScreen !== 'screen-time-lock' && activeScreen !== 'screen-parents') {
        Levels.addPlayTime(10);
        checkPlayTimeLimit();
      }
    }, 10000);
  }

  function checkPlayTimeLimit() {
    const limitMinutes = Levels.getPlayTimeLimit();
    if (limitMinutes > 0) {
      const playTimeSeconds = Levels.getPlayTime();
      if (playTimeSeconds >= limitMinutes * 60) {
        UI.showScreen('screen-time-lock', false);
        AudioManager.speakPhrase('حان وقت الراحة الآن يا بطل! لقد لعبنا بما يكفي اليوم.');
      }
    }
  }

  // ---------- GLOBAL API ----------
  window.NumbersGame = {
    UI,
    Audio: AudioManager,
    Levels,
    Settings,
    showReward(stars, message) {
      refreshHomeStars();

      UI.renderStars(document.getElementById('reward-stars'), 3, stars);
      document.getElementById('reward-message').textContent = message || 'عمل رائع!';

      const intensity = stars >= 3 ? 'big' : stars >= 2 ? 'normal' : 'light';
      if (stars >= 2) UI.celebrate(intensity);

      AudioManager.playReward();
      AudioManager.speakEncouragement(stars >= 2);
      UI.showScreen('screen-reward');

      // Check world completion after showing reward
      setTimeout(() => checkWorldCompletion(), 2500);
    },
    resetAllProgress() {
      localStorage.removeItem('numbersCity_progress');
      Levels.saveProgress(Levels.getDefaultProgress());
      Levels.renderWorlds();
      refreshHomeStars();
      UI.showToast('تم حذف كل التقدم 🗑️', 2000);
    },
    get currentLevel() { return window._currentLevel; }
  };

  // ---------- START ----------
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
