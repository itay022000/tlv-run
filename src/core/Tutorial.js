// הדרכה "חימום על המזח": ריצת דמו קצרה בקצה הנמל, לפני הריצה הראשונה בשלב 1.
// בדמו אין כישלון והלבבות לא נגמרים. מול כל מכשול המשחק מאט, מופיעה הדגמה של התנועה,
// וממשיכים רק אחרי שהפעולה נעשית. כל המספרים ב-config.js תחת tutorial.
import { CONFIG } from '../config.js';
import { harborObstacles } from '../content/obstacles/harbor.js';
import { beachBall } from '../content/obstacles/beachball.js';
import * as Screens from '../ui/Screens.js';

const FAR = 1e6; // נקודת שמירה, אתגר וקו סיום: אין בדמו, אז הם "רחוקים מאוד"

// המסלול של הדמו, באותו מבנה כמו שלב רגיל (LevelBuilder), כדי שהעולם והמנוע יעבדו בלי שינוי
export function buildTutorialPlan() {
  const T = CONFIG.tutorial;
  const all = [...Array(CONFIG.lanes.count).keys()];
  const mid = 1;
  const obstacles = [
    { d: T.ballAt, kind: 'block', def: beachBall, lanes: [mid] },
    { d: T.laneAt, kind: 'block', def: harborObstacles.block, lanes: [mid] },
    { d: T.jumpAt, kind: 'low', def: harborObstacles.low, lanes: [...all] },
    { d: T.slideAt, kind: 'high', def: harborObstacles.high, lanes: [...all] },
    { d: T.shieldTestAt, kind: 'block', def: harborObstacles.block, lanes: [mid] },
  ];
  obstacles.forEach((o, i) => { o.id = i; o.hit = false; });
  const bonuses = [{ id: 0, d: T.bonusAt, lane: mid, h: CONFIG.bonus.groundHeight, collected: false, type: 'shield' }];
  return {
    length: FAR, checkpoint: FAR, challengeAt: FAR, cart: { d: FAR },
    obstacles, items: [], bonuses, totalItems: 0, tutorial: true,
  };
}

// הצעדים: מתי מאטים, איזו פעולה מחכים לה, ומה כתוב בבועה (טלפון / מחשב)
function steps(plan) {
  const T = CONFIG.tutorial;
  const [, lane, jump, slide] = plan.obstacles;
  const bonus = plan.bonuses[0];
  return [
    { id: 'lane', at: lane.d - lane.def.hitbox.depth / 2, action: 'lane', obstacle: lane,
      touch: 'אופניים! מחליקים ימינה או שמאלה', keys: 'אופניים! לוחצים על חץ ימינה או שמאלה' },
    { id: 'jump', at: jump.d, action: 'jump', obstacle: jump,
      touch: 'קרשים! מחליקים למעלה כדי לקפוץ', keys: 'קרשים! לוחצים על חץ למעלה כדי לקפוץ' },
    { id: 'slide', at: slide.d, action: 'slide', obstacle: slide,
      touch: 'שמשייה! מחליקים למטה כדי לגלוש', keys: 'שמשייה! לוחצים על חץ למטה כדי לגלוש' },
    // הבונוס: מחכים רק אם הדמות לא בנתיב שלו
    { id: 'bonus', at: bonus.d, action: 'bonus', lane: bonus.lane,
      touch: 'בונוס! עוברים לנתיב שלו כדי לאסוף', keys: 'בונוס! עוברים לנתיב שלו כדי לאסוף' },
  ].map((s) => ({ ...s, freeze: T.freezeMeters[s.action] }));
}

// טווח המרחקים מהמכשול (מטרים, ממרכזו) שבו קפיצה או גלישה שמתחילות עכשיו עוברות אותו בשלום.
// מחושב מהמספרים של config.js, כך שכיוונון של הקפיצה או הגלישה מתעדכן כאן לבד
function clearWindow(action, o) {
  const speed = CONFIG.run.baseSpeed;
  const reach = o.def.hitbox.depth / 2 + CONFIG.runner.halfDepth; // מאיפה עד איפה הגוף חופף למכשול
  if (action === 'jump') {
    // החלק של הקפיצה שבו הרגליים מעל המכשול: u(1-u) > yMax / 4H
    const k = o.def.hitbox.yMax / (4 * CONFIG.jump.height);
    const u0 = (1 - Math.sqrt(1 - 4 * k)) / 2;
    const run = CONFIG.jump.duration * speed;
    return [reach + u0 * run, (1 - u0) * run - reach];
  }
  if (action === 'slide') return [reach, CONFIG.slide.duration * speed - reach];
  return [0, Infinity];
}

