import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Eye, EyeSlash } from '@phosphor-icons/react';
import { api } from '../api.js';

export function TrackerWordmark() {
  return <span className="tracker-wordmark"><img src="/tracker-icon.svg" alt="" width="36" height="36"/>TRACKER</span>;
}

export default function AccountEntry({ onAuthenticated, initialError, register }) {
  const [showPassword, setShowPassword] = useState(false);
  const [health, setHealth] = useState('checking');
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const active = useRef(false);
  const title = useRef(null);

  const checkHealth = () => api('/health').then(
    () => { if (active.current) setHealth('online'); },
    () => { if (active.current) setHealth('offline'); },
  );
  useEffect(() => {
    active.current = true;
    title.current?.focus({ preventScroll: true });
    checkHealth();
    return () => { active.current = false; };
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (sending.current) return;
    sending.current = true;
    setError(''); setBusy(true);
    const fields = new FormData(event.currentTarget);
    const credentials = { email: fields.get('email').trim(), password: fields.get('password') };
    const body = register ? { ...credentials, name: fields.get('name').trim(), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone } : credentials;
    try {
      const session = await api(register ? '/auth/register' : '/auth/login', { method: 'POST', body });
      if (active.current) onAuthenticated(session);
    } catch (issue) { if (active.current) setError(issue.message); }
    finally {
      sending.current = false;
      if (active.current) setBusy(false);
    }
  }

  return <main className="account-entry">
    <section className="account-pane" aria-labelledby="account-title">
      <form className="account-form" onSubmit={submit}>
        <h1 id="account-title" ref={title} tabIndex={-1}>{register ? 'Create an account' : 'Sign in'}</h1>
        <p>{register ? 'Save your plans, subjects, and notes in one place.' : 'Open your planner and study notes.'}</p>
        <fieldset disabled={busy}>
          {register && <label>Name<input name="name" autoComplete="name" maxLength={120} required/></label>}
          <label>Email<input name="email" type="email" autoComplete="username" maxLength={254} required/></label>
          <div className="account-password">
            <label htmlFor="account-password">Password</label>
            <div>
              <input key={String(register)} id="account-password" name="password" type={showPassword ? 'text' : 'password'} required autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 8 : undefined} maxLength={72} aria-describedby={register ? 'password-help' : undefined}/>
              <button type="button" className="account-reveal" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeSlash size={20}/> : <Eye size={20}/>}</button>
            </div>
            {register && <small id="password-help">Use at least 8 characters.</small>}
          </div>
        </fieldset>
        {health === 'offline' && <p className="account-service" role="status">The account service is unavailable. <button type="button" onClick={checkHealth}>Check again</button></p>}
        {error && <p className="account-error" role="alert">{error}</p>}
        <button className="study-primary account-submit" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}{!busy && <ArrowRight size={18} aria-hidden="true"/>}</button>
        <div className="account-switch">{register ? 'Already have an account?' : 'New to TRACKER?'} <a href={register ? '#signin' : '#signup'}>{register ? 'Sign in' : 'Create an account'}</a></div>
      </form>
    </section>
  </main>;
}
