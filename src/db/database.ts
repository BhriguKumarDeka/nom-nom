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
  }
}

export const db = new NomNomDatabase();

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'app-settings',
  activeListId: null,
  defaultCategory: 'other',
  autoCategorize: true,
  density: 'comfortable',
  motionPreference: 'system',
  showCategoryBadges: true,
};
