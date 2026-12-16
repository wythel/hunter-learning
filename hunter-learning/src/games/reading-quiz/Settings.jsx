import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import SettingsPage from '../../components/SettingsPage';
import { BOOKS, booksForLevel, pageImage } from './books';
import { loadLog, pickBook } from '../../utils/readingLog';

const LEVEL_SUB = { 2: '暖身', 3: '複習', 4: '目標等級', 5: '挑戰' };
// lint 設定沒有 jsx-uses-vars，<motion.button> 會被誤報 unused；先取成大寫變數
const MotionButton = motion.button;

// 書架：每本書一張封面卡。預設選 pickBook 的建議（沒讀過的 → 沒過關的 → 弱點字多的），
// 小朋友也可以自己點別本。
function BookShelf({ books, selectedId, suggestedId, passed, onSelect }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
      <div style={{ fontSize: 12, color: 'rgba(139,163,190,0.65)', fontWeight: 800, letterSpacing: '0.09em' }}>選一本書</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        {books.map(b => {
          const active = b.id === selectedId;
          const tag = b.id === suggestedId ? '⭐ 建議' : passed.has(b.id) ? '✅ 過關' : '';
          return (
            <MotionButton
              key={b.id}
              aria-pressed={active}
              whileTap={{ scale: 0.95 }}
              onClick={() => onSelect(b.id)}
              style={{
                padding: 6, borderRadius: 14, cursor: 'pointer', fontFamily: 'inherit',
                display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'stretch', textAlign: 'left',
                border: active ? '2px solid rgba(255,212,0,0.85)' : '2px solid rgba(26,44,61,0.9)',
                background: active
                  ? 'linear-gradient(145deg, rgba(255,212,0,0.22), rgba(255,170,0,0.10))'
                  : 'rgba(10,22,38,0.75)',
                boxShadow: active ? '0 0 18px rgba(255,212,0,0.22)' : 'none',
              }}
            >
              <img data-testid="book-cover" src={pageImage(b.id, 0)} alt=""
                style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: 9, display: 'block', background: 'rgba(10,22,38,0.75)' }}
                onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
              <span style={{ fontSize: 11, fontWeight: 700, color: 'rgba(139,163,190,0.75)' }}>{`Book ${b.number}`}</span>
              <span style={{ fontSize: 13, fontWeight: 900, lineHeight: 1.2, color: active ? 'var(--dex-gold)' : '#e6edf3' }}>{b.title}</span>
              <span style={{ fontSize: 11, fontWeight: 700, minHeight: 14, color: active ? 'rgba(255,212,0,0.75)' : 'rgba(139,163,190,0.75)' }}>{tag}</span>
            </MotionButton>
          );
        })}
      </div>
    </div>
  );
}

export default function ReadingQuizSettings() {
  const navigate = useNavigate();
  // 只列出有書的等級；預設打開最高的那一級（他練到哪就從哪開始），低的還是點得回去
  const levels = [...new Set(BOOKS.map(b => b.level))].sort((a, b) => a - b);
  const [level, setLevel] = useState(levels[levels.length - 1]);
  const [log] = useState(loadLog);
  const books = booksForLevel(level);
  const suggested = pickBook(books, log);
  const [picked, setPicked] = useState(null);   // null = 還沒自己選，跟著建議
  const book = books.find(b => b.id === picked) || suggested;
  const passed = new Set(log.sessions.filter(s => s.passed).map(s => s.bookId));

  const settings = [{
    label: '等級',
    options: levels.map(l => ({ value: l, icon: '📗', text: `PM ${l}`, sub: LEVEL_SUB[l] || '' })),
    selected: level,
    onChange: v => { setLevel(Number(v)); setPicked(null); },
  }];

  const footer = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <BookShelf books={books} selectedId={book?.id} suggestedId={suggested?.id} passed={passed} onSelect={setPicked} />
      <button
        onClick={() => navigate('/reading-quiz/log')}
        style={{
          background: 'none', border: '1px solid rgba(26,44,61,0.95)', borderRadius: 14,
          color: 'var(--dex-gold)', fontSize: 15, fontWeight: 800, padding: '10px 0',
          cursor: 'pointer', fontFamily: 'inherit',
        }}
      >
        📒 閱讀紀錄
      </button>
    </div>
  );

  return (
    <SettingsPage
      title="閱讀小書"
      icon="📖"
      settings={settings}
      footer={footer}
      onStart={() => book && navigate('/reading-quiz/play', { state: { bookId: book.id } })}
    />
  );
}
