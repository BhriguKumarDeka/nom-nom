import { useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { DEFAULT_SETTINGS, db } from './db/database';
import { groceryStore } from './db/groceryStore';
import { applyThemeCssVars } from './design-system/themes';
import { usePwaStatus } from './hooks/usePwaStatus';
import { usePwaUpdate } from './hooks/usePwaUpdate';
import type { AppSettings, ShoppingItem, ShoppingList } from './types/grocery';
import { WobblyButton } from './design-system/HandDrawn';
import { InteractiveTour } from './components/InteractiveTour';
import { ListFormSheet } from './components/ListFormSheet';
import { SettingsSheet } from './components/SettingsSheet';
import { SidebarDrawer } from './components/SidebarDrawer';
import { ShoppingListScreen } from './screens/ShoppingListScreen';

export function App() {
  const [initError, setInitError] = useState<string | null>(null);
  const [lists, setLists] = useState<ShoppingList[]>([]);
  const [allItems, setAllItems] = useState<ShoppingItem[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [createListSheetOpen, setCreateListSheetOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [deletedUndo, setDeletedUndo] = useState<ShoppingItem | null>(null);

  const pwa = usePwaStatus();
  const pwaUpdate = usePwaUpdate();

  const announce = useCallback((message: string) => {
    setAnnouncement(message);
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    if (!deletedUndo) return;
    const timer = window.setTimeout(() => setDeletedUndo(null), 4500);
    return () => window.clearTimeout(timer);
  }, [deletedUndo]);

  const hydrateFromDb = useCallback(async () => {
    await groceryStore.ensureInitialized();
    const [dbLists, dbItems, dbSettings] = await Promise.all([
      db.lists.orderBy('createdAt').toArray(),
      db.items.orderBy('createdAt').toArray(),
      db.settings.get('app-settings'),
    ]);
    setLists(dbLists);
    setAllItems(dbItems);
    setSettings({ ...DEFAULT_SETTINGS, ...(dbSettings ?? {}) });
  }, []);

  useEffect(() => {
    let mounted = true;
    hydrateFromDb().catch((err) => {
      if (mounted) {
        setInitError(
          err instanceof Error
            ? `Local storage could not initialize: ${err.message}`
            : 'Local storage could not initialize on this browser.',
        );
      }
    });
    return () => {
      mounted = false;
    };
  }, [hydrateFromDb]);

  useEffect(() => {
    applyThemeCssVars(settings.theme);
  }, [settings.theme]);

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-reduced-motion',
      settings.motionPreference === 'reduced' ? 'true' : 'false',
    );
  }, [settings.motionPreference]);

  const activeList = useMemo(() => {
    if (lists.length === 0) return undefined;
    return (
      lists.find((list) => list.id === settings.activeListId) ?? lists[0]
    );
  }, [lists, settings.activeListId]);

  const handleSelectList = useCallback(
    (listId: string) => {
      setSettings((prev) => ({ ...prev, activeListId: listId }));
      const chosen = lists.find((l) => l.id === listId);
      if (chosen) announce(`Switched to ${chosen.name}`);
      void groceryStore.setActiveList(listId).catch(() => {});
    },
    [lists, announce],
  );

  const handleToggleListOrdered = useCallback(
    (listId: string, isOrdered: boolean) => {
      setLists((prev) =>
        prev.map((l) => (l.id === listId ? { ...l, isOrdered } : l)),
      );
      void groceryStore.toggleListOrdered(listId, isOrdered).catch(() => {});
    },
    [],
  );

  const handleToggleListPinned = useCallback(
    (listId: string, isPinned: boolean) => {
      setLists((prev) =>
        prev.map((l) => (l.id === listId ? { ...l, isPinned } : l)),
      );
      const target = lists.find((l) => l.id === listId);
      if (target) {
        announce(isPinned ? `Pinned ${target.name}` : `Unpinned ${target.name}`);
      }
      void groceryStore.toggleListPinned(listId, isPinned).catch(() => {});
    },
    [lists, announce],
  );

  const handleAddItem = useCallback(
    async (input: { listId: string; name: string }) => {
      const targetListId =
        input.listId || (await groceryStore.ensureInitialized());
      const created = await groceryStore.addItem({
        listId: targetListId,
        name: input.name,
      });
      setAllItems((prev) => {
        if (prev.some((i) => i.id === created.id)) return prev;
        return [...prev, created];
      });
      if (lists.length === 0) {
        await hydrateFromDb();
      }
    },
    [lists.length, hydrateFromDb],
  );

  const handleUpdateItem = useCallback(async (itemId: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setAllItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? { ...item, name: trimmed, updatedAt: Date.now() }
          : item,
      ),
    );
    await groceryStore.updateItem(itemId, { name: trimmed });
  }, []);

  const handleTogglePurchased = useCallback(
    (itemId: string) => {
      let nextStatus = false;
      let itemName = '';
      setAllItems((prev) =>
        prev.map((item) => {
          if (item.id !== itemId) return item;
          nextStatus = !item.isPurchased;
          itemName = item.name;
          return {
            ...item,
            isPurchased: nextStatus,
            updatedAt: Date.now(),
          };
        }),
      );
      if (itemName) {
        announce(
          nextStatus ? `Completed ${itemName}` : `Unchecked ${itemName}`,
        );
      }
      void groceryStore.setItemPurchased(itemId, nextStatus).catch(() => {});
    },
    [announce],
  );

  const handleReorderItems = useCallback(
    (listId: string, orderedIds: string[]) => {
      const orderMap = new Map<string, number>();
      orderedIds.forEach((id, idx) => orderMap.set(id, idx + 1));
      setAllItems((prev) =>
        prev.map((item) =>
          item.listId === listId && orderMap.has(item.id)
            ? { ...item, sortOrder: orderMap.get(item.id) }
            : item,
        ),
      );
      void groceryStore.reorderItems(listId, orderedIds).catch(() => {});
    },
    [],
  );

  const handleDeleteItem = useCallback(
    (itemId: string) => {
      const target = allItems.find((item) => item.id === itemId);
      setAllItems((prev) => prev.filter((item) => item.id !== itemId));
      if (target) {
        setToastMessage(null);
        setDeletedUndo(target);
        setAnnouncement(`Deleted ${target.name}`);
      }
      void groceryStore.deleteItem(itemId).catch(() => {});
    },
    [allItems],
  );

  const handleUndoDelete = useCallback(() => {
    if (!deletedUndo) return;
    const restored = deletedUndo;
    setDeletedUndo(null);
    setAllItems((prev) => {
      if (prev.some((i) => i.id === restored.id)) return prev;
      return [...prev, restored];
    });
    announce(`Restored ${restored.name}`);
    void groceryStore.restoreItem(restored).catch(() => {});
  }, [deletedUndo, announce]);

  const handleClearCompleted = useCallback(
    async (listId: string) => {
      setAllItems((prev) =>
        prev.filter((item) => !(item.listId === listId && item.isPurchased)),
      );
      const removed = await groceryStore.clearCompleted(listId);
      announce(
        `Cleared ${removed} completed ${removed === 1 ? 'item' : 'items'}`,
      );
    },
    [announce],
  );

  const handleUpdateSettings = useCallback(
    (patch: Partial<Omit<AppSettings, 'id'>>) => {
      setSettings((prev) => ({ ...prev, ...patch }));
      void groceryStore.updateSettings(patch).catch(() => {});
    },
    [],
  );

  const handleEnsureTourSample = useCallback(async (): Promise<string | null> => {
    const targetListId =
      activeList?.id || (await groceryStore.ensureInitialized());
    const existingForList = allItems.filter((i) => i.listId === targetListId);
    if (existingForList.length > 0) return null;

    const sample = await groceryStore.addItem({
      listId: targetListId,
      name: 'fresh strawberries',
    });
    setAllItems((prev) => {
      if (prev.some((i) => i.id === sample.id)) return prev;
      return [...prev, sample];
    });
    return sample.id;
  }, [activeList?.id, allItems]);

  const handleCleanupTourSample = useCallback((sampleId: string) => {
    setAllItems((prev) => prev.filter((item) => item.id !== sampleId));
    void groceryStore.deleteItem(sampleId).catch(() => {});
  }, []);

  const activeListItemCount = useMemo(() => {
    if (!activeList) return 0;
    return allItems.filter((item) => item.listId === activeList.id).length;
  }, [activeList, allItems]);

  return (
    <MotionConfig
      reducedMotion={settings.motionPreference === 'reduced' ? 'always' : 'user'}
    >
      {initError && (
        <div
          role="alert"
          style={{
            backgroundColor: 'var(--nn-secondary-soft)',
            borderColor: 'var(--nn-secondary-border)',
            color: 'var(--nn-secondary-ink)',
          }}
          className="mx-auto mt-3 max-w-md rounded-2xl border px-4 py-3 text-xs font-semibold"
        >
          {initError}
        </div>
      )}

      {/* PWA Update Notification Banner */}
      {pwaUpdate.needRefresh && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-0 top-3 z-50 mx-auto max-w-md px-4"
        >
          <div
            style={{
              backgroundColor: 'var(--nn-surface)',
              borderColor: 'var(--nn-primary-border)',
            }}
            className="nn-wobbly-input flex items-center justify-between gap-3 border-2 px-4 py-2.5 shadow-lg"
          >
            <div className="min-w-0">
              <p
                className="text-xs font-bold"
                style={{ color: 'var(--nn-ink)' }}
              >
                New nom-nom update ready!
              </p>
              <p className="text-[11px]" style={{ color: 'var(--nn-muted)' }}>
                Tap update to load the latest version.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={pwaUpdate.dismissUpdate}
                style={{ color: 'var(--nn-muted)' }}
                className="px-2 py-1 text-xs font-semibold"
              >
                Later
              </button>
              <WobblyButton
                tone="primary"
                onClick={pwaUpdate.applyUpdate}
                className="min-h-[34px] px-3 py-1 text-xs"
              >
                Update
              </WobblyButton>
            </div>
          </div>
        </div>
      )}

      <ShoppingListScreen
        activeList={activeList}
        lists={lists}
        allItems={allItems}
        settings={settings}
        isOnline={pwa.isOnline}
        onOpenSidebar={() => setSidebarOpen(true)}
        onOpenTour={() => setTourOpen(true)}
        onSelectList={handleSelectList}
        onOpenCreateList={() => setCreateListSheetOpen(true)}
        onToggleListOrdered={handleToggleListOrdered}
        onAddItem={handleAddItem}
        onUpdateItem={handleUpdateItem}
        onTogglePurchased={handleTogglePurchased}
        onReorderItems={handleReorderItems}
        onDeleteItem={handleDeleteItem}
        onClearCompleted={handleClearCompleted}
        onAnnounce={announce}
      />

      <SidebarDrawer
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        lists={lists}
        activeListId={activeList?.id ?? null}
        settings={settings}
        onSelectList={handleSelectList}
        onCreateList={async (name) => {
          const created = await groceryStore.createList(name);
          setLists((prev) => [...prev, created]);
          setSettings((prev) => ({ ...prev, activeListId: created.id }));
          announce(`Created list ${created.name}`);
        }}
        onRenameList={async (listId, name) => {
          const updated = await groceryStore.renameList(listId, name);
          setLists((prev) =>
            prev.map((l) => (l.id === listId ? updated : l)),
          );
          announce(`Renamed list to ${name}`);
        }}
        onTogglePinList={handleToggleListPinned}
        onDeleteList={async (listId) => {
          await groceryStore.deleteList(listId);
          await hydrateFromDb();
          announce('Deleted shopping list');
        }}
        onChangeTheme={(theme) => handleUpdateSettings({ theme })}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <SettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        isOnline={pwa.isOnline}
        isInstalled={pwa.isInstalled}
        canPromptInstall={pwa.canPromptInstall}
        needRefresh={pwaUpdate.needRefresh}
        isCheckingUpdate={pwaUpdate.isChecking}
        updateStatusMessage={pwaUpdate.updateStatusMessage}
        onCheckForUpdates={pwaUpdate.checkForUpdates}
        onApplyUpdate={pwaUpdate.applyUpdate}
        onPromptInstall={pwa.promptInstall}
        onUpdateSettings={handleUpdateSettings}
        onExportData={() => groceryStore.exportData()}
        onImportData={async (payload) => {
          const res = await groceryStore.replaceAllData(payload);
          await hydrateFromDb();
          return res;
        }}
        onResetData={async () => {
          await groceryStore.resetAllData();
          await hydrateFromDb();
        }}
        onStartTour={() => setTourOpen(true)}
        onAnnounce={announce}
      />

      <InteractiveTour
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        hasItems={activeListItemCount > 0}
        onEnsureSampleItem={handleEnsureTourSample}
        onCleanupSampleItem={handleCleanupTourSample}
      />

      <ListFormSheet
        open={createListSheetOpen}
        mode="create"
        onClose={() => setCreateListSheetOpen(false)}
        onSubmit={async (name) => {
          const created = await groceryStore.createList(name);
          setLists((prev) => [...prev, created]);
          setSettings((prev) => ({ ...prev, activeListId: created.id }));
          announce(`Created list ${created.name}`);
        }}
      />

      {/* Polite screen-reader live region */}
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {/* Undo toast on item deletion */}
      {deletedUndo ? (
        <div
          role="status"
          className="fixed bottom-6 left-5 z-40 sm:left-8"
        >
          <div
            style={{
              backgroundColor: 'var(--nn-ink)',
              color: 'var(--nn-bg)',
            }}
            className="nn-wobbly-input flex items-center gap-3 px-4 py-2 text-xs font-semibold shadow-lg"
          >
            <span>Deleted {deletedUndo.name}</span>
            <button
              type="button"
              onClick={handleUndoDelete}
              style={{ color: 'var(--nn-primary-bg)' }}
              className="rounded-lg px-1.5 py-0.5 font-bold underline underline-offset-2"
            >
              Undo
            </button>
          </div>
        </div>
      ) : (
        toastMessage && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed bottom-6 left-5 z-40 sm:left-8"
          >
            <div
              style={{
                backgroundColor: 'var(--nn-ink)',
                color: 'var(--nn-bg)',
              }}
              className="nn-wobbly-input px-3.5 py-2 text-xs font-semibold shadow-md"
            >
              {toastMessage}
            </div>
          </div>
        )
      )}
    </MotionConfig>
  );
}

export default App;
