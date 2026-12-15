import { token } from '@atlaskit/tokens';

/**
 * Fairview brand palette for charts only (improvement proposals block 10,
 * "Brand colors in charts - revised"). Every other component keeps ADS tokens.
 * Amber only means Self; never red or green in a chart.
 */
const LIGHT = {
  /** Self in bars, lines and dots. */
  selfAmber: '#F4A62A',
  /** Self values written as text. */
  amber700: '#9A5A00',
  /** Peers average and peer data. */
  fairTeal: '#109A90',
  /** Peer values written as text, outline of the company dot. */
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
  /** Bars of the previous reviews, behind the latest one in `fairTeal`. */
  previousBar: '#7FD1C9',
  /** Text on the `teal300` fill. */
  onTeal300: '#172038',
  /** Text on the `teal100` and `neutral` fills. */
  onLightFill: '#172038',
} as const;

type PaletteKey = keyof typeof LIGHT;

/**
 * Dark theme. The teals come from the logo on dark backgrounds (`#A6E8E1`, `#2EC4B6`,
 * `#14B3A6`); the rest has no source in the brand page and is pending confirmation.
 * Each role keeps its contrast against the dark surface: fills that were light get darker,
 * text and outlines get lighter.
 */
const DARK: Readonly<Record<PaletteKey, string>> = {
  selfAmber: '#F4A62A',
  amber700: '#F4A62A',
  fairTeal: '#2EC4B6',
  teal700: '#A6E8E1',
  teal300: '#14B3A6',
  teal100: '#1D4F4B',
  neutral: '#2C2E33',
  rovoViolet: '#9F8FEF',
  ink: '#DEE4EA',
  white: '#1F1F21',
  previousBar: '#177E76',
  onTeal300: '#172038',
  onLightFill: '#DEE4EA',
};

const KEYS = Object.keys(LIGHT) as PaletteKey[];

const variableOf = (key: PaletteKey): string =>
  `--fv-chart-${key.replace(/[A-Z0-9]+/g, (part) => `-${part.toLowerCase()}`)}`;

/**
 * Every colour is a CSS variable with the light hex as fallback, so SVG attributes and
 * Recharts props follow the theme without re-rendering.
 */
export const brand = Object.fromEntries(
  KEYS.map((key) => [key, `var(${variableOf(key)}, ${LIGHT[key]})`]),
) as Readonly<Record<PaletteKey, string>>;

const declarations = (palette: Readonly<Record<PaletteKey, string>>): string =>
  KEYS.map((key) => `${variableOf(key)}: ${palette[key]};`).join(' ');

/** Text over each heatmap fill (`data-fv-heat` holds the band). */
const HEAT_TEXT = {
  CLEARLY_LOWER: 'onTeal300',
  SLIGHTLY_LOWER: 'onLightFill',
  SIMILAR_OR_HIGHER: 'onLightFill',
} as const satisfies Record<string, PaletteKey>;

const heatTextRules = (): string =>
  Object.entries(HEAT_TEXT)
    .map(([band, key]) => `html [data-fv-heat="${band}"] { color: ${brand[key]}; }`)
    .join(' ');

/**
 * The light palette on the page, the dark one when the ADS theme is dark. Colours that
 * `cssMap` cannot take (hex values) reach text through `data-fv-*` attributes.
 */
export const chartPaletteCss = (): string =>
  `:root { ${declarations(LIGHT)} } html[data-color-mode="dark"] { ${declarations(DARK)} } ${heatTextRules()}`;

/** Adds the palette variables to the page once, before the first render. */
export const installChartPalette = (doc: Document = document): void => {
  if (doc.getElementById('fv-chart-palette')) return;
  const style = doc.createElement('style');
  style.id = 'fv-chart-palette';
  style.textContent = chartPaletteCss();
  doc.head.appendChild(style);
};

/** Semantic aliases used by the charts. */
export const chartColors = {
  self: brand.selfAmber,
  selfText: brand.amber700,
  peers: brand.fairTeal,
  peersText: brand.teal700,
  previous: brand.previousBar,
  rovo: brand.rovoViolet,
  ink: brand.ink,
  track: brand.neutral,
  grid: token('color.border'),
} as const;
