// נקודת הכניסה של TLV RUN
import { App } from './ui/App.js';

try {
  new App({
    app: document.getElementById('app'),
    canvas: document.getElementById('game'),
    ui: document.getElementById('ui'),
  });
} catch (e) {
  // מכשיר / דפדפן בלי תמיכה בתלת-ממד (WebGL): הודעה ברורה במקום מסך ריק
  console.error(e);
  document.getElementById('ui').innerHTML = `
    <div class="overlay" style="background:#1B2333">
      <h2>אופס, אין תלת-ממד</h2>
      <p>הדפדפן הזה לא מצליח להפעיל גרפיקה תלת-ממדית (WebGL).<br/>נסו דפדפן אחר (Chrome או Safari מעודכנים).</p>
    </div>`;
}
