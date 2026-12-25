// העולם התלת-ממדי של ריצה: תפאורה ממוחזרת, מכשולים ופריטים שמופיעים בטווח הראייה (Pooling),
// הדמות, המצלמה, נקודת השמירה וקו הסיום.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { mesh } from '../art/kit.js';
import { buildRunner } from '../art/runner.js';
import { buildBlobShadow } from '../art/harbor.js';
import { buildBonusPickup, buildShieldBubble, skateGeo, magnetGeo, Confetti, BONUS_TYPES } from '../art/bonuses.js';
import { createRandom } from '../core/Random.js';

// סימן האזהרה של ההיפסטר: עיגול זוהר על הרצפה, ובתוכו "!"
const WARN_RING = new THREE.MeshBasicMaterial({ color: '#FFC93C', transparent: true, opacity: 0.85, depthWrite: false });
const WARN_FILL = new THREE.MeshBasicMaterial({ color: '#FFC93C', transparent: true, opacity: 0.22, depthWrite: false });
function buildWarnMark() {
  const g = new THREE.Group();
  const flat = (geo, mat, y) => { const m = new THREE.Mesh(geo.rotateX(-Math.PI / 2), mat); m.position.y = y; m.renderOrder = 2; return m; };
  g.add(flat(new THREE.CircleGeometry(0.85, 24), WARN_FILL, 0));
  g.add(flat(new THREE.RingGeometry(0.72, 0.9, 24), WARN_RING, 0.005));
  // "!" שקורא נכון מעיני הרץ (החלק הארוך רחוק יותר)
  g.add(flat(new THREE.PlaneGeometry(0.2, 0.62).translate(0, 0.16, 0), WARN_RING, 0.01));
  g.add(flat(new THREE.CircleGeometry(0.12, 12).translate(0, -0.36, 0), WARN_RING, 0.01));
  return g;
}

export class World {
  constructor(level, plan, track, debug) {
    this.level = level;
    this.plan = plan;
    this.track = track;
    this.debug = debug;
    this.scene = new THREE.Scene();
    this.time = 0;

    const colors = level.colors;
    this.scene.fog = new THREE.Fog(colors.fog, CONFIG.render.fogNear, CONFIG.render.fogFar);
    this.scene.background = new THREE.Color(colors.fog);

    // תאורה: לכל שלב משלו (ברירת מחדל: שמש בוקר מהמזרח, משמאל), בלי צללים אמיתיים
    const light = colors.light || { hemi: ['#FFFFFF', '#C9A27A', 1.5], sun: ['#FFF1DA', 1.6], sunOffset: [-6, 10, 4] };
    this.sunOffset = light.sunOffset;
    this.hemi = new THREE.HemisphereLight(...light.hemi);
    this.scene.add(this.hemi);
    const sun = new THREE.DirectionalLight(...light.sun);
    sun.position.set(...light.sunOffset);
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sun = sun;

    this.camera = new THREE.PerspectiveCamera(60, 0.5, 0.1, 600);
    this.camX = 0;
    this.camY = CONFIG.camera.height;

    this.buildScenery();
    this.buildMarkers();
    this.buildChallengeProp();
    this.buildChaser();
    this.buildFinale();
    this.buildRain();
    this.buildCrowd();
    this.buildRunnerView();
    this.confetti = new Confetti(this.scene, 140, CONFIG.fx.confettiMinHeight);

    // מאגרי אובייקטים
    this.pools = new Map(); // key -> [mesh]
    this.geoCache = new Map();
    this.itemGeo = level.buildItem();
    this.itemPool = [];
    this.activeObstacles = [];
    this.activeItems = [];
    this.oi = 0;
    this.ii = 0;
    // בונוסים: מודל לכל סוג, ומאגר קטן
    this.bonusGeos = Object.fromEntries([...BONUS_TYPES, 'heart'].map((t) => [t, buildBonusPickup(t)]));
    this.bonusPool = Object.fromEntries([...BONUS_TYPES, 'heart'].map((t) => [t, []]));
    this.activeBonuses = [];
    this.bi = 0;
  }

  // ---------- תפאורה ----------
  buildScenery() {
    const sc = this.level.scenery;
    const rnd = createRandom(4242);
    // חלקים לאורך השלב (ביפו: כיכר מגדל השעון, הסמטאות והירידה לנמל). לכל חלק מקטעים משלו
    const sections = sc.sections ? sc.sections() : [{ from: 0, buildChunk: sc.buildChunk, variants: sc.chunkVariants }];
    this.sections = sections.map((sec) => {
      const geos = [];
      for (let i = 0; i < sec.variants; i++) geos.push(sec.buildChunk(sc.chunkLength, i, rnd.next));
      return { from: sec.from, geos };
    });
    this.chunkGeos = this.sections[0].geos;
    this.chunkLen = sc.chunkLength;
    // מקטע פתיחה מיוחד (כיכר הבימה ברוטשילד): בנקודת ההתחלה ומאחוריה
    this.startChunkGeo = sc.buildStartChunk ? sc.buildStartChunk(sc.chunkLength, rnd.next) : null;
    // מאחורי נקודת ההתחלה (בדיזנגוף: הרחוב שלפני הכניסה). בלי זה: אותו מקטע פתיחה
    this.behindChunkGeo = sc.buildBehindChunk ? sc.buildBehindChunk(sc.chunkLength, rnd.next) : this.startChunkGeo;
    // רמפות (דיזנגוף סנטר): גובה הרצפה לאורך השלב, [מרחק, גובה]. בין הנקודות בקו ישר
    this.ramps = sc.ramps ? sc.ramps() : null;
    const needed = Math.ceil((CONFIG.render.fogFar + 30) / sc.chunkLength) + 1;
    this.chunks = [];
    for (let i = 0; i < needed; i++) {
      const m = mesh(this.chunkGeos[0]);
      m.matrixAutoUpdate = false;
      this.scene.add(m);
      this.chunks.push({ mesh: m, index: null }); // null: עוד לא מוקם (גם -1 הוא מקטע אמיתי, מאחורי נקודת ההתחלה)
    }

    this.sea = mesh(sc.buildSea());
    this.scene.add(this.sea);
    this.sky = sc.buildSky();
    this.scene.add(this.sky);
    this.skyline = sc.buildSkyline();
    this.scene.add(this.skyline);
  }

