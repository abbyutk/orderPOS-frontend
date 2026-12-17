import type {
  CustomerMenuPayload,
  CustomerSessionPayload,
} from "@/lib/api/customer";
import { normalizeMenu, normalizeSession } from "@/lib/api/customer";

const KEY = "ifp_guest_session_v2";
const PAST_KEY = "ifp_past_sessions_v2";

export type LocalGuestState = {
  qrToken: string;
  sessionId: string;
  menu?: ReturnType<typeof normalizeMenu>;
  session?: ReturnType<typeof normalizeSession>;
};

export function getLocalSession(): LocalGuestState | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as LocalGuestState;
  } catch {
    return null;
  }
}

export function saveLocalSession(state: LocalGuestState) {
  sessionStorage.setItem(KEY, JSON.stringify(state));
}

export function clearLocalSession() {
  sessionStorage.removeItem(KEY);
}

export function upsertLocalSession(patch: Partial<LocalGuestState>) {
  const current = getLocalSession() || {
    qrToken: "",
    sessionId: "",
  };
  const next = { ...current, ...patch };
  saveLocalSession(next);
  return next;
}

export function cacheMenu(qrToken: string, menu: CustomerMenuPayload) {
  return upsertLocalSession({
    qrToken,
    menu: normalizeMenu(menu),
  });
}

export function cacheSession(session: CustomerSessionPayload) {
  const normalized = normalizeSession(session);
  return upsertLocalSession({
    sessionId: normalized.id,
    session: normalized,
  });
}

export function rememberPaidSession(
  session: ReturnType<typeof normalizeSession>
) {
  if (typeof window === "undefined") return;
  try {
    const past = JSON.parse(localStorage.getItem(PAST_KEY) || "[]") as unknown[];
    past.unshift(session);
    localStorage.setItem(PAST_KEY, JSON.stringify(past.slice(0, 20)));
  } catch {
    localStorage.setItem(PAST_KEY, JSON.stringify([session]));
  }
}

export function getPastSessions() {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(PAST_KEY) || "[]") as ReturnType<
      typeof normalizeSession
    >[];
  } catch {
    return [];
  }
}
