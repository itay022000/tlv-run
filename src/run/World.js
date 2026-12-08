// העולם התלת-ממדי של ריצה: תפאורה ממוחזרת, מכשולים ופריטים שמופיעים בטווח הראייה (Pooling),
// הדמות, המצלמה, נקודת השמירה וקו הסיום.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { mesh } from '../art/kit.js';
import { buildRunner } from '../art/runner.js';
import { buildBlobShadow } from '../art/harbor.js';
import { createRandom } from '../core/Random.js';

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

    // תאורה: שמש בוקר מהמזרח (משמאל), בלי צללים אמיתיים
    this.scene.add(new THREE.HemisphereLight('#FFFFFF', '#C9A27A', 1.5));
    const sun = new THREE.DirectionalLight('#FFF1DA', 1.6);
    sun.position.set(-6, 10, 4);
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sun = sun;

    this.camera = new THREE.PerspectiveCamera(60, 0.5, 0.1, 600);
    this.camX = 0;
    this.camY = CONFIG.camera.height;

    this.buildScenery();
    this.buildMarkers();
    this.buildRunnerView();

    // מאגרי אובייקטים
    this.pools = new Map(); // key -> [mesh]
    this.geoCache = new Map();
    this.itemGeo = level.buildItem();
    this.itemPool = [];
    this.activeObstacles = [];
    this.activeItems = [];
    this.oi = 0;
    this.ii = 0;
  }

  // ---------- תפאורה ----------
  buildScenery() {
    const sc = this.level.scenery;
    const rnd = createRandom(4242);
    this.chunkGeos = [];
    for (let i = 0; i < sc.chunkVariants; i++) {
      this.chunkGeos.push(sc.buildChunk(sc.chunkLength, i, rnd.next));
    }
    this.chunkLen = sc.chunkLength;
    const needed = Math.ceil((CONFIG.render.fogFar + 30) / sc.chunkLength) + 1;
    this.chunks = [];
    for (let i = 0; i < needed; i++) {
      const m = mesh(this.chunkGeos[0]);
      m.matrixAutoUpdate = false;
      this.scene.add(m);
      this.chunks.push({ mesh: m, index: -1 });
    }

    this.sea = mesh(sc.buildSea());
    this.scene.add(this.sea);
    this.sky = sc.buildSky();
    this.scene.add(this.sky);
    this.skyline = sc.buildSkyline();
    this.scene.add(this.skyline);
  }

  buildMarkers() {
    this.checkpointMesh = mesh(this.level.buildCheckpoint());
    this.checkpointMesh.position.set(0, 0, -this.plan.checkpoint);
    this.scene.add(this.checkpointMesh);
    this.finishMesh = mesh(this.level.buildFinish());
    this.finishMesh.position.set(0, 0, -this.plan.length);
    this.scene.add(this.finishMesh);
  }

  buildRunnerView() {
    this.runnerView = buildRunner();
    this.scene.add(this.runnerView.root);
    this.shadow = buildBlobShadow();
    this.scene.add(this.shadow);
    if (this.debug) {
      this.runnerBox = new THREE.Box3Helper(new THREE.Box3(), 0x00ff66);
      this.scene.add(this.runnerBox);
    }
  }

  // ---------- מכשולים ופריטים ----------
  obstacleKey(o) { return `${o.def.id}:${o.lanes.length}`; }

  takeObstacleMesh(o) {
    const key = this.obstacleKey(o);
    const pool = this.pools.get(key) || [];
    this.pools.set(key, pool);
    let m = pool.pop();
    if (!m) {
      if (!this.geoCache.has(key)) {
        this.geoCache.set(key, o.def.build(o.lanes.length * this.track.laneWidth));
      }
      m = new THREE.Group();
      m.add(mesh(this.geoCache.get(key)));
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

  obstacleCenterX(o) {
    const a = this.track.laneX(o.lanes[0]);
    const b = this.track.laneX(o.lanes[o.lanes.length - 1]);
    return (a + b) / 2;
  }

  // מנקה הכל וממשיך מנקודה מסוימת (חזרה לנקודת שמירה / התחלה מחדש)
  resetFrom(distance) {
    for (const a of this.activeObstacles) this.releaseObstacleMesh(a.mesh);
    for (const a of this.activeItems) this.releaseItemMesh(a.mesh);
    this.activeObstacles = [];
    this.activeItems = [];
    for (const o of this.plan.obstacles) if (o.d > distance) o.hit = false;
    this.oi = this.plan.obstacles.findIndex((o) => o.d > distance - 1);
    if (this.oi < 0) this.oi = this.plan.obstacles.length;
    this.ii = this.plan.items.findIndex((it) => it.d > distance - 1);
    if (this.ii < 0) this.ii = this.plan.items.length;
  }

  spawnAndCull(runnerD, viewFactor) {
    const speed = CONFIG.run.baseSpeed;
    const obsView = speed * CONFIG.view.obstacleSeconds * viewFactor;
    const itemView = speed * CONFIG.view.itemSeconds * viewFactor;
    const obs = this.plan.obstacles;
    while (this.oi < obs.length && obs[this.oi].d - runnerD < obsView) {
      const o = obs[this.oi++];
      if (o.d < runnerD - 5) continue;
      const m = this.takeObstacleMesh(o);
      m.position.set(this.obstacleCenterX(o), 0, -o.d);
      this.activeObstacles.push({ data: o, mesh: m, pop: 0, knock: null });
    }
    const items = this.plan.items;
    while (this.ii < items.length && items[this.ii].d - runnerD < itemView) {
      const it = items[this.ii++];
      if (it.collected || it.d < runnerD - 5) continue;
      const m = this.takeItemMesh();
      m.position.set(this.track.laneX(it.lane), it.h, -it.d);
      this.activeItems.push({ data: it, mesh: m, grab: -1 });
    }
    // מחזור מה שנשאר מאחור
    this.activeObstacles = this.activeObstacles.filter((a) => {
      if (a.data.d < runnerD - 12) { this.releaseObstacleMesh(a.mesh); return false; }
      return true;
    });
    this.activeItems = this.activeItems.filter((a) => {
      if (a.data.d < runnerD - 8 || (a.grab >= 0.25)) { this.releaseItemMesh(a.mesh); return false; }
      return true;
    });
  }

  // ---------- עדכון חזותי בכל פריים ----------
  update(dt, runner, viewFactor) {
    this.time += dt;
    const d = runner.d;
    this.spawnAndCull(d, viewFactor);

    // מקטעי תפאורה
    const k0 = Math.floor((d - 20) / this.chunkLen);
    this.chunks.forEach((c, i) => {
      const k = k0 + i;
      if (c.index !== k) {
        c.index = k;
        c.mesh.geometry = this.chunkGeos[((k % this.chunkGeos.length) + this.chunkGeos.length) % this.chunkGeos.length];
        c.mesh.position.set(0, 0, -k * this.chunkLen);
        c.mesh.updateMatrix();
      }
    });
    this.sea.position.z = -Math.floor(d / 10) * 10;
    this.skyline.position.set(-6, 0, -d - this.level.scenery.skylineDistance);

    // מכשולים: אנימציית הופעה והעפה אחרי פגיעה
    for (const a of this.activeObstacles) {
      if (a.pop < 1) {
        a.pop = Math.min(1, a.pop + dt / CONFIG.view.popInSeconds);
        const t = a.pop;
        const s = t < 1 ? 1 + Math.sin(t * Math.PI) * 0.18 - (1 - t) * 0.9 : 1;
        a.mesh.scale.set(1, Math.max(0.05, s), 1);
      }
      if (a.knock) {
        const k = a.knock;
        k.t += dt;
        k.vy -= 14 * dt;
        a.mesh.position.x += k.vx * dt;
        a.mesh.position.y = Math.max(-2, a.mesh.position.y + k.vy * dt);
        a.mesh.position.z += k.vz * dt;
        a.mesh.rotation.z += k.spin * dt;
        a.mesh.rotation.x += k.spin * 0.4 * dt;
        if (k.t > 1.2) a.mesh.visible = false;
      }
    }
    // פריטים מסתובבים ומקפצים קלות; פריט שנאסף עף למעלה ונעלם
    for (const a of this.activeItems) {
      const m = a.mesh;
      if (a.grab >= 0) {
        a.grab += dt;
        const t = Math.min(1, a.grab / 0.25);
        m.position.set(
          m.position.x + (runner.x - m.position.x) * 0.3,
          m.position.y + dt * 6,
          -runner.d - 0.3
        );
        m.scale.setScalar(1 - t * 0.85);
        m.rotation.y += dt * 20;
      } else {
        m.rotation.y = this.time * 2.6 + a.data.id * 0.7;
        m.position.y = a.data.h + Math.sin(this.time * 4 + a.data.id) * 0.06;
      }
    }

    // הדמות
    const rv = this.runnerView;
    rv.root.position.set(runner.x, runner.y, -d);
    rv.animate({
      speedFactor: runner.speedFactor(),
      airborne: runner.airborne,
      sliding: runner.sliding,
      tripping: runner.tripping,
      vy: runner.vy,
      lean: runner.lean,
    }, dt);
    // הבהוב בזמן מעידה / חסינות
    const flashing = runner.invulnerable;
    rv.root.visible = !flashing || Math.floor(this.time * CONFIG.hit.flashHz * 2) % 2 === 0;
    this.shadow.position.set(runner.x, 0.03, -d);
    this.shadow.scale.setScalar(Math.max(0.45, 1 - runner.y * 0.25));
    if (this.runnerBox) {
      const hw = CONFIG.runner.halfWidth;
      const hd = CONFIG.runner.halfDepth;
      this.runnerBox.box.min.set(runner.x - hw, runner.y, -d - hd);
      this.runnerBox.box.max.set(runner.x + hw, runner.y + runner.height, -d + hd);
    }

    this.updateCamera(dt, runner);
  }

  updateCamera(dt, runner) {
    const C = CONFIG.camera;
    const k = 1 - Math.exp(-C.followSharpness * dt);
    this.camX += (runner.x * C.laneFollow - this.camX) * k;
    const targetY = C.height + runner.y * C.jumpFollow;
    this.camY += (targetY - this.camY) * k;
    const z = -runner.d + C.back;
    this.camera.position.set(this.camX, this.camY, z);
    this.camera.lookAt(this.camX * 0.85, C.lookHeight, -runner.d - C.lookAhead);
    this.sky.position.copy(this.camera.position);
    // השמש זזה עם הדמות כדי שהתאורה תהיה זהה לאורך כל השלב
    this.sun.position.set(-6, 10, -runner.d + 4);
    this.sun.target.position.set(0, 0, -runner.d);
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
}
