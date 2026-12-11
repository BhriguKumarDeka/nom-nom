import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Mic,
  MicOff,
  Pencil,
  Plus,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { CATEGORIES, CATEGORY_MAP, COMMON_UNITS } from '../data/categories';
import type {
  AppSettings,
  CategoryId,
  ShoppingItem,
  ShoppingList,
} from '../types/grocery';
import { useVoiceInput } from '../hooks/useVoiceInput';
import {
  AllDoneIllustration,
  EmptyBasketIllustration,
} from '../components/NomNomIllustrations';
import { ConfirmSheet } from '../components/ConfirmSheet';
import { ItemEditSheet } from '../components/ItemEditSheet';
import { ListSwitcherSheet } from '../components/ListSwitcherSheet';

interface ShoppingListScreenProps {
  activeList: ShoppingList | undefined;
  lists: ShoppingList[];
  allItems: ShoppingItem[];
  settings: AppSettings;
  onSelectList: (listId: string) => Promise<void>;
  onOpenCreateList: () => void;
  onAddItem: (input: {
    listId: string;
    name: string;
    quantity?: string;
    unit?: string;
  }) => Promise<void>;
  onUpdateItem: (
    itemId: string,
    patch: {
      name?: string;
      quantity?: string;
      unit?: string;
      category?: CategoryId;
      isPurchased?: boolean;
    },
  ) => Promise<void>;
  onTogglePurchased: (itemId: string) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
  onClearCompleted: (listId: string) => Promise<void>;
  onAnnounce: (message: string) => void;
}

