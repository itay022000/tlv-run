// שלב 1: הנמל. הגדרת השלב כנתונים: שם, מכשולים, פריט, תפאורה וצבעים.
// המספרים (מרווחים, משך מעידה וכו') נמצאים ב-config.js תחת levels.harbor.
import { harborObstacles } from '../obstacles/harbor.js';
import {
  HARBOR_COLORS, buildHarborChunk, buildSea, buildSky, buildSkyline,
  buildIceCream, buildCheckpoint, buildFinish,
} from '../../art/harbor.js';

export const harbor = {
  id: 'harbor',
  number: 1,
  name: 'הנמל',
  item: { name: 'גלידה', plural: 'גלידות' },
  obstacles: harborObstacles,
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
