import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { db } from './db/database';
import App from './App';

describe('nom-nom App (Hand-drawn UI, inline rename, & menu reorder)', () => {
  beforeEach(async () => {
    await db.items.clear();
    await db.lists.clear();
    await db.settings.clear();
  });

  it('adds items inline, reorders via 3-dots menu, disables Clear when unpurchased, and clears via menu', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('nom nom')).toBeInTheDocument();
      expect(screen.getByText('My Groceries')).toBeInTheDocument();
      expect(screen.getByText('Your basket is empty')).toBeInTheDocument();
    });

    // Top-right GitHub link
    const ghLink = screen.getByRole('link', { name: 'View nom-nom on GitHub' });
    expect(ghLink).toHaveAttribute(
      'href',
      'https://github.com/BhriguKumarDeka/nom-nom',
    );

    // Clear completed inside three-dots menu is disabled when list is empty
    fireEvent.click(screen.getByRole('button', { name: 'List options' }));
    const disabledClearItem = await screen.findByRole('menuitem', {
      name: 'Clear completed',
    });
    expect(disabledClearItem).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'List options' }));

    // Tapping + opens bare Notion-style inline input directly in the list
    fireEvent.click(screen.getByRole('button', { name: 'Add item' }));
    const inlineInput = await screen.findByLabelText('New grocery item');

    fireEvent.change(inlineInput, { target: { value: 'milk' } });
    fireEvent.keyDown(inlineInput, { key: 'Enter' });
    await waitFor(() => expect(screen.getByText('milk')).toBeInTheDocument());

    fireEvent.change(inlineInput, { target: { value: 'eggs' } });
    fireEvent.keyDown(inlineInput, { key: 'Enter' });
    await waitFor(() => expect(screen.getByText('eggs')).toBeInTheDocument());

    fireEvent.keyDown(inlineInput, { key: 'Escape' });

    // Reorder items via three-dots menu
    fireEvent.click(screen.getByRole('button', { name: 'List options' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Reorder items' }));

    const moveEggsUp = await screen.findByRole('button', { name: 'Move eggs up' });
    fireEvent.click(moveEggsUp);

    await waitFor(() => {
      const listItems = screen.getAllByRole('listitem');
      expect(listItems[0]).toHaveTextContent('eggs');
      expect(listItems[1]).toHaveTextContent('milk');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Done reordering' }));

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

    // Clear completed inside three-dots menu is now enabled
    fireEvent.click(screen.getByRole('button', { name: 'List options' }));
    const enabledClearItem = await screen.findByRole('menuitem', {
      name: 'Clear completed',
    });
    expect(enabledClearItem).toBeEnabled();
    fireEvent.click(enabledClearItem);

    await waitFor(() => {
      expect(screen.getByText('Clear completed items?')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Clear completed' }));

    await waitFor(() => {
      expect(screen.queryByText('milk')).not.toBeInTheDocument();
      expect(screen.getByText('eggs')).toBeInTheDocument();
    });
  });

  it('renames items inline without any popup modal', async () => {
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

    // No dialog opens — inline rename input appears right in the row
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const renameInput = await screen.findByLabelText('Rename bread');
    fireEvent.change(renameInput, { target: { value: 'sourdough bread' } });
    fireEvent.keyDown(renameInput, { key: 'Enter' });

    await waitFor(() => {
      expect(screen.getByText('sourdough bread')).toBeInTheDocument();
    });

    // Delete item and undo it
    const updatedRow = screen.getByRole('checkbox', { name: /sourdough bread/i });
    fireEvent.keyDown(updatedRow, { key: 'Delete' });

    await waitFor(() => {
      expect(screen.queryByText('sourdough bread')).not.toBeInTheDocument();
      expect(screen.getByText('Deleted sourdough bread')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));

    await waitFor(() => {
      expect(screen.getByText('sourdough bread')).toBeInTheDocument();
    });
  });

  it('pins lists in sidebar without metadata and shows Designed by Bhrigu footer in Settings', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('My Groceries')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Open lists and settings menu' }));

    await waitFor(() => {
      expect(screen.getByText('Lettuce organize')).toBeInTheDocument();
      expect(screen.getByText('My Lists')).toBeInTheDocument();
      expect(screen.queryByText('Empty')).not.toBeInTheDocument();
    });

    // Create a second list and pin it
    fireEvent.click(screen.getByRole('button', { name: 'New' }));
    const listNameInput = await screen.findByLabelText('List name');
    fireEvent.change(listNameInput, { target: { value: 'Bakery Run' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create list' }));

    await waitFor(() => {
      expect(screen.getByText('Bakery Run')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Open lists and settings menu' }));
    const pinButton = await screen.findByRole('button', { name: 'Pin Bakery Run' });
    fireEvent.click(pinButton);

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Unpin Bakery Run' }),
      ).toHaveAttribute('aria-pressed', 'true');
    });

    // Open Settings and verify footer & check updates button
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Check for app updates' }),
      ).toBeInTheDocument();
      expect(screen.getByText('Designed by Bhrigu')).toBeInTheDocument();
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

  it('walks through the 5-step interactive tour with sample item seeding and cleanup', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Your basket is empty')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Quick tour' }));

    await waitFor(() => {
      expect(screen.getByText('Tap + to type inline')).toBeInTheDocument();
      expect(screen.getByText('1 of 5')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => {
      expect(screen.getByText('Speak when hands are full')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => {
      expect(screen.getByText('Tap, hold, or swipe items')).toBeInTheDocument();
      expect(screen.getByText('fresh strawberries')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => {
      expect(screen.getByText('Reorder, number & clear')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => {
      expect(screen.getByText('Lists, themes & backups')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: "Let's shop!" }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.queryByText('fresh strawberries')).not.toBeInTheDocument();
      expect(screen.getByText('Your basket is empty')).toBeInTheDocument();
    });
  });

  it('persists toggled and cleared items across app remount/refresh', async () => {
    const firstMount = render(<App />);

    await waitFor(() => {
      expect(screen.getByText('My Groceries')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Add item' }));
    const inlineInput = await screen.findByLabelText('New grocery item');

    fireEvent.change(inlineInput, { target: { value: 'milk' } });
    fireEvent.keyDown(inlineInput, { key: 'Enter' });
    await waitFor(() => expect(screen.getByText('milk')).toBeInTheDocument());

    fireEvent.change(inlineInput, { target: { value: 'eggs' } });
    fireEvent.keyDown(inlineInput, { key: 'Enter' });
    await waitFor(() => expect(screen.getByText('eggs')).toBeInTheDocument());
    fireEvent.keyDown(inlineInput, { key: 'Escape' });

    // Toggle milk via pointer tap (simulating real click/tap) and clear completed
    const milkRow = screen.getByRole('checkbox', { name: /milk/i });
    fireEvent.keyDown(milkRow, { key: 'Enter' });
    await waitFor(() => expect(milkRow).toHaveAttribute('aria-checked', 'true'));

    fireEvent.click(screen.getByRole('button', { name: 'List options' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Clear completed' }));
    await waitFor(() =>
      expect(screen.getByText('Clear completed items?')).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Clear completed' }));

    await waitFor(() => {
      expect(screen.queryByText('milk')).not.toBeInTheDocument();
      expect(screen.getByText('eggs')).toBeInTheDocument();
    });

    // Unmount and remount to simulate full page refresh
    firstMount.unmount();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('eggs')).toBeInTheDocument();
    });
    expect(screen.queryByText('milk')).not.toBeInTheDocument();
  });

  it('imports a JSON list from the sidebar without replacing existing lists', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('My Groceries')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Open lists and settings menu' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Import JSON list' }));

    const textarea = await screen.findByLabelText('Or paste JSON');
    fireEvent.change(textarea, {
      target: {
        value: JSON.stringify({
          name: 'Sunday Brunch',
          items: ['pancakes', 'maple syrup'],
        }),
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Import list' }));

    await waitFor(() => {
      expect(screen.getByText('Sunday Brunch')).toBeInTheDocument();
      expect(screen.getByText('pancakes')).toBeInTheDocument();
      expect(screen.getByText('maple syrup')).toBeInTheDocument();
    });
  });
});
