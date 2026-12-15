import { token } from '@atlaskit/tokens';

/**
 * Fairview brand palette for charts only (docs/IMPROVEMENTS.md, block 10; docs/DECISIONS.md,
 * "Brand colors in charts — revised"). Every other component keeps ADS tokens.
 * Amber only means Self; never red or green in a chart.
 */
export const brand = {
  /** Self in bars, lines and dots. */
  selfAmber: '#F4A62A',
  /** Self values written as text. */
  amber700: '#9A5A00',
  /** Peers average and peer data. */
  fairTeal: '#109A90',
  /** Peer values written as text. */
  teal700: '#0B7A74',
  /** Light fills, previous periods, heatmap `Clearly lower`. */
  teal300: '#7FD1C9',
  /** Heatmap `Slightly lower`, lightest fill. */
  teal100: '#DDF3F1',
  /** Heatmap `Similar or higher`, empty tracks. */
  neutral: '#F1F2F4',
  /** AI content only (themes, summaries, evidence suggested by Rovo). */
  rovoViolet: '#6B5BD2',
  /** Text inside charts. */
  ink: '#172038',
  /** Fill of hollow markers, such as the company dot on the KPI bars. */
  white: '#FFFFFF',
} as const;

/** Semantic aliases used by the charts. */
export const chartColors = {
  self: brand.selfAmber,
  selfText: brand.amber700,
  peers: brand.fairTeal,
  peersText: brand.teal700,
  previous: brand.teal300,
  rovo: brand.rovoViolet,
  ink: brand.ink,
  track: brand.neutral,
  grid: token('color.border'),
} as const;
