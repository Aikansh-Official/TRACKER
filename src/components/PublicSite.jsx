import { useEffect, useSyncExternalStore } from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import AccountEntry from './AccountEntry.jsx';
import HeroSphere from './HeroSphere.jsx';
import { workspaceNavigation, ThemeToggle } from '../WorkspaceNavigation.jsx';

function subscribeToHash(update) {
  window.addEventListener('hashchange', update);
  return () => window.removeEventListener('hashchange', update);
}

const readHash = () => window.location.hash.slice(1);

function PublicNavigation({ landing, dark, onTheme }) {
  return <header className="public-header">
    <a className="public-brand" href="#" aria-label="TRACKER home">TRACKER</a>
    <nav aria-label="TRACKER">
      {workspaceNavigation.slice(0, 3).map(([name]) => <a key={name} href={`#${name}`}>{name}</a>)}
    </nav>
    <div className="public-actions">
      <ThemeToggle className="public-theme" dark={dark} onToggle={onTheme}/>
      {landing && <a className="public-sign-in" href="#signin">Sign in</a>}
      <a className="public-pill" href={landing ? '#signup' : '#'}>
        {landing ? 'Get started' : 'Home'} <ArrowRight size={16} aria-hidden="true"/>
      </a>
    </div>
  </header>;
}

export default function PublicSite({ dark, onTheme, onAuthenticated, initialError, destination }) {
  const route = useSyncExternalStore(subscribeToHash, readHash);
  const redirect = destination(route);
  const register = route === 'signup';
  const landing = !register && route !== 'signin' && !redirect;

  useEffect(() => {
    if (landing) window.scrollTo(0, 0);
  }, [landing]);

  if (!landing) return <div className="public-site public-account">
    <PublicNavigation dark={dark} onTheme={onTheme}/>
    <AccountEntry
      key={route}
      register={register}
      onAuthenticated={session => onAuthenticated(session, redirect)}
      initialError={register ? '' : initialError}
    />
  </div>;

  return <div className="public-site public-landing">
    <PublicNavigation landing dark={dark} onTheme={onTheme}/>
    <main className="opening-hero" aria-labelledby="opening-heading">
      <div className="opening-copy">
        <h1 id="opening-heading">
          <span>Ideas <em>at</em></span>
          <span>full</span>
          <span>resolution.</span>
        </h1>
        <p>Plan your day, organize your subjects, and find answers in your own notes.</p>
      </div>
      <HeroSphere/>
      <a className="public-pill opening-cta" href="#signup">
        Get started with your day <ArrowRight size={19} aria-hidden="true"/>
      </a>
    </main>
  </div>;
}
