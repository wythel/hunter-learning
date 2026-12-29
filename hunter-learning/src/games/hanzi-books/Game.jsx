import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import GameLayout from '../../components/GameLayout';
import DexFrame from '../../components/DexFrame';
import DexStrip from '../../components/DexStrip';
import StarField from '../../components/StarField';
import { releaseBackGuard } from '../../hooks/useBackGuard';
import { useVoiceMissing } from '../../hooks/useSpeech';
import { pokemonArtwork } from '../../utils/pokemon';
import { loadHanziLog, isUnlocked, currentLevel, learnedCount } from '../../utils/hanziLog';
import { LEVELS, isHan, pageImage } from './data';
import { useGame } from './useGame';

// lint 設定沒有 jsx-uses-vars，<motion.button> 會被誤報 unused；先取成大寫變數
const MotionButton = motion.button;
const MotionImg = motion.img;

const TEAL = '#12b886';     // 語意色：答對
const MISS = '#ff6b6b';

const mainBtn = {
  width: '100%', padding: '15px 0', borderRadius: 16, border: 'none', cursor: 'pointer',
  fontFamily: 'inherit', fontSize: 19, fontWeight: 900, color: '#3A2A00',
  background: 'linear-gradient(135deg, #FFD400 0%, #FFAA00 60%, #FF8C00 100%)',
};
const plainBtn = {
  ...mainBtn, color: '#e6edf3', background: 'rgba(10,22,38,0.75)', border: '2px solid rgba(26,44,61,0.95)',
};
const hint = { fontSize: 18, fontWeight: 800, color: '#8ba3be', textAlign: 'center' };

function Listen({ onClick }) {
  return (
    <button aria-label="再聽一次" onClick={onClick} style={{
      width: 104, height: 104, borderRadius: '50%', fontSize: 46, cursor: 'pointer',
      border: '3px solid var(--dex-gold)', background: 'rgba(255,212,0,0.12)',
    }}>🔊</button>
  );
}

// 裝置沒有國語語音：請大人唸。內容先蓋住，免得小朋友直接看到答案。
function AskGrownUp({ text }) {
  const [open, setOpen] = useState(false);
  return (
    <div role="status" style={{
      width: '100%', padding: '10px 14px', borderRadius: 14, fontSize: 15, fontWeight: 700,
      color: '#ffa94d', background: 'rgba(255,169,77,0.12)', border: '1.5px solid rgba(255,169,77,0.6)',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
    }}>
      <span>{text && open ? `請唸：${text}` : '這台裝置沒有國語語音，請大人幫忙唸'}</span>
      {text && (
        <button onClick={() => setOpen(o => !o)} style={{
          flex: 'none', padding: '6px 10px', borderRadius: 10, cursor: 'pointer', fontFamily: 'inherit',
          fontWeight: 800, color: '#ffa94d', background: 'none', border: '1.5px solid rgba(255,169,77,0.6)',
        }}>{open ? '蓋起來' : '👀 大人看'}</button>
      )}
    </div>
  );
}

function Teach({ g }) {
  return (
    <>
      <div style={hint}>新的字！點一下再聽一次</div>
      <button aria-label={g.step.char} onClick={g.replay} style={{
        width: 'min(300px, 70vw)', aspectRatio: '1', borderRadius: 32, cursor: 'pointer', fontFamily: 'inherit',
        fontSize: 'min(200px, 46vw)', fontWeight: 800, lineHeight: 1, color: '#1b2733', background: '#fffaf0',
        border: '5px solid var(--dex-gold)',
      }}>{g.step.char}</button>
      <button style={mainBtn} onClick={g.finishTeach}>我記住了 →</button>
    </>
  );
}

