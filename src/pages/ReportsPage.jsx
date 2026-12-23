// [Armanio] Raporlar: haftalık veya aylık tahsilatı, bekleyen aidatlardan ayrı gösterir.
// Toplamlar API'de (veritabanında SUM ile) hesaplanır; bu sayfa yalnızca gösterir ve dışa aktarır.
import { useCallback, useState } from 'react';
import { addDays, addMonths, dateLabel, money, periodLabel, shortDate, studioDate } from '../api.js';
import { getCollectionReport } from '../services/report.service.js';
import useResource from '../hooks/useResource.js';
import { PageHeading, Resource } from '../components/Feedback.jsx';
import Icon from '../components/Icon.jsx';
import { downloadFile, toCsv } from '../utils/export.js';
import { OccupancyReport, TrainerPayoutReport } from '../components/InsightReports.jsx';

const shift = (type, date, direction) => (type === 'weekly' ? addDays(date, 7 * direction) : addMonths(date, direction));

function exportReport(report) {
  const title = report.type === 'weekly' ? 'Haftalık tahsilat raporu' : 'Aylık tahsilat raporu';
  const rows = [
    ['Armanio Dans Akademisi', title],
    ['Başlangıç', report.from], ['Bitiş', report.to], [],
    ['Tahsil edilen (TRY)', report.collected], ['Ödenen aidat sayısı', report.paidCount],
    ['Bekleyen (TRY)', report.pending], ['Bekleyen aidat sayısı', report.pendingCount], [],
    ['Tarih', 'Tahsilat (TRY)'],
    ...report.days.map((day) => [day.date, day.amount]),
  ];
  downloadFile(`armanio-${report.type === 'weekly' ? 'haftalik' : 'aylik'}-rapor-${report.from}.csv`, toCsv(rows));
}

function CollectionReport() {
  const [type, setType] = useState('monthly');
  const [date, setDate] = useState(studioDate());
  const load = useCallback((options) => getCollectionReport({ type, date }, options), [type, date]);
  const report = useResource(load);

  return <>
    <PageHeading title="Tahsilat raporu" description="Tahsil edilen aidatlar ile bekleyen aidatlar ayrı hesaplanır.">
      <button className="button secondary" onClick={report.reload}><Icon name="refresh" size={17} /> Yenile</button>
      <button className="button secondary" disabled={!report.data} onClick={() => window.print()}><Icon name="download" size={17} /> PDF / Yazdır</button>
      <button className="button primary" disabled={!report.data} onClick={() => exportReport(report.data)}><Icon name="download" size={17} /> Excel’e aktar</button>
    </PageHeading>
    <section className="panel filter-panel glass">
      <div className="segmented" role="group" aria-label="Rapor türü">
        {[['weekly', 'Haftalık'], ['monthly', 'Aylık']].map(([value, label]) => <button key={value} type="button" className={type === value ? 'active' : ''} aria-pressed={type === value} onClick={() => setType(value)}>{label}</button>)}
      </div>
      <div className="period-nav">
        <button className="icon-button" type="button" aria-label="Önceki dönem" onClick={() => setDate(shift(type, date, -1))}><Icon name="chevronLeft" /></button>
        <label className="field"><span className="sr-only">Rapor tarihi</span><input type="date" value={date} required onChange={(e) => e.target.value && setDate(e.target.value)} /></label>
        <button className="icon-button" type="button" aria-label="Sonraki dönem" onClick={() => setDate(shift(type, date, 1))}><Icon name="chevronRight" /></button>
      </div>
      <button className="button secondary" onClick={() => setDate(studioDate())}>Bugün</button>
    </section>
    <Resource resource={report}>{(data) => {
      const max = Math.max(...data.days.map((d) => d.amount), 1);
      // Eski API sürümü period/periodPaid göndermezse sayfa çökmesin; rapor tarihinin ayı kullanılır.
      const period = /^\d{4}-\d{2}$/.test(data.period ?? '') ? data.period : date.slice(0, 7);
      const periodPaid = Number(data.periodPaid ?? 0);
      return <>
        <p className="report-range">{dateLabel(data.from)} – {dateLabel(data.to)}</p>
        <div className="report-grid">
          <article className="report-card glass tone-teal">
            <span className="stat-label">Tahsil edilen</span>
            <strong className="stat-value">{money(data.collected)}</strong>
            <span className="stat-caption">{data.paidCount} ödeme · bu aralıkta ödendi</span>
          </article>
          <article className="report-card glass tone-pink">
            <span className="stat-label">Bekleyen aidat</span>
            <strong className="stat-value">{money(data.pending)}</strong>
            <span className="stat-caption">{data.pendingCount} kayıt · {periodLabel(period)} · henüz ödenmedi</span>
          </article>
          <article className="report-card glass tone-blue">
            <span className="stat-label">Tahsilat oranı</span>
            <strong className="stat-value">%{periodPaid + data.pending > 0 ? Math.round((periodPaid / (periodPaid + data.pending)) * 100) : 0}</strong>
            <span className="stat-caption">{periodLabel(period)} aidatlarının ödenen kısmı</span>
          </article>
        </div>
        <section className="panel glass">
          <div className="panel-heading"><h2>Günlük tahsilat</h2><p className="schedule-count">Ödeme gününe göre</p></div>
          <div className={`bar-chart ${data.type}`} role="img" aria-label="Günlük tahsilat grafiği">
            {data.days.map((day) => <div key={day.date} className="bar" title={`${shortDate(day.date)}: ${money(day.amount)}`}>
              <span className="bar-fill" style={{ height: `${(day.amount / max) * 100}%` }} />
              <span className="bar-label">{data.type === 'weekly' ? shortDate(day.date) : Number(day.date.slice(8))}</span>
            </div>)}
          </div>
          <div className="table-scroll"><table>
            <thead><tr><th>Tarih</th><th>Tahsilat</th></tr></thead>
            <tbody>{data.days.filter((d) => d.amount > 0).map((day) => <tr key={day.date}><td>{dateLabel(day.date)}</td><td>{money(day.amount)}</td></tr>)}
              {!data.days.some((d) => d.amount > 0) && <tr><td colSpan="2" className="muted">Bu aralıkta tahsilat yok.</td></tr>}</tbody>
          </table></div>
        </section>
      </>;
    }}</Resource>
  </>;
}

// [Armanio] Rapor sekmeleri adreste tutulur: #reports, #reports/payouts, #reports/occupancy.
const tabs = [['', 'Tahsilat', CollectionReport], ['payouts', 'Eğitmen hakedişi', TrainerPayoutReport], ['occupancy', 'Salon kullanımı ve popülerlik', OccupancyReport]];

export default function ReportsPage({ tab = '' }) {
  const active = tabs.find(([id]) => id === tab) || tabs[0];
  const Report = active[2];
  return <>
    <nav className="report-tabs segmented" aria-label="Rapor türleri">
      {tabs.map(([id, label]) => <a key={label} href={id ? `#reports/${id}` : '#reports'} className={active[0] === id ? 'active' : ''} aria-current={active[0] === id ? 'page' : undefined}>{label}</a>)}
    </nav>
    <Report />
  </>;
}
