import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/card';
import type { FormEvent } from 'react';
import { UseHook } from '../../utils/hooks';
import {
  Loader2,
  Save
} from 'lucide-react';
import { Input } from '../../components/input';
import { Label } from '../../components/label';
import { Button } from '../../components/button';
import { formatAverage } from '../../utils/functions/formatAverage';

interface MaximumHandicapProps {
  leagueId: string | number | null;
  menMaxHandicap: string;
  setMenMaxHandicap: (value: string) => void;
  womenMaxHandicap: string;
  setWomenMaxHandicap: (value: string) => void;
  isSavingConfig: boolean;
  onSaveConfig: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
}

export function MaximumHandicap({
  leagueId,
  menMaxHandicap,
  setMenMaxHandicap,
  womenMaxHandicap,
  setWomenMaxHandicap,
  isSavingConfig,
  onSaveConfig,
}: MaximumHandicapProps) {
  const { t, listOfLeaguesByUser } = UseHook();

  const selectedLeague = listOfLeaguesByUser.find(
    (league) => String(league.id) === String(leagueId),
  );

  const setup = selectedLeague?.setup_config ?? {};

  const enabled =
    setup.enable_handicap === true || setup.enable_handicap === 'true';

  const settingText = (value: unknown, suffix = '') =>
    value === null || value === undefined || value === ''
      ? t('HANDICAP.MAXIMUM.NOT_CONFIGURED')
      : `${String(value)}${suffix}`;

  const settingBoolean = (value: unknown) =>
    value === true || value === 'true' ? t('COMMON.ON') : t('COMMON.OFF');

  const baseAverage =
    setup.base_average === null ||
    setup.base_average === undefined ||
    setup.base_average === ''
      ? t('HANDICAP.MAXIMUM.NOT_CONFIGURED')
      : formatAverage(setup.base_average);

  return (
    <Card className="border-violet-300/10 bg-[#15121c]">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>{t('HANDICAP.MAXIMUM.TITLE')}</CardTitle>

          <span
            className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
              enabled
                ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
                : 'border-violet-300/15 bg-violet-500/10 text-violet-200'
            }`}
          >
            {enabled
              ? t('HANDICAP.MAXIMUM.ENABLED')
              : t('HANDICAP.MAXIMUM.DISABLED')}
          </span>
        </div>

        <CardDescription>{t('HANDICAP.MAXIMUM.DESCRIPTION')}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="rounded-xl border border-violet-300/10 bg-white/[0.02] p-3">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-violet-200">
            {t('HANDICAP.MAXIMUM.LEAGUE_SETUP_TITLE')}
          </p>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">
                {t('HANDICAP.MAXIMUM.CALCULATION')}
              </dt>
              <dd className="mt-0.5 font-medium">
                {settingText(setup.calculation_method)}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-muted-foreground">
                {t('HANDICAP.MAXIMUM.BASE_AVERAGE')}
              </dt>
              <dd className="mt-0.5 font-medium">{baseAverage}</dd>
            </div>

            <div>
              <dt className="text-xs text-muted-foreground">
                {t('HANDICAP.MAXIMUM.PERCENTAGE')}
              </dt>
              <dd className="mt-0.5 font-medium">
                {settingText(setup.handicap_percentage, '%')}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-muted-foreground">
                {t('HANDICAP.MAXIMUM.GAMES_TO_ESTABLISH_AVERAGE')}
              </dt>
              <dd className="mt-0.5 font-medium">
                {settingText(setup.games_for_average)}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-muted-foreground">
                {t('HANDICAP.MAXIMUM.ROUND_TO_WHOLE_PIN')}
              </dt>
              <dd className="mt-0.5 font-medium">
                {settingBoolean(setup.round_handicap)}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-muted-foreground">
                {t('HANDICAP.MAXIMUM.PROMOTED_BOWLERS')}
              </dt>
              <dd className="mt-0.5 font-medium">
                {settingBoolean(setup.promote_handicap)}
              </dd>
            </div>
          </dl>
        </div>

        <form onSubmit={onSaveConfig} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="men-max-handicap">
                {t('HANDICAP.MAXIMUM.MEN_MAX_HANDICAP')}
              </Label>

              <Input
                id="men-max-handicap"
                type="number"
                min="0"
                step="1"
                value={menMaxHandicap}
                onChange={(event) => setMenMaxHandicap(event.target.value)}
                disabled={isSavingConfig || leagueId === null}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="women-max-handicap">
                {t('HANDICAP.MAXIMUM.WOMEN_MAX_HANDICAP')}
              </Label>

              <Input
                id="women-max-handicap"
                type="number"
                min="0"
                step="1"
                value={womenMaxHandicap}
                onChange={(event) => setWomenMaxHandicap(event.target.value)}
                disabled={isSavingConfig || leagueId === null}
                required
              />
            </div>
          </div>

          <div>
            <Button
              type="submit"
              disabled={isSavingConfig || leagueId === null}
            >
              <Save className="mr-2 h-4 w-4" />

              {isSavingConfig ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('HANDICAP.MAXIMUM.SAVING')}
                </>
              ) : (
                t('HANDICAP.MAXIMUM.SAVE')
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
