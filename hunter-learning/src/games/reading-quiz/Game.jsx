import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import ResultScreen from '../../components/ResultScreen';
import StarField from '../../components/StarField';
import GameLayout from '../../components/GameLayout';
import DexStrip from '../../components/DexStrip';
import { BOOKS, booksForLevel, pageImage, lineKinds, contentsOf } from './books';
import { loadLog, pickBook } from '../../utils/readingLog';
import { PM_BAND_LABEL, readingTitle } from './scoring';
import { useGame } from './useGame';

// lint 設定沒有 jsx-uses-vars，<MotionButton> 會被誤報 unused；先取成大寫變數
const MotionButton = motion.button;

const TEAL = '#12b886';     // 語意色：答對
const MISS = '#ff6b6b';     // 讀錯的字

const navBtn = (primary) => ({
  flex: 1, padding: '14px 0', borderRadius: 16, fontFamily: 'inherit',
  fontSize: 18, fontWeight: 900, cursor: 'pointer',
  border: primary ? 'none' : '2px solid rgba(26,44,61,0.95)',
  background: primary ? 'linear-gradient(135deg, #FFD400 0%, #FFAA00 60%, #FF8C00 100%)' : 'rgba(10,22,38,0.75)',
  color: primary ? '#3A2A00' : '#e6edf3',
});

function Illustration({ src, emoji, small }) {
  const [broken, setBroken] = useState(false);
  const box = {
    width: '100%', aspectRatio: '4 / 3', borderRadius: small ? 10 : 18, overflow: 'hidden',
    background: 'rgba(10,22,38,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center',
  };
  return (
    <div style={box}>
      {broken ? (
        <span data-testid="page-emoji" style={{ fontSize: small ? 36 : 96 }}>{emoji}</span>
      ) : (
        <img data-testid="page-image" src={src} alt="" onError={() => setBroken(true)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      )}
    </div>
  );
}

// 一行可以點的字。marked 為 null 時只念不標（回去找找看用）。
function WordLine({ tokens, pageIdx, l, marked, onTap, size = 32, color = '#e6edf3', weight = 700 }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: size * 0.375, rowGap: 4 }}>
      {tokens.map((t, i) => {
        const key = `${pageIdx}-${l}-${i}`;
        if (!t.word) return <span key={key} style={{ fontSize: size, color }}>{t.text}</span>;
        const miss = marked?.has(key);
        return (
          <button key={key} onClick={() => onTap(key, t.word)} style={{
            background: 'none', border: 'none', padding: '2px 0', cursor: 'pointer',
            fontFamily: 'inherit', fontSize: size, fontWeight: weight, lineHeight: 1.25,
            color: miss ? MISS : color,
            textDecoration: miss ? `underline 3px ${MISS}` : 'none',
            textUnderlineOffset: 6,
          }}>
            {t.text}
          </button>
        );
      })}
    </div>
  );
}

const NF_BLUE = '#7cc4ff';   // 知識書的小標題色：和內文分得出來，又不是語意色（teal＝答對）
const pageNoStyle = {
  alignSelf: 'flex-end', fontSize: 15, fontWeight: 800, color: 'rgba(139,163,190,0.8)',
  minWidth: 28, textAlign: 'center',
};

