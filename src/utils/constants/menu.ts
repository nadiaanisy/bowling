import type { NavigationGroup } from '../type';
import {
  Activity,
  BarChart3,
  CalendarDays,
  LayoutDashboard,
  SlidersHorizontal,
  Trophy,
  TrendingUp,
  UserRound,
  UsersRound,
  Settings2,
} from 'lucide-react';

export const navigationGroups: NavigationGroup[] = [
  {
    label: 'Overview',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        icon: LayoutDashboard,
        available: true,
      },
    ],
  },
  {
    label: 'League',
    items: [
      {
        id: 'hdc',
        label: 'Handicap',
        icon: SlidersHorizontal,
        available: true,
      },
      {
        id: 'teams',
        label: 'Teams',
        icon: UsersRound,
        available: true,
      },
      {
        id: 'players',
        label: 'Players',
        icon: UserRound,
        available: true,
      },
      {
        id: 'timetable',
        label: 'Timetable',
        icon: CalendarDays,
        available: true,
      },
      {
        id: 'scores',
        label: 'Scores',
        icon: Trophy,
        available: true,
      },
      { id: 'settings', label: 'Settings', icon: Settings2 },
    ],
  },
  {
    label: 'Insights',
    items: [
      {
        id: 'statistics',
        label: 'Statistics',
        icon: BarChart3,
        available: true,
      },
      {
        id: 'analytics',
        label: 'Analytics',
        icon: Activity,
        available: true,
      },
      {
        id: 'forecast',
        label: 'Forecast',
        icon: TrendingUp,
      },
    ],
  },
];
