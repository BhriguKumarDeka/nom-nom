import { useState } from 'react';
import { CheckCircle2, Pencil, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import type { ShoppingItem, ShoppingList } from '../types/grocery';
import { ConfirmSheet } from '../components/ConfirmSheet';
import { ListFormSheet } from '../components/ListFormSheet';

interface MyListsScreenProps {
  lists: ShoppingList[];
  allItems: ShoppingItem[];
  activeListId: string | null;
  onOpenList: (listId: string) => Promise<void>;
  onCreateList: (name: string) => Promise<void>;
  onRenameList: (listId: string, name: string) => Promise<void>;
  onDeleteList: (listId: string) => Promise<void>;
}

export function MyListsScreen({
  lists,
  allItems,
  activeListId,
  onOpenList,
  onCreateList,
  onRenameList,
  onDeleteList,
}: MyListsScreenProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [renamingList, setRenamingList] = useState<ShoppingList | null>(null);
  const [deletingList, setDeletingList] = useState<ShoppingList | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const isOnlyList = lists.length <= 1;

  const handleConfirmDelete = async () => {
    if (!deletingList || isDeleting) return;
    setIsDeleting(true);
    try {
      await onDeleteList(deletingList.id);
      setDeletingList(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#EFE6DA] bg-[#FFFCF7] p-4 shadow-xs sm:p-5">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#493C35]">
            My Lists
          </h1>
          <p className="text-sm text-[#6B5E54]">
            {lists.length} {lists.length === 1 ? 'shopping list' : 'shopping lists'} saved locally
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#E5C97B] bg-[#FFE49A] px-4 py-2.5 text-sm font-semibold text-[#493C35] transition-colors hover:bg-[#FAD97D]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New list</span>
        </button>
      </section>

      <section aria-label="Shopping lists" className="grid gap-3 sm:grid-cols-2">
        {lists.map((list) => {
          const items = allItems.filter((item) => item.listId === list.id);
          const total = items.length;
          const purchased = items.filter((item) => item.isPurchased).length;
          const remaining = total - purchased;
          const progress = total > 0 ? Math.round((purchased / total) * 100) : 0;
          const isActive = list.id === activeListId;

          return (
            <article
              key={list.id}
              className={`flex flex-col justify-between rounded-3xl border p-4 shadow-xs transition-colors ${
                isActive
                  ? 'border-[#493C35]/40 bg-[#FFFCF7] ring-2 ring-[#FFE49A]'
                  : 'border-[#EFE6DA] bg-[#FFFCF7]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenList(list.id)}
                    className="group min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FFF9EF] border border-[#EFE6DA] text-[#493C35]">
                        <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <h2 className="truncate font-display text-lg font-semibold text-[#493C35] group-hover:underline">
                        {list.name}
                      </h2>
                    </div>
                  </button>

                  {isActive && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#B9D4AE] bg-[#E9F2E4] px-2.5 py-0.5 text-xs font-semibold text-[#35522B]">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Active
                    </span>
                  )}
                </div>

                <div className="mt-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-medium text-[#6B5E54]">
                    <span>
                      {total === 0
                        ? 'Empty list'
                        : remaining === 0
                          ? `All ${total} bought`
                          : `${remaining} left to buy`}
                    </span>
                    <span>
                      {purchased}/{total}
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-label={`${list.name} progress`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress}
                    className="h-2 w-full overflow-hidden rounded-full bg-[#EFE6DA]"
                  >
                    <div
                      className="h-full rounded-full bg-[#B9D4AE] transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#EFE6DA]/80 pt-3">
                <button
                  type="button"
                  onClick={() => onOpenList(list.id)}
                  className="min-h-[40px] rounded-xl border border-[#EFE6DA] bg-[#FFF9EF] px-3.5 py-1.5 text-xs font-semibold text-[#493C35] transition-colors hover:bg-[#FFE49A]"
                >
                  Open list
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setRenamingList(list)}
                    aria-label={`Rename ${list.name}`}
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-[#6B5E54] transition-colors hover:bg-[#FFF9EF] hover:text-[#493C35]"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingList(list)}
                    aria-label={`Delete ${list.name}`}
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-[#6B5E54] transition-colors hover:bg-[#FDE4DE] hover:text-[#B84229]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <ListFormSheet
        open={createOpen}
        mode="create"
        onClose={() => setCreateOpen(false)}
        onSubmit={onCreateList}
      />

      <ListFormSheet
        open={Boolean(renamingList)}
        mode="rename"
        initialName={renamingList?.name ?? ''}
        onClose={() => setRenamingList(null)}
        onSubmit={async (newName) => {
          if (renamingList) {
            await onRenameList(renamingList.id, newName);
          }
        }}
      />

      <ConfirmSheet
        open={Boolean(deletingList)}
        onClose={() => setDeletingList(null)}
        onConfirm={handleConfirmDelete}
        title={`Delete "${deletingList?.name ?? ''}"?`}
        description={
          isOnlyList
            ? 'This will remove this list and all of its items. Because it is your only list, nom-nom will create a fresh empty "My Groceries" list for you right away.'
            : 'This will permanently delete this list and every grocery item inside it.'
        }
        confirmLabel="Delete list"
        isBusy={isDeleting}
      />
    </div>
  );
}
