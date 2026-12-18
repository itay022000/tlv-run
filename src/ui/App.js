// ניהול המסכים והזרימה: מסך פתיחה ← מפת שלבים ← בחירת דמות ← משחק ← סיום שלב.
// מפת השלבים היא "הבית": כל המסכים חוזרים אליה. מהמשחק מגיעים להשהיה ובחזרה.
// כפתור "חזרה" של הטלפון (או של הדפדפן) מחזיר מסך אחורה ולא יוצא מהמשחק.
import { CONFIG } from '../config.js';
import { Game } from '../core/Game.js';
import { Save } from '../save/Save.js';
import { LEVEL_CATALOG, levelMeta, CHARACTERS } from '../content/catalog.js';
import * as Menus from './Menus.js';
import * as Screens from './Screens.js';
import { pushKeys, isBack } from './keys.js';
import { installTapGuard } from './tapGuard.js';

export class App {
  constructor({ app, canvas, ui }) {
    this.ui = ui;
    this.save = new Save();
    document.documentElement.style.setProperty('--tr', `${CONFIG.ui.transitionSeconds}s`);

    const first = LEVEL_CATALOG.find((l) => l.def).def;
    this.game = new Game({
      app, canvas, ui,
      level: first,
      hooks: {
        onFinish: (r) => this.onFinish(r),
        onExitToMap: () => this.go('map'),
        openSettings: () => this.openSettings(true),
        isMuted: () => this.save.data.settings.muted,
        toggleMute: () => this.toggleMute(false),
      },
    });
    this.applySettings();

    this.screen = null; // המסך הנוכחי: { name, el, popKeys, back }
    this.overlays = []; // חלונות מעל המסך (דיאלוג, הגדרות מתוך ההשהיה)
    this.guard = false;
    installTapGuard(this.ui);
    window.addEventListener('popstate', () => this.onHistoryBack());
    // מקש M במחשב: משתיק ומחזיר את הצליל בכל רגע, גם באמצע ריצה
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'KeyM' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      this.toggleMute(true);
    });
    window.__app = this; // לבדיקות אוטומטיות

    this.go('start');
  }

  // השתקה מהירה (כפתור הרמקול בהשהיה, או מקש M). מעדכן כל מקום שמציג את מצב ההשתקה
  toggleMute(withToast) {
    const m = !this.save.data.settings.muted;
    this.save.setSettings({ muted: m });
    this.applySettings();
    this.game.pauseEl?.setMuted?.(m);
    document.querySelectorAll('.toggle[data-act=mute]').forEach((t) => t.dispatchEvent(new CustomEvent('sync')));
    if (!m) this.click();
    if (withToast) Screens.showToast(this.ui, m ? 'הצליל מושתק' : 'הצליל חזר');
  }

  applySettings() {
    const st = this.save.data.settings;
    this.game.audio.setVolume(st.sfx, st.muted, st.music);
  }

  // ---------- ניווט ----------
  // name: start | map | chars | achievements | settings
  go(name, params = {}) {
    const old = this.screen;
    const build = {
      start: () => Menus.startScreen({
        onPlay: () => {
          this.game.audio.unlock(); // הדפדפן מאפשר צליל רק אחרי לחיצה
          this.click();
          this.go('map');
        },
      }),
      map: () => Menus.mapScreen({
        save: this.save,
        // ישר לשלב (או לדמו, בפעם הראשונה) עם הדמות שבכרטיס. הכרטיס עצמו פותח את בחירת הדמות
        onPlay: (l) => { this.click(); this.startGame(l, this.save.data.character); },
        onCharacter: () => this.click(),
        onAchievements: () => { this.click(); this.go('achievements'); },
        onSettings: () => { this.click(); this.go('settings'); },
        onTraining: () => this.practice(),
        notice: params.notice,
      }),
      chars: () => Menus.charactersScreen({
        save: this.save,
        level: params.level,
        onBack: () => this.back(),
        onStart: (charId) => { this.click(); this.startGame(params.level, charId); },
        afterEnd: !!params.afterEnd,
        next: params.next || null,
        onNext: (charId) => { this.click(); this.startGame(params.next, charId); },
        onMap: () => { this.click(); this.go('map'); },
      }),
      achievements: () => Menus.achievementsScreen({ save: this.save, onBack: () => this.back() }),
      settings: () => this.buildSettings(false),
    }[name];

    const el = build();
    this.ui.appendChild(el);
    const back = { map: null, start: null }[name] === null ? null : () => this.go('map');
    const popKeys = pushKeys((e) => {
      if (this.overlays.length) return false;
      if (isBack(e) && back) { this.back(); return true; }
      return false;
    });
    this.screen = { name, el, popKeys, back };
    // החלפה במקום (בחירת שלב במפה): בלי אנימציה, כדי שהמפה לא "תהבהב"
    if (params.quiet) el.classList.add('no-anim');
    if (old) this.leave(old, !!params.quiet);
    if (back) this.ensureGuard();
    Screens.focusFirst(el.primary ? { querySelector: () => el.primary } : el);
  }

  leave(scr, instant) {
    scr.popKeys();
    const el = scr.el;
    if (instant) { el.remove(); return; }
    el.classList.add('leaving');
    el.style.pointerEvents = 'none';
    setTimeout(() => el.remove(), CONFIG.ui.transitionSeconds * 1000);
  }

  back() {
    this.click();
    if (this.screen?.el?.backInside?.()) return; // קודם חזרה בתוך המסך (למשל מדמות נעולה לדמות שלי)
    this.screen?.back?.();
  }

  click() { this.game.audio.play('ui'); }

  // ---------- כפתור "חזרה" של הטלפון ----------
  // כשלא נמצאים במסך הבית, יש רשומה אחת נוספת בהיסטוריה. "חזרה" צורכת אותה, ואנחנו מטפלים בזה בעצמנו
  ensureGuard() {
    if (this.guard) return;
    try {
      history.pushState({ tlv: 1 }, '');
      this.guard = true;
    } catch (e) { /* בלי היסטוריה: רק הכפתורים במסך */ }
  }

  onHistoryBack() {
    this.guard = false;
    if (this.overlays.length) {
      this.overlays[this.overlays.length - 1].close();
    } else if (this.screen) {
      this.screen.back?.();
    } else if (this.game.state === 'running' || this.game.state === 'intro') {
      this.game.pause();
    }
    const home = this.screen && !this.screen.back;
    if (!home) this.ensureGuard();
  }

  // ---------- משחק ----------
  startGame(meta, charId) {
    if (this.screen) { this.leave(this.screen); this.screen = null; }
    this.save.setSelectedLevel(meta.id);
    this.save.setCharacter(charId);
    this.currentLevel = meta;
    this.ensureGuard();
    // לפני הריצה הראשונה בשלב 1: הדרכה "חימום על המזח", ומיד אחריה הריצה האמיתית
    if (meta.id === 'harbor' && !this.save.data.tutorialDone) {
      this.game.startTutorial({
        onEnd: () => {
          this.save.setTutorialDone();
          this.game.startLevel(meta.def, charId);
        },
      });
      return;
    }
    this.game.startLevel(meta.def, charId);
  }

  // כפתור "אימון" במפה (ליד הנמל): הדמו שוב, ובסופו חזרה למפה
  practice() {
    this.click();
    if (this.screen) { this.leave(this.screen); this.screen = null; }
    this.ensureGuard();
    const ch = this.save.data.character;
    this.game.startTutorial({
      practice: true,
      characterId: this.save.isUnlocked(ch) ? ch : 'runner',
      onEnd: () => {
        this.save.setTutorialDone();
        this.game.toMenu();
        this.go('map');
      },
    });
  }

  onFinish(result) {
    const meta = levelMeta(result.levelId);
    const record = this.save.recordFinish(result.levelId, result);
    // אחרי פלורנטין: מסיבת הסיום (כל דמות שנפתחה רוקדת), ורק אחריה מסך הסיום. מהפעם השנייה אפשר לדלג
    if (meta.id === 'florentin') {
      const ids = CHARACTERS.filter((c) => this.save.isUnlocked(c.id)).map((c) => c.id);
      const chosen = ids.includes(this.game.character) ? this.game.character : ids[0];
      this.game.playParty({ ids, chosen, canSkip: !!this.save.data.partySeen }, () => {
        this.save.setPartySeen();
        this.showEndScreen(result, meta, record);
      });
      return;
    }
    this.showEndScreen(result, meta, record);
  }

  showEndScreen(result, meta, record) {
    const i = LEVEL_CATALOG.indexOf(meta);
    const next = LEVEL_CATALOG[i + 1] || null;
    if (record.nextOpened && next) this.save.setSelectedLevel(next.def ? next.id : meta.id);
    this.game.endEl = Screens.showEnd(this.ui, {
      result, meta, record, next,
      nextReady: !!next?.def,
      character: this.game.character,
      onNext: () => { this.click(); this.game.endEl = null; this.startGame(next, this.game.character); },
      onAgain: () => { this.click(); this.game.endEl = null; this.startGame(meta, this.game.character); },
      onChange: () => { this.click(); this.game.endEl = null; this.game.toMenu(); this.go('chars', { level: meta, afterEnd: true, next: next?.def ? next : null }); },
      onMap: () => { this.click(); this.game.endEl = null; this.game.toMenu(); this.go('map'); },
    });
    // "טינג" לכל כוכב, בזמן שהוא מופיע (השלישי גבוה יותר), ואז צליל חגיגי לדמות חדשה
    const endEl = this.game.endEl;
    const at = (sec, fn) => setTimeout(() => { if (this.game.endEl === endEl) fn(); }, sec * 1000);
    for (let i = 0; i < result.stars; i++) at(0.35 + i * 0.22, () => this.game.audio.play('star', { i }));
    if (record.unlockedNow.length) at(0.6 + result.stars * 0.22, () => this.game.audio.play('unlock'));
  }

  // ---------- הגדרות ----------
  buildSettings(fromPause, close) {
    return Menus.settingsScreen({
      save: this.save,
      fromPause,
      onChange: (patch) => { this.save.setSettings(patch); this.applySettings(); },
      onBack: () => (fromPause ? close() : this.back()),
      onDelete: () => { this.click(); this.confirmDelete(); },
      // זמני, לבדיקות: חזרה למפה עם הודעה. יוסר בשלב הליטוש
      onTestUnlock: (on) => { this.click(); this.go('map', { notice: on ? 'כל השלבים שנבנו פתוחים (בדיקות)' : 'השלבים נסגרו בחזרה' }); },
    });
  }

  // הגדרות מתוך ההשהיה: שכבה מעל מסך ההשהיה, שנסגרת בחזרה אליו
  openSettings() {
    this.click();
    const ov = {};
    const el = this.buildSettings(true, () => ov.close());
    ov.onClose = () => { if (this.game.pauseEl) Screens.focusFirst(this.game.pauseEl); };
    this.pushOverlay(ov, el);
  }

  pushOverlay(ov, el) {
    this.ui.appendChild(el);
    const popKeys = pushKeys((e) => {
      if (this.overlays[this.overlays.length - 1] !== ov) return false;
      if (isBack(e)) { ov.close(); return true; }
      return false;
    });
    ov.close = () => {
      popKeys();
      this.click();
      el.remove();
      this.overlays = this.overlays.filter((o) => o !== ov);
      ov.onClose?.();
    };
    this.overlays.push(ov);
    this.ensureGuard();
    Screens.focusFirst(el);
    return ov;
  }

  dialog(opts) {
    const ov = {};
    const el = Menus.dialog({ ...opts, onPick: (v) => { ov.close(); opts.onPick?.(v); } });
    return this.pushOverlay(ov, el);
  }

  // מחיקת ההתקדמות: שתי לחיצות בסך הכל (הכפתור, ואישור אחד)
  confirmDelete() {
    this.dialog({
      title: 'למחוק את ההתקדמות?',
      text: 'כל השלבים, הכוכבים, הקופה והדמויות יימחקו, ואי אפשר לבטל את זה.',
      buttons: [{ label: 'כן, למחוק הכל', cls: 'danger', value: 'yes' }, { label: 'ביטול', cls: 'ghost', value: 'no' }],
      onPick: (v) => {
        if (v !== 'yes') return;
        this.save.reset();
        this.go('map');
      },
    });
  }
}
