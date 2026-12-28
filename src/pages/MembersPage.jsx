// Üye listesini, aramayı ve üye ekleme, düzenleme ve [Armanio] silme ekranını yönetir.
import { useNotice } from '../utils/toast.js';
import { useCallback, useEffect, useState } from 'react';
import { money } from '../api.js';
import { createMember, deleteMember, getMemberById, getMembers, updateMember } from '../services/member.service.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import useResource from '../hooks/useResource.js';
import { PageHeading, Resource } from '../components/Feedback.jsx';
import EditForm, { amountField, nameField } from '../components/EditForm.jsx';
import Icon from '../components/Icon.jsx';
import { formatPhone, phoneError } from '../utils/phone.js';
import useTable from '../hooks/useTable.js';
import { Pager, SortHeader } from '../components/TableControls.jsx';

// [Armanio] Arama ad veya üye numarasıyla yapılır; ad ve numaraya göre sıralanabilir.
const digits = (text) => (text || '').replace(/\D/g, '');
const memberSearch = (member, term) => member.name.toLocaleLowerCase('tr-TR').includes(term) || String(member.id) === term
  || (member.email || '').toLocaleLowerCase('tr-TR').includes(term) || (digits(term).length >= 4 && digits(member.phone).includes(digits(term)));
const memberSorters = { name: (m) => m.name, id: (m) => m.id, fee: (m) => Number(m.monthlyFee ?? 0) };

