// Oturum listesini tablonun satırlarına dönüştürür; kendi başına API isteği göndermez.
// [Armanio] onDelete verilirse her satırda Sil düğmesi görünür.
import { dateLabel } from '../api.js';
import Icon from './Icon.jsx';
export default function ScheduleTable({ sessions, showDate = false, onEdit, onDelete }) {
  const actions = onEdit || onDelete;
  return <div className="table-scroll" role="region" aria-label="Ders programı tablosu" tabIndex="0"><table className="card-table schedule-table"><thead><tr>{showDate && <th>Tarih</th>}<th>Saat</th><th>Ders</th><th>Salon</th><th>Eğitmen</th>{actions && <th><span className="sr-only">İşlem</span></th>}</tr></thead><tbody>{sessions.map((session) => <tr key={session.id}>
    {showDate && <td data-label="Tarih" className="nowrap">{dateLabel(session.date)}</td>}
    <td data-label="Saat"><span className="time-pill">{session.time.replace('.', ':')}</span></td>
    <td data-label="Ders" className="lesson-name">{session.lesson}</td>
    <td data-label="Salon">{session.room}</td>
    <td data-label="Eğitmen"><span className="trainer-chip">{session.trainer}</span></td>
    {actions && <td><div className="row-actions">
      {onEdit && <button className="text-button" aria-label={`${session.lesson}, ${session.time} oturumunu düzenle`} onClick={() => onEdit(session)}><Icon name="edit" size={16} /> Düzenle</button>}
      <a className="text-button" href={`#attendance/${session.id}`}><Icon name="check" size={16} /> Yoklama</a>
      {onDelete && <button className="text-button danger-text" aria-label={`${session.lesson}, ${session.time} oturumunu sil`} onClick={() => onDelete(session)}><Icon name="trash" size={16} /> Sil</button>}
    </div></td>}
  </tr>)}</tbody></table></div>;
}
