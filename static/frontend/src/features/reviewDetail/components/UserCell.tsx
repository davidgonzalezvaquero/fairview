import Avatar from '@atlaskit/avatar';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement } from 'react';

export interface UserCellProps {
  readonly displayName: string;
  /** Photo from the Jira instance; without it the ADS default user avatar shows. */
  readonly avatarUrl?: string;
}

/** Avatar and name of one user. The name sits next to the avatar, so the image is decorative. */
export const UserCell = ({ displayName, avatarUrl }: UserCellProps): ReactElement => (
  <Inline space="space.100" alignBlock="center">
    <Avatar size="medium" src={avatarUrl} />
    <Text weight="bold">{displayName}</Text>
  </Inline>
);
