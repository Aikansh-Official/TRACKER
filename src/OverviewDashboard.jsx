import { useRef, useState } from 'react';
import { CalendarBlank, ChartBar, CheckCircle, Clock, ArrowUpRight, Target, Smiley } from '@phosphor-icons/react';
import { localDateKey } from './api.js';

export default function OverviewDashboard({ quickAdd, tasks, percent, pendingCount, insights, error, loading, onNavigate, onAdd, onRetry, children, onToggle, tasksLoading, tasksError, onRetryTasks }) {
  const locks = useRef(new Set());
  const [busy, setBusy] = useState([]);
  async function toggleTask(task) {
    if (locks.current.has(task.id)) return;
    locks.current.add(task.id); setBusy([...locks.current]);
    try { await onToggle(task.id); } finally { locks.current.delete(task.id); setBusy([...locks.current]); }
  }
  const active = tasks.filter(task => !task.skipped);
  const complete = active.filter(task => task.done).length;
  const days = Array.from({length:7}, (_, index) => {
    const date = new Date(); date.setDate(date.getDate() - 6 + index);
    const key = localDateKey(date);
    const record = insights?.daily?.find(day => day.date === key && day.planned > 0);
    return { key, label:date.toLocaleDateString(undefined,{weekday:'short'}), score:record?.score ?? null };
  });
  const recorded = days.filter(day => day.score !== null);
  const average = recorded.length ? Math.round(recorded.reduce((sum,day) => sum + day.score,0)/recorded.length) : null;
  return <main className="executive-dashboard">
    <header className="executive-heading"><div><h1>Overview</h1><p>Your tasks for today and your recent progress.</p></div><div className="workspace-actions">{quickAdd}<button className="executive-primary" onClick={onAdd}>＋ Add task</button></div></header>
    <section className="executive-stats" aria-label="Today at a glance">{[[CalendarBlank,'Planned today',active.length,'Intentions for today'],[CheckCircle,'Completed',complete,'Small steps, real progress'],[ChartBar,'Daily progress',`${percent}%`,'Across active intentions'],[Clock,'Pending',pendingCount,'Complete or reschedule']].map(([Glyph,label,value,help]) => <article key={label}><div><span>{label}</span><Glyph size={20}/></div><strong>{tasksLoading && !tasks.length ? '—' : value}</strong><small>{help}</small>{label === 'Pending' && pendingCount > 0 && <button className="overview-pending-link" onClick={() => onNavigate('Pending')}>Review pending →</button>}</article>)}</section>
    {tasksError && <div className="manage-feedback is-error" role="alert"><span>{tasksError}</span><button onClick={onRetryTasks}>Retry tasks</button></div>}<div className="executive-main-grid"><section className="executive-panel"><header><div><h2>Today’s tasks</h2><p>Your next steps, in one place</p></div><button onClick={() => onNavigate('Today')}>View all <ArrowUpRight size={15}/></button></header><div className="executive-table-scroll"><table className="executive-task-table"><thead><tr><th>Intention</th><th>Type</th><th>Status</th></tr></thead><tbody>{[...tasks].sort((a,b) => Number(a.done || a.skipped) - Number(b.done || b.skipped)).slice(0,6).map(task => <tr key={task.id}><td><div className="overview-task-action"><button className={`overview-task-check ${task.done ? 'is-done' : ''}`} aria-label={`${task.done ? 'Reopen' : 'Complete'} ${task.title}`} disabled={busy.includes(task.id) || task.skipped} onClick={() => toggleTask(task)}>{task.done ? '✓' : ''}</button><button className="overview-task-open" onClick={() => onNavigate('Plan')}><span>{task.title}<small>{task.note}</small></span></button></div></td><td>{task.kind === 'quantity' ? 'Habit' : task.kind === 'special' ? 'Task' : task.kind === 'temporary' ? 'Goal' : 'Routine'}</td><td><span className={`executive-status ${task.done ? 'complete' : task.skipped ? 'resting' : ''}`}><i/>{task.done ? 'Completed' : task.skipped ? 'Resting' : 'To do'}</span></td></tr>)}</tbody></table></div>{tasksLoading && !tasks.length && <p role="status">Loading your day…</p>}{!tasks.length && !tasksLoading && !tasksError && <div className="executive-empty"><CheckCircle size={30}/><h3>Your next chapter starts here</h3><p>Add an intention to begin building your day.</p><button onClick={onAdd}>Add your first task →</button></div>}</section>
    <section className="executive-panel executive-performance"><header><div><h2>Consistency</h2><p>Last 7 days · saved records</p></div><ChartBar size={20}/></header>{error ? <div className="executive-empty"><p>History couldn’t be loaded.</p><button onClick={onRetry}>Try again</button></div> : loading ? <div className="executive-empty" role="status">Loading your history…</div> : <><div className="executive-average"><strong>{average === null ? '—' : `${average}%`}</strong><span>{recorded.length ? 'average completion' : 'No recorded days yet'}</span></div><div className="executive-bars" role="img" aria-label={days.map(day=>`${day.label}: ${day.score === null ? 'no record' : day.score + '%'}`).join(', ')}>{days.map(day => <div key={day.key}><div className="executive-bar-track"><i style={{height:`${day.score ?? 0}%`}}/><span>{day.score === null ? '—' : `${day.score}%`}</span></div><small>{day.label}</small></div>)}</div><p className="executive-chart-note">{recorded.length ? 'Consistency grows one day at a time.' : 'Your chart fills in as you track your routines.'}</p></>}<a className="executive-text-link" href="#overview-insights" onClick={event => { event.preventDefault(); document.getElementById('overview-insights')?.scrollIntoView({ block: 'start' }); document.getElementById('overview-insights')?.focus({ preventScroll: true }); }}>Explore insights <ArrowUpRight size={15}/></a></section></div>
    <section className="executive-shortcuts" aria-label="Workspace shortcuts">{[[Target,'Plan','Plan your day','Choose your priorities and protect your focus.'],[Smiley,'Mood','Check in with yourself','Make space for your mood, energy, and wellbeing.'],[Clock,'Pending','Finish or replan','Handle overdue work without losing its original date.']].map(([Glyph,page,title,description]) => <button key={page} onClick={() => onNavigate(page)}><Glyph size={23}/><span><strong>{title}</strong><small>{description}</small></span><ArrowUpRight size={18}/></button>)}</section>
    {children}
  </main>;
}
