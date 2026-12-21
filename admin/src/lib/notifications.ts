import { create } from "zustand";

const AUTO_DISMISS_MS = 6000;

export type Notification = {
  id: number;
  title: string;
  message: string;
};

type NotificationState = {
  items: Notification[];
  push: (n: { title: string; message: string }) => void;
  dismiss: (id: number) => void;
};

let nextId = 1;

export const useNotifications = create<NotificationState>((set, get) => ({
  items: [],
  push: ({ title, message }) => {
    const id = nextId++;
    set((state) => ({ items: [...state.items, { id, title, message }] }));
    setTimeout(() => get().dismiss(id), AUTO_DISMISS_MS);
  },
  dismiss: (id) =>
    set((state) => ({ items: state.items.filter((n) => n.id !== id) })),
}));
