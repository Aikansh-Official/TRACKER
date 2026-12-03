import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Chats, FileText, Plus, ArrowsClockwise } from '@phosphor-icons/react';
import { api } from '../api.js';

const subjectsPath = '/study/subjects';

function SubjectForm({ initialName = '', busy, onSave, onCancel, label }) {
  const [name, setName] = useState(initialName);
  return <form className="study-inline-form" onSubmit={event => { event.preventDefault(); onSave(name); }}>
    <label>Subject name<input autoFocus required maxLength={80} value={name} onChange={event => setName(event.target.value)}/></label>
    <div className="study-actions"><button className="study-primary" disabled={busy}>{busy ? 'Saving…' : label}</button><button className="study-secondary" type="button" disabled={busy} onClick={onCancel}>Cancel</button></div>
  </form>;
}

function NoteForm({ note, busy, onSave, onCancel }) {
  const [title, setTitle] = useState(note?.title || '');
  const [text, setText] = useState(note?.text || '');
  const [error, setError] = useState('');
  const importVersion = useRef(0);
  const noteText = useRef(null);

  async function importText(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const request = ++importVersion.current;
    setError('');
    try {
      if (!/\.txt$/i.test(file.name) || file.size > 48000) throw new Error('Choose a plain-text file of up to 48 KB.');
      const content = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()).trim();
      if (request !== importVersion.current) return;
      if (!content || content.includes('\0') || content.length > 12000) throw new Error('Choose a UTF-8 text file with 1–12,000 characters.');
      setText(content); setTitle(current => current || file.name.replace(/\.txt$/i, '').slice(0, 120));
      noteText.current?.focus();
    } catch (issue) { if (request === importVersion.current) setError(issue instanceof TypeError ? 'The file must be UTF-8 plain text.' : issue.message); }
  }
  return <form className="study-inline-form" onSubmit={event => { event.preventDefault(); onSave({ title, text }); }}>
    <label>Note title<input autoFocus required maxLength={120} value={title} onChange={event => setTitle(event.target.value)}/></label>
    <label>Note text<textarea ref={noteText} required maxLength={12000} rows={7} value={text} onChange={event => { importVersion.current++; setText(event.target.value); }}/></label>
    {!text && <label className="study-import">Or import a plain-text file (.txt)<input type="file" accept=".txt,text/plain" onChange={importText}/></label>}
    {error && <p className="study-error" role="alert">{error}</p>}
    <div className="study-actions"><button className="study-primary" disabled={busy}>{busy ? 'Saving…' : 'Save note'}</button><button className="study-secondary" type="button" disabled={busy} onClick={onCancel}>Cancel</button></div>
  </form>;
}


