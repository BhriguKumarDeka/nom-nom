import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Add01Icon,
  Cancel01Icon,
  Delete02Icon,
  PencilEdit01Icon,
  Settings01Icon,
  StarIcon,
  Upload01Icon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../design-system/AppIcon';
import { WobblyButton } from '../design-system/HandDrawn';
import { THEME_LIST } from '../design-system/themes';
import type {
  AppSettings,
  ShoppingList,
  ThemeId,
} from '../types/grocery';
import type { ParsedImportListEntry } from '../utils/backup';
import { ConfirmSheet } from './ConfirmSheet';
import { ImportListSheet } from './ImportListSheet';
import { ListFormSheet } from './ListFormSheet';

interface SidebarDrawerProps {
  open: boolean;
  onClose: () => void;
  lists: ShoppingList[];
  activeListId: string | null;
  settings: AppSettings;
  onSelectList: (listId: string) => void;
  onCreateList: (name: string) => Promise<void>;
  onImportLists: (lists: ParsedImportListEntry[]) => Promise<void>;
  onRenameList: (listId: string, name: string) => Promise<void>;
  onTogglePinList: (listId: string, isPinned: boolean) => void;
  onDeleteList: (listId: string) => Promise<void>;
  onChangeTheme: (theme: ThemeId) => void;
  onOpenSettings: () => void;
}

