import assert from 'node:assert/strict';
import test from 'node:test';
import { findAction, matchMembers, matchOption, parseDate, parseTime, runAction } from '../src/utils/voiceActions.js';
import { findPage } from '../src/utils/voice.js';

test('işlem cümleleri tanınır, sayfa adları işlem sayılmaz', () => {
  for (const [text, type] of [['Ayşe Yılmaz üyesini sil', 'delete-member'], ['üye sil Ayşe Yılmaz', 'delete-member'], ['üyeyi düzenle', 'edit-member'],
    ['Ali Veli ara', 'search-member'], ['Ali Veli aidatı ödendi', 'pay'], ['yeni ders ekle', 'add-session'], ['yoklama al', 'attendance']])
    assert.equal(findAction(text)?.type, type, text);
  for (const text of ['aidatlar', 'üyeleri listele', 'ders programı', 'ders türleri', 'ders kayıtları', 'haftalık takvim']) {
    assert.equal(findAction(text), null, text);
    assert.ok(findPage(text), text);
  }
});

test('üye dışındaki aramalar üye araması sayılmaz, "ders kaydı" kayıtları açar', () => {
  for (const text of ['ders ara', 'salon ara', 'eğitmen bul']) assert.equal(findAction(text), null, text);
  assert.equal(findAction('yeni ders kaydı'), null);
  assert.equal(findPage('yeni ders kaydı')?.page, 'registrations');
});

test('ad, tarih, saat ve seçenek eşleştirme', () => {
  const members = [{ id: 1, name: 'Ayşe Yılmaz' }, { id: 2, name: 'Ayşe Kaya' }, { id: 3, name: 'Ali Veli' }];
  assert.deepEqual(matchMembers(members, 'ayşe').map((m) => m.id), [1, 2]);
  assert.deepEqual(matchMembers(members, "Ayşe Yılmaz'ı").map((m) => m.id), [1]);
  assert.deepEqual(matchMembers(members, 'mehmet'), []);
  // 2026-12-25 cuma
  for (const [text, date] of [['bugün', '2026-12-25'], ['yarın', '2026-12-26'], ['pazartesi', '2026-12-28'], ['cuma', '2026-12-25'],
    ['30 aralık', '2026-12-30'], ['5 ocak', '2027-01-05'], ['31 şubat', ''], ['bir gün', '']])
    assert.equal(parseDate(text, '2026-12-25'), date, text);
  for (const [text, time] of [['19', '19:00'], ['19:30', '19:30'], ['akşam 7 buçuk', '19:30'], ['saat yok', ''], ['45', '']])
    assert.equal(parseTime(text), time, text);
  assert.equal(matchOption([{ name: 'Salon A' }, { name: 'Salon B' }], 'salon b').name, 'Salon B');
});

// Servisler sahtedir; hiçbir gerçek kayıt değişmez.
async function play(command, answers) {
  const calls = [];
  const record = (name) => async (...args) => { calls.push([name, ...args]); };
  const api = {
    getMembers: async () => [{ id: 1, name: 'Ayşe Yılmaz', monthlyFee: 500, phone: '05321234567', email: null }],
    getDues: async () => [{ period: '2026-12', amount: 500, isPaid: false }, { period: '2026-11', amount: 500, isPaid: false }],
    getTodaySessions: async () => [{ id: 7, lesson: 'Salsa', date: '2000-01-01', time: '10.00' }],
    getAttendance: async () => ({ members: [{ memberId: 1, memberName: 'Ayşe Yılmaz' }, { memberId: 2, memberName: 'Ali Veli' }] }),
    getLessonTypes: async () => [{ id: 1, name: 'Salsa' }], getRooms: async () => [{ id: 2, name: 'Salon A' }], getTrainers: async () => [{ id: 3, name: 'Can Demir' }],
    deleteMember: record('delete'), updateMember: record('update'), updateDue: record('pay'), createSession: record('session'), updateAttendance: record('attendance'),
  };
  const result = await runAction(findAction(command), { ask: async () => [answers.shift() ?? ''], api, show: () => {}, check: () => {}, changed: () => {} });
  return { calls, result };
}

test('silme yalnızca "evet sil" ile yapılır', async () => {
  for (const answer of [['evet'], ['tamam'], ['hayır'], ['iptal'], []])
    assert.deepEqual((await play('üye sil ayşe yılmaz', [...answer])).calls, [], String(answer));
  assert.deepEqual((await play('üye sil ayşe yılmaz', ['evet sil'])).calls, [['delete', 1]]);
});

test('düzenleme diğer bilgileri korur, ödeme en eski borçtan başlar', async () => {
  assert.deepEqual((await play('üyeyi düzenle ayşe yılmaz', ['aidat', '750', 'evet'])).calls,
    [['update', 1, 'Ayşe Yılmaz', '750', { phone: '05321234567', email: '' }]]);
  assert.deepEqual((await play('ayşe yılmaz aidatı ödendi', ['evet'])).calls, [['pay', 1, '2026-11', { amount: 500, isPaid: true }]]);
  assert.deepEqual((await play('ayşe yılmaz aidatı ödendi', ['hayır'])).calls, []);
});

test('oturum ekleme ve yoklama', async () => {
  const session = await play('yeni ders ekle', ['yarın', '19', 'salsa', 'salon a', 'can demir', 'evet']);
  assert.equal(session.calls[0][0], 'session');
  assert.equal(session.calls[0][1].time, '19:00');
  assert.deepEqual((await play('yoklama al', ['geldi', 'gelmedi'])).calls, [['attendance', 7, 1, true], ['attendance', 7, 2, false]]);
});
