import Button from '@atlaskit/button/default/button';
import { cssMap } from '@atlaskit/css';
import { Label } from '@atlaskit/form';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import TextField from '@atlaskit/textfield/text-field';
import { useId, type ReactElement } from 'react';
import { MAX_CHANGES } from '../hooks/useQuestionSuggestions';

const styles = cssMap({
  field: { flexGrow: 1, minWidth: '0px' },
});

export interface RovoRefineFormProps {
  readonly used: number;
  readonly draft: string;
  readonly isBusy: boolean;
  readonly onDraftChange: (value: string) => void;
  readonly onSend: () => void;
}

/** Above the suggestions (Improvements v3 meeting): ask Rovo to change the set. */
export const RovoRefineForm = ({
  used,
  draft,
  isBusy,
  onDraftChange,
  onSend,
}: RovoRefineFormProps): ReactElement => {
  const id = useId();
  const isFull = used >= MAX_CHANGES;

  return (
    <Stack space="space.050">
      <Label htmlFor={`${id}-change`}>Ask for changes</Label>
      <Inline space="space.100" alignBlock="center">
        <Box xcss={styles.field}>
          <TextField
            id={`${id}-change`}
            name="rovo-change"
            value={draft}
            maxLength={300}
            isDisabled={isFull || isBusy}
            placeholder="For example: fewer about delivery, one about mentoring"
            onChange={(event) => onDraftChange(event.currentTarget.value)}
          />
        </Box>
        <Button
          appearance="default"
          isDisabled={isFull || isBusy || draft.trim() === ''}
          onClick={onSend}
        >
          Send
        </Button>
      </Inline>
      <Text size="small" color="color.text.subtle">
        {`${used} of ${MAX_CHANGES} changes used. Selected questions are kept.`}
      </Text>
    </Stack>
  );
};
