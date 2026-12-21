import { padNumber } from '@/lib/format';
import { getOrderStatusView } from '@/lib/orderStatus';
import type { SessionEventType } from '@/lib/realtime/events';
import type { Order, OrderStatus, Session } from '@/types/api';

export interface SnapshotMemo {
  orderStatuses: Map<string, OrderStatus>;
  sessionStatus: Session['status'];
}

export type SessionChange =
  | { kind: 'order-added'; order: Order }
  | { kind: 'order-status'; order: Order; from: OrderStatus }
  | { kind: 'session-closed'; session: Session };

export function memoize(session: Session, orders: Order[]): SnapshotMemo {
  return { orderStatuses: new Map(orders.map((order) => [order.id, order.status])), sessionStatus: session.status };
}

/** Changes between the last snapshot the diner saw and the latest one. */
export function diffSnapshot(previous: SnapshotMemo, session: Session, orders: Order[]): SessionChange[] {
  const changes: SessionChange[] = [];
  for (const order of orders) {
    const before = previous.orderStatuses.get(order.id);
    if (before === undefined) changes.push({ kind: 'order-added', order });
    else if (before !== order.status) changes.push({ kind: 'order-status', order, from: before });
  }
  if (previous.sessionStatus === 'open' && session.status === 'closed') changes.push({ kind: 'session-closed', session });
  return changes;
}

export interface ChangeMessage {
  title: string;
  message: string;
  tone: 'info' | 'success' | 'error';
  key: string;
}

const STATUS_COPY: Record<OrderStatus, string> = {
  pending: 'Your order is with the kitchen.',
  preparing: 'The kitchen is preparing your order.',
  ready: 'Your order is ready and on its way.',
  served: 'Enjoy your meal!',
  cancelled: 'The restaurant cancelled this order. It won’t be on your bill.',
};

export function describeChange(change: SessionChange, serverMessage?: string, round?: number): ChangeMessage {
  const orderLabel = (order: Order) => `Order ${padNumber(round ?? order.ticket_number)}`;
  switch (change.kind) {
    case 'order-added':
      return {
        title: `${orderLabel(change.order)} sent to kitchen`,
        message: serverMessage ?? 'A new round was placed at your table.',
        tone: 'info',
        key: `order:${change.order.id}`,
      };
    case 'order-status':
      return {
        title: `${orderLabel(change.order)} · ${getOrderStatusView(change.order.status).label}`,
        message: serverMessage ?? STATUS_COPY[change.order.status],
        tone: change.order.status === 'cancelled' ? 'error' : change.order.status === 'served' ? 'success' : 'info',
        key: `order:${change.order.id}`,
      };
    case 'session-closed': {
      const paid = change.session.payment_status === 'paid';
      return {
        title: paid ? 'Bill paid' : 'Session closed',
        message: serverMessage ?? (paid ? 'Thanks for dining with us.' : 'The restaurant closed this table session.'),
        tone: paid ? 'success' : 'info',
        key: 'session',
      };
    }
  }
}

/** Copy for events that did not change anything the diner can see (e.g. their own order echoed back). */
export function describeEvent(type: SessionEventType, serverMessage?: string): ChangeMessage {
  const fallback: Record<SessionEventType, Omit<ChangeMessage, 'key'>> = {
    'order.received': { title: 'Order received', message: 'The kitchen has your order.', tone: 'info' },
    'order.update': { title: 'Order updated', message: 'Your order status changed.', tone: 'info' },
    'session.started': { title: 'Table session started', message: 'Order whenever you’re ready.', tone: 'info' },
    'session.ended': { title: 'Session closed', message: 'This table session has ended.', tone: 'info' },
  };
  const copy = fallback[type];
  return { ...copy, message: serverMessage ?? copy.message, key: `event:${type}` };
}
