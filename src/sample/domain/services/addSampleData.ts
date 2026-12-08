import type {
  CollaborationSignalsGateway,
  IdProvider,
  RandomSource,
} from '../../../assignment/domain/ports';
import type { FilterEvidenceByPeriod } from '../../../evidence/domain/ports';
import type { TeamDirectoryGateway } from '../../../participant/domain/ports';
import type { Clock } from '../../../review/domain/ports';
import { assertNoPeerAuthorLeak } from '../../../shared/anonymity';
import { logElapsed } from '../../../shared/logElapsed';
import { logError } from '../../../shared/logError';
import { err, ok } from '../../../shared/result';
import type { AddSampleDataResponse, Assignment, Participant, Result } from '../../../shared/types';
import type { SampleDataRepository } from '../ports';
import { SAMPLE_ENQUEUE_DEADLINE_MS } from '../sampleConstants';
import type { SamplePersonPlan } from '../sampleStories';
import { applyProjectDecline } from './applyProjectDecline';
import {
  assignSamplePeers,
  countPeopleWithoutThreePeers,
  participantSetKey,
} from './assignSamplePeers';
import { assignSampleStories } from './assignSampleStories';
import { buildSampleAnswers } from './buildSampleAnswers';
import { buildSampleReviews } from './buildSampleReviews';
import { cloneSampleAssignments } from './cloneSampleAssignments';
import {
  gatherSampleEvidence,
  type GatherSampleEvidenceDependencies,
} from './gatherSampleEvidence';
import { resolveSampleTeams } from './resolveSampleTeams';
import { selectSamplePeople } from './selectSamplePeople';
import { splitEvidenceByPeriod } from './splitEvidenceByPeriod';

