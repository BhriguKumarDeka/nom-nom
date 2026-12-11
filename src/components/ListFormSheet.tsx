import React, { useEffect, useState } from 'react';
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
          ? 'Keep separate lists for weekly groceries, weekend hosting, or quick runs.'
          : 'Give this shopping list a new name.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="list-name-input"
            className="mb-1.5 block text-sm font-semibold text-[#493C35]"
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
            placeholder="e.g. Weekend Farmers Market"
            maxLength={60}
            className="min-h-[44px] w-full rounded-2xl border border-[#EFE6DA] bg-[#FFF9EF] px-4 py-2.5 text-base text-[#493C35] placeholder:text-[#887B70]"
          />
          {error && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-[#B84229]">
              {error}
            </p>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="min-h-[44px] rounded-2xl border border-[#EFE6DA] bg-[#FFF9EF] px-5 py-2.5 text-sm font-semibold text-[#493C35] transition-colors hover:bg-[#EFE6DA]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="min-h-[44px] rounded-2xl border border-[#E5C97B] bg-[#FFE49A] px-5 py-2.5 text-sm font-semibold text-[#493C35] transition-colors hover:bg-[#FAD97D] disabled:opacity-60"
          >
            {isSaving
              ? 'Saving…'
              : mode === 'create'
                ? 'Create list'
                : 'Save name'}
          </button>
        </div>
      </form>
    </BottomSheet>
  );
}
