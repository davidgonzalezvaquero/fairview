import type { ThemeDraft } from '../../../rovo/domain/entities';
import type {
  ContextSignalView,
  HeatBand,
  HeatCellView,
  ProjectRowView,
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
import { averageOf, evidencePercentageOf, meanOf } from './calculateScores';
import { groupAnswersByPerson } from './groupAnswersByPerson';

const MIN_PEOPLE = 3;

const bandOf = (value: number): HeatBand => {
  if (value < 3) return 'LOW';
  if (value < 3.5) return 'FAIR';
  return value < 4 ? 'GOOD' : 'HIGH';
};

export const cellOf = (answers: readonly InsightAnswer[]): HeatCellView | null => {
  const value = averageOf(answers.map((answer) => answer.rating));
  return value === null ? null : { value, band: bandOf(value) };
};

/** Fixed rule of D-13, in order of precedence. The LLM never decides it. */
const signalOf = (members: readonly (readonly InsightAnswer[])[]): ContextSignalView => {
  const lowPeople = members.filter((answers) => {
    const mean = meanOf(answers.map((answer) => answer.rating));
    return mean !== null && mean < 3;
  }).length;
  if (lowPeople * 2 > members.length) return { kind: 'POSSIBLE_CONTEXT_ISSUE' };
  const answers = members.flat();
  const withEvidence = answers.filter((answer) => answer.hasEvidence).length;
  const percentage = evidencePercentageOf(answers);
  return percentage !== null && withEvidence * 2 < answers.length
    ? { kind: 'LOW_EVIDENCE', evidencePercentage: percentage }
    : { kind: 'NONE' };
};

/**
 * Averages of the people of each project. A row needs 3 people; its cells and signal need
 * 3 of them with visible peer data.
 */
export const buildHeatmap = (input: {
  readonly data: ReviewInsightData;
  readonly questions: readonly Question[];
  readonly projects: readonly ProjectMembership[];
}): ProjectHeatmapView => {
  const questions = [...input.questions].sort((left, right) => left.order - right.order);
  const competencies = [...new Set(questions.map((question) => question.competency))];
  const competencyOf = new Map(questions.map((q) => [q.id, q.competency]));
  const participants = new Set(input.data.participants.map((p) => p.accountId));
  const groupOf = groupAnswersByPerson(input.data);

  const rows = input.projects.flatMap((project): ProjectRowView[] => {
    const members = [...new Set(project.memberAccountIds)].filter((id) => participants.has(id));
    if (members.length < MIN_PEOPLE) return [];
    const eligible = members
      .map(groupOf)
      .filter((group) => group.peerEligible)
      .map((group) => group.peerAnswers);
    const visible = eligible.length >= MIN_PEOPLE;
    const answers = visible ? eligible.flat() : [];
    return [
      {
        projectKey: project.projectKey,
        projectName: project.projectName,
        peopleCount: members.length,
        overall: cellOf(answers),
        cells: competencies.map((competency) =>
          cellOf(answers.filter((answer) => competencyOf.get(answer.questionId) === competency)),
        ),
        signal: visible ? signalOf(eligible) : undefined,
      },
    ];
  });

  return {
    competencies,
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
