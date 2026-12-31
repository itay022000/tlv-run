// קלט: מגע (החלקות) ומקלדת ← פקודות: left, right, jump, slide, pause.
// כיוונים לפי העולם: right = ימינה על המסך, לכיוון הים. ה-RTL של הממשק לא משפיע כאן.
import { CONFIG } from '../config.js';

const KEYS = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
  ArrowDown: 'slide', KeyS: 'slide',
  Escape: 'pause', KeyP: 'pause',
};

export class Input {
  constructor(surface) {
    this.surface = surface;
    this.queue = []; // { cmd, time }
    this.listeners = new Set();
    this.enabled = true;
    this.active = false; // המקלדת נתפסת רק בזמן משחק. בתפריטים המקשים פועלים כרגיל (Tab, רווח, Enter)
    this.touch = null; // { id, x, y, fired }

    surface.addEventListener('pointerdown', (e) => this.onDown(e), { passive: false });
    window.addEventListener('pointermove', (e) => this.onMove(e), { passive: false });
    window.addEventListener('pointerup', (e) => this.onUp(e));
    window.addEventListener('pointercancel', (e) => this.onUp(e));
    window.addEventListener('keydown', (e) => this.onKey(e));
    // מונע גלילה / הגדלה / משיכה-לרענון בטלפון
    // (חוץ מרשימות שגוללים בהן במסכים, שמסומנות ב-scrollable)
    surface.addEventListener('touchmove', (e) => {
      if (!e.target.closest?.('.scrollable')) e.preventDefault();
    }, { passive: false });
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    document.addEventListener('dblclick', (e) => e.preventDefault());
  }

  // מאזין לפקודות "מיידיות" (למשל השהיה), שלא נכנסות לתור
  onCommand(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }

  threshold() {
    const w = this.surface.clientWidth || 400;
    return Math.min(CONFIG.input.swipeThresholdPx, w * CONFIG.input.swipeThresholdScreenFraction);
  }

  onDown(e) {
    if (e.target.closest('button')) return; // כפתורים מטפלים בעצמם
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // החלקה מהפס התחתון היא הקטנת החלון באייפון, לא קפיצה
    if (e.pointerType !== 'mouse' && e.clientY > this.surface.getBoundingClientRect().bottom - CONFIG.input.bottomEdgeIgnorePx) return;
    this.touch = { id: e.pointerId, x: e.clientX, y: e.clientY, fired: false };
  }

  onMove(e) {
    const t = this.touch;
    if (!t || t.id !== e.pointerId || t.fired) return;
    const dx = e.clientX - t.x;
    const dy = e.clientY - t.y;
    const th = this.threshold();
    // ההחלקה מזוהה כבר תוך כדי תנועה, ברגע שעוברים את הסף: זה מה שהופך את השליטה למגיבה
    if (Math.abs(dx) < th && Math.abs(dy) < th) return;
    t.fired = true;
    if (Math.abs(dx) > Math.abs(dy)) this.push(dx > 0 ? 'right' : 'left');
    else this.push(dy < 0 ? 'jump' : 'slide');
    if (e.cancelable) e.preventDefault();
  }

  onUp(e) {
    if (this.touch && this.touch.id === e.pointerId) this.touch = null;
  }

  onKey(e) {
    if (!this.active) return;
    const cmd = KEYS[e.code];
    if (!cmd) return;
    e.preventDefault();
    if (e.repeat) return;
    this.push(cmd);
  }

  push(cmd) {
    for (const fn of this.listeners) fn(cmd);
    if (cmd === 'pause' || !this.enabled) return;
    this.queue.push({ cmd, time: performance.now() / 1000 });
    if (this.queue.length > 4) this.queue.shift();
  }

  // מחזיר את הפקודות שעדיין "חיות" (בתוך חלון ה-buffer)
  pending(now = performance.now() / 1000) {
    const max = CONFIG.input.bufferSeconds;
    this.queue = this.queue.filter((q) => now - q.time <= max);
    return this.queue;
  }

  consume(item) {
    const i = this.queue.indexOf(item);
    if (i >= 0) this.queue.splice(i, 1);
  }

  clear() { this.queue.length = 0; this.touch = null; }
}
