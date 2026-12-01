import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement } from 'react';
import { Card } from '../../../components/Card';

// Approved texts (D-11). They describe product behaviour: review them whenever a rule they state
// changes. See docs/DECISIONS.md, D-11.
const RULES: readonly string[] = [
  'Each person writes a self-review. Fairview automatically assigns up to 3 peers, based on who they worked with most during the period.',
  'Nobody gets more than 3 peer reviews to write.',
  "While the review is a Draft, HR admins can see and remove assigned peers, but can't add them.",
  'Peer answers appear as Peer A, B and C, never with a name.',
  'Peer ratings and comments show only when 3 of 3 peers have answered. Anyone with fewer than 3 assigned peers gets no peer results.',
  'Team and project figures need at least 3 people.',
  'A peer rating of 1 or 5 needs at least one piece of evidence. Evidence is optional in self-reviews.',
  'Rovo suggests evidence and summarizes answers. It never gives ratings or ranks people.',
  'Reviews go from Draft to Open to Closed, with no way back. Nothing can be edited after launch.',
  'A review closes automatically after its close date, or when an HR admin selects Close review. Each person can then see their results.',
];

/** Collapsed by default, as the Definition asks. */
export const ReviewRules = (): ReactElement => (
  <Card>
    <details>
      <summary>
        <Text weight="bold">Review rules</Text>
      </summary>
      <ul>
        {RULES.map((rule) => (
          <li key={rule}>
            <Text size="small">{rule}</Text>
          </li>
        ))}
      </ul>
    </details>
  </Card>
);
