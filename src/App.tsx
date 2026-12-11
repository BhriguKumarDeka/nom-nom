import { useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { AlertCircle } from 'lucide-react';
import { DEFAULT_SETTINGS, db } from './db/database';
import { groceryStore } from './db/groceryStore';
import { useDexieLiveQuery } from './db/useLiveQuery';
import { usePwaStatus } from './hooks/usePwaStatus';
import type { ScreenId } from './types/grocery';
import { AppShell } from './components/AppShell';
import { ListFormSheet } from './components/ListFormSheet';
import { ShoppingListScreen } from './screens/ShoppingListScreen';
import { MyListsScreen } from './screens/MyListsScreen';
import { SettingsScreen } from './screens/SettingsScreen';

export function App() {
  const [activeScreen, setActiveScreen] = useState<ScreenId>('shopping-list');
  const [initError, setInitError] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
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
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    let mounted = true;
    groceryStore
      .ensureInitialized()
      .then(() => {
        if (mounted) {
          setIsInitialized(true);
        }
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
  const settings = settingsQuery.data ?? DEFAULT_SETTINGS;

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
      <AppShell
        activeScreen={activeScreen}
        onNavigate={setActiveScreen}
        isOnline={pwa.isOnline}
      >
        {dbError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-2xl border border-[#F28B72] bg-[#FDE4DE] p-4 text-sm text-[#6E2A1E]"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Storage notice</p>
              <p className="mt-0.5 text-xs">{dbError}</p>
            </div>
          </div>
        )}

        {activeScreen === 'shopping-list' && (
          <ShoppingListScreen
            activeList={activeList}
            lists={lists}
            allItems={allItems}
            settings={settings}
            onSelectList={async (listId) => {
              await groceryStore.setActiveList(listId);
              const chosen = lists.find((l) => l.id === listId);
              if (chosen) announce(`Switched to ${chosen.name}`);
            }}
            onOpenCreateList={() => setCreateListSheetOpen(true)}
            onAddItem={async (input) => {
              await groceryStore.addItem(input);
            }}
            onUpdateItem={async (itemId, patch) => {
              await groceryStore.updateItem(itemId, patch);
            }}
            onTogglePurchased={async (itemId) => {
              const updated = await groceryStore.toggleItemPurchased(itemId);
              announce(
                updated.isPurchased
                  ? `Marked ${updated.name} as purchased`
                  : `Moved ${updated.name} back to list`,
              );
            }}
            onDeleteItem={async (itemId) => {
              await groceryStore.deleteItem(itemId);
              announce('Removed item');
            }}
            onClearCompleted={async (listId) => {
              const removed = await groceryStore.clearCompleted(listId);
              announce(
                `Cleared ${removed} completed ${
                  removed === 1 ? 'item' : 'items'
                }`,
              );
            }}
            onAnnounce={announce}
          />
        )}

        {activeScreen === 'my-lists' && (
          <MyListsScreen
            lists={lists}
            allItems={allItems}
            activeListId={activeList?.id ?? null}
            onOpenList={async (listId) => {
              await groceryStore.setActiveList(listId);
              setActiveScreen('shopping-list');
            }}
            onCreateList={async (name) => {
              const created = await groceryStore.createList(name);
              announce(`Created list ${created.name}`);
              setActiveScreen('shopping-list');
            }}
            onRenameList={async (listId, name) => {
              await groceryStore.renameList(listId, name);
              announce(`Renamed list to ${name}`);
            }}
            onDeleteList={async (listId) => {
              await groceryStore.deleteList(listId);
              announce('Deleted shopping list');
            }}
          />
        )}

        {activeScreen === 'settings' && (
          <SettingsScreen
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
        )}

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

        {/* Non-intrusive bottom toast */}
        {toastMessage && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 bottom-20 z-40 flex justify-center px-4 md:bottom-6"
          >
            <div className="rounded-full border border-[#493C35]/15 bg-[#493C35] px-4 py-2 text-xs font-semibold text-[#FFF9EF] shadow-lg">
              {toastMessage}
            </div>
          </div>
        )}
      </AppShell>
    </MotionConfig>
  );
}

export default App;
