import { LeagueSetupFieldUpdaterOptions } from '../../type';

/* Applies a field edit and keeps setup progress and validation state in sync. */
export const updateLeagueSetupField = ({
  key,
  value,
  previewMode,
  groups,
  setPreviewHasChanges,
  setSavedSteps,
  setTouchedFields,
  setRejectedInputErrors,
  setValues,
}: LeagueSetupFieldUpdaterOptions): void => {
  if (previewMode) setPreviewHasChanges(true);
  const fieldStep = groups.findIndex((group) =>
    group.some((section) => section.fields.some((field) => field.key === key)),
  );
  if (fieldStep >= 0 && fieldStep < 8) {
    setSavedSteps((current) =>
      current.filter((savedStep) => savedStep !== fieldStep),
    );
  }
  setTouchedFields((current) => ({
    ...current,
    [key]: true,
    ...(['number_of_teams', 'total_lanes'].includes(key)
      ? { starting_lane: true }
      : {}),
  }));
  setRejectedInputErrors((current) => {
    if (!current[key]) return current;
    const next = { ...current };
    delete next[key];
    return next;
  });
  setValues((current) => ({ ...current, [key]: value }));
};
