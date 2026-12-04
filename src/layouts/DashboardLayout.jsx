import Sidebar from 
'../components/Sidebar.jsx';
import Toolbar from 
'../components/Toolbar.jsx';
import AppFooter from 
'../components/AppFooter.jsx';

// tool bar içeriğin başlığını üretir,başlığın menüye ve ana içeriye göre konumu ise layout sorumluluğudur.
//import satırları sadece adları kullanılabilir hale getirir.görünür sırayı jsx kodları belirler.

export default function DashboardLayout({ children }) {
  return (
    <div className="dashboard panel-layout">
      <Sidebar />
      <div className="panel-body">
        <Toolbar />
        <main>{children}</main>
        <AppFooter />
      </div>
    </div>
  );
}