import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { MemoryRouter } from 'react-router-dom';

const { navigateSpy } = vi.hoisted(() => ({ navigateSpy: vi.fn() }));
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => navigateSpy };
});
vi.mock('../components/StarField', () => ({ default: () => null }));

import ReadingQuizSettings from '../games/reading-quiz/Settings';
import { recordSession } from '../utils/readingLog';

const renderSettings = () => render(
  <MantineProvider><MemoryRouter><ReadingQuizSettings /></MemoryRouter></MantineProvider>
);

const pass = (bookId) => recordSession({
  bookId, level: 3, date: '2026-12-11', accuracy: 0.96, comp: 4, compMax: 4, passed: true, errors: [],
});

beforeEach(() => {
  localStorage.clear();
  navigateSpy.mockClear();
});

const showLevel3 = () => fireEvent.click(screen.getByRole('button', { name: /PM 3/ }));

describe('ReadingQuizSettings — choosing a book', () => {
  it('opens on the highest level (PM 5) with its four books', () => {
    renderSettings();
    expect(screen.getByRole('button', { name: /The Lost Mitten/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pip's Sore Paw/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Pip and the Kitten/ })).toBeNull();
    expect(screen.getAllByTestId('book-cover')).toHaveLength(4);
  });

  it('still lists the twelve PM 4 books one level down', () => {
    renderSettings();
    fireEvent.click(screen.getByRole('button', { name: /PM 4/ }));
    expect(screen.getByRole('button', { name: /Pip and the Kitten/ })).toBeInTheDocument();
    expect(screen.getAllByTestId('book-cover')).toHaveLength(12);
  });

  it('shows every PM 3 book as a choice with its cover', () => {
    renderSettings();
    showLevel3();
    for (const title of ['Where Is Pip?', 'Will It Float?', 'The Snowman']) {
      expect(screen.getByRole('button', { name: new RegExp(title.replace('?', '\\?')) })).toBeInTheDocument();
    }
    expect(screen.getAllByTestId('book-cover')).toHaveLength(10);
  });

  it('pre-selects the suggested book and marks it', () => {
    pass('b1');
    renderSettings();
    showLevel3();
    const b2 = screen.getByRole('button', { name: /Mia Can Help/ });
    expect(b2).toHaveAttribute('aria-pressed', 'true');
    expect(b2).toHaveTextContent('建議');
    expect(screen.getByRole('button', { name: /Where Is Pip\?/ })).toHaveTextContent('✅');
  });

  it('starts the book the child tapped, not the suggested one', () => {
    renderSettings();
    showLevel3();
    fireEvent.click(screen.getByRole('button', { name: /The Snowman/ }));
    expect(screen.getByRole('button', { name: /The Snowman/ })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: /開始挑戰/ }));
    expect(navigateSpy).toHaveBeenCalledWith('/reading-quiz/play', { state: { bookId: 'b5' } });
  });
});
