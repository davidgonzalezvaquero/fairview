import { token } from '@atlaskit/tokens';

/** Brand semantics for charts: self amber, peers teal, Rovo purple. Never red or green. */
export const chartColors = {
  self: token('color.chart.orange.bold'),
  peers: token('color.chart.teal.bold'),
  rovo: token('color.chart.purple.bold'),
  grid: token('color.border'),
} as const;
