import { cssMap } from '@atlaskit/css';
import EyeOpenStrikethroughModule from '@atlaskit/icon/core/eye-open-strikethrough';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { HiddenPeopleView, RatingDistributionView } from '@shared/types';
import type { ReactElement } from 'react';
import { atlaskitIcon } from '../../reviewWizard/components/atlaskitIcon';
import { DistributionBar } from './DistributionBar';
import { SectionCard } from './SectionCard';

const EyeOpenStrikethrough = atlaskitIcon(EyeOpenStrikethroughModule);

const styles = cssMap({
  column: { display: 'flex', flexDirection: 'column', flexGrow: 1, flexBasis: '240px' },
  bars: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: token('space.100'),
    margin: token('space.0'),
    padding: token('space.0'),
    listStyleType: 'none',
  },
  note: {
    borderRadius: token('radius.small'),
    padding: token('space.100'),
    backgroundColor: token('color.background.neutral'),
  },
});

export interface RatingDistributionProps {
  /** Absent when fewer than 3 people have visible peer data; the note can still show. */
  readonly distribution?: RatingDistributionView;
  readonly hiddenPeople?: HiddenPeopleView;
}

export const RatingDistribution = ({
  distribution,
  hiddenPeople,
}: RatingDistributionProps): ReactElement => {
  const tallest = Math.max(1, ...(distribution?.buckets ?? []).map((bucket) => bucket.count));
  return (
    <Box xcss={styles.column}>
      <SectionCard title="Peer rating distribution" collapseKey="review.distribution">
        {distribution && (
          <>
            <Text size="small" color="color.text.subtle">
              {distribution.peopleCount} {distribution.peopleCount === 1 ? 'person' : 'people'} ·
              average peer rating, rounded
            </Text>
            <Box as="ul" xcss={styles.bars} aria-label="Peer rating distribution">
              {distribution.buckets.map((bucket) => (
                <DistributionBar
                  key={bucket.rating}
                  rating={bucket.rating}
                  count={bucket.count}
                  tallest={tallest}
                />
              ))}
            </Box>
          </>
        )}
        {hiddenPeople && (
          <Box xcss={styles.note}>
            <Inline space="space.100" alignBlock="center">
              <EyeOpenStrikethrough label="" color={token('color.icon.subtle')} />
              <Text size="small" color="color.text.subtle">
                {hiddenPeople.text}
              </Text>
            </Inline>
          </Box>
        )}
      </SectionCard>
    </Box>
  );
};
