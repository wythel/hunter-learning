import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

vi.mock('../hooks/useSound', () => ({
  useSound: () => ({
    correct: vi.fn(), wrong: vi.fn(), click: vi.fn(), victory: vi.fn(),
    gameOver: vi.fn(), flip: vi.fn(), match: vi.fn(), mismatch: vi.fn(),
  }),
}));

const { speakSpy, recordSpy } = vi.hoisted(() => ({ speakSpy: vi.fn(), recordSpy: vi.fn() }));
vi.mock('../hooks/useSpeech', () => ({ useSpeech: () => speakSpy }));
vi.mock('../utils/readingLog', async () => {
  const actual = await vi.importActual('../utils/readingLog');
  return { ...actual, recordSession: recordSpy };
});
vi.mock('../utils/math', async () => {
  const actual = await vi.importActual('../utils/math');
  return { ...actual, delay: () => Promise.resolve() };
});

import { useGame, prepQuestion } from '../games/reading-quiz/useGame';

// 3 頁、12 個字；兩題：一題選擇、一題排序
const BOOK = {
  id: 'bx', number: 9, level: 3, title: 'Test',
  pages: [
    { lines: ['I can see a cat.'], emoji: '🐱' },
    { lines: ['“Look!”', 'said Ben.'], emoji: '👦' },
    { lines: ['I see a dog.'], emoji: '🐶' },
  ],
  questions: [
    { id: 'q1', type: 'choice', prompt: 'What did I see first?', textOnly: true, pages: [1],
      options: [{ id: 'cat', emoji: '🐱', label: 'a cat' }, { id: 'dog', emoji: '🐶', label: 'a dog' }, { id: 'pig', emoji: '🐷', label: 'a pig' }],
      answer: 'cat' },
    { id: 'q2', type: 'order', prompt: 'What happened first, next, and last?', textOnly: false, pages: [1, 2, 3] },
  ],
};

beforeEach(() => {
  speakSpy.mockClear();
  recordSpy.mockClear();
});

const render = () => renderHook(() => useGame({ book: BOOK }));

async function toQuiz(result) {
  act(() => { result.current.nextPage(); });
  act(() => { result.current.nextPage(); });
  act(() => { result.current.startQuiz(); });
}

async function answerOrder(result, pages) {
  for (const p of pages) act(() => { result.current.pickOrder(p); });
}

describe('useGame (reading-quiz) — reading', () => {
  it('starts on page 0 with nothing marked and nothing spoken', () => {
    const { result } = render();
    expect(result.current.phase).toBe('reading');
    expect(result.current.pageIdx).toBe(0);
    expect(result.current.pageCount).toBe(3);
    expect(result.current.marked.size).toBe(0);
    expect(speakSpy).not.toHaveBeenCalled();
  });

  it('tapping a word speaks and marks it; tapping again un-marks silently', () => {
    const { result } = render();
    act(() => { result.current.tapWord('0-0-1', 'can'); });
    expect(speakSpy).toHaveBeenCalledWith('can', 'en-US', 0.8);
    expect(result.current.marked.has('0-0-1')).toBe(true);
    speakSpy.mockClear();
    act(() => { result.current.tapWord('0-0-1', 'can'); });
    expect(result.current.marked.has('0-0-1')).toBe(false);
    expect(speakSpy).not.toHaveBeenCalled();
  });

  it('startQuiz is ignored before the last page', () => {
    const { result } = render();
    act(() => { result.current.startQuiz(); });
    expect(result.current.phase).toBe('reading');
    act(() => { result.current.prevPage(); });
    expect(result.current.pageIdx).toBe(0);
  });

  it('entering the quiz speaks the first prompt', async () => {
    const { result } = render();
    await toQuiz(result);
    expect(result.current.phase).toBe('quiz');
    expect(result.current.qIdx).toBe(0);
    expect(speakSpy).toHaveBeenCalledWith('What did I see first?', 'en-US', 0.85);
  });
});

