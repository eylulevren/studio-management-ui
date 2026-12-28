import { formatPhone, phoneError } from '../src/utils/phone.js';
// Gerçek sunucuya bağlanmadan servislerin doğru adres, yöntem ve veriyle istek gönderdiğini sınar.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { addMonths, API_URL, ApiError, decimal, hasStarted, lessonState, scheduleView } from '../src/api.js';
import { getDashboardSummary } from '../src/services/dashboard.service.js';
import {
  createLessonType, createRoom, deleteLessonType, deleteRoom, getLessonTypes, getRooms, updateLessonType, updateRoom,
} from '../src/services/catalog.service.js';
import {
  copyWeek, createSession, deleteSession, getSessionById, getSessions, getTodaySessions, getWeeklySessions, updateSession,
} from '../src/services/session.service.js';
import {
  createTrainer, deleteTrainer, getTrainerFee, getTrainers, updateTrainer, updateTrainerFee,
} from '../src/services/trainer.service.js';
import {
  createMember, createMemberSession, deleteMember, deleteMemberSession, getMemberById, getMemberDue, getMemberLessons,
  getMemberMonthlyFee, getMembers, getMemberSessions, updateMember, updateMemberDue, updateMemberLessons, updateMemberMonthlyFee,
} from '../src/services/member.service.js';
import { createDue, createMissingDues, deleteDue, getDues, getMembersWithoutDue, updateDue } from '../src/services/due.service.js';
import { getCollectionReport } from '../src/services/report.service.js';
import { toCsv } from '../src/utils/export.js';
import { getAttendance, getOccupancy, getOverdueDues, getTrainerPayouts, updateAttendance } from '../src/services/insight.service.js';

import { createWaitlistEntry, deleteWaitlistEntry, getWaitlist } from '../src/services/waitlist.service.js';

const sessionValues = { date: '2026-12-17', time: '19:30', lessonTypeId: '2', roomId: '3', trainerId: '4' };
const sessionBody = { date: '2026-12-17', time: '19.30', lessonTypeId: 2, roomId: 3, trainerId: 4 };

