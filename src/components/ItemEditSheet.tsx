import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { CATEGORIES, COMMON_UNITS } from '../data/categories';
import type { CategoryId, ShoppingItem } from '../types/grocery';
import { BottomSheet } from './BottomSheet';

interface ItemEditSheetProps {
  item: ShoppingItem | null;
  onClose: () => void;
  onSave: (
    itemId: string,
    patch: {
      name: string;
      quantity?: string;
      unit?: string;
      category: CategoryId;
    },
  ) => Promise<void>;
  onDelete: (itemId: string) => Promise<void>;
}

export function ItemEditSheet({
  item,
  onClose,
  onSave,
  onDelete,
}: ItemEditSheetProps) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('');
  const [category, setCategory] = useState<CategoryId>('other');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (item) {
      setName(item.name);
      setQuantity(item.quantity ?? '');
      setUnit(item.unit ?? '');
      setCategory(item.category);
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
      await onSave(item.id, {
        name: trimmed,
        quantity: quantity.trim(),
        unit: unit.trim(),
        category,
      });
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
      subtitle="Adjust name, quantity, unit, or aisle category."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="edit-item-name"
            className="mb-1.5 block text-sm font-semibold text-[#493C35]"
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
            placeholder="e.g. Milk"
            className="min-h-[44px] w-full rounded-2xl border border-[#EFE6DA] bg-[#FFF9EF] px-4 py-2.5 text-base text-[#493C35] placeholder:text-[#887B70]"
          />
          {error && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-[#B84229]">
              {error}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="edit-item-qty"
              className="mb-1.5 block text-sm font-semibold text-[#493C35]"
            >
              Quantity <span className="font-normal text-[#6B5E54]">(optional)</span>
            </label>
            <input
              id="edit-item-qty"
              type="text"
              inputMode="decimal"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="e.g. 2"
              className="min-h-[44px] w-full rounded-2xl border border-[#EFE6DA] bg-[#FFF9EF] px-4 py-2.5 text-base text-[#493C35] placeholder:text-[#887B70]"
            />
          </div>

          <div>
            <label
              htmlFor="edit-item-unit"
              className="mb-1.5 block text-sm font-semibold text-[#493C35]"
            >
              Unit <span className="font-normal text-[#6B5E54]">(optional)</span>
            </label>
            <input
              id="edit-item-unit"
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="e.g. litres"
              className="min-h-[44px] w-full rounded-2xl border border-[#EFE6DA] bg-[#FFF9EF] px-4 py-2.5 text-base text-[#493C35] placeholder:text-[#887B70]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" aria-label="Quick unit suggestions">
          {COMMON_UNITS.slice(0, 8).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setUnit((prev) => (prev === preset ? '' : preset))}
              className={`min-h-[32px] rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                unit === preset
                  ? 'border-[#493C35] bg-[#FFE49A] text-[#493C35]'
                  : 'border-[#EFE6DA] bg-[#FFF9EF] text-[#6B5E54] hover:bg-[#EFE6DA]/60'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>

        <fieldset>
          <legend className="mb-2 block text-sm font-semibold text-[#493C35]">
            Category
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {CATEGORIES.map((cat) => {
              const selected = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  aria-pressed={selected}
                  className={`flex min-h-[42px] items-center gap-2 rounded-2xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                    selected
                      ? 'border-[#493C35] bg-[#FFE49A] text-[#493C35]'
                      : 'border-[#EFE6DA] bg-[#FFF9EF] text-[#493C35] hover:bg-[#EFE6DA]/60'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: cat.dotColor }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={handleDelete}
            disabled={isSaving}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-[#F28B72] bg-[#FDE4DE] px-4 py-2.5 text-sm font-semibold text-[#6E2A1E] transition-colors hover:bg-[#F9D0C6] disabled:opacity-60"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Delete</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="min-h-[44px] rounded-2xl border border-[#EFE6DA] bg-[#FFF9EF] px-4 py-2.5 text-sm font-semibold text-[#493C35] transition-colors hover:bg-[#EFE6DA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[44px] rounded-2xl border border-[#E5C97B] bg-[#FFE49A] px-5 py-2.5 text-sm font-semibold text-[#493C35] transition-colors hover:bg-[#FAD97D] disabled:opacity-60"
            >
              {isSaving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </form>
    </BottomSheet>
  );
}
