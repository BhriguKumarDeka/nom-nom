import { useMemo } from 'react';
import { Add01Icon, StarIcon, Tick02Icon } from '@hugeicons/core-free-icons';
import { AppIcon } from '../design-system/AppIcon';
import { WobblyButton } from '../design-system/HandDrawn';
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
  const orderedLists = useMemo(() => {
    return [...lists].sort((a, b) => {
      const pinDiff = Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned));
      if (pinDiff !== 0) return pinDiff;
      return a.createdAt - b.createdAt;
    });
  }, [lists]);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Switch list"
      subtitle="Pick a shopping list to view."
    >
      <div className="max-h-[55vh] space-y-2 overflow-y-auto pr-0.5">
        {orderedLists.map((list) => {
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
              style={{
                borderColor: isCurrent
                  ? 'var(--nn-primary-border)'
                  : 'var(--nn-border)',
                backgroundColor: isCurrent
                  ? 'var(--nn-primary-soft)'
                  : 'var(--nn-bg)',
              }}
              className="nn-wobbly-input flex min-h-[52px] w-full items-center justify-between gap-3 border-2 px-4 py-3 text-left transition-colors"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  {list.isPinned && (
                    <span
                      style={{ color: 'var(--nn-primary-ink)' }}
                      className="shrink-0 [&_svg]:fill-current"
                    >
                      <AppIcon icon={StarIcon} size={14} />
                    </span>
                  )}
                  <p
                    className="truncate font-semibold"
                    style={{ color: 'var(--nn-ink)' }}
                  >
                    {list.name}
                  </p>
                </div>
                <p className="text-xs" style={{ color: 'var(--nn-muted)' }}>
                  {listItems.length === 0
                    ? 'Empty list'
                    : remaining === 0
                      ? `All ${listItems.length} done`
                      : `${remaining} of ${listItems.length} left`}
                </p>
              </div>
              {isCurrent && (
                <span
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: 'var(--nn-primary-bg)',
                    color: 'var(--nn-primary-ink)',
                  }}
                >
                  <AppIcon icon={Tick02Icon} size={16} />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <WobblyButton
        tone="primary"
        onClick={() => {
          onClose();
          onCreateListClick();
        }}
        className="mt-4 min-h-[46px] w-full px-4 py-2.5 text-sm"
      >
        <AppIcon icon={Add01Icon} size={18} />
        <span>New list</span>
      </WobblyButton>
    </BottomSheet>
  );
}