describe('useGame (reading-quiz) — quiz', () => {
  it('first-try correct scores 1 and order in story order scores 1', async () => {
    const { result } = render();
    await toQuiz(result);
    await act(async () => { await result.current.answerChoice('cat'); });
    await waitFor(() => expect(result.current.qIdx).toBe(1));
    expect(result.current.orderChoices.slice().sort()).toEqual([1, 2, 3]);
    await act(async () => { await answerOrder(result, [1, 2, 3]); });
    await waitFor(() => expect(result.current.phase).toBe('result'));
    expect(result.current.summary.comp).toBe(2);
    expect(result.current.summary.compMax).toBe(2);
  });

  it('wrong → lookback → correct scores 0.5', async () => {
    const { result } = render();
    await toQuiz(result);
    await act(async () => { await result.current.answerChoice('dog'); });
    expect(result.current.feedback).toBe('wrong');
    // 答錯後要先回去找，不能直接再按
    await act(async () => { await result.current.answerChoice('cat'); });
    expect(result.current.qIdx).toBe(0);
    act(() => { result.current.openLookback(); });
    expect(result.current.lookback).toEqual([1]);
    act(() => { result.current.closeLookback(); });
    expect(result.current.attempt).toBe(2);
    expect(result.current.feedback).toBeNull();
    await act(async () => { await result.current.answerChoice('cat'); });
    await waitFor(() => expect(result.current.qIdx).toBe(1));
    await act(async () => { await answerOrder(result, [1, 2, 3]); });
    await waitFor(() => expect(result.current.phase).toBe('result'));
    expect(result.current.summary.comp).toBe(1.5);
  });

  it('wrong twice scores 0 and moves on', async () => {
    const { result } = render();
    await toQuiz(result);
    await act(async () => { await result.current.answerChoice('dog'); });
    act(() => { result.current.openLookback(); });
    act(() => { result.current.closeLookback(); });
    await act(async () => { await result.current.answerChoice('pig'); });
    await waitFor(() => expect(result.current.qIdx).toBe(1));
    await act(async () => { await answerOrder(result, [1, 2, 3]); });
    await waitFor(() => expect(result.current.phase).toBe('result'));
    expect(result.current.summary.comp).toBe(1);
  });

  it('a double tap on a correct answer scores once and advances once', async () => {
    const { result } = render();
    await toQuiz(result);
    await act(async () => {
      const a = result.current.answerChoice('cat');
      const b = result.current.answerChoice('cat');
      await Promise.all([a, b]);
    });
    await waitFor(() => expect(result.current.qIdx).toBe(1));
    await act(async () => { await answerOrder(result, [1, 2, 3]); });
    await waitFor(() => expect(result.current.phase).toBe('result'));
    expect(result.current.summary.comp).toBe(2);
  });

  it('wrong order on the first try asks to look back over the whole range', async () => {
    const { result } = render();
    await toQuiz(result);
    await act(async () => { await result.current.answerChoice('cat'); });
    await waitFor(() => expect(result.current.qIdx).toBe(1));
    await act(async () => { await answerOrder(result, [2, 1, 3]); });
    expect(result.current.feedback).toBe('wrong');
    act(() => { result.current.openLookback(); });
    expect(result.current.lookback).toEqual([1, 2, 3]);
    act(() => { result.current.closeLookback(); });
    expect(result.current.orderPicked).toEqual([]);
  });
});

