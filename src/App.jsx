// Adresin # işaretinden sonraki kısmına göre görüntülenecek sayfayı seçer.
// Örnek: #dues/5 → page = "dues", memberId = "5". Üye numarası sayfaya bu şekilde gönderilir.
import { Fragment, useEffect, useState } from 'react';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import { pageTitle } from './components/Sidebar.jsx';
import HomePage from './pages/HomePage.jsx';
import CatalogPage from './pages/CatalogPage.jsx';
import SessionsPage from './pages/SessionsPage.jsx';
import MembersPage from './pages/MembersPage.jsx';
import MemberRecordsPage from './pages/MemberRecordsPage.jsx';
import DuesPage from './pages/DuesPage.jsx';
import ReportsPage from './pages/ReportsPage.jsx';
import WeekPage from './pages/WeekPage.jsx';
import AttendancePage from './pages/AttendancePage.jsx';
import LoginPage from './pages/LoginPage.jsx';

export default function App() {
  const [route, setRoute] = useState(window.location.hash.slice(1) || 'home');
  const [locked, setLocked] = useState(false);
  // [Armanio] Sesli komutla kayıt değişince açık sayfa yeniden kurulup veriyi tekrar alır.
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const refresh = () => setVersion((v) => v + 1);
    window.addEventListener('voice-changed', refresh);
    return () => window.removeEventListener('voice-changed', refresh);
  }, []);
  useEffect(() => {
    const lock = () => setLocked(true);
    window.addEventListener('auth-required', lock);
    return () => window.removeEventListener('auth-required', lock);
  }, []);
  useEffect(() => {
    const navigate = () => { setRoute(window.location.hash.slice(1) || 'home'); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);
  // [Armanio] "?" sonrası tablo arama/sıralama/sayfa bilgisidir (useTable); sayfa seçimini etkilemez.
  const [path] = route.split('?');
  const [page, memberId] = path.split('/');
  useEffect(() => { document.title = `${pageTitle(page)} · Armanio`; }, [page, locked]);
  let content;
  if (page === 'home') content = <HomePage/>;
  else if (['rooms', 'trainers', 'lessons'].includes(page)) content = <CatalogPage key={page} kind={page}/>;
  else if (page === 'sessions') content = <SessionsPage key={path} startCreating={memberId === 'new'}/>;
  else if (page === 'week') content = <WeekPage/>;
  else if (page === 'members') content = <MembersPage key={path} startCreating={memberId === 'new'}/>;
  else if (page === 'registrations') content = <MemberRecordsPage key={path} memberId={memberId}/>;
  else if (page === 'dues') content = <DuesPage key={path} memberId={/^\d+$/.test(memberId || '') ? memberId : undefined} show={['pending', 'overdue'].includes(memberId) ? memberId : undefined}/>;
  else if (page === 'reports') content = <ReportsPage tab={memberId}/>;
  else if (page === 'attendance' && /^\d+$/.test(memberId || '')) content = <AttendancePage key={path} sessionId={Number(memberId)}/>;
  else content = <section className="panel form-panel glass"><h1>Sayfa bulunamadı</h1><a href="#home" className="button primary">Genel Bakış’a dön</a></section>;
  if (locked) return <LoginPage onLogin={() => setLocked(false)}/>;
  return <DashboardLayout page={page}><Fragment key={version}>{content}</Fragment></DashboardLayout>;
}
