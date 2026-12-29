import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { MemoryRouter } from 'react-router-dom';

const { env } = vi.hoisted(() => ({ env: { missing: false } }));
vi.mock('../hooks/useSpeech', () => ({ useSpeech: () => () => {}, useVoiceMissing: () => env.missing }));
vi.mock('../components/StarField', () => ({ default: () => null }));
vi.mock('../hooks/useSound', () => ({
  useSound: () => ({ correct: () => {}, wrong: () => {}, click: () => {}, victory: () => {} }),
}));
// 直接從讀小書那一步開始，畫面測試不用把前面的題目玩完
vi.mock('../games/hanzi-books/useGame', async () => {
  const actual = await vi.importActual('../games/hanzi-books/useGame');
  return { ...actual, useGame: (args) => ({ ...actual.useGame(args), ...env.over }) };
});

import HanziBooksGame from '../games/hanzi-books/Game';
import HanziBooksSettings from '../games/hanzi-books/Settings';
import { completeLevel } from '../utils/hanziLog';

const show = (ui, levelId) => render(
  <MantineProvider>
    <MemoryRouter initialEntries={[{ pathname: '/hanzi-books/play', state: { levelId } }]}>{ui}</MemoryRouter>
  </MantineProvider>
);

beforeEach(() => { localStorage.clear(); env.missing = false; env.over = {}; });

describe('hanzi-books screens', () => {
  it('locks later levels until the one before is finished', () => {
    const { unmount } = show(<HanziBooksSettings />);
    expect(screen.getByRole('button', { name: /我有大狗/ })).toBeEnabled();
    expect(screen.getByRole('button', { name: /我是我/ })).toBeDisabled();
    unmount();
    completeLevel('h1');
    show(<HanziBooksSettings />);
    expect(screen.getByRole('button', { name: /我是我/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('已經認得 4 個字')).toBeInTheDocument();
  });

  it('opens the current level when a locked one is requested', () => {
    show(<HanziBooksGame />, 'h5');
    expect(screen.getByRole('button', { name: '我' })).toBeInTheDocument();
  });

  it('asks a grown-up to read when there is no Mandarin voice, hiding the answer at first', () => {
    env.missing = true;
    show(<HanziBooksGame />, 'h1');
    expect(screen.queryByText(/請唸/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /大人看/ }));
    expect(screen.getByText('請唸：我，我們的我')).toBeInTheDocument();
  });

  it('shows the page text as tappable characters and falls back to emoji', () => {
    env.over = { step: { type: 'read' }, prompt: '', pageIdx: 3 };
    show(<HanziBooksGame />, 'h1');
    expect(screen.getByTestId('page-text')).toHaveTextContent('我有大狗！');
    expect(screen.getByRole('button', { name: '狗' })).toBeInTheDocument();
    fireEvent.error(screen.getByTestId('page-image'));
    expect(screen.getByTestId('page-emoji')).toHaveTextContent('👦🐕');
  });

  it('celebrates with the Pokémon and offers the next level', () => {
    completeLevel('h1');
    env.over = { phase: 'result' };
    show(<HanziBooksGame />, 'h1');
    expect(screen.getByText('收服了小火龍！')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /下一關/ })).toBeInTheDocument();
  });
});
