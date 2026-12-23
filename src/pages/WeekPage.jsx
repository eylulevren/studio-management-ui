// [Armanio] Haftalık Takvim: Pazartesi–Pazar oturumlarını gün sütunlarında gösterir.
// Hafta tek istekle (getWeeklySessions) alınır; ileri/geri düğmeleri tarihi 7 gün kaydırır.
// Bir dersi başka bir güne sürükleyip bırakmak oturumu o güne taşır (aynı saat, salon ve eğitmen).
// Çakışma varsa API 409 döner ve oturum yerinde kalır. Derse tıklamak yoklamayı açar.
// "Geçen haftayı kopyala" bir önceki haftanın programını görüntülenen haftaya ekler.
import { useCallback, useState } from 'react';
import { addDays, dateLabel, hasStarted, shortDate, studioDate, weekdayLabel } from '../api.js';
import { copyWeek, getWeeklySessions, updateSession } from '../services/session.service.js';
import useResource from '../hooks/useResource.js';
import { PageHeading, Resource } from '../components/Feedback.jsx';
import Icon from '../components/Icon.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { toast } from '../utils/toast.js';

const tones = ['teal', 'pink', 'blue', 'violet', 'amber', 'mint'];

export default function WeekPage() {
  const [date, setDate] = useState(studioDate());
  const load = useCallback((options) => getWeeklySessions(date, options), [date]);
  const week = useResource(load);
  const today = studioDate();
  const [dragging, setDragging] = useState(null);
  const [target, setTarget] = useState('');
  const [moving, setMoving] = useState(null);
  const [copying, setCopying] = useState(false);
  const [includeMembers, setIncludeMembers] = useState(true);
  const [result, setResult] = useState(null);
  const showWeek = (next) => { setDate(next); setResult(null); };

  async function copyPrevious() {
    const done = await copyWeek({ from: addDays(week.data.from, -7), to: week.data.from, includeMembers });
    setResult(done);
  }

  async function move(session, day) {
    if (!session || session.date === day) return;
    // Yapılmış ders yanlışlıkla kaydırılırsa hakediş ve yoklama başka güne yazılır; bilinçli düzeltme Ders Programı'ndan yapılır.
    if (hasStarted(session.date, session.time)) {
      toast.error('Başlamış veya bitmiş ders takvimde taşınamaz. Tarihi yanlışsa Ders Programı’ndan düzenleyin.');
      return;
    }
    setMoving(session.id);
    try {
      await updateSession(session.id, {
        date: day, time: session.time.replace('.', ':'),
        lessonTypeId: session.lessonTypeId, roomId: session.roomId, trainerId: session.trainerId,
      });
      toast(`${session.lesson} ${dateLabel(day)} gününe taşındı.`);
      week.reload();
    } catch (failure) {
      toast.error(`${session.lesson} taşınamadı: ${failure.message}`);
    } finally { setMoving(null); }
  }

  return <>
    <PageHeading title="Haftalık Takvim" description="Başlamamış dersi başka bir güne sürükleyerek (veya Alt + ← / →) taşıyın; tıklayarak yoklamayı açın.">
      <button className="button secondary" type="button" disabled={!week.data || week.data.to < today} onClick={() => { setResult(null); setCopying(true); }}>
        <Icon name="plus" size={18} /> Geçen haftayı kopyala
      </button>
      <a className="button primary" href="#sessions/new"><Icon name="plus" size={18} /> Yeni oturum</a>
    </PageHeading>
    <section className="panel filter-panel glass">
      <div className="period-nav">
        <button className="icon-button" type="button" aria-label="Önceki hafta" onClick={() => showWeek(addDays(date, -7))}><Icon name="chevronLeft" /></button>
        <strong>{week.data ? `${dateLabel(week.data.from)} – ${dateLabel(week.data.to)}` : 'Hafta yükleniyor…'}</strong>
        <button className="icon-button" type="button" aria-label="Sonraki hafta" onClick={() => showWeek(addDays(date, 7))}><Icon name="chevronRight" /></button>
      </div>
      <button className="button secondary" onClick={() => showWeek(today)}>Bu hafta</button>
    </section>
    {result && <section className="panel form-panel glass notice-panel" role="status">
      <h2>{result.createdCount} ders, {result.memberCount} katılım eklendi</h2>
      {result.skippedMemberCount > 0 && <p className="muted">{result.skippedMemberCount} katılım eklenmedi: üye artık o ders türünde değil, aynı saatte başka dersi var veya salon kontenjanı dolu.</p>}
      {result.skipped.length > 0 && <ul>{result.skipped.map((s) => <li key={`${s.date}-${s.time}-${s.room}-${s.lesson}`}>
        {dateLabel(s.date)} {s.time.replace('.', ':')} · {s.lesson} · {s.room}: {s.reason.toLocaleLowerCase('tr-TR')}
      </li>)}</ul>}
    </section>}
    {copying && <ConfirmDialog
      title="Geçen haftanın programı kopyalansın mı?"
      confirmLabel="Kopyala"
      confirmClass="primary"
      message={<>{dateLabel(addDays(week.data.from, -7))} haftasındaki dersler, {dateLabel(week.data.from)} haftasının aynı gün ve saatlerine eklenir. Başlama saati geçmiş ve çakışan dersler atlanır.
        <label className="check-label"><input type="checkbox" checked={includeMembers} onChange={(e) => setIncludeMembers(e.target.checked)} /> Katılımcıları da ekle</label></>}
      onConfirm={copyPrevious}
      onClose={(done) => { setCopying(false); if (done) week.reload(); }}
    />}
    <Resource resource={week}>{(data) => <div className="week-grid">
      {Array.from({ length: 7 }, (_, i) => addDays(data.from, i)).map((day) => {
        const items = data.sessions.filter((s) => s.date === day);
        return <section key={day} aria-label={dateLabel(day)}
          className={`week-day glass ${day === today ? 'is-today' : ''} ${target === day && dragging?.date !== day ? 'is-drop-target' : ''}`}
          onDragOver={(e) => { if (dragging) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setTarget(day); } }}
          onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setTarget(''); }}
          onDrop={(e) => { e.preventDefault(); setTarget(''); move(dragging, day); setDragging(null); }}>
          <header><span>{weekdayLabel(day)}</span><strong>{shortDate(day)}</strong></header>
          {items.length ? items.map((s) => <a key={s.id} href={`#attendance/${s.id}`} draggable={!hasStarted(s.date, s.time)}
            className={`week-session tone-${tones[(s.lessonTypeId - 1) % tones.length]} ${moving === s.id ? 'is-moving' : ''} ${dragging?.id === s.id ? 'is-dragging' : ''}`}
            title={hasStarted(s.date, s.time) ? 'Yoklama için tıklayın' : 'Yoklama için tıklayın · taşımak için sürükleyin (klavye: Alt + ← / →)'}
            aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight"
            onKeyDown={(e) => {
              // Klavye ve dokunmatik kullanıcılar için: Alt + ok tuşları dersi bir gün kaydırır.
              if (!e.altKey || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
              e.preventDefault();
              move(s, addDays(s.date, e.key === 'ArrowLeft' ? -1 : 1));
            }}
            onDragStart={(e) => { setDragging(s); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(s.id)); }}
            onDragEnd={() => { setDragging(null); setTarget(''); }}>
            <span className="week-time">{s.time.replace('.', ':')}</span>
            <strong>{s.lesson}</strong>
            <small>{s.room}</small>
            <small>{s.trainer}</small>
          </a>) : <p className="week-empty">{dragging ? 'Buraya bırakın' : 'Ders yok'}</p>}
        </section>;
      })}
    </div>}</Resource>
  </>;
}
