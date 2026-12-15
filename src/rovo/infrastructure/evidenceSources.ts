import type { EvidenceSource } from '../../evidence/domain/ports';
import { bitbucketEvidenceSource } from './bitbucketEvidenceSource';
import { confluenceEvidenceSource } from './confluenceEvidenceSource';
import { goalEvidenceSource } from './goalEvidenceSource';
import { jiraEvidenceSource } from './jiraEvidenceSource';
import { loomEvidenceSource } from './loomEvidenceSource';

export const evidenceSources: readonly EvidenceSource[] = [
  jiraEvidenceSource,
  confluenceEvidenceSource,
  bitbucketEvidenceSource,
  goalEvidenceSource,
  loomEvidenceSource,
];
