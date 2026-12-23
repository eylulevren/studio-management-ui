// [Armanio] Aidatlar: dönemin tüm aidatlarını listeler, yeni aidat ekler,
// tutarı, ödeme gününü ve ödendi/bekliyor durumunu düzeltir, hatalı kaydı siler.
// #dues/5 adresinde üye numarası (5) App.jsx'ten memberId olarak gelir; liste o üyenin tüm dönemlerini gösterir.
// #dues/overdue tüm dönemlerin gecikmiş aidatlarını açar (Genel Bakış'taki gecikme uyarısı).
import { useNotice } from '../utils/toast.js';
import { useCallback, useState } from 'react';
import { dateLabel, money, periodLabel, studioDate } from '../api.js';
import { createDue, createMissingDues, deleteDue, getDues, getMembersWithoutDue, updateDue } from '../services/due.service.js';
import { getMemberMonthlyFee, getMembers, updateMemberMonthlyFee } from '../services/member.service.js';
import useResource from '../hooks/useResource.js';
import { ErrorMessage, PageHeading, Resource } from '../components/Feedback.jsx';
import EditForm, { amountField } from '../components/EditForm.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Icon from '../components/Icon.jsx';
import Receipt from '../components/Receipt.jsx';
import useTable from '../hooks/useTable.js';
import { Pager, SortHeader } from '../components/TableControls.jsx';

// [Armanio] Aidat tablosunda üye adı / numarasıyla arama ve sütunlara göre sıralama.
const dueSearch = (due, term) => due.memberName.toLocaleLowerCase('tr-TR').includes(term) || String(due.memberId) === term;
const dueSorters = {
  member: (d) => d.memberName, period: (d) => d.period, amount: (d) => Number(d.amount),
  status: (d) => (d.isPaid ? 2 : isOverdue(d) ? 0 : 1), paidAt: (d) => d.paidAt || '',
};

const statuses = [['all', 'Tümü'], ['paid', 'Ödendi'], ['pending', 'Bekliyor'], ['overdue', 'Gecikmiş']];
// Genel Bakış'taki kuralla aynı: dönemi bu aydan önce ve ödenmemiş (0 TL'lik kayıt borç değildir).
const isOverdue = (due) => !due.isPaid && due.amount > 0 && due.period < studioDate().slice(0, 7);
const statusFilters = { all: () => true, paid: (d) => d.isPaid, pending: (d) => !d.isPaid, overdue: isOverdue };
const summarize = (items) => [['Tahsil edilen', 'paid'], ['Bekleyen', 'pending'], ['Gecikmiş', 'overdue']].map(([label, key]) => {
  const matching = items.filter(statusFilters[key]);
  return { key, label, count: matching.length, total: matching.reduce((sum, due) => sum + Number(due.amount), 0) };
});
const sameDue = (a, b) => a?.memberId === b?.memberId && a?.period === b?.period;
const validPeriod = (value) => /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && Number(value.slice(0, 4)) >= 2000;

// Üyenin yeni dönemlere önerilen aylık aidatı (ödeme kaydı oluşturmaz).
function MonthlyFee({ member }) {
  const load = useCallback((options) => getMemberMonthlyFee(member.id, options), [member.id]);
  const fee = useResource(load);
  const [notice, setNotice] = useNotice();
  return <section className="panel form-panel glass">
    <h2>{member.name} · aylık aidat tanımı</h2>
    <p className="muted">Yeni aidat eklerken önerilen tutar. Kaydetmek ödeme kaydı oluşturmaz.</p>
    {notice && <p className="success" role="status">{notice}</p>}
    <Resource resource={fee}>{(data) => <>
      <p className="amount-display">{money(data.monthlyFee)} <small>/ ay</small></p>
      <EditForm initial={{ monthlyFee: data.monthlyFee }} fields={[amountField('monthlyFee', 'Aylık aidat (₺)')]}
        onSave={async (values) => { await updateMemberMonthlyFee(member.id, values.monthlyFee); setNotice('Aylık aidat güncellendi.'); fee.reload(); }} />
    </>}</Resource>
  </section>;
}

// Ödeme günü formda seçilir; geçen hafta alınan ödeme o haftanın raporuna yazılır.
const paymentFields = () => [
  { name: 'isPaid', label: 'Ödendi', type: 'checkbox' },
  { name: 'paidAt', label: 'Ödeme günü', type: 'date', required: true, min: '2000-01-01', max: studioDate(), showIf: (values) => values.isPaid, help: 'Ödeme bu günün raporuna yazılır' },
];

