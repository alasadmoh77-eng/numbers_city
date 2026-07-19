/**
 * settings.js - Settings screen: SFX, Speech, About, Help, Reset
 */
const Settings = (() => {

  function render() {
    const list = document.getElementById('settings-list');
    if (!list) return;

    list.innerHTML = '';

    // SFX toggle
    list.appendChild(createToggleItem({
      icon: '🔔',
      label: 'المؤثرات الصوتية',
      checked: AudioManager.isSfxEnabled(),
      onChange: (v) => {
        AudioManager.setSfxEnabled(v);
        UI.showToast(v ? 'تم تشغيل المؤثرات 🔔' : 'تم كتم المؤثرات 🔕', 1500);
      }
    }));

    // Speech toggle
    list.appendChild(createToggleItem({
      icon: '🗣️',
      label: 'النطق الصوتي',
      checked: AudioManager.isSpeechEnabled(),
      onChange: (v) => {
        AudioManager.setSpeechEnabled(v);
        UI.showToast(v ? 'تم تشغيل النطق 🗣️' : 'تم كتم النطق 🤫', 1500);
      }
    }));

    // About
    const aboutBtn = document.createElement('div');
    aboutBtn.className = 'setting-item';
    aboutBtn.innerHTML = `
      <span class="setting-label"><span class="setting-icon">ℹ️</span> عن اللعبة</span>
      <button class="setting-btn">عرض</button>
    `;
    aboutBtn.querySelector('.setting-btn').addEventListener('click', () => {
      UI.showModal(`
        <div style="font-size:3rem;margin-bottom:0.5rem;">🐰</div>
        <h3 style="color:var(--navy-800);">مدينة الأرقام للأطفال</h3>
        <p style="color:var(--text-muted);font-size:0.95rem;margin:0.5rem 0;">
          لعبة تعليمية ممتعة لتعلم الأرقام العربية<br>
          من ١ إلى ٢٠ للأطفال من عمر ٣-٧ سنوات.
        </p>
        <p style="color:var(--text-muted);font-size:0.8rem;">
          ٦ أنماط لعب | ٥ عوالم | ٣٠ مرحلة
        </p>
        <p style="color:var(--text-muted);font-size:0.75rem;margin-top:0.5rem;">الإصدار ١.٠ 🚀</p>
      `);
    });
    list.appendChild(aboutBtn);

    // Help
    const helpBtn = document.createElement('div');
    helpBtn.className = 'setting-item';
    helpBtn.innerHTML = `
      <span class="setting-label"><span class="setting-icon">🆘</span> طريقة اللعب</span>
      <button class="setting-btn">عرض</button>
    `;
    helpBtn.querySelector('.setting-btn').addEventListener('click', () => {
      UI.showModal(`
        <h3 style="color:var(--navy-800);margin-bottom:0.8rem;">📖 طريقة اللعب</h3>
        <div style="text-align:right;line-height:2;font-size:0.9rem;color:var(--navy-700);">
          <p>🔢 <strong>تعلم الأرقام:</strong> شاهد الرقم واستمع لاسمه.</p>
          <p>🧮 <strong>العد:</strong> عد الأشياء واختر الرقم.</p>
          <p>🔗 <strong>المطابقة:</strong> وصل الرقم بالمجموعة.</p>
          <p>📝 <strong>الترتيب:</strong> رتب الأرقام تصاعدياً.</p>
          <p>❓ <strong>المفقود:</strong> اكتشف الرقم الناقص.</p>
          <p>✏️ <strong>التتبع:</strong> ارسم الرقم بإصبعك.</p>
          <p style="margin-top:0.5rem;">⭐ اجمع النجوم لتفتح عوالم جديدة!</p>
        </div>
      `);
    });
    list.appendChild(helpBtn);

    // Reset
    const resetBtn = document.createElement('div');
    resetBtn.className = 'setting-item';
    resetBtn.innerHTML = `
      <span class="setting-label"><span class="setting-icon">🔄</span> حذف كل التقدم</span>
      <button class="setting-btn setting-btn-danger">حذف</button>
    `;
    resetBtn.querySelector('.setting-btn').addEventListener('click', () => {
      UI.showModal(`
        <h3 style="color:#C62828;margin-bottom:0.5rem;">⚠️ تأكيد الحذف</h3>
        <p style="color:var(--text-muted);margin-bottom:1rem;">هل تريد حذف كل التقدم والنجوم؟</p>
        <div style="display:flex;gap:0.5rem;justify-content:center;">
          <button class="btn btn-ghost" id="modal-cancel-reset" style="padding:0.5rem 1.2rem;">إلغاء</button>
          <button class="btn btn-primary" id="modal-confirm-reset" style="padding:0.5rem 1.2rem;background:#C62828;">حذف</button>
        </div>
      `);
      document.getElementById('modal-cancel-reset').addEventListener('click', UI.hideModal);
      document.getElementById('modal-confirm-reset').addEventListener('click', () => {
        localStorage.removeItem('numbersCity_progress');
        Levels.saveProgress(Levels.getDefaultProgress());
        UI.hideModal();
        UI.showToast('تم حذف كل التقدم 🗑️', 2000);
        Levels.renderWorlds();
      });
    });
    list.appendChild(resetBtn);
  }

  function createToggleItem({ icon, label, checked, onChange }) {
    const div = document.createElement('div');
    div.className = 'setting-item';
    div.innerHTML = `
      <span class="setting-label"><span class="setting-icon">${icon}</span> ${label}</span>
      <label class="toggle">
        <input type="checkbox" ${checked ? 'checked' : ''}>
        <span class="toggle-slider"></span>
      </label>
    `;
    div.querySelector('input').addEventListener('change', e => onChange(e.target.checked));
    return div;
  }

  return { render };
})();
