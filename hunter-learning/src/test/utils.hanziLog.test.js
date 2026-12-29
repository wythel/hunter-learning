import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  HANZI_KEY, loadHanziLog, recordMiss, recordHit, completeLevel,
  isUnlocked, currentLevel, learnedCount, reviewChars,
} from '../utils/hanziLog';

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('hanziLog', () => {
  it('counts misses up and hits down, never below zero', () => {
    recordMiss('大'); recordMiss('大'); recordHit('大');
    expect(loadHanziLog().chars['大'].weak).toBe(1);
    recordHit('大'); recordHit('大');
    expect(loadHanziLog().chars['大'].weak).toBe(0);
  });

  it('unlocks levels one at a time', () => {
    expect(isUnlocked(loadHanziLog(), 'h1')).toBe(true);
    expect(isUnlocked(loadHanziLog(), 'h2')).toBe(false);
    completeLevel('h1');
    const log = loadHanziLog();
    expect(isUnlocked(log, 'h2')).toBe(true);
    expect(isUnlocked(log, 'nope')).toBe(false);
    expect(currentLevel(log).id).toBe('h2');
    expect(learnedCount(log)).toBe(4);
  });

  it('reviews weak characters first, then the ones practised longest ago, at most 6', () => {
    const log = { levels: {}, chars: {
      我: { weak: 0, last: '2026-12-05' }, 有: { weak: 2, last: '2026-12-09' },
      大: { weak: 0, last: '2026-12-01' }, 狗: { weak: 1, last: '2026-12-09' },
    } };
    expect(reviewChars(log, 'h1')).toEqual([]);
    expect(reviewChars(log, 'h2')).toEqual(['有', '狗', '大', '我']);
    expect(reviewChars(log, 'h5')).toHaveLength(6);
  });

  it('drops broken entries and keeps the good ones', () => {
    localStorage.setItem(HANZI_KEY, JSON.stringify({
      levels: { h1: '2026-12-29', h2: 5, zz: 'x' },
      chars: { 大: { weak: 1, last: '2026-12-29' }, 我: null, 有: { weak: 'x', last: '' } },
    }));
    expect(loadHanziLog()).toEqual({
      levels: { h1: '2026-12-29' }, chars: { 大: { weak: 1, last: '2026-12-29' } },
    });
    for (const bad of ['{', 'null', '[]', '{"levels":null,"chars":[]}']) {
      localStorage.setItem(HANZI_KEY, bad);
      expect(loadHanziLog()).toEqual({ levels: {}, chars: {} });
    }
  });

  it('survives storage that throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    expect(() => { recordMiss('大'); completeLevel('h1'); }).not.toThrow();
    expect(loadHanziLog()).toEqual({ levels: {}, chars: {} });
  });
});
