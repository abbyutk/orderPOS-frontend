import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { readJson, readRaw, subscribe, writeJson, writeRaw } from '@/lib/storage';
import type { OrderLineInput } from '@/types/api';

export const MAX_QUANTITY = 99;

export interface CartLine {
  dishId: string;
  name: string;
  description?: string;
  unitPriceCents: number;
  quantity: number;
}

export interface Cart {
  lines: CartLine[];
}

export const EMPTY_CART: Cart = { lines: [] };

export function cartKey(sessionId: string): string {
  return `restropos.cart.v1.${sessionId}`;
}

function isCartLine(value: unknown): value is CartLine {
  if (typeof value !== 'object' || value === null) return false;
  const line = value as Record<string, unknown>;
  return (
    typeof line.dishId === 'string' &&
    typeof line.name === 'string' &&
    typeof line.unitPriceCents === 'number' &&
    typeof line.quantity === 'number' &&
    Number.isInteger(line.quantity) &&
    line.quantity > 0
  );
}

function isCart(value: unknown): value is Cart {
  return typeof value === 'object' && value !== null && Array.isArray((value as Cart).lines) && (value as Cart).lines.every(isCartLine);
}

/** Pure reducer: sets a dish quantity, removing the line at 0 and clamping at MAX_QUANTITY. */
export function setLineQuantity(cart: Cart, dish: Omit<CartLine, 'quantity'>, quantity: number): Cart {
  const clamped = Math.max(0, Math.min(MAX_QUANTITY, Math.floor(quantity)));
  const exists = cart.lines.some((line) => line.dishId === dish.dishId);
  if (clamped === 0) return { lines: cart.lines.filter((line) => line.dishId !== dish.dishId) };
  if (exists) {
    return { lines: cart.lines.map((line) => (line.dishId === dish.dishId ? { ...line, ...dish, quantity: clamped } : line)) };
  }
  return { lines: [...cart.lines, { ...dish, quantity: clamped }] };
}

export function cartItemCount(cart: Cart): number {
  return cart.lines.reduce((sum, line) => sum + line.quantity, 0);
}

export function cartSubtotalCents(cart: Cart): number {
  return cart.lines.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0);
}

export function toOrderLines(cart: Cart): OrderLineInput[] {
  return cart.lines.map((line) => ({ dish_id: line.dishId, quantity: line.quantity }));
}

const snapshots = new Map<string, { raw: string | null; cart: Cart }>();

/** Stable reference while storage is unchanged (required by useSyncExternalStore). */
function readCart(sessionId: string): Cart {
  const raw = readRaw(cartKey(sessionId));
  const cached = snapshots.get(sessionId);
  if (cached && cached.raw === raw) return cached.cart;
  const cart = raw === null ? EMPTY_CART : (readJson(cartKey(sessionId), isCart) ?? EMPTY_CART);
  snapshots.set(sessionId, { raw: readRaw(cartKey(sessionId)), cart });
  return cart;
}

export function writeCart(sessionId: string, cart: Cart): void {
  if (cart.lines.length === 0) writeRaw(cartKey(sessionId), null);
  else writeJson(cartKey(sessionId), cart);
}

export function clearCart(sessionId: string): void {
  writeCart(sessionId, EMPTY_CART);
}

export interface UseCartResult {
  cart: Cart;
  itemCount: number;
  subtotalCents: number;
  quantityOf: (dishId: string) => number;
  setQuantity: (dish: Omit<CartLine, 'quantity'>, quantity: number) => void;
  clear: () => void;
}

/** Cart for one table session, persisted so a refresh or app switch keeps the round. */
export function useCart(sessionId: string | undefined): UseCartResult {
  const subscribeCart = useCallback(
    (listener: () => void) => {
      if (!sessionId) return () => undefined;
      return subscribe(cartKey(sessionId), listener);
    },
    [sessionId],
  );
  const cart = useSyncExternalStore(
    subscribeCart,
    () => (sessionId ? readCart(sessionId) : EMPTY_CART),
    () => EMPTY_CART,
  );

  const setQuantity = useCallback(
    (dish: Omit<CartLine, 'quantity'>, quantity: number) => {
      if (!sessionId) return;
      writeCart(sessionId, setLineQuantity(readCart(sessionId), dish, quantity));
    },
    [sessionId],
  );

  const clear = useCallback(() => {
    if (sessionId) clearCart(sessionId);
  }, [sessionId]);

  return useMemo(
    () => ({
      cart,
      itemCount: cartItemCount(cart),
      subtotalCents: cartSubtotalCents(cart),
      quantityOf: (dishId: string) => cart.lines.find((line) => line.dishId === dishId)?.quantity ?? 0,
      setQuantity,
      clear,
    }),
    [cart, setQuantity, clear],
  );
}
