// שמירת התקדמות מקומית בדפדפן (localStorage).
// אם הדפדפן חוסם שמירה, המשחק ממשיך לעבוד בלי לשמור (available = false), והמפה מציגה הודעה קטנה.
// מבנה הנתונים כולל כבר עכשיו את כל מה שצריך לתנאי הפתיחה של הדמויות (שלב בנייה 11),
// כך שההתקדמות שנצברת מהיום תיחשב גם אז.
import { CONFIG } from '../config.js';
import { LEVEL_CATALOG, CHARACTERS } from '../content/catalog.js';

const KEY = 'tlvrun.save';
const VERSION = 1;

function fresh() {
  return {
    v: VERSION,
    // לכל שלב: done (סיימו פעם), stars (השיא), best (שיא פריטים), flawless (סיימו בלי לאבד לב),
    // cleanChallenge (עברו את אתגר הדקה ה-90 בלי פגיעה)
    levels: {},
    totals: { items: {}, bonuses: 0 }, // הקופה: פריטים לפי שלב, וסך הבונוסים
    unlocked: ['runner'], // דמויות שנפתחו
    character: 'runner', // הדמות האחרונה שנבחרה
    selectedLevel: 'harbor', // השלב האחרון שנבחר במפה
    settings: { music: CONFIG.settings.musicVolume, sfx: CONFIG.settings.sfxVolume, muted: false },
    tutorialDone: false, // ההדרכה "חימום על המזח" הוצגה (או שדילגו עליה)
    partySeen: false, // מסיבת הסיום הוצגה פעם אחת (מהפעם השנייה אפשר לדלג)
    testUnlock: false, // זמני, לבדיקות: כל השלבים שכבר נבנו וכל הדמויות פתוחים (כפתור בהגדרות). יוסר בשלב הליטוש
  };
}

// משלים שדות חסרים (שמירה ישנה), כך ששמירות קודמות תמיד נטענות
function normalize(d) {
  const f = fresh();
  if (!d || typeof d !== 'object') return f;
  return {
    ...f,
    ...d,
    v: VERSION,
    levels: { ...(d.levels || {}) },
    totals: { ...f.totals, ...(d.totals || {}), items: { ...((d.totals && d.totals.items) || {}) } },
    unlocked: Array.isArray(d.unlocked) && d.unlocked.includes('runner') ? d.unlocked : ['runner', ...(d.unlocked || [])],
    settings: { ...f.settings, ...(d.settings || {}) },
  };
}

export class Save {
  constructor() {
    this.available = true;
    let raw = null;
    try {
      raw = window.localStorage.getItem(KEY);
      // בדיקת כתיבה: בחלק מהדפדפנים הקריאה עובדת אבל הכתיבה נכשלת
      window.localStorage.setItem(`${KEY}.test`, '1');
      window.localStorage.removeItem(`${KEY}.test`);
    } catch (e) {
      this.available = false;
    }
    let parsed = null;
    try { parsed = raw ? JSON.parse(raw) : null; } catch (e) { parsed = null; }
    this.data = normalize(parsed);
  }

  write() {
    if (!this.available) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch (e) {
      this.available = false;
    }
  }

  // מחיקת ההתקדמות (מסך ההגדרות). ההגדרות עצמן (עוצמות) נשמרות
  reset() {
    const settings = this.data.settings;
    this.data = fresh();
    this.data.settings = settings;
    this.write();
  }

  // ---------- שלבים ----------
  level(id) { return this.data.levels[id] || {}; }

  // שלב פתוח: הראשון תמיד, וכל שלב שהקודם לו הסתיים
  isOpen(id) {
    const i = LEVEL_CATALOG.findIndex((l) => l.id === id);
    if (this.data.testUnlock && LEVEL_CATALOG[i]?.def) return true; // מצב בדיקה (זמני)
    return i === 0 || (i > 0 && !!this.data.levels[LEVEL_CATALOG[i - 1].id]?.done);
  }

  totalStars() {
    return LEVEL_CATALOG.reduce((a, l) => a + (this.data.levels[l.id]?.stars || 0), 0);
  }

  // ---------- דמויות ----------
  // ההישג הושג (בלי קשר לשלב של הדמות)
  achieved(ch) {
    const p = ch.progress(this.data);
    return p.have >= p.need;
  }

  isUnlocked(id) { return !!this.data.testUnlock || this.data.unlocked.includes(id); } // במצב בדיקה (זמני) כל הדמויות פתוחות

  // דמות נפתחת רק כשמשיגים את ההישג וגם עוברים את השלב שלה. מחזיר את הדמויות שנפתחו עכשיו
  checkUnlocks() {
    const added = [];
    for (const ch of CHARACTERS) {
      if (this.data.unlocked.includes(ch.id)) continue; // לפי ההתקדמות האמיתית, גם במצב בדיקה
      if (this.achieved(ch) && this.data.levels[ch.level]?.done) {
        this.data.unlocked.push(ch.id);
        this.data.newChars = [...(this.data.newChars || []), ch.id]; // מסומנות "חדש!" עד שנכנסים למסך הדמויות
        added.push(ch);
      }
    }
    return added;
  }

  // ---------- סיום ריצה ----------
  // נקרא כשמסיימים שלב. הפריטים והבונוסים נכנסים לקופה רק בסיום שלב
  // (כך ריצה שננטשה או התחילה מחדש לא נספרת פעמיים).
  // מחזיר: האם זה שיא כוכבים, האם השלב הבא נפתח עכשיו, ואילו דמויות נפתחו
  recordFinish(levelId, { items, bonuses, stars, flawless, cleanChallenge }) {
    const prev = this.data.levels[levelId] || {};
    const i = LEVEL_CATALOG.findIndex((l) => l.id === levelId);
    const next = LEVEL_CATALOG[i + 1];
    const nextWasOpen = next ? this.isOpen(next.id) : true;
    this.data.levels[levelId] = {
      done: true,
      stars: Math.max(prev.stars || 0, stars),
      best: Math.max(prev.best || 0, items),
      flawless: !!(prev.flawless || flawless),
      cleanChallenge: !!(prev.cleanChallenge || cleanChallenge),
    };
    this.data.totals.items[levelId] = (this.data.totals.items[levelId] || 0) + items;
    this.data.totals.bonuses += bonuses;
    const unlockedNow = this.checkUnlocks();
    this.write();
    return {
      newBest: stars > (prev.stars || 0) && !!prev.done,
      nextOpened: !!next && !nextWasOpen,
      unlockedNow,
    };
  }

  setCharacter(id) { this.data.character = id; this.write(); }
  clearNewChars() { if (this.data.newChars?.length) { this.data.newChars = []; this.write(); } }
  setSelectedLevel(id) { this.data.selectedLevel = id; this.write(); }
  setSettings(patch) { Object.assign(this.data.settings, patch); this.write(); }
  setTestUnlock(on) {
    this.data.testUnlock = on;
    // כשסוגרים את מצב הבדיקה: דמות שעוד לא נפתחה באמת מתחלפת בחזרה לרץ
    if (!on && !this.data.unlocked.includes(this.data.character)) this.data.character = 'runner';
    this.write();
  }
  setPartySeen() { if (!this.data.partySeen) { this.data.partySeen = true; this.write(); } }
  setTutorialDone() { if (!this.data.tutorialDone) { this.data.tutorialDone = true; this.write(); } }
}
