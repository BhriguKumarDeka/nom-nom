import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NomNomDatabase } from '../db/database';
import { DEFAULT_LIST_NAME, createGroceryStore } from '../db/groceryStore';
import { validateImportPayload } from '../utils/backup';

describe('groceryStore & IndexedDB persistence', () => {
  let testDb: NomNomDatabase;
  let store: ReturnType<typeof createGroceryStore>;

  beforeEach(async () => {
    testDb = new NomNomDatabase(`nom-nom-test-${Math.random().toString(36).slice(2)}`);
    store = createGroceryStore(testDb);
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('creates a default list on first launch and keeps it active', async () => {
    const activeId = await store.ensureInitialized();
    const lists = await testDb.lists.toArray();

    expect(lists).toHaveLength(1);
    expect(lists[0].id).toBe(activeId);
    expect(lists[0].name).toBe(DEFAULT_LIST_NAME);
  });

  it('supports creating, renaming, and deleting lists while deleting associated items', async () => {
    const firstId = await store.ensureInitialized();
    const second = await store.createList('Weekend Party');

    await store.addItem({ listId: firstId, name: 'Milk', quantity: '2', unit: 'litres' });
    await store.addItem({ listId: second.id, name: 'Chips' });

    await store.renameList(second.id, 'Saturday BBQ');
    const renamed = await testDb.lists.get(second.id);
    expect(renamed?.name).toBe('Saturday BBQ');

    const { nextActiveListId } = await store.deleteList(second.id);
    expect(nextActiveListId).toBe(firstId);

    const remainingItems = await testDb.items.toArray();
    expect(remainingItems).toHaveLength(1);
    expect(remainingItems[0].name).toBe('Milk');
  });

  it('never leaves the app without a usable list when deleting the final list', async () => {
    const onlyId = await store.ensureInitialized();
    await store.addItem({ listId: onlyId, name: 'Apples' });

    const { nextActiveListId } = await store.deleteList(onlyId);
    const lists = await testDb.lists.toArray();
    const items = await testDb.items.toArray();

    expect(lists).toHaveLength(1);
    expect(lists[0].id).toBe(nextActiveListId);
    expect(lists[0].id).not.toBe(onlyId);
    expect(lists[0].name).toBe(DEFAULT_LIST_NAME);
    expect(items).toHaveLength(0);
  });

  it('validates item names, auto-suggests categories, and preserves edits', async () => {
    const listId = await store.ensureInitialized();

    await expect(store.addItem({ listId, name: '   ' })).rejects.toThrow(
      /empty/i,
    );

    const milk = await store.addItem({
      listId,
      name: 'Milk',
      quantity: '2',
      unit: 'litres',
    });
    expect(milk.category).toBe('dairy');

    const apples = await store.addItem({ listId, name: 'Apples' });
    expect(apples.category).toBe('fruits-vegetables');

    const mystery = await store.addItem({ listId, name: 'Mystery Box' });
    expect(mystery.category).toBe('other');

    const updatedMilk = await store.updateItem(milk.id, {
      category: 'beverages',
    });
    expect(updatedMilk.name).toBe('Milk');
    expect(updatedMilk.quantity).toBe('2');
    expect(updatedMilk.unit).toBe('litres');
    expect(updatedMilk.category).toBe('beverages');
  });

  it('toggles purchased status and clears only completed items', async () => {
    const listId = await store.ensureInitialized();
    const bread = await store.addItem({ listId, name: 'Bread' });
    const eggs = await store.addItem({ listId, name: 'Eggs' });

    await store.toggleItemPurchased(bread.id);
    const removed = await store.clearCompleted(listId);

    expect(removed).toBe(1);
    const remaining = await testDb.items.toArray();
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe(eggs.id);
  });

  it('exports, validates, imports, and resets data safely', async () => {
    const listId = await store.ensureInitialized();
    await store.addItem({ listId, name: 'Coffee', quantity: '1', unit: 'pack' });

    const exported = await store.exportData();
    const invalidJson = validateImportPayload('{broken');
    expect(invalidJson.ok).toBe(false);

    const wrongApp = validateImportPayload(
      JSON.stringify({ app: 'other-app', version: 1, lists: [], items: [] }),
    );
    expect(wrongApp.ok).toBe(false);

    const valid = validateImportPayload(JSON.stringify(exported));
    expect(valid.ok).toBe(true);
    if (!valid.ok) return;

    await store.resetAllData();
    expect(await testDb.items.count()).toBe(0);

    const restored = await store.replaceAllData(valid.payload);
    expect(restored.listCount).toBe(1);
    expect(restored.itemCount).toBe(1);
    const items = await testDb.items.toArray();
    expect(items[0].name).toBe('Coffee');
  });
});
