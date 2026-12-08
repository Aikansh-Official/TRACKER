import { useRef } from 'react';
import { Archive, CaretDown, Clock, Info, SignOut, X } from '@phosphor-icons/react';
import { workspaceNavigation, ThemeGlyph } from './WorkspaceNavigation.jsx';

const primary = workspaceNavigation.slice(0, 3);
const more = [...workspaceNavigation.slice(3), ['Pending', Clock], ['Archive', Archive], ['About', Info]];

export default function WorkspaceShell({ children, active, onNavigate, dark, onTheme, onSignOut, user, tools }) {
  const menu = useRef(null);

  function go(page) {
    menu.current?.close();
    onNavigate(page);
  }

  function links(pages, showIcons = false) {
    return pages.map(([name, Icon]) => (
      <a key={name} href={`#${name}`} aria-current={active === name ? 'page' : undefined} onClick={() => go(name)}>
        {showIcons && <Icon aria-hidden="true" size={19}/>}
        {name}
      </a>
    ));
  }

  return <div className={`workspace-shell study-shell ${dark ? 'dark' : ''}`}>
    <a className="workspace-skip" href="#workspace-content" onClick={event => {
      event.preventDefault();
      document.getElementById('workspace-content')?.focus();
    }}>Skip to content</a>
    <header className="workspace-masthead">
      <a className="public-brand" href="#Plan" aria-label="TRACKER Plan" onClick={() => go('Plan')}>TRACKER</a>
      <nav className="workspace-main-links" aria-label="Main pages">{links(primary)}</nav>
      <div className="workspace-masthead-actions">
        {tools}
        <button className="workspace-theme" onClick={onTheme} aria-label={`Switch to ${dark ? 'light' : 'dark'} mode`}><ThemeGlyph dark={dark}/></button>
        <button className="workspace-tools-trigger" data-current={more.some(([name]) => name === active) || undefined}
          onClick={() => menu.current?.showModal()} aria-haspopup="dialog" aria-controls="workspace-menu">
          More <CaretDown aria-hidden="true" size={13}/>
        </button>
      </div>
    </header>
    <dialog ref={menu} id="workspace-menu" className="workspace-tools-dialog" aria-labelledby="workspace-tools-heading"
      onClick={event => { if (event.target === event.currentTarget) menu.current?.close(); }}>
      <div className="workspace-tools-panel">
        <header>
          <h2 id="workspace-tools-heading">Workspace tools</h2>
          <button className="workspace-tools-close" onClick={() => menu.current?.close()} autoFocus aria-label="Close workspace tools"><X aria-hidden="true" size={19}/></button>
        </header>
        <nav aria-label="More tools">{links(more, true)}</nav>
        <footer>
          <span>{user?.name || 'Your account'}</span>
          <button type="button" onClick={onSignOut}><SignOut aria-hidden="true" size={18}/> Sign out</button>
        </footer>
      </div>
    </dialog>
    <div className="workspace-page-container" id="workspace-content" tabIndex={-1}>{children}</div>
  </div>;
}
