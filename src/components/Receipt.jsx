// [Armanio] Ödenmiş bir aidatın makbuzu. "Yazdır / PDF" tarayıcının yazdırma penceresini açar;
// yazdırırken yalnızca makbuz basılır (studio-theme.css).
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { dateLabel, money, periodLabel } from '../api.js';

export default function Receipt({ due, onClose }) {
  useEffect(() => {
    const close = (event) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [onClose]);
  const rows = [
    ['Makbuz no', `${due.period.replace('-', '')}-${due.memberId}`],
    ['Üye', `${due.memberName} (#${due.memberId})`],
    ['Dönem', periodLabel(due.period)],
    ['Ödeme günü', due.paidAt ? dateLabel(due.paidAt) : '—'],
    ['Tutar', money(due.amount)],
  ];
  return createPortal(
    <div className="receipt-overlay" role="dialog" aria-modal="true" aria-labelledby="receipt-title">
      <div className="receipt">
        <h2 id="receipt-title">Armanio Dans Akademisi</h2>
        <p>Aidat ödeme makbuzu</p>
        <dl>{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <p className="receipt-note">Bilgilendirme amaçlıdır; fatura veya mali belge yerine geçmez.</p>
        <div className="form-actions receipt-actions">
          <button type="button" className="button primary" autoFocus onClick={() => window.print()}>Yazdır / PDF</button>
          <button type="button" className="button secondary" onClick={onClose}>Kapat</button>
        </div>
      </div>
    </div>, document.body);
}
