// Üye, ders kaydı ve aidat isteklerinin adreslerini ve gönderilen veriyi tanımlar.
import { request } from '../api.js';

// Üye listesi bu adresten alınır. Network'te getMembers olarak görünür.
export function getMembers(options) {
  return request('/api/members/getMembers', options);
}

export function getMemberById(memberId, options) {
  return request(`/api/members/getMemberById/${memberId}`, options);
}

// Yeni üyenin adı, POST isteğinin gövdesine yazılır.
// [Armanio] monthlyFee verilirse üyenin aylık aidatı da aynı istekte kaydedilir.
// Telefon ve e-posta verilirse eklenir; boş metin API'de kayıtlı bilgiyi siler.
const toMemberBody = (name, monthlyFee, { phone, email } = {}) => ({
  name: name.trim(),
  ...(monthlyFee === undefined ? {} : { monthlyFee: Number(monthlyFee) }),
  ...(phone === undefined ? {} : { phone: phone.trim() }),
  ...(email === undefined ? {} : { email: email.trim() }),
});

export function createMember(name, monthlyFee, contact) {
  return request('/api/members/createMember', { method: 'POST', body: toMemberBody(name, monthlyFee, contact) });
}

export function updateMember(memberId, name, monthlyFee, contact) {
  return request(`/api/members/updateMember/${memberId}`, {
    method: 'PUT',
    body: toMemberBody(name, monthlyFee, contact),
  });
}

export function getMemberLessons(memberId, options) {
  return request(`/api/members/getMemberLessons/${memberId}`, options);
}

export function updateMemberLessons(memberId, lessonTypeIds) {
  return request(`/api/members/updateMemberLessons/${memberId}`, {
    method: 'PUT',
    body: { lessonTypeIds },
  });
}

export function getMemberMonthlyFee(memberId, options) {
  return request(`/api/members/getMemberMonthlyFee/${memberId}`, options);
}

export function updateMemberMonthlyFee(memberId, monthlyFee) {
  return request(`/api/members/updateMemberMonthlyFee/${memberId}`, {
    method: 'PUT',
    body: { monthlyFee: Number(monthlyFee) },
  });
}

export function getMemberDue(memberId, period, options) {
  return request(`/api/members/getMemberDue/${memberId}/${period}`, options);
}

export function updateMemberDue(memberId, period, { amount, isPaid }) {
  return request(`/api/members/updateMemberDue/${memberId}/${period}`, {
    method: 'PUT',
    body: { amount: Number(amount), isPaid },
  });
}

// [Armanio] Yalnızca bu numaradaki üye silinir; aynı adlı başka üye etkilenmez.
export function deleteMember(memberId) {
  return request(`/api/members/deleteMember/${memberId}`, { method: 'DELETE' });
}

// [Armanio] Üyenin katıldığı oturumlar (üye–oturum kaydı).
export function getMemberSessions(memberId, options) {
  return request(`/api/members/getMemberSessions/${memberId}`, options);
}

export function createMemberSession(memberId, sessionId) {
  return request(`/api/members/createMemberSession/${memberId}`, {
    method: 'POST',
    body: { sessionId: Number(sessionId) },
  });
}

// Yanlış kaydı kaldırır; üye ve oturum silinmez.
export function deleteMemberSession(memberId, sessionId) {
  return request(`/api/members/deleteMemberSession/${memberId}/${sessionId}`, { method: 'DELETE' });
}
