import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { token } from '@atlaskit/tokens';
import type { ReactElement, ReactNode } from 'react';

// Compiled only extracts cssMap rules used in the same file: keep styles next to their component.
const styles = cssMap({
  card: {
    borderWidth: token('border.width'),
    borderStyle: 'solid',
    borderColor: token('color.border'),
    borderRadius: token('radius.large'),
    backgroundColor: token('elevation.surface'),
    padding: token('space.200'),
  },
  // Rovo's AI style (Improvements v2), as in the evidence column of the answer form.
  rovo: {
    borderWidth: token('border.width'),
    borderStyle: 'solid',
    borderColor: token('color.border.discovery'),
    borderRadius: token('radius.large'),
    backgroundColor: token('color.background.discovery'),
    padding: token('space.200'),
  },
  // ADS rovo-ui generative border, only while Rovo generates: flat colors, clockwise from the top.
  generating: {
    borderWidth: token('border.width.selected'),
    borderStyle: 'solid',
    borderBlockStartColor: token('color.rovo.border.blue'),
    borderInlineEndColor: token('color.rovo.border.purple'),
    borderBlockEndColor: token('color.rovo.border.saffron'),
    borderInlineStartColor: token('color.rovo.border.lime'),
    borderRadius: token('radius.large'),
    backgroundColor: token('color.background.discovery'),
    padding: token('space.200'),
  },
});

export type CardTone = 'default' | 'rovo' | 'generating';

export interface CardProps {
  /** `rovo` for blocks written by Rovo (items in `RovoItemCard`); `generating` while it writes. */
  readonly tone?: CardTone;
  readonly children: ReactNode;
}

/** White surface with border and radius, as in the wireframe cards. */
export const Card = ({ tone = 'default', children }: CardProps): ReactElement => (
  <Box xcss={tone === 'default' ? styles.card : styles[tone]}>{children}</Box>
);
