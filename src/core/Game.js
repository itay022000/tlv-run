// המשחק: מכונת מצבים, לולאה, התנגשויות, לבבות, נקודת שמירה וסיום.
// מצבים: menu → intro → running ⇄ paused / oops → finishing → ended → menu
// המסכים (מפה, בחירת דמות וכו') מנוהלים ב-ui/App.js. בזמן שהם מוצגים (menu) לא מציירים תלת-ממד.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { Input } from './Input.js';
import { Events } from './Events.js';
import { Track } from '../run/Track.js';
import { Runner } from '../run/Runner.js';
import { World } from '../run/World.js';
import { buildLevel } from '../run/LevelBuilder.js';
import { Audio } from '../audio/Audio.js';
import { Hud } from '../ui/Hud.js';
import * as Screens from '../ui/Screens.js';
import { BONUS_TYPES } from '../art/bonuses.js';
import { levelMeta, characterById } from '../content/catalog.js';
import { harbor } from '../content/levels/harbor.js';
import { levelById } from '../content/levels/index.js';
import { Tutorial, buildTutorialPlan, practiceLevel } from './Tutorial.js';
import { Party } from './Party.js';
import { pushKeys, isBack } from '../ui/keys.js';
import { logoSvg } from '../ui/icons.js';
import { SPEAKERS } from '../content/voices.js';

const MAX_STEP = 1 / 120; // צעד לוגיקה מקסימלי: מונע "דילוג" דרך מכשולים בפריים איטי
const PLAY_STATES = ['intro', 'running', 'oops', 'finishing']; // מצבים שבהם המקלדת שולטת בדמות

export class Game {
  // hooks: onFinish(result), onExitToMap(), openSettings(), isMuted(), toggleMute() — מגיעים מ-App
  constructor({ app, canvas, ui, level, hooks }) {
    this.app = app;
    this.canvas = canvas;
    this.ui = ui;
    this.level = level;
    this.hooks = hooks;
    this.debug = location.hash.includes('debug');
    this.events = new Events();
    this.audio = new Audio();
    this.input = new Input(app);
    this.track = new Track();
    this.plan = buildLevel(level);
    this.levelCfg = CONFIG.levels[level.id];
    this.perks = {}; // היתרונות של הדמות שנבחרה (נקבעים בתחילת כל שלב)

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: window.devicePixelRatio < 2,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, CONFIG.render.maxPixelRatio);

    this.world = new World(level, this.plan, this.track, this.debug);
    this.main = { world: this.world, plan: this.plan }; // העולם של השלב (ההדרכה מחליפה אותו זמנית)
    this.tutorial = null;
    this.timeScale = 1; // הילוך איטי בהדרכה
    this.runner = new Runner(this.track);
    this.hud = new Hud(ui, { onPause: () => this.pause() });
    this.hud.show(false);

    this.wireEvents();
    this.resetRun(0, true);
    this.state = 'menu';
    this.rotateOverlay = null;
    this.rotatePaused = false;

