import type { Order, Session } from '@/types/api';
import { describeChange, describeEvent, diffSnapshot, memoize } from './changes';

const session: Session = {
  id: 's1',
  restaurant_id: 'r',
  table_id: 't',
  status: 'open',
  payment_status: 'unpaid',
  opened_at: '2026-12-17T19:00:00Z',
  created_at: '2026-12-17T19:00:00Z',
  updated_at: '2026-12-17T19:00:00Z',
};

function order(id: string, status: Order['status']): Order {
  return {
    id,
    restaurant_id: 'r',
    table_id: 't',
    session_id: 's1',
    ticket_number: 7,
    status,
    subtotal_cents: 0,
    tax_cents: 0,
    total_cents: 0,
    created_at: '2026-12-17T19:00:00Z',
    updated_at: '2026-12-17T19:00:00Z',
    items: [],
  };
}

describe('session changes', () => {
  it('detects new orders, status changes and closure', () => {
    const previous = memoize(session, [order('a', 'pending')]);
    const closed: Session = { ...session, status: 'closed', closed_reason: 'admin' };
    const changes = diffSnapshot(previous, closed, [order('a', 'preparing'), order('b', 'pending')]);
    expect(changes.map((change) => change.kind)).toEqual(['order-status', 'order-added', 'session-closed']);
  });

  it('reports nothing when nothing changed', () => {
    const orders = [order('a', 'served')];
    expect(diffSnapshot(memoize(session, orders), session, orders)).toEqual([]);
  });

  it('prefers the server message and uses the round number', () => {
    const copy = describeChange({ kind: 'order-status', order: order('a', 'ready'), from: 'preparing' }, 'Pick up at the counter', 2);
    expect(copy).toMatchObject({ title: 'Order 02 · Ready', message: 'Pick up at the counter' });
    expect(describeChange({ kind: 'order-status', order: order('a', 'cancelled'), from: 'pending' }).tone).toBe('error');
  });

  it('distinguishes paid and restaurant-closed sessions', () => {
    expect(describeChange({ kind: 'session-closed', session: { ...session, payment_status: 'paid' } }).title).toBe('Bill paid');
    expect(describeChange({ kind: 'session-closed', session }).title).toBe('Session closed');
    expect(describeEvent('session.started').title).toBe('Table session started');
  });
});
