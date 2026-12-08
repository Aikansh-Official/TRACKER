import { Books, CalendarDots, ChartBar, Chats, Moon, Repeat, Smiley, Sun } from '@phosphor-icons/react';
export const workspaceNavigation = [
  ['Plan', CalendarDots],
  ['Subjects', Books],
  ['Chat', Chats],
  ['Overview', ChartBar],
  ['Routines', Repeat],
  ['Mood', Smiley],
];

export function ThemeGlyph({ dark }) { return dark ? <Sun aria-hidden="true" size={19} weight="bold"/> : <Moon aria-hidden="true" size={19} weight="bold"/>; }
