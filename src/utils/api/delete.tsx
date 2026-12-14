import { recordTeamActivity } from './teamArchive';
import { recalculatePlayerScoreHistory } from './scoreHistory';
import { table } from '../constants/db';
import { catchError } from '../../functions/toasts';
import { supabase } from '../supabase/supabaseClient';
import {
  deleteHelper,
  getHelper
} from '../supabase/supabaseHelper';
import { errorToastStyle } from '../../functions/toast-styles';
import { toast } from 'sonner';

/* Deletes a league and all associated data from related tables. */
export const deleteLeagueWithData = async (
  leagueId: string | number,
): Promise<boolean | null> => {
  try {
    const { data, error } = await supabase.rpc('delete_league_atomic', {
      p_league_id: Number(leagueId),
    });

    if (error) {
      toast.error('Error deleting league: ' + error.message, errorToastStyle);
      return false;
    }

    if (data !== true) {
      toast.error('League was not deleted.', errorToastStyle);
      return false;
    }

    return true;
  } catch (err) {
    catchError('Error deleting league: ', err);
    return null;
  }
};

/* Deletes a single handicap setting from a league. */
export const deleteHandicapSetting = async (
  id: string | number,
  leagueId: string | number,
): Promise<boolean> => {
  try {
    const { data, error } = await deleteHelper(table.handicapSettings)
      .eq('id', id)
      .eq('league_id', leagueId)
      .select('id');

    if (error) {
      throw new Error(`Unable to delete handicap: ${error.message}`);
    }

    return (data?.length ?? 0) > 0;
  } catch (error) {
    throw error instanceof Error
      ? error
      : new Error('Unable to delete handicap.');
  }
};

/* Deletes multiple handicap settings from a league in bulk. */
export const deleteHandicapSettings = async (
  ids: Array<string | number>,
  leagueId: string | number,
): Promise<number> => {
  if (ids.length === 0) return 0;

  try {
    const { data, error } = await deleteHelper(table.handicapSettings)
      .in('id', ids)
      .eq('league_id', leagueId)
      .select('id');

    if (error) {
      throw new Error(`Unable to delete handicap rules: ${error.message}`);
    }

    return data?.length ?? 0;
  } catch (error) {
    throw error instanceof Error
      ? error
      : new Error('Unable to delete handicap rules.');
  }
};

/* Deletes multiple teams from a league and returns the IDs actually deleted. */
export const deleteTeamsFromLeague = async (
  teamIds: Array<string | number>,
  leagueId: string | number,
): Promise<Array<string | number>> => {
  const uniqueIds = Array.from(
    new Map(teamIds.map((id) => [String(id), id])).values(),
  );

  if (uniqueIds.length === 0) return [];

  try {
    const { data: teamsBeforeDeleteData } = await getHelper(
      table.teams,
      'id, name',
    )
      .in('id', uniqueIds)
      .eq('league_id', leagueId);
    const teamsBeforeDelete = (teamsBeforeDeleteData ??
      []) as unknown as Array<{
      id: string | number;
      name: string | null;
    }>;
    const { data: deletedTeams, error } = await deleteHelper(table.teams)
      .in('id', uniqueIds)
      .eq('league_id', leagueId)
      .select('id, name');

    if (error) {
      toast.error('Error deleting teams: ' + error.message, errorToastStyle);
      return [];
    }

    await Promise.all(
      (deletedTeams ?? []).map((team) =>
        recordTeamActivity(leagueId, null, 'team.deleted', {
          team_id: team.id,
          team_name:
            team.name ??
            teamsBeforeDelete.find(
              (entry) => String(entry.id) === String(team.id),
            )?.name ??
            null,
        }),
      ),
    );
    return (deletedTeams ?? []).map((team) => team.id as string | number);
  } catch (err) {
    catchError('Error deleting teams: ', err);
    return [];
  }
};
/* Deletes a single team from a league. */
export const deleteTeamFromLeague = async (
  teamId: string | number,
  leagueId: string | number,
): Promise<boolean | null> => {
  try {
    const { data: teamBeforeDeleteData } = await getHelper(
      table.teams,
      'id, name',
    )
      .eq('id', teamId)
      .eq('league_id', leagueId)
      .maybeSingle();
    const teamBeforeDelete = teamBeforeDeleteData as unknown as {
      id: string | number;
      name: string | null;
    } | null;
    const { data, error } = await deleteHelper(table.teams)
      .eq('id', teamId)
      .eq('league_id', leagueId)
      .select('id, name');

    if (error) {
      toast.error('Error deleting team: ' + error.message, errorToastStyle);
      return false;
    }

    if (data?.[0]) {
      await recordTeamActivity(leagueId, null, 'team.deleted', {
        team_id: data[0].id,
        team_name: data[0].name ?? teamBeforeDelete?.name ?? null,
      });
    }
    return (data?.length ?? 0) > 0;
  } catch (err) {
    catchError('Error deleting team: ', err);
    return null;
  }
};

