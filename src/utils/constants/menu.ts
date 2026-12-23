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
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { NavigationGroup } from '../type';

export function useNavigationGroups(): NavigationGroup[] {
  const { t } = useTranslation();

  return useMemo(
    () => [
      {
        label: t('NAVIGATION.GROUPS.OVERVIEW'),
        items: [
          {
            id: 'dashboard',
            label: t('NAVIGATION.ITEMS.DASHBOARD'),
            icon: LayoutDashboard,
            available: true,
          },
        ],
      },
      {
        label: t('NAVIGATION.GROUPS.LEAGUE'),
        items: [
          {
            id: 'hdc',
            label: t('NAVIGATION.ITEMS.HANDICAP'),
            icon: SlidersHorizontal,
            available: true,
          },
          {
            id: 'teams',
            label: t('NAVIGATION.ITEMS.TEAMS'),
            icon: UsersRound,
            available: true,
          },
          {
            id: 'players',
            label: t('NAVIGATION.ITEMS.PLAYERS'),
            icon: UserRound,
            available: true,
          },
          {
            id: 'timetable',
            label: t('NAVIGATION.ITEMS.TIMETABLE'),
            icon: CalendarDays,
            available: true,
          },
          {
            id: 'scores',
            label: t('NAVIGATION.ITEMS.SCORES'),
            icon: Trophy,
            available: true,
          },
          {
            id: 'settings',
            label: t('NAVIGATION.ITEMS.SETTINGS'),
            icon: Settings2,
          },
        ],
      },
      {
        label: t('NAVIGATION.GROUPS.INSIGHTS'),
        items: [
          {
            id: 'statistics',
            label: t('NAVIGATION.ITEMS.STATISTICS'),
            icon: BarChart3,
            available: true,
          },
          {
            id: 'analytics',
            label: t('NAVIGATION.ITEMS.ANALYTICS'),
            icon: Activity,
            available: true,
          },
          {
            id: 'forecast',
            label: t('NAVIGATION.ITEMS.FORECAST'),
            icon: TrendingUp,
          },
        ],
      },
    ],
    [t],
  );
}