  // גובה הרצפה במרחק d (0 בשלבים בלי רמפות), והשיפוע שם
  heightAt(d) {
    const r = this.ramps;
    if (!r) return 0;
    if (d <= r[0][0]) return r[0][1];
    for (let i = 1; i < r.length; i++) {
      if (d <= r[i][0]) {
        const [d0, h0] = r[i - 1];
        const [d1, h1] = r[i];
        return h0 + (h1 - h0) * (d - d0) / (d1 - d0);
      }
    }
    return r[r.length - 1][1];
  }

  slopeAt(d) {
    if (!this.ramps) return 0;
    return (this.heightAt(d + 0.5) - this.heightAt(d - 0.5));
  }

  chunkGeoFor(k) {
    const frac = (k * this.chunkLen) / this.plan.length;
    let sec = this.sections[0];
    for (const s of this.sections) if (frac >= s.from) sec = s;
    const n = sec.geos.length;
    return sec.geos[((k % n) + n) % n];
  }

  buildMarkers() {
    this.checkpointMesh = mesh(this.level.buildCheckpoint());
    this.checkpointMesh.position.set(0, this.heightAt(this.plan.checkpoint), -this.plan.checkpoint);
    this.scene.add(this.checkpointMesh);
    this.finishMesh = mesh(this.level.buildFinish());
    this.finishMesh.position.set(0, this.heightAt(this.plan.length), -this.plan.length);
    this.scene.add(this.finishMesh);
  }

  // עגלת הגלידה שמתהפכת בתחילת אתגר הסיום, וכדורי גלידה שנשפכים ממנה
  buildChallengeProp() {
    const ch = this.level.challenge;
    if (!ch || !ch.buildProp) return;
    // הקצה הימני של העגלה צמוד לשפת המסלול, והיא נופלת שמאלה (הרחק מהמסלול)
    const laneEdge = this.track.laneX(0) - this.track.laneWidth / 2;
    this.cartX = laneEdge - 0.35 - (ch.propWidth || 1);
    this.cartPivot = new THREE.Group();
    this.cartPivot.add(mesh(ch.buildProp()));
    this.cartPivot.position.set(this.cartX, 0, -this.plan.cart.d);
    this.scene.add(this.cartPivot);
    if (ch.buildFlock) {
      this.flock = ch.buildFlock();
      this.flock.position.set(this.cartX, 0, -this.plan.cart.d);
      this.flock.visible = false;
      this.scene.add(this.flock);
    }
    this.scoops = [];
    for (let i = 0; i < (ch.debrisCount || 6); i++) {
      const m = mesh(ch.buildDebris(i));
      m.visible = false;
      this.scene.add(m);
      this.scoops.push({ mesh: m, v: new THREE.Vector3() });
    }
    this.cartT = -1;
  }

  // הסיום בשוק הכרמל: רוכל עם מטאטא ליד קו הסיום, שופך את המים על הרץ (קישוט, לא פוגע)
  buildFinale() {
    const ch = this.level.challenge;
    if (!ch || !ch.buildFinale) return;
    this.finale = ch.buildFinale();
    const edge = this.track.laneX(this.track.laneCount - 1) + this.track.laneWidth / 2;
    this.finale.position.set(edge + 0.45, this.heightAt(this.plan.length), -this.plan.length - 2); // בין שפת המסלול לעמוד של קו הסיום, קצת אחריו
    this.scene.add(this.finale);
    this.splashT = -1;
  }

  updateFinale(dt, runner) {
    if (!this.finale) return;
    const near = runner.d > this.plan.length - 70;
    this.finale.visible = near;
    if (!near) { this.splashT = -1; return; }
    if (this.splashT < 0 && runner.d >= this.plan.length - 0.3 && this.level.challenge.finaleSplash) this.splashT = 0;
    else if (this.splashT >= 0) this.splashT += dt;
    // מיקום הרץ יחסית לרוכל (ההורה מסובב רק את הדמות, לא את העמוד והטיפות)
    this.level.challenge.animateFinale(this.finale, {
      time: this.time, dt, splashT: this.splashT,
      dx: runner.x - this.finale.position.x, dz: -runner.d - this.finale.position.z,
    });
  }

  // אנשים בתפאורה (הרוכלים בדוכני שוק הכרמל): מאגר קטן שממוחזר לאורך השלב, לפני הרץ. קישוט, לא פוגעים
  buildCrowd() {
    const cr = this.level.scenery.crowd;
    if (!cr) return;
    this.crowd = [];
    for (let j = 0; j < cr.count; j++) {
      const p = cr.build(j);
      p.visible = false;
      this.scene.add(p);
      this.crowd.push({ p, k: null });
    }
  }

