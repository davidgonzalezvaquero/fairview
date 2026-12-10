import Button from '@atlaskit/button/default/button';
import { cssMap } from '@atlaskit/css';
import { Label } from '@atlaskit/form';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import Select from '@atlaskit/select/default';
import TextArea from '@atlaskit/textarea';
import type { QuestionSuggestionCount } from '@shared/types';
import { useId, type ReactElement } from 'react';
import { COUNT_OPTIONS } from '../hooks/useQuestionSuggestions';

const styles = cssMap({
  // Wide enough for '10' and the chevron; a full-width select looked like a text field.
  count: { width: '120px' },
});

interface CountOption {
  readonly label: string;
  readonly value: QuestionSuggestionCount;
}

const OPTIONS: readonly CountOption[] = COUNT_OPTIONS.map((value) => ({
  label: String(value),
  value,
}));

export interface RovoBriefFormProps {
  readonly brief: string;
  readonly count: QuestionSuggestionCount;
  readonly isBusy: boolean;
  readonly onBriefChange: (value: string) => void;
  readonly onCountChange: (value: QuestionSuggestionCount) => void;
  readonly onGenerate: () => void;
}

export const RovoBriefForm = ({
  brief,
  count,
  isBusy,
  onBriefChange,
  onCountChange,
  onGenerate,
}: RovoBriefFormProps): ReactElement => {
  const id = useId();

  return (
    <Stack space="space.150">
      <Stack space="space.050">
        <Label htmlFor={`${id}-brief`}>What should this review measure?</Label>
        <TextArea
          id={`${id}-brief`}
          name="rovo-brief"
          value={brief}
          minimumRows={6}
          resize="smart"
          maxLength={1500}
          onChange={(event) => onBriefChange(event.currentTarget.value)}
        />
      </Stack>
      <Inline space="space.150" alignBlock="end">
        <Stack space="space.050">
          <Label htmlFor={`${id}-count`}>Suggestions</Label>
          <Box xcss={styles.count}>
            <Select<CountOption>
              inputId={`${id}-count`}
              isSearchable={false}
              options={OPTIONS}
              value={OPTIONS.find((option) => option.value === count)}
              onChange={(option) => option && onCountChange(option.value)}
            />
          </Box>
        </Stack>
        {/* One primary per screen: Save review (P-2). */}
        <Button
          appearance="default"
          isDisabled={isBusy || brief.trim() === ''}
          onClick={onGenerate}
        >
          Generate
        </Button>
      </Inline>
    </Stack>
  );
};
