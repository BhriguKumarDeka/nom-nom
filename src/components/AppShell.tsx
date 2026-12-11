import React from 'react';
import { ListChecks, Settings, ShoppingBasket, WifiOff } from 'lucide-react';
import { NomNomMascot } from './NomNomIllustrations';
import type { ScreenId } from '../types/grocery';

interface AppShellProps {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  isOnline: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: ScreenId;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'shopping-list', label: 'Shopping List', Icon: ShoppingBasket },
  { id: 'my-lists', label: 'My Lists', Icon: ListChecks },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

export function AppShell({
  activeScreen,
  onNavigate,
  isOnline,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-[#FFF9EF] text-[#493C35] flex flex-col">
      <header className="sticky top-0 z-30 border-b border-[#EFE6DA] bg-[#FFF9EF]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <NomNomMascot className="h-9 w-9 shrink-0" />
            <div>
              <span className="font-display text-xl font-semibold tracking-tight text-[#493C35]">
                nom-nom
              </span>
              <p className="hidden text-xs text-[#6B5E54] sm:block">
                Your little everyday shopping buddy
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isOnline && (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CCF2] bg-[#F1ECFA] px-3 py-1 text-xs font-medium text-[#493C35]"
              >
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Offline</span>
              </span>
            )}

            {/* Desktop / tablet navigation */}
            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-1 rounded-2xl border border-[#EFE6DA] bg-[#FFFCF7] p-1 md:flex"
            >
              {NAV_ITEMS.map(({ id, label, Icon }) => {
                const isActive = activeScreen === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onNavigate(id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                      isActive
                        ? 'bg-[#FFE49A] text-[#493C35] shadow-xs'
                        : 'text-[#6B5E54] hover:bg-[#FFF9EF] hover:text-[#493C35]'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4 pb-28 sm:px-6 md:pb-12">
        {children}
      </main>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Primary navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#EFE6DA] bg-[#FFFCF7]/95 px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 gap-1.5">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activeScreen === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-2xl px-2 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#FFE49A] text-[#493C35]'
                    : 'text-[#6B5E54] hover:bg-[#FFF9EF]'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
