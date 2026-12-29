import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  RECENT_KEY, playedGamePath, loadRecent, recordPlayed, sortByRecent,
} from '../utils/recentGames';

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('playedGamePath', () => {
  it('counts a /play route as playing that game', () => {
    expect(playedGamePath('/math-mole/play')).toBe('/math-mole');
  });

  it('counts polar-day itself, which has no settings page', () => {
    expect(playedGamePath('/polar-day')).toBe('/polar-day');
  });

  it('ignores the lobby, settings pages and the reading log', () => {
    expect(playedGamePath('/')).toBeNull();
    expect(playedGamePath('/math-mole')).toBeNull();
    expect(playedGamePath('/reading-quiz/log')).toBeNull();
  });
});

describe('recordPlayed / loadRecent', () => {
  it('puts the latest game first without duplicates', () => {
    recordPlayed('/a');
    recordPlayed('/b');
    recordPlayed('/a');
    expect(loadRecent()).toEqual(['/a', '/b']);
  });

  it('treats broken or oddly shaped data as empty', () => {
    localStorage.setItem(RECENT_KEY, '{oops');
    expect(loadRecent()).toEqual([]);
    localStorage.setItem(RECENT_KEY, '{"a":1}');
    expect(loadRecent()).toEqual([]);
    localStorage.setItem(RECENT_KEY, '["/a", 3, null]');
    expect(loadRecent()).toEqual(['/a']);
  });

  it('does not throw when storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('no'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('no'); });
    expect(() => recordPlayed('/a')).not.toThrow();
    expect(loadRecent()).toEqual([]);
  });
});

describe('sortByRecent', () => {
  const games = ['/a', '/b', '/c', '/d'].map(path => ({ path }));
  const paths = (list) => list.map(g => g.path);

  it('moves played games up and keeps the rest in the original order', () => {
    expect(paths(sortByRecent(games, ['/d', '/b']))).toEqual(['/d', '/b', '/a', '/c']);
  });

  it('keeps the original order with no history and ignores unknown paths', () => {
    expect(paths(sortByRecent(games, []))).toEqual(['/a', '/b', '/c', '/d']);
    expect(paths(sortByRecent(games, ['/gone', '/c']))).toEqual(['/c', '/a', '/b', '/d']);
  });
});
