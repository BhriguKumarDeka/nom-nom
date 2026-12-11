import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  HardDrive,
  Info,
  RotateCcw,
  Smartphone,
  Sparkles,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { CATEGORIES } from '../data/categories';
import type {
  AppSettings,
  CategoryId,
  NomNomExportPayload,
} from '../types/grocery';
import { validateImportPayload } from '../utils/backup';
import { ConfirmSheet } from '../components/ConfirmSheet';
import { NomNomMascot } from '../components/NomNomIllustrations';

interface SettingsScreenProps {
  settings: AppSettings;
  isOnline: boolean;
  isInstalled: boolean;
  canPromptInstall: boolean;
  onPromptInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  onUpdateSettings: (patch: Partial<Omit<AppSettings, 'id'>>) => Promise<void>;
  onExportData: () => Promise<NomNomExportPayload>;
  onImportData: (payload: NomNomExportPayload) => Promise<{
    listCount: number;
    itemCount: number;
  }>;
  onResetData: () => Promise<void>;
  onAnnounce: (message: string) => void;
}

export function SettingsScreen({
  settings,
  isOnline,
  isInstalled,
  canPromptInstall,
  onPromptInstall,
  onUpdateSettings,
  onExportData,
  onImportData,
  onResetData,
  onAnnounce,
}: SettingsScreenProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] =
    useState<NomNomExportPayload | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const handleExport = async () => {
    setImportError(null);
    setStatusMessage(null);
    try {
      const payload = await onExportData();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10);
      const link = document.createElement('a');
      link.href = url;
      link.download = `nom-nom-backup-${dateStr}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      const msg = `Exported ${payload.lists.length} ${
        payload.lists.length === 1 ? 'list' : 'lists'
      } and ${payload.items.length} ${
        payload.items.length === 1 ? 'item' : 'items'
      }.`;
      setStatusMessage(msg);
      onAnnounce(msg);
    } catch {
      setImportError('Could not export your shopping data.');
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setStatusMessage(null);
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const validation = validateImportPayload(text);
      if (!validation.ok) {
        setImportError(validation.error);
        return;
      }
      setPendingImport(validation.payload);
    } catch {
      setImportError('Could not read the selected file.');
    }
  };

  const handleConfirmImport = async () => {
    if (!pendingImport || isBusy) return;
    setIsBusy(true);
    try {
      const result = await onImportData(pendingImport);
      setPendingImport(null);
      const msg = `Restored ${result.listCount} ${
        result.listCount === 1 ? 'list' : 'lists'
      } and ${result.itemCount} ${
        result.itemCount === 1 ? 'item' : 'items'
      }.`;
      setStatusMessage(msg);
      onAnnounce(msg);
    } catch {
      setImportError('Failed to import backup. Existing data was not changed.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirmReset = async () => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      await onResetData();
      setResetConfirmOpen(false);
      const msg = 'All data reset. A fresh "My Groceries" list is ready.';
      setStatusMessage(msg);
      onAnnounce(msg);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <section className="rounded-3xl border border-[#EFE6DA] bg-[#FFFCF7] p-4 shadow-xs sm:p-5">
        <h1 className="font-display text-2xl font-semibold text-[#493C35]">
          Settings
        </h1>
        <p className="text-sm text-[#6B5E54]">
          Preferences, backups, and offline app details.
        </p>
      </section>

      {/* Appearance preferences */}
      <section
        aria-labelledby="settings-appearance-heading"
        className="rounded-3xl border border-[#EFE6DA] bg-[#FFFCF7] p-4 shadow-xs sm:p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#6B5E54]" aria-hidden="true" />
          <h2
            id="settings-appearance-heading"
            className="font-display text-lg font-semibold text-[#493C35]"
          >
            Appearance
          </h2>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#493C35]">List spacing</p>
              <p className="text-xs text-[#6B5E54]">
                Choose roomy touch targets or fit more items on screen.
              </p>
            </div>
            <div className="inline-flex rounded-2xl border border-[#EFE6DA] bg-[#FFF9EF] p-1">
              {(['comfortable', 'compact'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={settings.density === option}
                  onClick={() => onUpdateSettings({ density: option })}
                  className={`min-h-[36px] rounded-xl px-3 py-1 text-xs font-semibold capitalize transition-colors ${
                    settings.density === option
                      ? 'bg-[#FFE49A] text-[#493C35]'
                      : 'text-[#6B5E54] hover:text-[#493C35]'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE6DA]/80 pt-3">
            <div>
              <p className="text-sm font-semibold text-[#493C35]">Motion</p>
              <p className="text-xs text-[#6B5E54]">
                Follow your device setting or minimize animations.
              </p>
            </div>
            <div className="inline-flex rounded-2xl border border-[#EFE6DA] bg-[#FFF9EF] p-1">
              {(
                [
                  { id: 'system', label: 'System' },
                  { id: 'reduced', label: 'Reduced' },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={settings.motionPreference === option.id}
                  onClick={() => onUpdateSettings({ motionPreference: option.id })}
                  className={`min-h-[36px] rounded-xl px-3 py-1 text-xs font-semibold transition-colors ${
                    settings.motionPreference === option.id
                      ? 'bg-[#FFE49A] text-[#493C35]'
                      : 'text-[#6B5E54] hover:text-[#493C35]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[#EFE6DA]/80 pt-3">
            <div>
              <label
                htmlFor="toggle-category-badges"
                className="text-sm font-semibold text-[#493C35]"
              >
                Show category tags on items
              </label>
              <p className="text-xs text-[#6B5E54]">
                Display small aisle labels next to items on wider screens.
              </p>
            </div>
            <input
              id="toggle-category-badges"
              type="checkbox"
              checked={settings.showCategoryBadges}
              onChange={(e) =>
                onUpdateSettings({ showCategoryBadges: e.target.checked })
              }
              className="h-5 w-5 rounded accent-[#493C35]"
            />
          </div>
        </div>
      </section>

      {/* Default categories */}
      <section
        aria-labelledby="settings-categories-heading"
        className="rounded-3xl border border-[#EFE6DA] bg-[#FFFCF7] p-4 shadow-xs sm:p-5 space-y-4"
      >
        <h2
          id="settings-categories-heading"
          className="font-display text-lg font-semibold text-[#493C35]"
        >
          Default categories
        </h2>

        <div className="flex items-center justify-between gap-3">
          <div>
            <label
              htmlFor="toggle-auto-categorize"
              className="text-sm font-semibold text-[#493C35]"
            >
              Auto-suggest categories
            </label>
            <p className="text-xs text-[#6B5E54]">
              Automatically group common items like milk, apples, or bread.
            </p>
          </div>
          <input
            id="toggle-auto-categorize"
            type="checkbox"
            checked={settings.autoCategorize}
            onChange={(e) =>
              onUpdateSettings({ autoCategorize: e.target.checked })
            }
            className="h-5 w-5 rounded accent-[#493C35]"
          />
        </div>

        <div className="border-t border-[#EFE6DA]/80 pt-3">
          <label
            htmlFor="default-category-select"
            className="mb-1.5 block text-sm font-semibold text-[#493C35]"
          >
            Fallback category for new items
          </label>
          <select
            id="default-category-select"
            value={settings.defaultCategory}
            onChange={(e) =>
              onUpdateSettings({
                defaultCategory: e.target.value as CategoryId,
              })
            }
            className="min-h-[44px] w-full rounded-2xl border border-[#EFE6DA] bg-[#FFF9EF] px-3.5 py-2 text-sm font-medium text-[#493C35]"
          >
            {CATEGORIES.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Data export, import, reset */}
      <section
        aria-labelledby="settings-data-heading"
        className="rounded-3xl border border-[#EFE6DA] bg-[#FFFCF7] p-4 shadow-xs sm:p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <HardDrive className="h-4 w-4 text-[#6B5E54]" aria-hidden="true" />
          <h2
            id="settings-data-heading"
            className="font-display text-lg font-semibold text-[#493C35]"
          >
            Your data & backups
          </h2>
        </div>

        <p className="text-xs leading-relaxed text-[#6B5E54]">
          All lists and items live locally on this device in IndexedDB. Export a
          JSON backup anytime or restore one from your device.
        </p>

        {statusMessage && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-[#B9D4AE] bg-[#E9F2E4] px-3.5 py-2.5 text-xs font-semibold text-[#35522B]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{statusMessage}</span>
          </div>
        )}

        {importError && (
          <div
            role="alert"
            className="rounded-2xl border border-[#F28B72] bg-[#FDE4DE] px-3.5 py-2.5 text-xs font-semibold text-[#6E2A1E]"
          >
            {importError}
          </div>
        )}

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-2xl border border-[#E5C97B] bg-[#FFE49A] px-4 py-2.5 text-sm font-semibold text-[#493C35] transition-colors hover:bg-[#FAD97D]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-2xl border border-[#EFE6DA] bg-[#FFF9EF] px-4 py-2.5 text-sm font-semibold text-[#493C35] transition-colors hover:bg-[#EFE6DA]"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Import JSON</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            aria-label="Import nom-nom JSON backup file"
            className="hidden"
          />
        </div>

        <div className="border-t border-[#EFE6DA]/80 pt-3">
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-[#F28B72] bg-[#FDE4DE]/70 px-4 py-2.5 text-sm font-semibold text-[#6E2A1E] transition-colors hover:bg-[#FDE4DE]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset application data</span>
          </button>
        </div>
      </section>

      {/* PWA Installation instructions */}
      <section
        aria-labelledby="settings-pwa-heading"
        className="rounded-3xl border border-[#EFE6DA] bg-[#FFFCF7] p-4 shadow-xs sm:p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-[#6B5E54]" aria-hidden="true" />
            <h2
              id="settings-pwa-heading"
              className="font-display text-lg font-semibold text-[#493C35]"
            >
              Install & offline app
            </h2>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              isOnline
                ? 'border-[#B9D4AE] bg-[#E9F2E4] text-[#35522B]'
                : 'border-[#D8CCF2] bg-[#F1ECFA] text-[#45356B]'
            }`}
          >
            {isOnline ? (
              <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isOnline ? 'Online' : 'Offline ready'}</span>
          </span>
        </div>

        {isInstalled ? (
          <p className="rounded-2xl border border-[#B9D4AE] bg-[#E9F2E4]/70 px-3.5 py-2.5 text-xs font-semibold text-[#35522B]">
            nom-nom is installed on your device and ready for offline grocery trips.
          </p>
        ) : (
          <>
            {canPromptInstall && (
              <button
                type="button"
                onClick={async () => {
                  const outcome = await onPromptInstall();
                  if (outcome === 'accepted') {
                    onAnnounce('nom-nom installed');
                  }
                }}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-[#E5C97B] bg-[#FFE49A] px-4 py-2.5 text-sm font-semibold text-[#493C35] transition-colors hover:bg-[#FAD97D]"
              >
                <Smartphone className="h-4 w-4" aria-hidden="true" />
                <span>Install nom-nom on this device</span>
              </button>
            )}

            <div className="space-y-2 rounded-2xl border border-[#EFE6DA] bg-[#FFF9EF] p-3.5 text-xs leading-relaxed text-[#6B5E54]">
              <p className="font-semibold text-[#493C35]">
                How to install as an app:
              </p>
              <ul className="list-disc space-y-1 pl-4">
                <li>
                  <strong className="text-[#493C35]">iPhone / iPad (Safari):</strong>{' '}
                  Tap the Share button, then choose <em>Add to Home Screen</em>.
                </li>
                <li>
                  <strong className="text-[#493C35]">Android (Chrome):</strong>{' '}
                  Open the browser menu (⋮) and tap <em>Install app</em> or{' '}
                  <em>Add to Home screen</em>.
                </li>
                <li>
                  <strong className="text-[#493C35]">Desktop (Chrome / Edge):</strong>{' '}
                  Click the install icon in the address bar or browser menu.
                </li>
              </ul>
            </div>
          </>
        )}
      </section>

      {/* About */}
      <section
        aria-labelledby="settings-about-heading"
        className="rounded-3xl border border-[#EFE6DA] bg-[#FFFCF7] p-4 shadow-xs sm:p-5"
      >
        <div className="flex items-center gap-3.5">
          <NomNomMascot className="h-12 w-12 shrink-0" />
          <div>
            <div className="flex items-center gap-2">
              <h2
                id="settings-about-heading"
                className="font-display text-lg font-semibold text-[#493C35]"
              >
                nom-nom
              </h2>
              <span className="rounded-full border border-[#EFE6DA] bg-[#FFF9EF] px-2.5 py-0.5 text-xs font-semibold text-[#6B5E54]">
                v1.0.0
              </span>
            </div>
            <p className="text-xs text-[#6B5E54]">
              Your little everyday shopping buddy.
            </p>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-[#6B5E54]">
              <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>No accounts, no tracking — your lists stay on your device.</span>
            </p>
          </div>
        </div>
      </section>

      {/* Import confirmation */}
      <ConfirmSheet
        open={Boolean(pendingImport)}
        onClose={() => setPendingImport(null)}
        onConfirm={handleConfirmImport}
        title="Replace current data with backup?"
        description={
          pendingImport
            ? `This backup contains ${pendingImport.lists.length} ${
                pendingImport.lists.length === 1 ? 'list' : 'lists'
              } and ${pendingImport.items.length} ${
                pendingImport.items.length === 1 ? 'item' : 'items'
              }. Importing will replace your current shopping lists on this device.`
            : ''
        }
        confirmLabel="Replace & import"
        tone="primary"
        isBusy={isBusy}
      />

      {/* Reset confirmation */}
      <ConfirmSheet
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={handleConfirmReset}
        title="Reset all nom-nom data?"
        description="This permanently deletes all shopping lists, grocery items, and custom preferences on this device, and restores a fresh empty default list. Consider exporting a JSON backup first."
        confirmLabel="Reset everything"
        isBusy={isBusy}
      />
    </div>
  );
}
