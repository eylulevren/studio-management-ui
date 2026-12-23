// [Armanio] Raporlar ekranının "Eğitmen hakedişi" ve "Salon kullanımı ve popülerlik" sekmeleri.
// Hesaplar API'de yapılır; bu bileşenler yalnızca gösterir ve CSV'ye aktarır.
import { useCallback, useState } from 'react';
import { addMonths, decimal, money, periodLabel, studioDate } from '../api.js';
import { getOccupancy, getTrainerPayouts } from '../services/insight.service.js';
import useResource from '../hooks/useResource.js';
import { PageHeading, Resource } from './Feedback.jsx';
import Icon from './Icon.jsx';
import { downloadFile, toCsv } from '../utils/export.js';

const validPeriod = (value) => /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
const shiftMonth = (period, direction) => addMonths(period, direction).slice(0, 7);

function MonthPicker({ period, setPeriod }) {
  return <section className="panel filter-panel glass">
    <div className="period-nav">
      <button className="icon-button" type="button" aria-label="Önceki ay" onClick={() => setPeriod(shiftMonth(period, -1))}><Icon name="chevronLeft" /></button>
      <label className="field"><span className="sr-only">Dönem</span>
        <input type="month" value={period} required onChange={(e) => validPeriod(e.target.value) && setPeriod(e.target.value)} /></label>
      <button className="icon-button" type="button" aria-label="Sonraki ay" onClick={() => setPeriod(shiftMonth(period, 1))}><Icon name="chevronRight" /></button>
    </div>
    <button className="button secondary" onClick={() => setPeriod(studioDate().slice(0, 7))}>Bu ay</button>
  </section>;
}

function usePeriodResource(loader) {
  const [period, setPeriod] = useState(studioDate().slice(0, 7));
  const load = useCallback((options) => loader(period, options), [loader, period]);
  return [period, setPeriod, useResource(load)];
}

export function TrainerPayoutReport() {
  const [period, setPeriod, report] = usePeriodResource(getTrainerPayouts);
  function exportCsv(data) {
    downloadFile(`armanio-egitmen-hakedis-${data.period}.csv`, toCsv([
      ['Armanio Dans Akademisi', 'Eğitmen hakedişi', data.period], [],
      ['Eğitmen', 'Son saatlik ücret (TRY)', 'Ders sayısı', 'Hakediş (TRY)'],
      ...data.trainers.map((t) => [t.trainer, t.hourlyFee, t.sessionCount, t.amount]),
      [], ['Toplam', '', data.trainers.reduce((n, t) => n + t.sessionCount, 0), data.total],
    ]));
  }
  return <>
    <PageHeading title="Eğitmen hakedişi" description="Her ders 1 saat sayılır: bitmiş dersler, yapıldıkları gün geçerli olan ücretle hesaplanır.">
      <button className="button secondary" onClick={report.reload}><Icon name="refresh" size={17} /> Yenile</button>
      <button className="button primary" disabled={!report.data} onClick={() => exportCsv(report.data)}><Icon name="download" size={17} /> Excel’e aktar</button>
    </PageHeading>
    <MonthPicker period={period} setPeriod={setPeriod} />
    <Resource resource={report}>{(data) => {
      const max = Math.max(...data.trainers.map((t) => t.amount), 1);
      return <>
        <div className="report-grid">
          <article className="report-card glass tone-teal"><span className="stat-label">Toplam hakediş</span>
            <strong className="stat-value">{money(data.total)}</strong><span className="stat-caption">{periodLabel(data.period)}</span></article>
          <article className="report-card glass tone-blue"><span className="stat-label">Verilen ders</span>
            <strong className="stat-value">{data.trainers.reduce((n, t) => n + t.sessionCount, 0)}</strong><span className="stat-caption">{data.trainers.length} eğitmen{data.plannedCount > 0 && ` · ${data.plannedCount} planlı ders dahil değil`}</span></article>
        </div>
        <section className="panel glass">
          <div className="panel-heading"><h2>Eğitmen bazında</h2></div>
          <div className="table-scroll"><table>
            <thead><tr><th>Eğitmen</th><th>Saatlik ücret</th><th>Ders</th><th>Hakediş</th><th><span className="sr-only">Pay</span></th></tr></thead>
            <tbody>{data.trainers.map((t) => <tr key={t.trainerId}>
              <td className="lesson-name">{t.trainer}</td><td className="nowrap">{(t.hourlyFees || [t.hourlyFee]).map(money).join(' → ')}</td>
              <td>{t.sessionCount}</td><td className="nowrap"><strong>{money(t.amount)}</strong></td>
              <td className="meter-cell"><span className="meter"><span style={{ width: `${(t.amount / max) * 100}%` }} /></span></td>
            </tr>)}</tbody>
          </table></div>
        </section>
      </>;
    }}</Resource>
  </>;
}

function UsageBars({ title, rows, metric, unit, tone }) {
  const max = Math.max(...rows.map((r) => r[metric]), 1);
  return <section className="panel glass">
    <div className="panel-heading"><h2>{title}</h2></div>
    {rows.length === 0 ? <p className="muted">Kayıt yok.</p> : <ul className={`usage-bars tone-${tone}`}>
      {rows.map((r) => <li key={r.id}>
        <span className="usage-name">{r.name}</span>
        <span className="meter" role="img" aria-label={`${r.name}: ${r[metric]} ${unit}`}><span style={{ width: `${(r[metric] / max) * 100}%` }} /></span>
        <span className="usage-value">{r[metric]} {unit}<small> · %{r.share} oturum · ort. {decimal(r.averageAttendees)} kişi</small></span>
      </li>)}
    </ul>}
  </section>;
}

export function OccupancyReport() {
  const [period, setPeriod, report] = usePeriodResource(getOccupancy);
  return <>
    <PageHeading title="Salon kullanımı ve popülerlik" description="Salonlarda kaç oturum planlandığı ve hangi dans stilinin en çok katılım aldığı.">
      <button className="button secondary" onClick={report.reload}><Icon name="refresh" size={17} /> Yenile</button>
    </PageHeading>
    <MonthPicker period={period} setPeriod={setPeriod} />
    <Resource resource={report}>{(data) => <>
      <div className="report-grid">
        <article className="report-card glass tone-teal"><span className="stat-label">Oturum</span>
          <strong className="stat-value">{data.sessionCount}</strong><span className="stat-caption">{periodLabel(data.period)}</span></article>
        <article className="report-card glass tone-blue"><span className="stat-label">Katılım kaydı</span>
          <strong className="stat-value">{data.bookingCount}</strong>
          <span className="stat-caption">oturum başına {data.sessionCount ? decimal(data.bookingCount / data.sessionCount) : 0} üye</span></article>
        <article className="report-card glass tone-pink"><span className="stat-label">Derse gelme oranı</span>
          <strong className="stat-value">{data.markedCount ? `%${Math.round((data.attendedCount / data.markedCount) * 100)}` : '—'}</strong>
          <span className="stat-caption">{data.markedCount ? `${data.markedCount} yoklamadan ${data.attendedCount} geldi` : 'Henüz yoklama alınmadı'}</span></article>
      </div>
      <div className="two-columns">
        <UsageBars title="Salon başına oturum" rows={data.rooms} metric="sessionCount" unit="oturum" tone="teal" />
        <UsageBars title="En popüler dans stilleri" rows={data.lessonTypes} metric="bookingCount" unit="katılımcı" tone="pink" />
      </div>
    </>}</Resource>
  </>;
}
