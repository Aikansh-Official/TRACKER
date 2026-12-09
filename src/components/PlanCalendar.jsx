import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { planningWeekStart, shiftPlanningDate } from '../planningModel.js';

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const parseDate = date => new Date(`${date}T12:00:00`);
export const formatPlanDate = date => parseDate(date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });

export default function PlanCalendar({ date, today, counts, onDate, monthView, countsReady }) {
  const selection = parseDate(date);
  const month = date.slice(0, 7);
  const first = parseDate(`${month}-01`);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const monthDates = Array.from({ length: days }, (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`);
  const weekStart = planningWeekStart(date);
  const visibleDates = monthView ? monthDates : weekdays.map((_, index) => shiftPlanningDate(weekStart, index));
  const monthCount = monthDates.reduce((total, day) => total + (counts.get(day) || 0), 0);
  const unit = monthView ? 'month' : 'day';

  const dateButton = value => {
    const day = parseDate(value);
    const count = counts.get(value) || 0;
    return <button type="button" className="plan-date" key={value} aria-pressed={date === value} aria-current={today === value ? 'date' : undefined}
      aria-label={`${formatPlanDate(value)}, ${count} ${count === 1 ? 'task' : 'tasks'}`} onClick={() => onDate(value)}>
      <span>{day.getDate()}</span>
      {monthView ? <small className="plan-month-count" aria-hidden="true">{count > 0 ? `${count} ${count === 1 ? 'task' : 'tasks'}` : ''}</small>
        : <i aria-hidden="true" className={count ? 'has-task' : undefined}/>}
    </button>;
  };

  return <aside className={`plan-calendar-panel ${monthView ? 'plan-month-calendar' : 'plan-day-calendar'}`} aria-label={monthView ? 'Month calendar' : 'Daily calendar'}>
    <header>
      <div>
        <h2 aria-live="polite">{monthView ? selection.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : 'Choose a day'}</h2>
        {monthView && countsReady && <p className="plan-month-summary">{monthCount} {monthCount === 1 ? 'task' : 'tasks'} this month</p>}
      </div>
      <div className="plan-date-arrows">
        <button aria-label={`Previous ${unit}`} onClick={() => onDate(shiftPlanningDate(date, -1, unit))}><CaretLeft size={17}/></button>
        <button aria-label={`Next ${unit}`} onClick={() => onDate(shiftPlanningDate(date, 1, unit))}><CaretRight size={17}/></button>
      </div>
    </header>
    <div className="plan-date-grid">
      {weekdays.map(day => <span className="plan-weekday" key={day}>{day}</span>)}
      {monthView && Array.from({ length: (first.getDay() + 6) % 7 }, (_, index) => <span key={`blank-${index}`} aria-hidden="true"/>)}
      {visibleDates.map(dateButton)}
    </div>
    <div className="plan-jump"><button className="study-secondary" onClick={() => onDate(today)}>Today</button><label>Jump to date<input aria-label="Jump to date" type="date" min="0001-01-01" max="9999-12-31" value={date} onChange={event => {
      if (event.target.validity.valid && event.target.value) onDate(event.target.value);
    }}/></label></div>
  </aside>;
}
