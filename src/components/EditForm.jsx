// Alan tanımlarından form üretir; neyin kaydedileceğini sayfanın verdiği onSave belirler.
import { useState } from 'react';
import { ApiError } from '../api.js';
import { ErrorMessage } from './Feedback.jsx';

export default function EditForm({ initial, fields, onSave, label = 'Değişiklikleri kaydet', onCancel }) {
  const [values, setValues] = useState(initial);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const change = (name, value) => {
    // [Armanio] Alanın format kuralı varsa yazılan metin önce ondan geçer.
    const format = fields.find((field) => field.name === name)?.format;
    setValues((v) => ({ ...v, [name]: format ? format(value) : value })); setSuccess(false); setError(null); };
  async function submit(event) {
    event.preventDefault();
    setError(null); setSuccess(false);
    const form = event.currentTarget;
    if (typeof values.name === 'string' && values.name.trim().length < 2) {
      setError(new ApiError('Ad boş bırakılamaz; en az 2 karakter olmalıdır.', 400));
      form.querySelector('input')?.focus(); return;
    }
    // [Armanio] Hangi alanın neden reddedildiği kullanıcıya adıyla söylenir.
    for (const field of fields) {
      const message = field.validate?.(values[field.name]);
      if (message) {
        setError(new ApiError(message, 400));
        form.querySelector(`[name="${field.name}"]`)?.focus(); return;
      }
    }
    if (!form.checkValidity()) {
      const invalid = form.querySelector('input:invalid, select:invalid');
      const title = fields.find((field) => field.name === invalid?.name)?.label;
      setError(new ApiError(title ? `“${title}” alanını doldurun veya düzeltin.` : 'Zorunlu alanları doldurun; tarih, saat ve tutar aralıklarını kontrol edin.', 400));
      invalid?.focus();
      return;
    }
    setBusy(true);
    try { await onSave(values); setSuccess(true); }
    catch (failure) { setError(failure); }
    finally { setBusy(false); }
  }
  return <form className="edit-form" onSubmit={submit} noValidate>
    <fieldset disabled={busy}>
      <div className="form-grid">{fields.map((field) => {
        // showIf: alan yalnızca koşul sağlanınca görünür (ör. ödeme günü yalnızca "Ödendi" işaretliyken).
        const { name, label: fieldLabel, type = 'text', options = [], help, showIf, format, validate, ...rest } = field;
        if (showIf && !showIf(values)) return null;
        if (type === 'checks') return <fieldset key={name} className="checks"><legend>{fieldLabel}</legend>{options.map((option) => <label key={option.id} className="check-label"><input type="checkbox" checked={values[name].includes(option.id)} onChange={(e) => change(name, e.target.checked ? [...values[name], option.id] : values[name].filter((id) => id !== option.id))}/>{option.name}</label>)}{help && <small>{help}</small>}</fieldset>;
        if (type === 'checkbox') return <label key={name} className="check-label"><input type="checkbox" checked={values[name]} onChange={(e) => change(name, e.target.checked)}/>{fieldLabel}</label>;
        return <label key={name} className="field"><span>{fieldLabel}</span>{type === 'select' ? <select name={name} value={values[name]} onChange={(e) => change(name, e.target.value)} {...rest}><option value="">Seçiniz</option>{options.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}</select> : <input name={name} type={type} value={values[name]} onChange={(e) => change(name, e.target.value)} {...rest}/>} {help && <small>{help}</small>}</label>;
      })}</div>
      <ErrorMessage error={error} />
      {success && <p className="success" role="status">Değişiklikler kaydedildi.</p>}
      <div className="form-actions"><button className="button primary" type="submit">{busy ? 'Kaydediliyor…' : label}</button>{onCancel && <button className="button secondary" type="button" onClick={onCancel}>Vazgeç</button>}</div>
    </fieldset>
  </form>;
}

export const nameField = { name: 'name', label: 'Üye adı', required: true, minLength: 2, maxLength: 100, autoComplete: 'off' };
// [Armanio] Salon, eğitmen ve ders türü formları aynı ad kuralını farklı etiketle kullanır.
export const labeledNameField = (label) => ({ ...nameField, label });
export const amountField = (name, label) => ({ name, label, type: 'number', min: 0, max: 1000000, step: '0.01', required: true, inputMode: 'decimal', help: 'Türk lirası · En fazla iki ondalık basamak' });
