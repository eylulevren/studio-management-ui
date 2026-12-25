// [Armanio] Sesle üye arama, düzenleme, silme, aidat ödemesi, oturum ekleme ve yoklama.
// Kayıt değiştiren her işlem önce sorulur; "evet" duyulmadan istek gönderilmez.
// io: ask(soru) → duyulan seçenekler, api → servisler, show(adres), check() → iptalde durur, changed() → sayfayı tazele.
import { addDays, dateLabel, hasStarted, money, periodLabel, studioDate } from '../api.js';
import { listenFor } from './memberDialog.js';
import { isNo, isSkip, isYes, parseAmount, parseEmail, parseName, parsePhone } from './voice.js';

// "Yılmaz'ın" → "Yılmaz"
const wordsOf = (text) => (text || '').toLocaleLowerCase('tr-TR').replace(/['’]\p{L}+/gu, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const has = (words, list) => words.some((word) => list.includes(word));

const memberWords = ['üye', 'üyeyi', 'üyenin', 'üyeyle', 'üyeler', 'üyelerde', 'üyesi', 'üyesini', 'üyemizi', 'üyemizin'];
const deleteWords = ['sil', 'silin', 'silmek', 'silelim'];
const editWords = ['düzenle', 'düzenlemek', 'güncelle', 'güncellemek', 'değiştir', 'değiştirmek'];
const searchWords = ['ara', 'arayın', 'aramak', 'arat', 'bul', 'bulun'];
const paidWords = ['ödendi', 'ödedi', 'ödeme', 'ödemesi', 'öde', 'ödet'];
const lessonWords = ['ders', 'dersi', 'oturum', 'oturumu', 'seans'];
const addWords = ['ekle', 'eklemek', 'ekleyin', 'ekleyelim', 'planla', 'planlamak', 'yeni', 'oluştur'];
// Cümleden ad ayıklanırken atılan sözcükler.
const fillers = new Set([...memberWords, ...deleteWords, ...editWords, ...searchWords, ...paidWords,
  'aidat', 'aidatı', 'aidatını', 'adlı', 'isimli', 'istiyorum', 'bir', 'lütfen', 'yap', 'olarak', 'işaretle', 'bilgisi', 'bilgilerini', 'için']);

const nameIn = (text) => wordsOf(text).filter((word) => !fillers.has(word)).join(' ');

export function findAction(text) {
  const words = wordsOf(text);
  const member = has(words, memberWords);
  let type = null;
  if (has(words, ['yoklama', 'yoklamayı'])) type = 'attendance';
  else if (has(words, ['aidat', 'aidatı', 'aidatını']) && has(words, paidWords)) type = 'pay';
  else if (member && has(words, deleteWords)) type = 'delete-member';
  else if (member && has(words, editWords)) type = 'edit-member';
  // Arama yalnızca üyeler içindir; "ders ara" bir üye adı sanılmaz.
  else if (has(words, searchWords) && !has(words, [...lessonWords, 'salon', 'eğitmen', 'aidat', 'rapor'])) type = 'search-member';
  else if (has(words, lessonWords) && has(words, addWords) && !has(words, ['tür', 'türü', 'türleri', 'kayıt', 'kaydı'])) type = 'add-session';
  return type ? { type, name: nameIn(text) } : null;
}

// Addaki her sözcük (belirtme ekiyle de) üyenin adında geçmelidir; tam ad eşleşmesi önceliklidir.
export function matchMembers(members, spoken) {
  const said = wordsOf(spoken);
  if (!said.length) return [];
  const same = (word, part) => word === part || (word.startsWith(part) && /^(y?[ıiuü]|n?[ıiuü]n)$/.test(word.slice(part.length)));
  const found = members.filter((member) => said.every((word) => wordsOf(member.name).some((part) => same(word, part))));
  const exact = found.filter((member) => wordsOf(member.name).join(' ') === said.join(' '));
  return exact.length ? exact : found;
}

const months = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'];
const weekdays = ['pazar', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi'];

export function parseDate(text, today = studioDate()) {
  const words = wordsOf(text);
  if (words.includes('bugün')) return today;
  if (words.includes('yarın')) return addDays(today, 1);
  const month = months.findIndex((name) => words.includes(name));
  if (month >= 0) {
    const day = Number(words.find((word) => /^\d{1,2}$/.test(word)));
    const build = (year) => {
      const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      // 31 Şubat gibi olmayan günler reddedilir.
      return day >= 1 && !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().startsWith(date) ? date : '';
    };
    const year = Number(words.find((word) => /^20\d\d$/.test(word))) || Number(today.slice(0, 4));
    const date = build(year);
    return date && date < today && !words.includes(String(year)) ? build(year + 1) : date;
  }
  const weekday = weekdays.findIndex((name) => words.includes(name));
  if (weekday < 0) return '';
  return addDays(today, (weekday - new Date(`${today}T12:00:00Z`).getUTCDay() + 7) % 7);
}

export function parseTime(text) {
  const lower = (text || '').toLocaleLowerCase('tr-TR');
  const match = lower.match(/(\d{1,2})(?:[:.]| )?(\d{2})?/);
  if (!match) return '';
  let hour = Number(match[1]);
  const minute = lower.includes('buçuk') ? 30 : Number(match[2] || 0);
  if (/akşam|öğleden sonra|gece/.test(lower) && hour < 12) hour += 12;
  return hour < 24 && minute < 60 ? `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}` : '';
}

export function matchOption(options, text) {
  const said = wordsOf(text);
  const found = options.filter((option) => {
    const name = wordsOf(option.name);
    return name.every((part) => said.includes(part)) || (said.length > 0 && said.every((word) => name.includes(word)));
  });
  return found.length === 1 ? found[0] : undefined;
}

const notDone = 'İşlem yapılmadı.';

async function question(io, text, read) {
  const answer = await listenFor(text, io.ask, read, true);
  return answer ? answer.result : null;
}

const confirm = async (io, text) => (await question(io, text,
  (said) => (isNo(said) ? false : isYes(said) ? true : undefined))) === true;

async function findMember(io, spoken) {
  const members = await io.api.getMembers();
  let found = matchMembers(members, spoken);
  if (!found.length) {
    found = await question(io, 'Hangi üye? Adını ve soyadını söyleyin.', (said) => {
      const list = matchMembers(members, nameIn(said));
      return list.length ? list : undefined;
    });
  }
  if (!found || found.length === 1) return found?.[0];
  const list = found.slice(0, 5).map((m) => `${m.id} numara ${m.name}`).join(', ');
  return question(io, `Birden fazla üye var: ${list}. Üye numarasını söyleyin.`,
    (said) => found.find((m) => wordsOf(said).includes(String(m.id))));
}

const actions = {
  async 'search-member'(io, { name }) {
    const term = name || await question(io, 'Kimi arayalım?', (said) => nameIn(said) || undefined);
    if (!term) return notDone;
    io.show(`members?q=${encodeURIComponent(term)}`);
    return `“${term}” araması gösteriliyor.`;
  },

  async 'delete-member'(io, { name }) {
    const member = await findMember(io, name);
    if (!member) return notDone;
    io.show(`members?q=${encodeURIComponent(member.name)}`);
    // Silme geri alınamaz: yalnızca "evet" ile birlikte "sil" denirse yapılır.
    const sure = await question(io, `${member.name}, üye numarası ${member.id}, ders kayıtları ve aidatlarıyla kalıcı olarak silinecek. Onaylıyorsanız “evet sil” deyin.`,
      (said) => (isNo(said) || wordsOf(said).includes('iptal') ? false : has(wordsOf(said), ['evet']) && has(wordsOf(said), deleteWords) ? true : undefined));
    if (!sure) return 'Üye silinmedi.';
    io.check();
    await io.api.deleteMember(member.id);
    io.changed();
    return `${member.name} silindi.`;
  },

  async 'edit-member'(io, { name }) {
    const member = await findMember(io, name);
    if (!member) return notDone;
    io.show(`members?q=${encodeURIComponent(member.name)}`);
    const fields = [
      { key: 'phone', words: ['telefon', 'numara', 'numarası', 'telefonu'], label: 'telefon', parse: parsePhone },
      { key: 'email', words: ['posta', 'mail', 'email', 'epostası'], label: 'e-posta', parse: parseEmail },
      { key: 'monthlyFee', words: ['aidat', 'aidatı', 'ücret', 'ücreti'], label: 'aylık aidat', parse: parseAmount },
      { key: 'name', words: ['ad', 'adı', 'isim', 'ismi', 'soyad', 'soyadı'], label: 'ad soyad', parse: parseName },
    ];
    const field = await question(io, `${member.name} için neyi değiştirelim: ad, telefon, e-posta yoksa aidat?`,
      (said) => fields.find((item) => has(wordsOf(said), item.words)));
    if (!field) return notDone;
    const value = await question(io, `Yeni ${field.label} nedir?`, (said) => field.parse(said) || undefined);
    if (value === null || !await confirm(io, `${member.name}, yeni ${field.label}: ${value}. Kaydedeyim mi?`)) return 'Değişiklik yapılmadı.';
    const next = { name: member.name, monthlyFee: member.monthlyFee ?? 0, phone: member.phone ?? '', email: member.email ?? '', [field.key]: value };
    io.check();
    await io.api.updateMember(member.id, next.name, next.monthlyFee, { phone: next.phone, email: next.email });
    io.changed();
    return `${next.name} güncellendi.`;
  },

  async pay(io, { name }) {
    const member = await findMember(io, name);
    if (!member) return notDone;
    io.show(`dues/${member.id}`);
    const unpaid = (await io.api.getDues({ memberId: member.id }))
      .filter((due) => !due.isPaid && due.amount > 0).sort((a, b) => a.period.localeCompare(b.period));
    if (!unpaid.length) return `${member.name} için ödenmemiş aidat yok.`;
    // Birden fazla borç varsa en eski dönemden başlanır.
    const due = unpaid[0];
    if (!await confirm(io, `${member.name}, ${periodLabel(due.period)} aidatı ${money(due.amount)}, bugün ödendi olarak işaretlensin mi?`)) return 'Aidat değiştirilmedi.';
    io.check();
    await io.api.updateDue(member.id, due.period, { amount: due.amount, isPaid: true });
    io.changed();
    return `${periodLabel(due.period)} aidatı ödendi olarak kaydedildi.${unpaid.length > 1 ? ` ${unpaid.length - 1} ödenmemiş aidat daha var.` : ''}`;
  },

  async 'add-session'(io) {
    io.show('sessions');
    const [lessons, rooms, trainers] = await Promise.all([io.api.getLessonTypes(), io.api.getRooms(), io.api.getTrainers()]);
    if (!lessons.length || !rooms.length || !trainers.length) return 'Önce ders türü, salon ve eğitmen kaydı gerekiyor.';
    const date = await question(io, 'Ders hangi gün? Örneğin yarın, cuma ya da 30 Aralık.', (said) => parseDate(said) || undefined);
    if (!date) return notDone;
    const time = await question(io, 'Saat kaçta?', (said) => parseTime(said) || undefined);
    if (!time) return notDone;
    const pick = (label, options) => question(io, `${label} hangisi? ${options.map((o) => o.name).join(', ')}.`, (said) => matchOption(options, said));
    const lesson = await pick('Ders türü', lessons);
    if (!lesson) return notDone;
    const room = await pick('Salon', rooms);
    if (!room) return notDone;
    const trainer = await pick('Eğitmen', trainers);
    if (!trainer) return notDone;
    if (!await confirm(io, `${dateLabel(date)} saat ${time}, ${lesson.name}, ${room.name}, eğitmen ${trainer.name}. Oturum eklensin mi?`)) return 'Oturum eklenmedi.';
    io.check();
    await io.api.createSession({ date, time, lessonTypeId: lesson.id, roomId: room.id, trainerId: trainer.id });
    io.changed();
    return 'Oturum eklendi.';
  },

  async attendance(io) {
    const sessions = await io.api.getTodaySessions();
    if (!sessions.length) return 'Bugün ders yok; yoklama alınacak oturum bulunamadı.';
    let session = sessions.length === 1 ? sessions[0] : null;
    if (!session) {
      const list = sessions.map((s) => `${s.time.replace('.', ':')} ${s.lesson}`).join(', ');
      session = await question(io, `Hangi ders? ${list}.`, (said) => {
        const time = parseTime(said);
        const found = sessions.filter((s) => (time ? s.time.replace('.', ':') === time : wordsOf(s.lesson).every((w) => wordsOf(said).includes(w))));
        return found.length === 1 ? found[0] : undefined;
      });
    }
    if (!session) return notDone;
    io.show(`attendance/${session.id}`);
    if (!hasStarted(session.date, session.time)) return 'Bu ders henüz başlamadı; yoklama ders başlayınca alınabilir.';
    const { members } = await io.api.getAttendance(session.id);
    if (!members.length) return 'Bu oturuma kayıtlı üye yok.';
    let marked = 0;
    for (const member of members) {
      const answer = await listenFor(`${member.memberName} geldi mi?`, io.ask, (said) => {
        const words = wordsOf(said);
        if (has(words, ['gelmedi', 'yok', 'hayır'])) return false;
        if (has(words, ['geldi', 'evet', 'burada', 'var'])) return true;
        return isSkip(said) ? 'skip' : undefined;
      }, true);
      if (!answer) return `Yoklama durduruldu. ${marked} üye işaretlendi.`;
      if (answer.result === 'skip') continue;
      io.check();
      await io.api.updateAttendance(session.id, member.memberId, answer.result);
      marked += 1;
      io.changed();
    }
    return `Yoklama tamamlandı. ${marked} üye işaretlendi.`;
  },
};

export async function runAction(action, io) {
  try {
    return await actions[action.type](io, action);
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    return `İşlem tamamlanamadı: ${error.message}`;
  }
}
