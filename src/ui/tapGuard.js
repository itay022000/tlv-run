import { CONFIG } from '../config.js';

// חסימה קצרה אחרי כל מעבר מסך: לחיצה כפולה מהירה, או לחיצה שמגיעה בזמן המעבר,
// לא מפעילה כפתור במסך החדש. חוסם לחיצות על כפתורים (ל-Esc יש הגנה משלו, ב-keys.js),
// אבל לא את השליטה בריצה עצמה (החלקות וחצים)
let until = 0;

export function lockUi(seconds = CONFIG.ui.tapLockSeconds) {
  until = Math.max(until, performance.now() + seconds * 1000);
}

export const uiLocked = () => performance.now() < until;

const hasButton = (n) => n.nodeType === 1 && (n.tagName === 'BUTTON' || !!n.querySelector?.('button'));

// root: שכבת הממשק. כל מסך או חלון עם כפתורים שנוסף אליה או יורד ממנה = מעבר מסך
export function installTapGuard(root) {
  new MutationObserver((list) => {
    for (const m of list) {
      // מסך שיוצא (leaving) כבר נחסם כשהחדש נכנס: לא מאריכים בגללו את החסימה
      const gone = [...m.removedNodes].filter((n) => !n.classList?.contains('leaving'));
      if ([...m.addedNodes, ...gone].some(hasButton)) { lockUi(); return; }
    }
  }).observe(root, { childList: true });
  const block = (e) => {
    if (!uiLocked() || !e.target.closest?.('button, [role=button], .node, .char-tile')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  window.addEventListener('click', block, true);
}
