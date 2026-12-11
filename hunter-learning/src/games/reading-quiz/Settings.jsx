import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SettingsPage from '../../components/SettingsPage';
import { BOOKS, booksForLevel, pageImage } from './books';
import { loadLog, pickBook } from '../../utils/readingLog';

const LEVEL_SUB = { 2: '暖身', 3: '目標等級', 4: '挑戰' };

export default function ReadingQuizSettings() {
  const navigate = useNavigate();
  // 只列出有書的等級（第一版只有 PM 3）
  const levels = [...new Set(BOOKS.map(b => b.level))].sort();
  const [level, setLevel] = useState(levels.includes(3) ? 3 : levels[0]);
  const book = pickBook(booksForLevel(level), loadLog());

  const settings = [{
    label: '等級',
    options: levels.map(l => ({ value: l, icon: '📗', text: `PM ${l}`, sub: LEVEL_SUB[l] || '' })),
    selected: level,
    onChange: v => setLevel(Number(v)),
  }];

  const footer = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {book && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12,
          background: 'rgba(10,22,38,0.92)', border: '1px solid rgba(26,44,61,0.95)',
          borderRadius: 18, padding: 10,
        }}>
          <img src={pageImage(book.id, 0)} alt="" width={96} height={72}
            style={{ borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
            onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
          <div>
            <div style={{ fontSize: 12, color: 'rgba(139,163,190,0.7)', fontWeight: 700 }}>下一本</div>
            <div style={{ fontSize: 18, fontWeight: 900, color: '#e6edf3' }}>{book.title}</div>
          </div>
        </div>
      )}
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
