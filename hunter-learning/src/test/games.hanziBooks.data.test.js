import { describe, it, expect } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { LEVELS, knownChars, hanziOf, clausesOf } from '../games/hanzi-books/data';

const publicFile = (level, n) => resolve(process.cwd(), `public/hanzi/${level.id}/p${n}.webp`);

describe('hanzi-books data', () => {
  it('teaches 20 different characters, 4 per level', () => {
    const all = LEVELS.flatMap(l => l.chars.map(c => c.char));
    expect(LEVELS.map(l => l.chars.length)).toEqual([4, 4, 4, 4, 4]);
    expect(new Set(all).size).toBe(20);
  });

  it.each(LEVELS)('$title only uses characters taught so far', (level) => {
    const known = new Set(knownChars(level.id));
    const used = [level.title, ...level.pages.map(p => p.text)].flatMap(hanziOf);
    expect(used.filter(c => !known.has(c))).toEqual([]);
  });

  it.each(LEVELS)('$title shows every new character at least twice', (level) => {
    const body = level.pages.flatMap(p => hanziOf(p.text));
    for (const { char, say } of level.chars) {
      expect(body.filter(c => c === char).length).toBeGreaterThanOrEqual(2);
      expect(say).toContain(char);
    }
  });

  it.each(LEVELS)('$title has enough short sentences for the ordering round', (level) => {
    const clauses = clausesOf(level);
    expect(clauses.length).toBeGreaterThanOrEqual(3);
    for (const c of clauses) expect(hanziOf(c).join('')).toBe(c);
  });

  it.each(LEVELS.filter(l => l.art))('$title has every illustration, 60KB or less', (level) => {
    for (let n = 0; n <= level.pages.length; n += 1) {
      const file = publicFile(level, n);
      expect(existsSync(file), file).toBe(true);
      expect(statSync(file).size).toBeLessThanOrEqual(60 * 1024);
    }
  });
});