    this.layout();
    window.addEventListener('resize', () => this.layout());
    window.addEventListener('orientationchange', () => setTimeout(() => this.layout(), 120));
    // יציאה מהמשחק: השהיה, ו"בחוץ" עד שחוזרים (בזמן הזה האייפון עלול לסובב את הדף ברקע, וזה לא נחשב סיבוב)
    const away = () => { this.away = true; this.autoPause(); };
    const back = () => { if (document.hidden) return; this.away = false; this.layout(); this.ensurePauseScreen(); this.holdParty(false); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) away(); else back(); });
    window.addEventListener('blur', away);
    // באייפון, בהקטנת החלון לרשימת האפליקציות, לפעמים מגיע רק אחד מאלה (או אף אחד: ראו stallPauseSeconds ב-frame)
    window.addEventListener('pagehide', away);
    document.addEventListener('freeze', away);
    // החלקה מלמטה לרשימת האפליקציות באייפון: המערכת לוקחת את הנגיעה, והדף מקבל רק "ביטול נגיעה".
    // בזמן הזה הדף ממשיך לרוץ בלי שום הודעה אחרת, אז זה הסימן היחיד להשהות
    window.addEventListener('touchcancel', away, { capture: true, passive: true });
    window.addEventListener('focus', back);
    window.addEventListener('pageshow', back);
    window.addEventListener('pointerdown', () => { if (this.away) back(); }, { capture: true, passive: true });

    if (this.debug) {
      this.debugEl = document.createElement('div');
      this.debugEl.className = 'debug';
      ui.appendChild(this.debugEl);
    }
    this.frameAvg = 16.7;
    this.qualityCooldown = 3;

    this.last = performance.now();
    this.renderer.setAnimationLoop(() => this.frame());
    window.__tlv = this; // לבדיקות אוטומטיות
  }

  wireEvents() {
    const e = this.events;
    for (const name of ['jump', 'slide', 'drop', 'lane', 'edge']) {
      e.on(name, () => this.audio.play(name));
    }
    this.input.onCommand((cmd) => {
      if (cmd === 'pause') this.pause();
    });
    // בלי בועות משפטים במשחק (החלטה 79): נשארים רק צלילי האזהרה
  }

  // המוזיקה עוקבת אחרי מצב המשחק: מתחילה עם הריצה, נעצרת בהשהיה, ונגמרת בקו הסיום או ביציאה
  syncMusic() {
    const m = this.audio.music;
    if (!m) return;
    if (m !== this.musicObj) { this.musicObj = m; this.musicLevel = undefined; } // הסאונד נבנה מחדש: מתחילים את המוזיקה שוב
    const playing = ['intro', 'running', 'paused', 'oops'].includes(this.state);
    const want = this.state === 'party' ? 'party' : playing ? this.level.id : null;
    if (want !== this.musicLevel || (want && this.musicRun !== this.runId)) {
      this.musicLevel = want;
      this.musicRun = this.runId;
      // שיר המסיבה שכבר נגמר: נותנים לאקורד האחרון לדעוך עד הסוף
      if (want) m.start(want); else if (m.song && !(m.song.party && !m.timer)) m.stop(false);
    }
    if (!want || want === 'party') return;
    m.pause(this.state === 'paused');
    const r = this.runner;
    m.setChallenge(r.d >= this.plan.challengeAt);
    m.setProgress(Math.max(0, Math.min(1, r.d / this.plan.length)));
  }

  // צעדים שקטים לפי סוג הקרקע: רק בריצה על הקרקע, ורק בשניות הראשונות של כל ריצה
  footsteps(dt) {
    const r = this.runner;
    if (this.state !== 'running' && this.state !== 'intro') return;
    if (r.y > 0.05 || r.sliding || this.speed < 1) { this.stepClock = 0; return; }
    this.stepClock = (this.stepClock || 0) + dt * CONFIG.audio.stepsPerSecond * Math.min(1.25, this.speed / this.levelSpeed());
    this.stepTime = (this.stepTime || 0) + dt;
    const fade = 1 - this.stepTime / CONFIG.audio.stepsSeconds; // רק בשניות הראשונות של הריצה
    if (this.stepClock >= 1) { this.stepClock -= 1; if (fade > 0) this.audio.step(this.level.steps, fade); }
  }

  // ---------- פריסה ותצוגה ----------
  layout() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const aspect = CONFIG.render.desktopAspect;
    let w = W;
    let h = H;
    // במחשב (או כשהחלון רחב): מסגרת אנכית במרכז
    if (!touch && W / H > aspect * 1.15) {
      h = Math.min(H - 40, 1000);
      w = Math.round(h * aspect);
      this.app.classList.add('framed');
    } else {
      this.app.classList.remove('framed');
    }
    this.app.style.width = `${w}px`;
    this.app.style.height = `${h}px`;
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(w, h, false);
    this.aspect = w / h;
    this.world.setAspect(w / h);
    this.party?.setAspect(w / h);

    // טלפון בתצוגה רוחבית: מסך "סובבו" והשהיה. כשהמשחק ברקע לא מטפלים בסיבוב (האייפון מסובב ברקע כדי לצלם את המסך)
    if (this.away) return;
    const landscape = touch && W > H;
    if (landscape && !this.rotateOverlay) {
      this.rotateOverlay = Screens.showRotate(this.ui);
      if (this.state === 'party') this.holdParty(true); // מסיבת הסיום נעצרת, כמו במעבר חלון
      if (this.state === 'running' || this.state === 'intro') {
        this.pausedFrom = this.state;
        this.state = 'paused';
        this.rotatePaused = true;
        this.input.clear();
      }
    } else if (!landscape && this.rotateOverlay) {
      this.rotateOverlay.remove();
      this.rotateOverlay = null;
      if (this.state === 'party') this.holdParty(false, true); // מסיבת הסיום ממשיכה מאותו רגע
      if (this.rotatePaused) {
        this.rotatePaused = false;
        this.countdownThenRun();
      }
    }
  }

  // ---------- זרימת ריצה ----------
  resetRun(distance, full) {
    // ריצה חדשה בשלב: מסלול חדש (נתיבי המכשולים והשובלים). לא בדמו, ולא בחזרה לנקודת השמירה
    if (full && this.plan === this.main.plan) {
      Object.assign(this.plan, buildLevel(this.level, Math.floor(Math.random() * 1e9), { extraBonus: !!this.perks.extraBonus }));
    }
    if (full) {
      for (const it of this.plan.items) it.collected = false;
      for (const o of this.plan.obstacles) { o.hit = false; o.warned = false; o.marked = false; }
      // סוג כל בונוס מוגרל מחדש בכל ריצה (המיקום קבוע). אסור שכל הבונוסים בשלב יהיו זהים:
      // אם השניים הראשונים זהים, השלישי חייב להיות שונה
      const pick = (list) => list[Math.floor(Math.random() * list.length)];
      for (const b of this.plan.bonuses) b.collected = false;
      this.heartGiven = false; // בונוס הלב: לכל היותר פעם אחת בשלב
      this.plan.bonuses.filter((b) => !b.heart).forEach((b, i, all) => {
        const prev = all.slice(0, i).map((x) => x.type);
        const allSame = i === all.length - 1 && i >= 2 && prev.every((t) => t === prev[0]);
        // מגנט רק בבונוס שאחריו יש פריטים לאסוף
        const types = BONUS_TYPES.filter((t) => t !== 'magnet' || b.magnetOk !== false);
        b.type = pick(allSame ? types.filter((t) => t !== prev[0]) : types);
      });
      this.cpReached = false;
      this.cpCount = 0;
      this.count = 0;
      this.bonusCount = 0;
      this.cpBonusCount = 0;
      this.heartLost = false; // לסטטיסטיקה: האם איבדו לב בריצה הזו (ההיפסטר)
    } else {
      // חזרה לנקודת שמירה: פריטים ובונוסים שנאספו אחריה נאבדים ויופיעו שוב
      for (const it of this.plan.items) if (it.d > distance) it.collected = false;
      for (const b of this.plan.bonuses) if (b.d > distance) b.collected = false;
      for (const o of this.plan.obstacles) if (o.d > distance) { o.warned = false; o.marked = false; } // האזהרות והסימנים יחזרו
      this.count = this.cpReached ? this.cpCount : 0;
      this.bonusCount = this.cpReached ? this.cpBonusCount : 0;
    }
    this.cartFlipped = distance >= this.plan.cart.d;
    this.chaserBarked = false;
    this.finaleCalled = false;
    this.splashed = false;
    this.rainTimer = 0;
    // הפיצולים בסנטר: מצב מחדש לכל פיצול שעוד לפנינו
    for (const o of this.plan.obstacles) {
      if (o.fork && (full || o.d > distance)) Object.assign(o.fork, { decided: false, closedLane: -1, slamAt: -1 });
    }
    this.deadEnd = null;
    this.guided = null; // אחרי מבוי סתום: הרץ מובל לבד בדרך הנכונה עד שעובר את השער
    this.world.turnK = 0;
    this.setVeil(0);
    this.lastKidLine = -99;
    this.challengeHit = false; // לסטטיסטיקה: פגיעה בתוך אתגר הדקה ה-90 (ילדת הסנטר). נקודת השמירה תמיד לפני האתגר
    this.endBonus(true);
    this.hearts = CONFIG.hit.hearts;
    this.runner.reset(distance);
    this.world.allowHeart = () => !this.heartGiven && this.hearts < CONFIG.hit.hearts;
    this.world.resetFrom(distance);
    this.finishTimer = 0;
    this.input.clear();
    this.hud.setHearts(this.hearts, CONFIG.hit.hearts);
    this.hud.setCount(this.count);
  }

  // כניסה לשלב: הדמות רצה לתוך המסך מאחורי המצלמה, ושם השלב מופיע לרגע
  startLevel(level, characterId) {
    this.endTutorial();
    this.useWorld(this.main.world, this.main.plan);
    if (level !== this.level) this.loadLevel(level);
    this.character = characterId;
    this.runId = (this.runId || 0) + 1;
    this.stepTime = 0;
    this.applyPerks(CONFIG.perks[characterId] || {});
    this.world.setCharacter(characterId || 'runner');
    this.clearOverlays();
    this.hud.setTutorial(false);
    this.resetRun(0, true);
    this.runner.reset(-CONFIG.ui.introMeters);
    this.world.update(0, this.runner, 1, this.levelSpeed());
    this.hud.show(true);
    this.state = 'intro';
    this.input.clear();
    this.levelNameEl = Screens.showLevelName(this.ui, levelMeta(level.id));
  }

  // היתרונות של הדמות (שלב בנייה 11): פרמטרים בלבד, מ-config.js
  applyPerks(p) {
    this.perks = p;
    const s = this.runner.stats;
    s.laneChangeDuration = CONFIG.laneChange.duration * (p.laneChangeFactor || 1);
    s.slideDuration = CONFIG.slide.duration * (p.slideFactor || 1);
    for (const w of [...(this.worlds ? this.worlds.values() : [this.main]), { world: this.world }]) {
      w.world.warnExtra = p.warnExtraSeconds || 0;
    }
  }

  // שלב אחר: המסלול והעולם שלו (נבנים בפעם הראשונה בלבד)
  loadLevel(level) {
    this.level = level;
    this.levelCfg = CONFIG.levels[level.id];
    // עולם שכבר נבנה נשמר, כדי לא לבנות מחדש (ולא לבזבז זיכרון) במעבר בין שלבים
    this.worlds = this.worlds || new Map([[this.main.world.level.id, this.main]]);
    let w = this.worlds.get(level.id);
    if (!w) {
      const plan = buildLevel(level);
      w = { world: new World(level, plan, this.track, this.debug), plan };
      this.worlds.set(level.id, w);
    }
    this.world = w.world;
    this.plan = w.plan;
    this.main = w;
    this.hud.setLevel(level.id);
    this.layout();
  }

  // מהירות הריצה של השלב הנוכחי (או של הדמו)
  levelSpeed() { return this.plan.speed || CONFIG.run.baseSpeed; }

  useWorld(world, plan) {
    if (this.world === world) return;
    this.world = world;
    this.plan = plan;
    this.layout();
  }

  // הדרכה על מסלול קצר משלה. הדמו הראשון: "אימון בנמל", תמיד עם הרץ.
  // האימון (מכפתור "אימון" במפה): עם הדמות שנבחרה, בשלב שלה (המצילה בטיילת וכו'), עם המוזיקה של השלב.
  // practice: נפתחה מכפתור "אימון" במפה. onEnd(exited): בסוף הדמו, או ביציאה מהאימון
  startTutorial(opts) {
    this.endTutorial();
    this.tutorialOpts = opts;
    this.runId = (this.runId || 0) + 1;
    this.stepTime = 0;
    // הדמו הראשון: תמיד הרץ, בלי יתרונות. באימון: הדמות שנבחרה, עם היתרון שלה
    const ch = opts.practice && opts.characterId ? opts.characterId : 'runner';
    const level = (opts.practice && levelById(characterById(ch).level)) || harbor;
    // עולם ומסלול לכל שלב, נבנים בפעם הראשונה בלבד
    this.tutWorlds = this.tutWorlds || new Map();
    const shieldSeconds = (opts.practice && CONFIG.perks[ch]?.shieldSeconds) || CONFIG.bonus.seconds;
    const key = `${level.id}:${shieldSeconds}`;
    let tw = this.tutWorlds.get(key);
    if (!tw) {
      const plan = buildTutorialPlan(level, shieldSeconds);
      tw = { plan, world: new World(practiceLevel(level), plan, this.track, this.debug) };
      this.tutWorlds.set(key, tw);
    }
    // השלב האמיתי נטען (בשביל המוזיקה וצליל הצעדים), והעולם של האימון מוצג במקומו
    if (this.level !== level) this.loadLevel(level);
    this.tutPlan = tw.plan;
    this.tutWorld = tw.world;
    this.practiceInfo = level.practice;
    this.useWorld(this.tutWorld, this.tutPlan);
    this.character = ch;
    this.applyPerks(opts.practice ? CONFIG.perks[ch] || {} : {});
    this.world.setCharacter(ch);
    this.clearOverlays();
    this.resetRun(0, true);
    this.plan.bonuses.forEach((b) => { b.type = 'shield'; }); // בדמו תמיד המגן
    this.runner.reset(-CONFIG.ui.introMeters);
    this.world.update(0, this.runner, 1, this.levelSpeed());
    this.hud.show(true);
    this.hud.setTutorial(true);
    this.state = 'intro';
    this.input.clear();
    this.levelNameEl = Screens.showLevelName(this.ui, { kicker: 'הדרכה', name: level.practice.title });
    this.tutorial = new Tutorial(this, {
      practice: !!opts.practice,
      onEnd: (skipped) => {
        this.tutorial = null;
        this.timeScale = 1;
        opts.onEnd(skipped);
      },
    });
  }

  endTutorial() {
    this.tutorial?.dispose();
    this.tutorial = null;
    this.timeScale = 1;
  }

  // חזרה לתפריטים: מפסיקים לצייר ומנקים את כל השכבות של המשחק
  toMenu() {
    this.endTutorial();
    this.clearOverlays();
    // יציאה באמצע מבוי סתום (הסנטר): בלי מסך אפל ובלי מצלמה מסובבת שנשארים מעל המפה
    this.deadEnd = null;
    this.guided = null;
    this.world.turnK = 0;
    this.setVeil(0);
    this.endBonus(true);
    this.hud.show(false);
    this.state = 'menu';
    this.input.clear();
  }

  // ---------- מסיבת הסיום (אחרי פלורנטין) ----------
  // ids: הדמויות שנפתחו, chosen: הדמות שרצה. canSkip: מהפעם השנייה. done: אחרי הסצנה (או דילוג)
  playParty({ ids, chosen, canSkip }, done) {
    this.state = 'party';
    this.partyHeld = this.partyMusicHeld = false;
    this.hud.show(false);
    this.speechEl?.remove();
    this.speechEl = null;
    this.party = new Party(ids, chosen);
    this.party.setAspect(this.aspect || 0.5);
    this.partyDone = done;
    this.partyLogoEl = document.createElement('div');
    this.partyLogoEl.className = 'party-logo';
    this.partyLogoEl.innerHTML = logoSvg('logo');
    this.ui.appendChild(this.partyLogoEl);
    if (canSkip) {
      this.partySkipEl = Screens.showExit(this.ui, 'דלג', () => this.endParty(true));
      this.partyKeys = pushKeys((e) => (isBack(e) || e.code === 'Enter' || e.code === 'Space' ? (this.endParty(true), true) : false));
    }
  }

  updateParty(dt) {
    const P = this.party;
    if (this.partyHeld) { this.renderer.render(P.scene, P.camera); return; } // עצורה: רק מציירים את הרגע הנוכחי
    P.update(dt);
    if (P.time >= CONFIG.party.logoAt) this.partyLogoEl?.classList.add('show');
    this.renderer.render(P.scene, P.camera);
    if (P.time >= P.duration) this.endParty(false);
  }

  endParty(skipped) {
    if (this.state !== 'party') return;
    if (this.partyMusicHeld) { this.audio.music?.pause(false); this.partyMusicHeld = false; }
    this.partyHeld = false;
    if (skipped) this.audio.music?.stop(false);
    this.partyKeys?.();
    this.partyKeys = null;
    this.partySkipEl?.remove();
    this.partyLogoEl?.remove();
    this.partySkipEl = this.partyLogoEl = null;
    this.party = null;
    this.state = 'ended';
    const done = this.partyDone;
    this.partyDone = null;
    done?.();
  }

  clearOverlays() {
    for (const k of ['pauseEl', 'endEl', 'levelNameEl', 'oopsEl', 'speechEl', 'finaleTitleEl']) {
      this[k]?.remove();
      this[k] = null;
    }
    this.countdown?.cancel();
    this.countdown = null;
    clearTimeout(this.oopsT1);
    clearTimeout(this.oopsT2);
  }

  // השהיה בלי מסך השהיה (למשל אחרי סיבוב ברקע): מציגים אותו, כדי שתמיד יהיה ממנו המשך
  ensurePauseScreen() {
    if (this.state === 'running' || this.state === 'intro' || (this.state === 'paused' && !this.pauseEl && !this.rotateOverlay)) this.pause();
  }

  pause() {
    const bare = this.state === 'paused' && !this.pauseEl && !this.rotateOverlay; // מושהה בלי מסך: גם כפתור ההשהיה פותח אותו
    if (this.state !== 'running' && this.state !== 'intro' && !bare) return;
    if (!bare) this.pausedFrom = this.state;
    this.countdown?.cancel(); this.countdown = null; this.rotatePaused = false;
    this.state = 'paused';
    this.audio.play('ui');
    this.input.clear();
    this.pauseEl = Screens.showPause(this.ui, {
      muted: this.hooks.isMuted(),
      onMute: () => this.hooks.toggleMute(),
      onResume: () => this.resume(),
      onRestart: () => {
        this.pauseEl = null;
        this.audio.play('ui');
        if (this.tutorial) this.startTutorial(this.tutorialOpts);
        else this.startLevel(this.level, this.character);
      },
      onSettings: () => this.hooks.openSettings(),
      onExit: () => {
        this.pauseEl = null;
        this.audio.play('ui');
        this.toMenu();
        this.hooks.onExitToMap();
      },
    });
  }

  resume() {
    this.pauseEl = null;
    this.audio.play('ui');
    if (this.rotateOverlay) { this.rotatePaused = true; return; }
    this.state = this.pausedFrom || 'running';
    this.input.clear();
  }

  // השהיה אוטומטית ביציאה מהמשחק (לשונית אחרת, נעילת מסך, שיחה)
  autoPause() {
    if (this.state !== 'party') this.audio.music?.pause(true); // המוזיקה נעצרת מיד, גם אם לא יצויר עוד פריים (במסיבה: holdParty)
    if (this.state === 'running' || this.state === 'intro') this.pause();
    if (this.state === 'party') this.holdParty(true);
    if (this.state === 'oops') this.endOops(true); // יצאו באמצע "אופס": נגמר מיד, ונכנסים להשהיה
  }

  // מסיבת הסיום: כשעוברים חלון או לשונית היא נעצרת (גם המוזיקה), וממשיכה מאותו רגע כשחוזרים
  // force: בסיבוב הטלפון חזרה (בלי בדיקת פוקוס). כל עוד הטלפון מסובב לרוחב, המסיבה נשארת עצורה
  holdParty(on, force) {
    if (this.state !== 'party' || !on === !this.partyHeld) return;
    if (!on && this.rotateOverlay) return;
    if (!on && !force && (document.hidden || !document.hasFocus())) return; // עוד לא חזרנו באמת
    this.partyHeld = on;
    const m = this.audio.music;
    if (on && m?.timer) { m.pause(true); this.partyMusicHeld = true; }
    if (!on && this.partyMusicHeld) { m?.pause(false); this.partyMusicHeld = false; }
  }

  get paused() { return this.state === 'paused'; }

  countdownThenRun() {
    if (this.state !== 'paused' || this.pauseEl) return;
    this.audio.play('tick');
    this.countdown = Screens.showResumeNotice(this.ui, CONFIG.ui.resumeSeconds, CONFIG.ui.resumeText, () => {
      this.countdown = null;
      if (!this.rotateOverlay && this.state === 'paused' && !this.pauseEl) {
        this.state = this.pausedFrom || 'running';
        this.input.clear();
      }
    });
  }

  // ---------- בונוסים ----------
  startBonus(type) {
    // המצילה: המגן שלה נמשך יותר
    const total = type === 'shield' && this.perks.shieldSeconds ? this.perks.shieldSeconds : CONFIG.bonus.seconds;
    this.bonus = { type, t: total, total, ticks: 0 };
    this.audio.play('bonus', { type });
    this.world.setBonus(type, this.bonus.t);
    this.hud.setBonus(type, 1, false);
  }

  endBonus(silent) {
    if (!this.bonus) {
      this.world?.setBonus(null);
      this.hud?.setBonus(null);
      return;
    }
    this.bonus = null;
    if (!silent) this.audio.play('bonusEnd');
    this.world.setBonus(null);
    this.hud.setBonus(null);
  }

  updateBonus(dt) {
    const b = this.bonus;
    if (!b) return;
    b.t -= dt;
    // תקתוק עדין בשנייה האחרונה
    const W = CONFIG.bonus.warnSeconds;
    if (b.ticks === 0 && b.t <= W) { b.ticks = 1; this.audio.play('tick'); }
    if (b.ticks === 1 && b.t <= W / 2) { b.ticks = 2; this.audio.play('tick'); }
    if (b.t <= 0) { this.endBonus(); return; }
    this.world.setBonus(b.type, b.t);
    this.hud.setBonus(b.type, b.t / b.total, b.t < W);
  }

  get bonusType() { return this.bonus ? this.bonus.type : null; }

  // ---------- פגיעה ----------
  hit(active, side) {
    this.hearts--;
    this.heartLost = true;
    if (this.runner.d >= this.plan.challengeAt) this.challengeHit = true;
    active.data.hit = true;
    if (this.tutorial) {
      // בדמו אין כישלון: הלב האחרון לא יורד
      const saved = this.hearts < 1;
      this.hearts = Math.max(1, this.hearts);
      this.tutorial.onHit(saved);
    }
    const last = this.hearts <= 0;
    this.audio.play('hit', { last });
    this.hud.setHearts(this.hearts);
    const dir = side ? Math.sign(this.track.laneX(this.runner.lane) - this.track.laneX(this.runner.fromLane)) : 0;
    if (!active.data.def.noKnock) this.world.knockObstacle(active, dir); // האדנית בפיצול לא עפה
    this.runner.trip(this.levelCfg.tripSeconds * (this.perks.tripFactor || 1)); // הרץ: מעידה קצרה יותר
    if (side) this.runner.bumpBack(this.runner.fromLane);
    if (last) this.startOops();
  }

  startOops() {
    this.state = 'oops';
    this.input.clear();
    this.audio.play('oops');
    const o = Screens.showOops(this.ui);
    this.oopsEl = o;
    const T = CONFIG.hit.oopsSeconds;
    this.oopsT1 = setTimeout(() => o.fadeOut(), T * 450);
    this.oopsT2 = setTimeout(() => this.endOops(false), T * 1000);
  }

  // סוף "אופס": חוזרים לנקודת השמירה (או להתחלה). away: יצאו מהמשחק באמצע, אז נגמר מיד ונכנסים להשהיה (גם המוזיקה)
  endOops(away) {
    if (this.state !== 'oops' || !this.oopsEl) return;
    clearTimeout(this.oopsT1);
    clearTimeout(this.oopsT2);
    const o = this.oopsEl;
    this.oopsEl = null;
    const respawnAt = this.cpReached ? this.plan.checkpoint : 0;
    this.resetRun(respawnAt, false);
    this.runner.graceTimer = CONFIG.hit.respawnGraceSeconds;
    o.remove();
    this.state = 'running';
    // הטלפון מסובב לרוחב: ממשיכים רק אחרי שמסובבים בחזרה
    if (this.rotateOverlay) { this.pausedFrom = 'running'; this.state = 'paused'; this.rotatePaused = true; this.input.clear(); }
    else if (away) this.pause();
  }

  // ---------- לוגיקה ----------
  step(dt) {
    this.lastDt = dt;
    const r = this.runner;
    let speed = this.levelSpeed() * r.speedFactor();
    if (this.bonusType === 'skate') speed *= CONFIG.bonus.skateSpeedFactor;
    if (this.state === 'finishing') {
      this.finishTimer += dt;
      speed *= Math.max(0, 1 - this.finishTimer / CONFIG.run.finishSlowdownSeconds);
    }
    if (this.deadEnd) speed = this.deadEndSpeed(speed);
    r.step(dt, speed, this.events);
    this.speed = speed;
    if (this.deadEnd) { this.updateDeadEnd(dt); return; }
    if (this.state === 'running') {
      this.updateBonus(dt);
      this.checkChallenge(speed);
      this.checkObstacles();
      if (this.state !== 'running') return;
      this.checkForks();
      if (this.deadEnd) return;
      this.checkItems();
      this.checkBonuses();
      this.checkMarkers();
    } else {
      this.checkItems();
    }
  }

  checkObstacles() {
    const r = this.runner;
    const hw = CONFIG.runner.halfWidth;
    const hd = CONFIG.runner.halfDepth;
    for (const a of this.world.activeObstacles) {
      const o = a.data;
      if (o.hit) continue;
      const hb = o.def.hitbox;
      const zMin = o.d - hb.depth / 2;
      const zMax = o.d + hb.depth / 2;
      if (r.d + hd < zMin || r.prevD - hd > zMax) continue;
      // גבולות סלחניים: קצת צרים מהמודל
      const halfW = (o.lanes.length * this.track.laneWidth) / 2 * 0.82;
      const cx = this.world.obstacleCenterX(o);
      if (Math.abs(r.x - cx) > halfW + hw) continue;
      if (r.y >= hb.yMax || r.y + r.height <= hb.yMin) continue;
      // ילדת הסנטר: כל מגע במכשול באתגר הוא פגיעה, עם או בלי בונוס, עם או בלי איבוד לב
      if (r.d >= this.plan.challengeAt) this.challengeHit = true;
      if (r.invulnerable) { o.hit = true; continue; } // חסינים: עוברים דרכו
      if (o.def.noKnock && this.bonus) {
        // האדנית בפיצול: הבונוס לא מעיף אותה. סקייטבורד ומגנט סופגים את הפגיעה ונגמרים, המגן ממשיך
        o.hit = true;
        if (this.bonusType !== 'shield') { this.endBonus(); r.graceTimer = CONFIG.bonus.hitGraceSeconds; }
        continue;
      }
      const dir = Math.sign(r.x - cx) || 1;
      if (this.bonusType === 'shield') {
        // מגן: המכשול עף הצידה, בלי לאבד לב
        o.hit = true;
        this.world.knockObstacle(a, -dir);
        this.audio.play('shieldBump');
        continue;
      }
      if (this.bonusType === 'skate' || this.bonusType === 'magnet') {
        // סקייטבורד ומגנט סופגים פגיעה אחת: הבונוס נגמר, בלי לאבד לב (המגן סופג את כולן)
        o.hit = true;
        this.world.knockObstacle(a, -dir);
        this.audio.play('shieldBump');
        this.endBonus();
        r.graceTimer = CONFIG.bonus.hitGraceSeconds;
        continue;
      }
      // האם כבר היינו לצד המכשול לפני הצעד הזה? אם כן, נכנסנו אליו מהצד
      const side = r.prevD + hd > zMin && r.changingLane;
      this.hit(a, side);
      if (this.state !== 'running') return;
    }
  }

  checkItems() {
    const r = this.runner;
    const R = CONFIG.items.pickupRadius;
    const magnet = this.bonusType === 'magnet';
    for (const a of this.world.activeItems) {
      const it = a.data;
      if (it.collected) continue;
      if (magnet && it.d > r.d - 1 && it.d - r.d < CONFIG.bonus.magnetRange) {
        // מגנט: מושך פריטים מכל הנתיבים ומכל גובה
      } else if (this.perks.adjacentPickup && it.d >= r.prevD - R && it.d <= r.d + R && it.lane !== r.lane && Math.abs(this.track.laneX(it.lane) - r.x) <= CONFIG.lanes.width + R) {
        // הסבתא: פריטים מהנתיב הצמוד עפים אליה, בכל גובה
      } else {
        if (it.d < r.prevD - R || it.d > r.d + R) continue;
        if (Math.abs(this.track.laneX(it.lane) - r.x) > R) continue;
        if (it.h < r.y - 0.35 || it.h > r.y + r.height + 0.25) continue;
      }
      it.collected = true;
      this.count++;
      this.world.collectItem(a);
      this.audio.play('collect');
      this.hud.setCount(this.count);
    }
  }

  checkBonuses() {
    const r = this.runner;
    const R = CONFIG.bonus.pickupRadius;
    for (const a of this.world.activeBonuses) {
      const b = a.data;
      if (b.collected) continue;
      if (b.d < r.prevD - R || b.d > r.d + R) continue;
      if (Math.abs(this.track.laneX(b.lane) - r.x) > R) continue;
      if (b.h < r.y - 0.35 || b.h > r.y + r.height + 0.25) continue;
      b.collected = true;
      this.world.collectBonus(a);
      if (b.heart) {
        // לב: מחזיר לב אחד (לא נספר כבונוס, ולא מחליף את הבונוס הפעיל)
        this.heartGiven = true;
        this.hearts = Math.min(CONFIG.hit.hearts, this.hearts + 1);
        this.hud.setHearts(this.hearts);
        this.audio.play('heart');
        continue;
      }
      this.bonusCount++;
      this.startBonus(b.type); // בונוס חדש מחליף את הפעיל
      this.tutorial?.onBonus();
    }
  }

  // אזהרות קוליות (צווחות שחפים, "טק-טק" של מטקות, מלמול של אנשים ממול), והעגלה שמתהפכת בתחילת האתגר
  checkChallenge(speed) {
    const r = this.runner;
    const C = this.levelCfg.challenge || {};
    if (C.cartFlipSeconds && !this.cartFlipped && r.d >= this.plan.cart.d - C.cartFlipSeconds * this.levelSpeed()) {
      this.cartFlipped = true;
      this.world.flipCart();
      this.audio.play(this.level.challenge.sound || 'cart');
      if (this.level.challenge.buildFlock) this.audio.play('flock');
    }
    // אתגר בלי עגלה על המסלול (מפולת העתיקות ביפו): רק הצליל והרעידה של המפולת, מאחורי הרץ
    if (C.collapseSeconds && !this.cartFlipped && r.d >= this.plan.cart.d - C.collapseSeconds * this.levelSpeed()) {
      this.cartFlipped = true;
      this.world.shake(CONFIG.fx.shakeSeconds);
      this.audio.play(this.level.challenge.sound || 'collapse');
    }
    // הרודף בסוף השלב (הצ'יוואווה): נביחה כשהוא מופיע
    const ch = this.level.challenge;
    if (ch && ch.chaserSound && !this.chaserBarked && C.chaserSeconds && r.d >= this.plan.length - C.chaserSeconds * this.levelSpeed()) {
      this.chaserBarked = true;
      this.audio.play(ch.chaserSound);
    }
    // הסיום בשוק הכרמל: הרוכל עם המטאטא קורא, ואז המים נשפכים על הרץ בקו הסיום
    if (ch && ch.finaleSound && !this.finaleCalled && r.d >= this.plan.length - C.finaleCallSeconds * this.levelSpeed()) {
      this.finaleCalled = true;
      this.audio.play(ch.finaleSound);
      // פלורנטין: שורה של החבורה ככותרת גדולה (לא בועה)
      if (ch.finaleTitle) {
        const lines = SPEAKERS[ch.finaleTitle].lines;
        this.finaleTitleEl = Screens.showLevelName(this.ui, { kicker: '', name: this.audio.pickLine(`${ch.finaleTitle}.title`, lines) }, CONFIG.ui.finaleTitleSeconds);
      }
    }
    if (ch && ch.finaleSplash && !this.splashed && r.d >= this.plan.length - 0.3) {
      this.splashed = true;
      this.audio.play('splash');
    }
    // גשם ברקע שמתחזק: רחש קצר שחוזר, צפוף יותר לקראת הסוף
    if (C.rainEverySeconds && r.d >= this.plan.challengeAt - this.levelSpeed() * (this.level.scenery.rain?.leadSeconds || 0)) {
      this.rainTimer = (this.rainTimer || 0) - this.lastDt;
      if (this.rainTimer <= 0) {
        const k = Math.min(1, (r.d - this.plan.challengeAt) / (this.plan.length - this.plan.challengeAt));
        this.rainTimer = C.rainEverySeconds * (1 - 0.5 * Math.max(0, k));
        this.audio.play('rain', { strength: Math.max(0.3, k) });
      }
    }
    // ההיפסטר: סימן "!" לפני כל מכשול. מכשול עם אזהרה: יחד עם האזהרה (שמגיעה אליו שנייה מוקדם יותר).
    // מכשול בלי אזהרה: לפי markSeconds
    if (this.perks.warnExtraSeconds) {
      for (const o of this.plan.obstacles) {
        if (o.marked || o.d < r.d) continue;
        const hasWarn = o.warnSound || o.def.warnSound;
        let base = hasWarn ? (typeof o.def.warnSeconds === 'function' ? o.def.warnSeconds() : C.warnSeconds || 1) + this.perks.warnExtraSeconds : this.perks.markSeconds;
        // ...ותמיד לפחות markLeadSeconds לפני שהמכשול עצמו מופיע על המסך.
        // המכשול מופיע לפי מהירות השלב (גם אחרי מעידה, כשהרץ איטי), אז גם הסימן נמדד לפיה
        const view = this.bonusType === 'skate' ? CONFIG.bonus.skateViewFactor : 1;
        const showAt = (o.def.viewSeconds || CONFIG.view.obstacleSeconds) * this.levelSpeed() * view;
        const markAt = Math.max(base * Math.max(1, speed), showAt + (this.perks.markLeadSeconds || 0) * Math.max(speed, this.levelSpeed()));
        if (o.d - r.d > markAt) continue;
        o.marked = true;
        this.world.addWarnMark(o);
      }
    }
    // לפי המסלול (ולא לפי מה שכבר על המסך): יש אזהרות שנשמעות רגע לפני שהמכשול מופיע
    for (const o of this.plan.obstacles) {
      if (o.d < r.d) continue;
      const sound = o.warnSound || o.def.warnSound;
      if (!sound || o.warned || o.hit) continue;
      const ws = (typeof o.def.warnSeconds === 'function' ? o.def.warnSeconds() : C.warnSeconds || 1) + (this.perks.warnExtraSeconds || 0);
      if (o.d - r.d > ws * Math.max(1, speed)) break; // המכשולים ממוינים לפי מרחק
      o.warned = true;
      // הילד בפיצול: הצליל מגיע מהצד שאליו הוא מצביע
      const pan = o.pan != null ? o.pan : o.fork ? ((o.fork.liar ? 2 - o.fork.correct : o.fork.correct) === 0 ? -0.6 : 0.6) : this.world.obstacleCenterX(o) / 4;
      this.audio.play(o.fork?.liar ? 'liarPoint' : sound, { pan });
      this.audio.duckMusic(); // האזהרה בולטת מעל המוזיקה
    }
  }

  // ---------- הפיצולים (הסנטר: הלכת לאיבוד) ----------
  // הפיצול הקרוב: בוחרים דרך כשמגיעים לקצה האדנית. מהנתיב השמאלי שמאלה, מהימני ימינה.
  // מי שבאמצע פוגע באדנית (מכשול רגיל), ואז מוסט באקראי ימינה או שמאלה. דרך שהתריס שלה סגור, או דרך לא נכונה: מבוי סתום
  forkAhead(range) {
    const r = this.runner;
    for (const o of this.plan.obstacles) {
      if (!o.fork) continue;
      if (o.d + range < r.d) continue;
      return o;
    }
    return null;
  }

  inBranch() {
    const C = this.levelCfg.challenge;
    if (!C || !C.branchMeters) return false;
    const o = this.forkAhead(C.branchMeters);
    // הנעילה מתחילה קצת לפני האדנית: מעבר נתיב שהתחיל ממש לפני כן מספיק להסתיים, בלי פגיעה מהצד
    const front = o ? o.d - o.def.hitbox.depth / 2 - (C.lockSeconds || 0) * this.levelSpeed() : Infinity;
    return !!o && this.runner.d >= front && this.runner.d <= o.d + C.branchMeters;
  }

  checkForks() {
    const C = this.levelCfg.challenge;
    if (!C || !C.branchMeters) return;
    const r = this.runner;
    const o = this.forkAhead(C.branchMeters);
    if (!o) return;
    const f = o.fork;
    // משפטים מרירים כשעוברים ליד ילד (לכל היותר פעם ב-X שניות). המלמול בפיצול עצמו הוא אזהרה, לפני כן
    if (f.decided && !f.passLine && r.d > o.d + 2) {
      f.passLine = true;
      const now = this.world.time;
      if (!f.liar && now - this.lastKidLine >= C.passLineEverySeconds) {
        this.lastKidLine = now;
        this.audio.play('kidPass', { pan: 0 });
      }
    }
    if (f.decided) return;
    if (r.d < o.d - o.def.hitbox.depth / 2) return;
    f.decided = true;
    let lane = r.lane;
    if (lane === 1) {
      if (r.d >= this.plan.challengeAt) this.challengeHit = true; // ריצה באמצע לפני הפיצול: פגיעה, גם כשבונוס חוסך את הלב
      // באמצע: פגיעה באדנית (לב), ואז הסטה אקראית ימינה או שמאלה, בלי קשר לדרך הנכונה
      lane = Math.random() < 0.5 ? 0 : 2;
      r.startLaneChange(lane, CONFIG.hit.sideBumpSeconds);
    }
    f.lane = lane;
    if (lane !== f.correct || f.closedLane === lane) this.startDeadEnd(o, lane);
  }

  startDeadEnd(o, lane) {
    const C = this.levelCfg.challenge;
    const f = o.fork;
    if (f.closedLane !== lane) {
      f.closedLane = lane;
      f.slamAt = this.world.time + 0.15;
    }
    const stopD = o.d + C.shutterMeters - 1.6;
    this.deadEnd = { o, phase: 'brake', t: 0, startD: this.runner.d, stopD, v0: this.levelSpeed(), lane };
    this.input.clear();
    this.audio.play('shutter', { pan: lane === 0 ? -0.5 : 0.5 });
  }

  // מהירות בבלימה: עוצרים בדיוק לפני התריס
  deadEndSpeed(speed) {
    const de = this.deadEnd;
    if (de.phase !== 'brake') return de.phase === 'back' ? speed : 0;
    const left = Math.max(0, de.stopD - this.runner.d);
    const k = Math.sqrt(left / Math.max(1, de.stopD - de.startD));
    return de.v0 * Math.max(0.06, k);
  }

  updateDeadEnd(dt) {
    const de = this.deadEnd;
    const C = this.levelCfg.challenge;
    de.t += dt;
    if (de.phase === 'brake' && this.runner.d >= de.stopD - 0.05) { de.phase = 'turn'; de.t = 0; }
    else if (de.phase === 'turn') {
      this.world.turnK = Math.min(1, de.t / C.turnSeconds);
      if (de.t >= C.turnSeconds) { de.phase = 'fadeOut'; de.t = 0; }
    } else if (de.phase === 'fadeOut') {
      this.setVeil(Math.min(1, de.t / C.fadeSeconds));
      if (de.t >= C.fadeSeconds) this.returnToFork();
    } else if (de.phase === 'back') {
      this.setVeil(Math.max(0, 1 - de.t / C.fadeSeconds));
      if (de.t >= C.fadeSeconds) {
        this.setVeil(0);
        this.deadEnd = null;
        // מעבר אוטומטי לדרך הנכונה. מכאן ועד אחרי השער אי אפשר לעבור נתיב, כדי לא להיתקע שוב באותו תריס
        this.guided = de.o;
        const f = de.o.fork;
        if (this.runner.lane !== f.correct) this.runner.startLaneChange(f.correct, C.guideLaneSeconds * Math.abs(this.runner.lane - f.correct));
      }
    }
  }

  // חוזרים לפני הפיצול, באותו נתיב: התריס הסגור נראה מרחוק. הילד מגיב
  returnToFork() {
    const de = this.deadEnd;
    const C = this.levelCfg.challenge;
    const o = de.o;
    const back = o.d - C.returnMeters;
    // הפריטים שנאספו נשארים. המכשולים מכאן והלאה חוזרים למקומם
    this.runner.reset(back);
    this.runner.lane = de.lane;
    this.runner.fromLane = de.lane;
    this.runner.x = this.runner.fromX = this.track.laneX(de.lane);
    this.world.resetFrom(back);
    this.world.turnK = 0;
    o.fork.decided = false;
    o.fork.passLine = false;
    o.warned = true; // במקום המלמול: "סתם. משם." / "אמרתי לך"
    this.audio.play(o.fork.liar ? 'liarBack' : 'told', { pan: 0 });
    this.lastKidLine = this.world.time;
    de.phase = 'back';
    de.t = 0;
    this.input.clear();
  }

  // שליטה בפיצולים: במבוי הסתום הרץ חוזר לבד, ובתוך ההתפצלות (או בהובלה אחרי מבוי סתום) אי אפשר לעבור נתיב
  gateInput() {
    if (this.guided && this.runner.d > this.guided.d + this.levelCfg.challenge.branchMeters) this.guided = null;
    if (this.deadEnd) this.input.clear();
    else if (this.guided || this.inBranch()) {
      for (const q of [...this.input.pending()]) if (q.cmd === 'left' || q.cmd === 'right') this.input.consume(q);
    }
  }

  // מסך כהה רגעי במעבר חזרה לפיצול
  setVeil(k) {
    if (!this.veil) {
      if (!k) return;
      this.veil = document.createElement('div');
      this.veil.className = 'veil';
      this.hud.el.after(this.veil); // מיד אחרי ה-HUD: כל חלון שנפתח (השהיה, הגדרות) יהיה מעליו
    }
    this.veil.style.opacity = String(k);
    this.veil.style.display = k > 0 ? 'block' : 'none';
  }

  checkMarkers() {
    const r = this.runner;
    if (!this.cpReached && r.d >= this.plan.checkpoint) {
      this.cpReached = true;
      this.cpCount = this.count;
      this.cpBonusCount = this.bonusCount;
      this.audio.play('checkpoint');
      this.world.burstConfetti(r.d, this.levelSpeed());
    }
    if (r.d >= this.plan.length) {
      this.state = 'finishing';
      this.finishTimer = 0;
      this.input.clear();
      this.endBonus(true);
      this.audio.play('finish');
      this.world.burstConfetti(r.d, this.levelSpeed() * 0.3); // בסיום הדמות מאטה
    }
  }

  // ---------- פריים ----------
  frame() {
    const now = performance.now();
    let dt = (now - this.last) / 1000;
    this.last = now;
    // הדף הושהה בלי שום הודעה (למשל הקטנת החלון באייפון): חוזרים להשהיה, לא לריצה
    if (dt > CONFIG.ui.stallPauseSeconds && (this.state === 'running' || this.state === 'intro')) this.pause();
    // רשימת האפליקציות באייפון: לפעמים לא מגיעה שום הודעה, והדף ממשיך לרוץ. אבל הפוקוס עובר ממנו.
    // משהים רק אחרי שראינו פוקוס ואז ראינו שהוא עבר (אם הפוקוס אף פעם לא מדווח, לא משתנה כלום)
    const focused = document.hasFocus();
    if (focused) this.sawFocus = true;
    // אחרי השהיה כזו מחכים לפוקוס מחדש לפני שמשהים שוב, כדי שלא תיווצר השהיה חוזרת בכל פריים
    else if (this.sawFocus && (this.state === 'running' || this.state === 'intro')) { this.sawFocus = false; this.away = true; this.autoPause(); }
    dt = Math.min(dt, 0.1);

    this.input.active = PLAY_STATES.includes(this.state);
    this.syncMusic();
    if (this.state === 'menu') return; // בתפריטים לא מציירים
    if (this.state === 'party') { this.updateParty(dt); return; }

    if (this.state === 'running' || this.state === 'finishing' || this.state === 'intro') {
      if (this.tutorial) this.timeScale = this.tutorial.update(dt);
      if (this.state === 'running') {
        if (this.tutorial) this.tutorial.filterInput(this.input);
        this.gateInput();
        this.runner.handleInput(this.input, this.events);
      }
      this.footsteps(dt * this.timeScale);
      let left = dt * this.timeScale;
      while (left > 1e-6) {
        const s = Math.min(MAX_STEP, left);
        this.step(s);
        left -= s;
      }
      // סוף הכניסה לשלב: הדמות הגיעה לנקודת ההתחלה, והשליטה עוברת לשחקן
      if (this.state === 'intro' && this.runner.d >= 0) {
        this.state = 'running';
        this.input.clear();
      }
      if (this.state === 'finishing' && this.finishTimer >= CONFIG.run.finishSlowdownSeconds + CONFIG.fx.endScreenDelaySeconds) {
        this.state = 'ended';
        this.hud.show(false);
        const frac = this.plan.totalItems ? this.count / this.plan.totalItems : 0;
        this.hooks.onFinish({
          levelId: this.level.id,
          items: this.count,
          total: this.plan.totalItems,
          stars: CONFIG.stars.filter((s) => frac >= s - 1e-9).length,
          bonuses: this.bonusCount,
          flawless: !this.heartLost,
          cleanChallenge: !this.challengeHit,
        });
      }
    }

    const animDt = this.state === 'paused' ? 0 : dt * this.timeScale;
    const view = this.bonusType === 'skate' ? CONFIG.bonus.skateViewFactor : 1;
    this.world.update(animDt, this.runner, view, this.speed || this.levelSpeed());
    this.renderer.render(this.world.scene, this.world.camera);
    this.adaptQuality(dt);
    if (this.debugEl) this.updateDebug(dt);
  }

  // אם הפריימים איטיים, מורידים רזולוציה בהדרגה
  adaptQuality(dt) {
    if (!CONFIG.render.autoQuality || this.state !== 'running') return;
    this.frameAvg += (dt * 1000 - this.frameAvg) * 0.05;
    this.qualityCooldown -= dt;
    if (this.qualityCooldown > 0) return;
    if (this.frameAvg > CONFIG.render.slowFrameMs && this.pixelRatio > CONFIG.render.minPixelRatio) {
      this.pixelRatio = Math.max(CONFIG.render.minPixelRatio, this.pixelRatio - 0.25);
      this.layout();
      this.qualityCooldown = 3;
    }
  }

  updateDebug(dt) {
    this.dbgT = (this.dbgT || 0) + dt;
    this.dbgFrames = (this.dbgFrames || 0) + 1;
    if (this.dbgT < 0.5) return;
    const fps = Math.round(this.dbgFrames / this.dbgT);
    this.dbgT = 0;
    this.dbgFrames = 0;
    const info = this.renderer.info.render;
    const r = this.runner;
    this.debugEl.textContent =
      `FPS ${fps}  pr ${this.pixelRatio}\ndraws ${info.calls}  tris ${info.triangles}\n` +
      `d ${r.d.toFixed(1)} / ${this.plan.length.toFixed(0)}  t ${(r.d / this.levelSpeed()).toFixed(1)}s\n` +
      `items ${this.count}/${this.plan.totalItems}  obstacles ${this.plan.obstacles.length}\n` +
      `bonus ${this.bonusType || '-'} ${this.bonus ? this.bonus.t.toFixed(1) : ''}  state ${this.state}`;
  }
}
