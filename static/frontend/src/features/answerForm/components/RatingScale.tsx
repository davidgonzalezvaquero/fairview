import { cssMap, cx } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import Radio from '@atlaskit/radio/radio';
import { token } from '@atlaskit/tokens';
import type { Rating } from '@shared/types';
import type { ReactElement } from 'react';

const styles = cssMap({
  group: { display: 'flex', flexWrap: 'wrap', gap: token('space.100') },
  option: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    flexGrow: 1,
    flexBasis: '0%',
    borderWidth: token('border.width'),
    borderStyle: 'solid',
    borderColor: token('color.border'),
    borderRadius: token('radius.large'),
    padding: token('space.100'),
  },
  selected: {
    borderColor: token('color.border.selected'),
    backgroundColor: token('color.background.selected'),
  },
});

const LABELS: Readonly<Record<Rating, string>> = {
  1: 'Far below',
  2: 'Below',
  3: 'Meets',
  4: 'Above',
  5: 'Far above',
};

const RATINGS: readonly Rating[] = [1, 2, 3, 4, 5];

export interface RatingScaleProps {
  readonly name: string;
  readonly min: Rating;
  readonly max: Rating;
  readonly value?: Rating;
  readonly isDisabled: boolean;
  /** Rule shown under the scale before the user rates. */
  readonly helpText?: string;
  readonly onChange: (rating: Rating) => void;
}

export const RatingScale = (props: RatingScaleProps): ReactElement => (
  <Stack space="space.100">
    <Text size="small" weight="bold" id={`${props.name}-label`}>
      Your rating
    </Text>
    <Box xcss={styles.group} role="radiogroup" aria-labelledby={`${props.name}-label`}>
      {RATINGS.filter((rating) => rating >= props.min && rating <= props.max).map((rating) => (
        <Box key={rating} xcss={cx(styles.option, props.value === rating && styles.selected)}>
          <Radio
            id={`${props.name}-${rating}`}
            name={props.name}
            value={String(rating)}
            isChecked={props.value === rating}
            isDisabled={props.isDisabled}
            onChange={() => props.onChange(rating)}
          />
          <label htmlFor={`${props.name}-${rating}`}>
            <Stack as="span" alignInline="center">
              <Text weight="bold">{rating}</Text>
              <Text size="small">{LABELS[rating]}</Text>
            </Stack>
          </label>
        </Box>
      ))}
    </Box>
    {props.helpText && (
      <Text size="small" color="color.text.subtle">
        {props.helpText}
      </Text>
    )}
  </Stack>
);