// אילו פקודות מותרות: בהתחלה אף אחת (הכדור חייב לפגוע), ואז כל תנועה שכבר נלמדה.
// בזמן המתנה מול מכשול נחשבת רק הפעולה שמלמדים, ותנועה אחרת פשוט לא קורית
const CMDS = { lane: ['left', 'right'], jump: ['jump'], slide: ['slide'], bonus: ['left', 'right'] };

export class Tutorial {
  // game: המשחק. onEnd(skipped): נקרא בסוף הדמו או בדילוג. practice: נפתח מכפתור "אימון" במפה
  constructor(game, { onEnd, practice }) {
    this.game = game;
    this.onEnd = onEnd;
    this.practice = practice;
    this.keys = !window.matchMedia('(pointer: coarse)').matches;
    this.steps = steps(game.plan);
    this.stepIndex = 0;
    this.learned = new Set();
    this.waiting = null; // הצעד שמחכים לו עכשיו
    this.done = false;
    this.timeScale = 1;
    this.heartsShown = false;
    this.ballHit = false;
    this.shieldShown = false;
    this.ending = false;
    this.timers = [];
    this.offs = ['lane', 'jump', 'slide', 'drop'].map((ev) =>
      game.events.on(ev, () => this.onAction(ev === 'drop' ? 'slide' : ev)));
    // בפעם הראשונה מדלגים על ההדרכה וממשיכים לריצה; באימון רק יוצאים ממנו, חזרה למפה
    this.skipEl = Screens.showSkip(game.ui, practice ? 'יציאה' : 'דלג', () => this.finish(true));
  }

  later(fn, s) { this.timers.push(setTimeout(fn, s * 1000)); }

  bubble(text, seconds, tone) {
    this.bubbleEl?.remove();
    this.bubbleEl = Screens.showBubble(this.game.ui, text, { seconds, tone });
  }

  // מסננים את תור הפקודות לפני שהדמות מקבלת אותו
  filterInput(input) {
    const r = this.game.runner;
    for (const q of [...input.pending()]) {
      const w = this.waiting;
      // לחיצה על הכפתור המבוקש מפסיקה את ההילוך האיטי מיד. אם היא מוקדמת מדי (קפיצה או גלישה
      // שהיו נגמרות לפני המכשול), הדמות מבצעת אותה בדיוק ברגע הנכון, כדי שלא תיפגע
      if (w && w.obstacle && CMDS[w.action].includes(q.cmd)) {
        const [, max] = clearWindow(w.action, w.obstacle);
        if (w.obstacle.d - r.d > max) {
          input.consume(q);
          this.armed = { cmd: q.cmd, at: w.obstacle.d - w.freeze };
          this.release();
        }
        continue;
      }
      // פעולה שמחכה לרגע הנכון: לחיצות נוספות מאותו סוג לא נחשבות
      if (this.armed && q.cmd === this.armed.cmd) { input.consume(q); continue; }
      const ok = w ? CMDS[w.action].includes(q.cmd)
        : [...this.learned].some((a) => CMDS[a].includes(q.cmd));
      if (!ok) input.consume(q);
    }
  }

  onAction(action) {
    const w = this.waiting;
    if (!w || w.action === 'bonus' || w.action !== action) return;
    // נחשבת רק פעולה שבאמת עוברת את המכשול. קפיצה או גלישה מוקדמות מדי קורות, אבל לא נחשבות,
    // והדמו ממשיך לחכות (ולא נעצר בזמן שהדמות באוויר או גולשת, ראו update)
    const dist = w.obstacle.d - this.game.runner.d;
    const [min, max] = clearWindow(w.action, w.obstacle);
    if (dist < min || dist > max) return;
    this.release();
  }

  release() {
    const w = this.waiting;
    this.waiting = null;
    this.learned.add(w.action === 'bonus' ? 'lane' : w.action);
    this.hintEl?.remove();
    this.hintEl = null;
    this.bubble('יופי!', CONFIG.tutorial.praiseSeconds, 'praise');
    this.game.audio.play('ui');
    this.timeScale = 1; // ההילוך האיטי נגמר מיד עם הלחיצה
  }