const cases = [
  ['dashboard summary', () => getDashboardSummary(), '/api/dashboard/getDashboardSummary'],
  ['rooms', () => getRooms(), '/api/rooms/getRooms'],
  ['lesson types', () => getLessonTypes(), '/api/lesson-types/getLessonTypes'],
  ['trainers', () => getTrainers(), '/api/trainers/getTrainers'],
  ['trainer fee', () => getTrainerFee(2), '/api/trainers/getTrainerFee/2'],
  ['trainer fee update', () => updateTrainerFee(2, '400.25'), '/api/trainers/updateTrainerFee/2', 'PUT', { hourlyFee: 400.25 }],
  ['today’s sessions', () => getTodaySessions(), '/api/sessions/getTodaySessions'],
  ['all sessions', () => getSessions({ date: '', roomId: '' }), '/api/sessions/getSessions'],
  ['filtered sessions', () => getSessions({ date: '2026-12-17', roomId: 3 }), '/api/sessions/getSessions?date=2026-12-17&roomId=3'],
  ['session detail', () => getSessionById(3), '/api/sessions/getSessionById/3'],
  ['session creation', () => createSession(sessionValues), '/api/sessions/createSession', 'POST', sessionBody],
  ['session update', () => updateSession(3, sessionValues), '/api/sessions/updateSession/3', 'PUT', sessionBody],
  ['members', () => getMembers(), '/api/members/getMembers'],
  ['member detail', () => getMemberById(1), '/api/members/getMemberById/1'],
  ['member creation', () => createMember('  Ada Yılmaz  '), '/api/members/createMember', 'POST', { name: 'Ada Yılmaz' }],
  ['member creation with fee', () => createMember('Ada', '950.5'), '/api/members/createMember', 'POST', { name: 'Ada', monthlyFee: 950.5 }],
  ['missing dues creation', () => createMissingDues('2026-12'), '/api/dues/createMissingDues', 'POST', { period: '2026-12' }],
  ['member update', () => updateMember(1, '  Ada Yılmaz  '), '/api/members/updateMember/1', 'PUT', { name: 'Ada Yılmaz' }],
  ['member lessons', () => getMemberLessons(1), '/api/members/getMemberLessons/1'],
  ['empty member lessons update', () => updateMemberLessons(1, []), '/api/members/updateMemberLessons/1', 'PUT', { lessonTypeIds: [] }],
  ['member monthly fee', () => getMemberMonthlyFee(1), '/api/members/getMemberMonthlyFee/1'],
  ['member monthly fee update', () => updateMemberMonthlyFee(1, '1200.5'), '/api/members/updateMemberMonthlyFee/1', 'PUT', { monthlyFee: 1200.5 }],
  ['member period due', () => getMemberDue(1, '2026-12'), '/api/members/getMemberDue/1/2026-12'],
  ['unpaid member period due update', () => updateMemberDue(1, '2026-12', { amount: '1200.5', isPaid: false }), '/api/members/updateMemberDue/1/2026-12', 'PUT', { amount: 1200.5, isPaid: false }],
  // [Armanio] yeni istekler
  ['waitlist', () => getWaitlist(3), '/api/waitlist/getWaitlist/3'],
  ['waitlist entry', () => createWaitlistEntry(3, '5'), '/api/waitlist/createEntry/3', 'POST', { memberId: 5 }],
  ['waitlist removal', () => deleteWaitlistEntry(3, 5), '/api/waitlist/deleteEntry/3/5', 'DELETE'],
  ['week copy', () => copyWeek({ from: '2026-12-14', to: '2026-12-21', includeMembers: true }), '/api/sessions/copyWeek', 'POST', { from: '2026-12-14', to: '2026-12-21', includeMembers: true }],
  ['room creation', () => createRoom('  Sala Aurora '), '/api/rooms/createRoom', 'POST', { name: 'Sala Aurora' }],
  ['room update', () => updateRoom(2, 'Sala Lirica'), '/api/rooms/updateRoom/2', 'PUT', { name: 'Sala Lirica' }],
  ['room creation with capacity', () => createRoom('Sala', '12'), '/api/rooms/createRoom', 'POST', { name: 'Sala', capacity: 12 }],
  ['room capacity cleared', () => updateRoom(2, 'Sala', ''), '/api/rooms/updateRoom/2', 'PUT', { name: 'Sala', capacity: 0 }],
  ['member creation with contact', () => createMember('Ada', '0', { phone: ' 0532 000 00 00 ', email: '' }), '/api/members/createMember', 'POST', { name: 'Ada', monthlyFee: 0, phone: '0532 000 00 00', email: '' }],
  ['room deletion', () => deleteRoom(2), '/api/rooms/deleteRoom/2', 'DELETE'],
  ['lesson type creation', () => createLessonType('Salsa'), '/api/lesson-types/createLessonType', 'POST', { name: 'Salsa' }],
  ['lesson type update', () => updateLessonType(3, 'Bachata'), '/api/lesson-types/updateLessonType/3', 'PUT', { name: 'Bachata' }],
  ['lesson type deletion', () => deleteLessonType(3), '/api/lesson-types/deleteLessonType/3', 'DELETE'],
  ['trainer creation', () => createTrainer({ name: ' Selin ', hourlyFee: '750' }), '/api/trainers/createTrainer', 'POST', { name: 'Selin', hourlyFee: 750 }],
  ['trainer update', () => updateTrainer(1, { name: 'Selin', hourlyFee: '760.5' }), '/api/trainers/updateTrainer/1', 'PUT', { name: 'Selin', hourlyFee: 760.5 }],
  ['trainer deletion', () => deleteTrainer(1), '/api/trainers/deleteTrainer/1', 'DELETE'],
  ['weekly sessions', () => getWeeklySessions('2026-12-21'), '/api/sessions/getWeeklySessions?date=2026-12-21'],
  ['session deletion', () => deleteSession(3), '/api/sessions/deleteSession/3', 'DELETE'],
  ['member deletion', () => deleteMember(7), '/api/members/deleteMember/7', 'DELETE'],
  ['member sessions', () => getMemberSessions(1), '/api/members/getMemberSessions/1'],
  ['member session booking', () => createMemberSession(1, '5'), '/api/members/createMemberSession/1', 'POST', { sessionId: 5 }],
  ['member session removal', () => deleteMemberSession(1, 5), '/api/members/deleteMemberSession/1/5', 'DELETE'],
  ['all dues', () => getDues(), '/api/dues/getDues'],
  ['filtered dues', () => getDues({ period: '2026-12', status: 'pending' }), '/api/dues/getDues?period=2026-12&status=pending'],
  ['due creation', () => createDue({ memberId: '2', period: '2026-12', amount: '1000', isPaid: false }), '/api/dues/createDue', 'POST', { memberId: 2, period: '2026-12', amount: 1000, isPaid: false }],
  ['due status update', () => updateDue(2, '2026-12', { amount: 1000, isPaid: true }), '/api/dues/updateDue/2/2026-12', 'PUT', { amount: 1000, isPaid: true }],
  ['due payment day', () => updateDue(2, '2026-12', { amount: 1000, isPaid: true, paidAt: '2026-12-15' }), '/api/dues/updateDue/2/2026-12', 'PUT', { amount: 1000, isPaid: true, paidAt: '2026-12-15' }],
  ['pending due omits payment day', () => updateDue(2, '2026-12', { amount: 1000, isPaid: false, paidAt: '2026-12-15' }), '/api/dues/updateDue/2/2026-12', 'PUT', { amount: 1000, isPaid: false }],
  ['members without due', () => getMembersWithoutDue('2026-12'), '/api/dues/getMembersWithoutDue?period=2026-12'],
  ['due deletion', () => deleteDue(2, '2026-12'), '/api/dues/deleteDue/2/2026-12', 'DELETE'],
  ['overdue dues', () => getOverdueDues(), '/api/insights/getOverdueDues'],
  ['trainer payouts', () => getTrainerPayouts('2026-12'), '/api/insights/getTrainerPayouts?period=2026-12'],
  ['occupancy', () => getOccupancy('2026-12'), '/api/insights/getOccupancy?period=2026-12'],
  ['attendance', () => getAttendance(3), '/api/insights/getAttendance/3'],
  ['attendance update', () => updateAttendance(3, 7, false), '/api/insights/updateAttendance/3/7', 'PUT', { attended: false }],
  ['attendance clear', () => updateAttendance(3, 7, null), '/api/insights/updateAttendance/3/7', 'PUT', { attended: null }],
  ['collection report', () => getCollectionReport({ type: 'weekly', date: '2026-12-21' }), '/api/reports/getCollectionReport?type=weekly&date=2026-12-21'],
];

