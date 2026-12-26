import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/card';
import { Trophy } from 'lucide-react';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { UseHook } from '../../utils/hooks';
import { Skeleton } from '../../components/skeleton';
import { DashboardData } from '../../utils/interfaces';

interface SummaryCardProps {
  label: string;
  value: number;
  isLoading: boolean;
  suffix?: string;
  description: string;
  icon: ReactNode;
}

interface BlockCardsProps {
  totalBlocks: number;
  dashboardData: DashboardData | null;
  matchesPerWeek: number;
  weeksPerBlock: number;
  isLoading: boolean;
  loadingBlockCount: number;
}

export function DashboardSummaryCard({
  label,
  value,
  isLoading,
  suffix = '',
  description,
  icon,
}: SummaryCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="h-full"
    >
      <Card className="h-full border-violet-300/10 bg-gradient-to-br from-[#17141d] to-[#121019]">
        <CardHeader className="flex flex-row items-start justify-between gap-3 pb-2">
          <div>
            <CardDescription className="text-sm text-slate-400">
              {label}
            </CardDescription>
            <CardTitle className="mt-1 text-3xl font-semibold text-white">
              {isLoading ? (
                <Skeleton className="h-9 w-14" />
              ) : (
                `${value}${suffix}`
              )}
            </CardTitle>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
            {icon}
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <p className="min-h-5 text-xs text-slate-400">
            {isLoading ? <Skeleton className="h-3 w-36" /> : description}
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export function DashboardBlockProgress({
  totalBlocks,
  dashboardData,
  matchesPerWeek,
  weeksPerBlock,
  isLoading,
  loadingBlockCount,
}: BlockCardsProps) {
  const { t } = UseHook();

  if (isLoading) {
    return (
      <>
        {Array.from({ length: Math.max(loadingBlockCount, 1) }).map(
          (_, index) => (
            <Card
              key={`progress-loading-${index}`}
              className="border-violet-300/10 bg-[#15121c]"
            >
              <CardHeader className="pb-3">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-8 w-32" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-3 w-full" />
              </CardContent>
            </Card>
          ),
        )}
      </>
    );
  }

  if (totalBlocks === 0) {
    return (
      <Card className="border-violet-300/10 bg-[#15121c] xl:col-span-2">
        <CardContent className="py-8 text-center">
          <p className="font-medium text-slate-200">
            {t('DASHBOARD.BLOCK_PROGRESS.NO_BLOCKS')}
          </p>
          <p className="mt-1 text-sm text-slate-400">
            {t('DASHBOARD.BLOCK_PROGRESS.NO_BLOCKS_DESCRIPTION')}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {Array.from({ length: totalBlocks }).map((_, index) => {
        const progressColors = [
          'from-fuchsia-500 to-violet-400',
          'from-cyan-500 to-blue-400',
          'from-emerald-500 to-teal-400',
          'from-amber-500 to-orange-400',
          'from-rose-500 to-pink-400',
        ];

        const block = dashboardData?.blocks?.[String(index + 1)];
        const total = block?.total ?? 0;
        const completed = block?.completed ?? 0;

        const scheduledWeeks =
          total > 0 && matchesPerWeek > 0
            ? Math.min(
              weeksPerBlock || Number.POSITIVE_INFINITY,
              Math.ceil(total / matchesPerWeek),
            )
            : 0;

        const progress =
          weeksPerBlock > 0
            ? Math.round((scheduledWeeks / weeksPerBlock) * 100)
            : 0;

        const blockNumber = String(index + 1);

        const weeksLabel = t('DASHBOARD.BLOCK_PROGRESS.WEEKS_PROGRESS')
          .replace('{{scheduled}}', String(scheduledWeeks))
          .replace(
            '{{total}}',
            weeksPerBlock > 0 ? String(weeksPerBlock) : '—',
          );

        const matchesLabel = t('DASHBOARD.BLOCK_PROGRESS.MATCHES_COMPLETED')
          .replace('{{completed}}', String(completed))
          .replace('{{total}}', String(total));

        return (
          <motion.div
            key={`progress-${index}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.08 + 0.12, duration: 0.25 }}
          >
            <Card className="border-violet-300/10 bg-[#15121c]">
              <CardContent className="flex items-center gap-4 p-4 sm:p-5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                  <Trophy className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <CardDescription className="text-xs text-slate-400">
                    {t('DASHBOARD.BLOCK_PROGRESS.TITLE').replace(
                      '{{number}}',
                      blockNumber,
                    )}
                  </CardDescription>

                  <CardTitle className="mt-1 text-xl font-semibold text-white">
                    {weeksLabel}
                    {weeksPerBlock > 0 && total > 0 ? ` (${progress}%)` : ''}
                  </CardTitle>

                  <p className="mt-1 text-xs text-slate-400">
                    {total > 0
                      ? matchesLabel
                      : t('DASHBOARD.BLOCK_PROGRESS.SCHEDULE_NOT_GENERATED')}
                  </p>
                </div>

                <div
                  role="progressbar"
                  aria-label={t('DASHBOARD.BLOCK_PROGRESS.ARIA_LABEL').replace(
                    '{{number}}',
                    blockNumber,
                  )}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress}
                  className="hidden h-2 w-24 shrink-0 overflow-hidden rounded-full bg-violet-950/80 sm:block lg:w-36"
                >
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${progressColors[index % progressColors.length]} transition-all`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );
      })}
    </>
  );
}
