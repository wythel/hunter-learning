import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DexFrame from '../../components/DexFrame';
import { loadLog, clearLog, weakWords } from '../../utils/readingLog';
import { BOOKS, booksForBand, bandsWithBooks } from './books';

// 給家長看的閱讀紀錄：弱點字、每本書最近一次成績、各色階（正式 PM 分級）過關幾本。

const card = {
  background: 'rgba(10,22,38,0.92)', border: '1px solid rgba(26,44,61,0.95)',
  borderRadius: 18, padding: '14px 16px',
};
const heading = { fontSize: 13, fontWeight: 800, color: 'rgba(139,163,190,0.75)', marginBottom: 8, letterSpacing: '0.05em' };
const row = { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, padding: '5px 0', color: '#e6edf3' };
const dim = { color: 'rgba(139,163,190,0.7)', fontSize: 13 };

export default function ReadingLog() {
  const navigate = useNavigate();
  const [log, setLog] = useState(loadLog);
  const [confirming, setConfirming] = useState(false);

  const empty = log.sessions.length === 0;
  const latest = {};
  for (const s of log.sessions) latest[s.bookId] = s;
  const passed = new Set(log.sessions.filter(s => s.passed).map(s => s.bookId));
  const bands = bandsWithBooks();
  const words = weakWords(log);

  const handleClear = () => {
    if (!confirming) { setConfirming(true); return; }
    clearLog();
    setLog(loadLog());
    setConfirming(false);
  };

  return (
    <DexFrame>
      <div style={{ minHeight: '100%', padding: '20px 18px', maxWidth: 480, margin: '0 auto' }}>
        <button
          onClick={() => navigate('/reading-quiz')}
          style={{
            background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
            color: 'rgba(139,163,190,0.7)', fontSize: 14, fontWeight: 700, padding: '0 0 14px',
          }}
        >
          ← 閱讀小書
        </button>
        <div style={{ fontSize: 26, fontWeight: 900, color: 'var(--dex-gold)', marginBottom: 16 }}>📒 閱讀紀錄</div>

        {empty ? (
          <div style={{ ...card, textAlign: 'center', color: '#e6edf3', padding: 28 }}>
            還沒有紀錄，讀完第一本書就會出現 📚
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={card}>
              {bands.map(x => {
                const books = booksForBand(x.id);
                const n = books.filter(b => passed.has(b.id)).length;
                return <div key={x.id} style={{ ...row, fontWeight: 800 }}>{`${x.icon} ${x.name}（PM ${x.from}–${x.to}）：過關 ${n} / ${books.length} 本`}</div>;
              })}
            </div>

            <div style={card}>
              <div style={heading}>弱點字（讀錯或點來聽的字）</div>
              {words.length === 0 && <div style={dim}>沒有讀錯的字 🎉</div>}
              {words.map(w => (
                <div key={w.word} style={row}>
                  <span style={{ fontSize: 20, fontWeight: 800 }}>{w.word}</span>
                  <span style={dim}><span>{`錯 ${w.misses} 次`}</span>  {w.lastDate}</span>
                </div>
              ))}
            </div>

            <div style={card}>
              <div style={heading}>每本書最近一次</div>
              {BOOKS.filter(b => latest[b.id]).map(b => {
                const s = latest[b.id];
                return (
                  <div key={b.id} style={row}>
                    <span style={{ fontWeight: 800 }}>{`${b.title}（PM ${b.level}）`}</span>
                    <span style={dim}>
                      {`${s.date}  ${Math.round(s.accuracy * 100)}%  理解 ${s.comp}/${s.compMax}  ${s.passed ? '✅' : '—'}`}
                    </span>
                  </div>
                );
              })}
            </div>

            <button
              onClick={handleClear}
              style={{
                background: confirming ? 'rgba(220,60,60,0.85)' : 'none',
                border: '1px solid rgba(220,60,60,0.6)', borderRadius: 14,
                color: confirming ? '#fff' : 'rgba(240,120,120,0.95)',
                fontSize: 15, fontWeight: 800, padding: '10px 0', cursor: 'pointer', fontFamily: 'inherit',
              }}
            >
              {confirming ? '確定清除？' : '清除紀錄'}
            </button>
          </div>
        )}
      </div>
    </DexFrame>
  );
}
