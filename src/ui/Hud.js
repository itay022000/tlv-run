// התצוגה בזמן ריצה: לבבות ומונה פריטים מימין למעלה, כפתור השהיה משמאל למעלה,
// ומתחת למונה: הבונוס הפעיל עם טבעת שמתרוקנת.
import { heartSvg, iceCreamSvg, pauseSvg, bonusSvgs, ITEM_ICONS } from './icons.js';

const RING = 2 * Math.PI * 21; // היקף טבעת הזמן של הבונוס

export class Hud {
  constructor(root, { onPause }) {
    this.el = document.createElement('div');
    this.el.className = 'hud';
    this.el.innerHTML = `
      <div class="hud-right">
        <div class="panel hearts" aria-label="לבבות"></div>
        <div class="panel counter" aria-label="פריטים">
          <span class="icon">${iceCreamSvg}</span><span class="num">0</span>
        </div>
        <div class="panel bonus" aria-label="בונוס פעיל" style="display:none">
          <svg class="ring" viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r="21" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="4"/>
            <circle class="ring-fg" cx="24" cy="24" r="21" fill="none" stroke="#FFC93C" stroke-width="4"
              stroke-linecap="round" stroke-dasharray="${RING}" stroke-dashoffset="0" transform="rotate(-90 24 24)"/>
          </svg>
          <span class="bonus-icon"></span>
        </div>
      </div>
      <button class="panel btn-pause" aria-label="השהיה">${pauseSvg}</button>
    `;
    root.appendChild(this.el);
    this.heartsEl = this.el.querySelector('.hearts');
    this.counterEl = this.el.querySelector('.counter');
    this.numEl = this.el.querySelector('.num');
    this.el.querySelector('.btn-pause').addEventListener('click', (e) => {
      e.stopPropagation();
      onPause();
    });
    this.maxHearts = 3;
    this.hearts = -1;
    this.count = -1;
  }

  // בהדרכה אין פריטים, אז המונה מוסתר
  setTutorial(on) { this.el.classList.toggle('tutorial', on); }
  // סמל הפריט של השלב במונה
  setLevel(id) { this.counterEl.querySelector('.icon').innerHTML = ITEM_ICONS[id] || iceCreamSvg; }

  setHearts(n, max = this.maxHearts) {
    if (n === this.hearts && max === this.maxHearts) return;
    const lost = n < this.hearts;
    this.maxHearts = max;
    this.heartsEl.innerHTML = Array.from({ length: max }, () => heartSvg).join('');
    // הלב האחרון שאבד מתרוקן מימין לשמאל
    [...this.heartsEl.children].forEach((h, i) => {
      if (i >= n) h.classList.add('lost');
      if (lost && i === n) h.classList.add('pop');
    });
    this.hearts = n;
  }

  setCount(n) {
    if (n === this.count) return;
    const up = n > this.count && this.count >= 0;
    this.count = n;
    this.numEl.textContent = String(n);
    if (up) {
      this.counterEl.classList.remove('bump');
      void this.counterEl.offsetWidth;
      this.counterEl.classList.add('bump');
    }
  }

  // type = null מסתיר. frac = כמה זמן נשאר (1 עד 0). blink = השנייה האחרונה
  setBonus(type, frac = 1, blink = false) {
    if (!this.bonusEl) {
      this.bonusEl = this.el.querySelector('.bonus');
      this.bonusIcon = this.el.querySelector('.bonus-icon');
      this.ringEl = this.el.querySelector('.ring-fg');
    }
    if (!type) {
      if (this.bonusType) this.bonusEl.style.display = 'none';
      this.bonusType = null;
      return;
    }
    if (type !== this.bonusType) {
      this.bonusType = type;
      this.bonusIcon.innerHTML = bonusSvgs[type];
      this.bonusEl.style.display = '';
      this.bonusEl.classList.remove('bump');
      void this.bonusEl.offsetWidth;
      this.bonusEl.classList.add('bump');
    }
    this.ringEl.setAttribute('stroke-dashoffset', String(RING * (1 - frac)));
    this.bonusEl.classList.toggle('blink', blink);
  }

  show(v) { this.el.style.display = v ? '' : 'none'; }
}
