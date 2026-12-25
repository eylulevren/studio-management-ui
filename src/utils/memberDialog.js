// [Armanio] Sesle üye ekleme konuşması: bilgileri sırayla sorar, forma yazar, onay alınca kaydeder.
// ask(soru) duyulan seçenekleri, fill(alan, değer) formun açık olup olmadığını döndürür.
import { isCancel, isNo, isSkip, isYes, parseAmount, parseEmail, parseName, parsePhone } from './voice.js';

const questions = [
  { field: 'name', ask: 'Üyenin adı ve soyadı nedir?', parse: parseName, required: true },
  { field: 'phone', ask: 'Telefon numarası nedir? İstemiyorsanız geç deyin.', parse: parsePhone },
  { field: 'email', ask: 'E-posta adresi nedir? İstemiyorsanız geç deyin.', parse: parseEmail },
  { field: 'monthlyFee', ask: 'Aylık aidat kaç lira? İstemiyorsanız geç deyin.', parse: parseAmount },
];

const stopped = 'Sesli ekleme durduruldu. Forma elle devam edebilirsiniz.';

// Üç denemede anlaşılamazsa veya "iptal" denirse null döner.
export async function listenFor(question, ask, read, personal = false) {
  let prompt = question;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const heard = await ask(prompt, personal);
    if (heard.some(isCancel)) return null;
    for (const text of heard) {
      const result = read(text);
      if (result !== undefined) return { result };
    }
    prompt = `Anlayamadım. ${question}`;
  }
  return null;
}

export async function addMemberByVoice({ ask, fill, submit }) {
  const summary = [];
  for (const { field, ask: question, parse, required } of questions) {
    const answer = await listenFor(question, ask, (text) => {
      if (!required && isSkip(text)) return '';
      return parse(text) || undefined;
    });
    if (!answer || !fill(field, answer.result)) return stopped;
    if (answer.result) summary.push(answer.result + (field === 'monthlyFee' ? ' lira aidat' : ''));
  }
  const confirm = await listenFor(`${summary.join(', ')}. Kaydedeyim mi?`, ask,
    (text) => (isNo(text) ? false : isYes(text) ? true : undefined), true);
  if (!confirm?.result) return 'Kaydedilmedi. Formu kontrol edip elle kaydedebilirsiniz.';
  return submit();
}
