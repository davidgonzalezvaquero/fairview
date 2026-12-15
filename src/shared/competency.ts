/** Competency name with the spaces trimmed and collapsed to one (D-09). */
export const collapseCompetency = (name: string): string => name.trim().replace(/\s+/g, ' ');

/** Two competencies are the same one when their names match once collapsed and lower-cased. */
export const competencyKey = (name: string): string => collapseCompetency(name).toLowerCase();
