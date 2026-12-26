/** Compares numeric values while preserving null and non-numeric distinctions. */
export const sameNumberOrNull = (left: unknown, right: unknown): boolean => {
  if (left === null || right === null) {
    return left === right;
  }

  const leftNumber = Number(left);
  const rightNumber = Number(right);

  return Number.isFinite(leftNumber) && Number.isFinite(rightNumber)
    ? leftNumber === rightNumber
    : left === right;
};
