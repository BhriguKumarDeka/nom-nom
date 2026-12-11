import React, { useEffect, useId, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Cancel01Icon } from '@hugeicons/core-free-icons';
import { AppIcon } from '../design-system/AppIcon';
import { WobblyButton, WobblySurface } from '../design-system/HandDrawn';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
}: BottomSheetProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;

    const timer = window.setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = panel.querySelector<HTMLElement>(
        'input, select, textarea, button:not([data-close-button])',
      );
      (focusable ?? panel).focus();
    }, 30);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus();
      }
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/25 backdrop-blur-[2px]"
          />

          <motion.div
            ref={panelRef}
            tabIndex={-1}
            initial={{ opacity: 0, y: 32, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="relative z-10 w-full max-w-lg outline-none"
          >
            <WobblySurface
              variant="neutral"
              shape="box"
              strokeWidth={2.4}
              className="p-5 pb-7 shadow-xl sm:p-6"
            >
              <div
                className="mx-auto mb-3 h-1.5 w-10 rounded-full sm:hidden"
                style={{ backgroundColor: 'var(--nn-border)' }}
              />

              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2
                    id={titleId}
                    className="font-display text-xl font-semibold"
                    style={{ color: 'var(--nn-ink)' }}
                  >
                    {title}
                  </h2>
                  {subtitle && (
                    <p
                      className="mt-0.5 text-sm"
                      style={{ color: 'var(--nn-muted)' }}
                    >
                      {subtitle}
                    </p>
                  )}
                </div>
                <WobblyButton
                  tone="neutral"
                  shape="pill"
                  data-close-button
                  onClick={onClose}
                  aria-label="Close dialog"
                  className="h-10 w-10 shrink-0"
                >
                  <AppIcon icon={Cancel01Icon} size={18} />
                </WobblyButton>
              </div>

              {children}
            </WobblySurface>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
