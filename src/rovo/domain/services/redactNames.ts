const REDACTED = '[name]';
const WORD = /[\p{L}\p{M}\p{N}]+/gu;
/** Surname particles, skipped only when the name writes them in lower case. */
const PARTICLES = new Set(
  'al bin da das de del den der di do dos el la las le los van von y'.split(' '),
);

const fold = (word: string): string => word.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/**
 * Replaces every part of every name with `[name]`, ignoring case and accents. It prefers
 * over-redacting: a common word that is also a participant's name is removed as well.
 * Nicknames and names glued to other letters are not detected.
 */
export const redactNames = (text: string, names: Iterable<string>): string => {
  const parts = new Set<string>();
  for (const name of names) {
    for (const part of name.normalize('NFC').match(WORD) ?? []) {
      if (part.length > 1 && !PARTICLES.has(part)) parts.add(fold(part));
    }
  }
  return text
    .normalize('NFC')
    .replace(WORD, (word) => (parts.has(fold(word)) ? REDACTED : word))
    .replace(/\[name\](?:\s+\[name\])+/g, REDACTED);
};
