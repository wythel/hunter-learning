// 大廳「最近玩過的排最前面」用的紀錄：只存遊戲路徑，最新的在最前面。
// 和 readingLog 一樣，存取都包 try/catch——存不了或資料壞掉就退回預設排列。

export const RECENT_KEY = 'hunter.recent.v1';

// 沒有設定頁、一進去就是遊戲的路由
const NO_SETTINGS = ['/polar-day'];

// 這個網址算不算「正在玩某個遊戲」；只看設定頁不算
export function playedGamePath(pathname) {
  if (NO_SETTINGS.includes(pathname)) return pathname;
  return pathname.endsWith('/play') ? pathname.slice(0, -'/play'.length) : null;
}

export function loadRecent() {
  try {
    const data = JSON.parse(localStorage.getItem(RECENT_KEY));
    return Array.isArray(data) ? data.filter(p => typeof p === 'string') : [];
  } catch {
    return [];
  }
}

export function recordPlayed(path) {
  const next = [path, ...loadRecent().filter(p => p !== path)];
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* 存不進去（無痕模式／容量滿）：大廳維持原本的排列 */
  }
}

// 玩過的依最近順序排前面，沒玩過的維持原本順序
export function sortByRecent(games, recent) {
  const played = recent.map(p => games.find(g => g.path === p)).filter(Boolean);
  return [...played, ...games.filter(g => !played.includes(g))];
}