export function ShoppingListScreen({
  activeList,
  lists,
  allItems,
  settings,
  onSelectList,
  onOpenCreateList,
  onAddItem,
  onUpdateItem,
  onTogglePurchased,
  onDeleteItem,
  onClearCompleted,
  onAnnounce,
}: ShoppingListScreenProps) {
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('');
  const [showQtyRow, setShowQtyRow] = useState(false);
  const [inputError, setInputError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const [showPurchased, setShowPurchased] = useState(true);
  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const lastAddRef = useRef<{ text: string; time: number }>({
    text: '',
    time: 0,
  });

  const voice = useVoiceInput();

  const listItems = useMemo(() => {
    if (!activeList) return [];
    return allItems.filter((item) => item.listId === activeList.id);
  }, [activeList, allItems]);

  const unpurchasedItems = useMemo(
    () =>
      listItems
        .filter((item) => !item.isPurchased)
        .sort((a, b) => b.createdAt - a.createdAt),
    [listItems],
  );

  const purchasedItems = useMemo(
    () =>
      listItems
        .filter((item) => item.isPurchased)
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [listItems],
  );

  const groupedUnpurchased = useMemo(() => {
    const groups: Array<{
      category: (typeof CATEGORIES)[number];
      items: ShoppingItem[];
    }> = [];

    for (const category of CATEGORIES) {
      const matched = unpurchasedItems.filter(
        (item) => item.category === category.id,
      );
      if (matched.length > 0) {
        groups.push({ category, items: matched });
      }
    }
    return groups;
  }, [unpurchasedItems]);

  const totalCount = listItems.length;
  const purchasedCount = purchasedItems.length;
  const progressPercent =
    totalCount > 0 ? Math.round((purchasedCount / totalCount) * 100) : 0;

  const commitAddItem = async (
    rawName: string,
    rawQty?: string,
    rawUnit?: string,
  ): Promise<boolean> => {
    if (!activeList || isAdding) return false;
    const trimmed = rawName.trim();
    if (!trimmed) {
      setInputError('Type an item name before adding.');
      inputRef.current?.focus();
      return false;
    }

    const now = Date.now();
    if (
      lastAddRef.current.text.toLowerCase() === trimmed.toLowerCase() &&
      now - lastAddRef.current.time < 450
    ) {
      return false;
    }

    lastAddRef.current = { text: trimmed, time: now };
    setIsAdding(true);
    setInputError(null);

    try {
      await onAddItem({
        listId: activeList.id,
        name: trimmed,
        quantity: rawQty?.trim() || undefined,
        unit: rawUnit?.trim() || undefined,
      });
      onAnnounce(`Added ${trimmed} to ${activeList.name}`);
      return true;
    } catch (err) {
      setInputError(
        err instanceof Error ? err.message : 'Could not add item. Please try again.',
      );
      return false;
    } finally {
      setIsAdding(false);
    }
  };

  const handleQuickAddSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const ok = await commitAddItem(itemName, quantity, unit);
    if (ok) {
      setItemName('');
      setQuantity('');
      setUnit('');
      inputRef.current?.focus();
    }
  };

  const handleVoiceConfirm = async (event: React.FormEvent) => {
    event.preventDefault();
    const ok = await commitAddItem(voice.transcript);
    if (ok) {
      voice.clearReview();
    }
  };

  const handleClearCompleted = async () => {
    if (!activeList || isClearing) return;
    setIsClearing(true);
    try {
      await onClearCompleted(activeList.id);
      setClearConfirmOpen(false);
    } finally {
      setIsClearing(false);
    }
  };

  const isCompact = settings.density === 'compact';

  if (!activeList) {
    return (
      <div className="rounded-3xl border border-[#EFE6DA] bg-[#FFFCF7] p-8 text-center">
        <p className="font-display text-lg font-semibold text-[#493C35]">
          Loading your shopping list…
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Current list header & progress */}
      <section
        aria-label="Current shopping list summary"
        className="rounded-3xl border border-[#EFE6DA] bg-[#FFFCF7] p-4 shadow-xs sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSwitcherOpen(true)}
            aria-label={`Current list: ${activeList.name}. Tap to switch lists`}
            className="group inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-2xl border border-[#EFE6DA] bg-[#FFF9EF] px-3.5 py-2 text-left transition-colors hover:border-[#493C35]/40 hover:bg-[#FFE49A]/40"
          >
            <span className="truncate font-display text-xl font-semibold text-[#493C35]">
              {activeList.name}
            </span>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-[#6B5E54] transition-transform group-hover:translate-y-0.5"
              aria-hidden="true"
            />
          </button>

          <div className="flex items-center gap-2 text-xs font-semibold text-[#6B5E54]">
            {totalCount === 0 ? (
              <span className="rounded-full bg-[#FFF9EF] px-3 py-1.5 border border-[#EFE6DA]">
                Ready to shop
              </span>
            ) : (
              <span className="rounded-full border border-[#B9D4AE] bg-[#E9F2E4] px-3 py-1.5 text-[#35522B]">
                {purchasedCount} of {totalCount} bought
              </span>
            )}
          </div>
        </div>

        {totalCount > 0 && (
          <div className="mt-3.5">
            <div
              role="progressbar"
              aria-label="Shopping progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
              className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFE6DA]"
            >
              <motion.div
                className="h-full rounded-full bg-[#B9D4AE]"
                initial={false}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Quick-add & voice input */}
      <section
        aria-label="Add grocery item"
        className="rounded-3xl border border-[#EFE6DA] bg-[#FFFCF7] p-4 shadow-xs sm:p-5"
      >
        <form onSubmit={handleQuickAddSubmit} className="space-y-2.5">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <label htmlFor="quick-add-input" className="sr-only">
                Add a grocery item
              </label>
              <input
                ref={inputRef}
                id="quick-add-input"
                type="text"
                value={itemName}
                onChange={(e) => {
                  setItemName(e.target.value);
                  if (inputError) setInputError(null);
                }}
                placeholder="Add milk, bread, apples…"
                autoComplete="off"
                className="min-h-[48px] w-full rounded-2xl border border-[#EFE6DA] bg-[#FFF9EF] px-4 py-3 text-base text-[#493C35] placeholder:text-[#887B70] transition-colors focus:border-[#493C35]"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                if (voice.status === 'listening') {
                  voice.stop();
                } else {
                  voice.start();
                }
              }}
              aria-label={
                voice.status === 'listening'
                  ? 'Stop listening'
                  : voice.isSupported
                    ? 'Add item using voice'
                    : 'Voice input unavailable info'
              }
              aria-pressed={voice.status === 'listening'}
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border transition-colors ${
                voice.status === 'listening'
                  ? 'border-[#E57358] bg-[#F28B72] text-[#493C35]'
                  : voice.isSupported
                    ? 'border-[#EFE6DA] bg-[#FFF9EF] text-[#493C35] hover:bg-[#F1ECFA]'
                    : 'border-[#EFE6DA] bg-[#FFF9EF] text-[#887B70] hover:bg-[#EFE6DA]/60'
              }`}
            >
              {voice.status === 'listening' ? (
                <Square className="h-4 w-4 fill-current" aria-hidden="true" />
              ) : voice.isSupported ? (
                <Mic className="h-5 w-5" aria-hidden="true" />
              ) : (
                <MicOff className="h-5 w-5" aria-hidden="true" />
              )}
            </button>

            <button
              type="submit"
              disabled={isAdding}
              aria-label="Add item"
              className="inline-flex h-12 shrink-0 items-center gap-1.5 rounded-2xl border border-[#E5C97B] bg-[#FFE49A] px-4 font-semibold text-[#493C35] transition-colors hover:bg-[#FAD97D] active:scale-[0.98] disabled:opacity-60"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>

          {/* Optional quantity & unit expander */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowQtyRow((prev) => !prev)}
              aria-expanded={showQtyRow}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#EFE6DA] bg-[#FFF9EF] px-3 py-1 text-xs font-medium text-[#6B5E54] transition-colors hover:bg-[#EFE6DA]/50 hover:text-[#493C35]"
            >
              <span>{showQtyRow ? 'Hide qty & unit' : '+ Qty & unit (optional)'}</span>
            </button>

            {inputError && (
              <p role="alert" className="text-xs font-medium text-[#B84229]">
                {inputError}
              </p>
            )}
          </div>

          <AnimatePresence initial={false}>
            {showQtyRow && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="space-y-2 pt-1">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="quick-qty-input" className="sr-only">
                        Quantity (optional)
                      </label>
                      <input
                        id="quick-qty-input"
                        type="text"
                        inputMode="decimal"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        placeholder="Qty (e.g. 2)"
                        className="min-h-[42px] w-full rounded-xl border border-[#EFE6DA] bg-[#FFF9EF] px-3 py-2 text-sm text-[#493C35] placeholder:text-[#887B70]"
                      />
                    </div>
                    <div>
                      <label htmlFor="quick-unit-input" className="sr-only">
                        Unit (optional)
                      </label>
                      <input
                        id="quick-unit-input"
                        type="text"
                        value={unit}
                        onChange={(e) => setUnit(e.target.value)}
                        placeholder="Unit (e.g. litres)"
                        className="min-h-[42px] w-full rounded-xl border border-[#EFE6DA] bg-[#FFF9EF] px-3 py-2 text-sm text-[#493C35] placeholder:text-[#887B70]"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {COMMON_UNITS.slice(0, 6).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          setUnit((prev) => (prev === preset ? '' : preset))
                        }
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                          unit === preset
                            ? 'border-[#493C35] bg-[#FFE49A] text-[#493C35]'
                            : 'border-[#EFE6DA] bg-[#FFF9EF] text-[#6B5E54] hover:bg-[#EFE6DA]/60'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>

        {/* Voice listening state */}
        {voice.status === 'listening' && (
          <div
            role="status"
            aria-live="polite"
            className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-[#F28B72] bg-[#FDE4DE]/70 px-3.5 py-2.5"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-[#B84229]" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#493C35]">
                  Listening… speak an item name
                </p>
                {voice.transcript && (
                  <p className="truncate text-xs text-[#6B5E54]">
                    Heard: “{voice.transcript}”
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={voice.stop}
              className="min-h-[36px] shrink-0 rounded-xl border border-[#493C35]/30 bg-[#FFFCF7] px-3 py-1 text-xs font-semibold text-[#493C35]"
            >
              Done
            </button>
          </div>
        )}

        {/* Voice transcript confirmation & edit bar (FR-09) */}
        {voice.status === 'review' && (
          <form
            onSubmit={handleVoiceConfirm}
            className="mt-3 space-y-2.5 rounded-2xl border border-[#D8CCF2] bg-[#F1ECFA]/70 p-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#45356B]">
                Voice transcript — review or edit before adding:
              </p>
              <button
                type="button"
                onClick={voice.clearReview}
                aria-label="Discard voice transcript"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#493C35] hover:bg-[#D8CCF2]/60"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <label htmlFor="voice-transcript-input" className="sr-only">
                Recognized grocery item
              </label>
              <input
                id="voice-transcript-input"
                type="text"
                value={voice.transcript}
                onChange={(e) => voice.setTranscript(e.target.value)}
                className="min-h-[44px] flex-1 rounded-xl border border-[#D8CCF2] bg-[#FFFCF7] px-3.5 py-2 text-sm text-[#493C35]"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={voice.clearReview}
                  className="min-h-[44px] flex-1 rounded-xl border border-[#EFE6DA] bg-[#FFFCF7] px-3.5 py-2 text-xs font-semibold text-[#493C35] sm:flex-initial"
                >
                  Discard
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] flex-1 rounded-xl border border-[#E5C97B] bg-[#FFE49A] px-4 py-2 text-xs font-semibold text-[#493C35] sm:flex-initial"
                >
                  Confirm & Add
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Voice error / unsupported notice */}
        {(voice.status === 'error' ||
          (voice.status === 'unsupported' && voice.errorMessage)) &&
          voice.errorMessage && (
            <div
              role="status"
              className="mt-3 flex items-start justify-between gap-2 rounded-2xl border border-[#EFE6DA] bg-[#FFF9EF] px-3.5 py-2.5 text-xs text-[#6B5E54]"
            >
              <p>{voice.errorMessage}</p>
              <button
                type="button"
                onClick={voice.clearReview}
                aria-label="Dismiss voice message"
                className="shrink-0 rounded-full p-1 text-[#493C35] hover:bg-[#EFE6DA]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
      </section>

      {/* Empty state: zero items */}
      {totalCount === 0 && (
        <section className="flex flex-col items-center rounded-3xl border border-[#EFE6DA] bg-[#FFFCF7] px-6 py-10 text-center">
          <EmptyBasketIllustration className="h-28 w-28" />
          <h2 className="mt-3 font-display text-xl font-semibold text-[#493C35]">
            Your basket is empty
          </h2>
          <p className="mt-1 max-w-xs text-sm text-[#6B5E54]">
            Type an item above or tap the mic to start building your list in seconds.
          </p>
        </section>
      )}

      {/* All items purchased celebration state */}
      {totalCount > 0 && unpurchasedItems.length === 0 && (
        <section className="flex flex-col items-center rounded-3xl border border-[#B9D4AE] bg-[#E9F2E4]/65 px-6 py-8 text-center">
          <AllDoneIllustration className="h-24 w-24" />
          <h2 className="mt-2 font-display text-xl font-semibold text-[#493C35]">
            Everything is in the bag!
          </h2>
          <p className="mt-1 text-sm text-[#35522B]">
            All {totalCount} {totalCount === 1 ? 'item' : 'items'} checked off.
          </p>
        </section>
      )}

      {/* Category-grouped unpurchased items */}
      {groupedUnpurchased.length > 0 && (
        <section aria-label="Items to buy" className="space-y-3">
          {groupedUnpurchased.map(({ category, items }) => (
            <div
              key={category.id}
              className="rounded-3xl border border-[#EFE6DA] bg-[#FFFCF7] p-3.5 shadow-xs sm:p-4"
            >
              <div className="mb-2 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: category.dotColor }}
                    aria-hidden="true"
                  />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#6B5E54]">
                    {category.label}
                  </h2>
                </div>
                <span className="rounded-full bg-[#FFF9EF] px-2 py-0.5 text-xs font-semibold text-[#6B5E54] border border-[#EFE6DA]">
                  {items.length}
                </span>
              </div>

              <ul className="divide-y divide-[#EFE6DA]/80">
                <AnimatePresence initial={false}>
                  {items.map((item) => {
                    const qtyUnit = [item.quantity, item.unit]
                      .filter(Boolean)
                      .join(' ');
                    const catMeta = CATEGORY_MAP[item.category];

                    return (
                      <motion.li
                        key={item.id}
                        layout
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.16 }}
                        className={`flex items-center gap-2.5 ${
                          isCompact ? 'py-1.5' : 'py-2.5'
                        }`}
                      >
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={false}
                          aria-label={`Mark ${item.name} as purchased`}
                          onClick={() => onTogglePurchased(item.id)}
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-colors hover:bg-[#FFF9EF]"
                        >
                          <span className="flex h-6 w-6 items-center justify-center rounded-lg border-2 border-[#887B70] bg-[#FFF9EF] transition-colors" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditingItem(item)}
                          className="flex min-h-[44px] min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 rounded-xl px-1.5 py-1 text-left transition-colors hover:bg-[#FFF9EF]"
                        >
                          <span className="truncate text-base font-medium text-[#493C35]">
                            {item.name}
                          </span>
                          {qtyUnit && (
                            <span className="rounded-full border border-[#EFE6DA] bg-[#FFF9EF] px-2.5 py-0.5 text-xs font-semibold text-[#6B5E54]">
                              {qtyUnit}
                            </span>
                          )}
                          {settings.showCategoryBadges && (
                            <span
                              className={`hidden rounded-full border px-2 py-0.5 text-[11px] font-medium sm:inline-flex ${catMeta.badgeBg}`}
                            >
                              {catMeta.shortLabel}
                            </span>
                          )}
                        </button>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingItem(item)}
                            aria-label={`Edit ${item.name}`}
                            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#6B5E54] transition-colors hover:bg-[#FFF9EF] hover:text-[#493C35]"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteItem(item.id)}
                            aria-label={`Delete ${item.name}`}
                            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#6B5E54] transition-colors hover:bg-[#FDE4DE] hover:text-[#B84229]"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ul>
            </div>
          ))}
        </section>
      )}

      {/* Collapsible purchased items section */}
      {purchasedItems.length > 0 && (
        <section
          aria-label="Purchased items"
          className="rounded-3xl border border-[#EFE6DA] bg-[#FFFCF7]/90 p-3.5 sm:p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowPurchased((prev) => !prev)}
              aria-expanded={showPurchased}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl px-2 py-1.5 text-sm font-semibold text-[#493C35] transition-colors hover:bg-[#FFF9EF]"
            >
              {showPurchased ? (
                <ChevronDown className="h-4 w-4 text-[#6B5E54]" aria-hidden="true" />
              ) : (
                <ChevronRight className="h-4 w-4 text-[#6B5E54]" aria-hidden="true" />
              )}
              <Sparkles className="h-4 w-4 text-[#6E9B5B]" aria-hidden="true" />
              <span>Purchased ({purchasedItems.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setClearConfirmOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border border-[#EFE6DA] bg-[#FFF9EF] px-3.5 py-1.5 text-xs font-semibold text-[#B84229] transition-colors hover:border-[#F28B72] hover:bg-[#FDE4DE]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear completed</span>
            </button>
          </div>

          <AnimatePresence initial={false}>
            {showPurchased && (
              <motion.ul
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-1 divide-y divide-[#EFE6DA]/70 overflow-hidden"
              >
                {purchasedItems.map((item) => {
                  const qtyUnit = [item.quantity, item.unit]
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <li
                      key={item.id}
                      className={`flex items-center gap-2.5 ${
                        isCompact ? 'py-1.5' : 'py-2'
                      }`}
                    >
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={true}
                        aria-label={`Uncheck ${item.name} (purchased)`}
                        onClick={() => onTogglePurchased(item.id)}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-colors hover:bg-[#FFF9EF]"
                      >
                        <span className="flex h-6 w-6 items-center justify-center rounded-lg border-2 border-[#7EA96C] bg-[#B9D4AE] text-[#35522B]">
                          <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditingItem(item)}
                        className="flex min-h-[44px] min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 rounded-xl px-1.5 py-1 text-left transition-colors hover:bg-[#FFF9EF]"
                      >
                        <span className="truncate text-base text-[#6B5E54] line-through">
                          {item.name}
                        </span>
                        <span className="sr-only">(purchased)</span>
                        {qtyUnit && (
                          <span className="rounded-full border border-[#EFE6DA] bg-[#FFF9EF] px-2.5 py-0.5 text-xs text-[#887B70] line-through">
                            {qtyUnit}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        aria-label={`Delete ${item.name}`}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#887B70] transition-colors hover:bg-[#FDE4DE] hover:text-[#B84229]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </motion.ul>
            )}
          </AnimatePresence>
        </section>
      )}

      {/* Secondary sheets */}
      <ItemEditSheet
        item={editingItem}
        onClose={() => setEditingItem(null)}
        onSave={async (id, patch) => {
          await onUpdateItem(id, patch);
          onAnnounce(`Updated ${patch.name}`);
        }}
        onDelete={async (id) => {
          await onDeleteItem(id);
          onAnnounce('Item deleted');
        }}
      />

      <ListSwitcherSheet
        open={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
        lists={lists}
        items={allItems}
        activeListId={activeList.id}
        onSelectList={onSelectList}
        onCreateListClick={onOpenCreateList}
      />

      <ConfirmSheet
        open={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={handleClearCompleted}
        title="Clear completed items?"
        description={`This will remove ${purchasedItems.length} purchased ${
          purchasedItems.length === 1 ? 'item' : 'items'
        } from "${activeList.name}". Unpurchased items will stay on your list.`}
        confirmLabel="Clear completed"
        isBusy={isClearing}
      />
    </div>
  );
}
