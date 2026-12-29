import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import SettingsPage from '../../components/SettingsPage';
import { BOOKS, booksForBand, bandsWithBooks, pageImage } from './books';
import { loadLog, pickBook } from '../../utils/readingLog';

// lint 設定沒有 jsx-uses-vars，<motion.button> 會被誤報 unused；先取成大寫變數
const MotionButton = motion.button;

// 書架：每本書一張封面卡，點了就開始讀（沒有「開始挑戰」鍵）。
// pickBook 的建議（沒讀過的 → 沒過關的 → 弱點字多的）排第一本、加金框，其餘照編號。
// returnId 是剛從哪本書退出來：捲回那張封面，不用從頭找。
function BookShelf({ books, suggestedId, returnId, passed, onOpen }) {
  const returnRef = useRef(null);
  useEffect(() => { returnRef.current?.scrollIntoView?.({ block: 'center' }); }, []);   // 只在剛回到書架時捲一次
  const shelf = [...books.filter(b => b.id === suggestedId), ...books.filter(b => b.id !== suggestedId)];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
      <div style={{ fontSize: 12, color: 'rgba(139,163,190,0.65)', fontWeight: 800, letterSpacing: '0.09em' }}>點一本書開始讀</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        {shelf.map(b => {
          const active = b.id === suggestedId;
          const tag = active ? '⭐ 建議' : passed.has(b.id) ? '✅ 過關' : '';
          return (
            <MotionButton
              key={b.id}
              ref={b.id === returnId ? returnRef : null}
              whileTap={{ scale: 0.95 }}
              onClick={() => onOpen(b.id)}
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
  const returnId = useLocation().state?.bookId;   // 從書裡退出來時 Game 會帶回來
  // 書架照正式 PM 的色階分（Red 3–5、Yellow 6–8…），每本封面標自己的 PM 級數。
  // 只列出有書的色階；剛從書裡退出來就回到那本的色階，否則打開最高的（他練到哪就從哪開始）
  const bands = bandsWithBooks();
  const [band, setBand] = useState(() => {
    const from = BOOKS.find(b => b.id === returnId);
    return (bands.find(x => from && from.level >= x.from && from.level <= x.to) || bands[bands.length - 1]).id;
  });
  const [log] = useState(loadLog);
  const books = booksForBand(band);
  const suggested = pickBook(books, log);
  const passed = new Set(log.sessions.filter(s => s.passed).map(s => s.bookId));

  const settings = [{
    label: '等級',
    options: bands.map(x => ({ value: x.id, icon: x.icon, text: x.name, sub: `PM ${x.from}–${x.to}` })),
    selected: band,
    onChange: setBand,
  }];

  const footer = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <BookShelf books={books} suggestedId={suggested?.id} returnId={returnId} passed={passed}
        onOpen={bookId => navigate('/reading-quiz/play', { state: { bookId } })} />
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
    />
  );
}
