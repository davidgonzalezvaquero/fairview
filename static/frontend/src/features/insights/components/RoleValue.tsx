import type { ReactElement } from 'react';
import { chartColors } from '../../../components/chartTokens';

// Brand semantics: self is amber 700, peers are teal 700 (chart data values). Brand hex values
// are not valid `cssMap` tokens, so the value is drawn as SVG text and the colour is an attribute.
const COLOR = { SELF: chartColors.selfText, PEER: chartColors.peersText } as const;
const ROLE_LABEL = { SELF: 'Self', PEER: 'Peers' } as const;

export interface RoleValueProps {
  readonly role: 'SELF' | 'PEER';
  readonly value: string;
}

export const RoleValue = ({ role, value }: RoleValueProps): ReactElement => (
  <svg
    width="2.5em"
    height="1.4em"
    role="img"
    overflow="visible"
    aria-label={`${ROLE_LABEL[role]} ${value}`}
  >
    {/* No viewBox: `em` units keep the value at the size of the surrounding text, also when zoomed. */}
    <text x="0" y="1.05em" fill={COLOR[role]} fontFamily="inherit" fontSize="1em" fontWeight="600">
      {value}
    </text>
  </svg>
);
