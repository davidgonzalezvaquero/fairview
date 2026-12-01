import Button from '@atlaskit/button/default/button';
import { useEffect, useState, type ReactElement } from 'react';

const FEEDBACK_MS = 2000;

export interface ShareButtonProps {
  /** Resolves to `true` once the link is on the clipboard. Without it the button is disabled. */
  readonly onShare?: () => Promise<boolean>;
}

export const ShareButton = ({ onShare }: ShareButtonProps): ReactElement => {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return undefined;
    const timer = setTimeout(() => setIsCopied(false), FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [isCopied]);

  return (
    <Button
      // Also disabled while it says `Copied`, so that it is not pressed again.
      isDisabled={!onShare || isCopied}
      onClick={() => {
        void onShare?.().then(setIsCopied);
      }}
    >
      {/* Live region: screen readers announce the change of label. */}
      <span aria-live="polite">{isCopied ? 'Copied' : 'Share'}</span>
    </Button>
  );
};
