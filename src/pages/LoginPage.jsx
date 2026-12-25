// [Armanio] API şifre istediğinde menü yerine bu ekran gösterilir.
import { useEffect } from 'react';
import EditForm from '../components/EditForm.jsx';
import { login } from '../services/auth.service.js';

const fields = [{ name: 'password', label: 'Şifre', type: 'password', required: true, autoComplete: 'current-password', autoFocus: true }];

export default function LoginPage({ onLogin }) {
  useEffect(() => { document.title = 'Giriş · Armanio'; }, []);
  return <main className="login-page">
    <section className="panel form-panel glass">
      <h1>Armanio Dans Akademisi</h1>
      <p className="muted">Devam etmek için yönetici şifresini girin.</p>
      <EditForm initial={{ password: '' }} fields={fields} label="Giriş yap" onSave={async ({ password }) => { await login(password); onLogin(); }} />
    </section>
  </main>;
}
