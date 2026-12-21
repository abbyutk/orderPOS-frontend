import { logger } from '@/lib/logger';
import type {
  Dish,
  MenuData,
  Order,
  OrderAddData,
  OrderLineInput,
  Outlet,
  OutletDetailsData,
  OutletListData,
  Session,
  SessionDetailData,
  SessionPayData,
  SessionStartData,
} from '@/types/api';
import { UnexpectedResponseError } from './errors';
import { http } from './http';

const log = logger.child('api:outlet');

interface CallOptions {
  signal?: AbortSignal;
}

function requireField<T>(value: T | null | undefined, field: string, path: string): T {
  if (value === null || value === undefined) {
    log.error('Response is missing a required field', { path, field });
    throw new UnexpectedResponseError(`Response is missing "${field}"`, 200, path);
  }
  return value;
}

export async function listOutlets(lat: number, lng: number, options: CallOptions = {}): Promise<Outlet[]> {
  const { data } = await http.get<OutletListData>('/outlet/list', { query: { lat, lng }, signal: options.signal });
  return data.outletList ?? [];
}

export async function getOutletDetails(outletId: string, options: CallOptions = {}): Promise<Outlet> {
  const path = '/outlet/details';
  const { data } = await http.get<OutletDetailsData>(path, { query: { outlet_id: outletId }, signal: options.signal });
  return requireField(data.outletDetails, 'outletDetails', path);
}

export interface Menu {
  dishes: Dish[];
  categories: NonNullable<MenuData['categoryList']>;
  table: MenuData['table'];
  restaurantId: string | undefined;
}

export async function getMenu(qrToken: string, options: CallOptions = {}): Promise<Menu> {
  const { data } = await http.get<MenuData>('/outlet/menu', { query: { qr_token: qrToken }, signal: options.signal });
  const dishes = data.dishList ?? [];
  return {
    dishes,
    categories: data.categoryList ?? [],
    table: data.table ?? null,
    restaurantId: data.restaurant_id ?? dishes[0]?.restaurant_id,
  };
}

export interface StartSessionResult {
  session: Session;
  message: string;
}

export async function startSession(qrToken: string): Promise<StartSessionResult> {
  const path = '/outlet/session/start';
  const { data, message } = await http.post<SessionStartData>(path, { form: { qr_token: qrToken } });
  return { session: requireField(data.session, 'session', path), message };
}

export interface SessionSnapshot {
  session: Session;
  orders: Order[];
}

export async function getSession(sessionId: string, options: CallOptions = {}): Promise<SessionSnapshot> {
  const path = '/outlet/session';
  const { data } = await http.get<SessionDetailData>(path, { query: { session_id: sessionId }, signal: options.signal });
  return {
    session: requireField(data.session, 'session', path),
    orders: (data.orderList ?? []).map((order) => ({ ...order, items: order.items ?? [] })),
  };
}

export interface AddOrderInput {
  sessionId: string;
  items: OrderLineInput[];
  notes?: string;
}

export async function addOrder({ sessionId, items, notes }: AddOrderInput): Promise<Order> {
  const path = '/outlet/order/add';
  const { data } = await http.post<OrderAddData>(path, {
    form: { session_id: sessionId, items: JSON.stringify(items), notes: notes?.trim() || undefined },
  });
  return requireField(data.order, 'order', path);
}

export async function paySession(sessionId: string): Promise<Session> {
  const path = '/outlet/session/pay';
  const { data } = await http.post<SessionPayData>(path, { form: { session_id: sessionId } });
  return requireField(data.session, 'session', path);
}
