import { Check, Plus } from 'lucide-react';
import type { ShoppingItem, ShoppingList } from '../types/grocery';
import { BottomSheet } from './BottomSheet';

interface ListSwitcherSheetProps {
  open: boolean;
  onClose: () => void;
  lists: ShoppingList[];
  items: ShoppingItem[];
  activeListId: string | null;
  onSelectList: (listId: string) => void;
  onCreateListClick: () => void;
}

export function ListSwitcherSheet({
  open,
  onClose,
  lists,
  items,
  activeListId,
  onSelectList,
  onCreateListClick,
}: ListSwitcherSheetProps) {
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Switch shopping list"
      subtitle="Pick a list to view and shop from."
    >
      <div className="max-h-[55vh] space-y-2 overflow-y-auto pr-0.5">
        {lists.map((list) => {
          const listItems = items.filter((item) => item.listId === list.id);
          const remaining = listItems.filter((item) => !item.isPurchased).length;
          const isCurrent = list.id === activeListId;

          return (
            <button
              key={list.id}
              type="button"
              onClick={() => {
                onSelectList(list.id);
                onClose();
              }}
              className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-colors ${
                isCurrent
                  ? 'border-[#493C35] bg-[#FFE49A]/60'
                  : 'border-[#EFE6DA] bg-[#FFF9EF] hover:bg-[#EFE6DA]/50'
              }`}
            >
              <div className="min-w-0">
                <p className="truncate font-semibold text-[#493C35]">{list.name}</p>
                <p className="text-xs text-[#6B5E54]">
                  {listItems.length === 0
                    ? 'No items yet'
                    : remaining === 0
                      ? `All ${listItems.length} purchased`
                      : `${remaining} to buy · ${listItems.length} total`}
                </p>
              </div>
              {isCurrent && (
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#B9D4AE] text-[#493C35]">
                  <Check className="h-4 w-4" aria-hidden="true" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => {
          onClose();
          onCreateListClick();
        }}
        className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#887B70] bg-[#FFF9EF] px-4 py-2.5 text-sm font-semibold text-[#493C35] transition-colors hover:bg-[#EFE6DA]/60"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        <span>Create new list</span>
      </button>
    </BottomSheet>
  );
}
