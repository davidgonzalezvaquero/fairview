import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { SelfEvidenceView } from '@shared/types';
import type { ReactElement } from 'react';
import { ExternalLink } from '../../../components/ExternalLink';

export interface SelfEvidenceLinksProps {
  readonly evidence: readonly SelfEvidenceView[];
}

/** Only self-review evidence is ever listed; peer items never reach the frontend (D-03). */
export const SelfEvidenceLinks = ({ evidence }: SelfEvidenceLinksProps): ReactElement => (
  <Inline space="space.150" shouldWrap>
    {evidence.map((item) => (
      <Text key={item.url} size="small">
        <ExternalLink href={item.url}>{item.title}</ExternalLink>
      </Text>
    ))}
  </Inline>
);
