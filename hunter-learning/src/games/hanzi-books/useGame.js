import { useCallback, useEffect, useRef, useState } from 'react';
import { shuffle } from '../../utils/math';
import { useSound } from '../../hooks/useSound';
import { useSpeech } from '../../hooks/useSpeech';
import { loadHanziLog, recordHit, recordMiss, completeLevel, reviewChars } from '../../utils/hanziLog';
import { clausesOf, hanziOf, knownChars } from './data';

export const WRONG_PAUSE_MS = 900;     // 答錯停一下：聽完再選，不能連點猜答案
export const RIGHT_PAUSE_MS = 1100;
export const PAGE_WAIT_MS = 1200;      // 每頁至少停這麼久才能翻
const ORDER_COUNT = 3;
const OPTION_COUNT = 3;

const LANG = 'zh-TW';

function chooseStep(char, known, review) {
  const others = shuffle(known.filter(c => c !== char)).slice(0, OPTION_COUNT - 1);
  return { type: 'choose', char, review, options: shuffle([char, ...others]) };
}

function orderStep(text, known) {
  const target = hanziOf(text);
  // 多放一張句子裡沒有的字，最後一張才不會自動變成答案（第 1 關字不夠時就不放）
  const extra = shuffle(known.filter(c => !target.includes(c))).slice(0, 1);
  return { type: 'order', text, target, tiles: shuffle([...target, ...extra]).map((char, id) => ({ id, char })) };
}

export function buildSteps(level, log) {
  const known = knownChars(level.id);
  const fresh = level.chars.map(c => c.char);
  const old = known.filter(c => !fresh.includes(c));   // 複習在學新字之前，選項不能出現還沒教的字
  const first = shuffle(fresh);
  let second = shuffle(fresh);
  // 同一個字不要連著考兩次
  if (second[0] === first[first.length - 1]) second = [...second.slice(1), second[0]];
  return [
    ...reviewChars(log, level.id).map(c => chooseStep(c, old, true)),
    ...level.chars.map(c => ({ type: 'teach', ...c })),
    ...[...first, ...second].map(c => chooseStep(c, known, false)),
    ...shuffle(clausesOf(level)).slice(0, ORDER_COUNT).map(t => orderStep(t, known)),
    { type: 'read' },
  ];
}

// 這一步要唸出來的話；讀書時不主動唸，讓他自己讀
function promptOf(step) {
  if (step.type === 'teach') return `${step.char}，${step.say}`;
  if (step.type === 'choose') return step.char;
  if (step.type === 'order') return step.text;
  return '';
}

export function useGame({ level }) {
  const [steps] = useState(() => buildSteps(level, loadHanziLog()));
  const [stepIdx, setStepIdx] = useState(0);
  const [phase, setPhase] = useState('playing');
  const [removed, setRemoved] = useState([]);     // 找字：已排除的錯誤選項
  const [placed, setPlaced] = useState([]);       // 排句：已放好的字卡 id
  const [wrong, setWrong] = useState(null);       // 剛選錯的（字或字卡 id）
  const [solved, setSolved] = useState(false);
  const [pageIdx, setPageIdx] = useState(0);
  const [pageReady, setPageReady] = useState(false);
  const [marked, setMarked] = useState(() => new Set());
  const locked = useRef(false);
  const timer = useRef(null);
  const sound = useSound();
  const speak = useSpeech();

  const step = steps[stepIdx];
  const prompt = promptOf(step);
  const say = useCallback((text) => speak(text, LANG, 0.8), [speak]);
  const replay = useCallback(() => { if (prompt) say(prompt); }, [say, prompt]);

  useEffect(() => { replay(); }, [stepIdx]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => clearTimeout(timer.current), []);

  const reading = step.type === 'read' && phase === 'playing';
  useEffect(() => {
    if (!reading) return undefined;
    const t = setTimeout(() => setPageReady(true), PAGE_WAIT_MS);
    return () => clearTimeout(t);
  }, [reading, pageIdx]);

  const next = () => {
    setStepIdx(i => i + 1);
    setRemoved([]);
    setPlaced([]);
    setWrong(null);
    setSolved(false);
    locked.current = false;
  };

  const succeed = () => {
    locked.current = true;
    setSolved(true);
    sound.correct();
    timer.current = setTimeout(next, RIGHT_PAUSE_MS);
  };

  const fail = (what, after) => {
    locked.current = true;
    setWrong(what);
    sound.wrong();
    replay();
    timer.current = setTimeout(() => {
      setWrong(null);
      after?.();
      locked.current = false;
    }, WRONG_PAUSE_MS);
  };

  const finishTeach = () => {
    if (step.type === 'teach') next();
  };

  const choose = (char) => {
    if (step.type !== 'choose' || locked.current || removed.includes(char)) return;
    if (char === step.char) {
      if (!removed.length) recordHit(char);
      succeed();
    } else {
      if (!removed.length) recordMiss(step.char);   // 一題最多記一次
      fail(char, () => setRemoved(r => [...r, char]));
    }
  };

  const place = (id) => {
    if (step.type !== 'order' || locked.current || placed.includes(id)) return;
    const tile = step.tiles.find(t => t.id === id);
    // 比字不比 id：「爸爸」兩張一樣的卡，哪一張先放都對
    if (tile.char !== step.target[placed.length]) {
      fail(id);
      return;
    }
    const now = [...placed, id];
    setPlaced(now);
    if (now.length === step.target.length) {
      say(step.text);
      succeed();
    } else {
      sound.click();
    }
  };

  const tapChar = (key, char) => {
    say(char);
    if (marked.has(key)) return;
    recordMiss(char);
    setMarked(m => new Set(m).add(key));
  };

  const turnTo = (i) => {
    setPageReady(false);
    setPageIdx(i);
  };

  const prevPage = () => { if (pageIdx > 0) turnTo(pageIdx - 1); };

  const nextPage = () => {
    if (!reading || !pageReady) return;
    if (pageIdx < level.pages.length - 1) {
      turnTo(pageIdx + 1);
      return;
    }
    completeLevel(level.id);
    sound.victory();
    setPhase('result');
  };

  return {
    steps, step, stepIdx, phase, prompt, removed, placed, wrong, solved,
    pageIdx, pageReady, marked,
    replay, finishTeach, choose, place, tapChar, prevPage, nextPage,
  };
}
