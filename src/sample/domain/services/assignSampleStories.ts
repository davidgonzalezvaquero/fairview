import type { RandomSource } from '../../../assignment/domain/ports';
import { shuffleItems } from '../../../assignment/domain/services/shuffleItems';
import { SAMPLE_CLOSED_REVIEWS } from '../sampleConstants';
import {
  DISAGREE_SELF_SHIFT,
  INFLATED_PEER_SHIFT,
  INFLATED_SELF_SHIFT,
  NEW_JOINER_PEER_SHIFT,
  NEW_JOINER_SELF_SHIFT,
  RECOVERS_PEER_SHIFT,
  SAMPLE_MAX_STORY_SLOTS,
  SAMPLE_MIN_STORY_SLOTS,
  SAMPLE_NEW_JOINER_MIN_TEAM_SIZE,
  SAMPLE_NEW_JOINER_PER_PEOPLE,
  SAMPLE_ORDINARY_THEME_PERCENT,
  SAMPLE_STORIES,
  STEADY_PEER_SHIFT,
  STEADY_SELF_SHIFT,
  TEAM_DIP_SHIFT_AFTER,
  TEAM_DIP_SHIFT_AT_DIP,
  UNDERRATES_PEER_SHIFT,
  UNDERRATES_SELF_SHIFT,
  type SamplePeriodPlan,
  type SamplePersonPlan,
  type SamplePersonStory,
} from '../sampleStories';
import type { SamplePerson } from './selectSamplePeople';

const PERIODS = SAMPLE_CLOSED_REVIEWS;
/** A team needs this many people to have a team-wide dip (its heatmap row needs 3). */
const TEAM_DIP_MIN_PEOPLE = 3;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const periodsOf = (build: (k: number) => Partial<SamplePeriodPlan>): readonly SamplePeriodPlan[] =>
  Array.from({ length: PERIODS }, (_, k) => ({
    present: true,
    peerShift: 0,
    wide: false,
    ...build(k),
  }));

interface Choices {
  /** Period of the dip of RECOVERS_AFTER_DIP (1 or 2). */
  readonly recoversAt: 1 | 2;
  /** First period (0 or 1) in which each NEW_JOINER is present, in the order they are given out. */
  readonly joinedAt: () => 0 | 1;
  readonly steadyTheme: 'COMMUNICATION' | 'UNBLOCKING';
  readonly random: RandomSource;
}

const planOf = (
  person: SamplePerson,
  story: SamplePersonStory,
  choices: Choices,
): SamplePersonPlan => {
  const { random } = choices;
  switch (story) {
    case 'RECOVERS_AFTER_DIP': {
      const at = choices.recoversAt;
      const shifts = RECOVERS_PEER_SHIFT[at];
      return {
        ...person,
        story,
        periods: periodsOf((k) => ({
          peerShift: shifts[k] as number,
          ...(k === at
            ? { theme: 'FOLLOW_UP' as const }
            : k === 0
              ? { theme: 'UNBLOCKING' as const }
              : {}),
        })),
      };
    }
    case 'INFLATED_SELF_CLOSES':
      return {
        ...person,
        story,
        periods: periodsOf((k) => ({
          peerShift: INFLATED_PEER_SHIFT[k] as number,
          selfShift: INFLATED_SELF_SHIFT[k] as number,
        })),
      };
    case 'STEADY_STRONG':
      return {
        ...person,
        story,
        periods: periodsOf(() => ({
          peerShift: STEADY_PEER_SHIFT,
          selfShift: STEADY_SELF_SHIFT,
          theme: choices.steadyTheme,
        })),
      };
    case 'UNDERRATES_SELF':
      return {
        ...person,
        story,
        periods: periodsOf((k) => ({
          peerShift: UNDERRATES_PEER_SHIFT[k] as number,
          selfShift: UNDERRATES_SELF_SHIFT[k] as number,
        })),
      };
    case 'PEERS_DISAGREE':
      return {
        ...person,
        story,
        periods: periodsOf(() => ({ wide: true, selfShift: DISAGREE_SELF_SHIFT })),
      };
    case 'NEW_JOINER': {
      const joinedAt = choices.joinedAt();
      const shifts = NEW_JOINER_PEER_SHIFT[joinedAt];
      return {
        ...person,
        story,
        periods: periodsOf((k) => ({
          present: k <= joinedAt,
          peerShift: shifts[k] as number,
          selfShift: NEW_JOINER_SELF_SHIFT,
        })),
      };
    }
    case 'ORDINARY':
      return {
        ...person,
        story,
        periods: periodsOf(() =>
          random.nextInt(100) < SAMPLE_ORDINARY_THEME_PERCENT
            ? { theme: 'COMMUNICATION' as const }
            : {},
        ),
      };
  }
};

