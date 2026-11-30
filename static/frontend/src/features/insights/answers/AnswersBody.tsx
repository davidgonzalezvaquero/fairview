import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { PersonAnswersView, PersonSummaryView } from '@shared/types';
import type { ReactElement, ReactNode } from 'react';
import { Card } from '../../../components/Card';
import { PersonKpis } from './PersonKpis';
import { QuestionAnswers } from './QuestionAnswers';

const styles = cssMap({
  columns: { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: token('space.200') },
  questions: { flexGrow: 3, flexBasis: '420px', minWidth: '0px' },
  summary: { flexGrow: 1, flexBasis: '220px', minWidth: '0px' },
});

export interface AnswersBodyProps {
  readonly person: PersonAnswersView;
  readonly renderSummary?: (summary: PersonSummaryView) => ReactNode;
}

export const AnswersBody = ({ person, renderSummary }: AnswersBodyProps): ReactElement => (
  <Stack space="space.200">
    <PersonKpis person={person} />
    <Box xcss={styles.columns}>
      <Box xcss={styles.questions}>
        <Card>
          <Stack space="space.300">
            {person.peersHidden && (
              <Text color="color.text.subtle">Peer scores show once 3 peers answer.</Text>
            )}
            {person.questions.map((question) => (
              <QuestionAnswers key={question.questionId} question={question} />
            ))}
          </Stack>
        </Card>
      </Box>
      {person.summary && renderSummary && (
        <Box xcss={styles.summary}>{renderSummary(person.summary)}</Box>
      )}
    </Box>
  </Stack>
);
