import { useEffect, useRef, useState } from 'react';
import { ArrowUp, BookOpen, Chats } from '@phosphor-icons/react';
import { api } from '../api.js';

const subjectsPath = '/study/subjects';

export default function StudyChatPage({ token, initialSubject, onOpenSubjects }) {
  const [subjects, setSubjects] = useState([]);
  const [provider, setProvider] = useState(null);
  const [selected, setSelected] = useState(initialSubject || null);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setListError('');
    api(`${subjectsPath}?page=${page}`, { token, cache: false })
      .then(result => {
        if (!current) return;
        setSubjects(result.subjects);
        setHasMore(result.hasMore);
        setProvider(result.aiProvider);
      }, issue => { if (current) setListError(issue.message); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [token, page, retry]);
  const choices = selected && !subjects.some(subject => subject.id === selected.id) ? [selected, ...subjects] : subjects;

  return <main className="workspace-page study-page study-chat">
    <header className="study-heading">
      <div><h1>Study chat</h1><p>Ask a question and read the notes behind the answer.</p></div>
    </header>
    <section className="study-panel study-chat-panel" aria-label="Study conversation">
      <div className="study-chat-subject">
        <div className="study-chat-picker">
          <label htmlFor="study-chat-subject">Subject</label>
          <select id="study-chat-subject" value={selected?.id || ''} disabled={loading || !!listError} onChange={event => setSelected(choices.find(subject => subject.id === event.target.value) || null)}>
            <option value="">Choose a subject</option>
            {choices.map(subject => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
          </select>
        </div>
        {selected && <button className="study-link" onClick={() => onOpenSubjects(selected)}><BookOpen size={18} aria-hidden="true"/> Open notes</button>}
        {(page > 1 || hasMore) && <div className="study-actions">
          <button className="study-secondary" disabled={loading || page === 1} onClick={() => setPage(current => current - 1)}>Previous subjects</button>
          <button className="study-secondary" disabled={loading || !hasMore} onClick={() => setPage(current => current + 1)}>More subjects</button>
        </div>}
      </div>
      {loading && <p role="status">Loading subjects…</p>}
      {listError && <div className="study-error"><p role="alert">{listError}</p><button className="study-link" onClick={() => setRetry(count => count + 1)}>Try again</button></div>}
      {!loading && !listError && !selected && <div className="study-chat-empty">
        <Chats size={28} aria-hidden="true"/>
        <h2>{subjects.length ? 'Choose a subject to start' : 'Add a subject first'}</h2>
        <p>{subjects.length ? 'Each answer uses passages from the subject you choose.' : 'Add a subject and save a note to give Chat a source.'}</p>
        {!subjects.length && <button className="study-primary" onClick={() => onOpenSubjects()}>Go to Subjects</button>}
      </div>}
      {selected && !listError && <Conversation key={selected.id} subject={selected} token={token} provider={provider}/>}
    </section>
  </main>;
}

function Conversation({ subject, token, provider }) {
  const [turns, setTurns] = useState([]);
  const [draft, setDraft] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const requestPending = useRef(false);
  const nextTurn = useRef(0);
  const lastReply = useRef(null);

  useEffect(() => { if (turns.length) lastReply.current?.scrollIntoView({ block: 'nearest' }); }, [turns]);

  async function ask(event) {
    event.preventDefault();
    const question = draft.trim();
    if (!question || requestPending.current) return;
    requestPending.current = true;
    setBusy(true);
    setError('');
    try {
      const previousQuestions = turns.slice(-2).map(turn => turn.question.slice(0, 250));
      const result = await api(`${subjectsPath}/${subject.id}/ask`, {
        token, method: 'POST', body: { question, previousQuestions, shareWithAi: Boolean(provider && consent) },
      });
      const turn = { id: nextTurn.current++, question, ...result };
      setTurns(previous => [...previous.slice(-19), turn]);
      setDraft('');
    } catch (issue) { setError(issue.message); }
    finally { requestPending.current = false; setBusy(false); setConsent(false); }
  }

  return <>
    {turns.length > 0 ? <>
      <div className="study-chat-tools"><button className="study-link" type="button" disabled={busy} onClick={() => { setTurns([]); setConsent(false); setError(''); }}>New chat</button></div>
      <div className="study-chat-log" role="log" aria-label="Messages">
        {turns.map(turn => <article className="study-chat-turn" key={turn.id}>
          <div className="study-chat-prompt"><strong>You</strong><p>{turn.question}</p></div>
          <div className="study-chat-reply">
            <strong>{turn.answer ? 'Study answer' : 'Note search'}</strong>
            {turn.answer && <p className="study-answer-text">{turn.answer}</p>}
            {turn.message && <p>{turn.message}</p>}
            {turn.sources.length > 0 && <details open={!turn.answer || undefined}>
              <summary>{turn.sources.length} {turn.sources.length === 1 ? 'source passage' : 'source passages'}</summary>
              <ol>{turn.sources.map(source => <li key={source.id}>
                <strong>{source.title}</strong><small>Paragraph {source.paragraph}</small><blockquote>{source.excerpt}</blockquote>
              </li>)}</ol>
            </details>}
          </div>
        </article>)}
        <span ref={lastReply}/>
      </div>
    </> : <div className="study-chat-empty"><Chats size={28} aria-hidden="true"/><h2>Ask about {subject.name}</h2><p>Try a question about a term or topic in your notes.</p></div>}
    <form className="study-chat-form" onSubmit={ask} aria-busy={busy}>
      <label>Your question<textarea rows={2} required maxLength={500} disabled={busy} value={draft} onChange={event => setDraft(event.target.value)} placeholder="What would you like to understand?"/></label>
      {provider ? <label className="study-consent"><input type="checkbox" checked={consent} disabled={busy} onChange={event => setConsent(event.target.checked)}/><span>Ask {provider} to answer using matching passages and recent questions from this chat.</span></label> :
        <p className="study-hint">Note search is available. AI answers are off.</p>}
      {error && <p className="study-error" role="alert">{error}</p>}
      <button className="study-primary" disabled={busy || !draft.trim()}><ArrowUp size={18} aria-hidden="true"/>{busy ? 'Finding an answer…' : provider && consent ? 'Ask with AI' : 'Find passages'}</button>
    </form>
  </>;
}
