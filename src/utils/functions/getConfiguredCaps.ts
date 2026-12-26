import { HandicapCaps } from '../type';

export const getConfiguredCaps = (
  setupConfig?: Record<string, unknown> | null,
): HandicapCaps => {
  const numericCap = (value: unknown) => {
    const parsed = Number(value ?? 0);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  };
  return {
    enabled:
      (setupConfig?.enable_handicap === true ||
        setupConfig?.enable_handicap === 'true') &&
      setupConfig?.calculation_method !== 'No handicap',
    men: numericCap(setupConfig?.men_maximum),
    women: numericCap(setupConfig?.ladies_maximum),
  };
};
