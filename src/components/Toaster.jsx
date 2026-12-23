// [Armanio] Bildirimleri sağ altta gösterir; 4 saniye sonra veya × ile kapanır.
// Ekran okuyucular aria-live ile duyurur.
import { useEffect, useState } from 'react';
import { subscribe } from '../utils/toast.js';
import Icon from './Icon.jsx';

export default function Toaster() {
  const [items, setItems] = useState([]);
  useEffect(() => subscribe((item) => {
    setItems((list) => [...list.slice(-3), item]);
    setTimeout(() => setItems((list) => list.filter((x) => x.id !== item.id)), item.tone === 'error' ? 7000 : 4000);
  }), []);
  const close = (id) => setItems((list) => list.filter((x) => x.id !== id));
  return <div className="toaster" aria-live="polite" aria-atomic="false">
    {items.map((item) => <div key={item.id} className={`toast toast-${item.tone}`} role={item.tone === 'error' ? 'alert' : 'status'}>
      <Icon name={item.tone === 'error' ? 'close' : 'check'} size={18} />
      <span>{item.message}</span>
      <button type="button" className="toast-close" aria-label="Bildirimi kapat" onClick={() => close(item.id)}><Icon name="close" size={14} /></button>
    </div>)}
  </div>;
}
