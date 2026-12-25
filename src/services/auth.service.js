// [Armanio] Giriş ve çıkış.
import { request, setToken } from '../api.js';

export async function login(password) {
  const data = await request('/api/auth/login', { method: 'POST', body: { password } });
  setToken(data.token);
}

export function logout() {
  setToken('');
  window.location.reload();
}
