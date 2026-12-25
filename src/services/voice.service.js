// [Armanio] Sesli işlemlerin kullandığı istekler; sayfaların servisleriyle aynıdır.
export { getMembers, updateMember, deleteMember } from './member.service.js';
export { getDues, updateDue } from './due.service.js';
export { getTodaySessions, createSession } from './session.service.js';
export { getLessonTypes, getRooms } from './catalog.service.js';
export { getTrainers } from './trainer.service.js';
export { getAttendance, updateAttendance } from './insight.service.js';
