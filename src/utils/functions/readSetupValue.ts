export const readSetupValue = (
  setup: Record<string, unknown>,
  key: string,
): string => {
  const value = setup[key];
  return typeof value === 'string' || typeof value === 'number'
    ? String(value)
    : '';
};
