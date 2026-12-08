import type { EvidenceCandidate } from '../../../evidence/domain/entities';
import type { RandomSource } from '../../../assignment/domain/ports';
import type { Rating } from '../../../shared/types';
import { COMMENT_TEMPLATES } from '../commentTemplates';
import { COMMENT_THEMES, themeFitsRating } from '../commentThemes';
import { SAMPLE_ISSUE_MAX_LENGTH, SAMPLE_THEME_SHARE_PERCENT } from '../sampleConstants';
import type { SampleCommentTheme } from '../sampleStories';

const truncate = (text: string): string =>
  text.length <= SAMPLE_ISSUE_MAX_LENGTH
    ? text
    : `${text.slice(0, SAMPLE_ISSUE_MAX_LENGTH - 3).trimEnd()}...`;

const describeIssue = (evidence: EvidenceCandidate): string =>
  truncate(evidence.externalId ? `${evidence.externalId} ${evidence.title}` : evidence.title);

/** Nearest band that has a template when the asked combination has none (never expected). */
const fallbackBand = (rating: Rating): Rating => (rating === 5 ? 4 : rating === 1 ? 2 : rating);

/**
 * Comment from templates, no LLM. With evidence it cites `KEY title`; without it, it cites
 * nothing. It never names a person (D-03). With a `theme` of the story and a rating whose
 * polarity fits, the theme template is used `SAMPLE_THEME_SHARE_PERCENT` percent of the times;
 * otherwise the approved band templates. The random source is only consumed for the share when a
 * theme fits, so comments without stories draw exactly as before.
 */
export const composeSampleComment = (
  rating: Rating,
  competency: string,
  evidence: EvidenceCandidate | undefined,
  random: RandomSource,
  theme?: SampleCommentTheme,
): string => {
  const themed = theme ? COMMENT_THEMES[theme] : undefined;
  const useTheme =
    themed !== undefined &&
    themeFitsRating(themed.polarity, rating) &&
    random.nextInt(100) < SAMPLE_THEME_SHARE_PERCENT;
  const own = useTheme && themed ? themed : COMMENT_TEMPLATES[rating];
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
