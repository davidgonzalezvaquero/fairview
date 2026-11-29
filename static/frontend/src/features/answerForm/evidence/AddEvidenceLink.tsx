import Button from '@atlaskit/button/default/button';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement } from 'react';
import { LabeledField } from '../../../components/LabeledField';
import type { EvidenceLinkState } from './useEvidenceLink';
import { useLinkFormFocus } from './useLinkFormFocus';

export interface AddEvidenceLinkProps {
  readonly link: EvidenceLinkState;
  readonly isDisabled: boolean;
}

export const AddEvidenceLink = ({ link, isDisabled }: AddEvidenceLinkProps): ReactElement => {
  const { formRef, triggerRef } = useLinkFormFocus(link.isOpen);

  if (!link.isOpen) {
    return (
      <Box>
        <Button ref={triggerRef} isDisabled={isDisabled} onClick={link.open}>
          + Add evidence by link
        </Button>
      </Box>
    );
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!isDisabled) link.submit();
      }}
    >
      <Stack space="space.100">
        <LabeledField label="Link" name="evidence-link" value={link.url} onChange={link.change} />
        <Box role="alert">{link.error && <Text color="color.text.danger">{link.error}</Text>}</Box>
        <Inline space="space.100">
          <Button type="submit" isDisabled={isDisabled} isLoading={link.isChecking}>
            Add
          </Button>
          <Button appearance="subtle" onClick={link.cancel}>
            Cancel
          </Button>
        </Inline>
      </Stack>
    </form>
  );
};
