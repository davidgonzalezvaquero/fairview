import { err, ok } from '../../../shared/result';
import type { GetPersonAnswersRequest, Result } from '../../../shared/types';
import type { InsightViewer, PersonAnswersView } from '../entities';
import { buildPersonAnswers } from './buildPersonAnswers';
import { groupAnswersByPerson } from './groupAnswersByPerson';
import { loadInsightContext, type InsightReadDependencies } from './loadInsightContext';

/** Reads the stored summary only: opening the panel never generates one. */
export const getPersonAnswers = async (
  input: GetPersonAnswersRequest & { readonly viewer: InsightViewer },
  dependencies: InsightReadDependencies,
): Promise<Result<PersonAnswersView>> => {
  const loaded = await loadInsightContext(input, dependencies);
  if (!loaded.ok) return loaded;
  const { review, data, participants } = loaded.value;
  const person = participants.find(
    (p) => dependencies.keys.keyFor(review.id, p.accountId) === input.personKey,
  );
  // Unknown and out of scope look the same.
  if (!person) return err('NOT_FOUND', 'Person not found');

  const names = await dependencies.names.listDisplayNames(review.id);
  const displayName = names.get(person.accountId)?.trim();
  if (!displayName) return err('INTERNAL_ERROR', 'Unable to load participant names');
  const teamNames = await dependencies.teams.listTeamNames(input.viewer.actorAccountId);
  const group = groupAnswersByPerson(data)(person.accountId);

  const view = buildPersonAnswers({
    data,
    questions: await dependencies.reviews.listQuestions(review.id),
    revieweeId: person.accountId,
    personKey: input.personKey,
    displayName,
    teamName: teamNames.get(person.teamId),
    selfEvidence: group.selfSubmitted
      ? await dependencies.data.listSelfEvidence(review.id, person.accountId)
      : [],
    summary: group.peerEligible
      ? await dependencies.summaries.findSummary(review.id, person.accountId)
      : null,
  });
  // D-07: the page shows `Sample` for an example review.
  return ok(review.isSample === true ? { ...view, isSample: true } : view);
};
