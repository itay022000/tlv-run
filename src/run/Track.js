// המסלול: ממיר "מרחק לאורך המסלול + היסט לרוחב + גובה" למיקום בעולם.
// כרגע המסלול ישר (קדימה = כיוון Z שלילי). בעתיד אותה פונקציה תתמוך ברמפות ופיצולים
// (דיזנגוף סנטר), בלי לשנות את שאר המנוע.
import { CONFIG } from '../config.js';

export class Track {
  constructor() {
    this.laneWidth = CONFIG.lanes.width;
    this.laneCount = CONFIG.lanes.count;
  }

  // מיקום X של נתיב: 0 = שמאל, 1 = אמצע, 2 = ימין (צד הים)
  laneX(lane) {
    return (lane - (this.laneCount - 1) / 2) * this.laneWidth;
  }

  // מרחק + היסט + גובה ← וקטור בעולם
  pointAt(distance, lateral, height, out) {
    out.set(lateral, height, -distance);
    return out;
  }

  // סיבוב (yaw) של המסלול בנקודה. ישר = 0
  headingAt() { return 0; }
}
