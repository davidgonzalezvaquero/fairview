import type { Evidence, EvidenceView } from '../entities';

/** Built field by field: `answerId` never leaves the backend (D-03). */
export const toEvidenceView = ({
  id,
  type,
  externalId,
  title,
  url,
  suggestedByRovo,
}: Evidence): EvidenceView => ({ id, type, externalId, title, url, suggestedByRovo });
