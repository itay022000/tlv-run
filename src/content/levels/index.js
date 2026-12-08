// רשימת השלבים. הוספת שלב = קובץ חדש בתיקייה הזו + שורה כאן.
import { harbor } from './harbor.js';

export const LEVELS = [harbor];
export const levelById = (id) => LEVELS.find((l) => l.id === id);
