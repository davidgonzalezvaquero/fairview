import { cssMap, cx } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Pressable } from '@atlaskit/primitives/compiled/pressable';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReactElement } from 'react';

const styles = cssMap({
  step: {
    width: '100%',
    textAlign: 'left',
    padding: token('space.100'),
    borderRadius: token('radius.small'),
    backgroundColor: token('color.background.neutral.subtle'),
  },
  circle: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    width: '28px',
    height: '28px',
    borderRadius: token('radius.full'),
    backgroundColor: token('color.background.neutral'),
    color: token('color.text.subtle'),
    fontWeight: token('font.weight.bold'),
  },
  circleVisited: {
    backgroundColor: token('color.background.brand.bold'),
    color: token('color.text.inverse'),
  },
});

export interface WizardStep {
  readonly title: string;
  readonly subtitle: string;
}

export interface WizardStepsProps {
  readonly steps: readonly WizardStep[];
  readonly active: number;
  readonly visited: readonly number[];
  readonly onSelect: (index: number) => void;
}

type TitleColor = 'color.text.brand' | 'color.text' | 'color.text.subtle';

const titleColor = (isActive: boolean, isVisited: boolean): TitleColor => {
  if (isActive) return 'color.text.brand';
  return isVisited ? 'color.text' : 'color.text.subtle';
};

/** Vertical numbered stepper (Improvements v2 §04). Only visited steps can be clicked. */
export const WizardSteps = ({
  steps,
  active,
  visited,
  onSelect,
}: WizardStepsProps): ReactElement => (
  <nav aria-label="Review steps">
    <Stack space="space.100">
      {steps.map((step, index) => (
        <Pressable
          key={step.title}
          xcss={styles.step}
          isDisabled={!visited.includes(index)}
          aria-current={active === index ? 'step' : undefined}
          onClick={() => onSelect(index)}
        >
          <Inline space="space.150" alignBlock="center">
            <Box xcss={cx(styles.circle, visited.includes(index) && styles.circleVisited)}>
              {index + 1}
            </Box>
            <Stack>
              <Text weight="bold" color={titleColor(active === index, visited.includes(index))}>
                {step.title}
              </Text>
              <Text size="small" color="color.text.subtle">
                {step.subtitle}
              </Text>
            </Stack>
          </Inline>
        </Pressable>
      ))}
    </Stack>
  </nav>
);
