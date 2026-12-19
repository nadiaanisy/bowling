import { useEffect } from 'react';
import ScoresMatchList from './MatchList';
import ScoreSelectors from './Selectors';
import { SharedHeader } from '../SharedHeader';
import { UseHook } from '../../utils/hooks';
import {
  getBlocksByLeague,
  getAllMatchesDataByWeekAndBlock,
  getAllMatchesGroupedByMatchAndBlock,
  getWeeksByBlocks,
  getHandicapSettings,
} from '../../utils/api/get';
import ImportRecapDialog from './ImportRecapDialog';
import {
  Card,
  CardContent
} from '../../components/card';
import { createPlayerFromScores } from '../../functions/scores';
import type { LeagueBlock } from '../../utils/interfaces';
import AddScorePlayerDialog from './AddScorePlayerDialog';
import { Button } from '../../components/button';
import { RefreshCw } from 'lucide-react';

export default function Scores() {
  const {
    scoresRefreshKey,
    setScoresRefreshKey,
    weekStatuses,
    setWeekStatuses,
    savingMatchIndex,
    setSavingMatchIndex,
    savingMatchButtonKey,
    setSavingMatchButtonKey,
    scoreBlockNumber: blockNumber,
    weekInScores,
    scores,
    activePlayers,
    scoreBlocksData: blocksData,
    weeksAvailable,
    isLoadingScores: isLoadingSkeleton,
    selectedPlayerDropdown,
    playerScores,
    savedMatches,
    selectedLeague,
    listOfLeaguesByUser,
    setScoreBlockNumber: setBlockNumber,
    setWeekInScores,
    setScores,
    setActivePlayers,
    setScoreBlocksData: setBlocksData,
    setWeeksAvailable,
    setIsLoadingScores: setIsLoadingSkeleton,
    setSelectedPlayerDropdown,
    setPlayerScores,
    setSavedMatches,
    scoresLoadError,
    setScoresLoadError,
    scorePlayerDialogOpen,
    setScorePlayerDialogOpen,
    scorePlayerTeamId,
    setScorePlayerTeamId,
    scorePlayerName,
    setScorePlayerName,
    scorePlayerType,
    setScorePlayerType,
    scorePlayerGender,
    setScorePlayerGender,
    isCreatingScorePlayer,
    setIsCreatingScorePlayer,
    scoreHandicapSettings,
    setScoreHandicapSettings,
  } = UseHook();

  const isSavingScores = savingMatchIndex !== null;

  const selectedLeagueData = listOfLeaguesByUser.find(
    (league) => String(league.id) === String(selectedLeague),
  );

  useEffect(() => {
    let cancelled = false;
    if (!selectedLeague) {
      setScoreHandicapSettings([]);
      return;
    }
    void getHandicapSettings(selectedLeague)
      .then((settings) => {
        if (!cancelled) setScoreHandicapSettings(settings);
      })
      .catch((error) => {
        if (!cancelled) {
          setScoreHandicapSettings([]);
          setScoresLoadError(
            error instanceof Error
              ? error.message
              : 'Unable to load handicap settings.',
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedLeague, setScoreHandicapSettings, setScoresLoadError]);

  const gamesPerWeek = Math.max(
    1,
    Number(
      selectedLeagueData?.games_per_week ??
        selectedLeagueData?.setup_config?.games_per_week ??
        3,
    ),
  );

  const playersPerGame = Math.max(
    1,
    Number(
      selectedLeagueData?.players_per_game ??
        selectedLeagueData?.setup_config?.players_per_game ??
        1,
    ),
  );

  const blindScore = Math.max(
    0,
    Number(selectedLeagueData?.setup_config?.blind_score ?? 0),
  );

  const scorePlayerTeam = scores
    .flatMap((match) => [match.team1, match.team2])
    .find((team) => String(team.id) === String(scorePlayerTeamId));

  useEffect(() => {
    const loadBlocks = async () => {
      if (!selectedLeague) return;

      setIsLoadingSkeleton(true);

      let blockslist: LeagueBlock[];
      try {
        blockslist = await getBlocksByLeague(selectedLeague);
      } catch (error) {
        setScoresLoadError(
          error instanceof Error
            ? error.message
            : 'Unable to load score blocks.',
        );
        setIsLoadingSkeleton(false);
        return;
      }

      setBlocksData(blockslist);

      if (blockslist.length > 0) {
        setBlockNumber((current: number | null) => {
          const currentExists = blockslist.some(
            (block) => String(block.id) === String(current),
          );

          return currentExists ? current : Number(blockslist[0].id);
        });
      } else {
        setBlockNumber(null);
        setWeeksAvailable([]);
        setWeekInScores('');
        setScores([]);
      }

      setIsLoadingSkeleton(false);
    };

    void loadBlocks();
  }, [
    selectedLeague,
    setIsLoadingSkeleton,
    setScoresLoadError,
    setBlocksData,
    setBlockNumber,
    setWeeksAvailable,
    setWeekInScores,
    setScores,
  ]);

  useEffect(() => {
    const loadWeeks = async () => {
      if (!selectedLeague || !blockNumber) {
        setWeeksAvailable([]);
        return;
      }

      try {
        const weekslist = await getWeeksByBlocks(blockNumber, selectedLeague);
        setWeeksAvailable(weekslist);
        const matchesByBlock =
          await getAllMatchesGroupedByMatchAndBlock(selectedLeague);
        const blockMatches = matchesByBlock[`block${blockNumber}`] ?? [];
        const statuses = Object.fromEntries(
          weekslist.map((week) => {
            const matches = blockMatches.filter(
              (match) => Number(match.week_number) === week,
            );
            const scored = matches.filter((match) => match.hasScore).length;
            const status: 'complete' | 'partial' | 'needed' =
              matches.length > 0 && scored === matches.length
                ? 'complete'
                : scored > 0
                  ? 'partial'
                  : 'needed';
            return [week, status];
          }),
        ) as Record<number, 'complete' | 'partial' | 'needed'>;
        setWeekStatuses(statuses);
      } catch (error) {
        setScoresLoadError(
          error instanceof Error
            ? error.message
            : 'Unable to load scheduled weeks.',
        );
      }
    };

    void loadWeeks();
  }, [
    blockNumber,
    selectedLeague,
    setWeeksAvailable,
    setWeekStatuses,
    setWeekInScores,
    setScoresLoadError,
  ]);

  useEffect(() => {
    if (weekInScores && !weeksAvailable.includes(Number(weekInScores)))
      setWeekInScores('');
  }, [weekInScores, weeksAvailable, setWeekInScores]);

  useEffect(() => {
    const loadScores = async () => {
      if (!selectedLeague || !blockNumber || !weekInScores) {
        setScores([]);
        return;
      }

      setIsLoadingSkeleton(true);
      setScoresLoadError('');
      try {
        const matches = await getAllMatchesDataByWeekAndBlock(
          weekInScores,
          blockNumber,
          selectedLeague,
        );
        setScores(matches);
        setSavedMatches([]);
      } catch (error) {
        setScores([]);
        setScoresLoadError(
          error instanceof Error ? error.message : 'Unable to load scores.',
        );
      } finally {
        setIsLoadingSkeleton(false);
      }
    };

    void loadScores();
  }, [
    weekInScores,
    blockNumber,
    selectedLeague,
    scoresRefreshKey,
    setScores,
    setSavedMatches,
    setIsLoadingSkeleton,
    setScoresLoadError,
  ]);

  useEffect(() => {
    if (!weekInScores) return;
    const week = Number(weekInScores);
    if (!scores.length) return;
    const scored = scores.filter((match: any) => match.hasScore).length;
    const status =
      scored === scores.length ? 'complete' : scored > 0 ? 'partial' : 'needed';
    setWeekStatuses((current) => ({ ...current, [week]: status }));
  }, [scores, weekInScores]);

  useEffect(() => {
    if (!scores || !Array.isArray(scores) || scores.length === 0) {
      setPlayerScores({});
      setActivePlayers({});
      return;
    }

    setPlayerScores((current: any) => {
      const next = { ...current };
      scores.forEach((match: any, matchIndex: number) => {
        if (
          !match.team1.scoreEntered &&
          !match.team2.scoreEntered &&
          !match.scoreState?.draftTeams
        )
          return;
        const currentMatch = next[matchIndex] ?? { team1: {}, team2: {} };
        const nextMatch = {
          ...currentMatch,
          team1: { ...currentMatch.team1 },
          team2: { ...currentMatch.team2 },
        };
        [1, 2].forEach((teamNum) => {
          const team = match[`team${teamNum}`];
          if (!team?.scoreEntered) return;
          team.players.forEach((player: any) => {
            if (player.scratch === undefined && player.totalWHdc === undefined)
              return;
            const playerScore: any = { hdc: String(player.hdc ?? 0) };
            for (let gameIndex = 1; gameIndex <= gamesPerWeek; gameIndex++) {
              playerScore[`game${gameIndex}`] = String(
                player[`g${gameIndex}`] ?? '',
              );
            }
            nextMatch[`team${teamNum}`][player.id] = playerScore;
          });
        });
        (['team1', 'team2'] as const).forEach((teamKey) => {
          const draftRows = [
            ...(match.scoreState?.draftTeams?.[teamKey] ?? []),
          ].sort(
            (left: any, right: any) => left.order_index - right.order_index,
          );
          draftRows.forEach((draftPlayer: any) => {
            const playerScore: Record<string, string> = {
              hdc: String(draftPlayer.hdc ?? 0),
            };
            Array.from({ length: gamesPerWeek }, (_, gameIndex) => {
              const gameKey = `g${gameIndex + 1}`;
              playerScore[`game${gameIndex + 1}`] = String(
                draftPlayer.games?.[gameKey] ?? '',
              );
            });
            nextMatch[teamKey][draftPlayer.player_id] = playerScore;
          });
        });
        next[matchIndex] = nextMatch;
      });
      return next;
    });

    setActivePlayers((current: any) => {
      const next = { ...current };
      scores.forEach((match: any, matchIndex: number) => {
        if (
          !match.team1.scoreEntered &&
          !match.team2.scoreEntered &&
          !match.scoreState?.draftTeams
        )
          return;
        const currentMatch = next[matchIndex] ?? { team1: [], team2: [] };
        const nextMatch = {
          ...currentMatch,
          team1: [...(currentMatch.team1 ?? [])],
          team2: [...(currentMatch.team2 ?? [])],
        };
        [1, 2].forEach((teamNum) => {
          const team = match[`team${teamNum}`];
          if (!team?.scoreEntered) return;
          nextMatch[`team${teamNum}`] = team.players
            .filter(
              (player: any) =>
                player.scratch !== undefined || player.totalWHdc !== undefined,
            )
            .map((player: any) => player.id);
        });
        (['team1', 'team2'] as const).forEach((teamKey) => {
          const draftRows = [
            ...(match.scoreState?.draftTeams?.[teamKey] ?? []),
          ].sort(
            (left: any, right: any) => left.order_index - right.order_index,
          );
          if (draftRows.length) {
            nextMatch[teamKey] = draftRows.map(
              (player: any) => player.player_id,
            );
          }
        });
        next[matchIndex] = nextMatch;
      });
      return next;
    });
  }, [scores, gamesPerWeek, setActivePlayers, setPlayerScores]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <SharedHeader
            title="Score Input"
            description="Enter and manage scores for each week"
          />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex flex-col items-end gap-1">
            <ImportRecapDialog
              disabled={isSavingScores}
              selectedLeague={selectedLeague}
              weekNumber={weekInScores}
              blockId={blockNumber}
              blockLabel={
                blocksData.find(
                  (block) => String(block.id) === String(blockNumber),
                )?.number ?? null
              }
              matches={scores}
              gamesPerWeek={gamesPerWeek}
              playersPerGame={playersPerGame}
              blindScore={blindScore}
              setupConfig={selectedLeagueData?.setup_config ?? {}}
              onImported={(refreshed) => {
                setScores(refreshed);
                setSavedMatches(
                  refreshed.flatMap((match: any, index: number) =>
                    match.hasScore ? [index] : [],
                  ),
                );
              }}
            />
            {(!blockNumber || !weekInScores) && (
              <span className="text-right text-xs text-amber-300">
                Select a block and week before importing.
              </span>
            )}
          </div>
          <Button
            variant="outline"
            onClick={() => setScoresRefreshKey((key) => key + 1)}
            disabled={
              isSavingScores ||
              isLoadingSkeleton ||
              !selectedLeague ||
              !blockNumber ||
              !weekInScores
            }
            className="gap-2 border-white/10 bg-white/[0.03] text-slate-200 hover:bg-white/[0.08]"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoadingSkeleton ? 'animate-spin' : ''}`}
            />
            Refresh
          </Button>
        </div>
      </div>

      {scoresLoadError && (
        <Card className="mt-5 border-destructive/40">
          <CardContent className="flex items-center justify-between gap-4 py-4">
            <p className="text-sm text-destructive" role="alert">
              {scoresLoadError}
            </p>
            <Button variant="outline" onClick={() => setScoresLoadError('')}>
              Dismiss
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="mt-5">
        <ScoreSelectors
          disabled={isSavingScores}
          blockNumber={blockNumber}
          weekInScores={weekInScores}
          blocksData={blocksData}
          weeksAvailable={weeksAvailable}
          weekStatuses={weekStatuses}
          setBlockNumber={setBlockNumber}
          setWeekInScores={setWeekInScores}
          setScores={setScores}
          setActivePlayers={setActivePlayers}
        />

        {isLoadingSkeleton ? (
          <Card style={{ marginTop: 48 }}>
            <CardContent className="py-8 text-center text-muted-foreground">
              Loading scheduled matches…
            </CardContent>
          </Card>
        ) : scores && scores.length > 0 ? (
          <ScoresMatchList
            scores={scores}
            weekInScores={weekInScores}
            gamesPerWeek={gamesPerWeek}
            playersPerGame={playersPerGame}
            blindScore={blindScore}
            activePlayers={activePlayers}
            selectedPlayerDropdown={selectedPlayerDropdown}
            playerScores={playerScores}
            savedMatches={savedMatches}
            selectedLeague={selectedLeague}
            blockNumber={blockNumber}
            setActivePlayers={setActivePlayers}
            setSelectedPlayerDropdown={setSelectedPlayerDropdown}
            setPlayerScores={setPlayerScores}
            setScores={setScores}
            setSavedMatches={setSavedMatches}
            onAddPlayer={(team: any) => {
              setScorePlayerTeamId(String(team.id));
              setScorePlayerName('');
              setScorePlayerType('regular');
              setScorePlayerGender('');
              setScorePlayerDialogOpen(true);
            }}
            setupConfig={selectedLeagueData?.setup_config ?? {}}
            handicapSettings={scoreHandicapSettings}
            savingMatchIndex={savingMatchIndex}
            setSavingMatchIndex={setSavingMatchIndex}
            savingMatchButtonKey={savingMatchButtonKey}
            setSavingMatchButtonKey={setSavingMatchButtonKey}
          />
        ) : (
          <Card style={{ marginTop: 48 }}>
            <CardContent className="pt-6">
              {weekInScores ? (
                <p className="text-center text-muted-foreground">
                  No matches scheduled for Week {weekInScores}
                </p>
              ) : (
                <p className="text-center text-muted-foreground">
                  Please select a week to view match scores.
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </div>
      <AddScorePlayerDialog
        open={scorePlayerDialogOpen}
        onOpenChange={setScorePlayerDialogOpen}
        teamName={scorePlayerTeam?.name ?? 'team'}
        allowSubstitutes={
          selectedLeagueData?.setup_config?.allow_substitutes === true
        }
        playerName={scorePlayerName}
        setPlayerName={setScorePlayerName}
        playerType={scorePlayerType}
        setPlayerType={setScorePlayerType}
        gender={scorePlayerGender}
        setGender={setScorePlayerGender}
        saving={isCreatingScorePlayer}
        onSubmit={(event) => {
          event.preventDefault();
          void createPlayerFromScores({
            name: scorePlayerName,
            teamId: scorePlayerTeamId,
            leagueId: selectedLeague,
            type: scorePlayerType,
            gender: scorePlayerGender,
            week: weekInScores,
            blockId: blockNumber,
            setScores,
            setCreating: setIsCreatingScorePlayer,
            onCreated: () => setScorePlayerDialogOpen(false),
          });
        }}
      />
    </div>
  );
}
