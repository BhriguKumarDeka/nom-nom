import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Add01Icon,
  Cancel01Icon,
  Delete02Icon,
  PencilEdit01Icon,
  Settings01Icon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../design-system/AppIcon';
import { WobblyButton } from '../design-system/HandDrawn';
import { THEME_LIST } from '../design-system/themes';
import type {
  AppSettings,
  ShoppingItem,
  ShoppingList,
  ThemeId,
} from '../types/grocery';
import { ConfirmSheet } from './ConfirmSheet';
import { ListFormSheet } from './ListFormSheet';

interface SidebarDrawerProps {
  open: boolean;
  onClose: () => void;
  lists: ShoppingList[];
  allItems: ShoppingItem[];
  activeListId: string | null;
  settings: AppSettings;
  onSelectList: (listId: string) => void;
  onCreateList: (name: string) => Promise<void>;
  onRenameList: (listId: string, name: string) => Promise<void>;
  onDeleteList: (listId: string) => Promise<void>;
  onChangeTheme: (theme: ThemeId) => void;
  onOpenSettings: () => void;
}

export function SidebarDrawer({
  open,
  onClose,
  lists,
  allItems,
  activeListId,
  settings,
  onSelectList,
  onCreateList,
  onRenameList,
  onDeleteList,
  onChangeTheme,
  onOpenSettings,
}: SidebarDrawerProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [renamingList, setRenamingList] = useState<ShoppingList | null>(null);
  const [deletingList, setDeletingList] = useState<ShoppingList | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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
              className="relative z-10 flex h-full w-[84vw] max-w-[330px] flex-col rounded-r-[28px] border-r p-5 shadow-2xl"
            >
              {/* Brand header */}
              <div className="flex items-center justify-between gap-2 pb-5">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/icons/nomnomlogo.svg"
                    alt=""
                    aria-hidden="true"
                    className="h-10 w-10"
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

              {/* My Lists section (no extra heading/tick icons) */}
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="mb-3 flex items-center justify-between">
                  <h2
                    className="font-display text-sm font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--nn-muted)' }}
                  >
                    My Lists
                  </h2>

                  <WobblyButton
                    tone="primary"
                    onClick={() => setCreateOpen(true)}
                    className="min-h-[34px] px-3 py-1 text-xs"
                  >
                    <AppIcon icon={Add01Icon} size={14} />
                    <span>New</span>
                  </WobblyButton>
                </div>

                <div className="flex-1 space-y-2 overflow-y-auto pr-1">
                  {lists.map((list) => {
                    const items = allItems.filter((i) => i.listId === list.id);
                    const total = items.length;
                    const done = items.filter((i) => i.isPurchased).length;
                    const left = total - done;
                    const isActive = list.id === activeListId;

                    return (
                      <div
                        key={list.id}
                        style={{
                          borderColor: isActive
                            ? 'var(--nn-primary-border)'
                            : 'var(--nn-border)',
                          backgroundColor: isActive
                            ? 'var(--nn-primary-soft)'
                            : 'var(--nn-bg)',
                        }}
                        className="nn-wobbly-input flex items-center gap-1.5 border-2 px-3 py-2 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectList(list.id);
                            onClose();
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <span
                            className="block truncate text-sm font-semibold"
                            style={{ color: 'var(--nn-ink)' }}
                          >
                            {list.name}
                          </span>
                          <p
                            className="text-[11px]"
                            style={{ color: 'var(--nn-muted)' }}
                          >
                            {total === 0
                              ? 'Empty'
                              : left === 0
                                ? `All ${total} done`
                                : `${left} of ${total} left`}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => setRenamingList(list)}
                          aria-label={`Rename ${list.name}`}
                          style={{ color: 'var(--nn-muted)' }}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl hover:bg-black/5"
                        >
                          <AppIcon icon={PencilEdit01Icon} size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeletingList(list)}
                          aria-label={`Delete ${list.name}`}
                          style={{ color: 'var(--nn-muted)' }}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl hover:bg-black/5"
                        >
                          <AppIcon icon={Delete02Icon} size={15} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Theme picker (no line above) + Settings button */}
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
