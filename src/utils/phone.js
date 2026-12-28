// [Armanio] Telefon kuralı API'deki InputRules.Phone ile aynıdır:
// yurt içi numara 0 ile başlayan 11 rakam (0532 000 00 00); başında + varsa 10-13 rakam (+90 532 000 00 00).
const maxDigits = (value) => (value.trimStart().startsWith('+') ? 13 : 11);

// Yazarken harfleri ve sınırdan fazla rakamı kabul etmez.
export function formatPhone(value) {
  const limit = maxDigits(value);
  let digits = 0;
  let result = '';
  for (const char of value) {
    if (/[0-9]/.test(char)) {
      if (digits === limit) continue;
      digits += 1;
    } else if (!/[ ()-]/.test(char) && !(char === '+' && !result.trim())) continue;
    result += char;
  }
  return result;
}

// Geçerliyse (veya boşsa) boş metin, değilse kullanıcıya gösterilecek nedeni döndürür.
export function phoneError(value) {
  const text = value.trim();
  if (!text) return '';
  const count = text.replace(/\D/g, '').length;
  const digits = text.replace(/\D/g, '');
  const length = text.startsWith('+') ? count >= 10 && count <= 13 : count === 11 && digits.startsWith('0');
  return length && /^\+?[0-9 ()-]+$/.test(text) ? '' : 'Telefon 0 ile başlayan 11 rakam olmalıdır; örnek: 0532 000 00 00.';
}
