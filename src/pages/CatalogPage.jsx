// Salon, eğitmen ve ders türlerini ortak bir liste yapısıyla gösterir.
// [Armanio] Her biri için ekleme, düzenleme ve silme eklendi. Salonda / eğitmende / ders türünde
// oturum varsa API 409 döndürür; onay penceresinde "önce oturumları taşıyın" mesajı görünür.
import { useNotice } from '../utils/toast.js';
import { useState } from 'react';
import { money } from '../api.js';
import {
  createLessonType, createRoom, deleteLessonType, deleteRoom, getLessonTypes, getRooms, updateLessonType, updateRoom,
} from '../services/catalog.service.js';
import { createTrainer, deleteTrainer, getTrainers, updateTrainer } from '../services/trainer.service.js';
import useResource from '../hooks/useResource.js';
import { PageHeading, Resource } from '../components/Feedback.jsx';
import EditForm, { amountField, labeledNameField } from '../components/EditForm.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Icon from '../components/Icon.jsx';

// Sayfa türüne göre başlık, servis fonksiyonları ve form alanları seçilir.
const catalogs = {
  rooms: {
    title: 'Salonlar',
    singular: 'salon',
    description: 'Dans derslerinin yapıldığı salonları ekleyin, adlarını düzenleyin.',
    icon: 'room',
    load: getRooms,
    fields: [labeledNameField('Salon adı'), { name: 'capacity', label: 'Kontenjan (kişi)', type: 'number', min: 0, max: 1000, step: 1, inputMode: 'numeric', help: 'Bir derse en çok kaç üye · Boş bırakılırsa sınırsız' }],
    empty: { name: '', capacity: '' },
    create: (values) => createRoom(values.name, values.capacity),
    update: (id, values) => updateRoom(id, values.name, values.capacity),
    remove: deleteRoom,
    guard: 'Bu salona bağlı oturum varsa (geçmiş dersler dahil) silinmez; önce Ders Programı’nda oturumları başka salona taşıyın.',
  },
  trainers: {
    title: 'Eğitmenler',
    singular: 'eğitmen',
    description: 'Eğitmen kadrosunu ve saatlik ders ücretlerini yönetin.',
    icon: 'trainers',
    load: getTrainers,
    fields: [labeledNameField('Eğitmen adı'), { ...amountField('hourlyFee', 'Saatlik ücret (₺)'), help: 'Yeni ücret bugünden itibaren geçerlidir; önceki derslerin hakedişi değişmez' }],
    empty: { name: '', hourlyFee: '' },
    create: createTrainer,
    update: updateTrainer,
    remove: deleteTrainer,
    guard: 'Programda dersi olan eğitmen silinmez; önce oturumları başka eğitmene verin.',
  },
  lessons: {
    title: 'Ders Türleri',
    singular: 'ders türü',
    description: 'Programda ve üye kayıtlarında kullanılan dans stilleri.',
    icon: 'lessons',
    load: getLessonTypes,
    fields: [labeledNameField('Ders türü adı')],
    empty: { name: '' },
    create: (values) => createLessonType(values.name),
    update: (id, values) => updateLessonType(id, values.name),
    remove: deleteLessonType,
    guard: 'Oturumlarda kullanılan veya üyelerin kayıtlı olduğu ders türü silinmez.',
  },
};

export default function CatalogPage({ kind }) {
  const config = catalogs[kind];
  const items = useResource(config.load);
  // editing: null = form kapalı, {} = yeni kayıt, {id,...} = düzenlenen kayıt
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [notice, setNotice] = useNotice();

  return <>
    <PageHeading title={config.title} description={config.description}>
      <button className="button secondary" onClick={items.reload}><Icon name="refresh" size={17} /> Yenile</button>
      <button className="button primary" onClick={() => { setEditing({}); setNotice(''); }}><Icon name="plus" size={18} /> Yeni {config.singular}</button>
    </PageHeading>
    {notice && <p className="success" role="status">{notice}</p>}
    {editing && <section className="panel form-panel glass">
      <h2>{editing.id ? `${editing.name} · düzenle` : `Yeni ${config.singular}`}</h2>
      <EditForm
        key={editing.id || 'new'}
        initial={editing.id ? Object.fromEntries(Object.keys(config.empty).map((key) => [key, editing[key] ?? ''])) : config.empty}
        fields={config.fields}
        label={editing.id ? 'Değişiklikleri kaydet' : 'Ekle'}
        onCancel={() => setEditing(null)}
        onSave={async (values) => {
          const saved = await (editing.id ? config.update(editing.id, values) : config.create(values));
          setEditing(null);
          setNotice(`${saved.name} kaydedildi.`);
          items.reload();
        }}
      />
    </section>}
    <Resource resource={items} empty={`Henüz ${config.singular} yok. “Yeni ${config.singular}” ile ilk kaydı ekleyin.`}>
      {(data) => <div className="catalog-grid">
        {data.map((item) => <article key={item.id} className="catalog-card glass">
          <span className="catalog-icon"><Icon name={config.icon} size={24} /></span>
          <h2>{item.name}</h2>
          {kind === 'trainers' && <p className="catalog-meta">{money(item.hourlyFee)} <small>/ saat</small></p>}
          {kind === 'rooms' && <p className="catalog-meta">{item.capacity ? <>{item.capacity} <small>kişilik</small></> : <small>Kontenjan sınırsız</small>}</p>}
          <p className="catalog-id">#{item.id}</p>
          <div className="row-actions">
            <button className="text-button" onClick={() => { setEditing(item); setNotice(''); window.scrollTo({ top: 0, behavior: 'smooth' }); }} aria-label={`${item.name} düzenle`}><Icon name="edit" size={16} /> Düzenle</button>
            <button className="text-button danger-text" onClick={() => setRemoving(item)} aria-label={`${item.name} sil`}><Icon name="trash" size={16} /> Sil</button>
          </div>
        </article>)}
      </div>}
    </Resource>
    {removing && <ConfirmDialog
      title={`${removing.name} silinsin mi?`}
      message={config.guard}
      onConfirm={() => config.remove(removing.id)}
      onClose={(deleted) => {
        if (deleted) { setNotice(`${removing.name} silindi.`); items.reload(); if (editing?.id === removing.id) setEditing(null); }
        setRemoving(null);
      }}
    />}
  </>;
}
