// שלב 1: הנמל. הגדרת השלב כנתונים: שם, מכשולים, פריט, תפאורה וצבעים.
// המספרים (מרווחים, משך מעידה וכו') נמצאים ב-config.js תחת levels.harbor.
import { harborObstacles } from '../obstacles/harbor.js';
import { planGulls, buildFlock, animateFlock } from '../obstacles/gulls.js';
import {
  HARBOR_COLORS, buildHarborChunk, buildSea, buildSky, buildSkyline,
  buildIceCream, buildCheckpoint, buildFinish, buildCart, buildScoop, CART_WIDTH,
} from '../../art/harbor.js';
import { beachBall } from '../obstacles/beachball.js';

export const harbor = {
  id: 'harbor',
  steps: 'wood', // צליל הצעדים (סוג הקרקע, src/audio/Audio.js)
  number: 1,
  name: 'הנמל',
  item: { name: 'גלידה', plural: 'גלידות' },
  // האימון של הדמות של השלב (מכפתור "אימון" במפה): הכותרת, שמות המכשולים בבועות, הפריט והמכשול המתגלגל
  practice: { title: 'אימון בנמל', lane: 'אופניים', jump: 'קרשים', slide: 'שמשיות', trail: 'גלידות! ככל שאוספים יותר מהן בשלב, מקבלים יותר כוכבים', rolling: beachBall },
  obstacles: harborObstacles,
  // אתגר הדקה ה-90: מתקפת השחפים. העגלה שמתהפכת מסמנת את ההתחלה
  challenge: {
    name: 'מתקפת השחפים',
    plan: planGulls,
    buildProp: buildCart,
    propWidth: CART_WIDTH,
    buildDebris: buildScoop,
    debrisCount: 10,
    buildFlock,
    animateFlock,
    sound: 'cart',
  },
  colors: HARBOR_COLORS,
  scenery: {
    chunkLength: 45,
    chunkVariants: 4,
    buildChunk: buildHarborChunk,
    buildSea,
    buildSky,
    buildSkyline,
    skylineDistance: 300,
  },
  buildItem: buildIceCream,
  buildCheckpoint,
  buildFinish,
};
