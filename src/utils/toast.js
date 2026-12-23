// [Armanio] Uygulama geneli kısa bildirimler. Herhangi bir yerden toast('Kaydedildi') çağrılır;
// <Toaster /> bileşeni dinler ve sağ altta birkaç saniye gösterir.
import { useCallback, useState } from 'react';

const listeners = new Set();
let nextId = 1;

export function toast(message, tone = 'success') {
  if (!message) return;
  const item = { id: nextId++, message, tone };
  listeners.forEach((listener) => listener(item));
}
toast.error = (message) => toast(message, 'error');

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Sayfalardaki eski "notice" durumunun yerini alır: mesaj sayfada kalmaz, bildirim olarak çıkar.
export function useNotice() {
  const [notice] = useState('');
  const setNotice = useCallback((message) => toast(message), []);
  return [notice, setNotice];
}
