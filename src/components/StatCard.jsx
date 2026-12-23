// Verilen başlığı ve sayıyı bir özet kartında gösterir; veri istemez.
import Icon from './Icon.jsx';
export default function StatCard({ label, value, icon, href, tone }) {
  return <a className={`stat-card glass tone-${tone}`} href={href}>
    <span className="stat-label">{label}</span>
    <span className="stat-icon"><Icon name={icon} size={26}/></span>
    <strong className="stat-value">{value}</strong>
  </a>;
}
