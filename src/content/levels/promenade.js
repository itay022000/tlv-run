// שלב 2: הטיילת. הגדרת השלב כנתונים: שם, מכשולים, פריט, תפאורה וצבעים.
// המספרים (מרווחים, מהירויות האנשים, האתגר וכו') נמצאים ב-config.js תחת levels.promenade.
import { promenadeObstacles, pickCrowd, planCorridor } from '../obstacles/promenade.js';
import {
  PROMENADE_COLORS, buildPromenadeChunk, buildPromenadeSea, buildPromenadeSky, buildJaffaSkyline, buildPopsicle,
} from '../../art/promenade.js';
import { buildCheckpoint, buildFinish } from '../../art/harbor.js';
import { swimRing } from '../obstacles/rolling.js';

export const promenade = {
  id: 'promenade',
  steps: 'sand', // צליל הצעדים (סוג הקרקע, src/audio/Audio.js)
  number: 2,
  name: 'הטיילת',
  item: { name: 'ארטיק קרח', plural: 'ארטיקים' },
  // האימון של הדמות של השלב (מכפתור "אימון" במפה): הכותרת, שמות המכשולים בבועות, הפריט והמכשול המתגלגל
  practice: { title: 'אימון בטיילת', lane: 'רץ ממול', jump: 'ערימות חול', slide: 'מתקן כושר', trail: 'ארטיקים! ככל שאוספים יותר מהם בשלב, מקבלים יותר כוכבים', rolling: swimRing },
  obstacles: promenadeObstacles,
  // מי הולך ממול: בהתחלה רצי בוקר וזוגות, בהמשך גם תיירים. שני נתיבים = משפחה
  pickBlock: pickCrowd,
  // אתגר הדקה ה-90: מסדרון המטקות. בלי עומס אנשים, רק כדורים, ובסוף האלוף בספידו
  challenge: {
    name: 'מסדרון המטקות',
    plan: planCorridor,
  },
  colors: PROMENADE_COLORS,
  scenery: {
    chunkLength: 45,
    chunkVariants: 4,
    buildChunk: buildPromenadeChunk,
    buildSea: buildPromenadeSea,
    buildSky: buildPromenadeSky,
    buildSkyline: buildJaffaSkyline,
    // יפו באופק מתקרבת לאורך השלב: מרחק בהתחלה ובסוף, ומעט ימינה (החוף מתעקל מערבה)
    skylineDistance: [330, 150],
    skylineX: 18,
  },
  buildItem: buildPopsicle,
  itemWobble: 0.6, // הארטיק שטוח: מתנדנד מול המצלמה במקום להסתובב
  buildCheckpoint,
  buildFinish,
};
