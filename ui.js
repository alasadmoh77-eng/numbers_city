/**
 * ui.js - Shared UI utilities
 * Screen navigation with transitions, modals, toasts, stars, sparkles, confetti
 */
const UI = (() => {
  let currentScreen = 'screen-splash';
  let navigationStack = [];

  // ---------- SCREEN NAVIGATION (with history) ----------
  function showScreen(screenId, addToStack = true) {
    const prev = document.querySelector('.screen.active');
    if (prev) {
      prev.classList.remove('active');
      if (addToStack && prev.id !== screenId) {
        navigationStack.push(prev.id);
      }
    }

    const next = document.getElementById(screenId);
    if (next) {
      next.classList.add('active');
      currentScreen = screenId;
      next.scrollTop = 0;
      window.scrollTo(0, 0);
    }
  }

  function goBack() {
    if (navigationStack.length > 0) {
      const prevId = navigationStack.pop();
      showScreen(prevId, false);
      return prevId;
    }
    return null;
  }

  function getCurrentScreen() {
    return currentScreen;
  }

  function clearStack() {
    navigationStack = [];
  }

  // ---------- BACK BUTTONS ----------
  function initBackButtons() {
    document.querySelectorAll('.btn-back').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const target = btn.dataset.target;
        if (target) {
          clearStack();
          showScreen(target, false);
        } else {
          goBack();
        }
      });
    });
  }

  // ---------- MODAL ----------
  function showModal(contentHtml) {
    const overlay = document.getElementById('modal-overlay');
    const body = document.getElementById('modal-body');
    if (!overlay || !body) return;
    body.innerHTML = contentHtml;
    overlay.classList.remove('hidden');
  }

  function hideModal() {
    const overlay = document.getElementById('modal-overlay');
    if (overlay) overlay.classList.add('hidden');
  }

  // ---------- TOAST ----------
  let toastTimer = null;
  function showToast(message, duration = 2000) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add('hidden'), duration);
  }

  // ---------- STARS ----------
  function renderStars(container, total, earned = 0, size = '2.8rem') {
    if (!container) return;
    let html = '';
    for (let i = 1; i <= total; i++) {
      const filled = i <= earned;
      const delay = i * 0.15;
      html += `<span style="font-size:${size};
        ${filled ? 'animation:starPop 0.5s ease forwards;animation-delay:' + delay + 's;' : 'opacity:0.25;filter:grayscale(1);'}">⭐</span>`;
    }
    container.innerHTML = html;
    container.style.display = 'flex';
    container.style.gap = '0.2rem';
  }

  function updateStarCounter(elementId, total) {
    const el = document.getElementById(elementId);
    if (el) el.textContent = `⭐ ${toArabicDigits(total)}`;
  }

  // ---------- PROGRESS BAR ----------
  function updateProgressBar(barId, percent) {
    const bar = document.getElementById(barId);
    if (bar) bar.style.width = `${Math.min(100, Math.max(0, percent))}%`;
  }

  function createProgressBar(id) {
    return `<div class="progress-bar"><div class="progress-bar-fill" id="${id}" style="width:0%"></div></div>`;
  }

  // ---------- SPARKLE EFFECT ----------
  function sparkle(x, y, count = 6) {
    const layer = document.getElementById('sparkle-layer');
    if (!layer) return;

    for (let i = 0; i < count; i++) {
      const spark = document.createElement('span');
      spark.textContent = ['✨', '⭐', '💫', '🌟'][Math.floor(Math.random() * 4)];
      spark.style.cssText = `
        position:absolute;
        left:${x + (Math.random() - 0.5) * 60}px;
        top:${y + (Math.random() - 0.5) * 60}px;
        font-size:${0.8 + Math.random() * 1.4}rem;
        pointer-events:none;
        animation:sparkleFloat ${0.8 + Math.random() * 0.8}s ease-out forwards;
        animation-delay:${Math.random() * 0.2}s;
      `;
      layer.appendChild(spark);
      setTimeout(() => spark.remove(), 2000);
    }
  }

  function sparkleAtElement(el, count = 6) {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    sparkle(cx, cy, count);
  }

  // ---------- CONFIRM EXIT MODAL ----------
  function confirmExitModal(onConfirm, onCancel) {
    const overlay = document.getElementById('modal-overlay');
    const body = document.getElementById('modal-body');
    if (!overlay || !body) return;

    body.innerHTML = `
      <div style="font-size:2.5rem;margin-bottom:0.5rem;">🐰</div>
      <h3 style="color:var(--navy-800);margin-bottom:0.5rem;">هل تريد الخروج من المرحلة؟</h3>
      <p style="color:var(--text-muted);font-size:0.9rem;margin-bottom:1rem;">
        يمكنك العودة لاحقاً وإكمال التعلم
      </p>
      <div style="display:flex;gap:0.5rem;justify-content:center;">
        <button class="btn btn-primary" id="modal-confirm-exit" style="padding:0.6rem 1.5rem;flex:1;">
          نعم، العودة
        </button>
        <button class="btn btn-ghost" id="modal-cancel-exit" style="padding:0.6rem 1.5rem;flex:1;">
          أكمل اللعب
        </button>
      </div>
    `;
    overlay.classList.remove('hidden');

    document.getElementById('modal-confirm-exit').onclick = () => {
      overlay.classList.add('hidden');
      if (onConfirm) onConfirm();
    };
    document.getElementById('modal-cancel-exit').onclick = () => {
      overlay.classList.add('hidden');
      if (onCancel) onCancel();
    };
  }

  // ---------- ARABIC DIGITS HELPER ----------
  function toArabicDigits(num) {
    const arabic = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
    return String(num).replace(/[0-9]/g, d => arabic[d]);
  }

  // ---------- CONFETTI ----------
  function celebrate(intensity = 'normal') {
    const counts = { light: 12, normal: 22, big: 35 };
    const count = counts[intensity] || 22;
    const emojis = ['⭐', '🌟', '✨', '💫', '🎉', '🎊', '💖', '🌸', '🌈', '🎀'];

    const container = document.createElement('div');
    container.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:150;overflow:hidden;';

    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      el.style.cssText = `
        position:absolute;
        top:-30px;
        left:${Math.random() * 100}%;
        font-size:${1 + Math.random() * 2}rem;
        animation:confettiFall ${1.5 + Math.random() * 2.5}s ease-in forwards;
        animation-delay:${Math.random() * 0.4}s;
      `;
      container.appendChild(el);
    }

    document.body.appendChild(container);
    setTimeout(() => container.remove(), 4000);
  }

  // ---------- GAME PLACEHOLDER ----------
  function showGamePlaceholder(title, desc) {
    const area = document.getElementById('game-area');
    if (!area) return;
    area.innerHTML = `
      <div class="card" style="text-align:center;padding:2.5rem 1.5rem;width:100%;">
        <div style="font-size:3.5rem;margin-bottom:0.8rem;">🔢</div>
        <h3 style="color:var(--navy-800);font-size:1.2rem;">${title || ''}</h3>
        <p style="color:var(--text-muted);margin-top:0.3rem;font-size:0.95rem;">
          ${desc || 'هذه المرحلة قيد التطوير...'}
        </p>
      </div>
    `;
  }

  // ---------- SOUND TOGGLE ICON ----------
  function updateSoundIcon() {
    const btn = document.getElementById('btn-sound-toggle');
    if (!btn) return;
    const sfx = AudioManager.isSfxEnabled();
    const sp = AudioManager.isSpeechEnabled();
    if (sfx && sp) btn.textContent = '🔊';
    else if (sfx || sp) btn.textContent = '🔉';
    else btn.textContent = '🔇';
  }

  // ---------- INIT ----------
  function init() {
    initBackButtons();

    // Modal
    document.getElementById('modal-close')?.addEventListener('click', hideModal);
    document.getElementById('modal-overlay')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) hideModal();
    });

    // Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') hideModal();
    });

    // Sound toggle from home
    document.getElementById('btn-sound-toggle')?.addEventListener('click', () => {
      AudioManager.toggleAll();
      updateSoundIcon();
      const on = AudioManager.isSfxEnabled() || AudioManager.isSpeechEnabled();
      UI.showToast(on ? 'تم تشغيل الصوت 🔊' : 'تم كتم الصوت 🔇', 1500);
    });
  }

  return {
    showScreen,
    goBack,
    getCurrentScreen,
    clearStack,
    showModal,
    hideModal,
    showToast,
    renderStars,
    updateStarCounter,
    updateProgressBar,
    createProgressBar,
    sparkle,
    sparkleAtElement,
    celebrate,
    confirmExitModal,
    toArabicDigits,
    showGamePlaceholder,
    updateSoundIcon,
    init
  };
})();
