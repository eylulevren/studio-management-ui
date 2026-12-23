// [Armanio] Tablolar için arama, sıralama ve sayfalama. Durum adresin sorgu kısmında tutulur
// (ör. #members?q=ali&sort=name&dir=desc&p=2): sayfa yenilense veya bağlantı paylaşılsa da aynı görünüm açılır.
import { useEffect, useMemo, useState } from 'react';

const collator = new Intl.Collator('tr-TR', { numeric: true, sensitivity: 'base' });

function readQuery() {
  const [, query = ''] = window.location.hash.slice(1).split('?');
  return new URLSearchParams(query);
}

export default function useTable(rows, { search, sorters, defaultSort, defaultDir = 'asc', pageSize = 10 }) {
  const [initial] = useState(readQuery);
  const [term, setTermState] = useState(initial.get('q') || '');
  const [sort, setSort] = useState(sorters[initial.get('sort')] ? initial.get('sort') : defaultSort);
  const [dir, setDir] = useState(initial.get('dir') === 'desc' ? 'desc' : initial.get('dir') === 'asc' ? 'asc' : defaultDir);
  const [page, setPage] = useState(Math.max(1, Number(initial.get('p')) || 1));

  // replaceState hashchange tetiklemez; sayfa yeniden kurulmaz, yalnızca adres güncellenir.
  useEffect(() => {
    const [base] = window.location.hash.slice(1).split('?');
    const query = new URLSearchParams();
    if (term) query.set('q', term);
    if (sort !== defaultSort || dir !== defaultDir) { query.set('sort', sort); query.set('dir', dir); }
    if (page > 1) query.set('p', page);
    const next = `#${base}${query.size ? `?${query}` : ''}`;
    if (next !== window.location.hash) window.history.replaceState(null, '', next);
  }, [term, sort, dir, page, defaultSort, defaultDir]);

  // Aynı sayfanın bağlantısına yeniden tıklanınca (ör. menüden "Üyeler") arama ve sıralama yeni adrese göre sıfırlanır.
  useEffect(() => {
    const pageOf = () => window.location.hash.slice(1).split('?')[0];
    const ownPage = pageOf();
    const sync = () => {
      if (pageOf() !== ownPage) return;
      const query = readQuery();
      setTermState(query.get('q') || '');
      setSort(sorters[query.get('sort')] ? query.get('sort') : defaultSort);
      setDir(['asc', 'desc'].includes(query.get('dir')) ? query.get('dir') : defaultDir);
      setPage(Math.max(1, Number(query.get('p')) || 1));
    };
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [sorters, defaultSort, defaultDir]);

  const filtered = useMemo(() => {
    const needle = term.trim().replace(/^#/, '').toLocaleLowerCase('tr-TR');
    const list = needle ? (rows || []).filter((row) => search(row, needle)) : [...(rows || [])];
    const value = sorters[sort];
    if (value) list.sort((a, b) => {
      const x = value(a); const y = value(b);
      const result = typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(String(x ?? ''), String(y ?? ''));
      return dir === 'asc' ? result : -result;
    });
    return list;
  }, [rows, term, sort, dir, search, sorters]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pageCount);
  return {
    term,
    setTerm: (value) => { setTermState(value); setPage(1); },
    sort, dir,
    toggleSort: (key) => {
      if (key === sort) setDir(dir === 'asc' ? 'desc' : 'asc');
      else { setSort(key); setDir('asc'); }
      setPage(1);
    },
    page: current, setPage, pageCount, pageSize,
    total: filtered.length,
    visible: filtered.slice((current - 1) * pageSize, current * pageSize),
  };
}
