// [Armanio] Gecikmiş aidat, eğitmen hakedişi, salon doluluğu ve yoklama istekleri.
import { request } from '../api.js';

const withPeriod = (path, period) => (period ? `${path}?period=${period}` : path);

export function getOverdueDues(options) {
  return request('/api/insights/getOverdueDues', options);
}

export function getTrainerPayouts(period, options) {
  return request(withPeriod('/api/insights/getTrainerPayouts', period), options);
}

export function getOccupancy(period, options) {
  return request(withPeriod('/api/insights/getOccupancy', period), options);
}

export function getAttendance(sessionId, options) {
  return request(`/api/insights/getAttendance/${sessionId}`, options);
}

// attended: true = geldi, false = gelmedi, null = yoklamayı temizle.
export function updateAttendance(sessionId, memberId, attended) {
  return request(`/api/insights/updateAttendance/${sessionId}/${memberId}`, { method: 'PUT', body: { attended } });
}
