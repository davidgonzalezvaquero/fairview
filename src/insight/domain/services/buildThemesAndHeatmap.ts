import type { ThemeDraft } from '../../../rovo/domain/entities';
import type {
  ContextSignalView,
  ProjectRowView,
  RelativeHeatCellView,
  ThemeScopeView,
} from '../../../shared/types';
import type {
  InsightAnswer,
  ProjectHeatmapView,
  ProjectMembership,
  Question,
  ReviewInsightData,
  ReviewThemeView,
} from '../entities';
import { evidencePercentageOf } from './calculateScores';
import { groupAnswersByPerson } from './groupAnswersByPerson';
import { groupQuestionsByCompetency } from './groupQuestionsByCompetency';
import { referenceAverageOf, relativeCellOf } from './relativeHeat';
import { MIN_PEOPLE } from '../thresholds';

/**
 * Fixed rule, never decided by the LLM. `POSSIBLE_CONTEXT_ISSUE` only when the project Overall
 * is clearly lower than the review mean (block 06); `LOW_EVIDENCE` keeps D-13 (provisional).
 */
const signalOf = (
  overall: RelativeHeatCellView | null,
  answers: readonly InsightAnswer[],
): ContextSignalView => {
  if (overall?.band === 'CLEARLY_LOWER') return { kind: 'POSSIBLE_CONTEXT_ISSUE' };
  const withEvidence = answers.filter((answer) => answer.hasEvidence).length;
  const percentage = evidencePercentageOf(answers);
  return percentage !== null && withEvidence * 2 < answers.length
    ? { kind: 'LOW_EVIDENCE', evidencePercentage: percentage }
    : { kind: 'NONE' };
};

/**
 * Averages of the people of each project, relative to the review mean of each column.
 * `reference` is the data of the viewer's scope WITHOUT team or project filters, so a manager
 * never gets figures from outside their reports (R3). A row needs 3 people; its cells and
 * signal need 3 of them with visible peer data. The reference needs 3 eligible users too.
 */
export const buildHeatmap = (input: {
  readonly data: ReviewInsightData;
  readonly reference: ReviewInsightData;
  readonly questions: readonly Question[];
  readonly projects: readonly ProjectMembership[];
}): ProjectHeatmapView => {
  const competencies = groupQuestionsByCompetency(input.questions);
  const participants = new Set(input.data.participants.map((p) => p.accountId));
  const groupOf = groupAnswersByPerson(input.data);

  const referenceGroupOf = groupAnswersByPerson(input.reference);
  const referenceEligible = input.reference.participants
    .map((p) => referenceGroupOf(p.accountId))
    .filter((group) => group.peerEligible);
  const referenceAnswers =
    referenceEligible.length >= MIN_PEOPLE ? referenceEligible.flatMap((g) => g.peerAnswers) : [];
  const reviewAverage = referenceAverageOf(referenceAnswers);
  const columns = competencies.map((group) => ({
    key: group.key,
    competency: group.competency,
    questionIds: group.questionIds,
    reviewAverage: referenceAverageOf(
      referenceAnswers.filter((answer) => group.questionIds.has(answer.questionId)),
    ),
  }));

  const rows = input.projects.flatMap((project): ProjectRowView[] => {
    const members = [...new Set(project.memberAccountIds)].filter((id) => participants.has(id));
    if (members.length < MIN_PEOPLE) return [];
    const eligible = members.map(groupOf).filter((group) => group.peerEligible);
    const visible = eligible.length >= MIN_PEOPLE;
    const answers = visible ? eligible.flatMap((group) => group.peerAnswers) : [];
    const overall = relativeCellOf(answers, reviewAverage);
    return [
      {
        projectKey: project.projectKey,
        projectName: project.projectName,
        peopleCount: members.length,
        overall,
        cells: columns.map(({ questionIds, reviewAverage: reference }) =>
          relativeCellOf(
            answers.filter((answer) => questionIds.has(answer.questionId)),
            reference,
          ),
        ),
        signal: visible ? signalOf(overall, answers) : undefined,
      },
    ];
  });

  return {
    columns: columns.map(({ key, competency, reviewAverage }) => ({
      key,
      competency,
      reviewAverage,
    })),
    reviewAverage,
    rows: rows.sort(
      (left, right) =>
        left.projectName.localeCompare(right.projectName) ||
        left.projectKey.localeCompare(right.projectKey),
    ),
  };
};

interface ThemeSource {
  readonly revieweeId: string;
  readonly teamId: string;
}

/**
 * `mostly X` (more than half of the mentions) wins over the team or team count, unless
 * several projects tie for the most mentions.
 */
const scopeOf = (
  sources: readonly ThemeSource[],
  teamNames: ReadonlyMap<string, string>,
  projects: readonly ProjectMembership[],
): ThemeScopeView | undefined => {
  // TODO(D-15): precedence between `mostly X` and the team is not defined (docs/DECISIONS.md).
  const [mostly, runnerUp] = projects
    .map((project) => ({
      name: project.projectName,
      mentions: sources.filter((s) => project.memberAccountIds.includes(s.revieweeId)).length,
    }))
    .filter((project) => project.mentions * 2 > sources.length)
    .sort((left, right) => right.mentions - left.mentions);
  if (mostly && mostly.mentions !== runnerUp?.mentions)
    return { kind: 'MOSTLY_PROJECT', name: mostly.name };

  const teamIds = [...new Set(sources.map((source) => source.teamId))];
  if (teamIds.length > 1) return { kind: 'TEAMS', count: teamIds.length };
  const name = teamNames.get(teamIds[0] ?? '');
  return name === undefined ? undefined : { kind: 'TEAM', name };
};

/**
 * Counts and scopes the themes the LLM found. `refs` are the comments sent in this request.
 * A theme is kept only when its comments are about 3 or more people (D-03).
 */
export const buildThemes = (input: {
  readonly drafts: readonly ThemeDraft[];
  readonly refs: ReadonlyMap<string, ThemeSource>;
  readonly teamNames: ReadonlyMap<string, string>;
  readonly projects: readonly ProjectMembership[];
}): readonly ReviewThemeView[] =>
  input.drafts
    .flatMap((draft): ReviewThemeView[] => {
      const sources = [...new Set(draft.refs)].flatMap((ref) => input.refs.get(ref) ?? []);
      if (new Set(sources.map((source) => source.revieweeId)).size < MIN_PEOPLE) return [];
      return [
        {
          title: draft.title,
          mentions: sources.length,
          tone: draft.tone,
          scope: scopeOf(sources, input.teamNames, input.projects),
        },
      ];
    })
    .sort((left, right) => right.mentions - left.mentions || left.title.localeCompare(right.title));