// 一頁故事：插圖＋每個字都是可以點的按鈕。知識書多了小標題（圖上方）、圖說（圖下方小字）和頁碼。
function StoryPage({ book, pageIdx, lines, marked, onTap }) {
  const page = book.pages[pageIdx];
  const kinds = lineKinds(page);
  const nf = book.kind === 'nonfiction';
  const rows = lines.map((tokens, l) => ({ tokens, l, kind: kinds[l] }));
  const heading = rows.find(r => r.kind === 'heading');
  const caption = rows.find(r => r.kind === 'caption');
  const text = rows.filter(r => r.kind === 'text');
  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: nf ? 10 : 16, alignItems: 'center' }}>
      {heading && (
        <div data-testid="page-heading" style={{ alignSelf: 'stretch', borderBottom: `3px solid ${NF_BLUE}55`, paddingBottom: 4 }}>
          <WordLine tokens={heading.tokens} pageIdx={pageIdx} l={heading.l} marked={marked} onTap={onTap} size={30} color={NF_BLUE} weight={900} />
        </div>
      )}
      <div style={{ width: '100%', maxWidth: 'min(560px, 52dvh)' }}>
        <Illustration key={`${book.id}-${pageIdx}`} src={pageImage(book.id, pageIdx + 1)} emoji={page.emoji} />
      </div>
      {caption && (
        <div data-testid="page-caption" style={{ fontStyle: 'italic' }}>
          <WordLine tokens={caption.tokens} pageIdx={pageIdx} l={caption.l} marked={marked} onTap={onTap} size={20} color="rgba(200,214,229,0.9)" weight={600} />
        </div>
      )}
      {/* 固定三行高：每頁行數不同時，下面的翻頁鍵才不會跳來跳去（家長要快速連按） */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center', justifyContent: 'center', minHeight: nf ? 110 : 132 }}>
        {text.map(r => <WordLine key={r.l} tokens={r.tokens} pageIdx={pageIdx} l={r.l} marked={marked} onTap={onTap} />)}
      </div>
      {nf && <div data-testid="page-number" style={pageNoStyle}>{pageIdx + 1}</div>}
    </div>
  );
}

const featureTitle = { fontSize: 30, fontWeight: 900, color: NF_BLUE, marginBottom: 6 };
const featureBox = {
  width: '100%', display: 'flex', flexDirection: 'column', gap: 10,
  background: 'rgba(10,22,38,0.75)', border: '2px solid rgba(26,44,61,0.95)', borderRadius: 18, padding: '18px 18px 12px',
};

// 目錄頁：每個段落一列（標題……頁碼），最後是 Words to Know；點一列就翻過去
function ContentsPage({ book, onGo }) {
  const rows = [...contentsOf(book), { heading: 'Words to Know', page: book.pages.length }];
  return (
    <div style={featureBox}>
      <div style={featureTitle}>Contents</div>
      {rows.map(r => (
        <button key={r.page} data-testid="contents-row" onClick={() => onGo?.(r.page)} disabled={!onGo} style={{
          display: 'flex', alignItems: 'baseline', gap: 10, padding: '8px 4px', background: 'none', border: 'none',
          borderBottom: '1px dashed rgba(139,163,190,0.3)', cursor: onGo ? 'pointer' : 'default', fontFamily: 'inherit',
          color: '#e6edf3', fontSize: 26, fontWeight: 800, textAlign: 'left',
        }}>
          <span style={{ flex: 1 }}>{r.heading}</span>
          <span style={{ color: 'var(--dex-gold)' }}>{r.page}</span>
        </button>
      ))}
      <div data-testid="page-number" style={pageNoStyle}>1</div>
    </div>
  );
}

// Words to Know：每個字配它那一頁的圖當縮圖；點字念出來，點「看第 n 頁」翻過去
function GlossaryPage({ book, pageIdx, onSay, onGo }) {
  const page = book.pages[pageIdx];
  return (
    <div style={featureBox}>
      <div style={featureTitle}>Words to Know</div>
      {page.glossary.map(({ word, page: n }) => (
        <div key={word} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 84, flexShrink: 0 }}>
            <Illustration src={pageImage(book.id, n)} emoji={book.pages[n - 1].emoji} small />
          </div>
          <button onClick={() => onSay(word)} style={{
            flex: 1, background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit',
            color: '#e6edf3', fontSize: 28, fontWeight: 900, padding: 0,
          }}>{word}</button>
          <button aria-label={`看第 ${n} 頁`} onClick={() => onGo?.(n)} disabled={!onGo} style={{
            background: 'none', border: '2px solid rgba(26,44,61,0.95)', borderRadius: 12, padding: '6px 10px',
            color: 'var(--dex-gold)', fontSize: 15, fontWeight: 800, cursor: onGo ? 'pointer' : 'default', fontFamily: 'inherit',
          }}>{`第 ${n} 頁`}</button>
        </div>
      ))}
      <div data-testid="page-number" style={pageNoStyle}>{pageIdx + 1}</div>
    </div>
  );
}

