const shortDate = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

/** `Jan 15`, without the year, as in the form header (wireframe 07). */
export const formatShortDate = (value: string): string => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : shortDate.format(date);
};
