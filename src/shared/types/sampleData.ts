import type { EmptyRequest } from './api';
import type { TeamView } from './domain';

/**
 * A team the Jira admin can load sample data from. Only teams with enough people. Same
 * shape as the wizard's teams, so `Settings` shows the same team cards.
 */
export type SampleTeamOption = TeamView;

export type GetSampleDataStatusRequest = EmptyRequest;

export interface SampleDataStatusResponse {
  /** Every real team with at least `minTeamSize` members, not only the loader's (D-07). Empty: the screen shows the warning. */
  readonly teams: readonly SampleTeamOption[];
  /** Always 4. Calculated in the backend; the UI never compares sizes. */
  readonly minTeamSize: number;
  /** Sample reviews stored now (2 per loaded set). */
  readonly sampleReviewCount: number;
}

export interface AddSampleDataRequest {
  /** Jira Team chosen by the person who loads the data. */
  readonly teamId: string;
}

export interface AddSampleDataResponse {
  /** Reviews created by this call (2). */
  readonly reviewsCreated: number;
  /** People in the reviews, including the loader when added as a participant. Feeds "2 reviews with {n} people". */
  readonly peopleCount: number;
}

export type RemoveSampleDataRequest = EmptyRequest;

export interface RemoveSampleDataResponse {
  readonly reviewsRemoved: number;
}
