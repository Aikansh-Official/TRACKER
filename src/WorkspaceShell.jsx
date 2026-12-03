import { useEffect, useRef, useState } from 'react';
import { Archive, Clock, Info, List, SignOut, X } from '@phosphor-icons/react';
import { TrackerWordmark } from './components/AccountEntry.jsx';
import { workspaceNavigation, ThemeGlyph } from './WorkspaceNavigation.jsx';

const primary = workspaceNavigation.slice(0, 3);
const more = [...workspaceNavigation.slice(3), ['Pending', Clock], ['Archive', Archive], ['About', Info]];
const mobileQuery = '(max-width:850px)';

export default function WorkspaceShell({ children, active, onNavigate, dark, onTheme, onSignOut, user, tools }) {
  const sidebar = useRef(null);
  const menuButton = useRef(null);
  const [mobile, setMobile] = useState(() => window.matchMedia(mobileQuery).matches);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const query = window.matchMedia(mobileQuery);
    const update = () => { setMobile(query.matches); setOpen(false); };
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    if (!open || !mobile) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    sidebar.current?.querySelector('button')?.focus();
    return () => { document.body.style.overflow = previous; menuButton.current?.focus(); };
  }, [open, mobile]);

  function go(page) { onNavigate(page); setOpen(false); }
  function keepFocus(event) {
    if (!open || !mobile) return;
    if (event.key === 'Escape') { event.preventDefault(); setOpen(false); }
    if (event.key !== 'Tab') return;
    const controls = [...sidebar.current.querySelectorAll('a,button')].filter(node => node.getClientRects().length);
    const first = controls[0];
    const last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
  const links = pages => pages.map(([name, Glyph]) => <a key={name} href={`#${name}`} className={active === name ? 'is-active' : undefined} aria-current={active === name ? 'page' : undefined} onClick={() => go(name)}><Glyph size={19} aria-hidden="true"/><span>{name}</span></a>);

  return <div className={`workspace-shell study-shell ${dark ? 'dark' : ''}`}>
    <a className="workspace-skip" href="#workspace-content" onClick={event => { event.preventDefault(); document.getElementById('workspace-content')?.focus(); }}>Skip to content</a>
    {open && mobile && <button tabIndex={-1} className="workspace-nav-backdrop" aria-label="Close navigation" onClick={() => setOpen(false)}/>}
    <aside ref={sidebar} role={mobile && open ? 'dialog' : undefined} aria-modal={mobile && open ? true : undefined}
      inert={mobile && !open ? true : undefined} aria-label="Workspace navigation" onKeyDown={keepFocus}
      className={`workspace-sidebar ${open ? 'is-open' : ''}`} id="workspace-sidebar">
      <button className="workspace-nav-close" aria-label="Close navigation" onClick={() => setOpen(false)}><X size={20}/></button>
      <a className="study-brand-link" href="#Plan" onClick={() => go('Plan')}><TrackerWordmark/></a>
      <nav aria-label="Main navigation">{links(primary)}</nav>
      <nav className="study-more-nav" aria-label="More tools">{links(more)}</nav>
      <div className="workspace-account">
        <span className="workspace-avatar" aria-hidden="true">{user?.name?.slice(0, 1).toUpperCase() || 'T'}</span>
        <span><strong>{user?.name || 'Your account'}</strong></span>
        <button onClick={onSignOut} aria-label="Sign out"><SignOut size={19}/></button>
      </div>
    </aside>
    <div className="workspace-body" inert={mobile && open ? true : undefined}>
      <header className="workspace-topbar">
        <button ref={menuButton} className="workspace-menu" onClick={() => setOpen(true)} aria-label="Open navigation" aria-expanded={open} aria-controls="workspace-sidebar"><List size={23}/></button>
        <span className="study-topbar-brand"><TrackerWordmark/></span>
        <strong className="study-topbar-page">{active}</strong>
        <div className="workspace-top-actions">{tools}<button className="workspace-theme" onClick={onTheme} aria-label={`Switch to ${dark ? 'light' : 'dark'} mode`}><ThemeGlyph dark={dark}/></button></div>
      </header>
      <nav className="study-mobile-nav" aria-label="Main pages">{links(primary)}</nav>
      <div className="workspace-page-container" id="workspace-content" tabIndex={-1}>{children}</div>
    </div>
  </div>;
}
