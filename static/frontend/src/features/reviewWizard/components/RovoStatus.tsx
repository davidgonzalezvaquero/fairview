import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import SectionMessage from '@atlaskit/section-message/message';
import SectionMessageAction from '@atlaskit/section-message/section-message-action';
import Spinner from '@atlaskit/spinner/spinner';
import type { ReactElement } from 'react';
import { questionsCount } from './suggestionText';

export interface RovoStatusProps {
  readonly status: 'idle' | 'loading' | 'error';
  readonly addedCount: number;
  readonly onRetry: () => void;
}

/** One live region for loading, error and "added": always mounted so changes are announced. */
export const RovoStatus = ({ status, addedCount, onRetry }: RovoStatusProps): ReactElement => (
  <div aria-live="polite">
    {status === 'loading' && (
      <Inline space="space.100" alignBlock="center">
        <Spinner size="medium" label="Rovo is drafting questions…" />
        <Text>Rovo is drafting questions…</Text>
      </Inline>
    )}
    {status === 'error' && (
      <SectionMessage
        appearance="warning"
        title="Rovo couldn't draft questions"
        actions={[
          <SectionMessageAction key="retry" onClick={onRetry}>
            Try again
          </SectionMessageAction>,
        ]}
      >
        Try again, or edit the questions below yourself.
      </SectionMessage>
    )}
    {addedCount > 0 && (
      <SectionMessage appearance="success" title={`${questionsCount(addedCount)} added`}>
        They&apos;re at the end of the list. Edit them like any other question.
      </SectionMessage>
    )}
  </div>
);
