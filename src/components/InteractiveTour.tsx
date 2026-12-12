import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../design-system/AppIcon';

export interface TourStep {
  id: string;
  selector: string;
  title: string;
  description: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'add-item',
    selector: '[data-tour="add-button"]',
    title: 'Tap + to type inline',
    description:
      'Add items right in your list—no popups. Press Enter after each item to move to the next line.',
  },
  {
    id: 'voice-input',
    selector: '[data-tour="mic-button"]',
    title: 'Speak when hands are full',
    description:
      'Tap the mic to open the voice overlay and review what it heard before adding.',
  },
  {
    id: 'item-gestures',
    selector: '[data-tour="first-item"]',
    title: 'Tap, hold, or swipe items',
    description:
      'Tap to cross off, hold to rename inline, or swipe right to delete with Undo.',
  },
  {
    id: 'list-options',
    selector: '[data-tour="more-button"]',
    title: 'Reorder, number & clear',
    description:
      'Use ••• to reorder items, toggle numbered lists, or clear completed items.',
  },
  {
    id: 'sidebar-menu',
    selector: '[data-tour="logo-button"]',
    title: 'Lists, themes & backups',
    description:
      'Tap nom-nom to switch or pin lists, change pastel themes, or export backups.',
  },
];

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface InteractiveTourProps {
  open: boolean;
  onClose: () => void;
  hasItems: boolean;
  onEnsureSampleItem: () => Promise<string | null>;
  onCleanupSampleItem: (sampleId: string) => void;
}

