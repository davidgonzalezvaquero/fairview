/** `(?, ?, ?)` for `count` bound values: ids are always bound, never concatenated. */
export const inClause = (count: number): string =>
  `(${Array.from({ length: count }, () => '?').join(', ')})`;
