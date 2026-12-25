// [Armanio] Dolu dersin bekleme listesi. Yer açılınca sıradaki üyeyi API kendiliğinden derse alır.
import { useCallback, useState } from 'react';
import { createWaitlistEntry, deleteWaitlistEntry, getWaitlist } from '../services/waitlist.service.js';
import useResource from '../hooks/useResource.js';
import { ErrorMessage, Resource } from './Feedback.jsx';
import Icon from './Icon.jsx';
import { toast } from '../utils/toast.js';

export default function Waitlist({ sessionId }) {
  const load = useCallback((options) => getWaitlist(sessionId, options), [sessionId]);
  const waitlist = useResource(load);
  const [memberId, setMemberId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const data = waitlist.data;

  async function run(action, message) {
    setBusy(true); setError(null);
    try { await action(); toast(message); setMemberId(''); waitlist.reload(); }
    catch (failure) { setError(failure); }
    finally { setBusy(false); }
  }
  function add(event) {
    event.preventDefault();
    if (!memberId) { setError({ status: 400, message: 'Sıraya yazmak için bir üye seçin.' }); return; }
    run(() => createWaitlistEntry(sessionId, memberId), 'Üye bekleme listesine yazıldı.');
  }

  // Liste boşsa ve derste yer varsa (veya veritabanında tablo yoksa) bölüm hiç gösterilmez.
  if (waitlist.error?.status === 404 || (data && (!data.enabled || (!data.full && !data.members.length)))) return null;

  return <section className="panel glass">
    <div className="panel-heading"><h2>Bekleme listesi</h2>
      {data?.capacity && <p className="schedule-count">{data.bookedCount} / {data.capacity} kişi</p>}</div>
    <Resource resource={waitlist}>{() => <>
      {data.members.length === 0
        ? <p className="feedback empty">Ders dolu. Sırada bekleyen yok.</p>
        : <ul className="attendance-list">{data.members.map((member) => <li key={member.memberId}>
          <span className="lesson-name">{member.position}. {member.memberName} <small>#{member.memberId}</small></span>
          <button type="button" className="text-button danger-text" disabled={busy}
            onClick={() => run(() => deleteWaitlistEntry(sessionId, member.memberId), 'Üye sıradan çıkarıldı.')}
            aria-label={`${member.memberName} adlı üyeyi sıradan çıkar`}><Icon name="trash" size={16} /> Sıradan çıkar</button>
        </li>)}</ul>}
      <div className="attendance-add">
        {data.candidates.length > 0 && <form className="inline-form" onSubmit={add} noValidate>
          <label className="field"><span>Sıraya üye yaz</span>
            <select value={memberId} disabled={busy} onChange={(e) => { setMemberId(e.target.value); setError(null); }}>
              <option value="">Üye seçin</option>
              {data.candidates.map((m) => <option key={m.id} value={m.id}>{m.name} · #{m.id}</option>)}
            </select></label>
          <button className="button primary" type="submit" disabled={busy}><Icon name="plus" size={17} /> Sıraya yaz</button>
        </form>}
        <ErrorMessage error={error} />
        <p className="muted">Bir katılım kaldırılınca veya salon kontenjanı artınca sıradaki ilk uygun üye derse alınır.</p>
      </div>
    </>}</Resource>
  </section>;
}
