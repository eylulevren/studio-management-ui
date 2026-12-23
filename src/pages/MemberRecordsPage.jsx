// Ders Kayıtları: seçilen üyenin ders türü kayıtlarını ve [Armanio] katıldığı oturumları yönetir.
// Üye numarası adresten gelir: #registrations/5 → memberId = "5" (App.jsx route.split('/')).
import { useNotice } from '../utils/toast.js';
import { useCallback, useState } from 'react';
import { dateLabel, hasStarted } from '../api.js';
import { getLessonTypes } from '../services/catalog.service.js';
import { getSessions } from '../services/session.service.js';
import {
  createMemberSession,
  deleteMemberSession,
  getMemberLessons,
  getMembers,
  getMemberSessions,
  updateMemberLessons,
} from '../services/member.service.js';
import useResource from '../hooks/useResource.js';
import { ErrorMessage, PageHeading, Resource } from '../components/Feedback.jsx';
import EditForm from '../components/EditForm.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Icon from '../components/Icon.jsx';

function Lessons({ memberId, lessons }) {
  const options = useResource(getLessonTypes);
  const [notice, setNotice] = useNotice();
  return (
    <section className="panel form-panel glass">
      <h2>Kayıtlı ders türleri</h2>
      <p className="muted">Üyenin düzenli katıldığı dans stilleri. Tek bir oturuma katılım aşağıda ayrıca tutulur.</p>
      {notice && <p className="success" role="status">{notice}</p>}
      <Resource resource={options}>
        {(items) => (
          <Resource resource={lessons}>
            {(data) => (
              <>
                <p className="selection-summary">
                  {data.lessons.length ? data.lessons.map((lesson) => lesson.name).join(' · ') : 'Bu üyenin henüz ders kaydı yok.'}
                </p>
                <EditForm
                  initial={{ lessonTypeIds: data.lessons.map((lesson) => lesson.id) }}
                  fields={[{
                    name: 'lessonTypeIds',
                    label: 'Ders seçimi',
                    type: 'checks',
                    options: items,
                    help: 'Tüm seçimleri kaldırıp kaydetmek, üyenin tüm ders türü kayıtlarını kaldırır.',
                  }]}
                  onSave={async (values) => {
                    await updateMemberLessons(memberId, values.lessonTypeIds);
                    setNotice('Ders türü kayıtları güncellendi.');
                    lessons.reload();
                  }}
                />
              </>
            )}
          </Resource>
        )}
      </Resource>
    </section>
  );
}

