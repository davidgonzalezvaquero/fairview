import { router } from '@forge/bridge';
import type { OpenExternalUrl } from '../ports/ExternalLinkPort';

/**
 * The Forge iframe blocks `<a target="_blank">`; `router.open` asks the host to open the URL in a
 * new tab. Outside Forge (local Vite) the bridge rejects, so the browser opens it instead.
 */
export const forgeBridgeOpenExternalUrl: OpenExternalUrl = (url) => {
  void router.open(url).catch(() => {
    window.open(url, '_blank', 'noopener,noreferrer');
  });
};