/* Deletes a player from a team after verifying the team belongs to the league. */
export const deletePlayerFromTeam = async (
  playerId: string | number,
  teamId: string | number,
  leagueId: string | number,
): Promise<boolean | null> => {
  try {
    const { data: team, error: teamError } = await getHelper(table.teams, 'id')
      .eq('id', teamId)
      .eq('league_id', leagueId)
      .maybeSingle();

    if (teamError) {
      toast.error(
        'Error verifying team: ' + teamError.message,
        errorToastStyle,
      );
      return false;
    }

    if (!team) {
      toast.error(
        'The team does not belong to the selected league.',
        errorToastStyle,
      );
      return false;
    }

    const { data: deletedPlayers, error } = await deleteHelper(table.players)
      .eq('id', playerId)
      .eq('team_id', teamId)
      .eq('league_id', leagueId)
      .select('id, name');

    if (error) {
      toast.error('Error deleting player: ' + error.message, errorToastStyle);
      return false;
    }

    await Promise.all(
      (deletedPlayers ?? []).map((player) =>
        recordTeamActivity(leagueId, teamId, 'player.deleted', {
          player_id: player.id,
          player_name: player.name,
        }),
      ),
    );
    return (deletedPlayers?.length ?? 0) > 0;
  } catch (err) {
    catchError('Error deleting player: ', err);
    return null;
  }
};

/* Deletes multiple players from a team and returns the IDs actually deleted. */
export const deletePlayersFromTeam = async (
  playerIds: Array<string | number>,
  teamId: string | number,
  leagueId: string | number,
): Promise<Array<string | number>> => {
  const uniqueIds = Array.from(
    new Map(playerIds.map((id) => [String(id), id])).values(),
  );

  if (uniqueIds.length === 0) return [];

  try {
    const { data: team, error: teamError } = await getHelper(table.teams, 'id')
      .eq('id', teamId)
      .eq('league_id', leagueId)
      .maybeSingle();

    if (teamError) {
      toast.error(
        'Error verifying team: ' + teamError.message,
        errorToastStyle,
      );
      return [];
    }

    if (!team) {
      toast.error(
        'The team does not belong to the selected league.',
        errorToastStyle,
      );
      return [];
    }

    const { data: deletedPlayers, error } = await deleteHelper(table.players)
      .in('id', uniqueIds)
      .eq('team_id', teamId)
      .eq('league_id', leagueId)
      .select('id, name');

    if (error) {
      toast.error('Error deleting players: ' + error.message, errorToastStyle);
      return [];
    }

    await Promise.all(
      (deletedPlayers ?? []).map((player) =>
        recordTeamActivity(leagueId, teamId, 'player.deleted', {
          player_id: player.id,
          player_name: player.name,
        }),
      ),
    );
    return (deletedPlayers ?? []).map((player) => player.id as string | number);
  } catch (err) {
    catchError('Error deleting players: ', err);
    return [];
  }
};

/* Removes timetable rows and their saved scores, then rebuilds affected player stats. */
export const deleteMatchesFromSchedule = async (
  matchIds: Array<string | number>,
): Promise<boolean> => {
  const ids = Array.from(new Set(matchIds.map(String)));
  if (!ids.length) return true;
  let scoreRowsRemoved = false;
  let leagueId: string | number | null = null;
  let affectedPlayerIds: Array<string | number> = [];
  try {
    const { data: scheduleRows, error: scheduleReadError } = await getHelper(
      table.timetable,
      'id, league_id',
    ).in('id', ids);
    if (scheduleReadError) throw scheduleReadError;
    leagueId = (scheduleRows?.[0] as any)?.league_id ?? null;

    const { data: weeklyRows, error: weeklyReadError } = await getHelper(
      table.weeklyScore,
      'id, player_id, league_id',
    ).in('match_id', ids);
    if (weeklyReadError) throw weeklyReadError;
    const savedRows = (weeklyRows ?? []) as unknown as Array<{
      id: string | number;
      player_id: string | number | null;
      league_id: string | number;
    }>;
    const weeklyIds = savedRows.map((row) => row.id);
    affectedPlayerIds = savedRows
      .map((row) => row.player_id)
      .filter((id): id is string | number => id !== null && id !== undefined);
    leagueId = leagueId ?? savedRows[0]?.league_id ?? null;

    if (weeklyIds.length) {
      const { error: gameDeleteError } = await deleteHelper(table.gameScore).in(
        'weekly_score_id',
        weeklyIds,
      );
      if (gameDeleteError) throw gameDeleteError;
      const { error: weeklyDeleteError } = await deleteHelper(
        table.weeklyScore,
      ).in('id', weeklyIds);
      if (weeklyDeleteError) throw weeklyDeleteError;
      scoreRowsRemoved = true;
    }

    const { error } = await deleteHelper(table.timetable).in('id', ids);
    if (error) throw error;

    if (scoreRowsRemoved && leagueId && affectedPlayerIds.length)
      await recalculatePlayerScoreHistory(leagueId, affectedPlayerIds);

    return true;
  } catch (err) {
    if (scoreRowsRemoved && leagueId && affectedPlayerIds.length) {
      try {
        await recalculatePlayerScoreHistory(leagueId, affectedPlayerIds);
      } catch (recalcError) {
        toast.error(
          `Match cleanup was incomplete and player stats could not be refreshed: ${recalcError instanceof Error ? recalcError.message : String(recalcError)}`,
          errorToastStyle,
        );
      }
    }
    toast.error(
      'Error deleting match and its scores: ' +
        (err instanceof Error ? err.message : String(err)),
      errorToastStyle,
    );
    return false;
  }
};

export const deleteMatchFromSchedule = async (
  matchId: string | number,
): Promise<boolean | null> => deleteMatchesFromSchedule([matchId]);
