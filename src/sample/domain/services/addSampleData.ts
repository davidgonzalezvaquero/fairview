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
import { SAMPLE_ENQUEUE_DEADLINE_MS } from '../sampleConstants';
import { buildSampleAnswers } from './buildSampleAnswers';
import { buildSampleReviews } from './buildSampleReviews';
import { cloneSampleAssignments } from './cloneSampleAssignments';
import {
  gatherSampleEvidence,
  type GatherSampleEvidenceDependencies,
} from './gatherSampleEvidence';
import { selectSamplePeople } from './selectSamplePeople';
import { splitEvidenceByPeriod } from './splitEvidenceByPeriod';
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

/** Closed answers are stamped at noon UTC of the day their window closed. */
const answeredAt = (windowCloses: string): string => `${windowCloses.slice(0, 10)}T12:00:00.000Z`;

/**
 * Loads one set of sample data: four Closed reviews, one per period of 90 days going back from
 * today, with made-up answers and the person's real Jira evidence of each period, and an Open
 * one with real tasks for the person who loads it. Signals are read once (one `assignPeers`
 * call) and evidence once per person. Never one query per row; if writing fails, what was
 * written is removed.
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
  const startedAt = Date.parse(now);
  const { closed, open, questions } = buildSampleReviews(
    { actorAccountId, teamId: team.id, teamName: team.name, now },
    ids,
  );
  const latest = closed[0];
  const oldest = closed[closed.length - 1];
  if (!latest || !oldest) return err('INTERNAL_ERROR', FAILED_MESSAGE);

  // The loader joins every review when they are not in the team (D-07); no manager (D-04).
  const accountIds = selectSamplePeople(
    team.members.map((member) => member.accountId),
    actorAccountId,
  );
  const participants = (reviewId: string): readonly Participant[] =>
    accountIds.map((accountId) => ({ reviewId, accountId, teamId: team.id }));

  let assigned;
  let evidenceBySpan;
  try {
    // Signals and evidence are independent reads: run them together (25 s budget).
    [assigned, evidenceBySpan] = await Promise.all([
      assignPeers(
        {
          reviewId: latest.id,
          periodFrom: latest.periodFrom,
          periodTo: latest.periodTo,
          participants: participants(latest.id),
        },
        { collaborators: dependencies.collaborators, ids, random },
      ),
      gatherSampleEvidence(
        accountIds,
        { periodFrom: oldest.periodFrom, periodTo: latest.periodTo },
        dependencies,
      ),
    ]);
  } catch (error) {
    logError('addSampleData: reading signals failed', error);
    return err('INTERNAL_ERROR', FAILED_MESSAGE);
  }

  const assignments = cloneSampleAssignments(
    assigned,
    { closed: closed.map((review) => review.id), open: open.id },
    ids,
    random,
  );
  const evidenceByPeriod = splitEvidenceByPeriod(
    evidenceBySpan,
    closed,
    dependencies.filterByPeriod,
  );
  const built = closed.map((review, periodIndex) =>
    buildSampleAnswers(
      assignments.closed[periodIndex] ?? [],
      questions.filter((question) => question.reviewId === review.id),
      evidenceByPeriod[periodIndex] ?? new Map(),
      { ids, random, updatedAt: answeredAt(review.windowCloses), periodIndex },
    ),
  );

  const reviews = [...closed, open];
  try {
    await samples.insertSet({
      reviews,
      questions,
      participants: reviews.flatMap((review) => participants(review.id)),
      assignments: [...assignments.closed.flat(), ...assignments.open],
      answers: built.flatMap((part) => part.answers),
      evidence: built.flatMap((part) => part.evidence),
    });
  } catch (error) {
    logError('addSampleData: writing failed', error);
    try {
      await samples.removeByIds(reviews.map((review) => review.id));
    } catch (cleanupError) {
      logError('addSampleData: cleanup failed', cleanupError);
    }
    return err('INTERNAL_ERROR', FAILED_MESSAGE);
  }

  // One after another. Past the deadline the rest is left to the hourly sweep of recently
  // closed reviews (their `closedAt` is now), and the result is still ok.
  for (const review of closed) {
    if (Date.parse(dependencies.clock.now()) - startedAt > SAMPLE_ENQUEUE_DEADLINE_MS) break;
    try {
      await dependencies.enqueueSummaries(review.id);
    } catch (error) {
      logError('addSampleData: queueing summaries failed', error);
    }
  }

  const response: AddSampleDataResponse = {
    reviewsCreated: reviews.length,
    peopleCount: accountIds.length,
  };
  assertNoPeerAuthorLeak(response);
  return ok(response);
};