/** Adds the dip of a whole team to the plans of its people. */
const withTeamDip = (plan: SamplePersonPlan, dipAt: number): SamplePersonPlan => ({
  ...plan,
  periods: plan.periods.map((period, k): SamplePeriodPlan => {
    const shift = k === dipAt ? TEAM_DIP_SHIFT_AT_DIP : k === dipAt - 1 ? TEAM_DIP_SHIFT_AFTER : 0;
    return {
      ...period,
      peerShift: period.peerShift + shift,
      ...(k === dipAt && period.theme === undefined ? { theme: 'FOLLOW_UP' as const } : {}),
    };
  }),
});

/**
 * Gives each person of a set a story, 100 % at random from `random` (every Add is different;
 * D-07 point 15). `slots = clamp(floor(N / 2), 2, 6)` people get one of the six stories (the
 * rest are ORDINARY); a new joiner needs a team of 5 or more, never the loader, at most
 * `floor(N / 4)` per set and always leaves 4 in the team. With two or more teams one team with
 * 3 or more people has a dip. When a dip exists at least one is at k1, so the themes of the last
 * two reviews move. Stories depend on the REVIEWED person, their team and project, never on a
 * reviewer, and are not stored (D-03).
 */
export const assignSampleStories = (
  people: readonly SamplePerson[],
  actorAccountId: string,
  random: RandomSource,
): readonly SamplePersonPlan[] => {
  const size = people.length;
  const slots = Math.min(
    size,
    clamp(Math.floor(size / 2), SAMPLE_MIN_STORY_SLOTS, SAMPLE_MAX_STORY_SLOTS),
  );
  const teamSize = new Map<string, number>();
  for (const person of people) teamSize.set(person.teamId, (teamSize.get(person.teamId) ?? 0) + 1);

  const stories = shuffleItems(SAMPLE_STORIES, random).slice(0, slots);
  const order = shuffleItems(people, random);
  const storyOf = new Map<string, SamplePersonStory>();
  const joinersOf = new Map<string, number>();
  let joiners = 0;
  for (const story of stories) {
    const chosen = order.find((person) => {
      if (storyOf.has(person.accountId)) return false;
      if (story !== 'NEW_JOINER') return true;
      return (
        person.accountId !== actorAccountId &&
        joiners < Math.floor(size / SAMPLE_NEW_JOINER_PER_PEOPLE) &&
        (teamSize.get(person.teamId) ?? 0) >=
          SAMPLE_NEW_JOINER_MIN_TEAM_SIZE + (joinersOf.get(person.teamId) ?? 0)
      );
    });
    if (!chosen) continue;
    storyOf.set(chosen.accountId, story);
    if (story === 'NEW_JOINER') {
      joiners += 1;
      joinersOf.set(chosen.teamId, (joinersOf.get(chosen.teamId) ?? 0) + 1);
    }
  }

  // Dips: a person's (T) and a team's (kd). If any exists and none is at k1, one is moved there.
  const hasRecovers = [...storyOf.values()].includes('RECOVERS_AFTER_DIP');
  const dipTeams = shuffleItems(
    [...teamSize].filter(([, count]) => count >= TEAM_DIP_MIN_PEOPLE).map(([teamId]) => teamId),
    random,
  );
  const dipTeam = teamSize.size >= 2 ? dipTeams[0] : undefined;
  let recoversAt: 1 | 2 = random.nextInt(2) === 0 ? 1 : 2;
  let dipAt = 1 + random.nextInt(2);
  if (hasRecovers && dipTeam !== undefined && recoversAt !== 1 && dipAt !== 1) dipAt = 1;
  if (hasRecovers && dipTeam === undefined) recoversAt = 1;
  if (!hasRecovers && dipTeam !== undefined) dipAt = 1;

  const choices: Choices = {
    recoversAt,
    joinedAt: () => (random.nextInt(2) === 0 ? 0 : 1),
    steadyTheme: random.nextInt(2) === 0 ? 'COMMUNICATION' : 'UNBLOCKING',
    random,
  };
  return people.map((person) => {
    const plan = planOf(person, storyOf.get(person.accountId) ?? 'ORDINARY', choices);
    return dipTeam !== undefined && person.teamId === dipTeam ? withTeamDip(plan, dipAt) : plan;
  });
};
