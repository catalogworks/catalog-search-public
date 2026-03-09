// src/lib/stores/toast.ts
import { writable } from "svelte/store";
import { v4 as uuidv4 } from "uuid";

export type ToastVariant =
  | "default"
  | "success"
  | "destructive"
  | "info"
  | "warning";

export interface Toast {
  id: string;
  title?: string;
  description: string;
  variant?: ToastVariant;
  duration?: number;
}

// A writable store that will hold all active toasts
export const toasts = writable<Toast[]>([]);

// A function to create and add a toast
export function toast(toast: Omit<Toast, "id">) {
  const id = uuidv4();
  const defaults = {
    variant: "default" as const,
    duration: 5000, // 5 seconds
  };

  // Create a new toast with id and defaults
  const newToast = { ...defaults, ...toast, id };

  // Add it to the store
  toasts.update((all) => [newToast, ...all]);

  // Remove it after the duration
  if (newToast.duration !== Number.POSITIVE_INFINITY) {
    setTimeout(() => {
      dismissToast(id);
    }, newToast.duration);
  }

  return id;
}

// A function to dismiss a toast by id
export function dismissToast(id: string) {
  toasts.update((all) => all.filter((t) => t.id !== id));
}

export const useToast = () => ({ toast, dismiss: dismissToast });
