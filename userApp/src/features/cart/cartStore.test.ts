import { act, renderHook } from '@testing-library/react';
import { cartItemCount, cartKey, cartSubtotalCents, EMPTY_CART, MAX_QUANTITY, setLineQuantity, toOrderLines, useCart } from './cartStore';

const taco = { dishId: 'd1', name: 'Fish Taco', unitPriceCents: 1600 };
const drink = { dishId: 'd2', name: 'Hibiscus', unitPriceCents: 550 };

describe('cart reducer', () => {
  it('adds, updates and removes lines', () => {
    let cart = setLineQuantity(EMPTY_CART, taco, 1);
    cart = setLineQuantity(cart, drink, 2);
    cart = setLineQuantity(cart, taco, 3);
    expect(cartItemCount(cart)).toBe(5);
    expect(cartSubtotalCents(cart)).toBe(3 * 1600 + 2 * 550);
    cart = setLineQuantity(cart, taco, 0);
    expect(cart.lines.map((line) => line.dishId)).toEqual(['d2']);
  });

  it('clamps quantity', () => {
    expect(setLineQuantity(EMPTY_CART, taco, 500).lines[0]?.quantity).toBe(MAX_QUANTITY);
    expect(setLineQuantity(EMPTY_CART, taco, -1).lines).toHaveLength(0);
  });

  it('builds order lines for the API', () => {
    expect(toOrderLines(setLineQuantity(EMPTY_CART, drink, 2))).toEqual([{ dish_id: 'd2', quantity: 2 }]);
  });
});

describe('useCart', () => {
  it('persists per session and survives a remount', () => {
    const first = renderHook(() => useCart('s1'));
    act(() => first.result.current.setQuantity(taco, 2));
    expect(first.result.current.itemCount).toBe(2);
    first.unmount();

    const second = renderHook(() => useCart('s1'));
    expect(second.result.current.quantityOf('d1')).toBe(2);
    expect(renderHook(() => useCart('s2')).result.current.itemCount).toBe(0);
  });

  it('discards corrupt storage', () => {
    window.localStorage.setItem(cartKey('bad'), '{"lines":[{"dishId":1}]}');
    const { result } = renderHook(() => useCart('bad'));
    expect(result.current.itemCount).toBe(0);
    expect(window.localStorage.getItem(cartKey('bad'))).toBeNull();
  });

  it('clears the cart', () => {
    const { result } = renderHook(() => useCart('s3'));
    act(() => result.current.setQuantity(drink, 1));
    act(() => result.current.clear());
    expect(result.current.itemCount).toBe(0);
    expect(window.localStorage.getItem(cartKey('s3'))).toBeNull();
  });
});
