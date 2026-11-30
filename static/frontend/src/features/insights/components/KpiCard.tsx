import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement } from 'react';
import { Card } from '../../../components/Card';

export interface KpiCardProps {
  readonly label: string;
  readonly value: string;
  readonly detail?: string;
}

export const KpiCard = ({ label, value, detail }: KpiCardProps): ReactElement => (
  <Card>
    <Stack space="space.050">
      <Text size="small" color="color.text.subtle">
        {label}
      </Text>
      <Text weight="bold" size="large">
        {value}
      </Text>
      {detail && (
        <Text size="small" color="color.text.subtle">
          {detail}
        </Text>
      )}
    </Stack>
  </Card>
);
