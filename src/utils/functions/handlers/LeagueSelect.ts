/* Handles selecting a league and updating the selected league details. */
export const handleLeagueSelect = async (
  leagueId: string | number,
  leagueName: string,
  hasBlocks: boolean,
  selectLeague: (league: {
    id: string | number;
    hasBlocks?: boolean;
  }) => Promise<boolean>,
  setSelectedLeagueId: (leagueId: string | number) => void,
  setSelectedLeagueName: (leagueName: string) => void,
): Promise<void> => {
  setSelectedLeagueId(leagueId);
  setSelectedLeagueName(leagueName);

  await selectLeague({ id: leagueId, hasBlocks });
};
