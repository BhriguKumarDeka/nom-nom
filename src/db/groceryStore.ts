import { DEFAULT_SETTINGS, type NomNomDatabase, db as defaultDb } from './database';
import { VALID_CATEGORY_IDS, suggestCategory } from '../data/categories';
import type {
  AppSettings,
  CategoryId,
  NomNomExportPayload,
  ShoppingItem,
  ShoppingList,
} from '../types/grocery';

export const DEFAULT_LIST_NAME = 'My Groceries';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export interface AddItemInput {
  listId: string;
  name: string;
  quantity?: string;
  unit?: string;
  category?: CategoryId;
}

export interface UpdateItemPatch {
  name?: string;
  quantity?: string;
  unit?: string;
  category?: CategoryId;
  isPurchased?: boolean;
  sortOrder?: number;
}

export function createGroceryStore(database: NomNomDatabase = defaultDb) {
  /**
   * Ensures at least one shopping list and settings record exist.
   * Returns the active list id.
   */
  async function ensureInitialized(): Promise<string> {
    return database.transaction(
      'rw',
      database.lists,
      database.settings,
      async () => {
        let settings = await database.settings.get('app-settings');
        if (!settings) {
          settings = { ...DEFAULT_SETTINGS };
          await database.settings.put(settings);
        } else if (!settings.theme) {
          settings = { ...DEFAULT_SETTINGS, ...settings, theme: 'cabbage' };
          await database.settings.put(settings);
        }

        const existingLists = await database.lists.orderBy('createdAt').toArray();
        if (existingLists.length === 0) {
          const now = Date.now();
          const defaultList: ShoppingList = {
            id: createId(),
            name: DEFAULT_LIST_NAME,
            createdAt: now,
            updatedAt: now,
          };
          await database.lists.put(defaultList);
          await database.settings.put({ ...settings, activeListId: defaultList.id });
          return defaultList.id;
        }

        const activeExists =
          settings.activeListId &&
          existingLists.some((list) => list.id === settings.activeListId);

        if (!activeExists) {
          const fallbackId = existingLists[0].id;
          await database.settings.put({ ...settings, activeListId: fallbackId });
          return fallbackId;
        }

        return settings.activeListId as string;
      },
    );
  }

  async function getSettings(): Promise<AppSettings> {
    const existing = await database.settings.get('app-settings');
    return existing ? { ...DEFAULT_SETTINGS, ...existing } : { ...DEFAULT_SETTINGS };
  }

  async function updateSettings(
    patch: Partial<Omit<AppSettings, 'id'>>,
  ): Promise<AppSettings> {
    return database.transaction('rw', database.settings, async () => {
      const current = await getSettings();
      const updated: AppSettings = { ...current, ...patch, id: 'app-settings' };
      await database.settings.put(updated);
      return updated;
    });
  }

  async function setActiveList(listId: string): Promise<void> {
    const target = await database.lists.get(listId);
    if (!target) {
      throw new Error('Selected shopping list was not found.');
    }
    await updateSettings({ activeListId: listId });
  }

  async function createList(name: string): Promise<ShoppingList> {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new Error('List name cannot be empty.');
    }
    const now = Date.now();
    const list: ShoppingList = {
      id: createId(),
      name: trimmed,
      createdAt: now,
      updatedAt: now,
    };

    await database.transaction('rw', database.lists, database.settings, async () => {
      await database.lists.put(list);
      const settings = await getSettings();
      await database.settings.put({ ...settings, activeListId: list.id });
    });

    return list;
  }

  async function renameList(listId: string, newName: string): Promise<ShoppingList> {
    const trimmed = newName.trim();
    if (!trimmed) {
      throw new Error('List name cannot be empty.');
    }
    return database.transaction('rw', database.lists, async () => {
      const existing = await database.lists.get(listId);
      if (!existing) {
        throw new Error('Shopping list not found.');
      }
      const updated: ShoppingList = {
        ...existing,
        name: trimmed,
        updatedAt: Date.now(),
      };
      await database.lists.put(updated);
      return updated;
    });
  }

  async function toggleListOrdered(listId: string, isOrdered: boolean): Promise<void> {
    await database.lists.update(listId, {
      isOrdered,
      updatedAt: Date.now(),
    });
  }

  async function toggleListPinned(listId: string, isPinned: boolean): Promise<void> {
    await database.lists.update(listId, {
      isPinned,
      updatedAt: Date.now(),
    });
  }

  /**
   * Deletes a list and all of its items.
   * Guarantees the app always retains a valid active list.
   */
  async function deleteList(listId: string): Promise<{ nextActiveListId: string }> {
    return database.transaction(
      'rw',
      database.lists,
      database.items,
      database.settings,
      async () => {
        await database.items.where('listId').equals(listId).delete();
        await database.lists.delete(listId);

        let remaining = await database.lists.orderBy('createdAt').toArray();
        if (remaining.length === 0) {
          const now = Date.now();
          const replacement: ShoppingList = {
            id: createId(),
            name: DEFAULT_LIST_NAME,
            createdAt: now,
            updatedAt: now,
          };
          await database.lists.put(replacement);
          remaining = [replacement];
        }

        const settings = await getSettings();
        const stillValid =
          settings.activeListId &&
          remaining.some((list) => list.id === settings.activeListId);

        const nextActiveListId = stillValid
          ? (settings.activeListId as string)
          : remaining[0].id;

        await database.settings.put({ ...settings, activeListId: nextActiveListId });
        return { nextActiveListId };
      },
    );
  }

  async function addItem(input: AddItemInput): Promise<ShoppingItem> {
    const trimmedName = input.name.trim();
    if (!trimmedName) {
      throw new Error('Item name cannot be empty.');
    }

    const settings = await getSettings();
    const resolvedCategory: CategoryId =
      input.category && VALID_CATEGORY_IDS.has(input.category)
        ? input.category
        : settings.autoCategorize
          ? suggestCategory(trimmedName, settings.defaultCategory)
          : settings.defaultCategory;

    const now = Date.now();

    return database.transaction('rw', database.items, database.lists, async () => {
      const parentList = await database.lists.get(input.listId);
      if (!parentList) {
        throw new Error('Target shopping list does not exist.');
      }

      const existingItems = await database.items
        .where('listId')
        .equals(input.listId)
        .toArray();
      const maxOrder = existingItems.reduce(
        (max, it) => Math.max(max, it.sortOrder ?? it.createdAt),
        0,
      );

      const item: ShoppingItem = {
        id: createId(),
        listId: input.listId,
        name: trimmedName,
        quantity: input.quantity?.trim() || undefined,
        unit: input.unit?.trim() || undefined,
        category: resolvedCategory,
        isPurchased: false,
        sortOrder: Math.max(now, maxOrder + 1),
        createdAt: now,
        updatedAt: now,
      };

      await database.items.put(item);
      await database.lists.update(input.listId, { updatedAt: now });
      return item;
    });
  }

  async function updateItem(
    itemId: string,
    patch: UpdateItemPatch,
  ): Promise<ShoppingItem> {
    return database.transaction('rw', database.items, database.lists, async () => {
      const existing = await database.items.get(itemId);
      if (!existing) {
        throw new Error('Item not found.');
      }

      const nextName =
        patch.name !== undefined ? patch.name.trim() : existing.name;
      if (!nextName) {
        throw new Error('Item name cannot be empty.');
      }

      const now = Date.now();
      const updated: ShoppingItem = {
        ...existing,
        name: nextName,
        quantity:
          patch.quantity !== undefined
            ? patch.quantity.trim() || undefined
            : existing.quantity,
        unit:
          patch.unit !== undefined ? patch.unit.trim() || undefined : existing.unit,
        category:
          patch.category && VALID_CATEGORY_IDS.has(patch.category)
            ? patch.category
            : existing.category,
        isPurchased:
          patch.isPurchased !== undefined ? patch.isPurchased : existing.isPurchased,
        sortOrder:
          patch.sortOrder !== undefined ? patch.sortOrder : existing.sortOrder,
        updatedAt: now,
      };

      await database.items.put(updated);
      await database.lists.update(existing.listId, { updatedAt: now });
      return updated;
    });
  }

  async function setItemPurchased(
    itemId: string,
    isPurchased: boolean,
  ): Promise<void> {
    await database.items.update(itemId, {
      isPurchased,
      updatedAt: Date.now(),
    });
  }

  async function toggleItemPurchased(itemId: string): Promise<ShoppingItem> {
    const existing = await database.items.get(itemId);
    if (!existing) {
      throw new Error('Item not found.');
    }
    return updateItem(itemId, { isPurchased: !existing.isPurchased });
  }

  async function reorderItems(listId: string, orderedIds: string[]): Promise<void> {
    const now = Date.now();
    await database.transaction('rw', database.items, database.lists, async () => {
      await Promise.all(
        orderedIds.map((id, idx) =>
          database.items.update(id, { sortOrder: idx + 1 }),
        ),
      );
      await database.lists.update(listId, { updatedAt: now });
    });
  }

  async function deleteItem(itemId: string): Promise<void> {
    await database.items.delete(itemId);
  }

  async function restoreItem(item: ShoppingItem): Promise<void> {
    await database.items.put(item);
  }

  async function clearCompleted(
    listId: string,
    knownPurchasedIds?: string[],
  ): Promise<number> {
    return database.transaction('rw', database.items, database.lists, async () => {
      const listItems = await database.items
        .where('listId')
        .equals(listId)
        .toArray();
      const dbPurchasedIds = listItems
        .filter((item) => item.isPurchased)
        .map((item) => item.id);

      const toDelete = Array.from(
        new Set([...dbPurchasedIds, ...(knownPurchasedIds ?? [])]),
      );

      if (toDelete.length === 0) return 0;

      await database.items.bulkDelete(toDelete);
      await database.lists.update(listId, { updatedAt: Date.now() });
      return toDelete.length;
    });
  }

  async function exportData(): Promise<NomNomExportPayload> {
    const [lists, items, settings] = await Promise.all([
      database.lists.orderBy('createdAt').toArray(),
      database.items.orderBy('createdAt').toArray(),
      getSettings(),
    ]);

    const { id: _ignoredId, ...exportableSettings } = settings;
    return {
      app: 'nom-nom',
      version: 1,
      exportedAt: new Date().toISOString(),
      lists,
      items,
      settings: exportableSettings,
    };
  }

  async function importLists(
    incoming: Array<{
      name: string;
      isOrdered?: boolean;
      isPinned?: boolean;
      items: Array<{ name: string; isPurchased?: boolean }>;
    }>,
  ): Promise<{ lists: ShoppingList[]; items: ShoppingItem[] }> {
    return database.transaction(
      'rw',
      database.lists,
      database.items,
      database.settings,
      async () => {
        const now = Date.now();
        const createdLists: ShoppingList[] = [];
        const createdItems: ShoppingItem[] = [];

        for (let lIdx = 0; lIdx < incoming.length; lIdx += 1) {
          const entry = incoming[lIdx];
          const listId = createId();
          const ts = now + lIdx;
          const list: ShoppingList = {
            id: listId,
            name: entry.name.trim(),
            isOrdered: Boolean(entry.isOrdered),
            isPinned: Boolean(entry.isPinned),
            createdAt: ts,
            updatedAt: ts,
          };
          createdLists.push(list);

          for (let iIdx = 0; iIdx < entry.items.length; iIdx += 1) {
            const rawItem = entry.items[iIdx];
            const itemName = rawItem.name.trim();
            if (!itemName) continue;
            const itemTs = ts + iIdx;
            createdItems.push({
              id: createId(),
              listId,
              name: itemName,
              category: suggestCategory(itemName, 'other'),
              isPurchased: Boolean(rawItem.isPurchased),
              sortOrder: iIdx + 1,
              createdAt: itemTs,
              updatedAt: itemTs,
            });
          }
        }

        if (createdLists.length === 0) {
          throw new Error('No valid lists found to import.');
        }

        await database.lists.bulkPut(createdLists);
        if (createdItems.length > 0) {
          await database.items.bulkPut(createdItems);
        }

        const settings = await getSettings();
        await database.settings.put({
          ...settings,
          activeListId: createdLists[0].id,
        });

        return { lists: createdLists, items: createdItems };
      },
    );
  }

  async function replaceAllData(payload: NomNomExportPayload): Promise<{
    listCount: number;
    itemCount: number;
  }> {
    return database.transaction(
      'rw',
      database.lists,
      database.items,
      database.settings,
      async () => {
        await database.items.clear();
        await database.lists.clear();

        let listsToInsert = payload.lists;
        if (listsToInsert.length === 0) {
          const now = Date.now();
          listsToInsert = [
            {
              id: createId(),
              name: DEFAULT_LIST_NAME,
              createdAt: now,
              updatedAt: now,
            },
          ];
        }

        await database.lists.bulkPut(listsToInsert);
        if (payload.items.length > 0) {
          await database.items.bulkPut(payload.items);
        }

        const currentSettings = await getSettings();
        const incomingSettings = payload.settings ?? {};
        const preferredActive = incomingSettings.activeListId;
        const activeListId =
          preferredActive && listsToInsert.some((l) => l.id === preferredActive)
            ? preferredActive
            : listsToInsert[0].id;

        const nextSettings: AppSettings = {
          ...currentSettings,
          ...incomingSettings,
          id: 'app-settings',
          activeListId,
        };
        await database.settings.put(nextSettings);

        return {
          listCount: listsToInsert.length,
          itemCount: payload.items.length,
        };
      },
    );
  }

  async function resetAllData(): Promise<string> {
    return database.transaction(
      'rw',
      database.lists,
      database.items,
      database.settings,
      async () => {
        await database.items.clear();
        await database.lists.clear();
        await database.settings.clear();

        const now = Date.now();
        const freshList: ShoppingList = {
          id: createId(),
          name: DEFAULT_LIST_NAME,
          createdAt: now,
          updatedAt: now,
        };
        await database.lists.put(freshList);
        await database.settings.put({
          ...DEFAULT_SETTINGS,
          activeListId: freshList.id,
        });
        return freshList.id;
      },
    );
  }

  return {
    ensureInitialized,
    getSettings,
    updateSettings,
    setActiveList,
    createList,
    renameList,
    toggleListOrdered,
    toggleListPinned,
    deleteList,
    addItem,
    updateItem,
    setItemPurchased,
    toggleItemPurchased,
    reorderItems,
    deleteItem,
    restoreItem,
    clearCompleted,
    exportData,
    importLists,
    replaceAllData,
    resetAllData,
  };
}

export const groceryStore = createGroceryStore();
