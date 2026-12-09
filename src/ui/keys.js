// מקש Esc (ו-P בהשהיה) בתפריטים: רק המסך העליון מקבל אותו.
// כל מסך שנפתח רושם מטפל, ומסיר אותו כשהוא נסגר.
const stack = [];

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
