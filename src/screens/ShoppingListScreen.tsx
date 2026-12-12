import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Add01Icon,
  ArrowDown01Icon,
  ArrowUpDownIcon,
  Compass01Icon,
  Delete02Icon,
  GithubIcon,
  HelpCircleIcon,
  LeftToRightListBulletIcon,
  LeftToRightListNumberIcon,
  Mic01Icon,
  MicOff01Icon,
  MoreHorizontalIcon,
  WifiOff01Icon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../design-system/AppIcon';
import { WobblyButton } from '../design-system/HandDrawn';
import { useVoiceInput } from '../hooks/useVoiceInput';
import type { AppSettings, ShoppingItem, ShoppingList } from '../types/grocery';
import { ConfirmSheet } from '../components/ConfirmSheet';
import { InteractiveGroceryItem } from '../components/InteractiveGroceryItem';
import { ListSwitcherSheet } from '../components/ListSwitcherSheet';
import { VoiceOverlay } from '../components/VoiceOverlay';

interface ShoppingListScreenProps {
  activeList: ShoppingList | undefined;
  lists: ShoppingList[];
  allItems: ShoppingItem[];
  settings: AppSettings;
  isOnline: boolean;
  onOpenSidebar: () => void;
  onOpenTour: () => void;
  onSelectList: (listId: string) => void;
  onOpenCreateList: () => void;
  onToggleListOrdered: (listId: string, isOrdered: boolean) => void;
  onAddItem: (input: { listId: string; name: string }) => Promise<void>;
  onUpdateItem: (itemId: string, name: string) => Promise<void>;
  onTogglePurchased: (itemId: string) => void;
  onReorderItems: (listId: string, orderedIds: string[]) => void;
  onDeleteItem: (itemId: string) => void;
  onClearCompleted: (listId: string) => Promise<void>;
  onAnnounce: (message: string) => void;
}

