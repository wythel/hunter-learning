import { describe, it, expect } from 'vitest';
import {
  readingAccuracy, pmBand, PM_BAND_LABEL, isPass, readingStars, readingTitle,
} from '../games/reading-quiz/scoring';

describe('reading-quiz scoring', () => {
  it('readingAccuracy rounds to 2 decimals and treats 0 words as perfect', () => {
    expect(readingAccuracy(70, 3)).toBe(0.96);
    expect(readingAccuracy(0, 0)).toBe(1);
  });

  it('pmBand uses the PM thresholds', () => {
    expect(pmBand(0.95)).toBe('easy');
    expect(pmBand(0.9)).toBe('instructional');
    expect(pmBand(0.89)).toBe('hard');
    expect(PM_BAND_LABEL).toEqual({ easy: '太簡單', instructional: '剛好', hard: '太難' });
  });

  it('isPass needs ≥90% accuracy and ≥2/3 comprehension', () => {
    expect(isPass(0.9, 2.5, 4)).toBe(false);
    expect(isPass(0.9, 3, 4)).toBe(true);
    expect(isPass(0.89, 4, 4)).toBe(false);
    expect(isPass(0.9, 2, 3)).toBe(true);
  });

  it('readingStars never goes below 1', () => {
    expect(readingStars(0.95, 4, 4)).toBe(3);
    expect(readingStars(0.92, 3, 4)).toBe(2);
    expect(readingStars(0.5, 0, 4)).toBe(1);
  });

  it('readingTitle is encouraging', () => {
    expect(readingTitle(1)).toBe('再讀一次會更棒！');
    expect(readingTitle(2)).toBe('過關！');
    expect(readingTitle(3)).toBe('完美讀懂！');
  });
});
