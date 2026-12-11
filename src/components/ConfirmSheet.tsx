import { WobblyButton } from '../design-system/HandDrawn';
import { BottomSheet } from './BottomSheet';

interface ConfirmSheetProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  isBusy?: boolean;
}

export function ConfirmSheet({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'danger',
  isBusy = false,
}: ConfirmSheetProps) {
  return (
    <BottomSheet open={open} onClose={onClose} title={title}>
      <p
        className="text-sm leading-relaxed"
        style={{ color: 'var(--nn-muted)' }}
      >
        {description}
      </p>
      <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
        <WobblyButton
          tone="neutral"
          onClick={onClose}
          disabled={isBusy}
          className="min-h-[44px] px-5 py-2.5 text-sm"
        >
          {cancelLabel}
        </WobblyButton>
        <WobblyButton
          tone={tone === 'danger' ? 'secondary' : 'primary'}
          onClick={onConfirm}
          disabled={isBusy}
          className="min-h-[44px] px-5 py-2.5 text-sm"
        >
          {isBusy ? 'Working…' : confirmLabel}
        </WobblyButton>
      </div>
    </BottomSheet>
  );
}
