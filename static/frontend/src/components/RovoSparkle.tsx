import type { ReactElement } from 'react';
import { brand } from './chartTokens';

/** Rovo sparkle in brand violet. Decorative: the text next to it says "Rovo". SVG takes the hex as attribute. */
export const RovoSparkle = (): ReactElement => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" fill={brand.rovoViolet} />
  </svg>
);
