import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { shiftPlanningDate } from '../planningModel.js';

const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const parseDate = date => new Date(`${date}T12:00:00`);
export const formatPlanDate = date => parseDate(date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });

export default function PlanCalendar({ date, today, counts, onDate, fullMonth }) {
  const selection = parseDate(date);
  const month = date.slice(0, 7);
  const first = parseDate(`${month}-01`);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const monthDates = Array.from({ length: days }, (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`);
  const weekDates = dayNames.map((_, index) => shiftPlanningDate(date, index - selection.getDay()));

  function controls(unit, offset) {
    return <div className="plan-date-arrows">
      <button aria-label={`Previous ${unit}`} onClick={() => onDate(shiftPlanningDate(date, -offset, unit))}><CaretLeft size={17}/></button>
      <button aria-label={`Next ${unit}`} onClick={() => onDate(shiftPlanningDate(date, offset, unit))}><CaretRight size={17}/></button>
    </div>;
  }

  const dateButton = (value, showWeekday = false) => {
    const day = parseDate(value);
    const count = counts.get(value) || 0;
    return <button type="button" className="plan-date" key={value} aria-pressed={date === value} aria-current={today === value ? 'date' : undefined}
      aria-label={`${formatPlanDate(value)}, ${count} ${count === 1 ? 'task' : 'tasks'}`} onClick={() => onDate(value)}>
      {showWeekday && <small>{dayNames[day.getDay()]}</small>}
      <span>{day.getDate()}</span>
      <i aria-hidden="true" className={count ? 'has-task' : undefined}/>
    </button>;
  };

  return <aside className="plan-calendar-panel" aria-label="Planning calendar">
    <div className={`plan-month-calendar ${fullMonth ? 'is-expanded' : ''}`}>
      <header><h2 aria-live="polite">{selection.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>{controls('month', 1)}</header>
      <div className="plan-date-grid">
        {dayNames.map(day => <span className="plan-weekday" key={day}>{day}</span>)}
        {Array.from({ length: first.getDay() }, (_, index) => <span key={`blank-${index}`} aria-hidden="true"/>)}
        {monthDates.map(value => dateButton(value))}
      </div>
    </div>
    {!fullMonth && <div className="plan-week-strip">
      <header><h2 aria-live="polite">{selection.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>{controls('week', 7)}</header>
      <div className="plan-date-grid">{weekDates.map(value => dateButton(value, true))}</div>
    </div>}
    <div className="plan-jump"><button className="study-secondary" onClick={() => onDate(today)}>Today</button><label>Jump to date<input aria-label="Jump to date" type="date" min="0001-01-01" max="9999-12-31" value={date} onChange={event => {
      if (event.target.validity.valid && event.target.value) onDate(event.target.value);
    }}/></label></div>
  </aside>;
}
