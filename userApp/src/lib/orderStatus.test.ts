import type { Order } from '@/types/api';
import { computeBill, getOrderStatusView, roundNumbers, summarizeItems } from './orderStatus';

function order(partial: Partial<Order>): Order {
  return {
    id: 'o',
    restaurant_id: 'r',
    table_id: 't',
    session_id: 's',
    ticket_number: 1,
    status: 'pending',
    subtotal_cents: 0,
    tax_cents: 0,
    total_cents: 0,
    created_at: '2026-12-17T19:00:00Z',
    updated_at: '2026-12-17T19:00:00Z',
    items: [],
    ...partial,
  };
}

describe('order status', () => {
  it('maps every backend status onto the three Figma steps', () => {
    expect(getOrderStatusView('pending').steps).toEqual(['current', 'upcoming', 'upcoming']);
    expect(getOrderStatusView('preparing').steps).toEqual(['complete', 'current', 'upcoming']);
    expect(getOrderStatusView('ready').steps).toEqual(['complete', 'complete', 'current']);
    expect(getOrderStatusView('served')).toMatchObject({ label: 'Served', tone: 'success' });
    expect(getOrderStatusView('cancelled').steps).toEqual(['muted', 'muted', 'muted']);
  });

  it('treats unknown statuses as sent to kitchen', () => {
    expect(getOrderStatusView('mystery').label).toBe('Sent to kitchen');
  });

  it('excludes cancelled orders from the bill', () => {
    const bill = computeBill([
      order({ status: 'served', subtotal_cents: 2700, tax_cents: 216, total_cents: 2916 }),
      order({ status: 'cancelled', subtotal_cents: 1000, tax_cents: 80, total_cents: 1080 }),
      order({ status: 'pending', subtotal_cents: 3650, tax_cents: 292, total_cents: 3942 }),
    ]);
    expect(bill).toEqual({ subtotalCents: 6350, taxCents: 508, totalCents: 6858, billableCount: 2 });
  });

  it('numbers rounds by placement time', () => {
    const rounds = roundNumbers([
      order({ id: 'b', ticket_number: 1043, created_at: '2026-12-17T19:46:00Z' }),
      order({ id: 'a', ticket_number: 1042, created_at: '2026-12-17T19:10:00Z' }),
    ]);
    expect(rounds.get('a')).toBe(1);
    expect(rounds.get('b')).toBe(2);
  });

  it('summarizes items', () => {
    const items = [
      { id: '1', order_id: 'o', dish_id: 'd', dish_name_snapshot: 'Fish Taco', unit_price_cents: 1600, quantity: 1 },
      { id: '2', order_id: 'o', dish_id: 'e', dish_name_snapshot: 'Hibiscus', unit_price_cents: 550, quantity: 2 },
    ];
    expect(summarizeItems({ items })).toBe('1 × Fish Taco · 2 × Hibiscus');
    expect(summarizeItems({ items: null })).toBe('');
  });
});
