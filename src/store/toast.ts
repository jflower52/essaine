// 화면 아래 알림(토스트) 상태
import { useSyncExternalStore } from 'react';

export interface ToastMsg { id: number; text: string; href?: string; linkText?: string }

let current: ToastMsg | null = null;
let seq = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());

export const toast = (text: string, href?: string, linkText?: string) => {
  current = { id: ++seq, text, href, linkText };
  emit();
  clearTimeout(timer);
  timer = setTimeout(() => { current = null; emit(); }, 3600);
};

export const useToast = () => useSyncExternalStore(
  l => { listeners.add(l); return () => listeners.delete(l); },
  () => current,
  () => current,
);
