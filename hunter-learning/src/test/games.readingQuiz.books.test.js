import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { BOOKS, BANDS, OFFICIAL_MEDIAN_WORDS, booksForLevel, booksForBand, bandsWithBooks, toTokens, pageImage, wordCount } from '../games/reading-quiz/books';

// vitest 從 hunter-learning/ 執行
const PUBLIC = path.resolve('public/reading');

describe('toTokens', () => {
  it('keeps punctuation in the text but not in the word', () => {
    const t = toTokens('“Come here, Pip!”');
    expect(t.map(x => x.text)).toEqual(['“Come', 'here,', 'Pip!”']);
    expect(t.map(x => x.word)).toEqual(['come', 'here', 'pip']);
  });
});

describe('pageImage', () => {
  it('points at public/reading/<book>/p<n>.webp relative to the base', () => {
    expect(pageImage('b1', 0)).toMatch(/reading\/b1\/p0\.webp$/);
    expect(pageImage('b3', 15)).toMatch(/reading\/b3\/p15\.webp$/);
  });
});

describe('booksForLevel', () => {
  it('returns books of one official level sorted by number, and [] for a level with no books', () => {
    const nums = booksForLevel(5).map(b => b.number);
    expect(nums).toEqual([1, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(booksForLevel(12).map(b => b.number)).toEqual([24, 25, 26]);
    expect(booksForLevel(2)).toEqual([]);
  });
});

describe('PM colour bands', () => {
  it('groups the official levels the way schools do', () => {
    expect(BANDS.map(b => [b.name, b.from, b.to])).toEqual([
      ['Red', 3, 5], ['Yellow', 6, 8], ['Blue', 9, 11], ['Green', 12, 14],
    ]);
  });

  it('puts every book in exactly one band', () => {
    const all = BANDS.flatMap(b => booksForBand(b.id).map(x => x.id));
    expect(all.sort()).toEqual(BOOKS.map(b => b.id).sort());
  });

  it('lists only bands that have books, lowest first', () => {
    expect(bandsWithBooks().map(b => b.id)).toEqual(['red', 'yellow', 'green']);
    expect(booksForBand('red').map(b => b.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(booksForBand('yellow').map(b => b.number)).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]);
    expect(booksForBand('nope')).toEqual([]);
  });
});

// 等級是正式 PM 分級。字數要比較靠近本級的官方中位數、不能比較靠近隔壁級：
// 上下限取「本級中位數和隔壁級中位數的中點」。
// Red（3–5）每本 3–4 題；Yellow 以上 7 題（家長要求書長了題目要多）。
const MEDIANS = OFFICIAL_MEDIAN_WORDS;
const limitsFor = (level) => {
  const m = MEDIANS[level];
  if (!m) return null;
  const below = MEDIANS[level - 1] ?? m - (MEDIANS[level + 1] - m);
  const above = MEDIANS[level + 1] ?? m + (m - MEDIANS[level - 1]);
  return {
    words: [Math.ceil((below + m) / 2), Math.floor((m + above) / 2)],
    questions: level <= 5 ? [3, 4] : [7, 7],
  };
};
const LIMITS = Object.fromEntries(Object.keys(MEDIANS).map(l => [l, limitsFor(Number(l))]));

describe('official PM word ranges', () => {
  it('match the Key to the PMs medians', () => {
    expect(MEDIANS).toEqual({ 3: 60, 4: 75, 5: 90, 6: 113, 7: 127, 8: 141, 9: 167, 10: 180, 11: 188, 12: 212, 13: 222, 14: 235 });
    expect(LIMITS[5].words).toEqual([83, 101]);
    expect(LIMITS[8].words).toEqual([134, 154]);
    expect(LIMITS[12].words).toEqual([200, 217]);
  });
});

describe.each(BOOKS.map(b => [b.id, b]))('book %s', (id, book) => {
  const lim = LIMITS[book.level];

  it('has a level with known limits', () => {
    expect(lim).toBeTruthy();
  });

  it('has 12–16 pages of 1–3 lines and a word count for its level', () => {
    expect(book.pages.length).toBeGreaterThanOrEqual(12);
    expect(book.pages.length).toBeLessThanOrEqual(16);
    for (const p of book.pages) {
      expect(p.lines.length).toBeGreaterThanOrEqual(1);
      expect(p.lines.length).toBeLessThanOrEqual(3);
      expect(p.emoji).toBeTruthy();
    }
    expect(wordCount(book)).toBeGreaterThanOrEqual(lim.words[0]);
    expect(wordCount(book)).toBeLessThanOrEqual(lim.words[1]);
  });

  it('has the right number of valid questions with at least one text-only', () => {
    expect(book.questions.length).toBeGreaterThanOrEqual(lim.questions[0]);
    expect(book.questions.length).toBeLessThanOrEqual(lim.questions[1]);
    expect(book.questions.some(q => q.textOnly)).toBe(true);
    expect(new Set(book.questions.map(q => q.id)).size).toBe(book.questions.length);
    for (const q of book.questions) {
      expect(q.prompt.length).toBeGreaterThan(0);
      for (const p of q.pages) {
        expect(p).toBeGreaterThanOrEqual(1);
        expect(p).toBeLessThanOrEqual(book.pages.length);
      }
      if (q.type === 'choice') {
        expect(q.pages).toHaveLength(1);
        expect(q.options).toHaveLength(3);
        expect(new Set(q.options.map(o => o.id)).size).toBe(3);
        expect(q.options.map(o => o.id)).toContain(q.answer);
        for (const o of q.options) expect(o.emoji && o.label).toBeTruthy();
      } else {
        expect(q.type).toBe('order');
        expect(q.pages).toHaveLength(3);
        expect([...q.pages].sort((a, b) => a - b)).toEqual(q.pages);
        expect(new Set(q.pages).size).toBe(3);
      }
    }
  });

  it('has a cover and one illustration per page under public/reading', () => {
    for (let n = 0; n <= book.pages.length; n++) {
      const file = path.join(PUBLIC, id, `p${n}.webp`);
      expect(fs.existsSync(file), file).toBe(true);
      expect(fs.statSync(file).size).toBeLessThanOrEqual(60 * 1024);
    }
  });
});
