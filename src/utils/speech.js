// [Armanio] Tarayıcının konuşma ve ses tanıma özellikleri. signal iptal edilince ikisi de durur.
export const recognitionClass = () => window.SpeechRecognition || window.webkitSpeechRecognition;

export const errorMessages = {
  'not-allowed': 'Mikrofon izni verilmedi. Tarayıcı ayarlarından mikrofona izin verin.',
  'service-not-allowed': 'Bu tarayıcıda ses tanıma kapalı.',
  'audio-capture': 'Mikrofon bulunamadı.',
  network: 'Ses tanıma için internet bağlantısı gerekiyor.',
};

// Yüklü Türkçe seslerden en doğal olanı seçer: indirilen gelişmiş sesler, sonra Edge/Chrome'un
// çevrim içi sesleri, en son cihazın temel sesi. Kişisel bilgi içeren cümlede (localOnly)
// metin dışarı gitmesin diye yalnızca cihazdaki sesler kullanılır.
export function pickVoice(voices, localOnly = false) {
  const score = (voice) => (/premium|enhanced|gelişmiş|üstün|siri/i.test(`${voice.name} ${voice.voiceURI}`) ? 4
    : /natural/i.test(voice.name) ? 3 : /google/i.test(voice.name) ? 2 : 1);
  return voices.filter((voice) => /^tr([-_]|$)/i.test(voice.lang) && (!localOnly || voice.localService))
    .sort((a, b) => score(b) - score(a))[0] || null;
}

// Soruyu seslendirir; bitmeden dinlemeye başlanmaz ki mikrofon sorunun kendisini duymasın.
export function speak(text, signal, localOnly = false) {
  return new Promise((resolve) => {
    const synth = window.speechSynthesis;
    if (!synth || signal.aborted) { resolve(); return; }
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = 'tr-TR';
    const voice = pickVoice(synth.getVoices(), localOnly);
    if (voice) utterance.voice = voice;
    const done = () => { clearTimeout(timer); signal.removeEventListener('abort', cancel); resolve(); };
    const cancel = () => { synth.cancel(); done(); };
    // Bazı tarayıcılar "bitti" olayını göndermez; süre dolunca yine devam edilir.
    const timer = setTimeout(done, 2000 + text.length * 100);
    utterance.onend = done;
    utterance.onerror = done;
    signal.addEventListener('abort', cancel);
    synth.cancel();
    synth.speak(utterance);
  });
}

// Bir cümle dinler; tanınan seçenekleri döndürür. Ses duyulmazsa boş liste döner.
export function listen(signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { resolve([]); return; }
    const session = new (recognitionClass())();
    session.lang = 'tr-TR';
    session.maxAlternatives = 3;
    let heard = [];
    const stop = () => session.abort();
    const done = () => signal.removeEventListener('abort', stop);
    session.onresult = (event) => { heard = Array.from(event.results[0], (alternative) => alternative.transcript); };
    session.onerror = (event) => {
      if (!errorMessages[event.error]) return;
      done();
      reject(new Error(errorMessages[event.error]));
    };
    session.onend = () => { done(); resolve(heard); };
    signal.addEventListener('abort', stop);
    session.start();
  });
}