describe('useGame (reading-quiz) — result', () => {
  it('counts each marked occurrence and records the session exactly once at the end', async () => {
    const { result } = render();
    act(() => { result.current.tapWord('0-0-3', 'a'); });     // page 1 "a"
    act(() => { result.current.nextPage(); });
    act(() => { result.current.nextPage(); });
    act(() => { result.current.tapWord('2-0-2', 'a'); });     // page 3 "a"
    act(() => { result.current.startQuiz(); });
    expect(recordSpy).not.toHaveBeenCalled();
    await act(async () => { await result.current.answerChoice('cat'); });
    await waitFor(() => expect(result.current.qIdx).toBe(1));
    expect(recordSpy).not.toHaveBeenCalled();
    await act(async () => { await answerOrder(result, [1, 2, 3]); });
    await waitFor(() => expect(result.current.phase).toBe('result'));

    const s = result.current.summary;
    expect(s.errors).toEqual(['a', 'a']);
    expect(s.accuracy).toBe(0.83);           // (12 - 2) / 12
    expect(s.band).toBe('hard');
    expect(s.passed).toBe(false);
    expect(s.stars).toBe(1);
    expect(recordSpy).toHaveBeenCalledTimes(1);
    expect(recordSpy).toHaveBeenCalledWith(expect.objectContaining({
      bookId: 'bx', level: 3, accuracy: 0.83, comp: 2, compMax: 2, passed: false, errors: ['a', 'a'],
    }));
  });

  it('unmounting mid-book records nothing', () => {
    const { result, unmount } = render();
    act(() => { result.current.tapWord('0-0-1', 'can'); });
    unmount();
    expect(recordSpy).not.toHaveBeenCalled();
  });
});

describe('useGame (reading-quiz) — review fixes', () => {
  it('a second tap while locked does not move the chosen option', async () => {
    const { result } = render();
    await toQuiz(result);
    act(() => { result.current.answerChoice('cat'); });
    act(() => { result.current.answerChoice('dog'); });   // 900ms 內又點錯的
    expect(result.current.chosen).toBe('cat');
  });

  it('while waiting for look-back, tapping another option keeps the wrong pick marked', async () => {
    const { result } = render();
    await toQuiz(result);
    await act(async () => { await result.current.answerChoice('dog'); });
    expect(result.current.feedback).toBe('wrong');
    act(() => { result.current.answerChoice('cat'); });
    expect(result.current.chosen).toBe('dog');
  });

  it('closing look-back clears the chosen option', async () => {
    const { result } = render();
    await toQuiz(result);
    await act(async () => { await result.current.answerChoice('dog'); });
    act(() => { result.current.openLookback(); });
    act(() => { result.current.closeLookback(); });
    expect(result.current.chosen).toBe(null);
  });

  it('an order question never starts already in the right order', () => {
    const q = { type: 'order', pages: [4, 10, 14] };
    for (let i = 0; i < 200; i++) {
      expect(prepQuestion(q).orderChoices).not.toEqual([4, 10, 14]);
    }
  });
});

describe('useGame (reading-quiz) — non-fiction pages', () => {
  const NF = {
    id: 'nx', number: 99, level: 5, kind: 'nonfiction', title: 'NF',
    pages: [
      { contents: true, emoji: '📑' },
      { heading: 'Frogs', lines: ['Frogs can jump.'], caption: 'A big frog.', emoji: '🐸' },
      { glossary: [{ word: 'frog', page: 2 }], emoji: '📚' },
    ],
    questions: BOOK.questions.slice(0, 1),
  };
  const renderNF = () => renderHook(() => useGame({ book: NF }));

  it('reads heading, text and caption as lines; contents and glossary have none', () => {
    const { result } = renderNF();
    expect(result.current.pageTokens[0]).toEqual([]);
    expect(result.current.pageTokens[1].map(l => l.map(t => t.word))).toEqual([['frogs'], ['frogs', 'can', 'jump'], ['a', 'big', 'frog']]);
    expect(result.current.pageTokens[2]).toEqual([]);
  });

  it('goToPage jumps to a 1-based page number and ignores pages that do not exist', () => {
    const { result } = renderNF();
    act(() => { result.current.goToPage(3); });
    expect(result.current.pageIdx).toBe(2);
    act(() => { result.current.goToPage(9); });
    expect(result.current.pageIdx).toBe(2);
  });

  it('counts a miss on a caption word', async () => {
    const { result } = renderNF();
    act(() => { result.current.tapWord('1-2-2', 'frog'); });
    act(() => { result.current.goToPage(3); });
    act(() => { result.current.startQuiz(); });
    await act(async () => { await result.current.answerChoice('cat'); });
    await waitFor(() => expect(result.current.phase).toBe('result'));
    expect(result.current.summary.errors).toEqual(['frog']);
    expect(result.current.summary.accuracy).toBeCloseTo(6 / 7);
  });
});

