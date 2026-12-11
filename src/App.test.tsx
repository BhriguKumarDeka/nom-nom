import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { db } from './db/database';
import App from './App';

describe('nom-nom App', () => {
  beforeEach(async () => {
    await db.items.clear();
    await db.lists.clear();
    await db.settings.clear();
  });

  it('creates a default list on first launch and supports quick-add, check-off, and clear completed', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('My Groceries')).toBeInTheDocument();
    });

    const input = screen.getByPlaceholderText(/Add milk, bread, apples/i);
    const addButton = screen.getByRole('button', { name: 'Add item' });

    fireEvent.change(input, { target: { value: 'Milk' } });
    fireEvent.click(addButton);

    await waitFor(() => {
      expect(screen.getByText('Milk')).toBeInTheDocument();
    });

    fireEvent.change(input, { target: { value: 'Apples' } });
    fireEvent.click(addButton);

    await waitFor(() => {
      expect(screen.getByText('Apples')).toBeInTheDocument();
      expect(screen.getByText('0 of 2 bought')).toBeInTheDocument();
    });

    // Mark Milk as purchased
    const milkCheckbox = screen.getByRole('checkbox', {
      name: 'Mark Milk as purchased',
    });
    fireEvent.click(milkCheckbox);

    await waitFor(() => {
      expect(screen.getByText('1 of 2 bought')).toBeInTheDocument();
      expect(screen.getByText('Purchased (1)')).toBeInTheDocument();
    });

    // Clear completed requires confirmation
    fireEvent.click(screen.getByRole('button', { name: 'Clear completed' }));
    await waitFor(() => {
      expect(screen.getByText('Clear completed items?')).toBeInTheDocument();
    });

    const dialog = screen.getByRole('dialog');
    const confirmClearBtn = dialog.querySelectorAll('button');
    // Confirm button is the last button inside ConfirmSheet
    fireEvent.click(confirmClearBtn[confirmClearBtn.length - 1]);

    await waitFor(() => {
      expect(screen.queryByText('Milk')).not.toBeInTheDocument();
      expect(screen.getByText('Apples')).toBeInTheDocument();
    });
  });

  it('navigates across the three screens and creates/switches lists', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('My Groceries')).toBeInTheDocument();
    });

    // Navigate to My Lists (pick first matching nav button)
    const myListsButtons = screen.getAllByRole('button', { name: 'My Lists' });
    fireEvent.click(myListsButtons[0]);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'My Lists' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'New list' }));
    const listNameInput = await screen.findByLabelText('List name');
    fireEvent.change(listNameInput, { target: { value: 'Bakery Run' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create list' }));

    await waitFor(() => {
      expect(screen.getByText('Bakery Run')).toBeInTheDocument();
    });

    // Navigate to Settings
    const settingsButtons = screen.getAllByRole('button', { name: 'Settings' });
    fireEvent.click(settingsButtons[0]);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
      expect(screen.getByText('v1.0.0')).toBeInTheDocument();
    });
  });

  it('requires user confirmation before adding voice transcript', async () => {
    class MockSpeechRecognition {
      lang = 'en-US';
      interimResults = true;
      continuous = false;
      maxAlternatives = 1;
      onstart: (() => void) | null = null;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        this.onstart?.();
        this.onresult?.({
          results: {
            length: 1,
            0: { isFinal: true, length: 1, 0: { transcript: 'Strawberries' } },
          },
        });
        this.onend?.();
      }
      stop() {
        this.onend?.();
      }
      abort() {}
    }

    vi.stubGlobal('SpeechRecognition', MockSpeechRecognition);

    try {
      render(<App />);
      await waitFor(() => {
        expect(screen.getByText('My Groceries')).toBeInTheDocument();
      });

      const micButton = screen.getByRole('button', {
        name: 'Add item using voice',
      });
      fireEvent.click(micButton);

      const transcriptInput = await screen.findByLabelText(
        'Recognized grocery item',
      );
      expect(transcriptInput).toHaveValue('Strawberries');
      // Not added yet until confirmed
      expect(screen.queryByText('Strawberries')).not.toBeInTheDocument();

      fireEvent.change(transcriptInput, {
        target: { value: 'Fresh Strawberries' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Confirm & Add' }));

      await waitFor(() => {
        expect(screen.getByText('Fresh Strawberries')).toBeInTheDocument();
      });
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
