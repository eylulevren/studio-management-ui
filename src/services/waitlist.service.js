// [Armanio] Dolu derslerin bekleme listesi istekleri.
import { request } from '../api.js';

export function getWaitlist(sessionId, options) {
  return request(`/api/waitlist/getWaitlist/${sessionId}`, options);
}

export function createWaitlistEntry(sessionId, memberId) {
  return request(`/api/waitlist/createEntry/${sessionId}`, { method: 'POST', body: { memberId: Number(memberId) } });
}

export function deleteWaitlistEntry(sessionId, memberId) {
  return request(`/api/waitlist/deleteEntry/${sessionId}/${memberId}`, { method: 'DELETE' });
}
