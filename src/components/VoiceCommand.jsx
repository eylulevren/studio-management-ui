// [Armanio] Mikrofon düğmesi: menü başlığı söylenince o sayfayı açar, "yeni üye eklemek istiyorum"
// ekleme formunu açıp bilgileri sesle sorar. Diğer işlemler utils/voiceActions.js içindedir. Tarayıcının yerleşik özellikleri kullanılır (ücretsiz).
import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { findPage, isAddMemberCommand } from '../utils/voice.js';
import { addMemberByVoice } from '../utils/memberDialog.js';
import { findAction, runAction } from '../utils/voiceActions.js';
import * as studio from '../services/voice.service.js';
import { listen, recognitionClass, speak } from '../utils/speech.js';
import { toast } from '../utils/toast.js';

const memberForm = () => document.querySelector('[data-voice="new-member"] form');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function showPage({ page, label }) {
  // Adres değişince sayfa açılır; eski arama ve sayfa numarası da sıfırlanır.
  window.location.hash = page;
  toast(`${label} açıldı.`);
}

async function openMemberForm() {
  if (window.location.hash.startsWith('#members')) window.dispatchEvent(new Event('voice-new-member'));
  else window.location.hash = 'members/new';
  for (let i = 0; i < 40 && !memberForm(); i += 1) await wait(50);
  window.scrollTo({ top: 0, behavior: 'smooth' });
  return memberForm();
}

// React'in değişikliği görmesi için değer tarayıcının kendi yazıcısıyla atanır ve "input" olayı gönderilir.
function typeInto(form, name, value) {
  const input = form.querySelector(`[name="${name}"]`);
  Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

// Formdaki "Üyeyi ekle" ile aynı yoldan kaydeder; form kapanırsa kayıt başarılıdır.
async function submitForm(form) {
  if (!form.isConnected) return 'Form kapandığı için kaydedilmedi.';
  form.requestSubmit();
  for (let i = 0; i < 160; i += 1) {
    await wait(100);
    if (!form.isConnected) return 'Üye kaydedildi.';
    if (form.querySelector('.feedback.error')) return 'Kaydedilemedi. Formdaki uyarıyı kontrol edin.';
  }
  return 'Sonuç alınamadı. Üye listesini kontrol edin.';
}

export default function VoiceCommand() {
  const [status, setStatus] = useState('');
  const controller = useRef(null);
  useEffect(() => () => controller.current?.abort(), []);

  async function run(signal) {
    setStatus('Dinliyorum…');
    const heard = await listen(signal);
    if (signal.aborted) return;
    // İptal edildiğinde konuşma burada kesilir; sonraki adımlar çalışmaz.
    const check = () => { if (signal.aborted) throw new DOMException('İptal', 'AbortError'); };
    const ask = async (question, personal) => {
      check(); setStatus(question);
      await speak(question, signal, personal);
      check();
      const answer = await listen(signal);
      check();
      return answer;
    };
    // İşlemler önce aranır; yoksa "üyeyi sil" cümlesi yalnızca üye listesini açardı.
    const action = heard.some(isAddMemberCommand) ? { type: 'add-member' } : heard.map(findAction).find(Boolean);
    if (!action) {
      const target = heard.map(findPage).find(Boolean);
      if (target) showPage(target);
      else toast.error(`${heard[0] ? `“${heard[0]}” anlaşılamadı.` : 'Ses duyulmadı.'} Ör. “Aidatlar”, “Yeni üye ekle”, “Yoklama al” deyin.`);
      return;
    }
    let result;
    if (action.type === 'add-member') {
      const form = await openMemberForm();
      if (!form) { toast.error('Üye formu açılamadı.'); return; }
      result = await addMemberByVoice({
        ask,
        fill: (name, value) => {
          if (!form.isConnected) return false;
          typeInto(form, name, value);
          return true;
        },
        submit: () => { setStatus('Kaydediliyor…'); return submitForm(form); },
      });
    } else {
      result = await runAction(action, {
        ask,
        api: studio,
        show: (hash) => { window.location.hash = hash; },
        // Onay beklenirken "Durdur"a basıldıysa kayıt değiştirilmez.
        check,
        changed: () => window.dispatchEvent(new Event('voice-changed')),
      });
    }
    // Sonuç önce konuşma balonunda söylenir, sonra bildirim olarak kalır; ikisi üst üste binmez.
    setStatus(result);
    await speak(result, signal);
    toast(result);
  }

  async function toggle() {
    if (controller.current) { controller.current.abort(); return; }
    if (!recognitionClass()) {
      toast.error('Bu tarayıcı sesli komutu desteklemiyor. Chrome veya Safari kullanın.');
      return;
    }
    // Safari konuşmaya yalnızca tıklama sırasında izin açar; boş bir cümleyle açılır.
    window.speechSynthesis?.getVoices();
    if (window.speechSynthesis) window.speechSynthesis.speak(new window.SpeechSynthesisUtterance(''));
    const current = new AbortController();
    controller.current = current;
    try { await run(current.signal); }
    catch (error) { if (error.name !== 'AbortError') toast.error(error.message); }
    finally { controller.current = null; setStatus(''); }
  }

  return <div className="voice-dock">
    <p className="voice-status glass" role="status" hidden={!status}>{status}</p>
    <button type="button" className={`button voice-button ${status ? 'primary' : 'secondary'}`} onClick={toggle} aria-pressed={Boolean(status)}>
      <Icon name={status ? 'close' : 'mic'} size={18} />
      {status ? 'Durdur' : 'Sesli komut'}
    </button>
  </div>;
}