  updateCrowd(runner) {
    if (!this.crowd) return;
    const cr = this.level.scenery.crowd;
    const n = this.crowd.length;
    const base = Math.floor((runner.d - 8) / cr.spacing);
    for (let j = 0; j < n; j++) {
      // כל אחד מהמאגר אחראי על משבצות קבועות (k % n === j), כך שאף אחד לא "קופץ" מול המצלמה
      let k = base + ((j - base) % n + n) % n;
      const slot = this.crowd[j];
      const z = k * cr.spacing + ((k * 37) % 7) * 0.35;
      const side = cr.side || (k % 2 ? 1 : -1);
      const on = z >= cr.from && z < this.plan.length + 20;
      slot.p.visible = on;
      if (!on) continue;
      slot.p.position.set(side * cr.x, this.heightAt(z), -z);
      cr.animate(slot.p, { time: this.time, i: j, side, dz: z - runner.d });
    }
  }

  // גשם (בשוק הכרמל, רק באתגר): קווים דקים שיורדים סביב המצלמה. מספר הטיפות מוגבל, והשמיים מתכהים בהדרגה
  buildRain() {
    const R = this.level.scenery.rain;
    if (!R) return;
    const n = R.drops;
    const pos = new Float32Array(n * 6);
    this.rainDrops = [];
    for (let i = 0; i < n; i++) {
      this.rainDrops.push({ x: (Math.random() - 0.5) * 22, y: Math.random() * 10, z: -Math.random() * 46 + 4, zw: undefined });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#D6E4EE', transparent: true, opacity: 0.55 }));
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    this.scene.add(this.rain);
    this.rainK = 0;
    this.baseFog = new THREE.Color(this.level.colors.fog);
    this.darkFog = new THREE.Color(R.darkFog);
    this.baseHemi = this.hemi.intensity;
    this.baseSun = this.sun.intensity;
  }

  updateRain(dt, runner) {
    if (!this.rain) return;
    const R = this.level.scenery.rain;
    const p = this.plan;
    const start = p.challengeAt - (p.speed || 10) * R.leadSeconds;
    // עוצמה: מתחילה קצת לפני האתגר ועולה עד הסוף
    const target = runner.d < start ? 0 : Math.min(1, R.minK + (1 - R.minK) * (runner.d - start) / (p.length - start));
    this.rainK += (target - this.rainK) * (1 - Math.exp(-dt * 1.5));
    const k = this.rainK;
    this.rain.visible = k > 0.02;
    this.scene.fog.color.copy(this.baseFog).lerp(this.darkFog, k * R.darken);
    this.scene.background.copy(this.scene.fog.color);
    this.hemi.intensity = this.baseHemi * (1 - k * R.darken * 0.5);
    this.sun.intensity = this.baseSun * (1 - k * R.darken * 0.8);
    this.sky.material.color.setScalar(1 - k * R.darken * 0.6);
    if (!this.rain.visible) return;
    const arr = this.rain.geometry.attributes.position.array;
    const count = Math.floor(this.rainDrops.length * k);
    const cz = -Math.max(runner.d, 0);
    for (let i = 0; i < count; i++) {
      const q = this.rainDrops[i];
      q.y -= R.fallSpeed * dt;
      if (q.y < 0) { q.y += 10; q.x = (Math.random() - 0.5) * 22; }
      // הטיפה נשארת במקומה בעולם; כשהרץ עובר אותה היא חוזרת לפנים
      if (q.zw === undefined) q.zw = cz + q.z;
      if (q.zw > cz + 6) q.zw -= 48;
      arr.set([q.x, q.y, q.zw, q.x + 0.05, q.y + R.length, q.zw], i * 6);
    }
    this.rain.geometry.setDrawRange(0, count * 2);
    this.rain.geometry.attributes.position.needsUpdate = true;
  }

  // רודף בשניות האחרונות של השלב (הצ'יוואווה עם הסוודר ברוטשילד): קישוט מאחורי הרץ, לא פוגע
  buildChaser() {
    const ch = this.level.challenge;
    if (!ch || !ch.buildChaser) return;
    this.chaser = ch.buildChaser();
    this.chaser.visible = false;
    this.scene.add(this.chaser);
    this.chaserX = 0;
  }

  updateChaser(dt, runner, speed) {
    if (!this.chaser) return;
    const C = CONFIG.levels[this.level.id].challenge;
    const startD = this.plan.length - C.chaserSeconds * speed;
    const on = runner.d >= startD; // נשאר עד סוף השלב, גם אחרי קו הסיום
    this.chaser.visible = on;
    if (!on) { this.chaserAge = 0; return; }
    this.chaserAge = (this.chaserAge || 0) + dt;
    // נכנס מאחורי המצלמה (מתחתית המסך), ומשיג את הרץ בהדרגה עד כשני מטרים מאחוריו, קצת לצד,
    // ומתקרב ומתרחק כאילו הוא כמעט משיג אותו
    const E = CONFIG.chaser;
    const t = Math.min(1, (runner.d - startD) / (speed * E.enterSeconds));
    const k = 1 - (1 - t) * (1 - t); // מאט כשהוא מגיע
    const ch = this.level.challenge;
    const gap = (ch.chaserGap || 2.2) + (1 - k) * E.enterBehindMeters + Math.sin(this.time * 2.3) * 0.4 * k;
    const side = (runner.x <= 0 ? 1 : -1) * (ch.chaserSide || 0.75);
    this.chaserX += (runner.x + side - this.chaserX) * (1 - Math.exp(-dt * 5));
    this.chaser.position.set(this.chaserX, 0, -(runner.d - gap));
    this.chaser.rotation.y = Math.PI; // פונה קדימה, אחרי הרץ
    this.chaser.userData.worldX = this.chaserX; // ביפו: כדי שהסחורה תישאר במקומה לרוחב, גם כשהמוכר עובר נתיב
    this.level.challenge.animateChaser(this.chaser, this.time, this.chaserAge);
  }

  flipCart() {
    if (!this.cartPivot || this.cartT >= 0) return;
    this.cartT = 0;
    const z = -this.plan.cart.d;
    const n = this.scoops.length;
    this.scoops.forEach((sc, i) => {
      sc.mesh.visible = true;
      sc.mesh.scale.set(1, 1, 1);
      sc.mesh.position.set(this.cartX + 0.8, 2.0, z + (i - n / 2) * 0.3);
      sc.v.set(-1 - Math.random() * 3.5, 4 + Math.random() * 3.5, (Math.random() - 0.5) * 3);
    });
    this.shake(CONFIG.fx.shakeSeconds);
  }

  shake(seconds) { this.shakeT = seconds; this.shakeDur = seconds; }

  updateCart(dt) {
    if (!this.cartPivot) return;
    if (this.cartT < 0) {
      this.cartPivot.rotation.z = 0;
      for (const sc of this.scoops) sc.mesh.visible = false;
      if (this.flock) this.flock.visible = false;
      return;
    }
    this.cartT += dt;
    if (this.flock) {
      this.flock.visible = true;
      this.level.challenge.animateFlock(this.flock, this.cartT, this.time);
    }
    // נופלת שמאלה (הרחק מהמסלול), עם קפיצה קטנה בסוף
    const t = Math.min(1, this.cartT / 0.45);
    const fall = t * t * (Math.PI / 2);
    const bounce = this.cartT > 0.45 ? Math.sin(Math.min(1, (this.cartT - 0.45) / 0.25) * Math.PI) * 0.08 : 0;
    this.cartPivot.rotation.z = fall - bounce;
    for (const sc of this.scoops) {
      if (sc.mesh.position.y <= 0.14) { sc.mesh.position.y = 0.14; sc.mesh.scale.set(1.3, 0.55, 1.3); continue; } // נמרח על הדק
      sc.v.y -= 14 * dt;
      sc.mesh.position.addScaledVector(sc.v, dt);
    }
  }

  buildRunnerView() {
    // מחזיק קבוע (המגן, הסקייטבורד והמגנט נתלים עליו), והדמות עצמה בתוכו: מתחלפת לפי הדמות שנבחרה
    const holder = new THREE.Group();
    this.character = null;
    this.runnerView = { root: holder, animate: (state, dt) => this.charView.animate(state, dt) };
    this.setCharacter('runner');
    this.scene.add(holder);
    // מה שרואים על הדמות כשבונוס פעיל
    this.shieldBubble = buildShieldBubble();
    this.shieldBubble.visible = false;
    this.runnerView.root.add(this.shieldBubble);
    this.skateBoard = mesh(skateGeo(1.7));
    this.skateBoard.visible = false;
    this.runnerView.root.add(this.skateBoard);
    this.magnetIcon = mesh(magnetGeo(0.9));
    this.magnetIcon.position.set(0, 2.35, 0);
    this.magnetIcon.visible = false;
    this.runnerView.root.add(this.magnetIcon);
    this.activeBonus = null;
    this.shadow = buildBlobShadow();
    this.scene.add(this.shadow);
    if (this.debug) {
      this.runnerBox = new THREE.Box3Helper(new THREE.Box3(), 0x00ff66);
      this.scene.add(this.runnerBox);
    }
  }

  // הדמות שרצה בשלב (שלב בנייה 11): כל דמות עם המודל שלה
  setCharacter(id) {
    if (id === this.character) return;
    if (this.charView) this.runnerView.root.remove(this.charView.root);
    this.character = id;
    this.charView = buildRunner(id);
    this.runnerView.root.add(this.charView.root);
  }

  // ---------- ההיפסטר: סימן "!" זוהר על הרצפה, בנתיב שבו המכשול יעבור ----------
  addWarnMark(o) {
    if (!this.warnMarks) this.warnMarks = [];
    // קצת לפני המכשול (לכיוון הרץ), כדי שהמכשול עצמו לא יסתיר את הסימן
    const d = o.d - CONFIG.view.warnMarkAheadMeters;
    // שני מכשולים צמודים באותו נתיב: סימן אחד מספיק (לפני הראשון)
    const merge = (this.plan.speed || CONFIG.run.baseSpeed) * CONFIG.view.warnMarkMergeSeconds;
    for (const lane of o.lanes) {
      if (this.warnMarks.some((w) => w.lane === lane && d - w.d >= 0 && d - w.d <= merge)) continue;
      const m = buildWarnMark();
      m.position.set(this.track.laneX(lane), this.heightAt(d) + 0.05, -d);
      this.scene.add(m);
      this.warnMarks.push({ mesh: m, d, t: 0, lane });
    }
  }

  updateWarnMarks(runnerD) {
    if (!this.warnMarks?.length) return;
    this.warnMarks = this.warnMarks.filter((w) => {
      // נשאר על הרצפה וחולף עם המכשול, ונמחק רק כשהוא כבר מאחורי המצלמה (כמו המכשולים)
      if (runnerD > w.d + CONFIG.view.warnMarkAheadMeters + 12) { this.scene.remove(w.mesh); return false; }
      w.t += 1 / 60;
      // מופיע בקפיצה קטנה, ואז פועם
      const pop = Math.min(1, w.t * 5);
      w.mesh.scale.setScalar(pop * (1 + Math.sin(this.time * 9) * 0.08));
      return true;
    });
  }

  clearWarnMarks() {
    for (const w of this.warnMarks || []) this.scene.remove(w.mesh);
    this.warnMarks = [];
  }

  // ---------- מכשולים ופריטים ----------
  // מכשול שהמראה שלו תלוי באילו נתיבים הוא עומד (keyByLanes, למשל הקיוסק שבצד השביל): לכל צירוף נתיבים מודל משלו
  obstacleKey(o) { return o.def.keyByLanes ? `${o.def.id}:${o.lanes.join('')}` : `${o.def.id}:${o.lanes.length}`; }

  takeObstacleMesh(o) {
    const key = this.obstacleKey(o);
    const pool = this.pools.get(key) || [];
    this.pools.set(key, pool);
    let m = pool.pop();
    if (!m) {
      if (!o.def.buildObject && !this.geoCache.has(key)) {
        this.geoCache.set(key, o.def.build(o.lanes.length * this.track.laneWidth, o.lanes));
      }
      m = new THREE.Group();
      if (o.def.buildObject) {
        // מכשול חי (שחפים): אובייקט עם חלקים זזים, לכל מופע משלו
        m.add(o.def.buildObject(o.lanes.length * this.track.laneWidth));
      } else {
        m.add(mesh(this.geoCache.get(key)));
      }
      if (this.debug) {
        const hb = o.def.hitbox;
        const w = o.lanes.length * this.track.laneWidth * 0.9;
        const helper = new THREE.Box3Helper(
          new THREE.Box3(new THREE.Vector3(-w / 2, hb.yMin, -hb.depth / 2), new THREE.Vector3(w / 2, hb.yMax, hb.depth / 2)),
          0xff3366
        );
        m.add(helper);
      }
    }
    m.userData.key = key;
    m.position.set(0, 0, 0);
    m.rotation.set(0, 0, 0);
    m.scale.set(1, 1, 1);
    m.visible = true;
    this.scene.add(m);
    return m;
  }

  releaseObstacleMesh(m) {
    this.scene.remove(m);
    this.pools.get(m.userData.key).push(m);
  }

  takeItemMesh() {
    const m = this.itemPool.pop() || mesh(this.itemGeo);
    m.scale.setScalar(1);
    m.visible = true;
    this.scene.add(m);
    return m;
  }

  releaseItemMesh(m) {
    this.scene.remove(m);
    this.itemPool.push(m);
  }

  releaseBonusMesh(a) {
    this.scene.remove(a.mesh);
    this.bonusPool[a.type].push(a.mesh);
  }

  obstacleCenterX(o) {
    const a = this.track.laneX(o.lanes[0]);
    const b = this.track.laneX(o.lanes[o.lanes.length - 1]);
    return (a + b) / 2;
  }

  // מנקה הכל וממשיך מנקודה מסוימת (חזרה לנקודת שמירה / התחלה מחדש)
  resetFrom(distance) {
    this.clearWarnMarks();
    if (this.rainDrops) { for (const q of this.rainDrops) q.zw = undefined; if (distance < this.plan.challengeAt) this.rainK = 0; }
    this.splashT = -1;
    const ds = this.level.scenery.descent;
    this.descentK = ds && distance >= this.plan.length * ds.from ? 1 : 0;
    for (const a of this.activeObstacles) this.releaseObstacleMesh(a.mesh);
    for (const a of this.activeItems) this.releaseItemMesh(a.mesh);
    for (const a of this.activeBonuses) this.releaseBonusMesh(a);
    this.activeObstacles = [];
    this.activeItems = [];
    this.activeBonuses = [];
    for (const o of this.plan.obstacles) if (o.d > distance) { o.hit = false; o.warned = false; }
    this.bi = this.plan.bonuses.findIndex((b) => b.d > distance - 1);
    if (this.bi < 0) this.bi = this.plan.bonuses.length;
    if (this.cartPivot && distance < this.plan.cart.d) this.cartT = -1;
    this.oi = this.plan.obstacles.findIndex((o) => o.d > distance - 1);
    if (this.oi < 0) this.oi = this.plan.obstacles.length;
    this.ii = this.plan.items.findIndex((it) => it.d > distance - 1);
    if (this.ii < 0) this.ii = this.plan.items.length;
  }

  spawnAndCull(runnerD, viewFactor) {
    const speed = this.plan.speed || CONFIG.run.baseSpeed;
    const obsView = speed * CONFIG.view.obstacleSeconds * viewFactor;
    // מכשול שנראה מוקדם יותר (הפיצול בדיזנגוף): נוצר מוקדם ומוסתר עד שמגיע לטווח שלו
    const maxView = Math.max(obsView, speed * (this.level.maxViewSeconds || 0) * viewFactor);
    const itemView = speed * CONFIG.view.itemSeconds * viewFactor;
    const obs = this.plan.obstacles;
    while (this.oi < obs.length && obs[this.oi].d - runnerD < maxView) {
      const o = obs[this.oi++];
      if (o.d < runnerD - 5) continue;
      const m = this.takeObstacleMesh(o);
      const base = this.heightAt(o.d);
      m.position.set(this.obstacleCenterX(o), base, -o.d);
      m.rotation.x = Math.atan(this.slopeAt(o.d)); // על רמפה: המכשול מוטה עם הרצפה
      const view = o.def.viewSeconds ? speed * o.def.viewSeconds * viewFactor : obsView;
      this.activeObstacles.push({ data: o, mesh: m, pop: o.def.noPop ? 1 : 0, knock: null, base, view, shown: false });
    }
    const bonuses = this.plan.bonuses;
    while (this.bi < bonuses.length && bonuses[this.bi].d - runnerD < itemView) {
      const b = bonuses[this.bi++];
      if (b.collected || b.d < runnerD - 5) continue;
      if (b.heart && !this.allowHeart?.()) continue; // הלב מופיע רק כשחסר לב
      const type = b.type || 'shield';
      const m = this.bonusPool[type].pop() || mesh(this.bonusGeos[type]);
      m.scale.setScalar(1);
      const base = this.heightAt(b.d);
      m.position.set(this.track.laneX(b.lane), base + b.h, -b.d);
      this.scene.add(m);
      this.activeBonuses.push({ data: b, mesh: m, type, grab: -1, base });
    }
    this.activeBonuses = this.activeBonuses.filter((a) => {
      if (a.data.d < runnerD - 8 || a.grab >= 0.3) { this.releaseBonusMesh(a); return false; }
      return true;
    });
    const items = this.plan.items;
    while (this.ii < items.length && items[this.ii].d - runnerD < itemView) {
      const it = items[this.ii++];
      if (it.collected || it.d < runnerD - 5) continue;
      const m = this.takeItemMesh();
      const base = this.heightAt(it.d);
      m.position.set(this.track.laneX(it.lane), base + it.h, -it.d);
      this.activeItems.push({ data: it, mesh: m, grab: -1, base });
    }
    // מחזור מה שנשאר מאחור
    this.activeObstacles = this.activeObstacles.filter((a) => {
      // מכשול ארוך (האדנית בפיצול) נשאר עד שהקצה האחורי שלו עובר את המצלמה, ולא נעלם כשהרץ עוד לצידו
      if (a.data.d + (a.data.def.tailMeters || 0) < runnerD - 12) { this.releaseObstacleMesh(a.mesh); return false; }
      return true;
    });
    this.activeItems = this.activeItems.filter((a) => {
      if (a.data.d < runnerD - 8 || (a.grab >= 0.25)) { this.releaseItemMesh(a.mesh); return false; }
      return true;
    });
  }

  // ---------- עדכון חזותי בכל פריים ----------
  update(dt, runner, viewFactor, speed = this.plan.speed || CONFIG.run.baseSpeed) {
    this.time += dt;
    const d = runner.d;
    this.spawnAndCull(d, viewFactor);
    this.updateCart(dt);
    // הרודף בסוף השלב נשען על מהירות השלב הקבועה: בזמן ההאטה בקו הסיום המהירות יורדת לאפס,
    // והחלון שלו היה נסגר לרגע ונפתח שוב (הבהוב)
    this.updateChaser(dt, runner, this.plan.speed || CONFIG.run.baseSpeed);
    this.updateFinale(dt, runner);
    this.updateRain(dt, runner);
    this.updateCrowd(runner);
    this.confetti.update(dt);

    // מקטעי תפאורה
    const k0 = Math.floor((d - 20) / this.chunkLen);
    this.chunks.forEach((c, i) => {
      const k = k0 + i;
      if (c.index !== k) {
        c.index = k;
        c.mesh.geometry = this.startChunkGeo && k === 0 ? this.startChunkGeo
          : this.startChunkGeo && k === -1 ? this.behindChunkGeo : this.chunkGeoFor(k);
        // על רמפה: המקטע מתחיל בגובה הרצפה שלו ומוטה עד הגובה שבסופו
        const d0 = k * this.chunkLen;
        const h0 = this.heightAt(d0);
        c.mesh.position.set(0, h0, -d0);
        c.mesh.rotation.x = Math.atan((this.heightAt(d0 + this.chunkLen) - h0) / this.chunkLen);
        c.mesh.updateMatrix();
      }
    });
    this.sea.position.z = -Math.floor(d / 10) * 10;
    // רקע באופק. מרחק קבוע, או [התחלה, סוף]: מתקרב לאורך השלב (יפו בטיילת)
    const sc = this.level.scenery;
    let sd = sc.skylineDistance;
    if (Array.isArray(sd)) {
      const prog = Math.min(1, Math.max(0, d / this.plan.length));
      sd = sd[0] + (sd[1] - sd[0]) * prog;
    }
    this.skyline.position.set(sc.skylineX ?? -6, 0, -d - sd);

    // מכשולים: אנימציית הופעה והעפה אחרי פגיעה
    for (const a of this.activeObstacles) {
      if (!a.shown) {
        if (a.data.d - d > a.view) { a.mesh.visible = false; continue; }
        a.shown = true;
        a.mesh.visible = true;
      }
      if (a.pop < 1) {
        a.pop = Math.min(1, a.pop + dt / CONFIG.view.popInSeconds);
        const t = a.pop;
        const s = t < 1 ? 1 + Math.sin(t * Math.PI) * 0.18 - (1 - t) * 0.9 : 1;
        a.mesh.scale.set(1, Math.max(0.05, s), 1);
      }
      if (a.data.def.animate && !a.knock) {
        // המיקום נקבע לפי כמה שניות נשארו עד שהרץ מגיע, במהירות השלב הקבועה (לפי המרחק):
        // כך שינוי מהירות (סוף הסקייטבורד, מעידה) לא גורם למכשול "לקפוץ" אחורה או להיתקע על המסך
        const baseSpeed = this.plan.speed || CONFIG.run.baseSpeed;
        a.data.def.animate(a.mesh.children[0], {
          t: (a.data.d - d) / baseSpeed,
          dist: a.data.d - d, // מטרים עד נקודת המפגש
          time: this.time,
          scale: a.data.scale || 1,
          seed: a.data.id,
          pace: a.data.pace || 0,
          runnerX: runner.x - a.mesh.position.x, // יחסית למרכז המכשול
          speed,
          baseSpeed, // מהירות השלב הקבועה (בלי סקייטבורד או מעידה)
          data: a.data,
          warnExtra: this.warnExtra || 0, // ההיפסטר: אזהרות שנראות (כמו הדלת של הבר) מגיעות מוקדם יותר
        });
      }
      if (a.knock) {
        const k = a.knock;
        k.t += dt;
        k.vy -= 14 * dt;
        a.mesh.position.x += k.vx * dt;
        a.mesh.position.y = Math.max(a.base - 2, a.mesh.position.y + k.vy * dt);
        a.mesh.position.z += k.vz * dt;
        a.mesh.rotation.z += k.spin * dt;
        a.mesh.rotation.x += k.spin * 0.4 * dt;
        if (k.t > 1.2) a.mesh.visible = false;
      }
    }
    // פריטים מסתובבים ומקפצים קלות; פריט שנאסף עף למעלה ונעלם
    const rBase = this.heightAt(Math.max(d, 0));
    for (const a of this.activeItems) {
      const m = a.mesh;
      if (a.grab >= 0) {
        a.grab += dt;
        const t = Math.min(1, a.grab / 0.25);
        // עף אל הדמות (גם כשהמגנט מושך מרחוק)
        const k = 1 - Math.exp(-22 * dt);
        m.position.set(
          m.position.x + (runner.x - m.position.x) * k,
          m.position.y + (rBase + runner.y + 1.3 - m.position.y) * k,
          m.position.z + (-runner.d - 0.3 - m.position.z) * k
        );
        m.scale.setScalar(1 - t * 0.85);
        m.rotation.y += dt * 20;
      } else {
        // פריט שטוח (ארטיק) מתנדנד מול המצלמה במקום להסתובב, כדי שלא ייראה כמו מקל מהצד
        m.rotation.y = this.level.itemWobble
          ? Math.sin(this.time * 3 + a.data.id * 0.7) * this.level.itemWobble
          : this.time * 2.6 + a.data.id * 0.7;
        m.position.y = a.base + a.data.h + Math.sin(this.time * 4 + a.data.id) * 0.06;
      }
    }

    // בונוסים: מסתובבים ומקפצים; בונוס שנאסף עף אל הדמות ונעלם
    for (const a of this.activeBonuses) {
      const m = a.mesh;
      if (a.grab >= 0) {
        a.grab += dt;
        const k = 1 - Math.exp(-20 * dt);
        m.position.x += (runner.x - m.position.x) * k;
        m.position.y += (rBase + runner.y + 1.2 - m.position.y) * k;
        m.position.z += (-runner.d - m.position.z) * k;
        m.scale.setScalar(Math.max(0.05, 1 - a.grab / 0.3));
      } else {
        m.rotation.y = this.time * 2.2;
        m.position.y = a.base + a.data.h + Math.sin(this.time * 3.5) * 0.08;
        m.scale.setScalar(1 + Math.sin(this.time * 7) * 0.05);
      }
    }

    // הדמות
    const rv = this.runnerView;
    rv.root.position.set(runner.x, this.heightAt(d) + runner.y, -d);
    rv.root.rotation.y = Math.PI * this.turnEase(); // במבוי הסתום: הרץ מסתובב לאחור
    // אחרי שהמים נשפכו עליו בקו הסיום: הרץ מתנער
    if (this.splashT > 0.25 && this.splashT < 1.4) rv.root.position.x += Math.sin(this.splashT * 40) * 0.06 * (1.4 - this.splashT);
    rv.animate({
      speedFactor: runner.speedFactor(),
      airborne: runner.airborne,
      sliding: runner.sliding,
      tripping: runner.tripping,
      vy: runner.vy,
      lean: runner.lean,
      riding: this.activeBonus?.type === 'skate',
      lowSlide: this.lowSlide,
    }, dt);
    this.updateBonusLook(dt);
    this.updateWarnMarks(d);
    // הבהוב בזמן מעידה / חסינות
    const flashing = runner.invulnerable;
    rv.root.visible = !flashing || Math.floor(this.time * CONFIG.hit.flashHz * 2) % 2 === 0;
    this.shadow.position.set(runner.x, this.heightAt(d) + 0.03, -d);
    this.shadow.rotation.x = -Math.atan(this.slopeAt(d));
    this.shadow.scale.setScalar(Math.max(0.45, 1 - runner.y * 0.25));
    if (this.runnerBox) {
      const hw = CONFIG.runner.halfWidth;
      const hd = CONFIG.runner.halfDepth;
      const hb = this.heightAt(d);
      this.runnerBox.box.min.set(runner.x - hw, hb + runner.y, -d - hd);
      this.runnerBox.box.max.set(runner.x + hw, hb + runner.y + runner.height, -d + hd);
    }

    this.updateCamera(dt, runner);
  }

  updateCamera(dt, runner) {
    const C = CONFIG.camera;
    const k = 1 - Math.exp(-C.followSharpness * dt);
    this.camX += (runner.x * C.laneFollow - this.camX) * k;
    const targetY = C.height + runner.y * C.jumpFollow;
    this.camY += (targetY - this.camY) * k;
    // בכניסה לשלב (d שלילי) המצלמה מחכה בנקודת ההתחלה, והדמות רצה לתוך המסך מאחוריה
    const cd = Math.max(runner.d, 0);
    const z = -cd + C.back;
    // רמפות: המצלמה עולה ויורדת עם הרצפה, ומסתכלת אל הרצפה שלפנים
    const hCam = this.heightAt(cd - C.back * 0.5);
    const hLook = this.heightAt(cd + C.lookAhead);
    this.camera.position.set(this.camX, this.camY + hCam, z);
    if (this.shakeT > 0) {
      // רעידה קצרה שדועכת
      this.shakeT = Math.max(0, this.shakeT - dt);
      const a = CONFIG.fx.shakeAmount * (this.shakeT / this.shakeDur);
      this.camera.position.x += (Math.random() - 0.5) * 2 * a;
      this.camera.position.y += (Math.random() - 0.5) * 2 * a;
    }
    // ירידה (לנמל יפו): המצלמה עולה מעט ומוטה למטה מתחילת החלק
    const ds = this.level.scenery.descent;
    let drop = 0;
    if (ds) {
      const target = runner.d >= this.plan.length * ds.from ? 1 : 0;
      this.descentK = (this.descentK || 0) + (target - (this.descentK || 0)) * (1 - Math.exp(-dt * 3 / ds.seconds));
      drop = this.descentK;
      this.camera.position.y += ds.rise * drop;
    }
    this.camera.lookAt(this.camX * 0.85, hLook + C.lookHeight - (ds ? ds.lookDrop * drop : 0), -cd - C.lookAhead);
    // במבוי הסתום (דיזנגוף): המצלמה מסתובבת סביב הרץ, ומסתכלת לאחור
    const turn = this.turnEase();
    if (turn > 0) {
      const a = Math.PI * turn;
      const hr = this.heightAt(cd);
      const back = C.back;
      this.camera.position.set(runner.x - Math.sin(a) * back, this.camY + hr, -cd + Math.cos(a) * back);
      this.camera.lookAt(runner.x + Math.sin(a) * C.lookAhead, hr + C.lookHeight, -cd - Math.cos(a) * C.lookAhead);
    }
    this.sky.position.copy(this.camera.position);
    // השמש זזה עם הדמות כדי שהתאורה תהיה זהה לאורך כל השלב
    const so = this.sunOffset;
    const hs = this.heightAt(Math.max(runner.d, 0));
    this.sun.position.set(so[0], so[1] + hs, -runner.d + so[2]);
    this.sun.target.position.set(0, hs, -runner.d);
  }

  // הסיבוב במבוי הסתום: 0 = פונה קדימה, 1 = פונה לאחור (נקבע מ-Game)
  turnEase() {
    const t = this.turnK || 0;
    return t * t * (3 - 2 * t);
  }

  setAspect(aspect) {
    const C = CONFIG.camera;
    const h = THREE.MathUtils.degToRad(C.horizontalFov);
    let vfov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(h / 2) / aspect));
    vfov = Math.min(vfov, C.maxVerticalFov);
    this.camera.fov = vfov;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  // מכשול שנפגע עף הצידה (בכיוון התנועה במכה מהצד), בשביל משוב ברור ומצחיק
  knockObstacle(active, sideDir) {
    const dir = sideDir || (active.mesh.position.x >= 0 ? 1 : -1);
    active.knock = { t: 0, vx: dir * 4, vy: 5, vz: -3, spin: dir * (4 + Math.random() * 4) };
  }

