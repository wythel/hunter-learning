// PM Benchmark 的判讀：朗讀正確率 ≥95% 太簡單、90–94% 剛好（適合練習）、<90% 太難。
// 過關 = 正確率 ≥90% 而且理解題拿到 2/3 以上。

export const PM_BAND_LABEL = { easy: '太簡單', instructional: '剛好', hard: '太難' };

export function readingAccuracy(totalWords, errorCount) {
  if (totalWords <= 0) return 1;
  const acc = Math.max(0, (totalWords - errorCount) / totalWords);
  return Math.round(acc * 100) / 100;
}

export function pmBand(acc) {
  if (acc >= 0.95) return 'easy';
  if (acc >= 0.9) return 'instructional';
  return 'hard';
}

export function isPass(acc, comp, compMax) {
  // 浮點誤差：3 題拿 2 分要算過（2 >= 3*2/3）
  return acc >= 0.9 && comp + 1e-9 >= (compMax * 2) / 3;
}

// 最少 1 顆星：這是給 6 歲小孩的，讀完一本就值得鼓勵。
export function readingStars(acc, comp, compMax) {
  if (!isPass(acc, comp, compMax)) return 1;
  return comp === compMax ? 3 : 2;
}

const TITLES = { 1: '再讀一次會更棒！', 2: '過關！', 3: '完美讀懂！' };

export function readingTitle(stars) {
  return TITLES[stars] ?? TITLES[1];
}