export function InteractiveTour({
  open,
  onClose,
  hasItems,
  onEnsureSampleItem,
  onCleanupSampleItem,
}: InteractiveTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [measured, setMeasured] = useState<{
    stepId: string;
    targetRect: RectBox | null;
  }>({ stepId: '', targetRect: null });
  const [viewport, setViewport] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? window.innerHeight : 844,
  });

  const sampleItemIdRef = useRef<string | null>(null);

  const currentStep = TOUR_STEPS[stepIndex];
  const isLastStep = stepIndex === TOUR_STEPS.length - 1;
  const targetRect =
    currentStep && measured.stepId === currentStep.id ? measured.targetRect : null;

  const finishTour = useCallback(() => {
    if (sampleItemIdRef.current) {
      onCleanupSampleItem(sampleItemIdRef.current);
      sampleItemIdRef.current = null;
    }
    setStepIndex(0);
    onClose();
  }, [onCleanupSampleItem, onClose]);

  useEffect(() => {
    if (!open) {
      setStepIndex(0);
      return;
    }

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        finishTour();
      } else if (e.key === 'ArrowRight') {
        setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setStepIndex((i) => Math.max(0, i - 1));
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, finishTour]);

  useEffect(() => {
    if (!open || !currentStep) return;
    if (
      currentStep.id === 'item-gestures' &&
      !hasItems &&
      !sampleItemIdRef.current
    ) {
      void onEnsureSampleItem().then((createdId) => {
        if (createdId) {
          sampleItemIdRef.current = createdId;
        }
      });
    }
  }, [open, currentStep, hasItems, onEnsureSampleItem]);

  const measurePositions = useCallback(() => {
    if (!open || !currentStep) return;
    setViewport({ w: window.innerWidth, h: window.innerHeight });

    const targetEl = document.querySelector<HTMLElement>(currentStep.selector);
    const nextTarget: RectBox | null = targetEl
      ? (() => {
          const r = targetEl.getBoundingClientRect();
          return {
            top: r.top,
            left: r.left,
            width: r.width,
            height: r.height,
          };
        })()
      : null;

    setMeasured({
      stepId: currentStep.id,
      targetRect: nextTarget,
    });
  }, [open, currentStep]);

  useLayoutEffect(() => {
    if (!open) return;
    measurePositions();
    const raf = window.requestAnimationFrame(measurePositions);
    const t = window.setTimeout(measurePositions, 80);

    window.addEventListener('resize', measurePositions);
    window.addEventListener('scroll', measurePositions, true);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t);
      window.removeEventListener('resize', measurePositions);
      window.removeEventListener('scroll', measurePositions, true);
    };
  }, [open, stepIndex, hasItems, measurePositions]);

  const pad = 6;
  const spot: RectBox | null = targetRect
    ? {
        top: Math.max(4, targetRect.top - pad),
        left: Math.max(4, targetRect.left - pad),
        width: targetRect.width + pad * 2,
        height: targetRect.height + pad * 2,
      }
    : null;

  const targetCenterY = spot ? spot.top + spot.height / 2 : viewport.h / 2;
  const targetInLowerHalf = targetCenterY > viewport.h * 0.52;

  const cardStyle: React.CSSProperties = spot
    ? targetInLowerHalf
      ? {
          bottom: Math.min(
            viewport.h - 210,
            Math.max(16, viewport.h - spot.top + 24),
          ),
        }
      : {
          top: Math.min(
            viewport.h - 220,
            Math.max(16, spot.top + spot.height + 24),
          ),
        }
    : {
        top: '50%',
        transform: 'translateY(-50%)',
      };

  return (
    <AnimatePresence>
      {open && currentStep && (
        <div
          className="pointer-events-none fixed inset-0 z-50"
          role="dialog"
          aria-modal="true"
          aria-label={`Interactive walkthrough step ${stepIndex + 1} of ${TOUR_STEPS.length}: ${currentStep.title}`}
        >
          {/* 4-quadrant subtle backdrop so spotlighted control remains clickable */}
          {spot ? (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-auto fixed inset-x-0 top-0 bg-black/25 transition-all duration-150"
                style={{ height: Math.max(0, spot.top) }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-auto fixed left-0 bg-black/25 transition-all duration-150"
                style={{
                  top: spot.top,
                  width: Math.max(0, spot.left),
                  height: spot.height,
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-auto fixed right-0 bg-black/25 transition-all duration-150"
                style={{
                  top: spot.top,
                  left: spot.left + spot.width,
                  height: spot.height,
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-auto fixed inset-x-0 bottom-0 bg-black/25 transition-all duration-150"
                style={{ top: spot.top + spot.height }}
              />
            </>
          ) : (
            <div
              aria-hidden="true"
              className="pointer-events-auto fixed inset-0 bg-black/25"
            />
          )}

          {/* Subtle solid normal div dialogue card */}
          <div
            style={cardStyle}
            className="pointer-events-auto fixed inset-x-0 z-30 mx-auto w-[90vw] max-w-xs"
          >
            <motion.div
              key={currentStep.id}
              initial={{ opacity: 0, y: targetInLowerHalf ? 8 : -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              style={{
                backgroundColor: 'var(--nn-surface)',
                borderColor: 'var(--nn-border)',
              }}
              className="rounded-2xl border p-4 shadow-lg"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  style={{
                    backgroundColor: 'var(--nn-primary-soft)',
                    color: 'var(--nn-primary-ink)',
                  }}
                >
                  {stepIndex + 1} of {TOUR_STEPS.length}
                </span>

                <button
                  type="button"
                  onClick={finishTour}
                  aria-label="Skip walkthrough"
                  style={{ color: 'var(--nn-muted)' }}
                  className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-black/5"
                >
                  <AppIcon icon={Cancel01Icon} size={16} />
                </button>
              </div>

              <h2
                className="mt-2 font-display text-base font-bold"
                style={{ color: 'var(--nn-ink)' }}
              >
                {currentStep.title}
              </h2>
              <p
                className="mt-1 text-xs leading-relaxed"
                style={{ color: 'var(--nn-muted)' }}
              >
                {currentStep.description}
              </p>

              <div className="mt-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1" aria-hidden="true">
                  {TOUR_STEPS.map((s, idx) => (
                    <span
                      key={s.id}
                      className="h-1.5 rounded-full transition-all"
                      style={{
                        width: idx === stepIndex ? '14px' : '6px',
                        backgroundColor:
                          idx === stepIndex
                            ? 'var(--nn-primary-border)'
                            : 'var(--nn-border)',
                      }}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  {stepIndex > 0 && (
                    <button
                      type="button"
                      onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                      aria-label="Back"
                      style={{
                        backgroundColor: 'var(--nn-bg)',
                        borderColor: 'var(--nn-border)',
                        color: 'var(--nn-ink)',
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border transition-colors hover:bg-black/5"
                    >
                      <AppIcon icon={ArrowLeft01Icon} size={16} />
                    </button>
                  )}

                  {isLastStep ? (
                    <button
                      type="button"
                      onClick={finishTour}
                      style={{
                        backgroundColor: 'var(--nn-primary-bg)',
                        borderColor: 'var(--nn-primary-border)',
                        color: 'var(--nn-primary-ink)',
                      }}
                      className="inline-flex min-h-[36px] items-center justify-center rounded-xl border px-3.5 py-1 text-xs font-semibold transition-opacity hover:opacity-90"
                    >
                      Let&apos;s shop!
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setStepIndex((i) => i + 1)}
                      aria-label="Next"
                      style={{
                        backgroundColor: 'var(--nn-primary-bg)',
                        borderColor: 'var(--nn-primary-border)',
                        color: 'var(--nn-primary-ink)',
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border transition-opacity hover:opacity-90"
                    >
                      <AppIcon icon={ArrowRight01Icon} size={16} />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