export interface AddSampleDataDependencies extends GatherSampleEvidenceDependencies {
  readonly filterByPeriod: FilterEvidenceByPeriod;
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

/** Elapsed time of a phase, to measure `Add` on `david-dev`. No ids, names or counts of people. */
const timed = async <T>(phase: string, work: () => Promise<T>): Promise<T> => {
  const startedAt = Date.now();
  try {
    return await work();
  } finally {
    logElapsed(`addSampleData phase=${phase}`, startedAt);
  }
};

/**
 * Loads one set of sample data from one to three real teams (D-07 point 15): four Closed reviews,
 * one per period of 90 days going back from today, with made-up answers that follow random
 * stories of people, teams and projects and the person's real Jira evidence of each period, and
 * an Open one with real tasks for the person who loads it. Signals are read once per person
 * (`assignPeers` runs once per distinct set of participants) and evidence once per person. Never
 * one query per row; if writing fails, what was written is removed.
 */
export const addSampleData = async (
  input: { readonly actorAccountId: string; readonly teamIds: unknown },
  dependencies: AddSampleDataDependencies,
): Promise<Result<AddSampleDataResponse>> => {
  const { actorAccountId } = input;
  const { ids, random, samples } = dependencies;
  const totalStartedAt = Date.now();

  let teams;
  try {
    const resolved = await timed('teams', () =>
      resolveSampleTeams(input.teamIds, dependencies.directory),
    );
    if (!resolved.ok) return resolved;
    teams = resolved.value;
  } catch (error) {
    logError('addSampleData: reading the teams failed', error);
    return err('INTERNAL_ERROR', FAILED_MESSAGE);
  }

  const now = dependencies.clock.now();
  // Counted from the start of Add, teams read included, so the 25 s limit holds.
  const startedAt = Date.parse(now) - (Date.now() - totalStartedAt);
  const { closed, open, questions } = buildSampleReviews(
    { actorAccountId, teamIds: teams.map((team) => team.id), now },
    ids,
  );
  const latest = closed[0];
  const oldest = closed[closed.length - 1];
  if (!latest || !oldest) return err('INTERNAL_ERROR', FAILED_MESSAGE);

  // The loader joins every review when they are in none of the teams (D-07); no manager (D-04).
  const people = selectSamplePeople(teams, actorAccountId);
  const plans: readonly SamplePersonPlan[] = assignSampleStories(people, actorAccountId, random);
  const presentIn = (k: number | 'open'): readonly SamplePersonPlan[] =>
    k === 'open' ? plans : plans.filter((plan) => plan.periods[k]?.present === true);
  const participantsOf = (reviewId: string, k: number | 'open'): readonly Participant[] =>
    presentIn(k).map((plan) => ({ reviewId, accountId: plan.accountId, teamId: plan.teamId }));

  // The distinct sets of participants (at most 3): everyone, without the later joiners, without any.
  const reviewSets = [
    ...closed.map((review, k) => participantsOf(review.id, k)),
    participantsOf(open.id, 'open'),
  ];
  const distinct = new Map(
    reviewSets.map((participants) => [participantSetKey(participants), participants] as const),
  );

  let assignedBySet;
  let evidenceBySpan;
  try {
    // Signals and evidence are independent reads: run them together (25 s budget).
    [assignedBySet, evidenceBySpan] = await Promise.all([
      timed('signals', () =>
        assignSamplePeers(
          [...distinct].map(([key, participants]) => ({ key, participants })),
          { periodFrom: latest.periodFrom, periodTo: latest.periodTo },
          { collaborators: dependencies.collaborators, ids, random },
        ),
      ),
      timed('evidence', () =>
        gatherSampleEvidence(
          people.map((person) => person.accountId),
          { from: oldest.periodFrom, to: latest.periodTo },
          dependencies,
        ),
      ),
    ]);
  } catch (error) {
    logError('addSampleData: reading signals failed', error);
    return err('INTERNAL_ERROR', FAILED_MESSAGE);
  }

  const setOf = (participants: readonly Participant[]): readonly Assignment[] =>
    assignedBySet.get(participantSetKey(participants)) ?? [];
  const assignments = cloneSampleAssignments(
    {
      closed: closed.map((review, k) => setOf(participantsOf(review.id, k))),
      open: setOf(participantsOf(open.id, 'open')),
    },
    { closed: closed.map((review) => review.id), open: open.id },
    ids,
    random,
  );
  const short = assignments.closed.reduce(
    (sum, part) => sum + countPeopleWithoutThreePeers(part),
    0,
  );
  if (short > 0) console.warn(`addSampleData: ${short} people with fewer than 3 peers`);

  const evidenceByPeriod = splitEvidenceByPeriod(
    evidenceBySpan,
    closed,
    dependencies.filterByPeriod,
  );
  const storied = applyProjectDecline(plans, evidenceByPeriod, random);
  const planOf = new Map(storied.map((plan) => [plan.accountId, plan]));
  const built = closed.map((review, periodIndex) =>
    buildSampleAnswers(
      assignments.closed[periodIndex] ?? [],
      questions.filter((question) => question.reviewId === review.id),
      evidenceByPeriod[periodIndex] ?? new Map(),
      { ids, random, updatedAt: answeredAt(review.windowCloses), periodIndex, plans: planOf },
    ),
  );

  const reviews = [...closed, open];
  try {
    await timed('write', () =>
      samples.insertSet({
        reviews,
        questions,
        participants: [
          ...closed.flatMap((review, k) => participantsOf(review.id, k)),
          ...participantsOf(open.id, 'open'),
        ],
        assignments: [...assignments.closed.flat(), ...assignments.open],
        answers: built.flatMap((part) => part.answers),
        evidence: built.flatMap((part) => part.evidence),
      }),
    );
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
  await timed('summaries', async () => {
    for (const review of closed) {
      if (Date.parse(dependencies.clock.now()) - startedAt > SAMPLE_ENQUEUE_DEADLINE_MS) break;
      try {
        await dependencies.enqueueSummaries(review.id);
      } catch (error) {
        logError('addSampleData: queueing summaries failed', error);
      }
    }
  });
  logElapsed('addSampleData total', totalStartedAt);

  const response: AddSampleDataResponse = {
    reviewsCreated: reviews.length,
    peopleCount: people.length,
  };
  assertNoPeerAuthorLeak(response);
  return ok(response);
};
