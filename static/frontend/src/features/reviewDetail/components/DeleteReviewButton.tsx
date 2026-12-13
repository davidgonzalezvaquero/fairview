import Button from '@atlaskit/button/new';
import DeleteModule from '@atlaskit/icon/core/delete';
import type { ReactElement } from 'react';
import { atlaskitIcon } from '../../reviewWizard/components/atlaskitIcon';

const DeleteIcon = atlaskitIcon(DeleteModule);

/** Draft only. It takes the place Share had in the header. */
export const DeleteReviewButton = ({ onDelete }: { readonly onDelete: () => void }): ReactElement => (
  <Button iconBefore={DeleteIcon} onClick={onDelete}>
    Delete
  </Button>
);
