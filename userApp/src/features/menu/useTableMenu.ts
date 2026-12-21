import { useEffect, useState } from 'react';
import { getMenu, getOutletDetails, type Menu } from '@/lib/api/outlet';
import { isAbortError } from '@/lib/api/errors';
import { logger } from '@/lib/logger';
import type { Outlet } from '@/types/api';

const log = logger.child('menu');
const CACHE_TTL_MS = 60_000;

interface CachedMenu {
  menu: Menu;
  fetchedAt: number;
}

const menuCache = new Map<string, CachedMenu>();
const outletCache = new Map<string, Outlet>();

async function loadMenu(qrToken: string, signal: AbortSignal): Promise<Menu> {
  const cached = menuCache.get(qrToken);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) return cached.menu;
  const menu = await getMenu(qrToken, { signal });
  menuCache.set(qrToken, { menu, fetchedAt: Date.now() });
  return menu;
}

export async function loadOutlet(outletId: string, signal?: AbortSignal): Promise<Outlet> {
  const cached = outletCache.get(outletId);
  if (cached) return cached;
  const outlet = await getOutletDetails(outletId, { signal });
  outletCache.set(outletId, outlet);
  return outlet;
}

export type TableMenuState =
  | { status: 'loading' }
  | { status: 'error'; error: unknown }
  | { status: 'ready'; menu: Menu; outlet: Outlet | undefined };

/**
 * Menu for a table QR plus its restaurant details. Details are optional:
 * a failing details call still lets the diner browse and order.
 */
export function useTableMenu(qrToken: string | undefined, knownRestaurantId?: string): TableMenuState {
  const [state, setState] = useState<TableMenuState>({ status: 'loading' });
  const [prevToken, setPrevToken] = useState(qrToken);
  if (prevToken !== qrToken) {
    setPrevToken(qrToken);
    setState({ status: 'loading' });
  }

  useEffect(() => {
    if (!qrToken) return;
    const controller = new AbortController();
    (async () => {
      try {
        const menu = await loadMenu(qrToken, controller.signal);
        const restaurantId = menu.restaurantId ?? knownRestaurantId;
        let outlet: Outlet | undefined;
        if (restaurantId) {
          try {
            outlet = await loadOutlet(restaurantId, controller.signal);
          } catch (err) {
            if (isAbortError(err)) return;
            log.warn('Restaurant details unavailable for menu', { restaurantId }, err);
          }
        } else {
          log.warn('Menu has no restaurant id (empty menu?); details skipped');
        }
        if (!controller.signal.aborted) setState({ status: 'ready', menu, outlet });
      } catch (err) {
        if (controller.signal.aborted || isAbortError(err)) return;
        setState({ status: 'error', error: err });
      }
    })();
    return () => controller.abort();
  }, [qrToken, knownRestaurantId]);

  return state;
}
