import { VALID_CATEGORY_IDS } from '../data/categories';
import type {
  AppSettings,
  CategoryId,
  NomNomExportPayload,
  ShoppingItem,
  ShoppingList,
  ThemeId,
} from '../types/grocery';

export type BackupValidationResult =
  | { ok: true; payload: NomNomExportPayload }
  | { ok: false; error: string };

const VALID_THEMES = new Set<ThemeId>(['cabbage', 'sakura', 'lavender', 'peach']);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asValidTimestamp(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? value
    : fallback;
}

/**
 * Strictly validates a parsed JSON object (or JSON string) before modifying IndexedDB.
 */
export function validateImportPayload(rawInput: string | unknown): BackupValidationResult {
  let parsed: unknown = rawInput;
  if (typeof rawInput === 'string') {
    try {
      parsed = JSON.parse(rawInput);
    } catch {
      return {
        ok: false,
        error: 'This file is not valid JSON. Please choose a nom-nom backup (.json) file.',
      };
    }
  }

  if (!isPlainObject(parsed)) {
    return {
      ok: false,
      error: 'Invalid backup structure: expected a JSON object.',
    };
  }

  if (parsed.app !== 'nom-nom') {
    return {
      ok: false,
      error: 'Unrecognized backup file. Expected a backup exported from nom-nom.',
    };
  }

  if (typeof parsed.version !== 'number' || parsed.version < 1 || parsed.version > 1) {
    return {
      ok: false,
      error: `Unsupported backup version (${String(parsed.version)}).`,
    };
  }

  if (!Array.isArray(parsed.lists) || !Array.isArray(parsed.items)) {
    return {
      ok: false,
      error: 'Backup file is missing required "lists" or "items" data.',
    };
  }

  const now = Date.now();
  const validLists: ShoppingList[] = [];
  const seenListIds = new Set<string>();

  for (let i = 0; i < parsed.lists.length; i += 1) {
    const rawList = parsed.lists[i];
    if (!isPlainObject(rawList)) {
      return { ok: false, error: `List #${i + 1} has an invalid format.` };
    }
    if (typeof rawList.id !== 'string' || !rawList.id.trim()) {
      return { ok: false, error: `List #${i + 1} is missing a valid id.` };
    }
    if (typeof rawList.name !== 'string' || !rawList.name.trim()) {
      return { ok: false, error: `List #${i + 1} is missing a valid name.` };
    }
    const id = rawList.id.trim();
    if (seenListIds.has(id)) {
      return { ok: false, error: `Duplicate list id "${id}" found in backup.` };
    }
    seenListIds.add(id);

    validLists.push({
      id,
      name: rawList.name.trim(),
      isOrdered: Boolean(rawList.isOrdered),
      isPinned: Boolean(rawList.isPinned),
      createdAt: asValidTimestamp(rawList.createdAt, now),
      updatedAt: asValidTimestamp(rawList.updatedAt, now),
    });
  }

  const validItems: ShoppingItem[] = [];
  const seenItemIds = new Set<string>();

  for (let i = 0; i < parsed.items.length; i += 1) {
    const rawItem = parsed.items[i];
    if (!isPlainObject(rawItem)) {
      return { ok: false, error: `Item #${i + 1} has an invalid format.` };
    }
    if (typeof rawItem.id !== 'string' || !rawItem.id.trim()) {
      return { ok: false, error: `Item #${i + 1} is missing a valid id.` };
    }
    if (typeof rawItem.listId !== 'string' || !seenListIds.has(rawItem.listId.trim())) {
      return {
        ok: false,
        error: `Item #${i + 1} references a missing shopping list.`,
      };
    }
    if (typeof rawItem.name !== 'string' || !rawItem.name.trim()) {
      return { ok: false, error: `Item #${i + 1} is missing a valid name.` };
    }

    const itemId = rawItem.id.trim();
    if (seenItemIds.has(itemId)) {
      return { ok: false, error: `Duplicate item id "${itemId}" found in backup.` };
    }
    seenItemIds.add(itemId);

    const category: CategoryId =
      typeof rawItem.category === 'string' &&
      VALID_CATEGORY_IDS.has(rawItem.category as CategoryId)
        ? (rawItem.category as CategoryId)
        : 'other';

    const createdAt = asValidTimestamp(rawItem.createdAt, now);

    validItems.push({
      id: itemId,
      listId: rawItem.listId.trim(),
      name: rawItem.name.trim(),
      quantity:
        typeof rawItem.quantity === 'string' && rawItem.quantity.trim()
          ? rawItem.quantity.trim()
          : undefined,
      unit:
        typeof rawItem.unit === 'string' && rawItem.unit.trim()
          ? rawItem.unit.trim()
          : undefined,
      category,
      isPurchased: Boolean(rawItem.isPurchased),
      sortOrder:
        typeof rawItem.sortOrder === 'number' && Number.isFinite(rawItem.sortOrder)
          ? rawItem.sortOrder
          : createdAt,
      createdAt,
      updatedAt: asValidTimestamp(rawItem.updatedAt, now),
    });
  }

  let sanitizedSettings: Partial<Omit<AppSettings, 'id'>> | undefined;
  if (isPlainObject(parsed.settings)) {
    sanitizedSettings = {};
    if (
      typeof parsed.settings.activeListId === 'string' &&
      seenListIds.has(parsed.settings.activeListId)
    ) {
      sanitizedSettings.activeListId = parsed.settings.activeListId;
    }
    if (
      typeof parsed.settings.theme === 'string' &&
      VALID_THEMES.has(parsed.settings.theme as ThemeId)
    ) {
      sanitizedSettings.theme = parsed.settings.theme as ThemeId;
    }
    if (
      typeof parsed.settings.defaultCategory === 'string' &&
      VALID_CATEGORY_IDS.has(parsed.settings.defaultCategory as CategoryId)
    ) {
      sanitizedSettings.defaultCategory = parsed.settings.defaultCategory as CategoryId;
    }
    if (typeof parsed.settings.autoCategorize === 'boolean') {
      sanitizedSettings.autoCategorize = parsed.settings.autoCategorize;
    }
    if (
      parsed.settings.density === 'comfortable' ||
      parsed.settings.density === 'compact'
    ) {
      sanitizedSettings.density = parsed.settings.density;
    }
    if (
      parsed.settings.motionPreference === 'system' ||
      parsed.settings.motionPreference === 'reduced'
    ) {
      sanitizedSettings.motionPreference = parsed.settings.motionPreference;
    }
    if (typeof parsed.settings.showCategoryBadges === 'boolean') {
      sanitizedSettings.showCategoryBadges = parsed.settings.showCategoryBadges;
    }
  }

  return {
    ok: true,
    payload: {
      app: 'nom-nom',
      version: 1,
      exportedAt:
        typeof parsed.exportedAt === 'string'
          ? parsed.exportedAt
          : new Date().toISOString(),
      lists: validLists,
      items: validItems,
      settings: sanitizedSettings,
    },
  };
}

