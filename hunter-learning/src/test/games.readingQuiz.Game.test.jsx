import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act, within } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../hooks/useSound', () => ({
  useSound: () => ({
    correct: vi.fn(), wrong: vi.fn(), click: vi.fn(), victory: vi.fn(),
    gameOver: vi.fn(), flip: vi.fn(), match: vi.fn(), mismatch: vi.fn(),
  }),
}));
const { speakSpy, navSpy, loc } = vi.hoisted(() => ({ speakSpy: vi.fn(), navSpy: vi.fn(), loc: { bookId: 'b1' } }));
vi.mock('../hooks/useSpeech', () => ({ useSpeech: () => speakSpy }));
vi.mock('../components/StarField', () => ({ default: () => null }));
vi.mock('../utils/math', async () => {
  const actual = await vi.importActual('../utils/math');
  return { ...actual, delay: () => Promise.resolve() };
});
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => navSpy,
    useLocation: () => ({ key: 'test', pathname: '/reading-quiz/play', state: { bookId: loc.bookId } }),
  };
});
vi.mock('framer-motion', async () => {
  const actual = await vi.importActual('framer-motion');
  return {
    ...actual,
    motion: new Proxy({}, {
      get: (_, tag) =>
        actual.motion[tag] ??
        (({ children, ...props }) => React.createElement(tag, props, children)),
    }),
  };
});

import ReadingQuizGame from '../games/reading-quiz/Game';
import { loadLog } from '../utils/readingLog';

const renderGame = () => render(
  <MantineProvider><MemoryRouter><ReadingQuizGame /></MemoryRouter></MantineProvider>
);

const next = () => fireEvent.click(screen.getByRole('button', { name: /下一頁/ }));

beforeEach(() => {
  localStorage.clear();
  speakSpy.mockClear();
  navSpy.mockClear();
  loc.bookId = 'b1';
});

describe('reading-quiz Game', () => {
  it('shows page 1 words as tappable buttons; tapping speaks the word', () => {
    renderGame();
    expect(screen.getByText('第 1 / 15 頁')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '“Come' }));
    expect(speakSpy).toHaveBeenCalledWith('come', 'en-US', 0.8);
  });

  it('falls back to the page emoji when the illustration fails to load', () => {
    renderGame();
    const img = screen.getByTestId('page-image');
    fireEvent.error(img);
    expect(screen.getByTestId('page-emoji')).toHaveTextContent('🐶');
  });

  it('only offers 開始答題 on the last page', () => {
    renderGame();
    expect(screen.queryByRole('button', { name: /開始答題/ })).toBeNull();
    for (let i = 0; i < 14; i++) next();
    expect(screen.getByText('第 15 / 15 頁')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /開始答題/ })).toBeInTheDocument();
  });

  it('plays a whole book through to the result screen and saves the log', async () => {
    renderGame();
    fireEvent.click(screen.getByRole('button', { name: 'said' }));   // one miss on page 1
    for (let i = 0; i < 14; i++) next();
    fireEvent.click(screen.getByRole('button', { name: /開始答題/ }));

    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /^📦 in the box/ })); });
    await waitFor(() => expect(screen.getByText('第 2 / 4 題')).toBeInTheDocument());
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /^👧 Mia/ })); });
    await waitFor(() => expect(screen.getByText('第 3 / 4 題')).toBeInTheDocument());
    // 答錯一次 → 回去找找看 → 回來作答
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /^🛁 in the tub/ })); });
    fireEvent.click(screen.getByRole('button', { name: /回去找找看/ }));
    expect(screen.getByText('Pip')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /回來作答/ }));
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /^👜 in the bag/ })); });
    await waitFor(() => expect(screen.getByText('第 4 / 4 題')).toBeInTheDocument());
    for (const p of [4, 10, 14]) {
      await act(async () => { fireEvent.click(screen.getByRole('button', { name: `故事第 ${p} 頁` })); });
    }

    await waitFor(() => expect(screen.getByText('閱讀理解')).toBeInTheDocument());
    expect(screen.getByText('3.5 / 4')).toBeInTheDocument();
    expect(screen.getByText('讀錯的字')).toBeInTheDocument();
    expect(screen.getByText('said')).toBeInTheDocument();
    const log = loadLog();
    expect(log.sessions).toHaveLength(1);
    expect(log.words.said.misses).toBe(1);
  });

  it('leaving mid-book tells the shelf which book it came from', () => {
    loc.bookId = 'b40';
    renderGame();
    fireEvent.click(screen.getByRole('button', { name: '返回' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /離開/ }));
    expect(navSpy).toHaveBeenCalledWith('/reading-quiz', { state: { bookId: 'b40' } });
  });

  it('leaving mid-book records nothing', () => {
    const { unmount } = renderGame();
    fireEvent.click(screen.getByRole('button', { name: 'said' }));
    unmount();
    expect(loadLog().sessions).toHaveLength(0);
  });
});

describe('reading-quiz Game — non-fiction layout (Book 28 Frogs)', () => {
  beforeEach(() => { loc.bookId = 'b28'; });

  it('opens on a contents page whose rows jump to their page', () => {
    renderGame();
    expect(screen.getByText('第 1 / 13 頁')).toBeInTheDocument();
    expect(screen.getByText('Contents')).toBeInTheDocument();
    expect(screen.queryByTestId('page-image')).toBeNull();
    const rows = screen.getAllByTestId('contents-row');
    expect(rows.map(r => r.textContent)).toEqual([
      'Frog Eggs2', 'Tadpoles5', 'Little Frogs8', 'Big Frogs10', 'Words to Know13',
    ]);
    fireEvent.click(rows[1]);
    expect(screen.getByText('第 5 / 13 頁')).toBeInTheDocument();
  });

  it('shows the heading, the caption and the page number; their words are tappable', () => {
    renderGame();
    fireEvent.click(screen.getAllByTestId('contents-row')[0]);
    const words = (id) => within(screen.getByTestId(id)).getAllByRole('button').map(b => b.textContent);
    expect(words('page-heading')).toEqual(['Frog', 'Eggs']);
    expect(words('page-caption')).toEqual(['Frog', 'eggs', 'are', 'in', 'jelly.']);
    expect(screen.getByTestId('page-number')).toHaveTextContent('2');
    fireEvent.click(screen.getByRole('button', { name: 'jelly.' }));
    expect(speakSpy).toHaveBeenCalledWith('jelly', 'en-US', 0.8);
  });

  it('ends with Words to Know: tapping a word says it, the page link jumps there', () => {
    renderGame();
    fireEvent.click(screen.getAllByTestId('contents-row')[4]);
    expect(screen.getByText('Words to Know')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /開始答題/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'tadpole' }));
    expect(speakSpy).toHaveBeenCalledWith('tadpole', 'en-US', 0.85);
    fireEvent.click(screen.getByRole('button', { name: '看第 6 頁' }));
    expect(screen.getByText('第 6 / 13 頁')).toBeInTheDocument();
  });

  it('looks back at the contents page for the contents question', async () => {
    renderGame();
    fireEvent.click(screen.getAllByTestId('contents-row')[4]);
    fireEvent.click(screen.getByRole('button', { name: /開始答題/ }));
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /^📄 page 2/ })); });
    fireEvent.click(screen.getByRole('button', { name: /回去找找看/ }));
    expect(screen.getByText('Contents')).toBeInTheDocument();
    expect(screen.getAllByTestId('contents-row')).toHaveLength(5);
  });
});

