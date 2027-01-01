import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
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

const renderSettings = (state) => render(
  <MantineProvider>
    <MemoryRouter initialEntries={[{ pathname: '/reading-quiz', state }]}><ReadingQuizSettings /></MemoryRouter>
  </MantineProvider>
);

const pass = (bookId) => recordSession({
  bookId, level: 3, date: '2026-12-11', accuracy: 0.96, comp: 4, compMax: 4, passed: true, errors: [],
});

beforeEach(() => {
  localStorage.clear();
  navigateSpy.mockClear();
});

const showLevel3 = () => fireEvent.click(screen.getByRole('button', { name: /PM 3–5/ }));

describe('ReadingQuizSettings — choosing a book', () => {
  it('opens on the highest band (Green, PM 12–14) with its fourteen books', () => {
    renderSettings();
    expect(screen.getByRole('button', { name: /Green/ })).toHaveTextContent('PM 12–14');
    expect(screen.getByRole('button', { name: /The Lost Mitten/ })).toHaveTextContent('Book 23 · PM 13');
    expect(screen.getByRole('button', { name: /Pip's Sore Paw/ })).toHaveTextContent('Book 26 · PM 12');
    expect(screen.getByRole('button', { name: /The Whale Trip/ })).toHaveTextContent('Book 49 · PM 14');
    expect(screen.queryByRole('button', { name: /Pip and the Kitten/ })).toBeNull();
    expect(screen.getAllByTestId('book-cover')).toHaveLength(14);
  });

  it('lists the twenty-two Yellow (PM 6–8) books with their own levels', () => {
    renderSettings();
    fireEvent.click(screen.getByRole('button', { name: /Yellow/ }));
    expect(screen.getByRole('button', { name: /Pip and the Kitten/ })).toHaveTextContent('PM 8');
    expect(screen.getByRole('button', { name: /A Night in the Tent/ })).toHaveTextContent('PM 7');
    expect(screen.getByRole('button', { name: /Spiders/ })).toHaveTextContent('📘 知識');
    expect(screen.getAllByText('📘 知識')).toHaveLength(4);
    expect(screen.getAllByTestId('book-cover')).toHaveLength(22);
  });

  it('shows no band without books', () => {
    renderSettings();
    expect(screen.queryByRole('button', { name: /Blue/ })).toBeNull();
  });

  it('marks the non-fiction books on the Red shelf', () => {
    renderSettings();
    showLevel3();
    expect(screen.getByRole('button', { name: /Frogs/ })).toHaveTextContent('📘 知識');
    expect(screen.getByRole('button', { name: /Where Is Pip\?/ })).not.toHaveTextContent('知識');
    expect(screen.getAllByText('📘 知識')).toHaveLength(4);
  });

  it('shows every Red book as a choice with its cover', () => {
    renderSettings();
    showLevel3();
    for (const title of ['Where Is Pip?', 'Will It Float?', 'The Snowman']) {
      expect(screen.getByRole('button', { name: new RegExp(title.replace('?', '\\?')) })).toBeInTheDocument();
    }
    expect(screen.getAllByTestId('book-cover')).toHaveLength(14);
  });

  it('puts the suggested book first on the shelf and marks it', () => {
    pass('b1');
    renderSettings();
    showLevel3();
    const shelf = screen.getAllByTestId('book-cover').map(img => img.closest('button'));
    expect(shelf[0]).toHaveTextContent('Mia Can Help');
    expect(shelf[0]).toHaveTextContent('⭐ 建議');
    expect(shelf[1]).toHaveTextContent('Where Is Pip?');   // 其餘照編號
    expect(shelf[1]).toHaveTextContent('✅');
    expect(screen.getAllByText('⭐ 建議')).toHaveLength(1);
  });

  it('starts a book as soon as its cover is tapped, with no start button', () => {
    renderSettings();
    showLevel3();
    expect(screen.queryByRole('button', { name: /開始挑戰/ })).toBeNull();
    expect(navigateSpy).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /The Snowman/ }));
    expect(navigateSpy).toHaveBeenCalledTimes(1);
    expect(navigateSpy).toHaveBeenCalledWith('/reading-quiz/play', { state: { bookId: 'b5' } });
  });
});

describe('ReadingQuizSettings — coming back from a book', () => {
  const scrolled = vi.fn();
  beforeEach(() => {
    scrolled.mockClear();
    Element.prototype.scrollIntoView = function () { scrolled(this.textContent); };
  });
  afterEach(() => { delete Element.prototype.scrollIntoView; });

  it('reopens the shelf of that book and scrolls to it', () => {
    renderSettings({ bookId: 'b40' });
    expect(screen.getAllByTestId('book-cover')).toHaveLength(22);
    expect(scrolled).toHaveBeenCalledTimes(1);
    expect(scrolled.mock.calls[0][0]).toContain('Lost at the Store');
  });

  it('does not scroll back again when the child switches bands', () => {
    renderSettings({ bookId: 'b40' });
    showLevel3();
    fireEvent.click(screen.getByRole('button', { name: /Yellow/ }));
    expect(scrolled).toHaveBeenCalledTimes(1);
  });

  it('opens the highest band without scrolling when there is no book to return to', () => {
    renderSettings({ bookId: 'nope' });
    expect(screen.getByRole('button', { name: /The Lost Mitten/ })).toBeInTheDocument();
    expect(scrolled).not.toHaveBeenCalled();
  });
});
