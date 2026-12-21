import { act, renderHook } from '@testing-library/react';
import { getHistoryEntry, HISTORY_STORAGE_KEY, readHistory, sortByRecent, upsertHistory, useHistory } from './historyStore';

describe('history store', () => {
  it('creates and merges entries without dropping stored fields', () => {
    upsertHistory({ sessionId: 's1', restaurantId: 'r1', restaurantName: 'Baja Verde', qrToken: 'tok' }, new Date('2026-12-17T19:00:00Z'));
    upsertHistory({ sessionId: 's1', restaurantId: 'r1', restaurantName: undefined, status: 'paid', totalCents: 6858 }, new Date('2026-12-17T20:00:00Z'));
    const entry = getHistoryEntry('s1');
    expect(entry).toMatchObject({ restaurantName: 'Baja Verde', qrToken: 'tok', status: 'paid', totalCents: 6858 });
    expect(entry?.openedAt).toBe('2026-12-17T19:00:00.000Z');
  });

  it('ignores corrupt storage', () => {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, 'not json');
    expect(readHistory()).toEqual([]);
  });

  it('sorts by most recent activity', () => {
    upsertHistory({ sessionId: 'old', restaurantId: 'r' }, new Date('2026-01-01T00:00:00Z'));
    upsertHistory({ sessionId: 'new', restaurantId: 'r' }, new Date('2026-02-01T00:00:00Z'));
    expect(sortByRecent(readHistory()).map((entry) => entry.sessionId)).toEqual(['new', 'old']);
  });

  it('notifies subscribers', () => {
    const { result } = renderHook(() => useHistory());
    expect(result.current).toHaveLength(0);
    act(() => {
      upsertHistory({ sessionId: 's9', restaurantId: 'r' });
    });
    expect(result.current.map((entry) => entry.sessionId)).toEqual(['s9']);
  });
});
