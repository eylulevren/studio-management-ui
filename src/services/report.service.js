// [Armanio] Tahsilat raporu. Toplamlar API'de hesaplanır; arayüz yalnızca gösterir.
import { request } from '../api.js';

export function getCollectionReport({ type, date }, options) {
  return request(`/api/reports/getCollectionReport?type=${type}&date=${date}`, options);
}