export function ShoppingListScreen({
  activeList,
  lists,
  allItems,
  settings,
  isOnline,
  onOpenSidebar,
  onOpenTour,
  onSelectList,
  onOpenCreateList,
  onToggleListOrdered,
  onAddItem,
  onUpdateItem,
  onTogglePurchased,
  onReorderItems,
  onDeleteItem,
  onClearCompleted,
  onAnnounce,
}: ShoppingListScreenProps) {
  // Notion-style inline adding
  const [isInlineAdding, setIsInlineAdding] = useState(false);
  const [inlineDraft, setInlineDraft] = useState('');
  const inlineInputRef = useRef<HTMLInputElement>(null);

  // Inline hold-to-rename item id & 3-dots reorder mode
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [isReordering, setIsReordering] = useState(false);

  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  const [voiceOpen, setVoiceOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const lastAddRef = useRef<{ text: string; time: number }>({
    text: '',
    time: 0,
  });

  const voice = useVoiceInput();

  const sortedItems = useMemo(() => {
    if (!activeList) return [];
    return allItems
      .filter((item) => item.listId === activeList.id)
      .sort(
        (a, b) =>
          (a.sortOrder ?? a.createdAt) - (b.sortOrder ?? b.createdAt) ||
          a.createdAt - b.createdAt,
      );
  }, [activeList, allItems]);

  const strikeIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    let count = 0;
    for (const item of sortedItems) {
      if (item.isPurchased) {
        map.set(item.id, count);
        count += 1;
      }
    }
    return map;
  }, [sortedItems]);

  const totalCount = sortedItems.length;
  const purchasedCount = sortedItems.filter((i) => i.isPurchased).length;
  const remainingCount = totalCount - purchasedCount;
  const allCompleted = totalCount > 0 && remainingCount === 0;
  const isOrdered = Boolean(activeList?.isOrdered);
  const isCompact = settings.density === 'compact';

  useEffect(() => {
    if (totalCount < 2 && isReordering) {
      setIsReordering(false);
    }
  }, [totalCount, isReordering]);

  useEffect(() => {
    setIsReordering(false);
    setEditingItemId(null);
  }, [activeList?.id]);

  useEffect(() => {
    if (!moreMenuOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (
        moreMenuRef.current &&
        !moreMenuRef.current.contains(e.target as Node)
      ) {
        setMoreMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [moreMenuOpen]);

  const focusInlineInput = useCallback(() => {
    setEditingItemId(null);
    setIsReordering(false);
    setIsInlineAdding(true);
    window.requestAnimationFrame(() => {
      inlineInputRef.current?.focus();
    });
  }, []);

  const handleMoveItem = useCallback(
    (itemId: string, direction: -1 | 1) => {
      if (!activeList) return;
      const idx = sortedItems.findIndex((i) => i.id === itemId);
      const nextIdx = idx + direction;
      if (idx === -1 || nextIdx < 0 || nextIdx >= sortedItems.length) return;

      const reordered = [...sortedItems];
      const [moved] = reordered.splice(idx, 1);
      reordered.splice(nextIdx, 0, moved);
      onReorderItems(
        activeList.id,
        reordered.map((i) => i.id),
      );
      onAnnounce(`Moved ${moved.name}`);
    },
    [activeList, sortedItems, onReorderItems, onAnnounce],
  );

  const commitAddItem = async (rawName: string): Promise<boolean> => {
    const trimmed = rawName.trim();
    if (!trimmed) return false;

    const now = Date.now();
    if (
      lastAddRef.current.text.toLowerCase() === trimmed.toLowerCase() &&
      now - lastAddRef.current.time < 450
    ) {
      return false;
    }

    lastAddRef.current = { text: trimmed, time: now };
    await onAddItem({ listId: activeList?.id ?? '', name: trimmed });
    onAnnounce(`Added ${trimmed}`);
    return true;
  };

  const handleInlineKeyDown = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const value = inlineDraft;
      if (!value.trim()) {
        setIsInlineAdding(false);
        return;
      }
      setInlineDraft('');
      await commitAddItem(value);
      window.requestAnimationFrame(() => {
        inlineInputRef.current?.focus();
      });
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setInlineDraft('');
      setIsInlineAdding(false);
    } else if (e.key === 'Backspace' && inlineDraft === '') {
      setIsInlineAdding(false);
    }
  };

  const handleInlineBlur = async (e: React.FocusEvent<HTMLInputElement>) => {
    const nextTarget = e.relatedTarget as HTMLElement | null;
    if (nextTarget?.dataset.quickAddTrigger === 'true') {
      return;
    }
    const pending = inlineDraft.trim();
    setInlineDraft('');
    setIsInlineAdding(false);
    if (pending) {
      await commitAddItem(pending);
    }
  };

  const handleOpenVoice = () => {
    setVoiceOpen(true);
    voice.start();
  };

  const handleDiscardVoice = () => {
    if (voice.status === 'listening') {
      voice.stop();
    }
    voice.clearReview();
    setVoiceOpen(false);
  };

  const handleConfirmVoice = async (text: string): Promise<boolean> => {
    const ok = await commitAddItem(text);
    if (ok) {
      voice.clearReview();
      setVoiceOpen(false);
    }
    return ok;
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

  return (
    <div
      className="min-h-screen px-5 pt-5 pb-36 sm:px-8"
      style={{ backgroundColor: 'var(--nn-bg)', color: 'var(--nn-ink)' }}
    >
      <div className="mx-auto max-w-md">
        {/* Top header: clickable nom-nom logo left, "nom nom" center, GitHub link right */}
        <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="flex items-center justify-start">
            <button
              type="button"
              data-tour="logo-button"
              onClick={onOpenSidebar}
              aria-label="Open lists and settings menu"
              className="group -ml-1.5 flex items-center rounded-2xl p-1.5 transition-transform active:scale-95"
            >
              <img
                src="/icons/nomnom-logo.png"
                alt="nom-nom"
                className="h-12 w-12 object-contain transition-transform group-hover:rotate-[-4deg] group-hover:scale-105"
              />
            </button>
          </div>

          <span
            className="font-display text-xl font-bold tracking-tight"
            style={{ color: 'var(--nn-ink)' }}
          >
            nom nom
          </span>

          <div className="flex items-center justify-end gap-1.5">
            {!isOnline && (
              <span
                role="status"
                style={{
                  backgroundColor: 'var(--nn-secondary-soft)',
                  borderColor: 'var(--nn-secondary-border)',
                  color: 'var(--nn-secondary-ink)',
                }}
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
              >
                <AppIcon icon={WifiOff01Icon} size={13} />
                <span>Offline</span>
              </span>
            )}

            <a
              href="https://github.com/BhriguKumarDeka/nom-nom"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View nom-nom on GitHub"
              title="View on GitHub"
              style={{ color: 'var(--nn-ink)' }}
              className="flex h-10 w-10 items-center justify-center rounded-full opacity-80 transition-all hover:bg-black/5 hover:opacity-100"
            >
              <AppIcon icon={GithubIcon} size={22} />
            </a>
          </div>
        </header>

        {/* List header row */}
        <div className="mt-4 flex items-center justify-between gap-2 px-1">
          <button
            type="button"
            onClick={() => setSwitcherOpen(true)}
            aria-label={
              activeList
                ? `Current list: ${activeList.name}. Tap to switch lists`
                : 'Select shopping list'
            }
            className="inline-flex min-h-[42px] max-w-[60%] items-center gap-1.5 rounded-2xl px-1.5 py-1 text-left transition-opacity hover:opacity-75"
          >
            <span
              className="truncate text-[17px] font-semibold tracking-[-0.01em]"
              style={{ color: 'var(--nn-ink)' }}
            >
              {activeList ? activeList.name : 'Loading…'}
            </span>
            <AppIcon
              icon={ArrowDown01Icon}
              size={18}
              className="shrink-0 opacity-75"
            />
          </button>

          <div className="relative flex shrink-0 items-center gap-1.5" ref={moreMenuRef}>
            {isReordering ? (
              <button
                type="button"
                onClick={() => setIsReordering(false)}
                style={{
                  backgroundColor: 'var(--nn-primary-bg)',
                  borderColor: 'var(--nn-primary-border)',
                  color: 'var(--nn-primary-ink)',
                }}
                className="nn-wobbly-input border px-3 py-1 text-xs font-semibold"
              >
                Done reordering
              </button>
            ) : (
              totalCount > 0 && (
                <span
                  aria-label={`${remainingCount} remaining out of ${totalCount} items`}
                  title={`${remainingCount} left · ${totalCount} total`}
                  style={{
                    backgroundColor: 'var(--nn-primary-soft)',
                    borderColor: 'var(--nn-primary-border)',
                    color: 'var(--nn-primary-ink)',
                  }}
                  className="nn-wobbly-input inline-flex min-w-[30px] items-center justify-center border px-2.5 py-0.5 text-xs font-bold tabular-nums"
                >
                  {purchasedCount > 0
                    ? `${remainingCount}/${totalCount}`
                    : totalCount}
                </span>
              )
            )}

            {activeList && (
              <button
                type="button"
                data-tour="more-button"
                onClick={() => setMoreMenuOpen((prev) => !prev)}
                aria-label="List options"
                aria-expanded={moreMenuOpen}
                style={{ color: 'var(--nn-muted)' }}
                className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-black/5"
              >
                <AppIcon icon={MoreHorizontalIcon} size={18} />
              </button>
            )}

            {moreMenuOpen && activeList && (
              <div
                role="menu"
                style={{
                  backgroundColor: 'var(--nn-surface)',
                  borderColor: 'var(--nn-border)',
                }}
                className="nn-wobbly-input absolute top-10 right-0 z-30 w-52 border p-1.5 shadow-lg"
              >
                <button
                  type="button"
                  role="menuitem"
                  disabled={totalCount < 2}
                  onClick={() => {
                    setEditingItemId(null);
                    setIsInlineAdding(false);
                    setIsReordering((prev) => !prev);
                    setMoreMenuOpen(false);
                  }}
                  style={{ color: 'var(--nn-ink)' }}
                  className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                >
                  <AppIcon icon={ArrowUpDownIcon} size={16} />
                  <span>{isReordering ? 'Done reordering' : 'Reorder items'}</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onToggleListOrdered(activeList.id, !isOrdered);
                    setMoreMenuOpen(false);
                    onAnnounce(
                      !isOrdered
                        ? 'Switched to ordered list'
                        : 'Switched to unordered list',
                    );
                  }}
                  style={{ color: 'var(--nn-ink)' }}
                  className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors hover:bg-black/5"
                >
                  <AppIcon
                    icon={
                      isOrdered
                        ? LeftToRightListBulletIcon
                        : LeftToRightListNumberIcon
                    }
                    size={16}
                  />
                  <span>
                    {isOrdered ? 'Make unordered list' : 'Make ordered list'}
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  disabled={totalCount === 0 || purchasedCount === 0}
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setClearConfirmOpen(true);
                  }}
                  style={{
                    color:
                      totalCount === 0 || purchasedCount === 0
                        ? 'var(--nn-muted)'
                        : 'var(--nn-secondary-ink)',
                  }}
                  className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                >
                  <AppIcon icon={Delete02Icon} size={16} />
                  <span>Clear completed</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    onOpenTour();
                  }}
                  style={{ color: 'var(--nn-ink)' }}
                  className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors hover:bg-black/5"
                >
                  <AppIcon icon={HelpCircleIcon} size={16} />
                  <span>Quick tour</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Main shopping list content */}
        <main className="mt-4">
          {totalCount === 0 && !isInlineAdding ? (
            <div className="mt-10 flex flex-col items-center px-4 py-8 text-center">
              <img
                src="/moods/nomnom-sad-web.png"
                alt="Sad hungry nom-nom mascot"
                className="h-52 w-52 object-contain"
              />
              <h1
                className="mt-4 font-display text-2xl font-bold"
                style={{ color: 'var(--nn-ink)' }}
              >
                Your basket is empty
              </h1>
              <p
                className="mt-1.5 max-w-[270px] text-sm leading-relaxed"
                style={{ color: 'var(--nn-muted)' }}
              >
                Tap the + or mic button to start building your list in seconds.
              </p>
              <WobblyButton
                tone="neutral"
                onClick={onOpenTour}
                className="mt-5 min-h-[40px] px-4 py-2 text-xs"
              >
                <AppIcon icon={Compass01Icon} size={16} />
                <span>Quick tour</span>
              </WobblyButton>
            </div>
          ) : (
            <>
              <ul aria-label="Grocery items" className="space-y-0.5">
                {sortedItems.map((item, idx) => (
                  <InteractiveGroceryItem
                    key={item.id}
                    item={item}
                    index={idx}
                    totalCount={totalCount}
                    orderNumber={isOrdered ? idx + 1 : undefined}
                    strikeColorIndex={strikeIndexMap.get(item.id) ?? 0}
                    isCompact={isCompact}
                    isReordering={isReordering}
                    isEditing={editingItemId === item.id}
                    tourId={idx === 0 ? 'first-item' : undefined}
                    onToggle={onTogglePurchased}
                    onStartEdit={(id) => {
                      setIsInlineAdding(false);
                      setEditingItemId(id);
                    }}
                    onCommitEdit={async (id, nextName) => {
                      setEditingItemId(null);
                      await onUpdateItem(id, nextName);
                      onAnnounce(`Renamed to ${nextName}`);
                    }}
                    onCancelEdit={() => setEditingItemId(null)}
                    onDelete={(id) => {
                      setEditingItemId(null);
                      onDeleteItem(id);
                      onAnnounce('Item deleted');
                    }}
                    onMoveItem={handleMoveItem}
                  />
                ))}

                {/* Bare Notion-style inline typing line (no box or focus ring) */}
                {isInlineAdding && (
                  <li
                    className={`flex items-center gap-2.5 px-2 ${
                      isCompact ? 'min-h-[38px] py-1' : 'min-h-[50px] py-2'
                    }`}
                  >
                    {isOrdered && (
                      <span
                        aria-hidden="true"
                        style={{ color: 'var(--nn-muted)' }}
                        className={`w-6 shrink-0 text-right font-medium tabular-nums ${
                          isCompact ? 'text-[15px]' : 'text-[17px]'
                        }`}
                      >
                        {sortedItems.length + 1}.
                      </span>
                    )}
                    <input
                      ref={inlineInputRef}
                      type="text"
                      value={inlineDraft}
                      onChange={(e) => setInlineDraft(e.target.value)}
                      onKeyDown={handleInlineKeyDown}
                      onBlur={handleInlineBlur}
                      aria-label="New grocery item"
                      placeholder="Add item…"
                      autoComplete="off"
                      style={{ color: 'var(--nn-ink)' }}
                      className={`nn-inline-bare w-full bg-transparent font-medium leading-snug tracking-[-0.01em] placeholder:opacity-40 ${
                        isCompact ? 'text-[18px]' : 'text-[21px]'
                      }`}
                    />
                  </li>
                )}
              </ul>

              {allCompleted && !isInlineAdding && !isReordering && (
                <div className="mt-8 flex flex-col items-center px-4 py-6 text-center">
                  <img
                    src="/moods/nomnom-happy-web.png"
                    alt="Happy nom-nom mascot"
                    className="h-44 w-44 object-contain"
                  />
                  <h2
                    className="mt-3 font-display text-2xl font-bold"
                    style={{ color: 'var(--nn-ink)' }}
                  >
                    All done!
                  </h2>
                  <p
                    className="mt-1 text-sm"
                    style={{ color: 'var(--nn-muted)' }}
                  >
                    Everything on your list is checked off.
                  </p>
                  <button
                    type="button"
                    onClick={() => setClearConfirmOpen(true)}
                    style={{ color: 'var(--nn-primary-ink)' }}
                    className="mt-3 text-xs font-semibold underline underline-offset-4"
                  >
                    Clear completed items
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Bottom-right floating Voice + Notion-inline Add wobbly buttons */}
      <div className="fixed right-5 bottom-6 z-30 flex flex-col gap-3 sm:right-8 sm:bottom-8">
        <WobblyButton
          tone="secondary"
          shape="pill"
          strokeWidth={2.4}
          data-tour="mic-button"
          onClick={handleOpenVoice}
          aria-label={
            voice.isSupported
              ? 'Add item using voice'
              : 'Voice input unavailable info'
          }
          className="h-[54px] w-[78px]"
        >
          <AppIcon
            icon={voice.isSupported ? Mic01Icon : MicOff01Icon}
            size={21}
          />
        </WobblyButton>

        <WobblyButton
          tone="primary"
          shape="pill"
          strokeWidth={2.4}
          data-tour="add-button"
          data-quick-add-trigger="true"
          onClick={focusInlineInput}
          aria-label="Add item"
          className="h-[54px] w-[78px]"
        >
          <AppIcon icon={Add01Icon} size={22} />
        </WobblyButton>
      </div>

      <VoiceOverlay
        open={voiceOpen}
        status={voice.status}
        transcript={voice.transcript}
        errorMessage={voice.errorMessage}
        onChangeTranscript={voice.setTranscript}
        onStop={voice.stop}
        onRetry={voice.start}
        onDiscard={handleDiscardVoice}
        onConfirmAdd={handleConfirmVoice}
        onSwitchToText={() => {
          handleDiscardVoice();
          focusInlineInput();
        }}
      />

      <ListSwitcherSheet
        open={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
        lists={lists}
        items={allItems}
        activeListId={activeList?.id ?? null}
        onSelectList={onSelectList}
        onCreateListClick={onOpenCreateList}
      />

      <ConfirmSheet
        open={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={handleClearCompleted}
        title="Clear completed items?"
        description={`This removes ${purchasedCount} completed ${
          purchasedCount === 1 ? 'item' : 'items'
        } from "${activeList?.name ?? ''}".`}
        confirmLabel="Clear completed"
        isBusy={isClearing}
      />
    </div>
  );
}
