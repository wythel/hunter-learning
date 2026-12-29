import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import SettingsPage from '../../components/SettingsPage';
import { pokemonSprite } from '../../utils/pokemon';
import { loadHanziLog, isUnlocked, currentLevel, learnedCount } from '../../utils/hanziLog';
import { LEVELS, pageImage } from './data';

// lint 設定沒有 jsx-uses-vars，<motion.button> 會被誤報 unused；先取成大寫變數
const MotionButton = motion.button;

function LevelCard({ level, active, open, done, onSelect }) {
  return (
    <MotionButton
      aria-pressed={active}
      disabled={!open}
      whileTap={open ? { scale: 0.97 } : undefined}
      onClick={onSelect}
      style={{
        display: 'flex', alignItems: 'center', gap: 12, padding: '7px 12px', borderRadius: 16,
        fontFamily: 'inherit', textAlign: 'left', cursor: open ? 'pointer' : 'default', opacity: open ? 1 : 0.45,
        border: active ? '2px solid rgba(255,212,0,0.85)' : '2px solid rgba(26,44,61,0.9)',
        background: active
          ? 'linear-gradient(145deg, rgba(255,212,0,0.22), rgba(255,170,0,0.10))'
          : 'rgba(10,22,38,0.75)',
      }}
    >
      <span style={{ fontSize: 28, width: 60, height: 45, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {!open ? '🔒' : level.art ? (
          <img data-testid="book-cover" src={pageImage(level.id, 0)} alt="" width={60} height={45}
            onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
            style={{ borderRadius: 8, objectFit: 'cover', display: 'block' }} />
        ) : level.emoji}
      </span>
      <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ height: 24, display: 'flex', alignItems: 'center', fontSize: 12, fontWeight: 700, color: 'rgba(139,163,190,0.8)' }}>
          {`第 ${level.number} 關${done ? ' ✅' : ''}`}
          {done && (
            <img src={pokemonSprite(level.pokemon.id)} alt={level.pokemon.name} width={32} height={32}
              onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
              style={{ imageRendering: 'pixelated', margin: '-4px 0' }} />
          )}
        </span>
        <span style={{ fontSize: 18, fontWeight: 900, whiteSpace: 'nowrap', color: active ? 'var(--dex-gold)' : '#e6edf3' }}>{level.title}</span>
      </span>
      <span style={{ fontSize: 18, fontWeight: 800, color: '#e6edf3', letterSpacing: 1, whiteSpace: 'nowrap' }}>
        {level.chars.map(c => c.char).join('')}
      </span>
    </MotionButton>
  );
}

export default function HanziBooksSettings() {
  const navigate = useNavigate();
  const [log] = useState(loadHanziLog);
  const [picked, setPicked] = useState(() => currentLevel(log).id);

  // 這個遊戲只有「選關」，沒有其他設定
  const footer = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
      {LEVELS.map(l => (
        <LevelCard key={l.id} level={l} active={l.id === picked} open={isUnlocked(log, l.id)}
          done={Boolean(log.levels[l.id])} onSelect={() => setPicked(l.id)} />
      ))}
    </div>
  );

  return (
    <SettingsPage
      title="認字小書"
      icon="🦆"
      settings={[]}
      intro={`已經認得 ${learnedCount(log)} 個字`}
      footer={footer}
      onStart={() => navigate('/hanzi-books/play', { state: { levelId: picked } })}
    />
  );
}
