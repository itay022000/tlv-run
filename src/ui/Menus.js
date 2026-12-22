// מסכי התפריטים: פתיחה, מפת שלבים, בחירת דמות, ההישגים שלי, הגדרות, וחלונות קטנים (דיאלוג, איך משחקים).
// כל פונקציה בונה אלמנט של מסך ומחזירה אותו. הניווט בין המסכים נמצא ב-App.js.
import { CONFIG } from '../config.js';
import { LEVEL_CATALOG, CHARACTERS, characterById, levelMeta, totalItems } from '../content/catalog.js';
import { logoSvg, ICONS, smallStar, ITEM_ICONS } from './icons.js';
import { portraitSvg } from './portraits.js';
import { pushKeys, isBack } from './keys.js';
import { lockUi } from './tapGuard.js';

const el = (cls, html) => {
  const d = document.createElement('div');
  d.className = cls;
  d.innerHTML = html;
  return d;
};

const backBtn = '<button class="icon-btn" data-act="back" aria-label="חזרה">' + ICONS.back + '</button>';
const header = (title, sub = '') => `
  <header class="screen-head">
    ${backBtn}
    <div class="titles"><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>
  </header>`;

// אייקון הפריט של כל שלב. בינתיים יש רק לנמל; לשאר יצוירו כשהשלבים ייבנו
const itemIcon = (id) => ITEM_ICONS[id] || '';

// ---------- מסך פתיחה ----------
export function startScreen({ onPlay }) {
  const s = el('screen start-screen', `
    <div class="sunset" aria-hidden="true">
      <div class="sun"></div>
      <svg class="skyline" viewBox="0 0 400 120" preserveAspectRatio="none">
        <path d="M0 120 V78 H22 V60 H40 V84 H58 V40 H72 V30 H84 V52 H104 V70 H122 V48 H140 V18 H150 V10 H158 V22 H168 V56 H190 V74 H206 V36 H226 V66 H246 V50 H262 V28 H276 V58 H298 V80 H316 V44 H334 V62 H352 V34 H366 V70 H384 V58 H400 V120 Z" fill="#1B2333"/>
      </svg>
      <div class="sea-band"></div>
    </div>
    <div class="start-content">
      ${logoSvg('logo big')}
      <button class="btn huge" data-act="play">שחק</button>
    </div>
  `);
  s.querySelector('[data-act=play]').addEventListener('click', onPlay);
  return s;
}

// ---------- מפת שלבים ----------
// מיקומי השלבים על המפה (אחוזים מהשטח שבין הפס העליון לתחתון): שביל מתפתל מהנמל למעלה עד פלורנטין למטה
const NODE_POS = [[62, 5], [36, 20], [70, 35], [36, 50], [70, 65], [36, 80], [62, 95]];

