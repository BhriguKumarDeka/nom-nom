import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { db } from './db/database';
import App from './App';

describe('nom-nom App (Hand-drawn UI & Notion-style inline add)', () => {
  beforeEach(async () => {
    await db.items.clear();
    await db.lists.clear();
    await db.settings.clear();
  });

  it('shows big sad mascot state, adds items inline like Notion via +, toggles strikethrough, and switches ordered/unordered', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('My Groceries')).toBeInTheDocument();
      expect(screen.getByText('Your basket is empty')).toBeInTheDocument();
    });

    // Tapping + opens Notion-style inline input directly in the list (no popup!)
    fireEvent.click(screen.getByRole('button', { name: 'Add item' }));
    const inlineInput = await screen.findByLabelText('New grocery item');

    fireEvent.change(inlineInput, { target: { value: 'milk' } });
    fireEvent.keyDown(inlineInput, { key: 'Enter' });

    await waitFor(() => {
      expect(screen.getByText('milk')).toBeInTheDocument();
    });

    // Stays focused on next inline item line
    fireEvent.change(inlineInput, { target: { value: 'eggs' } });
    fireEvent.keyDown(inlineInput, { key: 'Enter' });

    await waitFor(() => {
      expect(screen.getByText('eggs')).toBeInTheDocument();
      expect(screen.getByLabelText('2 remaining out of 2 items')).toHaveTextContent('2');
    });

    fireEvent.keyDown(inlineInput, { key: 'Escape' });

    // Toggle ordered list from the More options menu
    fireEvent.click(screen.getByRole('button', { name: 'List options' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Make ordered list' }));

    await waitFor(() => {
      expect(screen.getByText('1.')).toBeInTheDocument();
      expect(screen.getByText('2.')).toBeInTheDocument();
    });

    // Toggle milk via keyboard/tap
    const milkRow = screen.getByRole('checkbox', { name: /milk/i });
    fireEvent.keyDown(milkRow, { key: 'Enter' });

    await waitFor(() => {
      expect(milkRow).toHaveAttribute('aria-checked', 'true');
      expect(screen.getByLabelText('1 remaining out of 2 items')).toHaveTextContent('1/2');
    });

    // Clear completed requires confirmation
    fireEvent.click(screen.getByRole('button', { name: 'clear' }));
    await waitFor(() => {
      expect(screen.getByText('Clear completed items?')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Clear completed' }));

    await waitFor(() => {
      expect(screen.queryByText('milk')).not.toBeInTheDocument();
      expect(screen.getByText('eggs')).toBeInTheDocument();
    });
  });

  it('opens edit overlay on keyboard edit shortcut and saves changes', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('My Groceries')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Add item' }));
    const inlineInput = await screen.findByLabelText('New grocery item');
    fireEvent.change(inlineInput, { target: { value: 'bread' } });
    fireEvent.keyDown(inlineInput, { key: 'Enter' });
    await waitFor(() => expect(screen.getByText('bread')).toBeInTheDocument());
    fireEvent.keyDown(inlineInput, { key: 'Escape' });

    const breadRow = screen.getByRole('checkbox', { name: /bread/i });
    fireEvent.keyDown(breadRow, { key: 'e' });

    const editInput = await screen.findByLabelText('Item name');
    fireEvent.change(editInput, { target: { value: 'sourdough bread' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(screen.getByText('sourdough bread')).toBeInTheDocument();
    });
  });

  it('opens sidebar with "Lettuce organize" tagline, switches theme, and opens clean Settings with Install button', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('My Groceries')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Open lists and settings menu' }));

    await waitFor(() => {
      expect(screen.getByText('Lettuce organize')).toBeInTheDocument();
      expect(screen.getByText('My Lists')).toBeInTheDocument();
    });

    // Switch pastel theme in sidebar
    const sakuraBtn = screen.getByRole('button', { name: 'Theme: Sakura & Butter' });
    fireEvent.click(sakuraBtn);
    await waitFor(() => {
      expect(sakuraBtn).toHaveAttribute('aria-pressed', 'true');
    });

    // Open Settings
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Install nom-nom' })).toBeInTheDocument();
      expect(screen.getByText('v1.0.0')).toBeInTheDocument();
    });
  });

  it('opens voice overlay on mic tap and requires confirmation before adding transcript', async () => {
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
            0: { isFinal: true, length: 1, 0: { transcript: 'strawberries' } },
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

      fireEvent.click(screen.getByRole('button', { name: 'Add item using voice' }));

      const transcriptInput = await screen.findByLabelText('Recognized grocery item');
      expect(transcriptInput).toHaveValue('strawberries');
      expect(screen.queryByText('strawberries')).not.toBeInTheDocument();

      fireEvent.change(transcriptInput, { target: { value: 'fresh strawberries' } });
      fireEvent.click(screen.getByRole('button', { name: 'Confirm & Add' }));

      await waitFor(() => {
        expect(screen.getByText('fresh strawberries')).toBeInTheDocument();
      });
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
