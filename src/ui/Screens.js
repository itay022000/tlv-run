// שכבות מעל המשחק עצמו: השהיה, שם השלב בכניסה, אופס, ספירה לאחור, סיום שלב, "סובבו את הטלפון".
// מסכי התפריטים (פתיחה, מפה, בחירת דמות, הישגים, הגדרות) נמצאים ב-Menus.js.
import { CONFIG } from '../config.js';
import { phoneSvg, starSvg, ICONS } from './icons.js';
import { portraitSvg } from './portraits.js';
import { pushKeys, isBack } from './keys.js';

// במחשב: הפוקוס על הכפתור הראשון, כדי ש-Enter ורווח יעבדו מיד. בטלפון לא צריך
export function focusFirst(el) {
  if (window.matchMedia('(pointer: coarse)').matches) return;
  requestAnimationFrame(() => el.querySelector('button:not([disabled])')?.focus({ preventScroll: true }));
}

function overlay(root, cls, html) {
  const el = document.createElement('div');
  el.className = `overlay ${cls}`;
  el.innerHTML = html;
  root.appendChild(el);
  return el;
}

export function showPause(root, { muted, onResume, onRestart, onSettings, onExit, onMute }) {
  const el = overlay(root, 'pause-screen', `
    <button class="icon-btn pause-mute" data-act="mute"></button>
    <h2>הפסקה</h2>
    <div class="card menu-col">
      <button class="btn" data-act="resume">המשך</button>
      <button class="btn secondary" data-act="restart">התחלה מחדש</button>
      <button class="btn ghost" data-act="settings">הגדרות</button>
      <button class="btn ghost" data-act="exit">יציאה למפה</button>
    </div>
  `);
  const close = () => { popKeys(); el.remove(); };
  // Esc או P ממשיכים את הריצה
  const popKeys = pushKeys((e) => {
    if (e.code === 'Escape' || e.code === 'KeyP') { close(); onResume(); return true; }
    return false;
  });
  el.remove = ((orig) => () => { popKeys(); orig.call(el); })(el.remove);
  el.querySelector('[data-act=resume]').addEventListener('click', () => { close(); onResume(); });
  el.querySelector('[data-act=restart]').addEventListener('click', () => { close(); onRestart(); });
  el.querySelector('[data-act=settings]').addEventListener('click', () => onSettings());
  el.querySelector('[data-act=exit]').addEventListener('click', () => { close(); onExit(); });
  // השתקה מהירה: לחיצה אחת, בלי להיכנס להגדרות
  const muteBtn = el.querySelector('[data-act=mute]');
  el.setMuted = (m) => {
    muteBtn.innerHTML = m ? ICONS.muted : ICONS.sound;
    muteBtn.setAttribute('aria-label', m ? 'ביטול השתקה' : 'השתקה');
    muteBtn.setAttribute('aria-pressed', String(m));
  };
  el.setMuted(muted);
  muteBtn.addEventListener('click', () => onMute());
  focusFirst(el.querySelector('.card'));
  return el;
}

// כניסה לשלב: שם השלב מופיע לרגע
export function showLevelName(root, meta) {
  const el = overlay(root, 'clear level-name', `
    <div class="level-name-tag">
      <span class="level-num">${meta.kicker || `שלב ${meta.number}`}</span>
      <span class="level-title">${meta.name}</span>
    </div>
  `);
  el.style.setProperty('--dur', `${CONFIG.ui.levelNameSeconds}s`);
  setTimeout(() => el.remove(), CONFIG.ui.levelNameSeconds * 1000);
  return el;
}

export function showOops(root) {
  const el = overlay(root, 'clear', `<div class="oops">אופס!</div>`);
  const fade = document.createElement('div');
  fade.className = 'overlay clear fade-black';
  root.appendChild(fade);
  return {
    fadeOut() { fade.classList.add('on'); },
    remove() {
      el.remove();
      fade.classList.remove('on');
      setTimeout(() => fade.remove(), 380);
    },
  };
}

// ספירה לאחור: steps מספרים (למשל 2, 1) שמתחלקים שווה על פני seconds שניות
export function showCountdown(root, seconds, steps, onTick, onDone) {
  const el = overlay(root, 'clear', '');
  let n = steps;
  const ms = (seconds * 1000) / steps;
  const tick = () => {
    if (n <= 0) { el.remove(); onDone(); return; }
    el.innerHTML = `<div class="countdown">${n}</div>`;
    onTick?.(n);
    n--;
    el._t = setTimeout(tick, ms);
  };
  tick();
  return { cancel() { clearTimeout(el._t); el.remove(); } };
}

