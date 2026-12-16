import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../components/StarField', () => ({ default: () => null }));

import ReadingLog from '../games/reading-quiz/ReadingLog';
import { recordSession, loadLog } from '../utils/readingLog';

const renderLog = () => render(
  <MantineProvider><MemoryRouter><ReadingLog /></MemoryRouter></MantineProvider>
);

beforeEach(() => localStorage.clear());

describe('ReadingLog', () => {
  it('shows an empty state with no records', () => {
    renderLog();
    expect(screen.getByText('還沒有紀錄，讀完第一本書就會出現 📚')).toBeInTheDocument();
  });

  it('lists weak words, book results and passed count', () => {
    recordSession({ bookId: 'b1', level: 3, date: '2026-12-11', accuracy: 0.92, comp: 3, compMax: 4, passed: true, errors: ['said', 'Said'] });
    renderLog();
    expect(screen.getByText('said')).toBeInTheDocument();
    expect(screen.getByText('錯 2 次')).toBeInTheDocument();
    expect(screen.getByText('Where Is Pip?（PM 5）')).toBeInTheDocument();
    expect(screen.getByText(/92%/)).toBeInTheDocument();
    expect(screen.getByText('🔴 Red（PM 3–5）：過關 1 / 10 本')).toBeInTheDocument();
  });

  it('needs two taps to clear', () => {
    recordSession({ bookId: 'b1', level: 3, date: '2026-12-11', accuracy: 1, comp: 4, compMax: 4, passed: true, errors: ['see'] });
    renderLog();
    fireEvent.click(screen.getByRole('button', { name: '清除紀錄' }));
    expect(loadLog().sessions).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: '確定清除？' }));
    expect(loadLog().sessions).toHaveLength(0);
    expect(screen.getByText('還沒有紀錄，讀完第一本書就會出現 📚')).toBeInTheDocument();
  });
});
