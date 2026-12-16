import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useSound } from '../../hooks/useSound';
import { useSpeech } from '../../hooks/useSpeech';
import { shuffle, delay } from '../../utils/math';
import { recordSession } from '../../utils/readingLog';
import { toTokens, wordCount, readLines } from './books';
import { readingAccuracy, pmBand, isPass, readingStars } from './scoring';

// 閱讀小書的狀態機：reading（他大聲讀、家長點錯字）→ quiz（理解題）→ result。
//
// 點字＝念出那個字＋標成錯字（PM running record：被告知的字算錯）；再點一次取消。
// 理解題：第一次答對 1 分；答錯要先「回去找找看」再答，答對 0.5 分；再錯 0 分、公布答案。

const LANG = 'en-US';
const CORRECT_MS = 900;
const REVEAL_MS = 1500;

const pageRange = (pages) => {
  const lo = Math.min(...pages);
  const hi = Math.max(...pages);
  return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
};

export const lookbackPages = (q) => (q.type === 'order' ? pageRange(q.pages) : [...q.pages]);

// 排序題的縮圖不能一開始就排好（3 張有 1/6 機率），否則等於送答案
function shuffleOrder(pages) {
  if (pages.length < 2) return [...pages];
  let out;
  do { out = shuffle(pages); } while (out.every((p, i) => p === pages[i]));
  return out;
}

export function prepQuestion(q) {
  return {
    options: q.type === 'choice' ? shuffle(q.options) : [],
    orderChoices: q.type === 'order' ? shuffleOrder(q.pages) : [],
  };
}

export function useGame({ book }) {
  const sound = useSound();
  const speak = useSpeech();

  // 每頁要讀的行（知識書含小標題與圖說）；目錄頁、詞彙頁是 []
  const pageTokens = useMemo(() => book.pages.map(p => readLines(p).map(toTokens)), [book]);
  const totalWords = useMemo(() => wordCount(book), [book]);
  const pageCount = book.pages.length;
  const qCount = book.questions.length;

  const [phase, setPhase] = useState('reading');
  const [pageIdx, setPageIdx] = useState(0);
  const [marked, setMarked] = useState(() => new Set());

  const [qIdx, setQIdx] = useState(0);
  const [prepped, setPrepped] = useState(() => prepQuestion(book.questions[0]));
  const [orderPicked, setOrderPicked] = useState([]);
  const [attempt, setAttempt] = useState(1);
  const [feedback, setFeedback] = useState(null);   // null | 'correct' | 'wrong' | 'reveal'
  const [lookback, setLookback] = useState(null);
  const [chosen, setChosen] = useState(null);      // 選擇題被採計的那個選項（給畫面標色）
  const [summary, setSummary] = useState(null);

  const locked = useRef(false);
  const pickedRef = useRef([]);        // 連點時 state 還沒更新，用 ref 記已選的頁
  const points = useRef(0);
  const recorded = useRef(false);

  const question = book.questions[qIdx];

  // ── reading ────────────────────────────────────────────────
  const nextPage = useCallback(() => setPageIdx(i => Math.min(i + 1, pageCount - 1)), [pageCount]);
  const prevPage = useCallback(() => setPageIdx(i => Math.max(i - 1, 0)), []);
  // 目錄、詞彙頁的「跳到第 n 頁」（n 從 1 起算，和書上印的頁碼一樣）
  const goToPage = useCallback((n) => {
    if (n >= 1 && n <= pageCount) setPageIdx(n - 1);
  }, [pageCount]);

  const tapWord = useCallback((key, word) => {
    setMarked(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
    if (!marked.has(key)) speak(word, LANG, 0.8);
  }, [marked, speak]);

  const say = useCallback((text) => speak(text, LANG, 0.85), [speak]);

  const startQuiz = useCallback(() => {
    if (pageIdx !== pageCount - 1) return;
    setPhase('quiz');
  }, [pageIdx, pageCount]);

  // 每進一題念一次題目
  useEffect(() => {
    if (phase === 'quiz') say(question.prompt);
  }, [phase, qIdx]); // eslint-disable-line react-hooks/exhaustive-deps

  const speakPrompt = useCallback(() => say(question.prompt), [say, question]);

  // ── quiz ───────────────────────────────────────────────────
  const finish = useCallback(() => {
    const errors = [];
    pageTokens.forEach((lines, p) => lines.forEach((tokens, l) => tokens.forEach((t, i) => {
      if (t.word && marked.has(`${p}-${l}-${i}`)) errors.push(t.word);
    })));
    const accuracy = readingAccuracy(totalWords, errors.length);
    const comp = points.current;
    const passed = isPass(accuracy, comp, qCount);
    const s = {
      accuracy, band: pmBand(accuracy), comp, compMax: qCount, passed,
      stars: readingStars(accuracy, comp, qCount), errors,
    };
    if (!recorded.current) {
      recorded.current = true;
      recordSession({ bookId: book.id, level: book.level, accuracy, comp, compMax: qCount, passed, errors });
    }
    setSummary(s);
    setPhase('result');
  }, [pageTokens, marked, totalWords, qCount, book]);

  const advance = useCallback(() => {
    const next = qIdx + 1;
    if (next >= qCount) {
      finish();
      return;
    }
    setQIdx(next);
    setPrepped(prepQuestion(book.questions[next]));
    pickedRef.current = [];
    setOrderPicked([]);
    setAttempt(1);
    setFeedback(null);
    setLookback(null);
    setChosen(null);
    locked.current = false;
  }, [qIdx, qCount, finish, book]);

  const judge = useCallback(async (correct) => {
    locked.current = true;
    if (correct) {
      points.current += attempt === 1 ? 1 : 0.5;
      sound.correct();
      setFeedback('correct');
      await delay(CORRECT_MS);
      advance();
    } else if (attempt === 1) {
      sound.wrong();
      setFeedback('wrong');          // 等他按「回去找找看」
    } else {
      sound.wrong();
      setFeedback('reveal');
      await delay(REVEAL_MS);
      advance();
    }
  }, [attempt, sound, advance]);

  const answerChoice = useCallback(async (optionId) => {
    if (phase !== 'quiz' || locked.current || question.type !== 'choice') return;
    setChosen(optionId);
    await judge(optionId === question.answer);
  }, [phase, question, judge]);

  const pickOrder = useCallback(async (page) => {
    if (phase !== 'quiz' || locked.current || question.type !== 'order') return;
    if (pickedRef.current.includes(page)) return;
    const picked = [...pickedRef.current, page];
    pickedRef.current = picked;
    setOrderPicked(picked);
    if (picked.length < question.pages.length) return;
    await judge(picked.every((p, i) => p === question.pages[i]));
  }, [phase, question, judge]);

  const openLookback = useCallback(() => {
    if (feedback !== 'wrong') return;
    setLookback(lookbackPages(question));
  }, [feedback, question]);

  const closeLookback = useCallback(() => {
    if (lookback === null) return;
    setLookback(null);
    setFeedback(null);
    setAttempt(2);
    setChosen(null);
    pickedRef.current = [];
    setOrderPicked([]);
    locked.current = false;
  }, [lookback]);

  return {
    phase,
    // reading
    pageIdx, pageCount, pageTokens, marked, nextPage, prevPage, goToPage, tapWord, startQuiz, say,
    // quiz
    qIdx, qCount, question, options: prepped.options, orderChoices: prepped.orderChoices,
    orderPicked, attempt, feedback, lookback, chosen,
    answerChoice, pickOrder, openLookback, closeLookback, speakPrompt,
    // result
    summary,
  };
}
