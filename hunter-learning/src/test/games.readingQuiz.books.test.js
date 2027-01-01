import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  BOOKS, BANDS, OFFICIAL_MEDIAN_WORDS, booksForLevel, booksForBand, bandsWithBooks, toTokens, pageImage, wordCount,
  readLines, lineKinds, hasPicture, contentsOf, ORDER_PROMPT,
} from '../games/reading-quiz/books';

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
    expect(nums).toEqual([1, 3, 4, 5, 6, 7, 8, 9, 10, 27, 28, 29, 30]);
    expect(booksForLevel(12).map(b => b.number)).toEqual([24, 25, 26, 41, 42, 43, 44]);
    expect(booksForLevel(13).map(b => b.number)).toEqual([23, 45, 46, 47]);
    expect(booksForLevel(14).map(b => b.number)).toEqual([48, 49, 50]);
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
    expect(booksForBand('red').map(b => b.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 27, 28, 29, 30]);
    expect(booksForBand('yellow').map(b => b.number)).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40]);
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
    for (const p of book.pages.filter(hasPicture)) {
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

  it('has a cover and one illustration per picture page under public/reading', () => {
    const numbers = [0, ...book.pages.map((p, i) => (hasPicture(p) ? i + 1 : null)).filter(n => n !== null)];
    for (const n of numbers) {
      const file = path.join(PUBLIC, id, `p${n}.webp`);
      expect(fs.existsSync(file), file).toBe(true);
      expect(fs.statSync(file).size).toBeLessThanOrEqual(60 * 1024);
    }
  });
});

// 知識類書（Book 27–30）：目錄頁 → 有小標題／圖說的內容頁 → Words to Know 詞彙頁
const NONFICTION = BOOKS.filter(b => b.kind === 'nonfiction');

describe('non-fiction helpers', () => {
  const page = { heading: 'Tadpoles', lines: ['A tadpole has a long tail.'], caption: 'Tadpoles swim.', emoji: '🐸' };

  it('reads the heading first and the caption last', () => {
    expect(readLines(page)).toEqual(['Tadpoles', 'A tadpole has a long tail.', 'Tadpoles swim.']);
    expect(lineKinds(page)).toEqual(['heading', 'text', 'caption']);
    expect(readLines({ lines: ['Hi.'] })).toEqual(['Hi.']);
    expect(lineKinds({ lines: ['Hi.'] })).toEqual(['text']);
  });

  it('has nothing to read on the contents and glossary pages, and no picture there', () => {
    expect(readLines({ contents: true })).toEqual([]);
    expect(readLines({ glossary: [] })).toEqual([]);
    expect(hasPicture({ contents: true })).toBe(false);
    expect(hasPicture({ glossary: [] })).toBe(false);
    expect(hasPicture(page)).toBe(true);
  });

  it('counts headings and captions as words', () => {
    expect(wordCount({ pages: [{ contents: true }, page, { glossary: [] }] })).toBe(1 + 6 + 2);
  });
});

describe('non-fiction books', () => {
  it('are Book 27–30 at PM 5 (Red) and Book 31–34 at PM 8 (Yellow)', () => {
    expect(NONFICTION.map(b => [b.number, b.level])).toEqual([
      [27, 5], [28, 5], [29, 5], [30, 5], [31, 8], [32, 8], [33, 8], [34, 8],
    ]);
  });

  describe.each(NONFICTION.map(b => [b.id, b]))('%s', (id, book) => {
    const last = book.pages.length - 1;

    it('opens with a contents page and ends with Words to Know', () => {
      expect(book.pages[0].contents).toBe(true);
      expect(Array.isArray(book.pages[last].glossary)).toBe(true);
      expect(book.pages.slice(1, last).every(hasPicture)).toBe(true);
    });

    it('starts a section on the first content page and has 3–4 sections', () => {
      expect(book.pages[1].heading).toBeTruthy();
      const toc = contentsOf(book);
      expect(toc.length).toBeGreaterThanOrEqual(3);
      expect(toc.length).toBeLessThanOrEqual(4);
      expect(toc[0].page).toBe(2);
      for (const e of toc) expect(book.pages[e.page - 1].heading).toBe(e.heading);
    });

    it('has a few captions', () => {
      expect(book.pages.filter(p => p.caption).length).toBeGreaterThanOrEqual(2);
    });

    it('lists four glossary words, each found on the page it points to', () => {
      const words = book.pages[last].glossary;
      expect(words).toHaveLength(4);
      for (const { word, page } of words) {
        const onPage = readLines(book.pages[page - 1]).flatMap(toTokens).map(t => t.word);
        expect(onPage.some(w => w && w.startsWith(word)), `${word} on page ${page}`).toBe(true);
      }
    });

    it('asks one contents question that points at the contents page', () => {
      const qs = book.questions.filter(q => q.pages.includes(1));
      expect(qs).toHaveLength(1);
      expect(qs[0].textOnly).toBe(true);
      const answer = qs[0].options.find(o => o.id === qs[0].answer).label;
      expect(contentsOf(book).map(e => `page ${e.page}`)).toContain(answer);
    });

    it('never points a question at the glossary page', () => {
      for (const q of book.questions) expect(q.pages).not.toContain(book.pages.length);
    });
  });

  it('asks the bean book its order question as steps', () => {
    const bean = NONFICTION.find(b => b.number === 27);
    const q = bean.questions.find(x => x.type === 'order');
    expect(q.prompt).toBe('What do you do first, next, and last?');
    expect(q.prompt).not.toBe(ORDER_PROMPT);
  });
});

