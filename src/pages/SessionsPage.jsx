// Ders programını filtreler, yeni veya mevcut oturumun formunu açar; [Armanio] oturum silme eklendi.
import { useNotice } from '../utils/toast.js';
import { useCallback, useState } from 'react';
import { hasStarted, scheduleView, studioDate } from '../api.js';
import { getLessonTypes, getRooms } from '../services/catalog.service.js';
import {
  createSession,
  deleteSession,
  getSessionById,
  getSessions,
  updateSession,
} from '../services/session.service.js';
import { getTrainers } from '../services/trainer.service.js';
import useResource from '../hooks/useResource.js';
import { PageHeading, Resource } from '../components/Feedback.jsx';
import EditForm from '../components/EditForm.jsx';
import ScheduleTable from '../components/ScheduleTable.jsx';
import Icon from '../components/Icon.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import useTable from '../hooks/useTable.js';
import { Pager } from '../components/TableControls.jsx';

// [Armanio] Sıra API'den ve scheduleView'dan gelir; tablo yalnızca sayfalara bölünür.
const scopes = [['upcoming', 'Yaklaşan'], ['past', 'Geçmiş'], ['all', 'Tümü']];
const noSorters = {};
const matchAll = () => true;

function SessionForm({ session, rooms, onSaved, onCancel }) {
  const lessons = useResource(getLessonTypes);
  const trainers = useResource(getTrainers);
  const initial = {
    date: session.date || studioDate(),
    time: session.time?.replace('.', ':') || '19:00',
    lessonTypeId: session.lessonTypeId || '',
    roomId: session.roomId || '',
    trainerId: session.trainerId || '',
  };
  return (
    <section className="panel form-panel glass">
      <h2>{session.id ? 'Oturumu düzenle' : 'Yeni oturum'}</h2>
      <Resource resource={lessons} empty="Oturum eklemek için kayıtlı bir ders türü gerekiyor.">
        {(lessonOptions) => (
          <Resource resource={trainers} empty="Oturum eklemek için kayıtlı bir eğitmen gerekiyor.">
            {(trainerOptions) => (
              <EditForm
                initial={initial}
                fields={[
                  {
                    name: 'date',
                    label: 'Tarih',
                    type: 'date',
                    required: true,
                    min: '2000-01-01',
                    max: '2100-12-31',
                  },
                  { name: 'time', label: 'Saat', type: 'time', required: true, step: 60, help: 'Her ders 1 saat sürer' },
                  {
                    name: 'lessonTypeId',
                    label: 'Ders türü',
                    type: 'select',
                    required: true,
                    options: lessonOptions,
                  },
                  {
                    name: 'roomId',
                    label: 'Salon',
                    type: 'select',
                    required: true,
                    options: rooms,
                  },
                  {
                    name: 'trainerId',
                    label: 'Eğitmen',
                    type: 'select',
                    required: true,
                    options: trainerOptions,
                  },
                ]}
                label={session.id ? 'Oturumu güncelle' : 'Oturumu ekle'}
                onCancel={onCancel}
                onSave={async (values) => {
                  const saved = await (session.id
                    ? updateSession(session.id, values)
                    : createSession(values));
                  onSaved(saved);
                }}
              />
            )}
          </Resource>
        )}
      </Resource>
    </section>
  );
}
// Düzenlemeden önce seçilen oturumun ayrıntıları alınır.
function ExistingSession({ id, ...props }) {
  const loadSession = useCallback((options) => getSessionById(id, options), [id]);
  const detail = useResource(loadSession);
  return (
    <Resource resource={detail}>{(data) => <SessionForm session={data} {...props} />}</Resource>
  );
}
export default function SessionsPage({ startCreating = false }) {
  const [date, setDate] = useState('');
  const [scope, setScope] = useState('upcoming');
  const [roomId, setRoomId] = useState('');
  const [editing, setEditing] = useState(startCreating ? {} : null);
  const [notice, setNotice] = useNotice();
  const [removing, setRemoving] = useState(null);
  const rooms = useResource(getRooms);
  const loadSessions = useCallback(
    (options) => getSessions({ date, roomId }, options),
    [date, roomId],
  );
  const sessions = useResource(loadSessions);
  // Tarih seçiliyse o günün tüm dersleri gösterilir.
  const rows = sessions.data && (date ? sessions.data : scheduleView(sessions.data, scope));
  const table = useTable(rows, { search: matchAll, sorters: noSorters, defaultSort: 'time', pageSize: 15 });
  function onSaved(saved) {
    setDate(saved.date);
    setRoomId('');
    table.setPage(1);
    setEditing(null);
    setNotice('Oturum kaydedildi. Kaydın tarihindeki program gösteriliyor.');
    sessions.reload();
  }
  return (
    <>
      <PageHeading
        title="Ders Programı"
        description="Dans oturumlarını planlayın, düzenleyin veya silin; tarih ve salona göre süzün."
      >
        <button className="button secondary" onClick={sessions.reload}>
          <Icon name="refresh" size={17} />
          Yenile
        </button>
        <button
          className="button primary"
          onClick={() => {
            setEditing({});
            setNotice('');
          }}
        >
          <Icon name="plus" size={18} />
          Yeni oturum
        </button>
      </PageHeading>
      {notice && (
        <p className="success" role="status">
          {notice}
        </p>
      )}
      <Resource
        resource={rooms}
        empty="Henüz salon bulunmuyor. Oturum oluşturmak için salon gerekiyor."
      >
        {(roomOptions) => (
          <>
            <section className="panel filter-panel glass">
              <label className="field">
                <span>Tarih filtresi</span>
                <input
                  type="date"
                  value={date}
                  min="0001-01-02"
                  max="9999-12-31"
                  onChange={(e) => { setDate(e.target.value); table.setPage(1); }}
                />
              </label>
              <label className="field">
                <span>Salon filtresi</span>
                <select value={roomId} onChange={(e) => { setRoomId(e.target.value); table.setPage(1); }}>
                  <option value="">Tüm salonlar</option>
                  {roomOptions.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.name}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="button secondary"
                onClick={() => {
                  setDate('');
                  setRoomId('');
                  setScope('upcoming');
                  table.setPage(1);
                }}
              >
                Filtreleri temizle
              </button>
            </section>
            {editing &&
              (editing.id ? (
                <ExistingSession
                  key={editing.id}
                  id={editing.id}
                  rooms={roomOptions}
                  onSaved={onSaved}
                  onCancel={() => setEditing(null)}
                />
              ) : (
                <SessionForm
                  key="new"
                  session={{ date }}
                  rooms={roomOptions}
                  onSaved={onSaved}
                  onCancel={() => setEditing(null)}
                />
              ))}
          </>
        )}
      </Resource>
      <section className="panel glass">
        <div className="panel-heading">
          <h2>{date ? 'Seçilen günün dersleri' : 'Ders listesi'}</h2>
          {!date && <div className="segmented" role="group" aria-label="Hangi dersler">
            {scopes.map(([value, label]) => <button key={value} type="button" className={scope === value ? 'active' : ''} aria-pressed={scope === value}
              onClick={() => { setScope(value); table.setPage(1); }}>{label}</button>)}
          </div>}
        </div>
        <Resource
          resource={sessions}
          empty="Seçilen filtrelere uygun ders bulunmuyor. Farklı bir tarih seçebilir veya filtreleri temizleyebilirsiniz."
        >
          {() => table.total === 0 ? <div className="feedback empty" role="status">{scope === 'past' ? 'Geçmiş ders yok.' : 'Yaklaşan ders yok. Yeni oturum ekleyebilir veya Haftalık Takvim’den geçen haftayı kopyalayabilirsiniz.'}</div> : (<>
            <ScheduleTable
              sessions={table.visible}
              showDate
              onEdit={(session) => {
                setEditing(session);
                setNotice('');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onDelete={setRemoving}
            />
            <Pager table={table} label="ders" />
          </>)}
        </Resource>
      </section>
      {removing && (
        <ConfirmDialog
          title={`${removing.lesson} · ${removing.time.replace('.', ':')} oturumu silinsin mi?`}
          message={`${hasStarted(removing.date, removing.time) ? 'Bu ders başlamış veya yapılmış: silinirse eğitmenin hakedişinden ve yoklama raporundan da düşer. ' : ''}Oturum ve bu oturuma yapılmış üye katılım kayıtları silinir. Üyeler, salon ve eğitmen kayıtları korunur.`}
          onConfirm={() => deleteSession(removing.id)}
          onClose={(deleted) => {
            if (deleted) {
              setNotice('Oturum silindi.');
              if (editing?.id === removing.id) setEditing(null);
              sessions.reload();
            }
            setRemoving(null);
          }}
        />
      )}
    </>
  );
}
