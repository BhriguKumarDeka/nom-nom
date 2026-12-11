import { useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { DEFAULT_SETTINGS, db } from './db/database';
import { groceryStore } from './db/groceryStore';
import { useDexieLiveQuery } from './db/useLiveQuery';
import { applyThemeCssVars } from './design-system/themes';
import { usePwaStatus } from './hooks/usePwaStatus';
import { ListFormSheet } from './components/ListFormSheet';
import { SettingsSheet } from './components/SettingsSheet';
import { SidebarDrawer } from './components/SidebarDrawer';
import { ShoppingListScreen } from './screens/ShoppingListScreen';

export function App() {
  const [initError, setInitError] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [createListSheetOpen, setCreateListSheetOpen] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const pwa = usePwaStatus();

  const announce = useCallback((message: string) => {
    setAnnouncement(message);
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    let mounted = true;
    groceryStore
      .ensureInitialized()
      .then(() => {
        if (mounted) setIsInitialized(true);
      })
      .catch((err) => {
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
  }, []);

  const listsQuery = useDexieLiveQuery(
    () => db.lists.orderBy('createdAt').toArray(),
    [isInitialized],
  );
  const itemsQuery = useDexieLiveQuery(
    () => db.items.orderBy('createdAt').toArray(),
    [isInitialized],
  );
  const settingsQuery = useDexieLiveQuery(
    () => db.settings.get('app-settings'),
    [isInitialized],
  );

  const lists = listsQuery.data ?? [];
  const allItems = itemsQuery.data ?? [];
  const settings = { ...DEFAULT_SETTINGS, ...(settingsQuery.data ?? {}) };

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

  const dbError =
    initError ||
    listsQuery.error?.message ||
    itemsQuery.error?.message ||
    settingsQuery.error?.message ||
    null;

  return (
    <MotionConfig
      reducedMotion={settings.motionPreference === 'reduced' ? 'always' : 'user'}
    >
      {dbError && (
        <div
          role="alert"
          style={{
            backgroundColor: 'var(--nn-secondary-soft)',
            borderColor: 'var(--nn-secondary-border)',
            color: 'var(--nn-secondary-ink)',
          }}
          className="mx-auto mt-3 max-w-md rounded-2xl border px-4 py-3 text-xs font-semibold"
        >
          {dbError}
        </div>
      )}

      <ShoppingListScreen
        activeList={activeList}
        lists={lists}
        allItems={allItems}
        settings={settings}
        isOnline={pwa.isOnline}
        onOpenSidebar={() => setSidebarOpen(true)}
        onSelectList={async (listId) => {
          await groceryStore.setActiveList(listId);
          const chosen = lists.find((l) => l.id === listId);
          if (chosen) announce(`Switched to ${chosen.name}`);
        }}
        onOpenCreateList={() => setCreateListSheetOpen(true)}
        onAddItem={async (input) => {
          const targetListId =
            input.listId || (await groceryStore.ensureInitialized());
          await groceryStore.addItem({ ...input, listId: targetListId });
        }}
        onUpdateItem={async (itemId, name) => {
          await groceryStore.updateItem(itemId, { name });
        }}
        onTogglePurchased={async (itemId) => {
          const updated = await groceryStore.toggleItemPurchased(itemId);
          announce(
            updated.isPurchased
              ? `Completed ${updated.name}`
              : `Unchecked ${updated.name}`,
          );
        }}
        onReorderItems={async (listId, orderedIds) => {
          await groceryStore.reorderItems(listId, orderedIds);
        }}
        onDeleteItem={async (itemId) => {
          await groceryStore.deleteItem(itemId);
          announce('Removed item');
        }}
        onClearCompleted={async (listId) => {
          const removed = await groceryStore.clearCompleted(listId);
          announce(
            `Cleared ${removed} completed ${removed === 1 ? 'item' : 'items'}`,
          );
        }}
        onAnnounce={announce}
      />

      <SidebarDrawer
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        lists={lists}
        allItems={allItems}
        activeListId={activeList?.id ?? null}
        settings={settings}
        isOnline={pwa.isOnline}
        onSelectList={async (listId) => {
          await groceryStore.setActiveList(listId);
          const chosen = lists.find((l) => l.id === listId);
          if (chosen) announce(`Switched to ${chosen.name}`);
        }}
        onCreateList={async (name) => {
          const created = await groceryStore.createList(name);
          announce(`Created list ${created.name}`);
        }}
        onRenameList={async (listId, name) => {
          await groceryStore.renameList(listId, name);
          announce(`Renamed list to ${name}`);
        }}
        onDeleteList={async (listId) => {
          await groceryStore.deleteList(listId);
          announce('Deleted shopping list');
        }}
        onChangeTheme={async (theme) => {
          await groceryStore.updateSettings({ theme });
        }}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <SettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        isOnline={pwa.isOnline}
        isInstalled={pwa.isInstalled}
        canPromptInstall={pwa.canPromptInstall}
        onPromptInstall={pwa.promptInstall}
        onUpdateSettings={async (patch) => {
          await groceryStore.updateSettings(patch);
        }}
        onExportData={() => groceryStore.exportData()}
        onImportData={(payload) => groceryStore.replaceAllData(payload)}
        onResetData={async () => {
          await groceryStore.resetAllData();
        }}
        onAnnounce={announce}
      />

      <ListFormSheet
        open={createListSheetOpen}
        mode="create"
        onClose={() => setCreateListSheetOpen(false)}
        onSubmit={async (name) => {
          const created = await groceryStore.createList(name);
          announce(`Created list ${created.name}`);
        }}
      />

      {/* Polite screen-reader live region */}
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {/* Subtle bottom-left toast */}
      {toastMessage && (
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
      )}
    </MotionConfig>
  );
}

export default App;
