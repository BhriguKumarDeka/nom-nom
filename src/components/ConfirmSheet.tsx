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
      <p className="text-sm leading-relaxed text-[#6B5E54]">{description}</p>
      <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onClose}
          disabled={isBusy}
          className="min-h-[44px] rounded-2xl border border-[#EFE6DA] bg-[#FFF9EF] px-5 py-2.5 text-sm font-semibold text-[#493C35] transition-colors hover:bg-[#EFE6DA] disabled:opacity-60"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={isBusy}
          className={
            tone === 'danger'
              ? 'min-h-[44px] rounded-2xl border border-[#E57358] bg-[#F28B72] px-5 py-2.5 text-sm font-semibold text-[#493C35] transition-colors hover:bg-[#EC7B60] disabled:opacity-60'
              : 'min-h-[44px] rounded-2xl border border-[#E5C97B] bg-[#FFE49A] px-5 py-2.5 text-sm font-semibold text-[#493C35] transition-colors hover:bg-[#FAD97D] disabled:opacity-60'
          }
        >
          {isBusy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </BottomSheet>
  );
}
