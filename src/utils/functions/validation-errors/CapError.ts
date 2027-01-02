import { HandicapCaps } from '../../type';

export const getCapError = (
  men: number,
  women: number | null,
  caps: HandicapCaps,
) => {
  if (!caps.enabled) return '';
  if (men > caps.men) {
    return `Men's handicap ${men} exceeds the league maximum of ${caps.men}.`;
  }
  if (women !== null && women > caps.women) {
    return `Women's handicap ${women} exceeds the league maximum of ${caps.women}.`;
  }
  return '';
};
