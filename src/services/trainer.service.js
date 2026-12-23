// Eğitmen listesini ve eğitmen ücreti işlemlerini API’ye bağlar.
// [Armanio] Eğitmen ekleme, düzenleme ve silme eklendi.
import { request } from '../api.js';

export function getTrainers(options) {
  return request('/api/trainers/getTrainers', options);
}

const toTrainerBody = ({ name, hourlyFee }) => ({ name: name.trim(), hourlyFee: Number(hourlyFee) });

export function createTrainer(values) {
  return request('/api/trainers/createTrainer', { method: 'POST', body: toTrainerBody(values) });
}

export function updateTrainer(trainerId, values) {
  return request(`/api/trainers/updateTrainer/${trainerId}`, { method: 'PUT', body: toTrainerBody(values) });
}

export function deleteTrainer(trainerId) {
  return request(`/api/trainers/deleteTrainer/${trainerId}`, { method: 'DELETE' });
}

export function getTrainerFee(trainerId, options) {
  return request(`/api/trainers/getTrainerFee/${trainerId}`, options);
}

export function updateTrainerFee(trainerId, hourlyFee) {
  return request(`/api/trainers/updateTrainerFee/${trainerId}`, {
    method: 'PUT',
    body: { hourlyFee: Number(hourlyFee) },
  });
}
