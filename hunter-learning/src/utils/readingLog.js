// 閱讀小書（reading-quiz）的跨次紀錄：讀錯的字＋每次讀完的成績。
// 全站第一個用 localStorage 的功能。iPad Safari 無痕模式寫入會丟例外、舊版資料可能壞掉，
// 所以每個 storage 呼叫都包 try/catch，讀到怪資料一律當成空紀錄——紀錄壞掉不能讓遊戲白掉。

export const LOG_KEY = 'hunter.reading.v1';

export function emptyLog() {
  return { words: {}, sessions: [] };
}

// “Woof!” → woof、Pip's → pip's。彎引號 ’ 先換成直的，字中間的撇號保留。
export function normalizeWord(s) {
  const w = String(s ?? '')
    .replace(/[‘’]/g, "'")
    .replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, '')
    .replace(/^'+|'+$/g, '')
    .toLowerCase();
  return w || null;
}

export function today() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function loadLog() {
  try {
    const raw = localStorage.getItem(LOG_KEY);
    if (!raw) return emptyLog();
    const data = JSON.parse(raw);
    if (!isPlainObject(data) || !isPlainObject(data.words) || !Array.isArray(data.sessions)) {
      return emptyLog();
    }
    // 逐筆過濾：手改過或未來改格式的紀錄，壞掉的那幾筆丟掉就好，不能讓頁面白掉
    const words = {};
    for (const [w, v] of Object.entries(data.words)) {
      if (isPlainObject(v) && Number.isFinite(v.misses)) words[w] = v;
    }
    const sessions = data.sessions.filter(s => isPlainObject(s) && typeof s.bookId === 'string');
    return { words, sessions };
  } catch {
    return emptyLog();
  }
}

function saveLog(log) {
  try {
    localStorage.setItem(LOG_KEY, JSON.stringify(log));
  } catch {
    /* 存不進去（無痕模式／容量滿）：這次的紀錄只留在記憶體裡 */
  }
}

export function recordSession(session) {
  const prev = loadLog();
  const date = session.date || today();
  const words = { ...prev.words };
  for (const e of session.errors || []) {
    const w = normalizeWord(e);
    if (!w) continue;
    const old = words[w] || { misses: 0, lastDate: date };
    words[w] = { misses: old.misses + 1, lastDate: date };
  }
  const log = { words, sessions: [...prev.sessions, { ...session, date }] };
  saveLog(log);
  return log;
}

export function clearLog() {
  try {
    localStorage.removeItem(LOG_KEY);
  } catch {
    /* 略過 */
  }
}

export function weakWords(log, limit = 20) {
  return Object.entries(log.words)
    .map(([word, v]) => ({ word, misses: v.misses, lastDate: v.lastDate }))
    .sort((a, b) =>
      b.misses - a.misses ||
      String(b.lastDate).localeCompare(String(a.lastDate)) ||
      a.word.localeCompare(b.word))
    .slice(0, limit);
}

function weakOccurrences(book, words) {
  let n = 0;
  // 知識書的頁可能沒有 lines（目錄頁、詞彙頁），小標題和圖說也是要讀的字
  for (const line of book.pages.flatMap(p => [p.heading, ...(p.lines || []), p.caption].filter(Boolean))) {
    for (const chunk of line.split(/\s+/)) {
      const w = normalizeWord(chunk);
      if (w && words[w]) n += 1;
    }
  }
  return n;
}

// 挑下一本：沒讀過的 → 讀過但沒過關的 → 含最多弱點字的 → 編號小的。
export function pickBook(books, log) {
  const read = new Set(log.sessions.map(s => s.bookId));
  const passed = new Set(log.sessions.filter(s => s.passed).map(s => s.bookId));
  const rank = (b) => (!read.has(b.id) ? 0 : !passed.has(b.id) ? 1 : 2);
  return [...books].sort((a, b) =>
    rank(a) - rank(b) ||
    weakOccurrences(b, log.words) - weakOccurrences(a, log.words) ||
    a.number - b.number)[0];
}
