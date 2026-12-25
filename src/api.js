// Servislerin ortak istek adresini, JSON yanıtını ve hata mesajlarını yönetir.
export const API_URL = (import.meta.env?.VITE_API_URL || 'http://localhost:5050').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status = 0, details = []) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

// [Armanio] Giriş anahtarı yalnızca açık sekmede saklanır; sekme kapanınca yeniden giriş istenir.
const TOKEN_KEY = 'armanio-token';
export const getToken = () => globalThis.sessionStorage?.getItem(TOKEN_KEY) || '';
export const setToken = (token) => token ? globalThis.sessionStorage?.setItem(TOKEN_KEY, token) : globalThis.sessionStorage?.removeItem(TOKEN_KEY);

export async function request(path, { method = 'GET', body, signal } = {}) {
  let response;
  const token = getToken();
  try {
    // API'nin ana adresini servisten gelen yolla birleştirip isteği göndeririz.
    response = await fetch(`${API_URL}${path}`, {
      method,
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(15000)]) : AbortSignal.timeout(15000),
      headers: {
        Accept: 'application/json',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(method === 'GET'
      ? 'API’ye ulaşılamadı. API kapalı olabilir; bağlantıyı ve CORS ayarını kontrol edin.'
      : 'API yanıtı alınamadı. İşlem kaydedilmiş olabilir; yeniden göndermeden önce listeyi yenileyerek kontrol edin.');
  }
  // [Armanio] Silme işlemleri 204 No Content döndürür; gövde olmadığı için null döneriz.
  if (response.status === 204) return null;
  // API'nin JSON yanıtını JavaScript'te kullanabileceğimiz veriye dönüştürürüz.
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    // Oturum yok veya süresi dolmuşsa uygulama giriş ekranını açar.
    if (response.status === 401 && !path.startsWith('/api/auth/')) {
      setToken('');
      globalThis.window?.dispatchEvent(new Event('auth-required'));
    }
    const details = data?.errors ? Object.values(data.errors).flat() : [];
    throw new ApiError(data?.detail || data?.title || ({ 404: 'Kayıt veya endpoint bulunamadı.', 409: 'İşlem mevcut kayıtlarla çakışıyor.', 503: 'Veritabanına şu anda erişilemiyor.' }[response.status]) || 'API isteği tamamlanamadı.', response.status, details);
  }
  if (data === null) throw new ApiError('API beklenen JSON yanıtını döndürmedi.', response.status);
  return data;
}

// Bugünün tarihi, tarayıcının konumundan bağımsız olarak İstanbul saatine göre hesaplanır.
export function studioDate() {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const value = (key) => parts.find((part) => part.type === key).value;
  return `${value('year')}-${value('month')}-${value('day')}`;
}

// [Armanio] Ders başladı mı? Tarih ve saat (17.00 veya 17:00) İstanbul saatine göre karşılaştırılır.
export function hasStarted(date, time, now = new Date()) {
  return new Date(`${date}T${time.replace('.', ':')}:00+03:00`) <= now;
}

// [Armanio] Her ders 1 saat sürer: henüz başlamadı → 'upcoming', sürüyor → 'live', bitti → 'done'.
export function lessonState(date, time, now = new Date()) {
  if (!hasStarted(date, time, now)) return 'upcoming';
  return hasStarted(date, time, new Date(now.getTime() - 3600000)) ? 'done' : 'live';
}

// [Armanio] Ders Programı görünümü: 'upcoming' bitmemiş dersler (yakından uzağa),
// 'past' bitmiş dersler (yeniden eskiye), 'all' tümü. Liste API'den tarih ve saat sıralı gelir.
export function scheduleView(sessions, scope, now = new Date()) {
  if (scope === 'all') return sessions;
  const done = (session) => lessonState(session.date, session.time, now) === 'done';
  return scope === 'past' ? sessions.filter(done).reverse() : sessions.filter((session) => !done(session));
}

export const money = (value) => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(value);
export const shortDate = (date) => new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', timeZone: 'Europe/Istanbul' }).format(new Date(`${date}T12:00:00+03:00`));
export const weekdayLabel = (date) => new Intl.DateTimeFormat('tr-TR', { weekday: 'long', timeZone: 'Europe/Istanbul' }).format(new Date(`${date}T12:00:00+03:00`));
export const periodLabel = (period) => new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' }).format(new Date(`${period}-15T12:00:00+03:00`));
// [Armanio] Tarihe gün ekler; saat dilimi kaymasın diye öğlen saatiyle hesaplanır.
export function addDays(date, days) {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}
// [Armanio] Ay ekler ve o ayın ilk gününü döndürür (2026-12-22, 1 → 2027-01-01).
export function addMonths(date, months) {
  const value = new Date(`${date.slice(0, 7)}-01T12:00:00Z`);
  value.setUTCMonth(value.getUTCMonth() + months);
  return value.toISOString().slice(0, 10);
}
// Ortalama gibi sayılar Türkçe yazılır: 1,5
export const decimal = (value) => new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 }).format(value);
export const dateLabel = (date) => new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'Europe/Istanbul' }).format(new Date(`${date}T12:00:00+03:00`));