// 依頁的種類畫：目錄頁、詞彙頁、一般的圖文頁。onGo 為 null 時不能跳頁（回去找找看用）。
function BookPage({ g, pageIdx, marked, onTap, onGo }) {
  const page = g.book.pages[pageIdx];
  if (page.contents) return <ContentsPage book={g.book} onGo={onGo} />;
  if (page.glossary) return <GlossaryPage book={g.book} pageIdx={pageIdx} onSay={g.say} onGo={onGo} />;
  return <StoryPage book={g.book} pageIdx={pageIdx} lines={g.pageTokens[pageIdx]} marked={marked} onTap={onTap} />;
}

function Speaker({ label, onClick }) {
  return (
    <button aria-label={label} onClick={onClick} style={{
      background: 'rgba(10,22,38,0.75)', border: '2px solid rgba(26,44,61,0.95)', borderRadius: 12,
      fontSize: 18, padding: '6px 10px', cursor: 'pointer', flexShrink: 0,
    }}>🔊</button>
  );
}

function ChoiceQuestion({ g }) {
  const { chosen } = g;
  const q = g.question;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%' }}>
      {g.options.map(o => {
        const isAnswer = o.id === q.answer;
        const showRight = (g.feedback === 'correct' && chosen === o.id) || (g.feedback === 'reveal' && isAnswer);
        const showWrong = (g.feedback === 'wrong' || g.feedback === 'reveal') && chosen === o.id && !isAnswer;
        return (
          <div key={o.id} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <MotionButton whileTap={{ scale: 0.96 }} onClick={() => g.answerChoice(o.id)} style={{
              flex: 1, display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px',
              borderRadius: 18, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
              background: 'rgba(10,22,38,0.85)', color: '#e6edf3', fontSize: 22, fontWeight: 800,
              border: `3px solid ${showRight ? TEAL : showWrong ? MISS : 'rgba(26,44,61,0.95)'}`,
            }}>
              <span style={{ fontSize: 34 }}>{o.emoji}</span> {o.label}
            </MotionButton>
            <Speaker label={`聽 ${o.label}`} onClick={() => g.say(o.label)} />
          </div>
        );
      })}
    </div>
  );
}

