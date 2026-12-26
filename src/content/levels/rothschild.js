// שלב 3: רוטשילד. הגדרת השלב כנתונים: שם, מכשולים, פריט, תפאורה וצבעים.
// המספרים (מרווחים, מהירויות הרוכבים, האתגר וכו') נמצאים ב-config.js תחת levels.rothschild.
import { rothschildObstacles, pickRider, planDogs, buildChaser, animateChaser } from '../obstacles/rothschild.js';
import {
  ROTHSCHILD_COLORS, buildRothschildChunk, buildRothschildGround, buildRothschildSky, buildCitySkyline, buildHabimaChunk,
  buildCoffeeCup,
} from '../../art/rothschild.js';
import { buildCheckpoint, buildFinish } from '../../art/harbor.js';
import { bikeWheel } from '../obstacles/rolling.js';

export const rothschild = {
  id: 'rothschild',
  steps: 'gravel', // צליל הצעדים (סוג הקרקע, src/audio/Audio.js)
  number: 3,
  name: 'רוטשילד',
  item: { name: 'קפה', plural: 'כוסות קפה' },
  // האימון של הדמות של השלב (מכפתור "אימון" במפה): הכותרת, שמות המכשולים בבועות, הפריט והמכשול המתגלגל
  practice: { title: 'אימון ברוטשילד', lane: 'רוכב אופניים ממול', jump: 'רצועה מתוחה', slide: 'סככה', trail: 'כוסות קפה! ככל שאוספים יותר מהן בשלב, מקבלים יותר כוכבים', rolling: bikeWheel },
  obstacles: rothschildObstacles,
  // מי בא ממול: אופניים וקורקינטים, ובהמשך גם רוכבים ממהרים
  pickBlock: pickRider,
  // אתגר הדקה ה-90: הכלבים משתחררים. בסוף, צ'יוואווה עם סוודר רודף אחרי הרץ עד קו הסיום
  challenge: {
    name: 'הכלבים משתחררים',
    plan: planDogs,
    buildChaser,
    animateChaser,
    chaserSound: 'yip',
  },
  colors: ROTHSCHILD_COLORS,
  scenery: {
    chunkLength: 45,
    chunkVariants: 4,
    buildChunk: buildRothschildChunk,
    buildSea: buildRothschildGround,
    buildSky: buildRothschildSky,
    buildSkyline: buildCitySkyline,
    // גורדי השחקים ומגדל שלום באופק: מתקרבים לאורך השלב (לקראת הדרום)
    skylineDistance: [340, 120],
    skylineX: -4,
    // כיכר הבימה בתחילת השלב: מקטע פתיחה מיוחד
    buildStartChunk: buildHabimaChunk,
  },
  buildItem: buildCoffeeCup,
  buildCheckpoint,
  buildFinish,
};
