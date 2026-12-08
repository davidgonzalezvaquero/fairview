import type { EvidenceCandidate } from '../../../evidence/domain/entities';
import type { RandomSource } from '../../../assignment/domain/ports';
import type { Rating } from '../../../shared/types';
import { COMMENT_TEMPLATES } from '../commentTemplates';
import { SAMPLE_ISSUE_MAX_LENGTH } from '../sampleConstants';

const truncate = (text: string): string =>
  text.length <= SAMPLE_ISSUE_MAX_LENGTH ? text : `${text.slice(0, SAMPLE_ISSUE_MAX_LENGTH - 3).trimEnd()}...`;

const describeIssue = (evidence: EvidenceCandidate): string =>
  truncate(evidence.externalId ? `${evidence.externalId} ${evidence.title}` : evidence.title);

/** Nearest band that has a template when the asked combination has none (never expected). */
const fallbackBand = (rating: Rating): Rating => (rating === 5 ? 4 : rating === 1 ? 2 : rating);

/**
 * Comment from the approved templates, no LLM. With evidence it cites `KEY title`; without
 * it, it cites nothing. It never names a person (D-03).
 */
export const composeSampleComment = (
  rating: Rating,
  competency: string,
  evidence: EvidenceCandidate | undefined,
  random: RandomSource,
): string => {
  const own = COMMENT_TEMPLATES[rating];
  const templates = evidence
    ? own.withEvidence
    : own.withoutEvidence.length > 0
      ? own.withoutEvidence
      : COMMENT_TEMPLATES[fallbackBand(rating)].withoutEvidence;
  const template = templates[random.nextInt(templates.length)] as string;
  return template
    .split('{competency}')
    .join(competency.trim().toLowerCase())
    .split('{issue}')
    .join(evidence ? describeIssue(evidence) : '');
};