function SubjectWorkspace({ id, token, onBack, onOpenChat }) {
  const path = `${subjectsPath}/${id}`;
  const [subject, setSubject] = useState(null);
  const [editor, setEditor] = useState(null);
  const [rename, setRename] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loadKey, setLoadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const writing = useRef(false);

  useEffect(() => {
    let current = true;
    setLoading(true);
    api(path, { token, cache: false }).then(({ subject: data }) => { if (current) setSubject(data); }, issue => { if (current) setError(issue.message); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [path, token, loadKey]);

  async function write(url, method, body, onSaved) {
    if (writing.current) return;
    writing.current = true; setBusy(true); setError('');
    try { onSaved(await api(url, { token, method, body })); }
    catch (issue) { setError(issue.message); }
    finally { writing.current = false; setBusy(false); }
  }

  function refresh() { setError(''); setLoadKey(key => key + 1); }
  function saveNote(data) {
    const edited = editor !== 'new';
    write(`${path}/notes${edited ? `/${editor}` : ''}`, edited ? 'PATCH' : 'POST', { ...data, revision: subject.revision }, ({ subject: updated }) => { setSubject(updated); setEditor(null); });
  }
  const revision = subject?.revision;
  return <>
    <button className="study-back" onClick={onBack}><ArrowLeft size={18} aria-hidden="true"/> All subjects</button>
    {loading && <p role="status">Loading subject…</p>}
    {error && <div className="study-error"><p role="alert">{error}</p><button className="study-link" onClick={refresh} disabled={loading || busy}>Refresh subject</button></div>}
    {subject && <>
      <header className="study-heading">
        <div><h1>{subject.name}</h1><p>{subject.noteCount} {subject.noteCount === 1 ? 'note' : 'notes'}</p></div>
        <div className="study-actions">
          <button className="study-secondary" onClick={refresh} disabled={busy || loading} aria-label="Refresh subject"><ArrowsClockwise size={19}/></button>
          <button className="study-primary" disabled={busy || loading} onClick={() => { setRename(false); setEditor('new'); }}><Plus size={18} aria-hidden="true"/> Add note</button>
        </div>
      </header>
      <div className="study-layout">
        <section className="study-panel" aria-labelledby="study-notes-title">
          <h2 id="study-notes-title"><FileText size={21} aria-hidden="true"/> Notes</h2>
          {!subject.notes.length && !editor && <p>Add your first note to build a source library for this subject.</p>}
          {editor && <NoteForm key={editor} note={subject.notes.find(note => note.id === editor)} busy={busy || loading} onSave={saveNote} onCancel={() => setEditor(null)}/>}
          <div className="study-note-list">{subject.notes.map(note => <details id={`study-note-${note.id}`} key={note.id}>
            <summary>{note.title}</summary>
            <p className="study-note-text">{note.text}</p>
            <div className="study-actions">
              <button className="study-link" disabled={busy || loading} onClick={() => { setRename(false); setEditor(note.id); }}>Edit note</button>
              <button className="study-link study-danger" disabled={busy || loading} onClick={() => {
                if (window.confirm(`Delete “${note.title}”?`)) write(`${path}/notes/${note.id}`, 'DELETE', { revision }, ({ subject: updated }) => { setSubject(updated); setEditor(null); });
              }}>Delete note</button>
            </div>
          </details>)}</div>
          <details className="study-settings">
            <summary>Subject settings</summary>
            {rename ? <SubjectForm initialName={subject.name} busy={busy || loading} label="Save name" onCancel={() => setRename(false)} onSave={name => write(path, 'PATCH', { name, revision }, ({ subject: updated }) => { setSubject(updated); setRename(false); })}/> :
              <div className="study-actions">
                <button className="study-link" onClick={() => { setEditor(null); setRename(true); }}>Rename subject</button>
                <button className="study-link study-danger" disabled={busy || loading} onClick={() => {
                  if (window.confirm(`Delete “${subject.name}” and all its notes?`)) write(path, 'DELETE', { revision }, onBack);
                }}>Delete subject</button>
              </div>}
          </details>
        </section>
        <section className="study-panel" aria-labelledby="subject-study-chat">
          <h2 id="subject-study-chat"><Chats size={21} aria-hidden="true"/> Study chat</h2>
          <p>Ask a question about this subject and check the source passages.</p>
          <button className="study-secondary" onClick={() => onOpenChat({ id, name: subject.name })}>Open study chat</button>
        </section>
      </div>
    </>}
  </>;
}

export default function StudyPage({ token, initialSubject, onOpenChat }) {
  const [subjects, setSubjects] = useState([]);
  const [selected, setSelected] = useState(initialSubject?.id || '');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loadKey, setLoadKey] = useState(0);
  const writing = useRef(false);

  useEffect(() => {
    if (selected) return;
    let current = true;
    setError(''); setLoading(true);
    api(`${subjectsPath}?page=${page}`, { token, cache: false }).then(result => {
      if (!current) return;
      if (page > 1 && !result.subjects.length) { setPage(page - 1); return; }
      setSubjects(result.subjects); setHasMore(result.hasMore);
    }, issue => { if (current) setError(issue.message); }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [token, page, selected, loadKey]);

  async function addSubject(name) {
    if (writing.current) return;
    writing.current = true; setBusy(true); setError('');
    try {
      const { subject } = await api(subjectsPath, { token, method: 'POST', body: { name } });
      setAdding(false); setSelected(subject.id);
    } catch (issue) { setError(issue.message); }
    finally { writing.current = false; setBusy(false); }
  }

  return <main className="workspace-page study-page">{selected ?
    <SubjectWorkspace key={selected} id={selected} token={token} onOpenChat={onOpenChat} onBack={() => setSelected('')}/> :
    <>
      <header className="study-heading"><div><h1>Subjects</h1><p>Keep your study notes together by subject.</p></div><button className="study-primary" onClick={() => setAdding(true)} disabled={adding || busy}><Plus size={18} aria-hidden="true"/> Add subject</button></header>
      {adding && <SubjectForm label="Create subject" busy={busy} onCancel={() => setAdding(false)} onSave={addSubject}/>}
      {error && <div className="study-error"><p role="alert">{error}</p>{!adding && <button className="study-link" onClick={() => setLoadKey(key => key + 1)}>Try again</button>}</div>}
      {loading ? <p role="status">Loading subjects…</p> : !error && subjects.length === 0 && !adding ? <div className="study-panel study-empty"><BookOpen size={27} aria-hidden="true"/><h2>No subjects yet</h2><p>Add a subject, then save a note to search or ask about later.</p></div> : null}
      {subjects.length > 0 && <ul className="study-subject-list">{subjects.map(subject => <li key={subject.id}><button onClick={() => { setAdding(false); setSelected(subject.id); }}>
        <BookOpen size={22} aria-hidden="true"/><strong>{subject.name}</strong><span>{subject.noteCount} {subject.noteCount === 1 ? 'note' : 'notes'}</span>
      </button></li>)}</ul>}
      {(hasMore || page > 1) && <div className="study-actions study-pagination"><button className="study-secondary" disabled={page === 1 || loading} onClick={() => setPage(page - 1)}>Previous</button><button className="study-secondary" disabled={!hasMore || loading} onClick={() => setPage(page + 1)}>Next</button></div>}
    </>}
  </main>;
}
