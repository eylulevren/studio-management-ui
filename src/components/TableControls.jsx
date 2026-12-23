// [Armanio] Sıralanabilir başlık ve sayfa düğmeleri; useTable ile birlikte kullanılır.
import Icon from './Icon.jsx';

export function SortHeader({ table, column, children }) {
  const active = table.sort === column;
  return <th aria-sort={active ? (table.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
    <button type="button" className={`sort-button ${active ? 'is-active' : ''}`} onClick={() => table.toggleSort(column)}>
      {children}<span className="sort-arrow" aria-hidden="true">{active ? (table.dir === 'asc' ? '▲' : '▼') : '↕'}</span>
    </button>
  </th>;
}

export function Pager({ table, label = 'kayıt' }) {
  if (table.total === 0) return null;
  const first = (table.page - 1) * table.pageSize + 1;
  const last = Math.min(table.page * table.pageSize, table.total);
  return <nav className="pager" aria-label="Sayfalar">
    <span className="muted">{first}–{last} / {table.total} {label}</span>
    {table.pageCount > 1 && <div className="pager-buttons">
      <button type="button" className="icon-button" aria-label="Önceki sayfa" disabled={table.page === 1} onClick={() => table.setPage(table.page - 1)}><Icon name="chevronLeft" size={18} /></button>
      <span aria-current="page">{table.page} / {table.pageCount}</span>
      <button type="button" className="icon-button" aria-label="Sonraki sayfa" disabled={table.page === table.pageCount} onClick={() => table.setPage(table.page + 1)}><Icon name="chevronRight" size={18} /></button>
    </div>}
  </nav>;
}