function Choose({ g }) {
  return (
    <>
      <div style={hint}>{g.step.review ? '複習：你聽到哪個字？' : '你聽到哪個字？'}</div>
      <Listen onClick={g.replay} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, width: '100%' }}>
        {g.step.options.map(c => {
          const right = g.solved && c === g.step.char;
          const bad = g.wrong === c;
          const gone = g.removed.includes(c);
          return (
            <MotionButton key={c} onClick={() => g.choose(c)} disabled={gone}
              animate={bad ? { x: [0, -8, 8, -6, 6, 0] } : { x: 0 }} transition={{ duration: 0.35 }}
              style={{
                aspectRatio: '1', borderRadius: 22, fontFamily: 'inherit', fontSize: 'min(76px, 17vw)', fontWeight: 800,
                lineHeight: 1, cursor: 'pointer', opacity: gone ? 0.15 : 1,
                color: right ? TEAL : bad ? MISS : '#e6edf3',
                background: right ? 'rgba(18,184,134,0.15)' : 'rgba(10,22,38,0.85)',
                border: `3px solid ${right ? TEAL : bad ? MISS : 'rgba(26,44,61,0.95)'}`,
              }}>{c}</MotionButton>
          );
        })}
      </div>
    </>
  );
}

function Order({ g }) {
  const { target, tiles } = g.step;
  return (
    <>
      <div style={hint}>聽一聽，把字排成一句話</div>
      <Listen onClick={g.replay} />
      <div data-testid="slots" style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
        {target.map((c, i) => {
          const filled = i < g.placed.length;
          return (
            <span key={i} style={{
              width: 'min(58px, 13vw)', height: 'min(66px, 15vw)', borderRadius: 12,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 'min(40px, 9vw)', fontWeight: 800, color: TEAL,
              border: filled ? `2px solid ${TEAL}`
                : `2px dashed ${i === g.placed.length ? 'var(--dex-gold)' : 'rgba(139,163,190,0.4)'}`,
              background: filled ? 'rgba(18,184,134,0.15)' : 'transparent',
            }}>{filled ? c : ''}</span>
          );
        })}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
        {tiles.map(t => {
          const used = g.placed.includes(t.id);
          const bad = g.wrong === t.id;
          return (
            <MotionButton key={t.id} disabled={used} onClick={() => g.place(t.id)}
              animate={bad ? { x: [0, -8, 8, -6, 6, 0] } : { x: 0 }} transition={{ duration: 0.35 }}
              style={{
                width: 74, height: 80, borderRadius: 16, fontFamily: 'inherit', fontSize: 44, fontWeight: 800,
                lineHeight: 1, cursor: used ? 'default' : 'pointer', opacity: used ? 0.15 : 1,
                color: bad ? MISS : '#e6edf3', background: 'rgba(10,22,38,0.85)',
                border: `2px solid ${bad ? MISS : 'rgba(26,44,61,0.95)'}`,
              }}>{t.char}</MotionButton>
          );
        })}
      </div>
    </>
  );
}