// Var olan kaydın tutarını, durumunu ve ödeme gününü düzeltir; silip yeniden eklemek gerekmez.
function DueEditForm({ due, markPaid, onSaved, onCancel }) {
  return <section className="panel form-panel glass">
    <h2>{due.memberName} · {periodLabel(due.period)} aidatı</h2>
    <EditForm
      initial={{ amount: due.amount, isPaid: markPaid || due.isPaid, paidAt: due.paidAt || studioDate() }}
      fields={[amountField('amount', 'Tutar (₺)'), ...paymentFields()]}
      label={markPaid ? 'Ödendi olarak kaydet' : 'Aidatı güncelle'}
      onCancel={onCancel}
      onSave={async (values) => { await updateDue(due.memberId, due.period, values); onSaved(); }}
    />
  </section>;
}

// Bu dönem kaydı açılmamış üyeler ne bekleyen ne gecikmiş listesinde çıkar; burada ayrıca gösterilir.
function MissingDues({ items, period, onAdd, onCreated }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const ready = items.filter((item) => item.monthlyFee > 0);
  async function addAll() {
    setBusy(true); setError(null);
    try { onCreated(await createMissingDues(period)); }
    catch (failure) { setError(failure); }
    finally { setBusy(false); }
  }
  return <section className="panel glass missing-panel" aria-labelledby="missing-title">
    <div className="panel-heading"><div>
      <h2 id="missing-title">Aidatı girilmemiş {items.length} üye</h2>
      {ready.length < items.length && <p className="muted">{items.length - ready.length} üyenin aylık aidatı tanımsız; tutarı tek tek girin.</p>}
    </div>
    {ready.length > 0 && <button type="button" className="button primary small" disabled={busy} onClick={addAll}>
      <Icon name="plus" size={16} /> {busy ? 'Ekleniyor…' : `${ready.length} üyeye aylık aidatını ekle`}</button>}
    </div>
    <ErrorMessage error={error} />
    <details><summary>Üyeleri göster</summary>
      <div className="row-actions missing-dues">{items.map((item) => <button key={item.memberId} type="button" className="text-button" onClick={() => onAdd(item)}
        aria-label={`${item.memberName} (#${item.memberId}) için aidat ekle`}><Icon name="plus" size={16} /> {item.memberName} <small>#{item.memberId}</small></button>)}</div>
    </details>
  </section>;
}

function DueForm({ members, period, memberId, onSaved, onCancel }) {
  return <section className="panel form-panel glass">
    <h2>Aidat ekle</h2>
    <p className="muted">Aynı üye ve dönem için ikinci kayıt açılamaz; mevcut kaydı listeden düzenleyin.</p>
    <EditForm
      initial={{ memberId: memberId || '', period, amount: '', isPaid: false, paidAt: studioDate() }}
      fields={[
        { name: 'memberId', label: 'Üye', type: 'select', required: true, options: members.map((m) => ({ id: m.id, name: `${m.name} · #${m.id}` })) },
        { name: 'period', label: 'Dönem', type: 'month', required: true, min: '2000-01', max: '9999-12' },
        { ...amountField('amount', 'Tutar (₺)'), required: false, help: 'Boş bırakılırsa üyenin aylık aidatı yazılır · En fazla iki ondalık basamak' },
        ...paymentFields(),
      ]}
      label="Aidatı ekle"
      onCancel={onCancel}
      onSave={async (values) => { const saved = await createDue(values); onSaved(saved); }}
    />
  </section>;
}

export default function DuesPage({ memberId, show }) {
  const [period, setPeriod] = useState(memberId || show ? '' : studioDate().slice(0, 7));
  const [status, setStatus] = useState(show || 'all');
  // null = kapalı, { memberId } = yeni kayıt, { due, markPaid } = var olan kaydı düzenleme
  const [form, setForm] = useState(null);
  const [notice, setNotice] = useNotice();
  const [removing, setRemoving] = useState(null);
  const [reverting, setReverting] = useState(null);
  const members = useResource(getMembers);
  const loadDues = useCallback(
    (options) => getDues({ period: validPeriod(period) ? period : '', memberId, status: 'all' }, options),
    [period, memberId],
  );
  const dues = useResource(loadDues);
  // Gelecek dönemlerin henüz girilmemiş olması eksik sayılmaz.
  const missingPeriod = !memberId && validPeriod(period) && period <= studioDate().slice(0, 7) ? period : '';
  const loadMissing = useCallback((options) => getMembersWithoutDue(missingPeriod, options), [missingPeriod]);
  const missing = useResource(missingPeriod ? loadMissing : null);
  // Durum süzgeci yüklenen listeye uygulanır; üstteki toplamlar süzgeçten etkilenmez.
  const rows = dues.data && dues.data.filter(statusFilters[status]);
  const totals = dues.data && summarize(dues.data);
  const onePeriod = validPeriod(period);
  const table = useTable(rows, { search: dueSearch, sorters: dueSorters, defaultSort: 'member' });
  const member = memberId && members.data?.find((m) => m.id === Number(memberId));
  const phoneOf = (id) => members.data?.find((m) => m.id === id)?.phone;
  const [receipt, setReceipt] = useState(null);

  function reload() { dues.reload(); missing.reload(); }
  // Yeni kayıt arama veya üye filtresinin dışında kalıp "eklenmedi" sanılmasın.
  function onCreated(saved) {
    setForm(null); setPeriod(saved.period); setStatus('all'); table.setTerm('');
    setNotice('Aidat kaydı eklendi.');
    if (memberId && saved.memberId !== Number(memberId)) window.location.hash = `dues/${saved.memberId}`;
    else reload();
  }
  // Yalnızca değişen kaydın açık formu kapanır; başka bir kaydın yarım kalan düzenlemesi korunur.
  const closeFormOf = (due) => setForm((open) => (open?.due && sameDue(open.due, due) ? null : open));
  function openForm(next) {
    setForm(next); setNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Ödendi → Bekliyor: aynı tutarla PUT gönderilir; API ödeme gününü temizler; bu yüzden önce onay istenir.
  async function markPending(due) {
    await updateDue(due.memberId, due.period, { amount: due.amount, isPaid: false });
    setNotice(`${due.memberName} · ${periodLabel(due.period)} bekliyor olarak işaretlendi.`);
  }

  return <>
    <PageHeading title="Aidatlar" description="Aidat ekleyin; tutarı, ödeme gününü ve ödendi / bekliyor durumunu düzenleyin.">
      <button className="button secondary" onClick={reload}><Icon name="refresh" size={17} /> Yenile</button>
      <button className="button primary" onClick={() => openForm({ memberId })}><Icon name="plus" size={18} /> Aidat ekle</button>
    </PageHeading>
    {notice && <p className="success" role="status">{notice}</p>}
    {memberId && members.data && !member && <div className="feedback empty">İstenen üye bulunamadı. <a className="text-button" href="#dues">Tüm üyelerin aidatlarını göster</a></div>}
    {member && <div className="member-filter-chip glass">
      <span><Icon name="members" size={17} /> Yalnızca <strong>{member.name} · #{member.id}</strong> gösteriliyor</span>
      <a className="text-button" href="#dues">Tüm üyeler</a>
    </div>}
    {form?.due && <DueEditForm key={`${form.due.memberId}:${form.due.period}:${form.markPaid}`} due={form.due} markPaid={form.markPaid}
      onCancel={() => setForm(null)}
      onSaved={() => { setForm(null); setNotice('Aidat kaydı güncellendi.'); reload(); }} />}
    {form && !form.due && <Resource resource={members} empty="Aidat eklemek için önce üye ekleyin.">
      {(items) => <DueForm key={form.memberId || 'new'} members={items} period={validPeriod(period) ? period : studioDate().slice(0, 7)} memberId={form.memberId}
        onCancel={() => setForm(null)}
        onSaved={onCreated} />}
    </Resource>}
    {member && <MonthlyFee key={member.id} member={member} />}
    <section className="panel filter-panel dues-filters glass">
      <label className="field">
        <span>Dönem</span>
        <input type="month" min="2000-01" max="9999-12" value={period} onChange={(e) => setPeriod(e.target.value)} />
      </label>
      <button className="button secondary" onClick={() => setPeriod('')} disabled={!period}>Tüm dönemler</button>
      <label className="field search-field">
        <span>Üye ara</span>
        <input type="search" placeholder="Ad veya üye no…" value={table.term} onChange={(e) => table.setTerm(e.target.value)} />
      </label>
    </section>
    {totals && <dl className="dues-totals">{totals.filter((item) => item.key !== 'overdue' || item.count > 0).map((item) => <div key={item.key} className={`glass is-${item.key}`}>
      <dt>{item.label}</dt><dd>{money(item.total)}</dd><small>{item.count} kayıt</small>
    </div>)}</dl>}
    {missing.data?.length > 0 && <MissingDues items={missing.data} period={missingPeriod} onAdd={(item) => openForm({ memberId: item.memberId })}
      onCreated={({ createdCount }) => { setNotice(`${createdCount} üyeye ${periodLabel(missingPeriod)} aidatı eklendi.`); reload(); }} />}
    <section className="panel glass">
      <div className="panel-heading">
        <h2>{onePeriod ? `${periodLabel(period)} aidatları` : 'Tüm aidatlar'}</h2>
        <div className="segmented" role="group" aria-label="Ödeme durumu">
          {statuses.map(([value, label]) => <button key={value} type="button" className={status === value ? 'active' : ''} aria-pressed={status === value}
            onClick={() => { setStatus(value); if (value === 'overdue') setPeriod(''); table.setPage(1); }}>{label}</button>)}
        </div>
      </div>
      <Resource resource={dues} empty="Bu filtrelere uygun aidat kaydı yok. “Aidat ekle” ile yeni kayıt oluşturabilirsiniz.">
        {() => table.total === 0 ? <div className="feedback empty" role="status">{table.term ? 'Aramanızla eşleşen aidat bulunamadı.' : 'Bu durumda aidat kaydı yok.'}</div> : <><div className="table-scroll" role="region" aria-label="Aidat listesi" tabIndex="0"><table className="dues-table card-table">
          <thead><tr>
            <SortHeader table={table} column="member">Üye</SortHeader>
            {!onePeriod && <SortHeader table={table} column="period">Dönem</SortHeader>}
            <SortHeader table={table} column="amount">Tutar</SortHeader>
            <SortHeader table={table} column="status">Durum</SortHeader>
            <th><span className="sr-only">İşlem</span></th></tr></thead>
          <tbody>{table.visible.map((due) => {
            const key = `${due.memberId}:${due.period}`;
            return <tr key={key}>
              <td className="lesson-name">{due.memberName} <small>#{due.memberId}</small>
                {!due.isPaid && phoneOf(due.memberId) && <a className="contact-link" href={`tel:${phoneOf(due.memberId).replace(/[^\d+]/g, '')}`}>{phoneOf(due.memberId)}</a>}</td>
              {!onePeriod && <td data-label="Dönem">{periodLabel(due.period)}</td>}
              <td data-label="Tutar" className="nowrap">{money(due.amount)}</td>
              <td data-label="Durum"><span className={`badge ${due.isPaid ? 'paid' : isOverdue(due) ? 'overdue' : 'unpaid'}`}>{due.isPaid ? 'Ödendi' : isOverdue(due) ? 'Gecikmiş' : 'Bekliyor'}</span>
                {due.paidAt && <small className="paid-on">{dateLabel(due.paidAt)}</small>}</td>
              <td><div className="row-actions compact-actions">
                <button className="text-button" onClick={() => (due.isPaid ? setReverting(due) : openForm({ due, markPaid: true }))}>
                  <Icon name={due.isPaid ? 'undo' : 'check'} size={16} /> {due.isPaid ? 'Bekliyor yap' : 'Ödendi yap'}
                </button>
                {due.isPaid && <button className="text-button" onClick={() => setReceipt(due)} aria-label={`${due.memberName} ${due.period} makbuzu`}><Icon name="report" size={16} /> Makbuz</button>}
                <button className="text-button" onClick={() => openForm({ due, markPaid: false })} aria-label={`${due.memberName} ${due.period} aidatını düzenle`} title="Düzenle"><Icon name="edit" size={17} /></button>
                <button className="text-button danger-text" onClick={() => setRemoving(due)} aria-label={`${due.memberName} ${due.period} aidatını sil`} title="Sil"><Icon name="trash" size={17} /></button>
              </div></td>
            </tr>;
          })}</tbody>
        </table></div><Pager table={table} label="aidat" /></>}
      </Resource>
    </section>
    {receipt && <Receipt due={receipt} onClose={() => setReceipt(null)} />}
    {reverting && <ConfirmDialog
      title="Ödeme geri alınsın mı?"
      message={`${reverting.memberName} · ${periodLabel(reverting.period)} · ${money(reverting.amount)} bekliyor olur; ${reverting.paidAt ? dateLabel(reverting.paidAt) : ''} ödeme günü silinir ve tutar tahsilat raporundan düşer.`}
      confirmLabel="Bekliyor yap"
      onConfirm={() => markPending(reverting)}
      onClose={(done) => { if (done) { closeFormOf(reverting); reload(); } setReverting(null); }}
    />}
    {removing && <ConfirmDialog
      title="Aidat kaydı silinsin mi?"
      message={`${removing.memberName} · ${periodLabel(removing.period)} · ${money(removing.amount)} kaydı silinecek. Üye ve diğer dönemleri etkilenmez.`}
      onConfirm={() => deleteDue(removing.memberId, removing.period)}
      onClose={(deleted) => { if (deleted) { setNotice('Aidat kaydı silindi.'); closeFormOf(removing); reload(); } setRemoving(null); }}
    />}
  </>;
}