for (const [name, call, path, method = 'GET', body] of cases) {
  test(name, async ({ mock }) => {
    const transport = mock.method(globalThis, 'fetch', async () => Response.json({ id: 42 }));
    assert.deepEqual(await call(), { id: 42 });
    assert.equal(transport.mock.callCount(), 1);
    const [url, options] = transport.mock.calls[0].arguments;
    assert.equal(url, API_URL + path);
    assert.equal(options.method, method);
    assert.deepEqual(options.body === undefined ? undefined : JSON.parse(options.body), body);
  });
}

test('delete requests accept 204 No Content', async ({ mock }) => {
  mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }));
  assert.equal(await deleteMember(3), null);
});

test('409 conflict message from the API reaches the user', async ({ mock }) => {
  mock.method(globalThis, 'fetch', async () =>
    Response.json({ title: 'Çakışma', detail: 'Bu salonda 2 oturum planlı.' }, { status: 409 }),
  );
  await assert.rejects(deleteRoom(1), (error) => error.status === 409 && error.message === 'Bu salonda 2 oturum planlı.');
});

test('csv export escapes separators for Excel', () => {
  assert.equal(toCsv([['a;b', 'c"d'], [1, 2]]), '\uFEFF"a;b";"c""d"\r\n1;2');
});

test('csv export keeps names from running as Excel formulas', () => {
  assert.equal(toCsv([['=1+1', -5]]), "\uFEFF'=1+1;-5");
});