function Illustration({ level, n, emoji }) {
  const [broken, setBroken] = useState(!level.art);
  return (
    <div style={{
      width: '100%', maxWidth: 'min(520px, 60dvh)', aspectRatio: '4 / 3', borderRadius: 18, overflow: 'hidden',
      background: 'rgba(10,22,38,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      {broken ? (
        <span data-testid="page-emoji" style={{ fontSize: 80 }}>{emoji}</span>
      ) : (
        <img data-testid="page-image" src={pageImage(level.id, n)} alt="" onError={() => setBroken(true)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      )}
    </div>
  );
}

// 「小貓不去，」和「小貓在家。」各自成塊：換行只會發生在標點後面，不會把一個詞拆成兩行
const phrasesOf = (text) => text.match(/[^，。！？]+[，。！？]*/g) || [];

function Read({ g, level }) {
  const page = level.pages[g.pageIdx];
  const last = g.pageIdx === level.pages.length - 1;
  let at = 0;
  return (
    <>
      <Illustration key={g.pageIdx} level={level} n={g.pageIdx + 1} emoji={page.emoji} />
      <div data-testid="page-text" style={{
        display: 'flex', flexWrap: 'wrap', justifyContent: 'center', minHeight: 130, alignContent: 'center',
      }}>
        {phrasesOf(page.text).map((phrase, p) => (
          <span key={p} style={{ whiteSpace: 'nowrap' }}>
            {[...phrase].map(c => {
              const key = `${g.pageIdx}-${at++}`;
              const size = 'min(54px, 11.5vw)';
              if (!isHan(c)) return <span key={key} style={{ fontSize: size, color: '#e6edf3' }}>{c}</span>;
              const miss = g.marked.has(key);
              return (
                <button key={key} onClick={() => g.tapChar(key, c)} style={{
                  background: 'none', border: 'none', padding: '2px 1px', cursor: 'pointer', fontFamily: 'inherit',
                  fontSize: size, fontWeight: 700, lineHeight: 1.25, color: miss ? MISS : '#e6edf3',
                  textDecoration: miss ? `underline 3px ${MISS}` : 'none', textUnderlineOffset: 6,
                }}>{c}</button>
              );
            })}
          </span>
        ))}
      </div>
      <div style={{ ...hint, fontSize: 15 }}>自己讀讀看！不會的字，點一下</div>
      <div style={{ display: 'flex', gap: 10, width: '100%' }}>
        <button style={{ ...plainBtn, opacity: g.pageIdx === 0 ? 0.4 : 1 }} disabled={g.pageIdx === 0} onClick={g.prevPage}>
          ← 上一頁
        </button>
        <button style={{ ...mainBtn, opacity: g.pageReady ? 1 : 0.5 }} disabled={!g.pageReady} onClick={g.nextPage}>
          {last ? '我讀完了！' : '下一頁 →'}
        </button>
      </div>
    </>
  );
}

// 沒有星數：讀完就是成功。不走 ResultScreen，所以返回哨兵要自己收。
function Caught({ level, onNext, onRetry, onMenu }) {
  const [log] = useState(loadHanziLog);
  useEffect(() => { releaseBackGuard(); }, []);
  return (
    <DexFrame>
      <div style={{
        minHeight: '100%', maxWidth: 400, margin: '0 auto', padding: '24px 20px',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16,
      }}>
        <MotionImg src={pokemonArtwork(level.pokemon.id)} alt="" width={200} height={200}
          initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}
          onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
        <div style={{ fontSize: 28, fontWeight: 900, color: 'var(--dex-gold)', textAlign: 'center' }}>
          {`收服了${level.pokemon.name}！`}
        </div>
        <div style={{ ...hint, color: '#e6edf3' }}>{`你讀完《${level.title}》了`}</div>
        <div style={hint}>{`已經認得 ${learnedCount(log)} 個字`}</div>
        {onNext && <button style={mainBtn} onClick={onNext}>下一關 →</button>}
        <button style={onNext ? plainBtn : mainBtn} onClick={onRetry}>🔄 再玩一次</button>
        <button style={plainBtn} onClick={onMenu}>📚 選關</button>
      </div>
    </DexFrame>
  );
}

const STEP_VIEW = { teach: Teach, choose: Choose, order: Order, read: Read };

function HanziBooksInner() {
  const { levelId } = useLocation().state || {};
  const navigate = useNavigate();
  // 沒帶關卡、或關卡還鎖著（直接打網址）：回到現在該玩的那一關
  const [level] = useState(() => {
    const log = loadHanziLog();
    return isUnlocked(log, levelId) ? LEVELS.find(l => l.id === levelId) : currentLevel(log);
  });
  const g = useGame({ level });
  const voiceMissing = useVoiceMissing('zh-TW');
  const play = (id) => navigate('/hanzi-books/play', { state: { levelId: id } });

  if (g.phase === 'result') {
    const next = LEVELS[LEVELS.indexOf(level) + 1];
    return (
      <Caught level={level} onNext={next && (() => play(next.id))}
        onRetry={() => play(level.id)} onMenu={() => navigate('/hanzi-books')} />
    );
  }

  const View = STEP_VIEW[g.step.type];
  const reading = g.step.type === 'read';
  return (
    <GameLayout>
      <DexStrip
        onBack={() => navigate('/hanzi-books')}
        progress={reading ? `第 ${g.pageIdx + 1} / ${level.pages.length} 頁` : `${g.stepIdx + 1} / ${g.steps.length - 1}`}
      />
      <StarField />
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', position: 'relative', zIndex: 1 }}>
        <div style={{
          minHeight: '100%', maxWidth: 560, margin: '0 auto', padding: '16px 18px',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20,
        }}>
          {voiceMissing && <AskGrownUp key={g.stepIdx} text={g.prompt} />}
          <View key={g.stepIdx} g={g} level={level} />
        </div>
      </div>
    </GameLayout>
  );
}

// 「再玩一次」和「下一關」都導到同一條路由，靠 key 重新開始
export default function HanziBooksGame() {
  return <HanziBooksInner key={useLocation().key} />;
}
