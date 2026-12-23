// Salon ve ders türü isteklerini bir araya getirir.
// [Armanio] Ekleme, düzenleme ve silme istekleri eklendi.
import { request } from '../api.js';

export function getRooms(options) {
  return request('/api/rooms/getRooms', options);
}

// Boş kontenjan 0 olarak gönderilir: sınırsız.
const toRoomBody = (name, capacity) => ({ name: name.trim(), ...(capacity === undefined ? {} : { capacity: Number(capacity) }) });

export function createRoom(name, capacity) {
  return request('/api/rooms/createRoom', { method: 'POST', body: toRoomBody(name, capacity) });
}

export function updateRoom(roomId, name, capacity) {
  return request(`/api/rooms/updateRoom/${roomId}`, { method: 'PUT', body: toRoomBody(name, capacity) });
}

// Salonda oturum varsa API 409 döndürür; mesaj ekranda gösterilir.
export function deleteRoom(roomId) {
  return request(`/api/rooms/deleteRoom/${roomId}`, { method: 'DELETE' });
}

export function getLessonTypes(options) {
  return request('/api/lesson-types/getLessonTypes', options);
}

export function createLessonType(name) {
  return request('/api/lesson-types/createLessonType', { method: 'POST', body: { name: name.trim() } });
}

export function updateLessonType(lessonTypeId, name) {
  return request(`/api/lesson-types/updateLessonType/${lessonTypeId}`, { method: 'PUT', body: { name: name.trim() } });
}

export function deleteLessonType(lessonTypeId) {
  return request(`/api/lesson-types/deleteLessonType/${lessonTypeId}`, { method: 'DELETE' });
}
