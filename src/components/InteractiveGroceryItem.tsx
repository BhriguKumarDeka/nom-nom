import React, { useEffect, useRef, useState } from 'react';
import { Delete02Icon } from '@hugeicons/core-free-icons';
import { AppIcon } from '../design-system/AppIcon';
import { WobblyStrikethrough } from '../design-system/HandDrawn';
import type { ShoppingItem } from '../types/grocery';

interface InteractiveGroceryItemProps {
  item: ShoppingItem;
  index: number;
  orderNumber?: number;
  strikeColorIndex: number;
  isCompact: boolean;
  isDraggingThis: boolean;
  onToggle: (itemId: string) => void;
  onEdit: (item: ShoppingItem) => void;
  onDelete: (itemId: string) => void;
  onStartReorder: (itemId: string, clientY: number) => void;
  onMoveReorder: (clientY: number) => void;
  onEndReorder: () => void;
  onMoveKeyboard: (itemId: string, direction: -1 | 1) => void;
  registerRowRef: (itemId: string, el: HTMLLIElement | null) => void;
}

const SWIPE_DELETE_THRESHOLD = 82;
const HOLD_DURATION_MS = 280;
const DOUBLE_TAP_WINDOW_MS = 240;

export function InteractiveGroceryItem({
  item,
  index,
  orderNumber,
  strikeColorIndex,
  isCompact,
  isDraggingThis,
  onToggle,
  onEdit,
  onDelete,
  onStartReorder,
  onMoveReorder,
  onEndReorder,
  onMoveKeyboard,
  registerRowRef,
}: InteractiveGroceryItemProps) {
  const [swipeX, setSwipeX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);

  const gestureRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    mode: 'pending' | 'swipe' | 'reorder' | 'cancelled';
    didGesture: boolean;
    holdTimer: number | null;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    mode: 'pending',
    didGesture: false,
    holdTimer: null,
  });

  const lastTapRef = useRef<number>(0);

  useEffect(() => {
    const gestureState = gestureRef.current;
    return () => {
      if (gestureState.holdTimer !== null) {
        window.clearTimeout(gestureState.holdTimer);
      }
    };
  }, []);

  const clearHoldTimer = () => {
    if (gestureRef.current.holdTimer !== null) {
      window.clearTimeout(gestureRef.current.holdTimer);
      gestureRef.current.holdTimer = null;
    }
  };

  /**
   * Instant 0ms single-tap toggle; if a second tap arrives within 240ms,
   * reverts the first toggle cleanly and opens the Edit sheet.
   */
  const handleInstantTap = () => {
    const now = Date.now();
    const elapsed = now - lastTapRef.current;

    if (elapsed > 0 && elapsed < DOUBLE_TAP_WINDOW_MS) {
      lastTapRef.current = 0;
      onToggle(item.id);
      onEdit(item);
      return;
    }

    lastTapRef.current = now;
    onToggle(item.id);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLLIElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    clearHoldTimer();
    gestureRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      mode: 'pending',
      didGesture: false,
      holdTimer: window.setTimeout(() => {
        if (!gestureRef.current.active || gestureRef.current.mode !== 'pending') {
          return;
        }
        gestureRef.current.mode = 'reorder';
        gestureRef.current.didGesture = true;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture errors
        }
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(12);
        }
        onStartReorder(item.id, e.clientY);
      }, HOLD_DURATION_MS),
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLLIElement>) => {
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== e.pointerId) return;

    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;

    if (g.mode === 'reorder') {
      e.preventDefault();
      onMoveReorder(e.clientY);
      return;
    }

    if (g.mode === 'pending') {
      // Allow tiny natural finger jitter (up to 9px) before deciding scroll/swipe
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        clearHoldTimer();
        g.mode = 'cancelled';
        g.didGesture = true;
        return;
      }

      if (dx > 12 && dx > Math.abs(dy) * 1.15) {
        clearHoldTimer();
        g.mode = 'swipe';
        g.didGesture = true;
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

  const finishPointer = (e: React.PointerEvent<HTMLLIElement>, isCancel: boolean) => {
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== e.pointerId) return;

    clearHoldTimer();
    const mode = g.mode;
    const didGesture = g.didGesture;
    const dist = Math.hypot(e.clientX - g.startX, e.clientY - g.startY);

    g.active = false;
    g.pointerId = null;
    g.mode = 'pending';
    g.didGesture = false;

    if (mode === 'reorder') {
      onEndReorder();
      return;
    }

    if (mode === 'swipe') {
      setIsSwiping(false);
      if (!isCancel && swipeX >= SWIPE_DELETE_THRESHOLD) {
        setSwipeX(220);
        window.setTimeout(() => onDelete(item.id), 90);
      } else {
        setSwipeX(0);
      }
      return;
    }

    if (!isCancel && !didGesture && mode === 'pending' && dist < 10) {
      handleInstantTap();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLLIElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggle(item.id);
    } else if (e.key === 'e' || e.key === 'E' || e.key === 'F2') {
      e.preventDefault();
      onEdit(item);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      onDelete(item.id);
    } else if (e.altKey && e.key === 'ArrowUp') {
      e.preventDefault();
      onMoveKeyboard(item.id, -1);
    } else if (e.altKey && e.key === 'ArrowDown') {
      e.preventDefault();
      onMoveKeyboard(item.id, 1);
    }
  };

  const readyToDelete = swipeX >= SWIPE_DELETE_THRESHOLD;

  return (
    <li
      ref={(el) => registerRowRef(item.id, el)}
      tabIndex={0}
      role="checkbox"
      aria-checked={item.isPurchased}
      aria-label={`${item.name}${item.isPurchased ? ', completed' : ''}. Tap to toggle, double tap to edit, swipe right to delete, hold to reorder.`}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => finishPointer(e, false)}
      onPointerCancel={(e) => finishPointer(e, true)}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        touchAction: isDraggingThis ? 'none' : 'pan-y',
        transform: isDraggingThis ? 'scale(1.02)' : 'scale(1)',
        backgroundColor: isDraggingThis ? 'var(--nn-primary-soft)' : 'transparent',
      }}
      className={`relative select-none overflow-hidden rounded-2xl border-0 outline-none transition-transform duration-150 ${
        isDraggingThis ? 'z-20 shadow-md' : ''
      }`}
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
          transition: isSwiping ? 'none' : 'transform 150ms ease-out',
          backgroundColor: isDraggingThis ? 'var(--nn-primary-soft)' : 'var(--nn-bg)',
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
        </div>
      </div>
    </li>
  );
}