export function SidebarDrawer({
  open,
  onClose,
  lists,
  activeListId,
  settings,
  onSelectList,
  onCreateList,
  onImportLists,
  onRenameList,
  onTogglePinList,
  onDeleteList,
  onChangeTheme,
  onOpenSettings,
}: SidebarDrawerProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [renamingList, setRenamingList] = useState<ShoppingList | null>(null);
  const [deletingList, setDeletingList] = useState<ShoppingList | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const orderedLists = useMemo(() => {
    return [...lists].sort((a, b) => {
      const pinDiff = Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned));
      if (pinDiff !== 0) return pinDiff;
      return a.createdAt - b.createdAt;
    });
  }, [lists]);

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

  const isOnlyList = lists.length <= 1;

  const handleConfirmDelete = async () => {
    if (!deletingList || isDeleting) return;
    setIsDeleting(true);
    try {
      await onDeleteList(deletingList.id);
      setDeletingList(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {open && (
          <div
            className="fixed inset-0 z-40 flex"
            role="dialog"
            aria-modal="true"
            aria-label="Lists and menu"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              onClick={onClose}
              className="fixed inset-0 bg-black/25"
            />

            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              style={{
                backgroundColor: 'var(--nn-surface)',
                borderColor: 'var(--nn-border)',
              }}
              className="relative z-10 flex h-full w-[84vw] max-w-[330px] flex-col rounded-none border-r p-5 shadow-2xl"
            >
              {/* Brand header */}
              <div className="flex items-center justify-between gap-2 pb-5">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/icons/nomnom-logo.png"
                    alt=""
                    aria-hidden="true"
                    className="h-10 w-10 object-contain"
                  />
                  <div>
                    <p
                      className="font-display text-xl font-semibold leading-tight"
                      style={{ color: 'var(--nn-ink)' }}
                    >
                      nom-nom
                    </p>
                    <p className="text-xs" style={{ color: 'var(--nn-muted)' }}>
                      Lettuce organize
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close sidebar"
                  style={{ color: 'var(--nn-ink)' }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-black/5"
                >
                  <AppIcon icon={Cancel01Icon} size={20} />
                </button>
              </div>

              {/* My Lists section (clean borderless rows, no metadata) */}
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="mb-3 flex items-center justify-between">
                  <h2
                    className="font-display text-sm font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--nn-muted)' }}
                  >
                    My Lists
                  </h2>

                  <div className="flex items-center gap-1.5">
                    <WobblyButton
                      tone="neutral"
                      onClick={() => setImportOpen(true)}
                      aria-label="Import JSON list"
                      className="min-h-[34px] px-2.5 py-1 text-xs"
                    >
                      <AppIcon icon={Upload01Icon} size={14} />
                      <span>Import</span>
                    </WobblyButton>

                    <WobblyButton
                      tone="primary"
                      onClick={() => setCreateOpen(true)}
                      className="min-h-[34px] px-3 py-1 text-xs"
                    >
                      <AppIcon icon={Add01Icon} size={14} />
                      <span>New</span>
                    </WobblyButton>
                  </div>
                </div>

                <div className="flex-1 space-y-1 overflow-y-auto pr-1">
                  {orderedLists.map((list) => {
                    const isActive = list.id === activeListId;
                    const isPinned = Boolean(list.isPinned);

                    return (
                      <div
                        key={list.id}
                        className="flex items-center gap-1 rounded-xl px-1.5 py-1 transition-colors hover:bg-black/[0.03]"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectList(list.id);
                            onClose();
                          }}
                          className="min-h-[38px] min-w-0 flex-1 text-left"
                        >
                          <span
                            className={`block truncate text-[15px] ${
                              isActive ? 'font-bold' : 'font-medium'
                            }`}
                            style={{
                              color: isActive
                                ? 'var(--nn-primary-ink)'
                                : 'var(--nn-ink)',
                            }}
                          >
                            {list.name}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onTogglePinList(list.id, !isPinned)}
                          aria-label={
                            isPinned ? `Unpin ${list.name}` : `Pin ${list.name}`
                          }
                          aria-pressed={isPinned}
                          style={{
                            color: isPinned
                              ? 'var(--nn-primary-ink)'
                              : 'var(--nn-muted)',
                          }}
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-black/5 ${
                            isPinned ? '[&_svg]:fill-current' : 'opacity-70 hover:opacity-100'
                          }`}
                        >
                          <AppIcon icon={StarIcon} size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() => setRenamingList(list)}
                          aria-label={`Rename ${list.name}`}
                          style={{ color: 'var(--nn-muted)' }}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl opacity-75 transition-opacity hover:bg-black/5 hover:opacity-100"
                        >
                          <AppIcon icon={PencilEdit01Icon} size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeletingList(list)}
                          aria-label={`Delete ${list.name}`}
                          style={{ color: 'var(--nn-muted)' }}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl opacity-75 transition-opacity hover:bg-black/5 hover:opacity-100"
                        >
                          <AppIcon icon={Delete02Icon} size={15} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Theme picker + Settings */}
              <div className="mt-4 space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <span
                    className="text-xs font-semibold"
                    style={{ color: 'var(--nn-muted)' }}
                  >
                    Theme
                  </span>
                  <div
                    className="flex items-center gap-2"
                    role="group"
                    aria-label="Choose color theme"
                  >
                    {THEME_LIST.map((theme) => {
                      const active = settings.theme === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => onChangeTheme(theme.id)}
                          aria-label={`Theme: ${theme.name}`}
                          aria-pressed={active}
                          title={theme.name}
                          style={{
                            borderColor: active
                              ? 'var(--nn-ink)'
                              : theme.primaryBorder,
                            background: `linear-gradient(135deg, ${theme.primaryBg} 50%, ${theme.secondaryBg} 50%)`,
                          }}
                          className={`h-7 w-7 rounded-full border-2 transition-transform ${
                            active ? 'scale-110' : 'hover:scale-105'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                <WobblyButton
                  tone="neutral"
                  onClick={() => {
                    onClose();
                    onOpenSettings();
                  }}
                  className="min-h-[46px] w-full px-4 py-2.5 text-sm"
                >
                  <AppIcon icon={Settings01Icon} size={18} />
                  <span>Settings</span>
                </WobblyButton>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <ListFormSheet
        open={createOpen}
        mode="create"
        onClose={() => setCreateOpen(false)}
        onSubmit={async (name) => {
          await onCreateList(name);
          onClose();
        }}
      />

      <ImportListSheet
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImportLists={async (imported) => {
          await onImportLists(imported);
          onClose();
        }}
      />

      <ListFormSheet
        open={Boolean(renamingList)}
        mode="rename"
        initialName={renamingList?.name ?? ''}
        onClose={() => setRenamingList(null)}
        onSubmit={async (newName) => {
          if (renamingList) {
            await onRenameList(renamingList.id, newName);
          }
        }}
      />

      <ConfirmSheet
        open={Boolean(deletingList)}
        onClose={() => setDeletingList(null)}
        onConfirm={handleConfirmDelete}
        title={`Delete "${deletingList?.name ?? ''}"?`}
        description={
          isOnlyList
            ? 'This removes the list and its items, and automatically creates a fresh empty "My Groceries" list so you always have a list ready.'
            : 'This permanently deletes this list and all items inside it.'
        }
        confirmLabel="Delete list"
        isBusy={isDeleting}
      />
    </>
  );
}
