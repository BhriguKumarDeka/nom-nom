import React, { useEffect, useState } from 'react';
import { WobblyButton } from '../design-system/HandDrawn';
import { BottomSheet } from './BottomSheet';

interface ListFormSheetProps {
  open: boolean;
  mode: 'create' | 'rename';
  initialName?: string;
  onClose: () => void;
  onSubmit: (name: string) => Promise<void>;
}

export function ListFormSheet({
  open,
  mode,
  initialName = '',
  onClose,
  onSubmit,
}: ListFormSheetProps) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(initialName);
      setError(null);
      setIsSaving(false);
    }
  }, [open, initialName]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSaving) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a name for your list.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await onSubmit(trimmed);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save list.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={mode === 'create' ? 'New shopping list' : 'Rename shopping list'}
      subtitle={
        mode === 'create'
          ? 'Keep separate lists for groceries, parties, or errands.'
          : 'Give this shopping list a new name.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="list-name-input"
            className="mb-1.5 block text-sm font-semibold"
            style={{ color: 'var(--nn-ink)' }}
          >
            List name
          </label>
          <input
            id="list-name-input"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g. Weekend Picnic"
            maxLength={60}
            style={{
              borderColor: 'var(--nn-border)',
              backgroundColor: 'var(--nn-bg)',
              color: 'var(--nn-ink)',
            }}
            className="nn-wobbly-input min-h-[46px] w-full border-2 px-4 py-2.5 text-base"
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

        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <WobblyButton
            tone="neutral"
            onClick={onClose}
            disabled={isSaving}
            className="min-h-[44px] px-5 py-2.5 text-sm"
          >
            Cancel
          </WobblyButton>
          <WobblyButton
            type="submit"
            tone="primary"
            disabled={isSaving}
            className="min-h-[44px] px-5 py-2.5 text-sm"
          >
            {isSaving
              ? 'Saving…'
              : mode === 'create'
                ? 'Create list'
                : 'Save name'}
          </WobblyButton>
        </div>
      </form>
    </BottomSheet>
  );
}
