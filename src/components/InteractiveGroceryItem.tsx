import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown01Icon,
  ArrowUp01Icon,
  Delete02Icon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../design-system/AppIcon';
import { WobblyStrikethrough } from '../design-system/HandDrawn';
import type { ShoppingItem } from '../types/grocery';

interface InteractiveGroceryItemProps {
  item: ShoppingItem;
  index: number;
  totalCount: number;
  orderNumber?: number;
  strikeColorIndex: number;
  isCompact: boolean;
  isReordering: boolean;
  isEditing: boolean;
  tourId?: string;
  onToggle: (itemId: string) => void;
  onStartEdit: (itemId: string) => void;
  onCommitEdit: (itemId: string, nextName: string) => void;
  onCancelEdit: () => void;
  onDelete: (itemId: string) => void;
  onMoveItem: (itemId: string, direction: -1 | 1) => void;
}

const SWIPE_DELETE_THRESHOLD = 82;
const HOLD_EDIT_MS = 380;

export function InteractiveGroceryItem({
  item,
  index,
  totalCount,
  orderNumber,
  strikeColorIndex,
  isCompact,
  isReordering,
  isEditing,
  tourId,
  onToggle,
  onStartEdit,
  onCommitEdit,
  onCancelEdit,
  onDelete,
  onMoveItem,
}: InteractiveGroceryItemProps) {
  const [swipeX, setSwipeX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const [editDraft, setEditDraft] = useState(item.name);
  const editInputRef = useRef<HTMLInputElement>(null);

  const gestureRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    mode: 'pending' | 'swipe' | 'hold' | 'cancelled';
    holdTimer: number | null;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    mode: 'pending',
    holdTimer: null,
  });

  useEffect(() => {
    if (isEditing) {
      setEditDraft(item.name);
      const t = window.setTimeout(() => {
        const input = editInputRef.current;
        if (input) {
          input.focus();
          const len = input.value.length;
          input.setSelectionRange(len, len);
        }
      }, 15);
      return () => window.clearTimeout(t);
    }
  }, [isEditing, item.name]);

  useEffect(() => {
    const g = gestureRef.current;
    return () => {
      if (g.holdTimer !== null) {
        window.clearTimeout(g.holdTimer);
      }
    };
  }, []);

  const clearHoldTimer = () => {
    if (gestureRef.current.holdTimer !== null) {
      window.clearTimeout(gestureRef.current.holdTimer);
      gestureRef.current.holdTimer = null;
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLLIElement>) => {
    if (isEditing || isReordering) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    clearHoldTimer();
    gestureRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      mode: 'pending',
      holdTimer: window.setTimeout(() => {
        if (!gestureRef.current.active || gestureRef.current.mode !== 'pending') {
          return;
        }
        gestureRef.current.mode = 'hold';
        if (
          typeof navigator !== 'undefined' &&
          typeof navigator.vibrate === 'function'
        ) {
          navigator.vibrate(12);
        }
        onStartEdit(item.id);
      }, HOLD_EDIT_MS),
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLLIElement>) => {
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== e.pointerId || isEditing || isReordering) {
      return;
    }

    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;

    if (g.mode === 'pending') {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        clearHoldTimer();
        g.mode = 'cancelled';
        return;
      }

      if (dx > 12 && dx > Math.abs(dy) * 1.15) {
        clearHoldTimer();
        g.mode = 'swipe';
        setIsSwiping(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture errors
        }
      }
    }

    if (g.mode === 'swipe') {
      setSwipeX(Math.max(0, Math.min(150, dx)));
    }
  };

  const finishPointer = (
    e: React.PointerEvent<HTMLLIElement>,
    isCancel: boolean,
  ) => {
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== e.pointerId) return;

    clearHoldTimer();
    const mode = g.mode;
    const dist = Math.hypot(e.clientX - g.startX, e.clientY - g.startY);

    g.active = false;
    g.pointerId = null;
    g.mode = 'pending';

    if (mode === 'hold' || isEditing || isReordering) {
      return;
    }

    if (mode === 'swipe') {
      setIsSwiping(false);
      if (!isCancel && swipeX >= SWIPE_DELETE_THRESHOLD) {
        setSwipeX(220);
        window.setTimeout(() => onDelete(item.id), 80);
      } else {
        setSwipeX(0);
      }
      return;
    }

    if (!isCancel && mode === 'pending' && dist < 10) {
      onToggle(item.id);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLLIElement>) => {
    if (isEditing) return;

    if (e.key === 'Enter' || e.key === ' ') {
      if (!isReordering) {
        e.preventDefault();
        onToggle(item.id);
      }
    } else if (e.key === 'e' || e.key === 'E' || e.key === 'F2') {
      e.preventDefault();
      onStartEdit(item.id);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      onDelete(item.id);
    } else if (e.altKey && e.key === 'ArrowUp') {
      e.preventDefault();
      onMoveItem(item.id, -1);
    } else if (e.altKey && e.key === 'ArrowDown') {
      e.preventDefault();
      onMoveItem(item.id, 1);
    }
  };

  const commitInlineEdit = () => {
    const trimmed = editDraft.trim();
    if (!trimmed) {
      onCancelEdit();
      return;
    }
    onCommitEdit(item.id, trimmed);
  };

  const handleEditKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitInlineEdit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onCancelEdit();
    }
  };

  const readyToDelete = swipeX >= SWIPE_DELETE_THRESHOLD;

  return (
    <li
      data-tour={tourId}
      tabIndex={isEditing ? -1 : 0}
      role={isReordering ? undefined : 'checkbox'}
      aria-checked={isReordering ? undefined : item.isPurchased}
      aria-label={
        isEditing
          ? undefined
          : `${item.name}${item.isPurchased ? ', completed' : ''}. Tap to toggle, hold to rename, swipe right to delete.`
      }
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => finishPointer(e, false)}
      onPointerCancel={(e) => finishPointer(e, true)}
      onContextMenu={(e) => e.preventDefault()}
      style={{ touchAction: 'pan-y' }}
      className="relative select-none overflow-hidden rounded-2xl border-0 outline-none"
    >
      {/* Swipe-right delete reveal */}
      {swipeX > 4 && (
        <div
          aria-hidden="true"
          style={{
            backgroundColor: readyToDelete
              ? 'var(--nn-secondary-bg)'
              : 'var(--nn-secondary-soft)',
            color: 'var(--nn-secondary-ink)',
            opacity: Math.min(1, swipeX / 55),
          }}
          className="nn-wobbly-input absolute inset-0 flex items-center gap-2 px-4 text-xs font-semibold"
        >
          <AppIcon icon={Delete02Icon} size={18} />
          <span>{readyToDelete ? 'Release to delete' : 'Swipe to delete'}</span>
        </div>
      )}

      {/* Borderless row */}
      <div
        style={{
          transform: `translateX(${swipeX}px)`,
          transition: isSwiping ? 'none' : 'transform 140ms ease-out',
          backgroundColor: 'var(--nn-bg)',
        }}
        className={`relative z-10 flex items-center gap-2.5 px-2 ${
          isCompact ? 'min-h-[38px] py-1' : 'min-h-[50px] py-2'
        }`}
      >
        {orderNumber !== undefined && (
          <span
            aria-hidden="true"
            style={{ color: 'var(--nn-muted)' }}
            className={`w-6 shrink-0 text-right font-medium tabular-nums ${
              isCompact ? 'text-[15px]' : 'text-[17px]'
            }`}
          >
            {orderNumber}.
          </span>
        )}

        <div className="min-w-0 flex-1">
          {isEditing ? (
            <div className="flex items-center gap-2">
              <input
                ref={editInputRef}
                type="text"
                value={editDraft}
                onChange={(e) => setEditDraft(e.target.value)}
                onKeyDown={handleEditKeyDown}
                onBlur={commitInlineEdit}
                aria-label={`Rename ${item.name}`}
                placeholder="Item name…"
                autoComplete="off"
                style={{ color: 'var(--nn-ink)' }}
                className={`nn-inline-bare w-full bg-transparent font-medium leading-snug tracking-[-0.01em] ${
                  isCompact ? 'text-[18px]' : 'text-[21px]'
                }`}
              />
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onDelete(item.id)}
                aria-label={`Delete ${item.name}`}
                style={{ color: 'var(--nn-secondary-ink)' }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-black/5"
              >
                <AppIcon icon={Delete02Icon} size={16} />
              </button>
            </div>
          ) : (
            <span
              className={`relative inline-block max-w-full break-words font-medium leading-snug tracking-[-0.01em] ${
                isCompact ? 'text-[18px]' : 'text-[21px]'
              }`}
              style={{
                color: 'var(--nn-ink)',
                opacity: item.isPurchased ? 0.85 : 1,
              }}
            >
              {item.name}
              {item.isPurchased && (
                <WobblyStrikethrough
                  colorIndex={strikeColorIndex}
                  variantIndex={index}
                />
              )}
            </span>
          )}
        </div>

        {/* Reorder controls (shown only when Reorder mode is active from 3-dots menu) */}
        {isReordering && !isEditing && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => onMoveItem(item.id, -1)}
              aria-label={`Move ${item.name} up`}
              style={{ color: 'var(--nn-ink)' }}
              className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-black/5 disabled:opacity-25 disabled:hover:bg-transparent"
            >
              <AppIcon icon={ArrowUp01Icon} size={18} />
            </button>
            <button
              type="button"
              disabled={index === totalCount - 1}
              onClick={() => onMoveItem(item.id, 1)}
              aria-label={`Move ${item.name} down`}
              style={{ color: 'var(--nn-ink)' }}
              className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-black/5 disabled:opacity-25 disabled:hover:bg-transparent"
            >
              <AppIcon icon={ArrowDown01Icon} size={18} />
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
