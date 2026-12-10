// רשימת השלבים. הוספת שלב = קובץ חדש בתיקייה הזו + שורה כאן.
import { harbor } from './harbor.js';
import { promenade } from './promenade.js';

export const LEVELS = [harbor, promenade];
export const levelById = (id) => LEVELS.find((l) => l.id === id);