  collectItem(active) { active.grab = 0; }
  collectBonus(active) { active.grab = 0; }

  // הבונוס הפעיל כפי שהוא נראה על הדמות. remaining = שניות שנשארו
  setBonus(type, remaining) {
    this.activeBonus = type ? { type, remaining } : null;
  }

  updateBonusLook() {
    const b = this.activeBonus;
    const blink = b && b.remaining < CONFIG.bonus.warnSeconds && Math.floor(this.time * 8) % 2 === 0;
    this.shieldBubble.visible = !!b && b.type === 'shield' && !blink;
    if (this.shieldBubble.visible) {
      this.shieldBubble.rotation.y = this.time * 0.8;
      this.shieldBubble.scale.setScalar(1 + Math.sin(this.time * 6) * 0.03);
    }
    this.skateBoard.visible = !!b && b.type === 'skate' && !blink;
    this.magnetIcon.visible = !!b && b.type === 'magnet' && !blink;
    if (this.magnetIcon.visible) {
      this.magnetIcon.rotation.y = this.time * 3;
      this.magnetIcon.position.y = 2.35 + Math.sin(this.time * 5) * 0.08;
    }
  }

  // קונפטי מעט לפני הדמות, שנע קדימה יחד איתה, כדי שיישאר בתמונה
  burstConfetti(d, speed) {
    const ahead = CONFIG.fx.confettiAheadMeters;
    this.confetti.burst(0, this.heightAt(d + ahead) + 3.2, -(d + ahead), -speed);
  }
}
