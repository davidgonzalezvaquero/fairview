import Button from '@atlaskit/button/new';
import type { ReactElement } from 'react';

/** Draft only. It takes the place Share had in the header. */
export const DeleteReviewButton = ({ onDelete }: { readonly onDelete: () => void }): ReactElement => (
  <Button onClick={onDelete}>Delete</Button>
);
