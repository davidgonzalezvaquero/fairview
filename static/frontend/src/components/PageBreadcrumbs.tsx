import Breadcrumbs, { BreadcrumbsItem } from '@atlaskit/breadcrumbs';
import type { MouseEvent, ReactElement } from 'react';
import { useAppHrefContext } from '../hooks/useAppHref';

export interface PageCrumb {
  readonly text: string;
  /** App path, such as `/reviews`: makes the crumb a real link. */
  readonly path?: string;
  /** In-app navigation for a plain click. The last crumb (this page) has none. */
  readonly onClick?: () => void;
}

const isModified = (event: MouseEvent): boolean =>
  event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/**
 * Breadcrumbs as real links (decision P-6): Ctrl or middle click opens a new tab, a plain
 * click moves inside the app. The current page links to itself and does nothing on click.
 */
export const PageBreadcrumbs = ({
  crumbs,
}: {
  readonly crumbs: readonly PageCrumb[];
}): ReactElement => {
  const appHref = useAppHrefContext();

  return (
    <Breadcrumbs label="Breadcrumb">
      {crumbs.map((crumb) => (
        <BreadcrumbsItem
          key={`${crumb.text}-${crumb.path ?? ''}`}
          text={crumb.text}
          href={crumb.path === undefined ? undefined : appHref(crumb.path)}
          onClick={(event: MouseEvent) => {
            if (isModified(event)) return;
            event.preventDefault();
            crumb.onClick?.();
          }}
        />
      ))}
    </Breadcrumbs>
  );
};
