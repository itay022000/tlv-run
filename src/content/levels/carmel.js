// שלב 5: שוק הכרמל. הגדרת השלב כנתונים: שם, מכשולים, פריט, תפאורה וצבעים.
// המספרים (מרווחים, הרוכל, הגשם וכו') נמצאים ב-config.js תחת levels.carmel.
import { carmelObstacles, planRain, buildBroomVendor, animateBroomVendor } from '../obstacles/carmel.js';
import {
  CARMEL_COLORS, buildHawker, animateHawker, buildMarketChunk, buildMagenDavidChunk, buildCarmelGround, buildCarmelSky, buildCarmelSkyline, buildSpiceBag,
} from '../../art/carmel.js';
import { buildCheckpoint, buildFinish } from '../../art/harbor.js';
import { rollingMelon } from '../obstacles/rolling.js';

export const carmel = {
  id: 'carmel',
  steps: 'wet', // צליל הצעדים (סוג הקרקע, src/audio/Audio.js)
  number: 5,
  name: 'שוק הכרמל',
  item: { name: 'שקית תבלינים', plural: 'שקיות תבלינים' },
  // האימון של הדמות של השלב (מכפתור "אימון" במפה): הכותרת, שמות המכשולים בבועות, הפריט והמכשול המתגלגל
  practice: { title: 'אימון בשוק הכרמל', lane: 'רוכל', jump: 'ערימת אבטיחים', slide: 'יריעה תלויה', trail: 'שקיות תבלינים! ככל שאוספים יותר מהן בשלב, מקבלים יותר כוכבים', rolling: rollingMelon },
  obstacles: carmelObstacles,
  // אתגר הדקה ה-90: גשם על היריעות. בסוף, הרוכל עם המטאטא שופך את המים על הרץ (קישוט)
  challenge: {
    name: 'גשם על היריעות',
    plan: planRain,
    buildFinale: buildBroomVendor,
    animateFinale: animateBroomVendor,
    finaleSound: 'broom',
    finaleSplash: true, // המים נשפכים על הרץ בקו הסיום
  },
  colors: CARMEL_COLORS,
  scenery: {
    chunkLength: 45,
    chunkVariants: 4,
    buildChunk: buildMarketChunk,
    // כיכר מגן דוד בתחילת השלב: מקטע פתיחה מיוחד
    buildStartChunk: buildMagenDavidChunk,
    buildSea: buildCarmelGround,
    buildSky: buildCarmelSky,
    buildSkyline: buildCarmelSkyline,
    skylineDistance: 220,
    skylineX: 0,
    // הגשם באתגר: מספר טיפות מוגבל (ביצועים בטלפון), והשמיים מתכהים בהדרגה
    // רוכלים בחזית הדוכנים, משני הצדדים לסירוגין: מנופפים, מושיטים פרי ומכריזים
    crowd: { count: 12, spacing: 6.5, x: 4.75, from: 36, build: buildHawker, animate: animateHawker },
    rain: { drops: 380, fallSpeed: 20, length: 0.7, leadSeconds: 1.5, minK: 0.35, darkFog: '#8E979E', darken: 0.55 },
  },
  buildItem: buildSpiceBag,
  buildCheckpoint,
  buildFinish,
};
