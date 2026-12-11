import { useCallback, useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

export interface PwaUpdateState {
  needRefresh: boolean;
  isChecking: boolean;
  updateStatusMessage: string | null;
  applyUpdate: () => Promise<void>;
  dismissUpdate: () => void;
  checkForUpdates: () => Promise<void>;
}

let swRegistration: ServiceWorkerRegistration | undefined;
let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | undefined;
let initialized = false;
const listeners = new Set<() => void>();
let needRefreshGlobal = false;

function notifyAll() {
  listeners.forEach((fn) => fn());
}

export function initPwaUpdater(): void {
  if (initialized || typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }
  initialized = true;

  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return;
    reloading = true;
    window.location.reload();
  });

  updateSWFn = registerSW({
    immediate: true,
    onNeedRefresh() {
      needRefreshGlobal = true;
      notifyAll();
    },
    onRegisteredSW(_swUrl, registration) {
      swRegistration = registration;
      if (!registration) return;

      // Check immediately if a new SW is already waiting
      if (registration.waiting) {
        needRefreshGlobal = true;
        notifyAll();
      }

      // Check for updates whenever the user opens/returns to the app or reconnects
      const triggerCheck = () => {
        if (document.visibilityState === 'visible' && navigator.onLine) {
          void registration.update().catch(() => {});
        }
      };

      document.addEventListener('visibilitychange', triggerCheck);
      window.addEventListener('online', triggerCheck);
      window.setInterval(triggerCheck, 60 * 60 * 1000);
    },
  });
}

export function usePwaUpdate(): PwaUpdateState {
  const [needRefresh, setNeedRefresh] = useState(needRefreshGlobal);
  const [isChecking, setIsChecking] = useState(false);
  const [updateStatusMessage, setUpdateStatusMessage] = useState<string | null>(
    null,
  );

  useEffect(() => {
    const sync = () => setNeedRefresh(needRefreshGlobal);
    listeners.add(sync);
    return () => {
      listeners.delete(sync);
    };
  }, []);

  const applyUpdate = useCallback(async () => {
    if (updateSWFn) {
      await updateSWFn(true);
    } else {
      window.location.reload();
    }
  }, []);

  const dismissUpdate = useCallback(() => {
    needRefreshGlobal = false;
    setNeedRefresh(false);
  }, []);

  const checkForUpdates = useCallback(async () => {
    if (isChecking) return;
    setIsChecking(true);
    setUpdateStatusMessage(null);
    try {
      if (!swRegistration && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        swRegistration = await navigator.serviceWorker.getRegistration();
      }
      if (!swRegistration) {
        setUpdateStatusMessage('You are on the latest version.');
        return;
      }
      await swRegistration.update();
      if (swRegistration.waiting || needRefreshGlobal) {
        needRefreshGlobal = true;
        setNeedRefresh(true);
        setUpdateStatusMessage('A new update is ready — tap Update now!');
      } else {
        setUpdateStatusMessage('nom-nom is up to date.');
      }
    } catch {
      setUpdateStatusMessage('Could not check right now. Try when online.');
    } finally {
      setIsChecking(false);
    }
  }, [isChecking]);

  return {
    needRefresh,
    isChecking,
    updateStatusMessage,
    applyUpdate,
    dismissUpdate,
    checkForUpdates,
  };
}