test('csv export writes decimals with a comma for Turkish Excel', () => {
  assert.equal(toCsv([['2026-12-01', 1800.5]]), '\uFEFF2026-12-01;1800,5');
});

test('session start is compared in Istanbul time', () => {
  const now = new Date('2026-12-22T15:00:00Z'); // İstanbul 18:00
  assert.equal(hasStarted('2026-12-22', '18.00', now), true);
  assert.equal(hasStarted('2026-12-22', '18.01', now), false);
  assert.equal(hasStarted('2026-12-23', '09.00', now), false);
});

test('read signals are forwarded to the shared transport', async ({ mock }) => {
  let signal;
  mock.method(globalThis, 'fetch', async (_url, options) => {
    signal = options.signal;
    return Response.json([]);
  });
  const controller = new AbortController();
  await getMembers({ signal: controller.signal });
  assert.equal(signal.aborted, false);
  controller.abort();
  assert.equal(signal.aborted, true);
});

test('service errors preserve transport messages and validation details', async ({ mock }) => {
  mock.method(globalThis, 'fetch', async () =>
    Response.json({ title: 'Geçersiz istek', errors: { name: ['Ad zorunludur.'] } }, { status: 400 }),
  );
  await assert.rejects(createMember(''), (error) =>
    error instanceof ApiError && error.status === 400 && error.details[0] === 'Ad zorunludur.',
  );
});

test('page and hook files do not own API endpoints or make requests directly', () => {
  for (const directory of ['pages', 'hooks']) {
    const url = new URL(`../src/${directory}/`, import.meta.url);
    for (const name of readdirSync(url)) {
      const source = readFileSync(new URL(name, url), 'utf8');
      assert.doesNotMatch(source, /\/api\/|\brequest\s*\(|\bfetch\s*\(/, name);
    }
  }
});

test('month shift crosses years and keeps partially typed years', () => {
  assert.equal(addMonths('2026-12-31', 1), '2027-01-01');
  assert.equal(addMonths('2026-01', -1), '2025-12-01');
  assert.equal(addMonths('0002-12-22', -1), '0002-11-01');
});

test('averages use the Turkish decimal comma', () => {
  assert.equal(decimal(1.5), '1,5');
  assert.equal(decimal(2), '2');
});

test('lesson state follows the one hour lesson length', () => {
  const at = (time) => new Date(`2026-12-22T${time}:00+03:00`);
  assert.equal(lessonState('2026-12-22', '17.00', at('16:59')), 'upcoming');
  assert.equal(lessonState('2026-12-22', '17.00', at('17:59')), 'live');
  assert.equal(lessonState('2026-12-22', '17.00', at('18:00')), 'done');
});

test('schedule view splits finished and upcoming lessons', () => {
  const now = new Date('2026-12-22T12:30:00+03:00');
  const list = [
    { id: 1, date: '2026-12-21', time: '18.00' }, { id: 2, date: '2026-12-22', time: '10.00' },
    { id: 3, date: '2026-12-22', time: '12.00' }, { id: 4, date: '2026-12-23', time: '09.00' },
  ];
  const ids = (scope) => scheduleView(list, scope, now).map((x) => x.id);
  assert.deepEqual(ids('upcoming'), [3, 4]);
  assert.deepEqual(ids('past'), [2, 1]);
  assert.deepEqual(ids('all'), [1, 2, 3, 4]);
  assert.equal(list[0].id, 1);
});

test('phone input drops letters and extra digits', () => {
  assert.equal(formatPhone('0532 000 00 00999999'), '0532 000 00 00');
  assert.equal(formatPhone('+90 532abc 000 00 0012345'), '+90 532 000 00 001');
  assert.equal(phoneError(''), '');
  assert.equal(phoneError('0532 000 00 00'), '');
  assert.equal(phoneError('+90 532 000 00 00'), '');
  assert.notEqual(phoneError('123'), '');
  assert.notEqual(phoneError('532 000 00 00'), '');
  assert.notEqual(phoneError('15320000000'), '');
  assert.notEqual(phoneError('053200000000000'), '');
});
