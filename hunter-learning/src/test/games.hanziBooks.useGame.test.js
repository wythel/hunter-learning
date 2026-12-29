import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const { speak } = vi.hoisted(() => ({ speak: vi.fn() }));
vi.mock('../hooks/useSpeech', () => ({ useSpeech: () => speak }));
vi.mock('../hooks/useSound', () => ({
  useSound: () => ({ correct: vi.fn(), wrong: vi.fn(), click: vi.fn(), victory: vi.fn() }),
}));

import { buildSteps, useGame, WRONG_PAUSE_MS, RIGHT_PAUSE_MS, PAGE_WAIT_MS } from '../games/hanzi-books/useGame';
import { LEVELS } from '../games/hanzi-books/data';
import { loadHanziLog } from '../utils/hanziLog';

const [h1, , , h4] = LEVELS;
const empty = { levels: {}, chars: {} };
const wait = (ms) => act(() => { vi.advanceTimersByTime(ms); });
const start = (level) => renderHook(() => useGame({ level })).result;

function toType(r, type) {
  while (r.current.step.type !== type) {
    const s = r.current.step;
    if (s.type === 'teach') act(() => r.current.finishTeach());
    else if (s.type === 'choose') { act(() => r.current.choose(s.char)); wait(RIGHT_PAUSE_MS); }
    else { solveOrder(r); wait(RIGHT_PAUSE_MS); }
  }
}
function solveOrder(r) {
  const { target, tiles } = r.current.step;
  for (const c of target) {
    const t = tiles.find(x => x.char === c && !r.current.placed.includes(x.id));
    act(() => r.current.place(t.id));
  }
}

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); speak.mockClear(); });
afterEach(() => vi.useRealTimers());

describe('buildSteps', () => {
  const kinds = (steps) => steps.map(s => (s.review ? 'review' : s.type));
  const tail = [...Array(4).fill('teach'), ...Array(8).fill('choose'), ...Array(3).fill('order'), 'read'];

  it('goes teach, choose, order, read; review only once there are old characters', () => {
    expect(kinds(buildSteps(h1, empty))).toEqual(tail);
    expect(kinds(buildSteps(h4, empty))).toEqual([...Array(6).fill('review'), ...tail]);
  });

  it('never shows a character in review before it has been taught', () => {
    const fresh = h4.chars.map(c => c.char);
    for (let n = 0; n < 30; n += 1) {
      const shown = buildSteps(h4, empty).filter(s => s.review).flatMap(s => s.options);
      expect(shown.filter(c => fresh.includes(c))).toEqual([]);
    }
  });

  it('always offers 3 different characters including the answer, never the same question twice in a row', () => {
    for (let n = 0; n < 50; n += 1) {
      const qs = buildSteps(h1, empty).filter(s => s.type === 'choose');
      qs.forEach((q, i) => {
        expect(new Set(q.options).size).toBe(3);
        expect(q.options).toContain(q.char);
        if (i) expect(q.char).not.toBe(qs[i - 1].char);
      });
    }
  });
});

describe('useGame', () => {
  it('a wrong choice is recorded, pauses the game, then disappears', () => {
    const r = start(h1);
    toType(r, 'choose');
    const { char, options } = r.current.step;
    const bad = options.find(c => c !== char);
    const at = r.current.stepIdx;
    act(() => r.current.choose(bad));
    act(() => r.current.choose(char));            // 還在停頓：不算
    wait(WRONG_PAUSE_MS);
    expect(r.current.stepIdx).toBe(at);
    expect(r.current.removed).toEqual([bad]);
    expect(loadHanziLog().chars[char].weak).toBe(1);
    act(() => r.current.choose(char));
    act(() => r.current.choose(char));            // 連點兩下只前進一題
    wait(RIGHT_PAUSE_MS * 3);
    expect(r.current.stepIdx).toBe(at + 1);
    expect(loadHanziLog().chars[char].weak).toBe(1);
  });

  it('accepts either copy of a repeated character', () => {
    let r;
    do { r = start(h4); } while (!r.current.steps.some(s => s.text === '爸爸在家'));
    toType(r, 'order');
    while (r.current.step.text !== '爸爸在家') { solveOrder(r); wait(RIGHT_PAUSE_MS); }
    const copies = r.current.step.tiles.filter(t => t.char === '爸');
    act(() => r.current.place(copies[1].id));
    act(() => r.current.place(copies[0].id));
    expect(r.current.placed).toEqual([copies[1].id, copies[0].id]);
  });

  it('does not read the book aloud; a tapped character is spoken and logged once', () => {
    const r = start(h1);
    toType(r, 'read');
    speak.mockClear();
    wait(PAGE_WAIT_MS);
    expect(speak).not.toHaveBeenCalled();
    const before = loadHanziLog().chars['狗'].weak;
    act(() => r.current.tapChar('0-0', '狗'));
    act(() => r.current.tapChar('0-0', '狗'));
    expect(speak).toHaveBeenCalledTimes(2);
    expect(loadHanziLog().chars['狗'].weak).toBe(before + 1);
  });

  it('pages cannot be skipped by tapping fast, and only finishing the book completes the level', () => {
    const r = start(h1);
    toType(r, 'read');
    act(() => r.current.nextPage());
    expect(r.current.pageIdx).toBe(0);
    for (let i = 0; i < h1.pages.length; i += 1) {
      expect(loadHanziLog().levels.h1).toBeUndefined();
      wait(PAGE_WAIT_MS);
      act(() => { r.current.nextPage(); });
      act(() => { r.current.nextPage(); });
    }
    expect(r.current.phase).toBe('result');
    expect(loadHanziLog().levels.h1).toBeTruthy();
  });
});
