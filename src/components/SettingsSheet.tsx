import React, { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Cancel01Icon,
  Compass01Icon,
  Download01Icon,
  RefreshIcon,
  SmartPhone01Icon,
  Tick02Icon,
  Upload01Icon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../design-system/AppIcon';
import { THEME_LIST } from '../design-system/themes';
import type {
  AppSettings,
  NomNomExportPayload,
  ThemeId,
} from '../types/grocery';
import { validateImportPayload } from '../utils/backup';
import { ConfirmSheet } from './ConfirmSheet';

interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  isOnline: boolean;
  isInstalled: boolean;
  canPromptInstall: boolean;
  needRefresh: boolean;
  isCheckingUpdate: boolean;
  updateStatusMessage: string | null;
  onCheckForUpdates: () => Promise<void>;
  onApplyUpdate: () => Promise<void>;
  onPromptInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  onUpdateSettings: (patch: Partial<Omit<AppSettings, 'id'>>) => void;
  onExportData: () => Promise<NomNomExportPayload>;
  onImportData: (payload: NomNomExportPayload) => Promise<{
    listCount: number;
    itemCount: number;
  }>;
  onResetData: () => Promise<void>;
  onStartTour: () => void;
  onAnnounce: (message: string) => void;
}

export function SettingsSheet({
  open,
  onClose,
  settings,
  isOnline,
  isInstalled,
  canPromptInstall,
  needRefresh,
  isCheckingUpdate,
  updateStatusMessage,
  onCheckForUpdates,
  onApplyUpdate,
  onPromptInstall,
  onUpdateSettings,
  onExportData,
  onImportData,
  onResetData,
  onStartTour,
  onAnnounce,
}: SettingsSheetProps) {
  const titleId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] =
    useState<NomNomExportPayload | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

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

  const handleDirectInstall = async () => {
    if (canPromptInstall) {
      const outcome = await onPromptInstall();
      if (outcome === 'accepted') {
        onAnnounce('nom-nom installed');
        return;
      }
    }
    setShowInstallHelp((prev) => !prev);
  };

  return (
    <>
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
              transition={{ duration: 0.14 }}
              onClick={onClose}
              className="fixed inset-0 bg-black/25"
            />

            {/* Straight, clean normal panel (no cropped wobbly SVG wrapper) */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 18 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              style={{
                backgroundColor: 'var(--nn-surface)',
                borderColor: 'var(--nn-border)',
              }}
              className="relative z-10 flex max-h-[86vh] w-full max-w-lg flex-col rounded-t-3xl border shadow-xl sm:rounded-3xl"
            >
              <div
                className="flex items-center justify-between border-b px-6 py-4"
                style={{ borderColor: 'var(--nn-border)' }}
              >
                <h2
                  id={titleId}
                  className="font-display text-xl font-semibold"
                  style={{ color: 'var(--nn-ink)' }}
                >
                  Settings
                </h2>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close settings"
                  style={{ color: 'var(--nn-ink)' }}
                  className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-black/5"
                >
                  <AppIcon icon={Cancel01Icon} size={20} />
                </button>
              </div>

              <div className="space-y-6 overflow-y-auto px-6 py-5">
                {/* Pastel Theme */}
                <section aria-labelledby="settings-theme-heading" className="space-y-3">
                  <h3
                    id="settings-theme-heading"
                    className="font-display text-base font-semibold"
                    style={{ color: 'var(--nn-ink)' }}
                  >
                    Theme
                  </h3>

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
                          className="flex min-h-[48px] items-center gap-2.5 rounded-2xl border-2 px-3 py-2 text-left transition-colors"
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
                          <span
                            className="truncate text-xs font-semibold"
                            style={{ color: 'var(--nn-ink)' }}
                          >
                            {theme.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Appearance */}
                <section
                  aria-labelledby="settings-appearance-heading"
                  className="space-y-3 border-t pt-5"
                  style={{ borderColor: 'var(--nn-border)' }}
                >
                  <h3
                    id="settings-appearance-heading"
                    className="font-display text-base font-semibold"
                    style={{ color: 'var(--nn-ink)' }}
                  >
                    Appearance
                  </h3>

                  <div className="flex items-center justify-between gap-3">
                    <span
                      className="text-sm font-medium"
                      style={{ color: 'var(--nn-ink)' }}
                    >
                      Spacing
                    </span>
                    <div
                      className="inline-flex rounded-xl border p-1"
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
                          className="min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold capitalize transition-colors"
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span
                      className="text-sm font-medium"
                      style={{ color: 'var(--nn-ink)' }}
                    >
                      Motion
                    </span>
                    <div
                      className="inline-flex rounded-xl border p-1"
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
                          className="min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors"
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </section>

                {/* Backups & Data */}
                <section
                  aria-labelledby="settings-data-heading"
                  className="space-y-3 border-t pt-5"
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
                      className="flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold"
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
                      className="rounded-xl border px-3 py-2 text-xs font-semibold"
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
                    <button
                      type="button"
                      onClick={handleExport}
                      style={{
                        backgroundColor: 'var(--nn-primary-bg)',
                        borderColor: 'var(--nn-primary-border)',
                        color: 'var(--nn-primary-ink)',
                      }}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-2xl border px-4 py-2 text-xs font-semibold"
                    >
                      <AppIcon icon={Download01Icon} size={16} />
                      <span>Export JSON</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        backgroundColor: 'var(--nn-bg)',
                        borderColor: 'var(--nn-border)',
                        color: 'var(--nn-ink)',
                      }}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-2xl border px-4 py-2 text-xs font-semibold"
                    >
                      <AppIcon icon={Upload01Icon} size={16} />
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

                  <button
                    type="button"
                    onClick={() => setResetConfirmOpen(true)}
                    style={{
                      backgroundColor: 'var(--nn-secondary-soft)',
                      borderColor: 'var(--nn-secondary-border)',
                      color: 'var(--nn-secondary-ink)',
                    }}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border px-4 py-2 text-xs font-semibold"
                  >
                    <AppIcon icon={RefreshIcon} size={16} />
                    <span>Reset application data</span>
                  </button>
                </section>

                {/* Direct Install */}
                <section
                  aria-labelledby="settings-pwa-heading"
                  className="space-y-3 border-t pt-5"
                  style={{ borderColor: 'var(--nn-border)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      id="settings-pwa-heading"
                      className="font-display text-base font-semibold"
                      style={{ color: 'var(--nn-ink)' }}
                    >
                      App Install
                    </h3>

                    <span
                      className="rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                      style={{
                        borderColor: 'var(--nn-border)',
                        color: 'var(--nn-muted)',
                      }}
                    >
                      {isOnline ? 'Online' : 'Offline ready'}
                    </span>
                  </div>

                  {isInstalled ? (
                    <p
                      className="text-xs font-semibold"
                      style={{ color: 'var(--nn-primary-ink)' }}
                    >
                      nom-nom is installed on this device.
                    </p>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={handleDirectInstall}
                        style={{
                          backgroundColor: 'var(--nn-primary-bg)',
                          borderColor: 'var(--nn-primary-border)',
                          color: 'var(--nn-primary-ink)',
                        }}
                        className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-semibold"
                      >
                        <AppIcon icon={SmartPhone01Icon} size={18} />
                        <span>Install nom-nom</span>
                      </button>

                      {showInstallHelp && (
                        <div
                          className="rounded-2xl border p-3 text-xs leading-relaxed"
                          style={{
                            borderColor: 'var(--nn-border)',
                            color: 'var(--nn-muted)',
                          }}
                        >
                          <p>
                            <strong>iPhone / iPad:</strong> Safari Share →{' '}
                            <em>Add to Home Screen</em>.
                          </p>
                          <p className="mt-1">
                            <strong>Android / Desktop:</strong> Browser menu →{' '}
                            <em>Install app</em>.
                          </p>
                        </div>
                      )}
                    </>
                  )}

                  {needRefresh ? (
                    <button
                      type="button"
                      onClick={onApplyUpdate}
                      style={{
                        backgroundColor: 'var(--nn-secondary-bg)',
                        borderColor: 'var(--nn-secondary-border)',
                        color: 'var(--nn-secondary-ink)',
                      }}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border px-4 py-2 text-xs font-semibold"
                    >
                      <AppIcon icon={RefreshIcon} size={16} />
                      <span>Update available — tap to reinstall & reload</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onCheckForUpdates}
                      disabled={isCheckingUpdate}
                      style={{
                        backgroundColor: 'var(--nn-bg)',
                        borderColor: 'var(--nn-border)',
                        color: 'var(--nn-ink)',
                      }}
                      className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl border px-4 py-2 text-xs font-semibold disabled:opacity-60"
                    >
                      <AppIcon icon={RefreshIcon} size={15} />
                      <span>
                        {isCheckingUpdate
                          ? 'Checking for updates…'
                          : 'Check for app updates'}
                      </span>
                    </button>
                  )}

                  {updateStatusMessage && (
                    <p
                      role="status"
                      className="text-center text-xs font-medium"
                      style={{ color: 'var(--nn-muted)' }}
                    >
                      {updateStatusMessage}
                    </p>
                  )}
                </section>

                {/* About & Footer */}
                <section
                  aria-labelledby="settings-about-heading"
                  className="space-y-4 border-t pt-5"
                  style={{ borderColor: 'var(--nn-border)' }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onStartTour();
                    }}
                    style={{
                      backgroundColor: 'var(--nn-bg)',
                      borderColor: 'var(--nn-border)',
                      color: 'var(--nn-ink)',
                    }}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl border px-4 py-2 text-xs font-semibold"
                  >
                    <AppIcon icon={Compass01Icon} size={16} />
                    <span>Interactive walkthrough</span>
                  </button>

                  <div className="flex items-center gap-3">
                    <img
                      src="/icons/nomnom-logo.png"
                      alt=""
                      aria-hidden="true"
                      className="h-10 w-10 shrink-0 object-contain"
                    />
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
                  </div>

                  <p
                    className="pt-1 text-center text-xs font-medium"
                    style={{ color: 'var(--nn-muted)' }}
                  >
                    Designed by Bhrigu
                  </p>
                </section>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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
