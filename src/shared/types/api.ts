import type { CurrentUserView } from './domain';

export interface HealthRequest {
  readonly ping?: string;
}

export interface HealthResponse {
  readonly status: 'ok';
  readonly pong?: string;
}

export type EmptyRequest = Record<string, never>;

export type GetCurrentUserResponse = CurrentUserView;

export interface SetHrGroupRequest {
  /** Exact name of the Jira group that identifies HR admins. */
  readonly group: string;
}

export interface AppConfigResponse {
  readonly hrGroup: string;
}
