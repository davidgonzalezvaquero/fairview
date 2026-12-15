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
  /** Most teams one Add can use (3). Calculated in the backend; the UI shows it and never compares. */
  readonly maxTeams: number;
  /** Most people of the chosen teams in one set (provisional 12). Shown in the help text; the UI never compares. */
  readonly maxPeople: number;
  /** Sample reviews stored now (2 per loaded set). */
  readonly sampleReviewCount: number;
}

export interface AddSampleDataRequest {
  /**
   * 1 to `maxTeams` Jira Teams chosen by the person who loads the data, in the order of choice.
   * Repeats are ignored. More than `maxTeams`, none, or an unknown team is a VALIDATION_ERROR.
   */
  readonly teamIds: readonly string[];
}

export interface AddSampleDataResponse {
  /** Reviews created by this call (up to 7 Closed and 1 Open). */
  readonly reviewsCreated: number;
  /** People in the reviews, including the loader when added as a participant. Feeds "{r} reviews with {n} people". */
  readonly peopleCount: number;
  /** Names of chosen teams left out because, with people shared between teams, they could not reach 3 people. */
  readonly teamsLeftOut: readonly string[];
}

export type RemoveSampleDataRequest = EmptyRequest;

export interface RemoveSampleDataResponse {
  readonly reviewsRemoved: number;
}
