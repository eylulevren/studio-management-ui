// [Armanio] Sesli komut metnini tanır. Tarayıcıya bağlı olmadığı için ayrı test edilir.
const wordsOf = (text) => (text || '').toLocaleLowerCase('tr-TR').split(/[^\p{L}]+/u).filter(Boolean);
const has = (text, list) => wordsOf(text).some((word) => list.includes(word));

// Menüdeki başlıklar. Sıra önemlidir: "haftalık ders programı" takvimi, "ders kayıtları" kayıtları açar.
const pages = [
  ['home', 'Genel Bakış', /genel bakış|ana ?sayfa/],
  ['week', 'Haftalık Takvim', /haftalık|takvim/],
  ['registrations', 'Ders Kayıtları', /ders kay(ı|d[ıi])|kayıtlar/],
  ['lessons', 'Ders Türleri', /ders (tür|çeşit)/],
  ['sessions', 'Ders Programı', /program/],
  ['dues', 'Aidatlar', /aidat/],
  ['reports', 'Raporlar', /rapor/],
  ['rooms', 'Salonlar', /salon/],
  ['trainers', 'Eğitmenler', /eğitmen|öğretmen|hoca/],
  ['members', 'Üyeler', /üye(ler| |$)/],
];

// "Aidatları aç", "raporlar" veya "üyeleri listele" gibi cümlelerde açılacak sayfayı döndürür.
export function findPage(text) {
  const sentence = ` ${wordsOf(text).join(' ')}`;
  // Kalıp yalnızca kelime başında aranır.
  const found = pages.find(([, , pattern]) => new RegExp(` (?:${pattern.source})`).test(sentence));
  return found ? { page: found[0], label: found[1] } : null;
}

// "Yeni üye eklemek istiyorum", "üye ekle" gibi cümlelerde true döner.
export function isAddMemberCommand(text) {
  return has(text, ['üye', 'üyeyi']) && has(text, ['yeni', 'ekle', 'ekleyin', 'eklemek', 'ekleyelim', 'ekleyeceğim']);
}

export const isCancel = (text) => has(text, ['iptal', 'vazgeç', 'vazgeçtim']);
export const isSkip = (text) => has(text, ['geç', 'atla', 'boş', 'yok', 'istemiyorum']);
export const isNo = (text) => has(text, ['hayır', 'kaydetme']);
export const isYes = (text) => !isNo(text) && has(text, ['evet', 'kaydet', 'tamam', 'olur']);

// Aşağıdaki çeviriciler anlaşılamayan metin için boş metin döndürür.
export function parseName(text) {
  const words = (text || '').replace(/[^\p{L}' -]/gu, ' ').split(/\s+/).filter(Boolean);
  const name = words.map((w) => w[0].toLocaleUpperCase('tr-TR') + w.slice(1).toLocaleLowerCase('tr-TR')).join(' ');
  return name.length >= 2 && name.length <= 100 ? name : '';
}

export function parsePhone(text) {
  const spoken = (text || '').toLocaleLowerCase('tr-TR').replace(/sıfır/g, '0').replace(/artı/g, '+');
  const digits = spoken.replace(/\D/g, '');
  const plus = spoken.trim().startsWith('+');
  const valid = plus ? digits.length >= 10 && digits.length <= 13 : digits.length === 11 && digits.startsWith('0');
  return valid ? `${plus ? '+' : ''}${digits}` : '';
}

export function parseEmail(text) {
  const email = (text || '').toLocaleLowerCase('tr-TR')
    .replace(/(^|\s)(et|at)(\s|$)/g, '@').replace(/kuyruklu a/g, '@')
    .replace(/nokta/g, '.').replace(/alt ?çizgi/g, '_').replace(/tire/g, '-')
    .replace(/\s+/g, '').replace(/\.$/, '')
    .replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[c]);
  return /^[a-z0-9._+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(email) ? email : '';
}

export function parseAmount(text) {
  if (has(text, ['sıfır', 'ücretsiz'])) return '0';
  // "1.500,50 lira" → 1500.50 · "bin" tek başına ya da "2 bin" biçiminde gelebilir.
  const spoken = (text || '').toLocaleLowerCase('tr-TR').replace(/\.(?=\d{3}\b)/g, '').replace(/,/g, '.');
  const thousands = spoken.match(/^\s*(\d*)\s*bin(?:\s+(\d{1,3}))?(?:\s*(?:lira|tl))?[\s.]*$/);
  const found = spoken.match(/\d+(\.\d{1,2})?/g);
  const value = thousands ? Number(thousands[1] || 1) * 1000 + Number(thousands[2] || 0) : found?.length === 1 ? Number(found[0]) : NaN;
  return value >= 0 && value <= 1000000 ? String(value) : '';
}
