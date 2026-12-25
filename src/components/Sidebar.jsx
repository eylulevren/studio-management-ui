// Sol menü bağlantılarını gösterir ve açık sayfayı işaretler.
// [Armanio] Marka adı, Haftalık Takvim ve Raporlar bağlantıları eklendi.
import Icon from './Icon.jsx';
import { getToken } from '../api.js';
import { logout } from '../services/auth.service.js';

export const navigation = [
  ['home', 'Genel Bakış', 'home'],
  ['sessions', 'Ders Programı', 'calendar'],
  ['week', 'Haftalık Takvim', 'week'],
  ['members', 'Üyeler', 'members'],
  ['registrations', 'Ders Kayıtları', 'registrations'],
  ['dues', 'Aidatlar', 'dues'],
  ['reports', 'Raporlar', 'report'],
  ['rooms', 'Salonlar', 'room'],
  ['trainers', 'Eğitmenler', 'trainers'],
  ['lessons', 'Ders Türleri', 'lessons'],
];

// [Armanio] Menüde olmayan ama başlığı olan sayfalar (ör. #attendance/3) ve hangi menü öğesinin altında sayıldıkları.
const hiddenPages = { attendance: ['Yoklama', 'week'] };
export const pageTitle = (page) => navigation.find(([id]) => id === page)?.[1] || hiddenPages[page]?.[0] || 'Sayfa bulunamadı';
const activeId = (page) => hiddenPages[page]?.[1] || page;

export default function Sidebar({ page, onNavigate, open }) {
  return <aside id="main-navigation" className={`sidebar ${open ? 'is-open' : ''}`}>
    <a className="brand" href="#home" onClick={onNavigate}>
      <span className="brand-name">ARMANIO</span>
      <span className="brand-caption">Dans Akademisi</span>
    </a>
    <nav aria-label="Ana menü">
      {navigation.map(([id, label, icon]) => <a key={id} href={`#${id}`} onClick={onNavigate} aria-current={activeId(page) === id ? 'page' : undefined} className={activeId(page) === id ? 'active' : ''}>
        <Icon name={icon} size={19} /><span>{label}</span>
      </a>)}
    </nav>
    {getToken() && <button type="button" className="button secondary logout-button" onClick={logout}>Çıkış yap</button>}
  </aside>;
}