export interface ParsedImportListEntry {
  name: string;
  isOrdered?: boolean;
  isPinned?: boolean;
  items: Array<{ name: string; isPurchased?: boolean }>;
}

export type ListImportValidationResult =
  | { ok: true; lists: ParsedImportListEntry[] }
  | { ok: false; error: string };

function parseItemArray(
  rawItems: unknown[],
): Array<{ name: string; isPurchased?: boolean }> | null {
  const out: Array<{ name: string; isPurchased?: boolean }> = [];
  for (const entry of rawItems) {
    if (typeof entry === 'string') {
      const trimmed = entry.trim();
      if (trimmed) out.push({ name: trimmed, isPurchased: false });
    } else if (isPlainObject(entry)) {
      const rawName =
        typeof entry.name === 'string'
          ? entry.name
          : typeof entry.title === 'string'
            ? entry.title
            : typeof entry.item === 'string'
              ? entry.item
              : '';
      const trimmed = rawName.trim();
      if (!trimmed) return null;
      out.push({
        name: trimmed,
        isPurchased: Boolean(entry.isPurchased ?? entry.completed ?? entry.done),
      });
    } else {
      return null;
    }
  }
  return out;
}

/**
 * Parses flexible JSON list inputs for additive list importing:
 * - nom-nom export payloads ({ app: 'nom-nom', lists, items })
 * - Multi-list payloads ({ lists: [{ name, items }] })
 * - Single list objects ({ name, items })
 * - Plain arrays of item strings or item objects
 */