// סיום שלב: כוכבים, פריטים שנאספו, דמות שנפתחה (אם יש), וכפתורים: הבא, שוב, מפה,
// ודיוקן הדמות: החלפת דמות לפני ריצה חוזרת
export function showEnd(root, { result, meta, record, next, nextReady, character, onNext, onAgain, onChange, onMap }) {
  const { items, total, stars, bonuses } = result;
  const pct = total ? Math.round((items / total) * 100) : 0;
  const starsHtml = [0, 1, 2].map((i) => `<span class="star-wrap" style="animation-delay:${0.25 + i * 0.22}s">${starSvg(i < stars)}</span>`).join('');
  const notes = [];
  if (record.newBest) notes.push('<p class="note gold">שיא כוכבים חדש!</p>');
  if (record.nextOpened && next) notes.push(`<p class="note">נפתח שלב חדש: ${next.name}</p>`);
  const unlocked = record.unlockedNow.map((ch) => `
    <div class="unlocked">
      <span class="portrait sm">${portraitSvg(ch.id)}</span>
      <div><b>דמות חדשה נפתחה!</b><span>${ch.name}</span></div>
    </div>`).join('');
  const nextBtn = next
    ? (nextReady
      ? '<button class="btn" data-act="next">הבא</button>'
      : `<button class="btn" disabled title="${next.name}: בקרוב">הבא: בקרוב</button>`)
    : '';
  const el = overlay(root, 'end-screen', `
    <div class="card sheet end-card">
      <h2>הגעת לסוף ${meta.name}!</h2>
      <div class="stars" role="img" aria-label="${stars} מתוך 3 כוכבים">${starsHtml}</div>
      <div class="result-num">${items}</div>
      <p>${meta.item.plural} נאספו, <span style="unicode-bidi:isolate">${pct}%</span> מהפריטים בשלב</p>
      <p>בונוסים שנאספו: <span style="unicode-bidi:isolate">${bonuses}</span></p>
      ${notes.join('')}
      ${unlocked}
      <div class="end-buttons">
        ${nextBtn}
        <div class="btn-row">
          <button class="btn secondary" data-act="again">שוב</button>
          <button class="btn ghost" data-act="map">מפה</button>
          <button class="char-swap" data-act="change" aria-label="החלפת דמות לפני ריצה חוזרת" title="החלפת דמות">
            <span class="portrait sm">${portraitSvg(character)}</span>
          </button>
        </div>
      </div>
    </div>
  `);
  const popKeys = pushKeys((e) => (isBack(e) ? (el.remove(), onMap(), true) : false));
  el.remove = ((orig) => () => { popKeys(); orig.call(el); })(el.remove);
  el.querySelector('[data-act=next]')?.addEventListener('click', () => { el.remove(); onNext(); });
  el.querySelector('[data-act=again]').addEventListener('click', () => { el.remove(); onAgain(); });
  el.querySelector('[data-act=map]').addEventListener('click', () => { el.remove(); onMap(); });
  el.querySelector('[data-act=change]').addEventListener('click', () => { el.remove(); onChange(); });
  focusFirst(el);
  return el;
}

export function showRotate(root) {
  return overlay(root, 'rotate', `
    ${phoneSvg}
    <h2>סובבו את הטלפון</h2>
    <p>המשחק עובד במצב אנכי.<br/>טיפ: אפשר לנעול סיבוב מסך בהגדרות הטלפון.</p>
  `);
}

// הודעה קצרה באמצע המסך (למשל "הצליל מושתק" אחרי מקש M)
export function showToast(root, text) {
  root.querySelector('.mini-toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast panel mini-toast';
  el.textContent = text;
  root.appendChild(el);
  setTimeout(() => el.remove(), 1700);
  return el;
}

// בועת הסבר (הדרכה, והסברים בריצה הראשונה). seconds = 0: נשארת עד שמסירים אותה
export function showBubble(root, text, { seconds = 2.5, tone = '', sub = '' } = {}) {
  const el = document.createElement('div');
  el.className = `tut-bubble ${tone}`;
  el.setAttribute('role', 'status');
  el.textContent = text;
  if (sub) {
    const s = document.createElement('small');
    s.textContent = sub;
    el.appendChild(s);
  }
  root.appendChild(el);
  if (seconds > 0) {
    setTimeout(() => el.classList.add('out'), seconds * 1000);
    setTimeout(() => el.remove(), seconds * 1000 + 250);
  }
  return el;
}

// הדגמת התנועה: בטלפון יד שמחליקה, במחשב מקש חץ שמהבהב.
// dir: left / right / jump / slide / lane (ימינה או שמאלה)
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V6M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const HAND = `<svg class="hand" viewBox="0 0 48 56" aria-hidden="true">
  <path d="M19 30V9a4 4 0 0 1 8 0v15l2-.5a4 4 0 0 1 4.6 2.4l.4 1 1.6-.3a4 4 0 0 1 4.6 3.1l.3 1.4c.6 3 .7 6.1.2 9.1l-.9 5.3A9 9 0 0 1 31 53H24a10 10 0 0 1-8-4l-7.6-10.3a3.6 3.6 0 0 1 5.1-5L19 37z"
    fill="#FFF4E2" stroke="#1B2333" stroke-width="3" stroke-linejoin="round"/>
</svg>`;
export function showGestureHint(root, dir, keys) {
  const el = document.createElement('div');
  const dirs = dir === 'lane' ? ['left', 'right'] : [dir];
  el.className = `gesture-hint ${keys ? 'keys' : 'touch'} ${dirs.map((d) => `g-${d}`).join(' ')}`;
  el.setAttribute('aria-hidden', 'true');
  if (keys) {
    el.innerHTML = dirs.map((d) => `<span class="keycap k-${d}">${ARROW}</span>`).join('');
  } else {
    el.innerHTML = `<span class="hand-track">${HAND}</span>`;
  }
  root.appendChild(el);
  return el;
}

// כפתור "יציאה" באימון (בדמו הראשון אין כפתור כזה)
export function showExit(root, label, onExit) {
  const b = document.createElement('button');
  b.className = 'btn tut-skip';
  b.textContent = label;
  b.addEventListener('click', (e) => { e.stopPropagation(); b.disabled = true; onExit(); });
  root.appendChild(b);
  return b;
}
