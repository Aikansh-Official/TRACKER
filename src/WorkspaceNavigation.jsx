import { Books, CalendarDots, ChartBar, Chats, Moon, Repeat, Smiley, Sun } from '@phosphor-icons/react';
export const workspaceNavigation = [
  ['Plan', CalendarDots],
  ['Subjects', Books],
  ['Chat', Chats],
  ['Overview', ChartBar],
  ['Routines', Repeat],
  ['Mood', Smiley],
];

export function ThemeToggle({ dark, onToggle, className }) {
  const Icon = dark ? Sun : Moon;
  return <button type="button" className={className} onClick={onToggle} aria-label={`Switch to ${dark ? 'light' : 'dark'} mode`}>
    <Icon aria-hidden="true" size={19} weight="bold"/>
  </button>;
}
