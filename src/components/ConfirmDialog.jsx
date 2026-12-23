// [Armanio] Silme gibi geri alınamaz işlemlerden önce onay ister.
// İstek başarısız olursa (ör. 409: salonda oturum var) API'nin mesajı pencerede gösterilir.
import { useEffect, useRef, useState } from 'react';
import { ErrorMessage } from './Feedback.jsx';

export default function ConfirmDialog({ title, message, confirmLabel = 'Sil', confirmClass = 'danger', onConfirm, onClose }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.open && dialog.close();
  }, []);
  async function confirm() {
    setBusy(true); setError(null);
    try { await onConfirm(); onClose(true); }
    catch (failure) { setError(failure); setBusy(false); }
  }
  return <dialog ref={ref} className="confirm-dialog" aria-labelledby="confirm-title" onCancel={(e) => { e.preventDefault(); if (!busy) onClose(false); }}
    onClose={() => {
      // Tarayıcı ikinci Esc'te pencereyi zorla kapatır; istek sürerken açık kalır ki olası hata görülsün.
      if (!ref.current || ref.current.open) return;
      if (busy) ref.current.showModal(); else onClose(false);
    }}>
    <h2 id="confirm-title">{title}</h2>
    <p>{message}</p>
    <ErrorMessage error={error} />
    <div className="form-actions">
      <button type="button" className={`button ${confirmClass}`} onClick={confirm} disabled={busy}>{busy ? 'İşleniyor…' : confirmLabel}</button>
      <button type="button" className="button secondary" onClick={() => onClose(false)} disabled={busy}>Vazgeç</button>
    </div>
  </dialog>;
}
