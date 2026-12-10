import Link from '@atlaskit/link';
import {
  createContext,
  useContext,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import type { OpenExternalUrl } from '../ports/ExternalLinkPort';

const fallbackOpen: OpenExternalUrl = (url) => {
  window.open(url, '_blank', 'noopener,noreferrer');
};

const ExternalLinkContext = createContext<OpenExternalUrl>(fallbackOpen);

export interface ExternalLinkProviderProps {
  readonly open: OpenExternalUrl;
  readonly children: ReactNode;
}

/** Set once in `app` with the Forge adapter, so links never import an adapter. */
export const ExternalLinkProvider = ({
  open,
  children,
}: ExternalLinkProviderProps): ReactElement => (
  <ExternalLinkContext.Provider value={open}>{children}</ExternalLinkContext.Provider>
);

export interface ExternalLinkProps {
  readonly href: string;
  readonly id?: string;
  readonly children: ReactNode;
}

/**
 * A link to a page outside the app (a Jira issue, a Confluence page), always in a new tab. The
 * `href` stays so the URL can be copied or read by screen readers; the click goes through the
 * host because the Forge iframe blocks plain links.
 */
export const ExternalLink = ({ href, id, children }: ExternalLinkProps): ReactElement => {
  const open = useContext(ExternalLinkContext);
  const onClick = (event: MouseEvent<HTMLAnchorElement>): void => {
    event.preventDefault();
    open(href);
  };
  return (
    <Link id={id} href={href} target="_blank" rel="noopener noreferrer" onClick={onClick}>
      {children}
    </Link>
  );
};
