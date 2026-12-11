import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Cancel01Icon, Mic01Icon, StopIcon } from '@hugeicons/core-free-icons';
import { AppIcon } from '../design-system/AppIcon';
import { WobblyButton, WobblyVoiceWave } from '../design-system/HandDrawn';
import type { VoiceStatus } from '../hooks/useVoiceInput';

interface VoiceOverlayProps {
  open: boolean;
  status: VoiceStatus;
  transcript: string;
  errorMessage: string | null;
  onChangeTranscript: (val: string) => void;
  onStop: () => void;
  onRetry: () => void;
  onDiscard: () => void;
  onConfirmAdd: (text: string) => Promise<boolean>;
  onSwitchToText: () => void;
}

export function VoiceOverlay({
  open,
  status,
  transcript,
  errorMessage,
  onChangeTranscript,
  onStop,
  onRetry,
  onDiscard,
  onConfirmAdd,
  onSwitchToText,
}: VoiceOverlayProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onDiscard();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onDiscard]);

  const handleConfirmSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transcript.trim()) return;
    await onConfirmAdd(transcript);
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Voice input"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onDiscard}
            className="fixed inset-0 bg-black/20 backdrop-blur-[1px]"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            style={{
              backgroundColor: 'var(--nn-primary-soft)',
              borderColor: 'var(--nn-primary-border)',
            }}
            className="relative z-10 w-full max-w-xl rounded-t-[36px] border-t-2 px-6 pt-7 pb-10 shadow-2xl"
          >
            <button
              type="button"
              onClick={onDiscard}
              aria-label="Close voice overlay"
              style={{ color: 'var(--nn-ink)' }}
              className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5"
            >
              <AppIcon icon={Cancel01Icon} size={18} />
            </button>

            {status === 'listening' && (
              <div className="flex flex-col items-center text-center">
                <p
                  className="text-base font-medium"
                  style={{ color: 'var(--nn-ink)' }}
                >
                  Listening… Speak an item name
                </p>

                {transcript && (
                  <p
                    className="mt-2 rounded-full px-3 py-1 text-sm font-semibold"
                    style={{
                      backgroundColor: 'var(--nn-surface)',
                      color: 'var(--nn-ink)',
                    }}
                  >
                    “{transcript}”
                  </p>
                )}

                <div className="my-4">
                  <WobblyVoiceWave active />
                </div>

                <WobblyButton
                  tone="primary"
                  shape="box"
                  onClick={onStop}
                  aria-label="Stop listening"
                  className="h-14 w-20"
                >
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-md"
                    style={{
                      backgroundColor: 'var(--nn-primary-ink)',
                      color: '#FFFFFF',
                    }}
                  >
                    <AppIcon icon={StopIcon} size={14} />
                  </span>
                </WobblyButton>
              </div>
            )}

            {status === 'review' && (
              <form
                onSubmit={handleConfirmSubmit}
                className="mx-auto max-w-md space-y-4 text-center"
              >
                <p
                  className="font-display text-lg font-semibold"
                  style={{ color: 'var(--nn-ink)' }}
                >
                  Did you say…
                </p>
                <div>
                  <label htmlFor="voice-transcript-input" className="sr-only">
                    Recognized grocery item
                  </label>
                  <input
                    id="voice-transcript-input"
                    type="text"
                    value={transcript}
                    onChange={(e) => onChangeTranscript(e.target.value)}
                    style={{
                      borderColor: 'var(--nn-primary-border)',
                      backgroundColor: 'var(--nn-surface)',
                      color: 'var(--nn-ink)',
                    }}
                    className="nn-wobbly-input min-h-[48px] w-full border-2 px-4 py-2.5 text-center text-lg font-medium"
                  />
                </div>
                <div className="flex items-center justify-center gap-3 pt-1">
                  <WobblyButton
                    tone="neutral"
                    onClick={onDiscard}
                    className="min-h-[44px] px-5 py-2.5 text-sm"
                  >
                    Discard
                  </WobblyButton>
                  <WobblyButton
                    type="submit"
                    tone="secondary"
                    className="min-h-[44px] px-5 py-2.5 text-sm"
                  >
                    Confirm & Add
                  </WobblyButton>
                </div>
              </form>
            )}

            {(status === 'error' || status === 'unsupported' || status === 'idle') && (
              <div className="mx-auto max-w-md space-y-4 text-center">
                <p
                  className="font-display text-lg font-semibold"
                  style={{ color: 'var(--nn-ink)' }}
                >
                  {status === 'unsupported'
                    ? 'Voice input unavailable here'
                    : 'Could not hear clearly'}
                </p>
                <p className="text-sm" style={{ color: 'var(--nn-muted)' }}>
                  {errorMessage ??
                    'Speech recognition is unavailable in this browser. You can always type your items instead.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  {status !== 'unsupported' && (
                    <WobblyButton
                      tone="secondary"
                      onClick={onRetry}
                      className="min-h-[44px] px-5 py-2.5 text-sm"
                    >
                      <AppIcon icon={Mic01Icon} size={17} />
                      <span>Try again</span>
                    </WobblyButton>
                  )}
                  <WobblyButton
                    tone="neutral"
                    onClick={onSwitchToText}
                    className="min-h-[44px] px-5 py-2.5 text-sm"
                  >
                    Type instead
                  </WobblyButton>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
