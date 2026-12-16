import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { BOOKS, booksForLevel, toTokens, pageImage, wordCount } from '../games/reading-quiz/books';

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
  it('returns level-3 books sorted by number, and [] for a level with no books', () => {
    const nums = booksForLevel(3).map(b => b.number);
    expect(nums).toEqual([...nums].sort((a, b) => a - b));
    expect(nums).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(booksForLevel(4).map(b => b.number)).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]);
    expect(booksForLevel(5).map(b => b.number)).toEqual([23, 24, 25, 26]);
    expect(booksForLevel(2)).toEqual([]);
  });
});

// PM 4 的書比 PM 3 長、題目也多（家長要求 7 題）；PM 5 再長約一半，題數同 PM 4
const LIMITS = {
  3: { words: [70, 100], questions: [3, 4] },
  4: { words: [100, 150], questions: [7, 7] },
  5: { words: [170, 230], questions: [7, 7] },
};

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
