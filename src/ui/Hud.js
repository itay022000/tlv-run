// התצוגה בזמן ריצה: לבבות ומונה פריטים מימין למעלה, כפתור השהיה משמאל למעלה.
import { heartSvg, iceCreamSvg, pauseSvg } from './icons.js';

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

  show(v) { this.el.style.display = v ? '' : 'none'; }
}
