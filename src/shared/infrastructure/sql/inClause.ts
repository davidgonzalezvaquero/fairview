/** `?, ?, ?` for `count` bound values: values are always bound, never concatenated. */
const placeholders = (count: number): string => Array.from({ length: count }, () => '?').join(', ');

/** `(?, ?, ?)` for `count` bound values, for `IN (...)` and `VALUES (...)`. */
export const inClause = (count: number): string => `(${placeholders(count)})`;
