import React, { useRef, useState } from 'react';
import {
  Download01Icon,
  InformationCircleIcon,
  PaintBoardIcon,
  RefreshIcon,
  SmartPhone01Icon,
  SparklesIcon,
  Tick02Icon,
  Upload01Icon,
  Wifi01Icon,
  WifiOff01Icon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../design-system/AppIcon';
import { WobblyButton, WobblySurface } from '../design-system/HandDrawn';
import { THEME_LIST } from '../design-system/themes';
import type {
  AppSettings,
  NomNomExportPayload,
  ThemeId,
} from '../types/grocery';
import { validateImportPayload } from '../utils/backup';
import { BottomSheet } from './BottomSheet';
import { ConfirmSheet } from './ConfirmSheet';

interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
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

export function SettingsSheet({
  open,
  onClose,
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
}: SettingsSheetProps) {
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
    <>
      <BottomSheet
        open={open}
        onClose={onClose}
        title="Settings"
        subtitle="Themes, backups, and offline app details."
      >
        <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
          {/* Pastel Theme selector */}
          <section aria-labelledby="settings-theme-heading" className="space-y-2.5">
            <div className="flex items-center gap-2">
              <AppIcon icon={PaintBoardIcon} size={17} />
              <h3
                id="settings-theme-heading"
                className="font-display text-base font-semibold"
                style={{ color: 'var(--nn-ink)' }}
              >
                Pastel Theme
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {THEME_LIST.map((theme) => {
                const selected = settings.theme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      onUpdateSettings({ theme: theme.id as ThemeId })
                    }
                    style={{
                      borderColor: selected
                        ? theme.primaryBorder
                        : 'var(--nn-border)',
                      backgroundColor: selected
                        ? theme.primarySoft
                        : 'var(--nn-bg)',
                    }}
                    className="nn-wobbly-input flex min-h-[56px] items-center gap-2.5 border-2 px-3 py-2 text-left transition-transform active:scale-[0.98]"
                  >
                    <span className="flex shrink-0 -space-x-1.5">
                      <span
                        className="h-5 w-5 rounded-full border border-white"
                        style={{ backgroundColor: theme.primaryBg }}
                      />
                      <span
                        className="h-5 w-5 rounded-full border border-white"
                        style={{ backgroundColor: theme.secondaryBg }}
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className="block truncate text-xs font-semibold"
                        style={{ color: 'var(--nn-ink)' }}
                      >
                        {theme.name}
                      </span>
                      <span
                        className="block truncate text-[11px]"
                        style={{ color: 'var(--nn-muted)' }}
                      >
                        {theme.tagline}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Appearance */}
          <section
            aria-labelledby="settings-appearance-heading"
            className="space-y-3 border-t pt-4"
            style={{ borderColor: 'var(--nn-border)' }}
          >
            <div className="flex items-center gap-2">
              <AppIcon icon={SparklesIcon} size={17} />
              <h3
                id="settings-appearance-heading"
                className="font-display text-base font-semibold"
                style={{ color: 'var(--nn-ink)' }}
              >
                Appearance
              </h3>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--nn-ink)' }}>
                  Spacing
                </p>
                <p className="text-xs" style={{ color: 'var(--nn-muted)' }}>
                  Roomy or compact item rows
                </p>
              </div>
              <div
                className="nn-wobbly-input inline-flex border p-1"
                style={{ borderColor: 'var(--nn-border)' }}
              >
                {(['comfortable', 'compact'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={settings.density === option}
                    onClick={() => onUpdateSettings({ density: option })}
                    style={{
                      backgroundColor:
                        settings.density === option
                          ? 'var(--nn-primary-bg)'
                          : 'transparent',
                      color:
                        settings.density === option
                          ? 'var(--nn-primary-ink)'
                          : 'var(--nn-muted)',
                    }}
                    className="min-h-[34px] rounded-xl px-3 py-1 text-xs font-semibold capitalize transition-colors"
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--nn-ink)' }}>
                  Motion
                </p>
                <p className="text-xs" style={{ color: 'var(--nn-muted)' }}>
                  Respect device setting or reduce animations
                </p>
              </div>
              <div
                className="nn-wobbly-input inline-flex border p-1"
                style={{ borderColor: 'var(--nn-border)' }}
              >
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
                    onClick={() =>
                      onUpdateSettings({ motionPreference: option.id })
                    }
                    style={{
                      backgroundColor:
                        settings.motionPreference === option.id
                          ? 'var(--nn-primary-bg)'
                          : 'transparent',
                      color:
                        settings.motionPreference === option.id
                          ? 'var(--nn-primary-ink)'
                          : 'var(--nn-muted)',
                    }}
                    className="min-h-[34px] rounded-xl px-3 py-1 text-xs font-semibold transition-colors"
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Backup & Data */}
          <section
            aria-labelledby="settings-data-heading"
            className="space-y-3 border-t pt-4"
            style={{ borderColor: 'var(--nn-border)' }}
          >
            <h3
              id="settings-data-heading"
              className="font-display text-base font-semibold"
              style={{ color: 'var(--nn-ink)' }}
            >
              Backups & Data
            </h3>

            {statusMessage && (
              <div
                role="status"
                className="nn-wobbly-input flex items-center gap-2 border px-3 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--nn-primary-soft)',
                  borderColor: 'var(--nn-primary-border)',
                  color: 'var(--nn-primary-ink)',
                }}
              >
                <AppIcon icon={Tick02Icon} size={16} />
                <span>{statusMessage}</span>
              </div>
            )}

            {importError && (
              <div
                role="alert"
                className="nn-wobbly-input border px-3 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--nn-secondary-soft)',
                  borderColor: 'var(--nn-secondary-border)',
                  color: 'var(--nn-secondary-ink)',
                }}
              >
                {importError}
              </div>
            )}

            <div className="flex flex-wrap gap-2.5">
              <WobblyButton
                tone="primary"
                onClick={handleExport}
                className="min-h-[44px] flex-1 px-4 py-2 text-xs"
              >
                <AppIcon icon={Download01Icon} size={16} />
                <span>Export JSON</span>
              </WobblyButton>

              <WobblyButton
                tone="neutral"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] flex-1 px-4 py-2 text-xs"
              >
                <AppIcon icon={Upload01Icon} size={16} />
                <span>Import JSON</span>
              </WobblyButton>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                aria-label="Import nom-nom JSON backup file"
                className="hidden"
              />
            </div>

            <WobblyButton
              tone="secondary"
              onClick={() => setResetConfirmOpen(true)}
              className="min-h-[44px] w-full px-4 py-2 text-xs"
            >
              <AppIcon icon={RefreshIcon} size={16} />
              <span>Reset application data</span>
            </WobblyButton>
          </section>

          {/* PWA Install & Status */}
          <section
            aria-labelledby="settings-pwa-heading"
            className="space-y-2.5 border-t pt-4"
            style={{ borderColor: 'var(--nn-border)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AppIcon icon={SmartPhone01Icon} size={17} />
                <h3
                  id="settings-pwa-heading"
                  className="font-display text-base font-semibold"
                  style={{ color: 'var(--nn-ink)' }}
                >
                  Offline & Install
                </h3>
              </div>

              <span
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                style={{
                  backgroundColor: isOnline
                    ? 'var(--nn-primary-soft)'
                    : 'var(--nn-secondary-soft)',
                  borderColor: isOnline
                    ? 'var(--nn-primary-border)'
                    : 'var(--nn-secondary-border)',
                  color: isOnline
                    ? 'var(--nn-primary-ink)'
                    : 'var(--nn-secondary-ink)',
                }}
              >
                <AppIcon icon={isOnline ? Wifi01Icon : WifiOff01Icon} size={13} />
                <span>{isOnline ? 'Online' : 'Offline ready'}</span>
              </span>
            </div>

            {isInstalled ? (
              <p className="text-xs font-medium" style={{ color: 'var(--nn-primary-ink)' }}>
                Installed on this device and ready offline.
              </p>
            ) : (
              <>
                {canPromptInstall && (
                  <WobblyButton
                    tone="primary"
                    onClick={async () => {
                      const outcome = await onPromptInstall();
                      if (outcome === 'accepted') {
                        onAnnounce('nom-nom installed');
                      }
                    }}
                    className="min-h-[44px] w-full px-4 py-2 text-xs"
                  >
                    <AppIcon icon={SmartPhone01Icon} size={16} />
                    <span>Install nom-nom</span>
                  </WobblyButton>
                )}

                <WobblySurface variant="neutral" className="p-3 text-xs leading-relaxed">
                  <p className="font-semibold" style={{ color: 'var(--nn-ink)' }}>
                    Install as an app:
                  </p>
                  <ul
                    className="mt-1 list-disc space-y-1 pl-4"
                    style={{ color: 'var(--nn-muted)' }}
                  >
                    <li>
                      <strong>iPhone / iPad:</strong> Safari Share → <em>Add to Home Screen</em>.
                    </li>
                    <li>
                      <strong>Android / Desktop:</strong> Browser menu → <em>Install app</em>.
                    </li>
                  </ul>
                </WobblySurface>
              </>
            )}
          </section>

          {/* About */}
          <section
            aria-labelledby="settings-about-heading"
            className="flex items-center gap-3 border-t pt-4"
            style={{ borderColor: 'var(--nn-border)' }}
          >
            <img
              src="/icons/nomnomlogo.svg"
              alt=""
              aria-hidden="true"
              className="h-11 w-11 shrink-0"
            />
            <div>
              <div className="flex items-center gap-2">
                <h3
                  id="settings-about-heading"
                  className="font-display text-base font-semibold"
                  style={{ color: 'var(--nn-ink)' }}
                >
                  nom-nom
                </h3>
                <span
                  className="rounded-full border px-2 py-0.5 text-[11px] font-semibold"
                  style={{
                    borderColor: 'var(--nn-border)',
                    color: 'var(--nn-muted)',
                  }}
                >
                  v1.0.0
                </span>
              </div>
              <p
                className="flex items-center gap-1 text-xs"
                style={{ color: 'var(--nn-muted)' }}
              >
                <AppIcon icon={InformationCircleIcon} size={13} />
                <span>Saved locally on your device. No accounts needed.</span>
              </p>
            </div>
          </section>
        </div>
      </BottomSheet>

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
              }. Importing replaces your current lists on this device.`
            : ''
        }
        confirmLabel="Replace & import"
        tone="primary"
        isBusy={isBusy}
      />

      <ConfirmSheet
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={handleConfirmReset}
        title="Reset all nom-nom data?"
        description="This permanently deletes all shopping lists, items, and custom preferences on this device, and creates a fresh empty default list."
        confirmLabel="Reset everything"
        isBusy={isBusy}
      />
    </>
  );
}
