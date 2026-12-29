// 認字小書的跨次紀錄：過了哪些關、每個字還有多不熟、最後一次練是哪天。
// 不和 readingLog 共用資料：那邊的 normalizeWord 只留英文字母，中文字會全部不見。
import { LEVELS, knownChars } from '../games/hanzi-books/data';
import { today, isPlainObject } from './readingLog';

export const HANZI_KEY = 'hunter.hanzi.v1';

const emptyLog = () => ({ levels: {}, chars: {} });

export function loadHanziLog() {
  try {
    const data = JSON.parse(localStorage.getItem(HANZI_KEY));
    if (!isPlainObject(data)) return emptyLog();
    const log = emptyLog();
    // 逐筆過濾：壞掉的那幾筆丟掉就好
    for (const l of LEVELS) {
      if (typeof data.levels?.[l.id] === 'string') log.levels[l.id] = data.levels[l.id];
    }
    for (const [c, v] of Object.entries(isPlainObject(data.chars) ? data.chars : {})) {
      if (isPlainObject(v) && Number.isFinite(v.weak) && v.weak >= 0 && typeof v.last === 'string') {
        log.chars[c] = { weak: v.weak, last: v.last };
      }
    }
    return log;
  } catch {
    return emptyLog();
  }
}

function save(log) {
  try {
    localStorage.setItem(HANZI_KEY, JSON.stringify(log));
  } catch {
    /* 無痕模式或容量滿：這次不留紀錄，遊戲照玩 */
  }
}

function bump(char, by) {
  const log = loadHanziLog();
  const weak = Math.max(0, (log.chars[char]?.weak ?? 0) + by);
  log.chars[char] = { weak, last: today() };
  save(log);
}

export const recordMiss = (char) => bump(char, 1);
export const recordHit = (char) => bump(char, -1);

export function completeLevel(id) {
  const log = loadHanziLog();
  log.levels[id] = log.levels[id] || today();
  save(log);
}

export function isUnlocked(log, id) {
  const at = LEVELS.findIndex(l => l.id === id);
  return at === 0 || (at > 0 && Boolean(log.levels[LEVELS[at - 1].id]));
}

// 現在該玩的：第一個還沒過的關；全過了就停在最後一關
export const currentLevel = (log) => LEVELS.find(l => !log.levels[l.id]) || LEVELS[LEVELS.length - 1];

export const learnedCount = (log) =>
  LEVELS.filter(l => log.levels[l.id]).reduce((n, l) => n + l.chars.length, 0);

// 這一關開始前要複習的舊字：不熟的優先，再來是最久沒練的
export function reviewChars(log, levelId, limit = 6) {
  const own = new Set(LEVELS.find(l => l.id === levelId).chars.map(c => c.char));
  const info = (c) => log.chars[c] || { weak: 0, last: '' };
  return knownChars(levelId)
    .filter(c => !own.has(c))
    .sort((a, b) => info(b).weak - info(a).weak || info(a).last.localeCompare(info(b).last))
    .slice(0, limit);
}