  // פגיעה בדמו: הלב מתרוקן כמו בריצה אמיתית (הוא לא חוזר). הלב האחרון לא יורד, כך שאין כישלון (ב-Game)
  onHit() {
    if (this.ballHit) return;
    this.ballHit = true;
    this.bubble('נשארו 2 לבבות', CONFIG.tutorial.bubbleSeconds);
  }

  onBonus() {
    if (this.shieldShown) return;
    this.shieldShown = true;
    this.bubble('מגן! 5 שניות שבהן שום מכשול לא פוגע בך', CONFIG.tutorial.bubbleSeconds);
  }

  // נקרא בכל פריים, עם הזמן האמיתי (לא המואט). מחזיר את קצב הזמן של המשחק
  update(dt) {
    const g = this.game;
    const T = CONFIG.tutorial;
    const r = g.runner;
    // ההסבר על הלבבות: אחרי ששם ההדרכה נעלם, ולפני שהכדור מגיע
    this.clock = (this.clock || 0) + dt;
    if (!this.heartsShown && g.state === 'running' && this.clock >= CONFIG.ui.levelNameSeconds) {
      this.heartsShown = true;
      this.bubble('יש לך 3 לבבות בכל שלב. כל פגיעה מורידה לב.', T.bubbleSeconds + 0.6);
    }
    // הצעד הבא: כשמתקרבים אליו מתחילים להאט ומציגים את ההדגמה
    const next = this.steps[this.stepIndex];
    if (!this.waiting && next && r.d >= next.at - T.slowMeters) {
      this.stepIndex++;
      const already = next.action === 'bonus' && r.lane === next.lane && !r.changingLane;
      if (!already) {
        this.waiting = next;
        const dir = next.action === 'bonus' ? (next.lane > r.lane ? 'right' : 'left') : next.action;
        this.bubble(this.keys ? next.keys : next.touch, 0);
        this.hintEl = Screens.showGestureHint(g.ui, dir, this.keys);
      }
    }
    const w = this.waiting;
    if (w && w.action === 'bonus' && r.lane === w.lane) this.release();
    if (this.armed && r.d >= this.armed.at) {
      r.tryCommand(this.armed.cmd, g.events);
      this.armed = null;
    }

    // עברנו את המכשול בלי שהפעולה נחשבה (למשל קפיצה מוקדמת שנחתה עליו): ממשיכים הלאה
    const ob = this.waiting?.obstacle;
    if (ob && r.d > ob.d + ob.def.hitbox.depth / 2 + CONFIG.runner.halfDepth + 0.5) {
      this.learned.add(this.waiting.action);
      this.waiting = null;
      this.hintEl?.remove();
      this.hintEl = null;
      this.bubbleEl?.remove();
    }

    let target = 1;
    let frozen = false;
    if (this.waiting) {
      target = T.slowFactor;
      // עוצרים רק כשהדמות על הקרקע, אחרת היא "תיתקע" באוויר בלי יכולת לקפוץ שוב
      const busy = r.airborne || r.sliding || r.changingLane;
      frozen = !busy && r.d >= this.waiting.at - this.waiting.freeze;
    }
    if (frozen) this.timeScale = 0;
    else {
      const k = Math.min(1, dt / T.slowRampSeconds);
      this.timeScale += (Math.max(target, 0.02) - this.timeScale) * Math.min(1, k * 3);
      if (Math.abs(this.timeScale - target) < 0.01) this.timeScale = target;
    }

    if (!this.ending && r.d >= T.endAt) {
      this.ending = true;
      // במחשב: גם המקשים שהדמו לא מלמד (השהיה והשתקה)
      const sub = this.keys ? 'Esc או P: השהיה · M: השתקה' : '';
      this.bubbleEl?.remove();
      this.bubbleEl = Screens.showBubble(g.ui, this.practice ? 'כל הכבוד! חוזרים למפה' : 'מוכנים? רצים לנמל!',
        { seconds: T.endSeconds + (sub ? 0.8 : 0), tone: 'praise', sub });
      this.later(() => this.finish(false), T.endSeconds + (this.keys ? 0.8 : 0));
    }
    return this.timeScale;
  }

  finish(skipped) {
    if (this.done) return;
    this.dispose();
    this.onEnd(skipped);
  }

  // יציאה באמצע (מפה / התחלה מחדש) או בסוף
  dispose() {
    this.done = true;
    this.timers.forEach(clearTimeout);
    this.offs.forEach((off) => off());
    for (const k of ['bubbleEl', 'hintEl', 'skipEl']) { this[k]?.remove(); this[k] = null; }
  }
}
