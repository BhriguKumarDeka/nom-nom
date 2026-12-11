import Dexie, { type Table } from 'dexie';
import type { AppSettings, ShoppingItem, ShoppingList } from '../types/grocery';

export class NomNomDatabase extends Dexie {
  lists!: Table<ShoppingList, string>;
  items!: Table<ShoppingItem, string>;
  settings!: Table<AppSettings, string>;

  constructor(name = 'nom-nom-db') {
    super(name);
    this.version(1).stores({
      lists: 'id, updatedAt, createdAt',
      items: 'id, listId, category, isPurchased, createdAt, updatedAt',
      settings: 'id',
    });

    this.version(2)
      .stores({
        lists: 'id, updatedAt, createdAt',
        items: 'id, listId, sortOrder, category, isPurchased, createdAt, updatedAt',
        settings: 'id',
      })
      .upgrade(async (tx) => {
        const itemsTable = tx.table<ShoppingItem, string>('items');
        await itemsTable.toCollection().modify((item) => {
          if (typeof item.sortOrder !== 'number') {
            item.sortOrder = item.createdAt;
          }
        });

        const settingsTable = tx.table<AppSettings, string>('settings');
        await settingsTable.toCollection().modify((s) => {
          if (!s.theme) {
            s.theme = 'cabbage';
          }
        });
      });
  }
}

export const db = new NomNomDatabase();

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'app-settings',
  activeListId: null,
  theme: 'cabbage',
  defaultCategory: 'other',
  autoCategorize: true,
  density: 'comfortable',
  motionPreference: 'system',
  showCategoryBadges: false,
};