// [Armanio] Üye–oturum kayıtları: üyeyi bir oturuma ekler veya yanlış kaydı kaldırır.
// Yalnızca üyenin kayıtlı olduğu türlerin henüz başlamamış oturumları seçilebilir.
function MemberSessions({ memberId, memberName, lessons }) {
  const loadBooked = useCallback((options) => getMemberSessions(memberId, options), [memberId]);
  const booked = useResource(loadBooked);
  const loadUpcoming = useCallback((options) => getSessions({}, options), []);
  const all = useResource(loadUpcoming);
  const [sessionId, setSessionId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useNotice();
  const [removing, setRemoving] = useState(null);

  async function add(event) {
    event.preventDefault();
    setError(null); setNotice('');
    if (!sessionId) { setError({ status: 400, message: 'Eklemek için bir oturum seçin.' }); return; }
    setBusy(true);
    try {
      await createMemberSession(memberId, sessionId);
      setNotice('Üye oturuma eklendi.');
      setSessionId('');
      booked.reload();
    } catch (failure) { setError(failure); }
    finally { setBusy(false); }
  }

  return (
    <section className="panel form-panel glass">
      <h2>Oturum katılımları</h2>
      <p className="muted">Yanlış eklenen kaydı kaldırmak yalnızca bu bağlantıyı siler; üye ve oturum korunur.</p>
      {notice && <p className="success" role="status">{notice}</p>}
      <Resource resource={booked} empty="Bu üye henüz bir oturuma eklenmedi.">
        {(items) => (
          <ul className="booking-list">
            {items.map((item) => (
              <li key={item.sessionId}>
                <span className="time-pill">{item.time.replace('.', ':')}</span>
                <span><strong>{item.lesson}</strong><small>{dateLabel(item.date)} · {item.room} · {item.trainer}</small></span>
                <button className="text-button danger-text" onClick={() => setRemoving(item)} aria-label={`${item.lesson} ${item.time} kaydını kaldır`}>
                  <Icon name="trash" size={16} /> Kaldır
                </button>
              </li>
            ))}
          </ul>
        )}
      </Resource>
      <Resource resource={all} empty="Programda oturum yok. Önce Ders Programı’ndan oturum ekleyin.">
        {(sessions) => {
          const bookedIds = new Set((booked.data || []).map((x) => x.sessionId));
          const typeIds = new Set((lessons.data?.lessons || []).map((lesson) => lesson.id));
          const upcoming = sessions.filter((s) => typeIds.has(s.lessonTypeId) && !hasStarted(s.date, s.time) && !bookedIds.has(s.id));
          if (lessons.data && booked.data && !upcoming.length) return <p className="muted">{typeIds.size ? 'Üyenin ders türlerinde eklenebilecek yaklaşan oturum yok.' : 'Oturuma eklemek için önce üyenin ders türünü seçin.'}</p>;
          return (
            <form className="inline-form" onSubmit={add} noValidate>
              <label className="field">
                <span>Oturuma ekle</span>
                <select value={sessionId} onChange={(e) => { setSessionId(e.target.value); setError(null); }} disabled={busy}>
                  <option value="">Yaklaşan oturumlardan seçin</option>
                  {upcoming.map((s) => <option key={s.id} value={s.id}>{dateLabel(s.date)} · {s.time.replace('.', ':')} · {s.lesson} · {s.room}</option>)}
                </select>
              </label>
              <button className="button primary" type="submit" disabled={busy}><Icon name="plus" size={17} /> {busy ? 'Ekleniyor…' : 'Ekle'}</button>
            </form>
          );
        }}
      </Resource>
      <ErrorMessage error={error} />
      {removing && (
        <ConfirmDialog
          title="Katılım kaydı kaldırılsın mı?"
          message={`${memberName} · ${removing.lesson}, ${dateLabel(removing.date)} ${removing.time.replace('.', ':')} kaydı kaldırılacak. Üye ve oturum silinmez.`}
          confirmLabel="Kaydı kaldır"
          onConfirm={() => deleteMemberSession(memberId, removing.sessionId)}
          onClose={(deleted) => {
            if (deleted) { setNotice('Katılım kaydı kaldırıldı.'); booked.reload(); }
            setRemoving(null);
          }}
        />
      )}
    </section>
  );
}

// İki bölüm aynı ders türü verisini paylaşır; tür değişince oturum listesi de güncellenir.
function MemberRecords({ member }) {
  const loadLessons = useCallback((options) => getMemberLessons(member.id, options), [member.id]);
  const lessons = useResource(loadLessons);
  return (
    <div className="dues-grid">
      <Lessons memberId={member.id} lessons={lessons} />
      <MemberSessions memberId={member.id} memberName={member.name} lessons={lessons} />
    </div>
  );
}

export default function MemberRecordsPage({ memberId }) {
  const members = useResource(getMembers);
  const [revision, setRevision] = useState(0);
  return (
    <>
      <PageHeading title="Ders Kayıtları" description="Üyelerin dans stillerini ve katıldıkları oturumları yönetin.">
        <button className="button secondary" onClick={() => { members.reload(); setRevision((v) => v + 1); }}>
          <Icon name="refresh" size={17} /> Yenile
        </button>
      </PageHeading>
      <Resource resource={members} empty="İşlem yapmak için önce Üyeler ekranından üye ekleyin.">
        {(items) => {
          const selected = memberId ? items.find((member) => member.id === Number(memberId)) : items[0];
          return (
            <>
              <section className="panel filter-panel glass">
                <label className="field member-picker">
                  <span>İşlem yapılacak üye</span>
                  <select value={selected?.id || ''} onChange={(e) => { window.location.hash = `registrations/${e.target.value}`; }}>
                    <option value="" disabled>Üye seçin</option>
                    {items.map((member) => <option key={member.id} value={member.id}>{member.name} · #{member.id}</option>)}
                  </select>
                </label>
              </section>
              {selected ? (
                <MemberRecords key={`${selected.id}:${revision}`} member={selected} />
              ) : (
                <div className="feedback empty">İstenen üye bulunamadı. Listeden bir üye seçin.</div>
              )}
            </>
          );
        }}
      </Resource>
    </>
  );
}
