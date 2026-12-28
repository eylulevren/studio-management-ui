import assert from 'node:assert/strict';
import test from 'node:test';
import { findPage, isAddMemberCommand, parseAmount, parseEmail, parseName, parsePhone } from '../src/utils/voice.js';
import { addMemberByVoice } from '../src/utils/memberDialog.js';
import { pickVoice } from '../src/utils/speech.js';

test('menüdeki her başlık sesle bulunur', () => {
  for (const [text, page] of [['Genel Bakış', 'home'], ['ana sayfaya git', 'home'], ['ders programını aç', 'sessions'], ['haftalık takvim', 'week'],
    ['haftalık ders programı', 'week'], ['üyeleri listele', 'members'], ['mevcut üyeleri göster', 'members'], ['ders kayıtlarını aç', 'registrations'],
    ['aidatlar', 'dues'], ['raporları göster', 'reports'], ['salonlar', 'rooms'], ['eğitmenleri aç', 'trainers'], ['Ders Türleri', 'lessons']])
    assert.equal(findPage(text)?.page, page, text);
  for (const text of ['merhaba', 'üyelik', 'yeni ders ekle', '', undefined]) assert.equal(findPage(text), null, String(text));
});

test('üye ekleme komutu ve söylenen bilgiler çevrilir', () => {
  assert.equal(isAddMemberCommand('Yeni üye eklemek istiyorum'), true);
  assert.equal(isAddMemberCommand('üyeleri listele'), false);
  assert.equal(parseName('ayşe yılmaz.'), 'Ayşe Yılmaz');
  assert.equal(parsePhone('0532 123 45 67'), '05321234567');
  assert.equal(parsePhone('123'), '');
  assert.equal(parsePhone('532 123 45 67'), '');
  assert.equal(parseEmail('ayşe nokta yılmaz et gmail nokta com'), 'ayse.yilmaz@gmail.com');
  assert.equal(parseEmail('bilmiyorum'), '');
  for (const [text, value] of [['1500 lira', '1500'], ['1.500 TL', '1500'], ['2 bin', '2000'], ['bin 500', '1500'], ['ücretsiz', '0'], ['bilmem', '']])
    assert.equal(parseAmount(text), value, text);
});

async function converse(answers) {
  const filled = {}; let saved = false;
  const result = await addMemberByVoice({
    ask: async () => [answers.shift() ?? ''],
    fill: (field, value) => { filled[field] = value; return true; },
    submit: () => { saved = true; return 'ok'; },
  });
  return { filled, saved, result };
}

test('konuşma alanları doldurur ve yalnızca "evet" denince kaydeder', async () => {
  const yes = await converse(['ali veli', 'geç', 'anlamsız', 'geç', '750 lira', 'evet']);
  assert.deepEqual(yes.filled, { name: 'Ali Veli', phone: '', email: '', monthlyFee: '750' });
  assert.equal(yes.saved, true);
  assert.equal((await converse(['ali veli', 'geç', 'geç', 'geç', 'hayır'])).saved, false);
  assert.equal((await converse(['ali veli', 'iptal'])).saved, false);
  assert.equal((await converse([])).saved, false);
});

test('en doğal Türkçe ses seçilir; kişisel cümlede cihaz dışına çıkılmaz', () => {
  const voice = (name, localService, lang = 'tr-TR') => ({ name, voiceURI: name, lang, localService });
  const basic = voice('Yelda', true);
  const better = voice('Yelda (Enhanced)', true);
  const google = voice('Google Türkçe', false);
  assert.equal(pickVoice([voice('Samantha', true, 'en-US'), basic, google]), google);
  assert.equal(pickVoice([basic, google, better]), better);
  assert.equal(pickVoice([google, basic], true), basic);
  assert.equal(pickVoice([]), null);
});
