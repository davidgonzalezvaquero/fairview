import { sqlParticipantRepository } from '../../participant/infrastructure/sqlParticipantRepository';
import type { CrossPeriodFilter, CrossPeriodRange } from '../../shared/types';
import type { CrossPeriodDependencies } from '../domain/services/loadCrossPeriodContext';
import { sqlCrossPeriodThemeRepository } from '../infrastructure/sqlCrossPeriodThemeRepository';
import { sqlSubmissionPresenceReader } from '../infrastructure/sqlSubmissionPresenceReader';
import { closeDependencies, detect, insightReadDependencies } from './dependencies';
import { parsePayload } from './parsePayload';

/** Composition root and payload of the comparison resolvers (FV-9). */

const { reviews, data, teams, names } = insightReadDependencies;

export const crossPeriodDependencies: CrossPeriodDependencies = {
  reviews,
  data,
  teams,
  presence: sqlSubmissionPresenceReader,
  participants: sqlParticipantRepository,
  clock: closeDependencies.clock,
};

export const crossPeriodThemeDependencies = {
  ...crossPeriodDependencies,
  names,
  detect,
  themes: sqlCrossPeriodThemeRepository,
};

const isRange = (value: string): value is CrossPeriodRange =>
  value === 'LAST_3_REVIEWS' || value === 'LAST_2_YEARS';

/** `undefined` means the payload is invalid. */
export const parseCrossPeriodFilter = (payload: unknown): CrossPeriodFilter | undefined => {
  const input = parsePayload(payload, ['range'], ['teamId']);
  if (!input || !isRange(input.range)) return undefined;
  return { range: input.range, teamId: input.teamId };
};
