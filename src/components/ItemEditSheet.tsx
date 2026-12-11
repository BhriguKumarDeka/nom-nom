import React, { useEffect, useState } from 'react';
import { Delete02Icon } from '@hugeicons/core-free-icons';
import { AppIcon } from '../design-system/AppIcon';
import { WobblyButton } from '../design-system/HandDrawn';
import type { ShoppingItem } from '../types/grocery';
import { BottomSheet } from './BottomSheet';

interface ItemEditSheetProps {
  item: ShoppingItem | null;
  onClose: () => void;
  onSave: (itemId: string, name: string) => Promise<void>;
  onDelete: (itemId: string) => Promise<void>;
}

export function ItemEditSheet({
  item,
  onClose,
  onSave,
  onDelete,
}: ItemEditSheetProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (item) {
      setName(item.name);
      setError(null);
    }
  }, [item]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!item || isSaving) return;

    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter an item name.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await onSave(item.id, trimmed);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save changes.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!item || isSaving) return;
    setIsSaving(true);
    try {
      await onDelete(item.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete item.');
      setIsSaving(false);
    }
  };

  return (
    <BottomSheet
      open={Boolean(item)}
      onClose={onClose}
      title="Edit item"
      subtitle="Update the item name or remove it."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="edit-item-name"
            className="mb-1.5 block text-sm font-semibold"
            style={{ color: 'var(--nn-ink)' }}
          >
            Item name
          </label>
          <input
            id="edit-item-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g. milk"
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

        <div className="flex items-center justify-between gap-3 pt-1">
          <WobblyButton
            tone="secondary"
            onClick={handleDelete}
            disabled={isSaving}
            className="min-h-[44px] px-4 py-2.5 text-sm"
          >
            <AppIcon icon={Delete02Icon} size={17} />
            <span>Delete</span>
          </WobblyButton>

          <div className="flex items-center gap-2">
            <WobblyButton
              tone="neutral"
              onClick={onClose}
              disabled={isSaving}
              className="min-h-[44px] px-4 py-2.5 text-sm"
            >
              Cancel
            </WobblyButton>
            <WobblyButton
              type="submit"
              tone="primary"
              disabled={isSaving}
              className="min-h-[44px] px-5 py-2.5 text-sm"
            >
              {isSaving ? 'Saving…' : 'Save'}
            </WobblyButton>
          </div>
        </div>
      </form>
    </BottomSheet>
  );
}