// עקומה חלקה שעוברת דרך כל הנקודות (Catmull-Rom)
function smoothPath(pts) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]} ${c1[1]}, ${c2[0]} ${c2[1]}, ${p2[0]} ${p2[1]}`;
  }
  return d;
}

// לחיצה על שלב מתחילה אותו מיד. השלב האחרון ששוחק מודגש ("אתם כאן"). הפס התחתון: כרטיס הדמות בלבד
export function mapScreen({ save, onPlay, onCharacter, onAchievements, onSettings, onTraining, notice }) {
  const data = save.data;
  const selected = levelMeta(data.selectedLevel) || LEVEL_CATALOG[0];
  const ch = characterById(data.character);
  const open = LEVEL_CATALOG.filter((l) => save.isOpen(l.id));
  const frontier = open[open.length - 1];
  const pathD = smoothPath(NODE_POS);
  const openPath = smoothPath(NODE_POS.slice(0, open.length));

  const nodes = LEVEL_CATALOG.map((l, i) => {
    const [x, y] = NODE_POS[i];
    const isOpen = save.isOpen(l.id);
    const rec = save.level(l.id);
    const soon = isOpen && !l.def;
    const state = !isOpen ? 'locked' : l.id === selected.id ? 'selected' : rec.done ? 'done' : soon ? 'soon' : 'open';
    const inner = !isOpen ? ICONS.lock : `<span>${l.number}</span>`;
    const stars = rec.done ? `<span class="node-stars">${[0, 1, 2].map((k) => smallStar(k < rec.stars)).join('')}</span>` : '';
    const tag = soon ? '<span class="soon-tag">בקרוב</span>' : '';
    const side = x > 50 ? 'label-left' : 'label-right';
    const label = !isOpen ? `שלב ${l.number}, ${l.name}, נעול`
      : `שלב ${l.number}, ${l.name}${rec.done ? `, ${rec.stars} מתוך 3 כוכבים` : ''}${soon ? ', בקרוב' : ''}`;
    const pulse = l.id === frontier.id && !rec.done && l.def ? ' pulse' : '';
    return `
      <button class="node ${state}${pulse} ${side}" style="left:${x}%;top:${y}%" data-id="${l.id}" aria-label="${label}">
        <span class="hex"><span class="hex-in">${inner}</span></span>
        <span class="node-label">${l.short}${stars}${tag}</span>
      </button>`;
  }).join('');

  const total = data.levels ? save.totalStars() : 0;
  const s = el('screen map-screen', `
    <div class="map-bg" aria-hidden="true">
      <div class="map-sea"></div><div class="map-sea deep"></div>
      <svg class="map-waves" viewBox="0 0 100 100" preserveAspectRatio="none">
        ${[12, 30, 47, 63, 81].map((y) => `<path d="M2 ${y} q2 -1.5 4 0 t4 0" />`).join('')}
      </svg>
      ${[[81, 16, 11, 7], [14, 33, 8, 6], [85, 48, 9, 8], [13, 63, 7, 7], [80, 76, 10, 6], [39, 90, 9, 5], [22, 8, 8, 5]].map(([x, y, w, h]) =>
        `<span class="block" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"></span>`).join('')}
    </div>
    <div class="map-field">
      <svg class="map-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path class="road" d="${pathD}"/>
        <path class="road-done" d="${openPath}"/>
        <path class="road-dash" d="${pathD}"/>
      </svg>
      ${nodes}
      ${data.tutorialDone ? `<button class="training-btn" data-act="training" aria-label="אימון">
        <span class="training-ico">${ICONS.runner}</span>
        <span class="training-label">אימון</span>
      </button>` : ''}
    </div>
    <header class="map-top">
      ${logoSvg('logo mini')}
      <div class="map-top-btns">
        <div class="pill" role="img" aria-label="${total} כוכבים מתוך 21">${smallStar(true)}<span class="ltr">${total}/21</span></div>
        <button class="icon-btn" data-act="achievements" aria-label="ההישגים שלי">${ICONS.trophy}</button>
        <button class="icon-btn" data-act="settings" aria-label="הגדרות">${ICONS.gear}</button>
      </div>
    </header>
    ${save.available ? '' : '<p class="save-warn">ההתקדמות לא נשמרת בדפדפן הזה</p>'}
    <div class="map-toast" role="status" aria-live="polite"></div>
    <footer class="map-bar">
      <button class="char-chip" data-act="chars" aria-label="בחירת דמות: ${ch.name}">
        <span class="portrait sm">${portraitSvg(ch.id)}</span>
        <span class="chip-text"><small>הדמות שלך</small><b>${ch.name}</b></span>
        <span class="chip-change">החלפה</span>
        ${save.data.newChars?.length ? '<span class="new-badge">חדש!</span>' : ''}
      </button>
    </footer>
  `);

  const toast = s.querySelector('.map-toast');
  let toastT = 0;
  const say = (msg) => {
    toast.textContent = msg;
    toast.classList.remove('on');
    void toast.offsetWidth;
    toast.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toast.classList.remove('on'), 2200);
  };

  s.querySelectorAll('.node').forEach((b) => b.addEventListener('click', () => {
    const l = levelMeta(b.dataset.id);
    const i = LEVEL_CATALOG.indexOf(l);
    if (!save.isOpen(l.id)) { say(`סיימו את ${LEVEL_CATALOG[i - 1].name} כדי לפתוח`); return; }
    if (!l.def) { say(`${l.name}: בקרוב`); return; }
    onPlay(l); // לחיצה אחת: רצים
  }));
  // בחירת דמות בתוך המפה: חלונית מתחתית המסך. לחיצה על דמות פתוחה בוחרת וסוגרת, ואז לוחצים על שלב
  s.querySelector('[data-act=chars]').addEventListener('click', () => {
    s.querySelector('[data-act=chars] .new-badge')?.remove(); // נכנסו לראות את הדמויות: הסימון "חדש!" יורד גם מהכרטיס
    openCharSheet(s, save, (id) => {
      onCharacter(id);
      const c = characterById(id);
      const chip = s.querySelector('[data-act=chars]');
      chip.querySelector('.portrait').innerHTML = portraitSvg(c.id);
      chip.querySelector('.chip-text b').textContent = c.name;
      chip.setAttribute('aria-label', `בחירת דמות: ${c.name}`);
    });
  });
  s.querySelector('[data-act=achievements]').addEventListener('click', onAchievements);
  s.querySelector('[data-act=settings]').addEventListener('click', onSettings);
  s.querySelector('[data-act=training]')?.addEventListener('click', onTraining);
  if (notice) setTimeout(() => say(notice), 300); // מופיע רק אחרי שהדמו נעשה (או שדילגו עליו)
  s.primary = s.querySelector('.node.selected') || s.querySelector('[data-act=chars]');
  return s;
}

// ---------- חלונית בחירת דמות (במפה) ----------
// הדמות שנבחרה מסומנת תמיד (טבעת כתומה). דמות נעולה שמסתכלים עליה מסומנת בקו מקווקו
function markTiles(root, selected, viewing) {
  root.querySelectorAll('.char-tile').forEach((t) => {
    const on = t.dataset.id === selected;
    t.classList.toggle('on', on);
    t.classList.toggle('viewing', t.dataset.id === viewing && !on);
    t.setAttribute('aria-checked', on ? 'true' : 'false');
  });
}

function openCharSheet(screen, save, onPick) {
  let current = save.data.character;
  const fresh = save.data.newChars || [];
  save.clearNewChars();
  const wrap = el('char-sheet-wrap', `
    <div class="char-sheet-backdrop" data-act="close"></div>
    <div class="char-sheet" role="dialog" aria-label="בחירת דמות">
      <div class="sheet-head">
        <b>בחירת דמות</b>
        <button class="btn small sheet-close" data-act="done">סגירה</button>
      </div>
      <div class="sheet-strip" role="radiogroup" aria-label="דמויות">
        ${CHARACTERS.map((c) => {
          const open = save.isUnlocked(c.id);
          return `<button class="char-tile ${open ? '' : 'locked'}" role="radio" data-id="${c.id}" aria-label="${c.name}${open ? '' : ', נעולה'}">
            <span class="portrait">${portraitSvg(c.id)}</span>
            ${open ? '' : `<span class="tile-lock">${ICONS.lock}</span>`}
            ${fresh.includes(c.id) ? '<span class="new-badge">חדש!</span>' : ''}
          </button>`;
        }).join('')}
      </div>
      <div class="sheet-info"></div>
    </div>
  `);
  const info = wrap.querySelector('.sheet-info');
  let viewing = current;
  const render = (id) => {
    viewing = id;
    const c = characterById(id);
    const open = save.isUnlocked(c.id);
    info.innerHTML = `
      <h2>${c.name}</h2>
      <p class="tagline">${c.tagline}</p>
      ${open ? `<p class="perk"><b>יתרון:</b> ${c.perk}</p>` : lockStatus(save, c)}
      ${!open ? '' : id === current
        ? `<p class="sheet-chosen">${ICONS.check}<span>הדמות שלך</span></p>`
        : '<button class="btn main-btn wide sheet-pick" data-act="pick">בחירת הדמות</button>'}`;
    markTiles(wrap, current, id);
    // בחירה רק בכפתור הייעודי: הדמות נבחרת והחלונית נסגרת
    info.querySelector('[data-act=pick]')?.addEventListener('click', () => {
      current = id;
      save.setCharacter(id);
      onPick(id);
      close();
    });
  };
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    popKeys();
    wrap.classList.add('out');
    setTimeout(() => wrap.remove(), 220);
  };
  // "חזרה" (Esc): סוגרת את החלונית מיד, בלחיצה אחת. הדמות השמורה היא האחרונה שנבחרה
  const popKeys = pushKeys((e) => {
    if (!isBack(e)) return false;
    close();
    return true;
  });
  wrap.querySelectorAll('.char-tile').forEach((t) => t.addEventListener('click', () => {
    render(t.dataset.id); // לחיצה על דיוקן רק מציגה את הדמות. בוחרים בכפתור "בחירת הדמות"
  }));
  wrap.querySelector('[data-act=close]').addEventListener('click', close);
  wrap.querySelector('[data-act=done]').addEventListener('click', close);
  render(current);
  screen.appendChild(wrap);
  lockUi(); // פתיחת החלונית היא מעבר מסך
  // פוקוס רק במחשב (למקלדת), ובלי גלילה: בטלפון הפוקוס גרם למסך "לקפוץ" בזמן שהחלונית עולה
  if (!window.matchMedia('(pointer: coarse)').matches) {
    requestAnimationFrame(() => wrap.querySelector('.char-tile.on')?.focus({ preventScroll: true }));
  }
}

// ---------- בחירת דמות ----------
function progressHtml(save, c) {
  const p = c.progress(save.data);
  if (p.need <= 1) return '';
  const have = Math.min(p.have, p.need);
  return `
    <div class="bar" role="img" aria-label="${have} מתוך ${p.need}"><span style="width:${(have / p.need) * 100}%"></span></div>
    <span class="bar-num ltr">${have}/${p.need}</span>`;
}

// "איך פותחים": רשימה קצרה, כל שורה פעולה אחת. חוק כללי: דמות נפתחת רק כשמשיגים את ההישג
// וגם עוברים את השלב שלה. שורת השלב מופיעה רק כשהתנאי לא מחייב אותו ממילא, ונעלמת אחרי שעוברים אותו
function howTo(save, c) {
  const done = save.achieved(c);
  const rows = [`<li class="${done ? 'done' : ''}">${done ? ICONS.check : ''}<span>${c.condition}</span></li>`];
  if (c.gate) { // השלב נשאר ברשימה ומסומן כשעוברים אותו; הדמות נפתחת כשגם התנאי מתקיים
    const passed = !!save.data.levels[c.level]?.done;
    rows.push(`<li class="${passed ? 'done' : ''}">${passed ? ICONS.check : ''}<span>עוברים את שלב ${levelMeta(c.level).short || levelMeta(c.level).name}</span></li>`);
  }
  return `<div class="how-to"><p class="how-title">${ICONS.lock}<span>איך פותחים:</span></p><ul>${rows.join('')}</ul>${done ? '' : progressHtml(save, c)}</div>`;
}

function lockStatus(save, c) {
  if (save.isUnlocked(c.id)) return '';
  return howTo(save, c);
}

// afterEnd: נכנסים ישר ממסך סיום שלב. אז יש מעבר לשלב הבא (אם יש), ריצה חוזרת ומפה
export function charactersScreen({ save, level, onBack, onStart, afterEnd = false, next = null, onNext, onMap }) {
  let current = save.data.character;
  const fresh = save.data.newChars || []; // דמויות שנפתחו ועוד לא נראו: מסומנות בפעם הזו, ואז הסימון יורד
  save.clearNewChars();
  const s = el('screen chars-screen', `
    ${header('בחירת דמות', afterEnd ? '' : `לשלב: ${level.name}`)}
    <div class="chars-body scrollable">
      <div class="hero-card card"></div>
      <div class="char-grid" role="radiogroup" aria-label="דמויות">
        ${CHARACTERS.map((c) => {
          const open = save.isUnlocked(c.id);
          return `<button class="char-tile ${open ? '' : 'locked'}" role="radio" data-id="${c.id}" aria-label="${c.name}${open ? '' : ', נעולה'}">
            <span class="portrait">${portraitSvg(c.id)}</span>
            ${open ? '' : `<span class="tile-lock">${ICONS.lock}</span>`}
            ${fresh.includes(c.id) ? '<span class="new-badge">חדש!</span>' : ''}
          </button>`;
        }).join('')}
      </div>
    </div>
    <footer class="screen-foot">
      ${next ? '<button class="btn main-btn wide" data-act="next"></button>' : ''}
      ${afterEnd ? `<div class="btn-row chars-after">
        <button class="btn ${next ? 'secondary' : 'main-btn'}" data-act="start"></button>
        <button class="btn ghost" data-act="map">מפה</button>
      </div>` : '<button class="btn main-btn wide" data-act="start"></button>'}
      <button class="btn main-btn wide" data-act="locked-map" hidden>מפה</button>
    </footer>
  `);
  const hero = s.querySelector('.hero-card');
  const startBtn = s.querySelector('[data-act=start]');
  const nextBtn = s.querySelector('[data-act=next]');
  const lockedMap = s.querySelector('[data-act=locked-map]');
  // דמות נעולה אפשר רק להציג: הכפתורים נשארים פעילים ויוצאים לריצה עם הדמות הפתוחה האחרונה שנבחרה
  const runner = () => (save.isUnlocked(current) ? current : save.data.character);
  const render = () => {
    const c = characterById(current);
    const open = save.isUnlocked(c.id);
    hero.classList.toggle('locked', !open);
    hero.innerHTML = `
      <span class="portrait big">${portraitSvg(c.id)}</span>
      <div class="hero-text">
        <h2>${open ? c.name : `${c.name}`}</h2>
        <p class="tagline">${c.tagline}</p>
        <p class="perk"><b>יתרון:</b> ${c.perk}</p>
        ${lockStatus(save, c)}
      </div>`;
    markTiles(s, runner(), current);
    // עם דמות נעולה אי אפשר לרוץ: במקום כפתורי הריצה יש כפתור אחד, "מפה" (וחזרה לדמות שלי למעלה)
    for (const b of [nextBtn, afterEnd ? s.querySelector('.chars-after') : startBtn]) if (b) b.hidden = !open;
    lockedMap.hidden = open;
    startBtn.textContent = afterEnd ? 'שוב' : `יאללה, רצים ${level.to}!`; // אחרי סיום שלב: "שוב", כמו במסך הסיום
    if (nextBtn) nextBtn.textContent = `יאללה, רצים ${next.to}!`;
  };
  s.querySelectorAll('.char-tile').forEach((t) => t.addEventListener('click', () => {
    current = t.dataset.id;
    if (save.isUnlocked(current)) save.setCharacter(current); // דמות פתוחה נבחרת מיד, ונשארת גם כשחוזרים למפה
    render();
  }));
  s.querySelector('[data-act=back]').addEventListener('click', onBack);
  startBtn.addEventListener('click', () => { if (save.isUnlocked(current)) onStart(current); });
  nextBtn?.addEventListener('click', () => { if (save.isUnlocked(current)) onNext(current); });
  s.querySelector('[data-act=map]')?.addEventListener('click', onMap);
  lockedMap.addEventListener('click', onMap);
  render();
  s.primary = nextBtn || startBtn;
  return s;
}

// ---------- ההישגים שלי ----------
export function achievementsScreen({ save, onBack }) {
  const d = save.data;
  const items = totalItems(d);
  const done = LEVEL_CATALOG.filter((l) => d.levels[l.id]?.done).length;
  const rows = LEVEL_CATALOG.map((l) => {
    const n = d.totals.items[l.id] || 0;
    const open = save.isOpen(l.id);
    return `<li class="${open ? '' : 'dim'}">
      <span class="item-ico">${open ? itemIcon(l.id) : ICONS.lock}</span>
      <span class="item-name">${open ? l.item.plural : `שלב ${l.number}`}</span>
      <b class="ltr">${open ? n : '—'}</b>
    </li>`;
  }).join('');
  const chars = CHARACTERS.map((c) => {
    const open = save.isUnlocked(c.id);
    const status = open
      ? (c.id === 'runner' ? '' : `<p class="ok">${ICONS.check}<span>נפתחה</span></p>`)
      : howTo(save, c);
    return `<li class="char-row ${open ? '' : 'locked'}">
      <span class="portrait sm">${portraitSvg(c.id)}</span>
      <div><b>${c.name}</b>${status}</div>
    </li>`;
  }).join('');
  const s = el('screen ach-screen', `
    ${header('ההישגים שלי')}
    <div class="ach-body scrollable">
      <section class="card">
        <h2>הקופה</h2>
        <div class="big-stats">
          <div><span class="big ltr">${items}</span><small>פריטים</small></div>
          <div><span class="big ltr">${d.totals.bonuses}</span><small>בונוסים</small></div>
        </div>
        <ul class="item-list">${rows}</ul>
      </section>
      <section class="card">
        <h2>סטטיסטיקות</h2>
        <ul class="stat-list">
          <li><span>שלבים שהסתיימו</span><b class="ltr">${done}/7</b></li>
          <li><span>כוכבים</span><b class="ltr">${save.totalStars()}/21</b></li>
          <li><span>דמויות</span><b class="ltr">${d.unlocked.length}/7</b></li>
        </ul>
      </section>
      <section class="card">
        <h2>דמויות</h2>
        <ul class="char-list">${chars}</ul>
      </section>
    </div>
  `);
  s.querySelector('[data-act=back]').addEventListener('click', onBack);
  return s;
}

// ---------- הגדרות ----------
// fromPause: נפתח מתוך ההשהיה (בלי מחיקת התקדמות)
export function settingsScreen({ save, fromPause, onChange, onBack, onDelete, onTestUnlock }) {
  const st = save.data.settings;
  const pct = (v) => Math.round(v * 100);
  const s = el(`screen settings-screen${fromPause ? ' over-game' : ''}`, `
    ${header('הגדרות')}
    <div class="settings-body scrollable">
      <section class="card">
        <label class="slider">
          <span>עוצמת מוזיקה</span>
          <input type="range" min="0" max="100" step="5" value="${pct(st.music)}" data-k="music" />
          <output class="ltr">${pct(st.music)}</output>
        </label>
        <label class="slider">
          <span>עוצמת אפקטים</span>
          <input type="range" min="0" max="100" step="5" value="${pct(st.sfx)}" data-k="sfx" />
          <output class="ltr">${pct(st.sfx)}</output>
        </label>
        <button class="toggle" data-act="mute" aria-pressed="${st.muted}">
          <span class="toggle-ico">${st.muted ? ICONS.muted : ICONS.sound}</span>
          <span>השתקה</span>
          <span class="switch"><span></span></span>
        </button>
      </section>
      ${fromPause ? '' : `<section class="card menu-col">
        <!-- זמני, לבדיקות: פותח (או סוגר) את כל השלבים שכבר נבנו. יוסר בשלב הליטוש -->
        <!-- זמני, להשוואה: מכשולים שזזים באימון (רץ ממול, רוכב, רוכל) קפואים או זזים. יוסר אחרי ההחלטה -->
        <button class="btn" data-act="test-movers">${moversLabel()}</button>
        <button class="btn" data-act="test-unlock">${save.data.testUnlock ? 'סגירת השלבים והדמויות (בדיקות)' : 'פתיחת כל השלבים והדמויות (בדיקות)'}</button>
        <button class="btn danger" data-act="delete">מחיקת ההתקדמות</button>
      </section>`}
      ${save.available ? '' : '<p class="save-warn inline">ההתקדמות לא נשמרת בדפדפן הזה</p>'}
    </div>
  `);
  s.querySelectorAll('input[type=range]').forEach((r) => {
    const out = r.parentElement.querySelector('output');
    r.addEventListener('input', () => {
      out.textContent = r.value;
      onChange({ [r.dataset.k]: Number(r.value) / 100 });
    });
  });
  const mute = s.querySelector('[data-act=mute]');
  const syncMute = () => {
    const m = save.data.settings.muted;
    mute.setAttribute('aria-pressed', String(m));
    mute.querySelector('.toggle-ico').innerHTML = m ? ICONS.muted : ICONS.sound;
  };
  mute.addEventListener('click', () => {
    onChange({ muted: !save.data.settings.muted });
    syncMute();
  });
  mute.addEventListener('sync', syncMute); // מקש M שינה את ההשתקה בזמן שהמסך פתוח
  s.querySelector('[data-act=delete]')?.addEventListener('click', onDelete);
  s.querySelector('[data-act=test-unlock]')?.addEventListener('click', () => {
    const on = !save.data.testUnlock;
    save.setTestUnlock(on);
    onTestUnlock?.(on);
  });
  s.querySelector('[data-act=test-movers]')?.addEventListener('click', (e) => {
    setFreezeMovers(!CONFIG.tutorial.freezeMovers);
    e.currentTarget.textContent = moversLabel();
  });
  s.querySelector('[data-act=back]').addEventListener('click', onBack);
  return s;
}

// זמני, להשוואה: הבחירה נשמרת בדפדפן בנפרד מההתקדמות. יוסר אחרי ההחלטה
const MOVERS_KEY = 'tlvrun.testMovers';
function moversLabel() {
  return CONFIG.tutorial.freezeMovers ? 'באימון: מכשולים קפואים · להחלפה לזזים (בדיקות)' : 'באימון: מכשולים זזים · להחלפה לקפואים (בדיקות)';
}
function setFreezeMovers(on) {
  CONFIG.tutorial.freezeMovers = on;
  try { localStorage.setItem(MOVERS_KEY, on ? 'frozen' : 'moving'); } catch { /* אין שמירה בדפדפן */ }
}
try {
  const v = localStorage.getItem(MOVERS_KEY);
  if (v) CONFIG.tutorial.freezeMovers = v !== 'moving';
} catch { /* אין שמירה בדפדפן */ }

// ---------- חלונות קטנים ----------
// דיאלוג עם כפתורים. buttons: [{label, cls, value}]. מחזיר אלמנט; onPick(value) נקרא בבחירה
export function dialog({ title, text, buttons, onPick }) {
  const d = el('dialog-wrap', `
    <div class="dialog card" role="dialog" aria-modal="true" aria-label="${title}">
      <h2>${title}</h2>
      ${text ? `<p>${text}</p>` : ''}
      <div class="menu-col">
        ${buttons.map((b, i) => `<button class="btn ${b.cls || ''}" data-i="${i}">${b.label}</button>`).join('')}
      </div>
    </div>
  `);
  d.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => onPick(buttons[Number(b.dataset.i)].value)));
  return d;
}