export function parseJsonListsInput(
  rawInput: string,
  fallbackListName = 'Imported List',
): ListImportValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawInput);
  } catch {
    return {
      ok: false,
      error: 'Invalid JSON syntax. Please check the file or pasted text.',
    };
  }

  // Case 1: Array of items (["milk", "eggs"] or [{ name: "milk" }])
  if (Array.isArray(parsed)) {
    const items = parseItemArray(parsed);
    if (!items) {
      return {
        ok: false,
        error: 'Each array entry must be an item name string or { "name": "..." } object.',
      };
    }
    return {
      ok: true,
      lists: [
        {
          name: fallbackListName.trim() || 'Imported List',
          items,
        },
      ],
    };
  }

  if (!isPlainObject(parsed)) {
    return {
      ok: false,
      error: 'Expected a JSON object or an array of grocery items.',
    };
  }

  // Case 2: Full nom-nom backup payload
  if (parsed.app === 'nom-nom') {
    const validated = validateImportPayload(parsed);
    if (!validated.ok) return validated;
    if (validated.payload.lists.length === 0) {
      return { ok: false, error: 'This nom-nom file contains no lists.' };
    }
    const itemsByList = new Map<string, Array<{ name: string; isPurchased?: boolean }>>();
    for (const item of validated.payload.items) {
      const arr = itemsByList.get(item.listId) ?? [];
      arr.push({ name: item.name, isPurchased: item.isPurchased });
      itemsByList.set(item.listId, arr);
    }
    return {
      ok: true,
      lists: validated.payload.lists.map((l) => ({
        name: l.name,
        isOrdered: l.isOrdered,
        isPinned: l.isPinned,
        items: itemsByList.get(l.id) ?? [],
      })),
    };
  }

  // Case 3: { lists: [...] }
  if (Array.isArray(parsed.lists)) {
    if (parsed.lists.length === 0) {
      return { ok: false, error: 'The "lists" array is empty.' };
    }
    const result: ParsedImportListEntry[] = [];
    for (let i = 0; i < parsed.lists.length; i += 1) {
      const rawList = parsed.lists[i];
      if (!isPlainObject(rawList)) {
        return { ok: false, error: `List #${i + 1} has an invalid format.` };
      }
      const rawName =
        typeof rawList.name === 'string'
          ? rawList.name
          : typeof rawList.title === 'string'
            ? rawList.title
            : `Imported List ${i + 1}`;
      if (!Array.isArray(rawList.items)) {
        return {
          ok: false,
          error: `List "${rawName}" is missing an "items" array.`,
        };
      }
      const items = parseItemArray(rawList.items);
      if (!items) {
        return {
          ok: false,
          error: `List "${rawName}" contains an invalid item entry.`,
        };
      }
      result.push({
        name: rawName.trim() || `Imported List ${i + 1}`,
        isOrdered: Boolean(rawList.isOrdered),
        isPinned: Boolean(rawList.isPinned),
        items,
      });
    }
    return { ok: true, lists: result };
  }

  // Case 4: Single list object { name, items }
  if (Array.isArray(parsed.items)) {
    const rawName =
      typeof parsed.name === 'string'
        ? parsed.name
        : typeof parsed.title === 'string'
          ? parsed.title
          : fallbackListName;
    const items = parseItemArray(parsed.items);
    if (!items) {
      return {
        ok: false,
        error: 'One or more items in the "items" array are invalid.',
      };
    }
    return {
      ok: true,
      lists: [
        {
          name: rawName.trim() || fallbackListName,
          isOrdered: Boolean(parsed.isOrdered),
          isPinned: Boolean(parsed.isPinned),
          items,
        },
      ],
    };
  }

  return {
    ok: false,
    error:
      'Unrecognized JSON format. Use ["milk", "eggs"], { "name": "...", "items": [...] }, or a nom-nom export.',
  };
}
