// Genel bakış sayılarını ve bugünkü programı ayrı servislerden alır.
// [Armanio] Sıra: sayaçlar, bugünün dersleri, aidat hatırlatmaları.
import { useState } from 'react';
import useResource from '../hooks/useResource.js';
import { lessonState, money, periodLabel, studioDate } from '../api.js';
import { getOverdueDues } from '../services/insight.service.js';
import { getMembersWithoutDue } from '../services/due.service.js';
import { getDashboardSummary } from '../services/dashboard.service.js';
import { getTodaySessions } from '../services/session.service.js';
import { Resource } from '../components/Feedback.jsx';
import StatCard from '../components/StatCard.jsx';
import Icon from '../components/Icon.jsx';

const todayKicker = () => new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long', timeZone: 'Europe/Istanbul' })
  .format(new Date(`${studioDate()}T12:00:00+03:00`));

const stateLabels = { live: 'Şu an', done: 'Bitti' };
const loadMissingDues = (options) => getMembersWithoutDue(studioDate().slice(0, 7), options);
const trainerTones = ['teal', 'blue', 'mint', 'pink', 'violet'];

// Salon filtresi yüklenmiş listeyi kullanır; yeniden istek göndermez.
function TodaySchedule({ sessions, room }) {
  const visible = room ? sessions.filter((session) => session.room === room) : sessions;
  if (!visible.length) return <div className="feedback empty" role="status">Bu salonda bugün ders yok.</div>;
  return <ul className="today-list">
    {visible.map((session, index) => {
      const state = lessonState(studioDate(), session.time);
      return <li key={session.id} className={`is-${state}`}>
      <span className="today-time">{session.time.replace('.', ':')}</span>
      <a className="today-lesson" href={`#attendance/${session.id}`} title="Yoklamayı aç">{session.lesson}{stateLabels[state] && <small className={`lesson-state ${state}`}>{stateLabels[state]}</small>}</a>
      <span className="today-room">{session.room}</span>
      <span className={`trainer-chip tone-${trainerTones[index % trainerTones.length]}`}>Eğitmen: {session.trainer}</span>
      </li>;
    })}
  </ul>;
}

// Vitrin kartı: fotoğraf yerine soyut, hareketli bir sahne ve sıradaki dersin bilgisi.
function Showcase({ resource }) {
  const sessions = resource.data;
  const stateOf = (session) => lessonState(studioDate(), session.time);
  const live = sessions?.find((s) => stateOf(s) === 'live');
  const next = live || sessions?.find((s) => stateOf(s) === 'upcoming');
  return <a className="showcase" href="#week" aria-label="Haftalık takvimi aç">
    <span className="stage" aria-hidden="true">
      <span className="stage-light one" /><span className="stage-light two" /><span className="stage-light three" />
      <span className="stage-floor" />
      <span className="stage-ribbon r1" /><span className="stage-ribbon r2" /><span className="stage-ribbon r3" />
    </span>
    <span className="showcase-caption">
      {next ? <><small>{live ? 'Şu anki ders' : 'Sıradaki ders'} · {next.time.replace('.', ':')}</small>{next.lesson} • {next.room}</> : <><small>Bugün</small>{resource.loading ? 'Program yükleniyor…' : resource.error ? 'Program alınamadı' : sessions?.length ? 'Bugünkü dersler tamamlandı' : 'Programda ders yok'}</>}
    </span>
  </a>;
}

// [Armanio] Gecikmiş ve bu ay girilmemiş aidatlar tek kutuda, birer satır. İsimler Aidatlar sayfasındadır.
function DuesAlerts({ overdue, missing }) {
  const late = overdue.data?.count ? overdue.data : null;
  const unrecorded = missing.data?.length || 0;
  if (!late && !unrecorded) return null;
  return <section className="panel glass dues-alerts" aria-labelledby="alerts-title">
    <h2 id="alerts-title">Aidat hatırlatmaları</h2>
    <ul>
      {late && <li>
        <span><strong>{late.memberCount} üyenin aidatı gecikti</strong><small>Toplam {money(late.total)}</small></span>
        <a className="button secondary small" href="#dues/overdue">Gecikenleri gör <Icon name="arrow" size={16} /></a>
      </li>}
      {unrecorded > 0 && <li>
        <span><strong>{unrecorded} üyenin {periodLabel(studioDate().slice(0, 7))} aidatı girilmemiş</strong><small>Girilmeyen aidat raporlara yansımaz</small></span>
        <a className="button secondary small" href="#dues">Aidatları gir <Icon name="arrow" size={16} /></a>
      </li>}
    </ul>
  </section>;
}

export default function HomePage() {
  const [room, setRoom] = useState('');
  const summary = useResource(getDashboardSummary);
  const sessions = useResource(getTodaySessions);
  const overdue = useResource(getOverdueDues);
  const missing = useResource(loadMissingDues);
  const rooms = [...new Set((sessions.data || []).map((session) => session.room))];

  return <>
    <header className="home-heading">
      <div>
        <p className="kicker">{todayKicker()}</p>
        <h1 id="home-title">Genel Bakış</h1>
        <p className="muted">Bugünün derslerini görün, yeni oturum planlayın ve üyelerinizi yönetin.</p>
      </div>
      <div className="heading-actions">
        <a className="button glow-teal" href="#sessions/new"><Icon name="plus" size={18} /> Yeni oturum</a>
        <a className="button glow-pink" href="#members/new"><Icon name="plus" size={18} /> Yeni üye</a>
      </div>
    </header>

    <Showcase resource={sessions} />

    <section aria-label="Akademi özeti" className="overview-grid">
      <Resource resource={summary}>{(data) => <>
        <StatCard label="Salon" value={data.rooms} icon="room" tone="teal" href="#rooms" />
        <StatCard label="Üye" value={data.members} icon="members" tone="blue" href="#members" />
        <StatCard label="Eğitmen" value={data.trainers} icon="trainers" tone="pink" href="#trainers" />
      </>}</Resource>
    </section>

    <section className="panel glass today-panel" aria-labelledby="today-title">
      <div className="panel-heading">
        <div className="today-heading">
          <div><p className="kicker">Bugünün akışı</p><h2 id="today-title">Bugünkü oturumlar</h2></div>
          <label className="pill-select">
            <span className="sr-only">Salona göre filtrele</span>
            <select value={rooms.includes(room) ? room : ''} onChange={(event) => setRoom(event.target.value)}>
              <option value="">Salona göre filtrele</option>
              {rooms.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
          <button className="round-button" type="button" aria-label="Genel bakışı yenile" title="Yenile" onClick={() => { summary.reload(); sessions.reload(); overdue.reload(); missing.reload(); }}><Icon name="refresh" size={18} /></button>
        </div>
        <a className="button glow-teal small" href="#sessions">Tüm program <Icon name="arrow" size={16} /></a>
      </div>
      <Resource resource={sessions} empty="Bugün için planlanmış ders yok. Yeni oturum ekleyebilir veya tüm programı açabilirsiniz.">
        {(data) => <TodaySchedule sessions={data} room={rooms.includes(room) ? room : ''} />}
      </Resource>
    </section>

    <DuesAlerts overdue={overdue} missing={missing} />
  </>;
}
