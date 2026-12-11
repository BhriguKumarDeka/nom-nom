import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Delete02Icon, DragDropVerticalIcon } from '@hugeicons/core-free-icons';
import { AppIcon } from '../design-system/AppIcon';
import { WobblyStrikethrough } from '../design-system/HandDrawn';
import type { ShoppingItem } from '../types/grocery';

interface InteractiveGroceryItemProps {
  item: ShoppingItem;
  index: number;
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

const SWIPE_DELETE_THRESHOLD = 88;
const HOLD_DURATION_MS = 320;
const DOUBLE_TAP_WINDOW_MS = 250;

export function InteractiveGroceryItem({
  item,
  index,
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
    holdTimer: number | null;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    mode: 'pending',
    holdTimer: null,
  });

  const tapRef = useRef<{
    lastTapTime: number;
    singleTapTimer: number | null;
  }>({
    lastTapTime: 0,
    singleTapTimer: null,
  });

  useEffect(() => {
    const tapState = tapRef.current;
    const gestureState = gestureRef.current;
    return () => {
      if (tapState.singleTapTimer) window.clearTimeout(tapState.singleTapTimer);
      if (gestureState.holdTimer) window.clearTimeout(gestureState.holdTimer);
    };
  }, []);

  const clearHoldTimer = () => {
    if (gestureRef.current.holdTimer !== null) {
      window.clearTimeout(gestureRef.current.holdTimer);
      gestureRef.current.holdTimer = null;
    }
  };

  const handleTap = () => {
    const now = Date.now();
    const elapsed = now - tapRef.current.lastTapTime;

    if (elapsed > 0 && elapsed < DOUBLE_TAP_WINDOW_MS) {
      // Double tap -> cancel single-tap toggle and open Edit overlay
      if (tapRef.current.singleTapTimer !== null) {
        window.clearTimeout(tapRef.current.singleTapTimer);
        tapRef.current.singleTapTimer = null;
      }
      tapRef.current.lastTapTime = 0;
      onEdit(item);
      return;
    }

    tapRef.current.lastTapTime = now;
    if (tapRef.current.singleTapTimer !== null) {
      window.clearTimeout(tapRef.current.singleTapTimer);
    }
    tapRef.current.singleTapTimer = window.setTimeout(() => {
      tapRef.current.singleTapTimer = null;
      onToggle(item.id);
    }, DOUBLE_TAP_WINDOW_MS);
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
      holdTimer: window.setTimeout(() => {
        if (!gestureRef.current.active || gestureRef.current.mode !== 'pending') {
          return;
        }
        gestureRef.current.mode = 'reorder';
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture errors
        }
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(14);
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
      // If user moves vertically first (scrolling), cancel hold & let browser scroll
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        clearHoldTimer();
        g.mode = 'cancelled';
        return;
      }

      // If user drags right horizontally -> enter swipe-to-delete
      if (dx > 12 && dx > Math.abs(dy) * 1.2) {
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
      const clamped = Math.max(0, Math.min(160, dx));
      setSwipeX(clamped);
    }
  };

  const finishPointer = (e: React.PointerEvent<HTMLLIElement>, isCancel: boolean) => {
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== e.pointerId) return;

    clearHoldTimer();
    const mode = g.mode;
    g.active = false;
    g.pointerId = null;
    g.mode = 'pending';

    if (mode === 'reorder') {
      onEndReorder();
      return;
    }

    if (mode === 'swipe') {
      setIsSwiping(false);
      if (!isCancel && swipeX >= SWIPE_DELETE_THRESHOLD) {
        setSwipeX(220);
        window.setTimeout(() => onDelete(item.id), 110);
      } else {
        setSwipeX(0);
      }
      return;
    }

    if (mode === 'pending' && !isCancel) {
      handleTap();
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
    <motion.li
      ref={(el) => registerRowRef(item.id, el)}
      layout="position"
      initial={{ opacity: 0, y: -6 }}
      animate={{
        opacity: 1,
        y: 0,
        scale: isDraggingThis ? 1.03 : 1,
      }}
      exit={{ opacity: 0, x: 60 }}
      transition={{ duration: 0.16 }}
      tabIndex={0}
      role="checkbox"
      aria-checked={item.isPurchased}
      aria-label={`${item.name}${item.isPurchased ? ', completed' : ''}. Tap to toggle, double tap to edit, swipe right to delete, hold to reorder.`}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => finishPointer(e, false)}
      onPointerCancel={(e) => finishPointer(e, true)}
      style={{
        touchAction: isDraggingThis ? 'none' : 'pan-y',
        backgroundColor: isDraggingThis ? 'var(--nn-primary-soft)' : 'transparent',
      }}
      className={`relative select-none overflow-hidden rounded-2xl outline-none transition-shadow ${
        isDraggingThis ? 'z-20 shadow-lg ring-2 ring-[var(--nn-primary-border)]' : ''
      }`}
    >
      {/* Swipe-right delete backdrop */}
      {swipeX > 4 && (
        <div
          aria-hidden="true"
          style={{
            backgroundColor: readyToDelete
              ? 'var(--nn-secondary-bg)'
              : 'var(--nn-secondary-soft)',
            color: 'var(--nn-secondary-ink)',
            opacity: Math.min(1, swipeX / 60),
          }}
          className="nn-wobbly-input absolute inset-0 flex items-center gap-2 px-4 text-xs font-semibold"
        >
          <AppIcon icon={Delete02Icon} size={18} />
          <span>{readyToDelete ? 'Release to delete' : 'Swipe to delete'}</span>
        </div>
      )}

      {/* Main row content */}
      <div
        style={{
          transform: `translateX(${swipeX}px)`,
          transition: isSwiping ? 'none' : 'transform 180ms ease-out',
          backgroundColor: isDraggingThis ? 'var(--nn-primary-soft)' : 'var(--nn-bg)',
        }}
        className={`relative z-10 flex items-center justify-between gap-3 px-2 ${
          isCompact ? 'min-h-[42px] py-1.5' : 'min-h-[50px] py-2.5'
        }`}
      >
        <div className="min-w-0 flex-1">
          <span
            className="relative inline-block max-w-full break-words text-[21px] font-medium leading-snug tracking-[-0.01em]"
            style={{
              color: item.isPurchased ? 'var(--nn-ink)' : 'var(--nn-ink)',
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

        {isDraggingThis && (
          <span
            aria-hidden="true"
            style={{ color: 'var(--nn-primary-ink)' }}
            className="shrink-0"
          >
            <AppIcon icon={DragDropVerticalIcon} size={18} />
          </span>
        )}
      </div>
    </motion.li>
  );
}
