export type CategoryId =
  | 'fruits-vegetables'
  | 'dairy'
  | 'bakery'
  | 'meat-seafood'
  | 'snacks'
  | 'beverages'
  | 'household'
  | 'other';

export type ThemeId = 'cabbage' | 'sakura' | 'lavender' | 'peach';

export interface ShoppingList {
  id: string;
  name: string;
  isOrdered?: boolean;
  isPinned?: boolean;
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
  sortOrder?: number;
  createdAt: number;
  updatedAt: number;
}

export type DensityPreference = 'comfortable' | 'compact';
export type MotionPreference = 'system' | 'reduced';

export interface AppSettings {
  id: 'app-settings';
  activeListId: string | null;
  theme: ThemeId;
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
