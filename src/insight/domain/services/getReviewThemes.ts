import { err, ok } from '../../../shared/result';
import type { GetReviewThemesRequest, Result } from '../../../shared/types';
import type { InsightViewer, ReviewThemesView } from '../entities';
import type { DetectThemes, ThemeComment } from '../ports';
import { buildThemes } from './buildThemesAndHeatmap';
import { listPeerComments } from './listPeerComments';
import { loadInsightContext, type InsightReadDependencies } from './loadInsightContext';
import { selectInsightPeople } from './selectInsightPeople';

const MIN_PEOPLE = 3;

const unavailable = (): Result<ReviewThemesView> => err('INTERNAL_ERROR', 'Unable to load themes');

/** Computed on every visit and never stored (D-16). */
export const getReviewThemes = async (
  input: GetReviewThemesRequest & { readonly viewer: InsightViewer },
  dependencies: InsightReadDependencies & { readonly detect: DetectThemes },
): Promise<Result<ReviewThemesView>> => {
  const loaded = await loadInsightContext(input, dependencies);
  if (!loaded.ok) return loaded;
  const { review, data } = loaded.value;
  const selection = await selectInsightPeople(
    {
      teamId: input.teamId,
      projectKey: input.projectKey,
      actorAccountId: input.viewer.actorAccountId,
    },
    loaded.value,
    dependencies,
  );
  if (!selection.ok) return selection;
  const { personIds, teamNames, projects } = selection.value;

  const questions = await dependencies.reviews.listQuestions(review.id);
  const people = personIds
    .map((revieweeId) => ({
      revieweeId,
      comments: listPeerComments(data, questions, revieweeId),
    }))
    .filter((person) => person.comments.length > 0);
  if (people.length < MIN_PEOPLE) return ok({ hidden: true, themes: [] });

  const teamOf = new Map(data.participants.map((p) => [p.accountId, p.teamId]));
  const refs = new Map<string, { revieweeId: string; teamId: string }>();
  const comments: ThemeComment[] = [];
  for (const { revieweeId, comments: own } of people) {
    for (const { competency, text } of own) {
      const ref = `c${comments.length + 1}`;
      refs.set(ref, { revieweeId, teamId: teamOf.get(revieweeId) ?? '' });
      comments.push({ ref, competency, text });
    }
  }

  // Without every name the comments cannot be redacted, so the LLM is not called (D-03).
  const names = await dependencies.names.listDisplayNames(review.id);
  if (!data.participants.every((p) => names.get(p.accountId)?.trim())) return unavailable();
  const detected = await dependencies.detect({ comments, redactedNames: [...names.values()] });
  if (!detected.ok) return unavailable();

  return ok({
    hidden: false,
    themes: buildThemes({ drafts: detected.value, refs, teamNames, projects: projects ?? [] }),
  });
};