function OrderQuestion({ g }) {
  const { book } = g;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, width: '100%' }}>
      {g.orderChoices.map(p => {
        const n = g.orderPicked.indexOf(p);
        return (
          <button key={p} aria-label={`故事第 ${p} 頁`} onClick={() => g.pickOrder(p)} style={{
            position: 'relative', padding: 0, borderRadius: 12, cursor: 'pointer', background: 'none',
            border: `3px solid ${n >= 0 ? 'var(--dex-gold)' : 'rgba(26,44,61,0.95)'}`,
          }}>
            <Illustration src={pageImage(book.id, p)} emoji={book.pages[p - 1].emoji} small />
            {n >= 0 && (
              <span style={{
                position: 'absolute', top: 6, left: 6, width: 30, height: 30, borderRadius: 15,
                background: 'var(--dex-gold)', color: '#3A2A00', fontWeight: 900, fontSize: 18,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>{n + 1}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function Lookback({ g }) {
  const pages = g.lookback;
  const [i, setI] = useState(0);
  const p = pages[i] - 1;
  return (
    <>
      <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--dex-gold)' }}>📖 找找看答案在哪裡</div>
      <BookPage g={g} pageIdx={p} marked={null} onTap={(_, w) => g.say(w)} onGo={null} />
      <div style={{ display: 'flex', gap: 10, width: '100%' }}>
        {pages.length > 1 && (
          <button style={navBtn(false)} disabled={i === 0} onClick={() => setI(i - 1)}>← 上一頁</button>
        )}
        {pages.length > 1 && i < pages.length - 1 ? (
          <button style={navBtn(false)} onClick={() => setI(i + 1)}>下一頁 →</button>
        ) : (
          <button style={navBtn(true)} onClick={g.closeLookback}>回來作答 ✏️</button>
        )}
      </div>
    </>
  );
}

function Quiz({ g }) {
  const q = g.question;
  if (g.lookback) return <Lookback g={g} />;
  return (
    <>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', width: '100%' }}>
        <div style={{ flex: 1, fontSize: 26, fontWeight: 900, color: '#e6edf3', lineHeight: 1.3 }}>{q.prompt}</div>
        <Speaker label="再聽一次題目" onClick={g.speakPrompt} />
      </div>
      {q.type === 'order' && (
        <div style={{ width: '100%', fontSize: 15, fontWeight: 700, color: 'rgba(139,163,190,0.85)' }}>
          照故事的順序，依序點三張圖 👆
        </div>
      )}
      {q.type === 'choice' ? <ChoiceQuestion g={g} /> : <OrderQuestion g={g} />}
      {g.feedback === 'wrong' && (
        <MotionButton whileTap={{ scale: 0.96 }} onClick={g.openLookback} style={{ ...navBtn(true), flex: 'none', width: '100%' }}>
          回去找找看 📖
        </MotionButton>
      )}
      {g.feedback === 'correct' && <div style={{ fontSize: 22, fontWeight: 900, color: TEAL }}>答對了！🎉</div>}
      {g.feedback === 'reveal' && <div style={{ fontSize: 18, fontWeight: 800, color: 'rgba(139,163,190,0.9)' }}>沒關係，記住答案喔！</div>}
    </>
  );
}

// 外殼：「再讀一次」導航回同一路由時強制整個內層重掛，所有狀態乾淨重置。
export default function ReadingQuizGame() {
  const location = useLocation();
  return <ReadingQuizInner key={location.key} />;
}

function ReadingQuizInner() {
  const location = useLocation();
  const navigate = useNavigate();
  const { bookId } = location.state || {};
  const [book] = useState(() =>
    BOOKS.find(b => b.id === bookId) || pickBook(booksForLevel(3), loadLog()) || BOOKS[0]);
  const g = { ...useGame({ book }), book };

  if (g.phase === 'result') {
    const s = g.summary;
    const unique = [...new Set(s.errors)];
    return (
      <ResultScreen
        title={readingTitle(s.stars)}
        stars={s.stars}
        stats={[
          { icon: '📖', label: '閱讀理解', value: `${s.comp} / ${s.compMax}` },
          { icon: '🗣️', label: '朗讀正確率', value: `${Math.round(s.accuracy * 100)}%（${PM_BAND_LABEL[s.band]}）` },
          { icon: '📝', label: '讀錯的字', value: unique.length ? unique.join(', ') : '沒有 🎉' },
        ]}
        onRetry={() => navigate('/reading-quiz/play', { state: { bookId: book.id } })}
        onMenu={() => navigate('/reading-quiz', { state: { bookId: book.id } })}
        onLobby={() => navigate('/')}
      />
    );
  }

  const reading = g.phase === 'reading';
  const last = g.pageIdx === g.pageCount - 1;

  return (
    <GameLayout>
      <DexStrip
        onBack={() => navigate('/reading-quiz', { state: { bookId: book.id } })}
        progress={reading ? `第 ${g.pageIdx + 1} / ${g.pageCount} 頁` : `第 ${g.qIdx + 1} / ${g.qCount} 題`}
      />
      <StarField />
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        gap: 18, padding: '16px 18px', position: 'relative', zIndex: 1,
        maxWidth: 620, margin: '0 auto', width: '100%', overflowY: 'auto',
      }}>
        {reading ? (
          <>
            <BookPage g={g} pageIdx={g.pageIdx} marked={g.marked} onTap={g.tapWord} onGo={g.goToPage} />
            <div style={{ display: 'flex', gap: 10, width: '100%' }}>
              <button style={{ ...navBtn(false), opacity: g.pageIdx === 0 ? 0.4 : 1 }} disabled={g.pageIdx === 0} onClick={g.prevPage}>
                ← 上一頁
              </button>
              {last ? (
                <button style={navBtn(true)} onClick={g.startQuiz}>開始答題 ✏️</button>
              ) : (
                <button style={navBtn(true)} onClick={g.nextPage}>下一頁 →</button>
              )}
            </div>
          </>
        ) : (
          <Quiz key={g.qIdx} g={g} />
        )}
      </div>
    </GameLayout>
  );
}
