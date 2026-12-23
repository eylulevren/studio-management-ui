// [Armanio] Aidatlar ekranının istekleri: listeleme, ekleme, ödendi/bekliyor ve silme.
import { request } from '../api.js';

export function getDues({ period, memberId, status } = {}, options) {
  const query = new URLSearchParams();
  if (period) query.set('period', period);
  if (memberId) query.set('memberId', memberId);
  if (status && status !== 'all') query.set('status', status);
  const suffix = query.size ? `?${query}` : '';
  return request(`/api/dues/getDues${suffix}`, options);
}

// Seçilen dönemde hiç aidat kaydı olmayan üyeler.
export function getMembersWithoutDue(period, options) {
  return request(`/api/dues/getMembersWithoutDue?period=${period}`, options);
}

// Dönemde kaydı olmayan üyelere aylık tutarlarıyla bekleyen aidat açar.
export function createMissingDues(period) {
  return request('/api/dues/createMissingDues', { method: 'POST', body: { period } });
}

// paidAt yalnızca ödenmiş aidatta gönderilir; boşsa API bugünü yazar.
const paymentDay = (isPaid, paidAt) => (isPaid && paidAt ? { paidAt } : {});

export function createDue({ memberId, period, amount, isPaid, paidAt }) {
  return request('/api/dues/createDue', {
    method: 'POST',
    body: { memberId: Number(memberId), period, amount: amount === '' || amount == null ? null : Number(amount), isPaid: Boolean(isPaid), ...paymentDay(isPaid, paidAt) },
  });
}

// Tutarı, ödendi / bekliyor durumunu ve ödeme gününü değiştirir.
export function updateDue(memberId, period, { amount, isPaid, paidAt }) {
  return request(`/api/dues/updateDue/${memberId}/${period}`, {
    method: 'PUT',
    body: { amount: Number(amount), isPaid, ...paymentDay(isPaid, paidAt) },
  });
}

export function deleteDue(memberId, period) {
  return request(`/api/dues/deleteDue/${memberId}/${period}`, { method: 'DELETE' });
}
