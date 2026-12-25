// [Armanio] Yoklama: oturuma kayıtlı üyeler için "geldi / gelmedi" işaretlenir.
// Adres: #attendance/3 → 3 numaralı oturum. Haftalık takvimde bir derse tıklayınca açılır.
import { useCallback, useState } from 'react';
import { dateLabel, hasStarted } from '../api.js';
import { createMemberSession } from '../services/member.service.js';
import { getSessionById } from '../services/session.service.js';
import { getAttendance, updateAttendance } from '../services/insight.service.js';
import useResource from '../hooks/useResource.js';
import { ErrorMessage, PageHeading, Resource } from '../components/Feedback.jsx';
import Icon from '../components/Icon.jsx';
import Waitlist from '../components/Waitlist.jsx';
import { toast } from '../utils/toast.js';

const states = [[true, 'Geldi', 'check'], [false, 'Gelmedi', 'close']];

// Derse gelen ama listede olmayan üye yoklamadan ayrılmadan eklenir. Yalnızca bu ders türüne kayıtlı üyeler çıkar.
function AddMember({ sessionId, candidates, onAdded }) {
  const [memberId, setMemberId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  async function add(event) {
    event.preventDefault();
    if (!memberId) { setError({ status: 400, message: 'Eklemek için bir üye seçin.' }); return; }
    setBusy(true); setError(null);
    try { await createMemberSession(memberId, sessionId); toast('Üye derse eklendi.'); onAdded(); }
    catch (failure) { setError(failure); setBusy(false); }
  }
  return <div className="attendance-add">
    {candidates.length > 0 && <form className="inline-form" onSubmit={add} noValidate>
      <label className="field"><span>Derse üye ekle</span>
        <select value={memberId} disabled={busy} onChange={(e) => { setMemberId(e.target.value); setError(null); }}>
          <option value="">Üye seçin</option>
          {candidates.map((m) => <option key={m.id} value={m.id}>{m.name} · #{m.id}</option>)}
        </select></label>
      <button className="button primary" type="submit" disabled={busy}><Icon name="plus" size={17} /> {busy ? 'Ekleniyor…' : 'Ekle'}</button>
    </form>}
    <ErrorMessage error={error} />
    <p className="muted">Aradığınız üye yoksa önce <a className="text-button" href="#registrations">Ders Kayıtları</a> ekranından bu ders türünü üyeye ekleyin.</p>
  </div>;
}

export default function AttendancePage({ sessionId }) {
  const loadSession = useCallback((options) => getSessionById(sessionId, options), [sessionId]);
  const loadAttendance = useCallback((options) => getAttendance(sessionId, options), [sessionId]);
  const session = useResource(loadSession);
  const attendance = useResource(loadAttendance);
  // Bu sayfada kaydedilen işaretler (üye numarası → değer) yüklenen listenin üzerine yazılır.
  const [saved, setSaved] = useState({});
  const [busy, setBusy] = useState([]);
  const [error, setError] = useState(null);
  const rows = attendance.data?.members.map((m) => (m.memberId in saved ? { ...m, attended: saved[m.memberId] } : m));
  const future = session.data && !hasStarted(session.data.date, session.data.time);

  async function mark(member, attended) {
    const value = member.attended === attended ? null : attended; // aynı düğmeye tekrar basmak temizler
    setBusy((ids) => [...ids, member.memberId]); setError(null);
    try {
      await updateAttendance(sessionId, member.memberId, value);
      // Yalnızca bu üyenin satırı değişir: art arda işaretlemede geç gelen yanıt diğer üyelerin işaretini geri almaz.
      setSaved((marks) => ({ ...marks, [member.memberId]: value }));
      toast(`${member.memberName}: ${value === null ? 'yoklama temizlendi' : value ? 'geldi' : 'gelmedi'}.`);
    } catch (failure) { setError(failure); }
    finally { setBusy((ids) => ids.filter((id) => id !== member.memberId)); }
  }

  const present = rows?.filter((r) => r.attended === true).length ?? 0;
  const absent = rows?.filter((r) => r.attended === false).length ?? 0;

  return <>
    <PageHeading title="Yoklama" description="Derse kayıtlı üyelerin katılımını işaretleyin. Aynı düğmeye tekrar basmak işareti kaldırır.">
      <a className="button secondary" href="#week"><Icon name="chevronLeft" size={17} /> Haftalık takvim</a>
    </PageHeading>
    <Resource resource={session}>{(s) => <section className="panel glass attendance-head">
      <div>
        <p className="kicker">{dateLabel(s.date)} · {s.time.replace('.', ':')}</p>
        <h2>{s.lesson}</h2>
        <p className="muted">{s.room} · Eğitmen: {s.trainer}</p>
      </div>
      {rows && <div className="attendance-summary">
        <span className="badge paid">{present} geldi</span>
        <span className="badge unpaid">{absent} gelmedi</span>
        <span className="badge">{rows.length - present - absent} işaretsiz</span>
      </div>}
    </section>}</Resource>
    {future && <p className="feedback empty">Bu ders henüz başlamadı; şimdilik yalnızca “Gelmedi” (ör. önceden haber veren üye) işaretlenebilir.</p>}
    <ErrorMessage error={error} />
    {/* Oturum yoksa (404) aynı uyarı ikinci kez gösterilmez. */}
    {session.error?.status !== 404 && <section className="panel glass">
      <div className="panel-heading"><h2>Kayıtlı üyeler</h2></div>
      <Resource resource={attendance}>{() => rows.length === 0
        ? <div className="feedback empty" role="status"><strong>Bu oturuma kayıtlı üye yok</strong><p>Aşağıdan üye ekleyebilirsiniz.</p></div>
        : <ul className="attendance-list">{rows.map((member) => <li key={member.memberId}>
          <span className="lesson-name">{member.memberName} <small>#{member.memberId}</small></span>
          <div className="segmented" role="group" aria-label={`${member.memberName} katılımı`}>
            {states.map(([value, label, icon]) => <button key={label} type="button"
              className={member.attended === value ? `active ${value ? 'is-present' : 'is-absent'}` : ''}
              aria-pressed={member.attended === value}
              disabled={busy.includes(member.memberId) || (value === true && future)}
              onClick={() => mark(member, value)}><Icon name={icon} size={15} /> {label}</button>)}
          </div>
        </li>)}</ul>}
      </Resource>
      {attendance.data && <AddMember sessionId={sessionId} candidates={attendance.data.candidates || []} onAdded={attendance.reload} />}
    </section>}
    {attendance.data && <Waitlist key={attendance.data.members.length} sessionId={sessionId} />}
  </>;
}
