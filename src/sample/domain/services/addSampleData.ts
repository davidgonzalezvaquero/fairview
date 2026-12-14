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
import {
  SAMPLE_ENQUEUE_DEADLINE_MS,
  SAMPLE_MIN_TEAM_SIZE,
  SAMPLE_PERIOD_PROFILES,
} from '../sampleConstants';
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
import { fillPeriodsWithoutEvidence } from './fillPeriodsWithoutEvidence';
import {
  gatherSampleEvidence,
  type GatherSampleEvidenceDependencies,
} from './gatherSampleEvidence';
import { pickAnnualTeams, planSampleCalendar } from './planSampleCalendar';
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
 * Loads one set of sample data from one to five real teams (D-07, 2026-12-14): up to eight Closed
 * reviews (7 quarters and the previous year, `planSampleCalendar`; those whose teams have fewer
 * than 4 people are left out), with made-up answers that follow random stories of people, teams
 * and projects and the person's real Jira evidence, and an Open one with real tasks for the
 * person who loads it. Signals are read once per person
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
  const chosenTeams = teams.map((team) => team.id);
  // The loader joins the first team when they are in none (D-07); no manager (D-04).
  const people = selectSamplePeople(teams, actorAccountId);
  const plans: readonly SamplePersonPlan[] = assignSampleStories(people, actorAccountId, random);
  // The position of the year depends on the dates alone, so its teams are picked first.
  const annualSlot = planSampleCalendar(now, chosenTeams).findIndex((slot) => slot.annual);
  const peopleOf = (teamId: string): number =>
    plans.filter((plan) => plan.teamId === teamId && plan.periods[annualSlot]?.present === true)
      .length;
  const calendar = planSampleCalendar(
    now,
    chosenTeams,
    pickAnnualTeams(chosenTeams, peopleOf, SAMPLE_MIN_TEAM_SIZE),
  );
  const presentIn = (slot: number): readonly SamplePersonPlan[] =>
    plans.filter(
      (plan) =>
        calendar[slot]?.teamIds.includes(plan.teamId) && plan.periods[slot]?.present === true,
    );
  // A review needs 4 people, so that each one can have 3 peers.
  const slots = calendar
    .map((_, slot) => slot)
    .filter((slot) => presentIn(slot).length >= SAMPLE_MIN_TEAM_SIZE);
  const { closed, open, questions } = buildSampleReviews(
    {
      actorAccountId,
      teamIds: chosenTeams,
      slots: slots.map((slot) => calendar[slot]!),
      now,
    },
    ids,
  );
  const latest = closed[0];
  if (!latest) return err('INTERNAL_ERROR', FAILED_MESSAGE);

  const toParticipants = (
    reviewId: string,
    present: readonly SamplePersonPlan[],
  ): readonly Participant[] =>
    present.map((plan) => ({ reviewId, accountId: plan.accountId, teamId: plan.teamId }));
  const closedParticipants = closed.map((review, index) =>
    toParticipants(review.id, presentIn(slots[index]!)),
  );
  const openParticipants = toParticipants(open.id, plans);

  // The distinct sets of participants: `assignPeers` runs once for each.
  const distinct = new Map(
    [...closedParticipants, openParticipants].map(
      (participants) => [participantSetKey(participants), participants] as const,
    ),
  );
  const span = {
    from: closed.map((review) => review.periodFrom).sort()[0]!,
    to: latest.periodTo,
  };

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
          span,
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
    { closed: closedParticipants.map(setOf), open: setOf(openParticipants) },
    { closed: closed.map((review) => review.id), open: open.id },
    ids,
    random,
  );
  const short = assignments.closed.reduce(
    (sum, part) => sum + countPeopleWithoutThreePeers(part),
    0,
  );
  if (short > 0) console.warn(`addSampleData: ${short} people with fewer than 3 peers`);

  // Both indexed by slot, like the stories.
  const evidenceByPeriod = splitEvidenceByPeriod(
    evidenceBySpan,
    calendar,
    dependencies.filterByPeriod,
  );
  const storied = applyProjectDecline(plans, evidenceByPeriod, random);
  const planOf = new Map(storied.map((plan) => [plan.accountId, plan]));
  const attachable = fillPeriodsWithoutEvidence(evidenceByPeriod, evidenceBySpan);
  // The newest review takes the first profile and the oldest the last, however many there are.
  const profileStep = (SAMPLE_PERIOD_PROFILES.length - 1) / Math.max(closed.length - 1, 1);
  const built = closed.map((review, index) =>
    buildSampleAnswers(
      assignments.closed[index] ?? [],
      questions.filter((question) => question.reviewId === review.id),
      attachable[slots[index]!] ?? new Map(),
      {
        ids,
        random,
        updatedAt: answeredAt(review.windowCloses),
        periodIndex: slots[index]!,
        profileIndex: Math.round(index * profileStep),
        plans: planOf,
      },
    ),
  );

  const reviews = [...closed, open];
  try {
    await timed('write', () =>
      samples.insertSet({
        reviews,
        questions,
        participants: [...closedParticipants.flat(), ...openParticipants],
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
