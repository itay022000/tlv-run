// שכבות מעל המשחק (זמניות עד שלב 3): פתיחה, השהיה, אופס, ספירה לאחור, סיום שלב, "סובבו את הטלפון".
// המסכים המלאים (מפת שלבים, בחירת דמות וכו') ייבנו בשלב 3.
import { logoSvg, phoneSvg, starSvg } from './icons.js';

function overlay(root, cls, html) {
  const el = document.createElement('div');
  el.className = `overlay ${cls}`;
  el.innerHTML = html;
  root.appendChild(el);
  return el;
}

const isTouch = () => window.matchMedia('(pointer: coarse)').matches;

export function showStart(root, onStart) {
  const touch = isTouch();
  const howto = touch
    ? `<b>החלקה ימינה / שמאלה</b><span>מעבר נתיב</span>
       <b>החלקה למעלה</b><span>קפיצה</span>
       <b>החלקה למטה</b><span>גלישה (באוויר: נחיתה מהירה)</span>`
    : `<b><span class="kbd">→</span><span class="kbd">←</span> או <span class="kbd">A</span><span class="kbd">D</span></b><span>מעבר נתיב</span>
       <b><span class="kbd">↑</span> / <span class="kbd">רווח</span> / <span class="kbd">W</span></b><span>קפיצה</span>
       <b><span class="kbd">↓</span> או <span class="kbd">S</span></b><span>גלישה (באוויר: נחיתה מהירה)</span>
       <b><span class="kbd">Esc</span> או <span class="kbd">P</span></b><span>השהיה</span>`;
  const el = overlay(root, 'start', `
    ${logoSvg()}
    <div class="card">
      <div class="howto">${howto}</div>
    </div>
    <button class="btn" data-act="start">שחק</button>
    <p class="tag-temp">שלב 2: הנמל המלא (מסכים ושמירה יגיעו בשלב 3)</p>
  `);
  el.querySelector('[data-act=start]').addEventListener('click', () => {
    el.remove();
    onStart();
  });
  return el;
}

export function showPause(root, { onResume, onRestart }) {
  const el = overlay(root, '', `
    <h2>הפסקה</h2>
    <div class="card" style="display:flex;flex-direction:column;gap:14px;align-items:center">
      <button class="btn" data-act="resume">המשך</button>
      <button class="btn secondary" data-act="restart">התחלה מחדש</button>
    </div>
    <p class="tag-temp">הגדרות ויציאה למפה יגיעו בשלב 3</p>
  `);
  el.querySelector('[data-act=resume]').addEventListener('click', () => { el.remove(); onResume(); });
  el.querySelector('[data-act=restart]').addEventListener('click', () => { el.remove(); onRestart(); });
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

export function showCountdown(root, seconds, onTick, onDone) {
  const el = overlay(root, 'clear', '');
  let n = seconds;
  const tick = () => {
    if (n <= 0) { el.remove(); onDone(); return; }
    el.innerHTML = `<div class="countdown">${n}</div>`;
    onTick?.(n);
    n--;
    el._t = setTimeout(tick, 800);
  };
  tick();
  return { cancel() { clearTimeout(el._t); el.remove(); } };
}

export function showEnd(root, { count, total, stars, bonuses, itemPlural, onAgain }) {
  const pct = total ? Math.round((count / total) * 100) : 0;
  const starsHtml = [0, 1, 2].map((i) => `<span class="star-wrap" style="animation-delay:${0.25 + i * 0.22}s">${starSvg(i < stars)}</span>`).join('');
  const el = overlay(root, '', `
    <div class="card sheet" style="display:flex;flex-direction:column;gap:12px;align-items:center">
      <h2>הגעת לסוף הנמל!</h2>
      <div class="stars" aria-label="${stars} כוכבים">${starsHtml}</div>
      <div class="result-num">${count}</div>
      <p>${itemPlural} נאספו, <span style="unicode-bidi:isolate">${pct}%</span> מהפריטים בשלב</p>
      <p>בונוסים שנאספו: <span style="unicode-bidi:isolate">${bonuses}</span></p>
      <p class="tag-temp">כפתורי "הבא" ו"מפה" ושמירת הכוכבים יגיעו בשלב 3</p>
      <div class="btn-row"><button class="btn" data-act="again">שוב</button></div>
    </div>
  `);
  el.querySelector('[data-act=again]').addEventListener('click', () => { el.remove(); onAgain(); });
  return el;
}

export function showRotate(root) {
  return overlay(root, 'rotate', `
    ${phoneSvg}
    <h2>סובבו את הטלפון</h2>
    <p>המשחק עובד במצב אנכי.<br/>טיפ: אפשר לנעול סיבוב מסך בהגדרות הטלפון.</p>
  `);
}
