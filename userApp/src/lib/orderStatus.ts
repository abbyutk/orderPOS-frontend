import type { Order, OrderStatus } from '@/types/api';
import { ORDER_STATUSES } from '@/types/api';

/** "final" is the last step once the order is served (green in Figma). */
export type StepState = 'complete' | 'current' | 'upcoming' | 'final' | 'muted';
export type PillTone = 'primary' | 'success' | 'muted';

export interface OrderStatusView {
  label: string;
  tone: PillTone;
  steps: [StepState, StepState, StepState];
}

export const PROGRESS_STEPS = ['Sent', 'Preparing', 'Served'] as const;

const VIEWS: Record<OrderStatus, OrderStatusView> = {
  pending: { label: 'Sent to kitchen', tone: 'primary', steps: ['current', 'upcoming', 'upcoming'] },
  preparing: { label: 'Preparing', tone: 'primary', steps: ['complete', 'current', 'upcoming'] },
  ready: { label: 'Ready', tone: 'primary', steps: ['complete', 'complete', 'current'] },
  served: { label: 'Served', tone: 'success', steps: ['complete', 'complete', 'final'] },
  cancelled: { label: 'Cancelled', tone: 'muted', steps: ['muted', 'muted', 'muted'] },
};

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && (ORDER_STATUSES as readonly string[]).includes(value);
}

/** Unknown statuses are shown as "Sent to kitchen" rather than crashing the page. */
export function getOrderStatusView(status: string): OrderStatusView {
  return isOrderStatus(status) ? VIEWS[status] : VIEWS.pending;
}

export function isBillable(order: Pick<Order, 'status'>): boolean {
  return order.status !== 'cancelled';
}

export interface BillTotals {
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  billableCount: number;
}

/** Sums server-computed totals so the bill always matches the POS. */
export function computeBill(orders: Pick<Order, 'status' | 'subtotal_cents' | 'tax_cents' | 'total_cents'>[]): BillTotals {
  return orders.filter(isBillable).reduce<BillTotals>(
    (acc, order) => ({
      subtotalCents: acc.subtotalCents + order.subtotal_cents,
      taxCents: acc.taxCents + order.tax_cents,
      totalCents: acc.totalCents + order.total_cents,
      billableCount: acc.billableCount + 1,
    }),
    { subtotalCents: 0, taxCents: 0, totalCents: 0, billableCount: 0 },
  );
}

/** Round number within the session (1 = first order), by placement time. */
export function roundNumbers(orders: Pick<Order, 'id' | 'created_at' | 'ticket_number'>[]): Map<string, number> {
  const sorted = [...orders].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.ticket_number - b.ticket_number);
  return new Map(sorted.map((order, index) => [order.id, index + 1]));
}

export function summarizeItems(order: Pick<Order, 'items'>): string {
  return (order.items ?? []).map((item) => `${item.quantity} × ${item.dish_name_snapshot}`).join(' · ');
}
