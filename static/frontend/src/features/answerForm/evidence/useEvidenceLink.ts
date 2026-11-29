import type { EvidenceCandidateView } from '@shared/types';
import { useEffect, useRef, useState } from 'react';
import type { EvidenceApi } from '../../../ports/EvidenceApi';

const REJECTED = "This link can't be added. It's outside the review period or can't be checked.";

export interface EvidenceLinkState {
  readonly isOpen: boolean;
  readonly url: string;
  readonly error?: string;
  readonly isChecking: boolean;
  readonly open: () => void;
  readonly cancel: () => void;
  readonly change: (url: string) => void;
  readonly submit: () => void;
}

export const useEvidenceLink = (
  api: EvidenceApi,
  assignmentId: string,
  onVerified: (candidate: EvidenceCandidateView) => void,
): EvidenceLinkState => {
  const [isOpen, setOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string>();
  const [isChecking, setChecking] = useState(false);
  // Bumped on cancel and unmount so a late answer is ignored.
  const request = useRef(0);
  // The selection may change while the link is being checked: always call the latest handler.
  const verified = useRef(onVerified);
  verified.current = onVerified;
  useEffect(
    () => () => {
      request.current += 1;
    },
    [],
  );

  const reset = (open: boolean): void => {
    request.current += 1;
    setOpen(open);
    setUrl('');
    setError(undefined);
    setChecking(false);
  };

  const fail = (): void => {
    setError(REJECTED);
    setChecking(false);
  };

  const submit = (): void => {
    const link = url.trim();
    if (!link || isChecking) return;
    const current = (request.current += 1);
    setError(undefined);
    setChecking(true);
    api
      .verifyEvidenceLink({ assignmentId, url: link })
      .then((result) => {
        if (current !== request.current) return;
        if (!result.ok) {
          fail();
          return;
        }
        verified.current(result.value);
        reset(false);
      })
      .catch(() => {
        if (current === request.current) fail();
      });
  };

  return {
    isOpen,
    url,
    error,
    isChecking,
    open: () => reset(true),
    cancel: () => reset(false),
    change: setUrl,
    submit,
  };
};
