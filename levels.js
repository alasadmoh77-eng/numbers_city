/**
 * levels.js - Complete number data, world system, level definitions, progress
 *
 * Architecture:
 *   NUMBER_DATA[1..20]  →  individual number info
 *   WORLDS[1..5]        →  world groups (color, icon, range, levels)
 *   levels[ id ]        →  game-mode levels within each world
 *
 * Progress (localStorage key: "numbersCity_progress"):
 *   {
 *     currentWorld: int (1-5),
 *     learnedNumbers: [int],
 *     lastPlayedMode: string,
 *     totalStars: int,
 *     levels: { "levelId": { stars: 0-3, completed: bool } }
 *   }
 */
const Levels = (() => {
  const STORAGE_KEY = 'numbersCity_progress';

  // ====================================================================
  //  NUMBER DATA  (1 → 20)
  // ====================================================================
  const NUMBER_DATA = {
    1:  { id:1,  digit:'١', name:'واحد',     emoji:'🍎',  color:'#EF5350', difficulty:1, objectName:'تفاحة' },
    2:  { id:2,  digit:'٢', name:'اثنان',    emoji:'🐰',  color:'#FF7043', difficulty:1, objectName:'أرنب' },
    3:  { id:3,  digit:'٣', name:'ثلاثة',    emoji:'🌸',  color:'#FFB74D', difficulty:1, objectName:'وردة' },
    4:  { id:4,  digit:'٤', name:'أربعة',    emoji:'⭐',  color:'#FFD54F', difficulty:1, objectName:'نجمة' },
    5:  { id:5,  digit:'٥', name:'خمسة',     emoji:'🎈',  color:'#81C784', difficulty:1, objectName:'بالون' },

    6:  { id:6,  digit:'٦', name:'ستة',      emoji:'🐣',  color:'#4FC3F7', difficulty:2, objectName:'كتكوت' },
    7:  { id:7,  digit:'٧', name:'سبعة',     emoji:'🌈',  color:'#AB47BC', difficulty:2, objectName:'قوس قزح' },
    8:  { id:8,  digit:'٨', name:'ثمانية',   emoji:'🍬',  color:'#FF8A65', difficulty:2, objectName:'حلوى' },
    9:  { id:9,  digit:'٩', name:'تسعة',     emoji:'🦋',  color:'#BA68C8', difficulty:2, objectName:'فراشة' },
    10: { id:10, digit:'١٠', name:'عشرة',     emoji:'🌙',  color:'#5C6BC0', difficulty:2, objectName:'قمر' },

    11: { id:11, digit:'١١', name:'أحد عشر',  emoji:'🐟',  color:'#26C6DA', difficulty:3, objectName:'سمكة' },
    12: { id:12, digit:'١٢', name:'اثنا عشر', emoji:'🌻',  color:'#FFCA28', difficulty:3, objectName:'زهرة دوار الشمس' },
    13: { id:13, digit:'١٣', name:'ثلاثة عشر',emoji:'🍇',  color:'#7E57C2', difficulty:3, objectName:'عنب' },
    14: { id:14, digit:'١٤', name:'أربعة عشر',emoji:'🚗',  color:'#EF5350', difficulty:3, objectName:'سيارة' },
    15: { id:15, digit:'١٥', name:'خمسة عشر', emoji:'🏀',  color:'#FF7043', difficulty:3, objectName:'كرة' },

    16: { id:16, digit:'١٦', name:'ستة عشر',  emoji:'🎵',  color:'#42A5F5', difficulty:4, objectName:'نوتة موسيقية' },
    17: { id:17, digit:'١٧', name:'سبعة عشر', emoji:'🐶',  color:'#8D6E63', difficulty:4, objectName:'كلب' },
    18: { id:18, digit:'١٨', name:'ثمانية عشر',emoji:'🌺',  color:'#EC407A', difficulty:4, objectName:'زهرة' },
    19: { id:19, digit:'١٩', name:'تسعة عشر', emoji:'🍕',  color:'#FFA726', difficulty:4, objectName:'بيتزا' },
    20: { id:20, digit:'٢٠', name:'عشرون',    emoji:'🦄',  color:'#AB47BC', difficulty:4, objectName:'يونيكورن' }
  };

  // ====================================================================
  //  WORLD DEFINITIONS
  // ====================================================================
  const WORLDS = [
    {
      id: 1,
      name: 'عالم البداية',
      icon: '🏠',
      numbers: [1, 2, 3, 4, 5],
      color: '#BBDEFB',
      gradient: 'linear-gradient(135deg, #FFF9C4, #BBDEFB)',
      accentColor: 'var(--sky-300)',
      desc: 'تعلم الأرقام من ١ إلى ٥',
      difficulty: 'سهل',
      theme: 'stars',
      objects: ['⭐', '🎈', '🍎', '🧸', '🌸'],
      messages: {
        start: '!هيا نبدأ رحلتنا',
        complete: 'أحسنت! لقد أكملت عالم البداية 🌟',
        stageLocked: 'أكمل المرحلة السابقة أولاً يا بطل ⭐'
      }
    },
    {
      id: 2,
      name: 'عالم الاكتشاف',
      icon: '🔍',
      numbers: [6, 7, 8, 9, 10],
      color: '#E1BEE7',
      gradient: 'linear-gradient(135deg, #C8E6C9, #E1BEE7)',
      accentColor: 'var(--lavender-300)',
      desc: 'تعلم الأرقام من ٦ إلى ١٠',
      difficulty: 'متوسط',
      theme: 'garden',
      objects: ['🐰', '🦋', '🌸', '🍌', '🐣'],
      messages: {
        start: '!أنت تكتشف أرقاماً جديدة',
        complete: 'رائع! لقد أكملت عالم الاكتشاف 🌿',
        stageLocked: 'أكمل المرحلة السابقة أولاً يا بطل 🔍'
      }
    },
    {
      id: 3,
      name: 'عالم المغامرة',
      icon: '🗺️',
      numbers: [11, 12, 13, 14, 15],
      color: '#C8E6C9',
      gradient: 'linear-gradient(135deg, #BBDEFB, #C8E6C9)',
      accentColor: 'var(--mint-300)',
      desc: 'تعلم الأرقام من ١١ إلى ١٥',
      difficulty: 'متوسط',
      theme: 'ocean',
      objects: ['🐟', '🐚', '🌊', '🐙', '🦀'],
      messages: {
        start: '!مغامرة رائعة في عالم الأعداد',
        complete: 'جميل! لقد أكملت عالم المغامرة 🌊',
        stageLocked: 'أكمل المرحلة السابقة أولاً يا بطل 🗺️'
      }
    },
    {
      id: 4,
      name: 'عالم الأبطال',
      icon: '🏰',
      numbers: [16, 17, 18, 19, 20],
      color: '#FFCCBC',
      gradient: 'linear-gradient(135deg, #E1BEE7, #FFCCBC)',
      accentColor: 'var(--coral-300)',
      desc: 'تعلم الأرقام من ١٦ إلى ٢٠',
      difficulty: 'متقدم',
      theme: 'space',
      objects: ['🚀', '🌙', '⭐', '🪐', '💫'],
      messages: {
        start: '!أنت بطل الأرقام الكبيرة',
        complete: 'بطل! لقد أكملت عالم الأبطال 🚀',
        stageLocked: 'أكمل المرحلة السابقة أولاً يا بطل 🏰'
      }
    },
    {
      id: 5,
      name: 'عالم المراجعة',
      icon: '👑',
      numbers: [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20],
      color: '#FFF9C4',
      gradient: 'linear-gradient(135deg, #FFF9C4, #FFFDE7)',
      accentColor: 'var(--yellow-400)',
      desc: 'مراجعة شاملة لكل الأرقام',
      difficulty: 'تحدي',
      theme: 'celebration',
      objects: ['🏆', '🎉', '🌈', '⭐', '💎'],
      messages: {
        start: '!هيا نراجع كل ما تعلمناه',
        complete: 'أنت بطل الأرقام من ١ إلى ٢٠ 👑',
        stageLocked: 'أكمل المرحلة السابقة أولاً يا بطل 👑'
      }
    }
  ];

  // ====================================================================
  //  GAME MODES  (sub-levels within each world)
  // ====================================================================
  const GAME_MODES = [
    { type: 'recognize', name: 'تعرّف على الأرقام',  icon: '🔢', desc: 'شاهد الرقم واستمع لاسمه' },
    { type: 'count',     name: 'عد الأشياء',         icon: '🧮', desc: 'اختر العدد الصحيح' },
    { type: 'match',     name: 'توصيل الأرقام',      icon: '🔗', desc: 'صل الرقم بالكمية' },
    { type: 'order',     name: 'ترتيب الأرقام',      icon: '📝', desc: 'رتّب من الأصغر للأكبر' },
    { type: 'missing',   name: 'الرقم المفقود',      icon: '❓', desc: 'اكتشف العدد الناقص' },
    { type: 'trace',     name: 'تتبع الأرقام',       icon: '✏️', desc: 'تدرّب على الكتابة' },
    { type: 'balloon',   name: 'فرقعة البالونات',    icon: '🎈', desc: 'فرقع البالون بالرقم المطلوب' },
    { type: 'hidden',    name: 'الأرقام المخفية',    icon: '🔍', desc: 'ابحث عن الرقم المخفي في اللوحة' },
    { type: 'feed',      name: 'إطعام الأرنب',       icon: '🥕', desc: 'أطعم الأرنب الجائع بالعدد المطلوب' },
    { type: 'challenge', name: 'تحدي العالم',        icon: '🏆', desc: 'اختبر كل مهاراتك' }
  ];

  // ====================================================================
  //  BUILD FULL LEVEL LIST  (world × mode)
  // ====================================================================
  function buildAllLevels() {
    const levels = [];
    WORLDS.forEach(world => {
      GAME_MODES.forEach(mode => {
        const levelId = `w${world.id}-${mode.type}`;
        const minNum = world.numbers[0];
        const maxNum = world.numbers[world.numbers.length - 1];
        levels.push({
          id: levelId,
          worldId: world.id,
          worldName: world.name,
          mode: mode.type,
          modeName: mode.name,
          modeIcon: mode.icon,
          modeDesc: mode.desc,
          numRange: [minNum, maxNum],
          numbers: [...world.numbers],
          questionsPerRound: Math.min(world.numbers.length, 5),
          color: world.color,
          unlockAfter: getUnlockAfter(world.id, mode.type)
        });
      });
    });
    return levels;
  }

  function getUnlockAfter(worldId, modeType) {
    // First level of first world is always unlocked
    if (worldId === 1 && modeType === 'recognize') return null;

    // Within same world: previous mode must be completed
    const modeOrder = ['recognize', 'count', 'match', 'order', 'missing', 'trace', 'balloon', 'hidden', 'feed', 'challenge'];
    const modeIdx = modeOrder.indexOf(modeType);
    if (modeIdx > 0) {
      return `w${worldId}-${modeOrder[modeIdx - 1]}`;
    }

    // First mode of a new world: last mode of previous world must be completed
    return `w${worldId - 1}-challenge`;
  }

  const ALL_LEVELS = buildAllLevels();

  // ====================================================================
  //  PROGRESS MANAGEMENT
  // ====================================================================
  function getDefaultProgress() {
    return {
      currentWorld: 1,
      learnedNumbers: [],
      lastPlayedMode: null,
      totalStars: 0,
      levels: {},
      playTime: 0,
      playTimeLimit: 0, // In minutes (0 = unlimited)
      tracingDifficulty: 'easy'
    };
  }

  function addPlayTime(seconds) {
    const progress = loadProgress();
    progress.playTime = (progress.playTime || 0) + seconds;
    saveProgress(progress);
  }

  function getPlayTime() {
    return loadProgress().playTime || 0;
  }

  function getPlayTimeLimit() {
    return loadProgress().playTimeLimit || 0;
  }

  function setPlayTimeLimit(minutes) {
    const progress = loadProgress();
    progress.playTimeLimit = parseInt(minutes) || 0;
    saveProgress(progress);
  }

  function getTracingDifficulty() {
    return loadProgress().tracingDifficulty || 'easy';
  }

  function setTracingDifficulty(diff) {
    const progress = loadProgress();
    progress.tracingDifficulty = diff || 'easy';
    saveProgress(progress);
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultProgress();
      const parsed = JSON.parse(raw);
      // Merge with defaults to handle new fields
      return { ...getDefaultProgress(), ...parsed };
    } catch (e) {
      return getDefaultProgress();
    }
  }

  function saveProgress(progress) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (e) { /* quota exceeded */ }
  }

  function getLevelProgress(levelId) {
    const progress = loadProgress();
    return progress.levels[levelId] || { stars: 0, completed: false };
  }

  function updateLevelProgress(levelId, earnedStars) {
    const progress = loadProgress();
    const cur = progress.levels[levelId] || { stars: 0, completed: false };

    progress.levels[levelId] = {
      stars: Math.min(3, Math.max(1, Math.max(cur.stars, earnedStars))),
      completed: true
    };

    // Recalculate total stars
    progress.totalStars = Object.values(progress.levels)
      .reduce((sum, l) => sum + (l.stars || 0), 0);

    // Update current world (highest world with any completed level)
    let highestWorld = 1;
    for (const [id, lvl] of Object.entries(progress.levels)) {
      if (lvl.completed) {
        const match = id.match(/^w(\d+)-/);
        if (match) {
          highestWorld = Math.max(highestWorld, parseInt(match[1]));
        }
      }
    }
    progress.currentWorld = Math.max(1, highestWorld);

    saveProgress(progress);
    return progress.levels[levelId];
  }

  function markNumberLearned(num) {
    const progress = loadProgress();
    if (!progress.learnedNumbers.includes(num)) {
      progress.learnedNumbers.push(num);
      saveProgress(progress);
    }
  }

  function isWorldUnlocked(worldId) {
    // World 1 always unlocked (during dev)
    if (worldId <= 1) return true;

    // TEMP: all worlds clickable during development
    // To enable strict locking later, uncomment below:
    // const progress = loadProgress();
    // const prevWorldLastLevel = `w${worldId - 1}-order`;
    // return getLevelProgress(prevWorldLastLevel).completed;

    // For now: world is unlocked if previous world has any completed level
    const progress = loadProgress();
    if (worldId <= progress.currentWorld + 1) return true;
    return false;
  }

  function isLevelUnlocked(levelDef) {
    if (!levelDef.unlockAfter) return true;
    return getLevelProgress(levelDef.unlockAfter).completed;
  }

  function getWorldProgress(worldId) {
    const progress = loadProgress();
    const worldLevels = ALL_LEVELS.filter(l => l.worldId === worldId);
    const completed = worldLevels.filter(l => {
      return (progress.levels[l.id] || {}).completed;
    }).length;
    const total = worldLevels.length;
    const stars = worldLevels.reduce((sum, l) => {
      return sum + ((progress.levels[l.id] || {}).stars || 0);
    }, 0);
    return { completed, total, stars, pct: total > 0 ? Math.round((completed / total) * 100) : 0 };
  }

  function isWorldCompleted(worldId) {
    const wp = getWorldProgress(worldId);
    return wp.completed >= wp.total && wp.total > 0;
  }

  function getNextWorldId(worldId) {
    if (worldId >= WORLDS.length) return null;
    return worldId + 1;
  }

  function isAllWorldsCompleted() {
    return WORLDS.every(w => isWorldCompleted(w.id));
  }

  function getWorldById(id) {
    return WORLDS.find(w => w.id === id);
  }

  function getWorldLevels(worldId) {
    return ALL_LEVELS.filter(l => l.worldId === worldId);
  }

  function getNumberData(num) {
    return NUMBER_DATA[num] || null;
  }

  function getNumbersInRange(min, max) {
    const result = [];
    for (let i = min; i <= max; i++) {
      if (NUMBER_DATA[i]) result.push(NUMBER_DATA[i]);
    }
    return result;
  }

  function getTotalStars() {
    return loadProgress().totalStars;
  }

  function getLearnedNumbers() {
    return loadProgress().learnedNumbers;
  }

  function getCurrentWorld() {
    return loadProgress().currentWorld;
  }

  // ====================================================================
  //  UI RENDERING
  // ====================================================================

  let viewingWorldId = null; // null = showing worlds grid, number = showing sub-levels

  // --- RENDER WORLD CARDS ---
  function renderWorlds() {
    viewingWorldId = null;
    const detail = document.getElementById('world-detail');
    const worldsGrid = document.getElementById('worlds-grid');
    const titleEl = document.getElementById('levels-category-title');
    const backBtn = document.getElementById('levels-back-btn');
    const headerStars = document.getElementById('levels-total-stars');
    const headerWrap = document.getElementById('levels-header-stars');

    // Show worlds grid, hide detail
    if (detail) detail.style.display = 'none';
    if (worldsGrid) worldsGrid.style.display = 'grid';

    if (titleEl) titleEl.textContent = 'اختر العالم';
    if (backBtn) backBtn.style.display = 'none';
    if (headerWrap) headerWrap.style.display = '';
    if (headerStars) {
      headerStars.textContent = `⭐ ${getTotalStars()}`;
    }

    if (!worldsGrid) return;

    worldsGrid.innerHTML = '';

    WORLDS.forEach((world) => {
      const unlocked = isWorldUnlocked(world.id);
      const wp = getWorldProgress(world.id);

      const card = document.createElement('div');
      card.className = 'world-card';
      card.style.background = world.gradient;
      card.style.borderColor = world.accentColor;

      if (!unlocked) card.classList.add('world-locked');

      card.innerHTML = `
        <span class="world-name">${world.name}</span>
        <span class="world-icon">${world.icon}</span>
        <span class="world-desc">${world.desc}</span>
        <span class="world-range-label">الأرقام: ${world.numbers[0]} - ${world.numbers[world.numbers.length - 1]}</span>
        <span class="world-difficulty">${world.difficulty}</span>
        <div class="world-card-footer">
          <div class="world-progress-mini">
            <div class="world-progress-bar">
              <div class="world-progress-fill" style="width:${wp.pct}%"></div>
            </div>
            <span class="world-progress-text">${wp.completed}/${wp.total}</span>
          </div>
          <span class="world-stars-mini">${'⭐'.repeat(Math.min(wp.stars, 5))}</span>
        </div>
        ${!unlocked ? '<div class="world-lock-overlay"><span>🔒</span></div>' : ''}
      `;

      if (unlocked) {
        card.addEventListener('click', () => {
          UI.sparkleAtElement(card, 10);
          renderWorldLevels(world.id);
        });
      }

      worldsGrid.appendChild(card);
    });
  }

  // --- RENDER SUB-LEVELS WITHIN A WORLD ---
  function renderWorldLevels(worldId) {
    viewingWorldId = worldId;
    const world = WORLDS.find(w => w.id === worldId);
    if (!world) return;

    const detail = document.getElementById('world-detail');
    const worldsGrid = document.getElementById('worlds-grid');
    const titleEl = document.getElementById('levels-category-title');
    const backBtn = document.getElementById('levels-back-btn');
    const headerStars = document.getElementById('levels-total-stars');
    const headerWrap = document.getElementById('levels-header-stars');

    // Show detail, hide worlds grid
    if (detail) detail.style.display = 'flex';
    if (worldsGrid) worldsGrid.style.display = 'none';

    if (titleEl) titleEl.textContent = `${world.icon} ${world.name}`;
    if (backBtn) backBtn.style.display = '';
    if (headerWrap) headerWrap.style.display = '';

    const wp = getWorldProgress(worldId);
    if (headerStars) {
      headerStars.textContent = `⭐ ${wp.stars}`;
    }

    if (!detail) return;

    const levels = getWorldLevels(worldId);

    detail.innerHTML = '';

    // Banner
    const banner = document.createElement('div');
    banner.className = 'world-banner';
    banner.innerHTML = `
      <div class="world-banner-info">
        <span style="font-size:2rem;">${world.icon}</span>
        <div>
          <strong style="font-size:1.05rem;color:var(--navy-800);">${world.name}</strong>
          <p style="font-size:0.85rem;color:var(--navy-600);">${world.desc}</p>
        </div>
      </div>
      <div class="world-banner-stats">
        <span>${wp.completed}/${wp.total} مكتمل</span>
        <span>⭐ × ${wp.stars}</span>
      </div>
    `;
    detail.appendChild(banner);

    // Number chips row
    const numbersRow = document.createElement('div');
    numbersRow.className = 'world-numbers-row';
    numbersRow.innerHTML = world.numbers.map(n => {
      const nd = NUMBER_DATA[n];
      return `<span class="number-chip" style="background:${nd.color}22;border:2px solid ${nd.color}44;">
        <span class="chip-emoji">${nd.emoji}</span>
        <span class="chip-digit">${nd.digit}</span>
        <span class="chip-name">${nd.name}</span>
      </span>`;
    }).join('');
    detail.appendChild(numbersRow);

    // Sub-level cards grid
    const levelsContainer = document.createElement('div');
    levelsContainer.className = 'sub-levels-grid';

    levels.forEach((level) => {
      const unlocked = isLevelUnlocked(level);
      const lp = getLevelProgress(level.id);

      const card = document.createElement('div');
      card.className = 'sub-level-card';
      card.style.borderTop = `4px solid ${world.accentColor}`;

      if (!unlocked) card.classList.add('sub-level-locked');
      if (lp.completed) card.classList.add('sub-level-completed');

      card.innerHTML = `
        <div class="sub-level-icon">${level.modeIcon}</div>
        <div class="sub-level-info">
          <span class="sub-level-name">${level.modeName}</span>
          <span class="sub-level-desc">${level.modeDesc}</span>
          <span class="sub-level-range">${level.numbers[0]} - ${level.numbers[level.numbers.length - 1]}</span>
        </div>
        <div class="sub-level-stars">
          ${!unlocked ? '🔒' : '⭐'.repeat(lp.stars) + '☆'.repeat(3 - lp.stars)}
        </div>
      `;

      if (unlocked) {
        card.addEventListener('click', () => {
          UI.sparkleAtElement(card, 8);
          startLevel(level);
        });
      } else {
        card.addEventListener('click', () => {
          UI.showToast(world.messages?.stageLocked || 'أكمل المرحلة السابقة أولاً يا بطل ⭐', 2000);
        });
      }

      levelsContainer.appendChild(card);
    });

    detail.appendChild(levelsContainer);
  }

  // --- START A LEVEL ---
  function startLevel(levelDef) {
    UI.showScreen('screen-game');

    const titleEl = document.getElementById('game-title');
    if (titleEl) titleEl.textContent = `${levelDef.modeIcon} ${levelDef.modeName}`;

    const starsEl = document.getElementById('game-stars');
    const lp = getLevelProgress(levelDef.id);
    if (starsEl) {
      const world = WORLDS.find(w => w.id === levelDef.worldId);
      starsEl.textContent = `${world ? world.icon : ''} ⭐ ${lp.stars}`;
    }

    window._currentLevel = levelDef;
    window._worldCompletionShown = null;

    // Update last played mode
    const progress = loadProgress();
    progress.lastPlayedMode = levelDef.mode;
    saveProgress(progress);

    // Dispatch to game mode
    if (levelDef.mode === 'recognize') {
      if (typeof GameRecognize !== 'undefined') {
        GameRecognize.start(levelDef);
      } else {
        UI.showGamePlaceholder(levelDef.modeName, 'جاري تحميل وضع اللعبة...');
      }
    } else if (levelDef.mode === 'count') {
      if (typeof GameCount !== 'undefined') {
        GameCount.start(levelDef);
      } else {
        UI.showGamePlaceholder(levelDef.modeName, 'جاري تحميل وضع اللعبة...');
      }
    } else if (levelDef.mode === 'match') {
      if (typeof GameMatch !== 'undefined') {
        GameMatch.start(levelDef);
      } else {
        UI.showGamePlaceholder(levelDef.modeName, 'جاري تحميل وضع اللعبة...');
      }
    } else if (levelDef.mode === 'order') {
      if (typeof GameOrder !== 'undefined') {
        GameOrder.start(levelDef);
      } else {
        UI.showGamePlaceholder(levelDef.modeName, 'جاري تحميل وضع اللعبة...');
      }
    } else if (levelDef.mode === 'missing') {
      if (typeof GameMissing !== 'undefined') {
        GameMissing.start(levelDef);
      } else {
        UI.showGamePlaceholder(levelDef.modeName, 'جاري تحميل وضع اللعبة...');
      }
    } else if (levelDef.mode === 'trace') {
      if (typeof GameTrace !== 'undefined') {
        GameTrace.start(levelDef);
      } else {
        UI.showGamePlaceholder(levelDef.modeName, 'جاري تحميل وضع اللعبة...');
      }
    } else if (levelDef.mode === 'balloon') {
      if (typeof GameBalloon !== 'undefined') {
        GameBalloon.start(levelDef);
      } else {
        UI.showGamePlaceholder(levelDef.modeName, 'جاري تحميل وضع اللعبة...');
      }
    } else if (levelDef.mode === 'hidden') {
      if (typeof GameHidden !== 'undefined') {
        GameHidden.start(levelDef);
      } else {
        UI.showGamePlaceholder(levelDef.modeName, 'جاري تحميل وضع اللعبة...');
      }
    } else if (levelDef.mode === 'feed') {
      if (typeof GameFeed !== 'undefined') {
        GameFeed.start(levelDef);
      } else {
        UI.showGamePlaceholder(levelDef.modeName, 'جاري تحميل وضع اللعبة...');
      }
    } else if (levelDef.mode === 'challenge') {
      if (typeof GameChallenge !== 'undefined') {
        GameChallenge.start(levelDef);
      } else {
        UI.showGamePlaceholder(levelDef.modeName, 'جاري تحميل وضع اللعبة...');
      }
    } else {
      // Other modes: placeholder
      UI.showGamePlaceholder(
        `${levelDef.modeName} - ${levelDef.worldName}`,
        `الأرقام من ${levelDef.numRange[0]} إلى ${levelDef.numRange[1]} 🎨\nقيد التطوير...`
      );
    }

    AudioManager.speakPhrase(`${levelDef.modeName}، ${levelDef.worldName}`);
  }

  // --- NAVIGATION: go back from sub-levels to worlds ---
  function goBackToWorlds() {
    if (viewingWorldId !== null) {
      renderWorlds();
    }
  }

  function isViewingWorld() {
    return viewingWorldId !== null;
  }

  function getViewingWorldId() {
    return viewingWorldId;
  }

  // ====================================================================
  //  INIT
  // ====================================================================
  function init() {
    // Ensure progress exists
    if (!localStorage.getItem(STORAGE_KEY)) {
      saveProgress(getDefaultProgress());
    }
    // Pre-render worlds
    renderWorlds();
  }

  // ====================================================================
  //  PUBLIC API
  // ====================================================================
  return {
    // Data
    NUMBER_DATA,
    WORLDS,
    GAME_MODES,
    ALL_LEVELS,

    // Progress
    loadProgress,
    saveProgress,
    getDefaultProgress,
    getLevelProgress,
    updateLevelProgress,
    markNumberLearned,
    isWorldUnlocked,
    isLevelUnlocked,
    getWorldProgress,
    getTotalStars,
    getLearnedNumbers,
    getCurrentWorld,
    isWorldCompleted,
    getNextWorldId,
    isAllWorldsCompleted,
    getWorldById,

    // Playtime and parents config
    addPlayTime,
    getPlayTime,
    getPlayTimeLimit,
    setPlayTimeLimit,
    getTracingDifficulty,
    setTracingDifficulty,

    // Data access
    getWorldLevels,
    getNumberData,
    getNumbersInRange,

    // Rendering
    renderWorlds,
    renderWorldLevels,
    startLevel,
    goBackToWorlds,
    isViewingWorld,
    getViewingWorldId,

    // Init
    init
  };
})();
