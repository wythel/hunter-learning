import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  LOG_KEY, emptyLog, loadLog, recordSession, clearLog, weakWords, pickBook, normalizeWord,
} from '../utils/readingLog';

const session = (over = {}) => ({
  bookId: 'b1', level: 3, date: '2026-12-11',
  accuracy: 0.95, comp: 4, compMax: 4, passed: true, errors: [],
  ...over,
});

const book = (id, number, lines) => ({ id, number, level: 3, pages: [{ lines, emoji: '📖' }], questions: [] });

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('normalizeWord', () => {
  it('strips surrounding punctuation and lower-cases', () => {
    expect(normalizeWord('“Woof!”')).toBe('woof');
    expect(normalizeWord("Pip's")).toBe("pip's");
    expect(normalizeWord('Pip’s')).toBe("pip's");
    expect(normalizeWord('here,')).toBe('here');
    expect(normalizeWord('—')).toBeNull();
  });
});

describe('loadLog', () => {
  it('returns an empty log when nothing is stored', () => {
    expect(loadLog()).toEqual(emptyLog());
  });

  it('returns an empty log for corrupted or wrongly shaped data', () => {
    localStorage.setItem(LOG_KEY, '{not json');
    expect(loadLog()).toEqual(emptyLog());
    localStorage.setItem(LOG_KEY, JSON.stringify({ words: 5 }));
    expect(loadLog()).toEqual(emptyLog());
    localStorage.setItem(LOG_KEY, JSON.stringify({ words: {}, sessions: 'x' }));
    expect(loadLog()).toEqual(emptyLog());
  });

  it('drops malformed sessions and word entries instead of crashing later', () => {
    localStorage.setItem(LOG_KEY, JSON.stringify({
      words: { cat: null, dog: { misses: '1', lastDate: '2026-12-01' }, sun: { misses: 2, lastDate: '2026-12-02' } },
      sessions: [null, 'x', { accuracy: 0.9 }, { bookId: 'b1', date: '2026-12-02', accuracy: 0.95, comp: 3, compMax: 4, passed: true }],
    }));
    const log = loadLog();
    expect(Object.keys(log.words)).toEqual(['sun']);
    expect(log.sessions.map(s => s.bookId)).toEqual(['b1']);
    expect(() => pickBook([{ id: 'b1', number: 1 }], log)).not.toThrow();
    expect(weakWords(log).map(w => w.word)).toEqual(['sun']);
  });

  it('returns an empty log when storage throws on read', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied'); });
    expect(loadLog()).toEqual(emptyLog());
  });
});

describe('recordSession', () => {
  it('counts one miss per occurrence, case-insensitively, and persists', () => {
    const log = recordSession(session({ errors: ['Said', 'said', 'Pip'] }));
    expect(log.words.said.misses).toBe(2);
    expect(log.words.pip.misses).toBe(1);
    expect(log.words.said.lastDate).toBe('2026-12-11');
    expect(log.sessions).toHaveLength(1);
    const again = loadLog();
    expect(again.words.said.misses).toBe(2);
    expect(again.sessions).toHaveLength(1);
  });

  it('fills in today when the session has no date', () => {
    const log = recordSession(session({ date: undefined }));
    expect(log.sessions[0].date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('does not throw when storage is full and returns the in-memory log', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    let log;
    expect(() => { log = recordSession(session({ errors: ['see'] })); }).not.toThrow();
    expect(log.words.see.misses).toBe(1);
    expect(log.sessions).toHaveLength(1);
  });
});

describe('clearLog', () => {
  it('removes everything', () => {
    recordSession(session({ errors: ['see'] }));
    clearLog();
    expect(loadLog()).toEqual(emptyLog());
  });
});

describe('weakWords', () => {
  it('sorts by misses desc, then most recent, then alphabetically', () => {
    const log = {
      words: {
        the:  { misses: 1, lastDate: '2026-12-01' },
        said: { misses: 3, lastDate: '2026-12-01' },
        look: { misses: 1, lastDate: '2026-12-10' },
        come: { misses: 1, lastDate: '2026-12-10' },
      },
      sessions: [],
    };
    expect(weakWords(log).map(w => w.word)).toEqual(['said', 'come', 'look', 'the']);
    expect(weakWords(log, 2)).toEqual([
      { word: 'said', misses: 3, lastDate: '2026-12-01' },
      { word: 'come', misses: 1, lastDate: '2026-12-10' },
    ]);
  });
});

describe('pickBook', () => {
  const books = [book('b2', 2, ['Mia can see.']), book('b1', 1, ['Ben said hi.'])];

  it('picks the lowest-numbered unread book first', () => {
    expect(pickBook(books, emptyLog()).id).toBe('b1');
  });

  it('prefers an unread book over a failed one', () => {
    const log = recordSession(session({ bookId: 'b1', passed: false }));
    expect(pickBook(books, log).id).toBe('b2');
  });

  it('prefers a never-passed book over a passed one', () => {
    recordSession(session({ bookId: 'b1', passed: false }));
    const log = recordSession(session({ bookId: 'b2', passed: true }));
    expect(pickBook(books, log).id).toBe('b1');
  });

  it('among passed books, prefers the one with the most weak-word occurrences', () => {
    recordSession(session({ bookId: 'b1', passed: true }));
    const log = recordSession(session({ bookId: 'b2', passed: true, errors: ['see'] }));
    expect(pickBook(books, log).id).toBe('b2');
  });

  it('returns undefined for an empty list', () => {
    expect(pickBook([], emptyLog())).toBeUndefined();
  });
});

describe('pickBook — non-fiction pages', () => {
  it('skips pages with no lines and counts weak words in headings and captions', () => {
    const nf = (id, number, caption) => ({
      id, number, level: 5, questions: [],
      pages: [{ contents: true }, { heading: 'Frogs', lines: ['A frog.'], caption, emoji: '🐸' }, { glossary: [] }],
    });
    const log = { sessions: [
      { bookId: 'n1', passed: true }, { bookId: 'n2', passed: true },
    ], words: { tadpole: { misses: 2 } } };
    expect(pickBook([nf('n1', 1, 'A pond.'), nf('n2', 2, 'A tadpole.')], log).id).toBe('n2');
  });
});

