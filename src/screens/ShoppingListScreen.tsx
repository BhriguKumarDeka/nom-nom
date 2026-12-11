import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  Add01Icon,
  ArrowDown01Icon,
  Mic01Icon,
  MicOff01Icon,
  WifiOff01Icon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../design-system/AppIcon';
import { WobblyButton, WobblySurface } from '../design-system/HandDrawn';
import { useVoiceInput } from '../hooks/useVoiceInput';
import type { AppSettings, ShoppingItem, ShoppingList } from '../types/grocery';
import { ConfirmSheet } from '../components/ConfirmSheet';
import { InteractiveGroceryItem } from '../components/InteractiveGroceryItem';
import { ItemEditSheet } from '../components/ItemEditSheet';
import { ListSwitcherSheet } from '../components/ListSwitcherSheet';
import { QuickAddSheet } from '../components/QuickAddSheet';
import { VoiceOverlay } from '../components/VoiceOverlay';

interface ShoppingListScreenProps {
  activeList: ShoppingList | undefined;
  lists: ShoppingList[];
  allItems: ShoppingItem[];
  settings: AppSettings;
  isOnline: boolean;
  onOpenSidebar: () => void;
  onSelectList: (listId: string) => Promise<void>;
  onOpenCreateList: () => void;
  onAddItem: (input: { listId: string; name: string }) => Promise<void>;
  onUpdateItem: (itemId: string, name: string) => Promise<void>;
  onTogglePurchased: (itemId: string) => Promise<void>;
  onReorderItems: (listId: string, orderedIds: string[]) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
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
  onSelectList,
  onOpenCreateList,
  onAddItem,
  onUpdateItem,
  onTogglePurchased,
  onReorderItems,
  onDeleteItem,
  onClearCompleted,
  onAnnounce,
}: ShoppingListScreenProps) {
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  // Hold-to-reorder state
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [draftOrder, setDraftOrder] = useState<ShoppingItem[] | null>(null);
  const rowRefs = useRef<Map<string, HTMLLIElement>>(new Map());
  const draftOrderRef = useRef<ShoppingItem[] | null>(null);
  const draggingIdRef = useRef<string | null>(null);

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

  const displayedItems = draftOrder ?? sortedItems;

  // Map each completed item to its sequential completed index (0, 1, 2...)
  // so completed items alternate strictly between the theme's two strike colors!
  const strikeIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    let count = 0;
    for (const item of displayedItems) {
      if (item.isPurchased) {
        map.set(item.id, count);
        count += 1;
      }
    }
    return map;
  }, [displayedItems]);

  const totalCount = sortedItems.length;
  const purchasedCount = sortedItems.filter((i) => i.isPurchased).length;
  const remainingCount = totalCount - purchasedCount;
  const allCompleted = totalCount > 0 && remainingCount === 0;

  useEffect(() => {
    // Clear draft order if underlying list changes while not dragging
    if (!draggingId) {
      setDraftOrder(null);
      draftOrderRef.current = null;
    }
  }, [sortedItems, draggingId]);

  const registerRowRef = useCallback(
    (itemId: string, el: HTMLLIElement | null) => {
      if (el) {
        rowRefs.current.set(itemId, el);
      } else {
        rowRefs.current.delete(itemId);
      }
    },
    [],
  );

  const handleStartReorder = useCallback(
    (itemId: string) => {
      draggingIdRef.current = itemId;
      setDraggingId(itemId);
      const snapshot = [...sortedItems];
      draftOrderRef.current = snapshot;
      setDraftOrder(snapshot);
    },
    [sortedItems],
  );

  const handleMoveReorder = useCallback((clientY: number) => {
    const activeId = draggingIdRef.current;
    const current = draftOrderRef.current;
    if (!activeId || !current) return;

    const currentIndex = current.findIndex((i) => i.id === activeId);
    if (currentIndex === -1) return;

    let targetIndex = currentIndex;
    for (let idx = 0; idx < current.length; idx += 1) {
      const candidate = current[idx];
      if (candidate.id === activeId) continue;
      const el = rowRefs.current.get(candidate.id);
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      if (idx < currentIndex && clientY < midY) {
        targetIndex = idx;
        break;
      }
      if (idx > currentIndex && clientY > midY) {
        targetIndex = idx;
      }
    }

    if (targetIndex !== currentIndex) {
      const next = [...current];
      const [moved] = next.splice(currentIndex, 1);
      next.splice(targetIndex, 0, moved);
      draftOrderRef.current = next;
      setDraftOrder(next);
    }
  }, []);

  const handleEndReorder = useCallback(async () => {
    const finalOrder = draftOrderRef.current;
    draggingIdRef.current = null;
    setDraggingId(null);

    if (activeList && finalOrder) {
      await onReorderItems(
        activeList.id,
        finalOrder.map((i) => i.id),
      );
      onAnnounce('Updated item order');
    }
    draftOrderRef.current = null;
    setDraftOrder(null);
  }, [activeList, onReorderItems, onAnnounce]);

  const handleMoveKeyboard = useCallback(
    async (itemId: string, direction: -1 | 1) => {
      if (!activeList) return;
      const idx = sortedItems.findIndex((i) => i.id === itemId);
      const nextIdx = idx + direction;
      if (idx === -1 || nextIdx < 0 || nextIdx >= sortedItems.length) return;

      const reordered = [...sortedItems];
      const [moved] = reordered.splice(idx, 1);
      reordered.splice(nextIdx, 0, moved);
      await onReorderItems(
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

  const isCompact = settings.density === 'compact';

  return (
    <div
      className="min-h-screen px-5 pt-5 pb-36 sm:px-8"
      style={{ backgroundColor: 'var(--nn-bg)', color: 'var(--nn-ink)' }}
    >
      <div className="mx-auto max-w-md">
        {/* Top-left clickable nom-nom mascot logo */}
        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open lists and settings menu"
            className="group -ml-1.5 flex items-center gap-2 rounded-2xl p-1.5 transition-transform active:scale-95"
          >
            <img
              src="/icons/nomnomlogo.svg"
              alt="nom-nom"
              className="h-14 w-14 transition-transform group-hover:rotate-[-4deg] group-hover:scale-105"
            />
          </button>

          {!isOnline && (
            <span
              role="status"
              style={{
                backgroundColor: 'var(--nn-secondary-soft)',
                borderColor: 'var(--nn-secondary-border)',
                color: 'var(--nn-secondary-ink)',
              }}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
            >
              <AppIcon icon={WifiOff01Icon} size={14} />
              <span>Offline</span>
            </span>
          )}
        </header>

        {/* List header: "My Groceries v" on left, compact item counter on top-right of list start */}
        <div className="mt-4 flex items-center justify-between gap-3 px-1">
          <button
            type="button"
            onClick={() => setSwitcherOpen(true)}
            aria-label={
              activeList
                ? `Current list: ${activeList.name}. Tap to switch lists`
                : 'Select shopping list'
            }
            className="inline-flex min-h-[42px] max-w-[70%] items-center gap-1.5 rounded-2xl px-1.5 py-1 text-left transition-opacity hover:opacity-75"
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

          {totalCount > 0 && (
            <div className="flex shrink-0 items-center gap-2">
              {purchasedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setClearConfirmOpen(true)}
                  style={{ color: 'var(--nn-secondary-ink)' }}
                  className="rounded-full px-2 py-1 text-xs font-semibold opacity-80 transition-opacity hover:opacity-100"
                >
                  clear
                </button>
              )}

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
            </div>
          )}
        </div>

        {/* Main shopping list content */}
        <main className="mt-4">
          {totalCount === 0 ? (
            <WobblySurface
              variant="soft-primary"
              shape="box"
              strokeWidth={5.5}
              className="mt-3 px-6 py-12 text-center"
            >
              <div className="flex flex-col items-center">
                <img
                  src="/moods/nomnom-sad-web.png"
                  alt="Sad hungry nom-nom mascot"
                  className="h-32 w-32 object-contain"
                />
                <h1
                  className="mt-4 font-display text-xl font-semibold"
                  style={{ color: 'var(--nn-ink)' }}
                >
                  Your basket is empty
                </h1>
                <p
                  className="mt-1.5 max-w-[250px] text-sm leading-relaxed"
                  style={{ color: 'var(--nn-muted)' }}
                >
                  Tap the + or mic button to start building your list in seconds.
                </p>
              </div>
            </WobblySurface>
          ) : (
            <>
              <ul
                aria-label="Grocery items"
                className="space-y-0.5"
              >
                <AnimatePresence initial={false}>
                  {displayedItems.map((item, idx) => (
                    <InteractiveGroceryItem
                      key={item.id}
                      item={item}
                      index={idx}
                      strikeColorIndex={strikeIndexMap.get(item.id) ?? 0}
                      isCompact={isCompact}
                      isDraggingThis={draggingId === item.id}
                      onToggle={onTogglePurchased}
                      onEdit={setEditingItem}
                      onDelete={onDeleteItem}
                      onStartReorder={(id) => handleStartReorder(id)}
                      onMoveReorder={handleMoveReorder}
                      onEndReorder={handleEndReorder}
                      onMoveKeyboard={handleMoveKeyboard}
                      registerRowRef={registerRowRef}
                    />
                  ))}
                </AnimatePresence>
              </ul>

              {allCompleted && (
                <WobblySurface
                  variant="soft-primary"
                  shape="box"
                  strokeWidth={3}
                  className="mt-6 px-5 py-5 text-center"
                >
                  <div className="flex items-center justify-center gap-4">
                    <img
                      src="/moods/nomnom-happy-web.png"
                      alt="Happy nom-nom mascot"
                      className="h-16 w-16 shrink-0 object-contain"
                    />
                    <div className="text-left">
                      <p
                        className="font-display text-base font-semibold"
                        style={{ color: 'var(--nn-ink)' }}
                      >
                        All items checked off!
                      </p>
                      <button
                        type="button"
                        onClick={() => setClearConfirmOpen(true)}
                        style={{ color: 'var(--nn-primary-ink)' }}
                        className="mt-0.5 text-xs font-semibold underline underline-offset-2"
                      >
                        Clear completed items
                      </button>
                    </div>
                  </div>
                </WobblySurface>
              )}
            </>
          )}
        </main>
      </div>

      {/* Bottom-right floating Voice + Quick-Add wobbly buttons */}
      <div className="fixed right-5 bottom-6 z-30 flex flex-col gap-3 sm:right-8 sm:bottom-8">
        <WobblyButton
          tone="secondary"
          shape="pill"
          strokeWidth={2.4}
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
          onClick={() => setQuickAddOpen(true)}
          aria-label="Add item"
          className="h-[54px] w-[78px]"
        >
          <AppIcon icon={Add01Icon} size={22} />
        </WobblyButton>
      </div>

      {/* Overlays */}
      <QuickAddSheet
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onAdd={commitAddItem}
      />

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
          setQuickAddOpen(true);
        }}
      />

      <ItemEditSheet
        item={editingItem}
        onClose={() => setEditingItem(null)}
        onSave={async (id, name) => {
          await onUpdateItem(id, name);
          onAnnounce(`Updated ${name}`);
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
