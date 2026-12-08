import { assignPeers } from '../../../assignment/domain/services/assignPeers';
import type {
  CollaborationSignalsGateway,
  IdProvider,
  RandomSource,
} from '../../../assignment/domain/ports';
import type { TeamDirectoryGateway } from '../../../participant/domain/ports';
import type { Clock } from '../../../review/domain/ports';
import { assertNoPeerAuthorLeak } from '../../../shared/anonymity';
import { logError } from '../../../shared/logError';
import { err, ok } from '../../../shared/result';
import type { AddSampleDataResponse, Participant, Result } from '../../../shared/types';
import type { SampleDataRepository } from '../ports';
import { buildSampleAnswers } from './buildSampleAnswers';
import { buildSampleReviews } from './buildSampleReviews';
import { cloneSampleAssignments } from './cloneSampleAssignments';
import { gatherSampleEvidence, type GatherSampleEvidenceDependencies } from './gatherSampleEvidence';
import { validateSampleTeam } from './validateSampleTeam';

export interface AddSampleDataDependencies extends GatherSampleEvidenceDependencies {
  readonly directory: TeamDirectoryGateway;
  readonly collaborators: CollaborationSignalsGateway;
  readonly ids: IdProvider;
  readonly random: RandomSource;
  readonly clock: Clock;
  readonly samples: SampleDataRepository;
  /** Queues the summaries of a Closed review (`enqueueReviewSummaries`). Best effort. */
  readonly enqueueSummaries: (reviewId: string) => Promise<unknown>;
}

const FAILED_MESSAGE = "Sample data couldn't be added. Nothing was saved. Try again.";

/**
 * Loads one set of sample data: a Closed review with made-up answers and an Open one with
 * real tasks for the person who loads it. Signals are read once (one `assignPeers` call).
 * Never one query per row; if writing fails, what was written is removed.
 */
export const addSampleData = async (
  input: { readonly actorAccountId: string; readonly teamId: string },
  dependencies: AddSampleDataDependencies,
): Promise<Result<AddSampleDataResponse>> => {
  const { actorAccountId } = input;
  const { ids, random, samples } = dependencies;

  let team;
  try {
    const validated = await validateSampleTeam(input.teamId, dependencies.directory);
    if (!validated.ok) return validated;
    team = validated.value;
  } catch (error) {
    logError('addSampleData: reading the team failed', error);
    return err('INTERNAL_ERROR', FAILED_MESSAGE);
  }

  const now = dependencies.clock.now();
  const { closed, open, questions } = buildSampleReviews(
    { actorAccountId, teamId: team.id, teamName: team.name, now },
    ids,
  );

  // The loader joins both reviews when they are not in the team (D-07); no manager (D-04).
  const accountIds = new Set(team.members.map((member) => member.accountId));
  accountIds.add(actorAccountId);
  const participants = (reviewId: string): readonly Participant[] =>
    [...accountIds].map((accountId) => ({ reviewId, accountId, teamId: team.id }));

  let assigned;
  let evidenceByReviewee;
  try {
    // Signals and evidence are independent reads: run them together (25 s budget).
    [assigned, evidenceByReviewee] = await Promise.all([
      assignPeers(
        {
          reviewId: closed.id,
          periodFrom: closed.periodFrom,
          periodTo: closed.periodTo,
          participants: participants(closed.id),
        },
        { collaborators: dependencies.collaborators, ids, random },
      ),
      gatherSampleEvidence(
        [...accountIds],
        { periodFrom: closed.periodFrom, periodTo: closed.periodTo },
        dependencies,
      ),
    ]);
  } catch (error) {
    logError('addSampleData: reading signals failed', error);
    return err('INTERNAL_ERROR', FAILED_MESSAGE);
  }

  const assignments = cloneSampleAssignments(assigned, open.id, ids);
  const closedQuestions = questions.filter((question) => question.reviewId === closed.id);
  const { answers, evidence } = buildSampleAnswers(assignments.closed, closedQuestions, evidenceByReviewee, {
    ids,
    random,
    now,
  });

  try {
    await samples.insertSet({
      reviews: [closed, open],
      questions,
      participants: [...participants(closed.id), ...participants(open.id)],
      assignments: [...assignments.closed, ...assignments.open],
      answers,
      evidence,
    });
  } catch (error) {
    logError('addSampleData: writing failed', error);
    try {
      await samples.removeByIds([closed.id, open.id]);
    } catch (cleanupError) {
      logError('addSampleData: cleanup failed', cleanupError);
    }
    return err('INTERNAL_ERROR', FAILED_MESSAGE);
  }

  try {
    await dependencies.enqueueSummaries(closed.id);
  } catch (error) {
    // The hourly sweep of recently closed reviews retries it.
    logError('addSampleData: queueing summaries failed', error);
  }

  const response: AddSampleDataResponse = { reviewsCreated: 2, peopleCount: accountIds.size };
  assertNoPeerAuthorLeak(response);
  return ok(response);
};
