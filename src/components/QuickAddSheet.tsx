import React, { useEffect, useRef, useState } from 'react';
import { Add01Icon } from '@hugeicons/core-free-icons';
import { AppIcon } from '../design-system/AppIcon';
import { WobblyButton } from '../design-system/HandDrawn';
import { BottomSheet } from './BottomSheet';

interface QuickAddSheetProps {
  open: boolean;
  onClose: () => void;
  onAdd: (name: string) => Promise<boolean>;
}

export function QuickAddSheet({ open, onClose, onAdd }: QuickAddSheetProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setName('');
      setError(null);
      setIsAdding(false);
      const t = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isAdding) return;

    const trimmed = name.trim();
    if (!trimmed) {
      setError('Type an item name first.');
      inputRef.current?.focus();
      return;
    }

    setIsAdding(true);
    setError(null);
    try {
      const ok = await onAdd(trimmed);
      if (ok) {
        setName('');
        inputRef.current?.focus();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add item.');
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Add to list"
      subtitle="Press Enter to keep adding items quickly."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="quick-add-sheet-input" className="sr-only">
            Item name
          </label>
          <input
            ref={inputRef}
            id="quick-add-sheet-input"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g. milk, eggs, strawberries…"
            autoComplete="off"
            style={{
              borderColor: 'var(--nn-border)',
              backgroundColor: 'var(--nn-bg)',
              color: 'var(--nn-ink)',
            }}
            className="nn-wobbly-input min-h-[48px] w-full border-2 px-4 py-3 text-base"
          />
          {error && (
            <p
              role="alert"
              className="mt-1.5 text-xs font-medium"
              style={{ color: 'var(--nn-secondary-ink)' }}
            >
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5">
          <WobblyButton
            tone="neutral"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2.5 text-sm"
          >
            Done
          </WobblyButton>
          <WobblyButton
            type="submit"
            tone="primary"
            disabled={isAdding}
            className="min-h-[44px] px-5 py-2.5 text-sm"
          >
            <AppIcon icon={Add01Icon} size={18} />
            <span>{isAdding ? 'Adding…' : 'Add'}</span>
          </WobblyButton>
        </div>
      </form>
    </BottomSheet>
  );
}
