// רשימת השלבים. הוספת שלב = קובץ חדש בתיקייה הזו + שורה כאן.
import { harbor } from './harbor.js';
import { promenade } from './promenade.js';
import { rothschild } from './rothschild.js';
import { jaffa } from './jaffa.js';
import { carmel } from './carmel.js';
import { dizengoff } from './dizengoff.js';
import { florentin } from './florentin.js';

export const LEVELS = [harbor, promenade, rothschild, jaffa, carmel, dizengoff, florentin];
export const levelById = (id) => LEVELS.find((l) => l.id === id);
