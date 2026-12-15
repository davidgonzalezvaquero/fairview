import type { RandomSource } from '../ports';

/** Fisher-Yates over a copy. The order depends only on the injected source. */
export const shuffleItems = <T>(items: readonly T[], random: RandomSource): readonly T[] => {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const other = random.nextInt(index + 1);
    [shuffled[index], shuffled[other]] = [shuffled[other] as T, shuffled[index] as T];
  }
  return shuffled;
};
