import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import SettingsPage from '../../components/SettingsPage';
import { booksForBand, bandsWithBooks, pageImage } from './books';
import { loadLog, pickBook } from '../../utils/readingLog';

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
              <div style={{ position: 'relative' }}>
                <img data-testid="book-cover" src={pageImage(b.id, 0)} alt=""
                  style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: 9, display: 'block', background: 'rgba(10,22,38,0.75)' }}
                  onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
                {b.kind === 'nonfiction' && (
                  <span style={{
                    position: 'absolute', top: 4, left: 4, padding: '1px 6px', borderRadius: 8,
                    background: 'rgba(10,22,38,0.85)', color: '#7cc4ff', fontSize: 11, fontWeight: 900,
                  }}>📘 知識</span>
                )}
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'rgba(139,163,190,0.75)' }}>{`Book ${b.number} · PM ${b.level}`}</span>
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
  // 書架照正式 PM 的色階分（Red 3–5、Yellow 6–8…），每本封面標自己的 PM 級數。
  // 只列出有書的色階；預設打開最高的那一個（他練到哪就從哪開始），低的還是點得回去
  const bands = bandsWithBooks();
  const [band, setBand] = useState(bands[bands.length - 1].id);
  const [log] = useState(loadLog);
  const books = booksForBand(band);
  const suggested = pickBook(books, log);
  const [picked, setPicked] = useState(null);   // null = 還沒自己選，跟著建議
  const book = books.find(b => b.id === picked) || suggested;
  const passed = new Set(log.sessions.filter(s => s.passed).map(s => s.bookId));

  const settings = [{
    label: '等級',
    options: bands.map(x => ({ value: x.id, icon: x.icon, text: x.name, sub: `PM ${x.from}–${x.to}` })),
    selected: band,
    onChange: v => { setBand(v); setPicked(null); },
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
