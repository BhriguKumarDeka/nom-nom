import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NomNomDatabase } from '../db/database';
import { DEFAULT_LIST_NAME, createGroceryStore } from '../db/groceryStore';
import { parseJsonListsInput, validateImportPayload } from '../utils/backup';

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

  it('validates item names, preserves edits, and persists manual sortOrder', async () => {
    const listId = await store.ensureInitialized();

    await expect(store.addItem({ listId, name: '   ' })).rejects.toThrow(/empty/i);

    const milk = await store.addItem({ listId, name: 'milk' });
    const eggs = await store.addItem({ listId, name: 'eggs' });
    const paper = await store.addItem({ listId, name: 'paper' });

    await store.reorderItems(listId, [paper.id, milk.id, eggs.id]);
    const sorted = (await testDb.items.where('listId').equals(listId).toArray()).sort(
      (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
    );
    expect(sorted.map((i) => i.name)).toEqual(['paper', 'milk', 'eggs']);

    const updatedMilk = await store.updateItem(milk.id, { name: 'oat milk' });
    expect(updatedMilk.name).toBe('oat milk');
  });

  it('toggles purchased status and clears only completed items', async () => {
    const listId = await store.ensureInitialized();
    const bread = await store.addItem({ listId, name: 'bread' });
    const eggs = await store.addItem({ listId, name: 'eggs' });

    await store.toggleItemPurchased(bread.id);
    const removed = await store.clearCompleted(listId);

    expect(removed).toBe(1);
    const remaining = await testDb.items.toArray();
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe(eggs.id);
  });

  it('exports, validates, imports, and resets data safely including theme', async () => {
    const listId = await store.ensureInitialized();
    await store.addItem({ listId, name: 'coffee' });
    await store.updateSettings({ theme: 'sakura' });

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
    const settings = await store.getSettings();
    expect(settings.theme).toBe('sakura');
  });

  it('parses and imports flexible JSON lists without overwriting existing lists', async () => {
    await store.ensureInitialized();

    const fromArray = parseJsonListsInput('["milk", "eggs"]', 'Quick Run');
    expect(fromArray.ok).toBe(true);
    if (!fromArray.ok) return;
    expect(fromArray.lists[0].name).toBe('Quick Run');
    expect(fromArray.lists[0].items.map((i) => i.name)).toEqual(['milk', 'eggs']);

    const fromObject = parseJsonListsInput(
      JSON.stringify({
        name: 'BBQ',
        items: ['burgers', { name: 'buns', isPurchased: true }],
      }),
    );
    expect(fromObject.ok).toBe(true);
    if (!fromObject.ok) return;

    const bad = parseJsonListsInput('{not json');
    expect(bad.ok).toBe(false);

    const added = await store.importLists(fromObject.lists);
    expect(added.lists[0].name).toBe('BBQ');
    expect(added.items).toHaveLength(2);
    expect(added.items[1].isPurchased).toBe(true);

    // Original default list + new BBQ list both exist
    expect(await testDb.lists.count()).toBe(2);
  });
});
