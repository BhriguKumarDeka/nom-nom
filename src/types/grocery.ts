export type CategoryId =
  | 'fruits-vegetables'
  | 'dairy'
  | 'bakery'
  | 'meat-seafood'
  | 'snacks'
  | 'beverages'
  | 'household'
  | 'other';

export interface ShoppingList {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}

export interface ShoppingItem {
  id: string;
  listId: string;
  name: string;
  quantity?: string;
  unit?: string;
  category: CategoryId;
  isPurchased: boolean;
  createdAt: number;
  updatedAt: number;
}

export type ScreenId = 'shopping-list' | 'my-lists' | 'settings';

export type DensityPreference = 'comfortable' | 'compact';
export type MotionPreference = 'system' | 'reduced';

export interface AppSettings {
  id: 'app-settings';
  activeListId: string | null;
  defaultCategory: CategoryId;
  autoCategorize: boolean;
  density: DensityPreference;
  motionPreference: MotionPreference;
  showCategoryBadges: boolean;
}

export interface NomNomExportPayload {
  app: 'nom-nom';
  version: number;
  exportedAt: string;
  lists: ShoppingList[];
  items: ShoppingItem[];
  settings?: Partial<Omit<AppSettings, 'id'>>;
}
