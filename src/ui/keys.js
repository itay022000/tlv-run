// מקש Esc (ו-P בהשהיה) בתפריטים: רק המסך העליון מקבל אותו.
// כל מסך שנפתח רושם מטפל, ומסיר אותו כשהוא נסגר.
import { CONFIG } from '../config.js';

let lastBack = -1e9; // מתי טופל Esc אחרון

const stack = [];

// לחיצה כפולה מהירה על Esc (או P) לא מדלגת על שני מסכים: Esc נוסף מיד אחרי Esc נחסם לרגע.
// Esc ראשון עובד תמיד, גם מיד אחרי שמסך נפתח. נבדק לפני כל מטפל אחר (גם ההשהיה בריצה)
window.addEventListener('keydown', (e) => {
  if (e.repeat || (e.code !== 'Escape' && e.code !== 'KeyP')) return;
  if (performance.now() - lastBack < CONFIG.ui.tapLockSeconds * 1000) {
    e.preventDefault();
    e.stopImmediatePropagation();
    return;
  }
  lastBack = performance.now();
}, true);

window.addEventListener('keydown', (e) => {
  if (e.repeat || !stack.length) return;
  const top = stack[stack.length - 1];
  if (top(e) === true) e.preventDefault();
});

// fn(e) מחזיר true אם טיפל במקש. מחזיר פונקציה שמסירה את המטפל
export function pushKeys(fn) {
  stack.push(fn);
  return () => {
    const i = stack.lastIndexOf(fn);
    if (i >= 0) stack.splice(i, 1);
  };
}

export const isBack = (e) => e.code === 'Escape';