function MemberEditor({ id, onSaved, onCancel }) {
  const loadMember = useCallback((options) => getMemberById(id, options), [id]);
  const member = useResource(id ? loadMember : null);
  const form = (data) => (
    <EditForm
      initial={{ name: data.name, monthlyFee: data.monthlyFee ?? '', phone: data.phone ?? '', email: data.email ?? '' }}
      fields={[nameField,
        { name: 'phone', label: 'Telefon', type: 'tel', inputMode: 'tel', maxLength: 25, autoComplete: 'off', format: formatPhone, validate: phoneError, help: 'İsteğe bağlı · 0 ile başlamalı: 0532 000 00 00' },
        { name: 'email', label: 'E-posta', type: 'email', maxLength: 254, autoComplete: 'off', help: 'İsteğe bağlı' },
        { ...amountField('monthlyFee', 'Aylık aidat (₺)'), required: false, help: 'Her ay açılacak aidatın tutarı · Boş bırakılırsa 0 (ücretsiz üye)' }]}
      label={id ? 'Üyeyi güncelle' : 'Üyeyi ekle'}
      onCancel={onCancel}
      onSave={async (values) => {
        // Üye numarası varsa mevcut kaydı güncelleriz, yoksa yeni üye ekleriz.
        const contact = { phone: values.phone, email: values.email };
        const saved = await (id ? updateMember(id, values.name, values.monthlyFee, contact) : createMember(values.name, values.monthlyFee, contact));
        onSaved(saved);
      }}
    />
  );
  return (
    <section className="panel form-panel glass" data-voice={id ? undefined : 'new-member'}>
      <h2>{id ? 'Üye bilgilerini düzenle' : 'Yeni üye'}</h2>
      {id ? <Resource resource={member}>{form}</Resource> : form({ name: '' })}
    </section>
  );
}
export default function MembersPage({ startCreating = false }) {
  // Sayfa listeyi getMembers ile ister; yükleme ve hata durumlarını useResource izler.
  const members = useResource(getMembers);
  const table = useTable(members.data, { search: memberSearch, sorters: memberSorters, defaultSort: 'id' });
  const [editing, setEditing] = useState(startCreating ? {} : null);
  const [notice, setNotice] = useNotice();
  // [Armanio] Silinecek üye adıyla değil numarasıyla tutulur; aynı adlı diğer üye etkilenmez.
  const [removing, setRemoving] = useState(null);
  // [Armanio] Sesli komut sayfa zaten açıkken formu bu olayla açar.
  useEffect(() => {
    const open = () => setEditing({});
    window.addEventListener('voice-new-member', open);
    return () => window.removeEventListener('voice-new-member', open);
  }, []);
  return (
    <>
      <PageHeading
        title="Üyeler"
        description="Üye bilgilerini görüntüleyin, yeni üyeler ekleyin, düzenleyin veya silin."
      >
        <button className="button secondary" onClick={members.reload}>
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
          Yeni üye
        </button>
      </PageHeading>
      {notice && (
        <p className="success" role="status">
          {notice}
        </p>
      )}
      {editing && (
        <MemberEditor
          key={editing.id || 'new'}
          id={editing.id}
          onCancel={() => setEditing(null)}
          onSaved={(member) => {
            setEditing(null);
            table.setTerm('');
            setNotice(`${member.name} kaydedildi.`);
            // Kayıt başarılı olunca listeyi API'den yeniden alırız.
            members.reload();
          }}
        />
      )}
      <section className="panel glass">
        <div className="panel-heading">
          <h2>Üye listesi</h2>
          <label className="field search-field">
            <span>Üye ara</span>
            <input
              type="search"
              placeholder="Ad, üye no veya telefon…"
              value={table.term}
              onChange={(e) => table.setTerm(e.target.value)}
            />
          </label>
        </div>
        <Resource
          resource={members}
          empty="Henüz üye bulunmuyor. Yeni üye butonuyla ilk kaydı oluşturabilirsiniz."
        >
          {() => {
            const filtered = table.visible;
            return filtered.length ? (
              <>
              <div className="table-scroll" role="region" aria-label="Üye listesi" tabIndex="0">
                <table className="card-table">
                  <thead>
                    <tr>
                      <SortHeader table={table} column="name">Üye</SortHeader>
                      <SortHeader table={table} column="id">Üye no</SortHeader>
                      <SortHeader table={table} column="fee">Aylık aidat</SortHeader>
                      <th>İşlemler</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((member) => (
                      <tr key={member.id}>
                        <td>
                          <span className="lesson-name">{member.name}</span>
                          {member.phone && <a className="contact-link" href={`tel:${member.phone.replace(/[^\d+]/g, '')}`}>{member.phone}</a>}
                          {member.email && <a className="contact-link" href={`mailto:${member.email}`}>{member.email}</a>}
                        </td>
                        <td data-label="Üye no">#{member.id}</td>
                        <td data-label="Aylık aidat" className="nowrap">{member.monthlyFee > 0 ? money(member.monthlyFee) : <span className="muted">Tanımsız</span>}</td>
                        <td>
                          <div className="row-actions">
                            <button
                              className="text-button"
                              onClick={() => {
                                setEditing(member);
                                setNotice('');
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              aria-label={`${member.name} bilgilerini düzenle`}
                            >
                              <Icon name="edit" size={16} /> Düzenle
                            </button>
                            <button
                              className="text-button danger-text"
                              onClick={() => setRemoving(member)}
                              aria-label={`${member.name} (#${member.id}) üyesini sil`}
                            >
                              <Icon name="trash" size={16} /> Sil
                            </button>
                            <a className="text-button" href={`#registrations/${member.id}`}>
                              Ders kayıtları
                            </a>
                            <a className="text-button" href={`#dues/${member.id}`}>
                              Aidatlar
                            </a>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager table={table} label="üye" />
              </>
            ) : (
              <div className="feedback empty" role="status">
                Aramanızla eşleşen üye bulunamadı.
              </div>
            );
          }}
        </Resource>
      </section>
      {removing && (
        <ConfirmDialog
          title={`${removing.name} (#${removing.id}) silinsin mi?`}
          message="Yalnızca bu üye numarasındaki kayıt silinir; aynı adlı başka üyeler etkilenmez. Üyenin ders kayıtları, oturum katılımları ve aidatları da kaldırılır. Ödenmiş aidatların tutarı, üye bilgisi olmadan tahsilat raporlarında kalır; bekleyen aidatlar rapordan düşer."
          onConfirm={() => deleteMember(removing.id)}
          onClose={(deleted) => {
            if (deleted) {
              setNotice(`${removing.name} (#${removing.id}) silindi.`);
              if (editing?.id === removing.id) setEditing(null);
              // Silme başarılı olunca liste API'den yeniden alınır; sayfa yenilense de geri gelmez.
              members.reload();
            }
            setRemoving(null);
          }}
        />
      )}
    </>
  );
}
