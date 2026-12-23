// Küçük ekranlarda üst çubuğu ve menüyü açıp kapatan düğmeyi gösterir.
import Icon from './Icon.jsx';

export default function Toolbar({ pageLabel, menuOpen, toggleMenu }) {
  return <header className="toolbar">
    <button id="menu-toggle" type="button" className="icon-button menu-button" aria-label={menuOpen ? 'Menüyü kapat' : 'Menüyü aç'} aria-expanded={menuOpen} aria-controls="main-navigation" onClick={toggleMenu}>
      <Icon name={menuOpen ? 'close' : 'menu'} />
    </button>
    <span className="toolbar-brand">ARMANIO</span>
    <strong className="toolbar-page">{pageLabel}</strong>
  </header>;
}
