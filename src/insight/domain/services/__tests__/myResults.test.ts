import { assertNoPeerAuthorLeak } from '../../../../shared/anonymity';
import type { Evidence } from '../../../../shared/types';
import type { Review, ReviewInsightData } from '../../entities';
import { dataset, idOf, makeDependencies, review, summary } from '../__fixtures__/insightFakes';
import { getMyResultDetail } from '../getMyResultDetail';
import { getMyResults } from '../getMyResults';

const ME = idOf(1);

const selfItem: Evidence = {
  id: 'ev-1',
  answerId: 'ans-asg-1-self-q1',
  type: 'JIRA',
  externalId: 'ABC-1',
  title: 'Secret title',
  url: 'https://site.example/ABC-1',
  suggestedByRovo: false,
};

/** Two self items and five peer items are stored. */
const setup = (data: ReviewInsightData, stored: Review | null = review) => {
  const base = makeDependencies(data, { review: stored, summary: summary(1) });
  base.data.listSelfEvidence.mockResolvedValue([selfItem, selfItem]);
  base.data.countPeerEvidenceItems.mockResolvedValue(5);
  return {
    ...base,
    participants: {
      listParticipants: jest.fn(async () => data.participants),
      listParticipantsByReviews: jest.fn(
        async (ids: readonly string[]) => new Map(ids.map((id) => [id, data.participants])),
      ),
    },
  };
};

const detail = (dependencies: ReturnType<typeof setup>, actorAccountId = ME) =>
  getMyResultDetail({ reviewId: 'r1', actorAccountId }, dependencies);

const mine = dataset({ n: 1, self: 5, peers: [2, 3, 3] });
const open: Review = { ...review, status: 'OPEN' };

describe("only the viewer's own CLOSED results", () => {
  it('answers the same NOT_FOUND for another actor, an OPEN and an unknown review', async () => {
    const results = await Promise.all([
      detail(setup(mine), idOf(9)),
      detail(setup(mine, open)),
      detail(setup(mine, null)),
    ]);

    for (const result of results) {
      expect(result).toEqual({
        ok: false,
        error: { code: 'NOT_FOUND', message: 'Results not found' },
      });
    }
  });

  it.each([
    ['another actor', idOf(9), review],
    ['an OPEN review', ME, open],
  ])('lists nothing and loads no answers for %s', async (_case, actorAccountId, stored) => {
    const dependencies = setup(mine, stored);

    await expect(getMyResults({ actorAccountId }, dependencies)).resolves.toEqual({
      ok: true,
      value: { results: [] },
    });
    expect(dependencies.data.loadReviewsData).not.toHaveBeenCalled();
  });

  it('reads participants and answers of all the reviews in one call each, never one per review', async () => {
    const dependencies = setup(mine);
    dependencies.reviews.listReviewsByStatus.mockResolvedValue(
      ['a', 'b', 'c', 'd'].map((id) => ({ ...review, id, name: id })),
    );

    const result = await getMyResults({ actorAccountId: ME }, dependencies);

    expect(result.ok && result.value.results).toHaveLength(4);
    expect(dependencies.participants.listParticipantsByReviews).toHaveBeenCalledTimes(1);
    expect(dependencies.data.loadReviewsData).toHaveBeenCalledTimes(1);
    expect(dependencies.data.loadReviewsData).toHaveBeenCalledWith(['a', 'b', 'c', 'd']);
    expect(dependencies.participants.listParticipants).not.toHaveBeenCalled();
    expect(dependencies.data.loadReviewData).not.toHaveBeenCalled();
  });

  it('orders by newest period, then by name', async () => {
    const dependencies = setup(mine);
    dependencies.reviews.listReviewsByStatus.mockResolvedValue([
      { ...review, id: 'old', name: 'Old', periodTo: '2025-06-30' },
      { ...review, id: 'b', name: 'Beta' },
      { ...review, id: 'a', name: 'Alpha' },
    ]);

    const result = await getMyResults({ actorAccountId: ME }, dependencies);

    const ids = result.ok ? result.value.results.map((row) => row.reviewId) : [];
    expect(ids).toEqual(['a', 'b', 'old']);
  });
});

describe('the 3 of 3 threshold', () => {
  it.each([0, 2] as const)('hides everything peer with %i of 3', async (submittedPeers) => {
    const dependencies = setup(dataset({ n: 1, self: 5, submittedPeers }));

    const list = await getMyResults({ actorAccountId: ME }, dependencies);
    const result = await detail(dependencies);

    expect(list.ok && list.value.results[0]).toMatchObject({
      selfAverage: 5,
      peersHidden: true,
      peersAverage: null,
      evidencePercentage: null,
    });
    expect(result.ok && result.value).toMatchObject({
      peersHidden: true,
      peersAverage: null,
      evidenceItems: 2,
    });
    expect(result.ok && result.value.questions.map((q) => q.peersAverage)).toEqual([null, null]);
    expect(result.ok && result.value.summary).toBeUndefined();
    expect(dependencies.data.countPeerEvidenceItems).not.toHaveBeenCalled();
    expect(dependencies.summaries.findSummary).not.toHaveBeenCalled();
  });

  it('shows averages, share, items and summary with 3 of 3', async () => {
    const dependencies = setup(mine);

    const list = await getMyResults({ actorAccountId: ME }, dependencies);
    const result = await detail(dependencies);

    expect(list.ok && list.value.results[0]).toMatchObject({
      selfAverage: 5,
      peersHidden: false,
      peersAverage: 2.7,
      evidencePercentage: 100,
    });
    expect(result.ok && result.value).toMatchObject({
      peersAverage: 2.7,
      evidenceItems: 7,
      summary: { strengths: 'Clear' },
    });
    expect(result.ok && result.value.questions).toEqual([
      {
        questionId: 'q1',
        order: 1,
        title: 'Question 1',
        competency: 'Delivery',
        selfRating: 5,
        peersAverage: 2.7,
      },
      {
        questionId: 'q2',
        order: 2,
        title: 'Question 2',
        competency: 'Teamwork',
        selfRating: 5,
        peersAverage: 2.7,
      },
    ]);
    expect(dependencies.data.countPeerEvidenceItems).toHaveBeenCalledWith('r1', ME);
  });

  it('never sends the context of the summary to the reviewed person', async () => {
    const dependencies = setup(mine);
    dependencies.summaries.findSummary = jest
      .fn()
      .mockResolvedValue({ ...summary(1), context: 'Possible context issue in Atlas' });

    const result = await detail(dependencies);

    expect(result.ok && result.value.summary).toMatchObject({ strengths: 'Clear', context: '' });
  });

  it('does not count the evidence of a self-review that was not submitted', async () => {
    const dependencies = setup(dataset({ n: 1, self: null }));

    const result = await detail(dependencies);

    expect(result.ok && result.value).toMatchObject({ selfAverage: null, evidenceItems: 5 });
    expect(dependencies.data.listSelfEvidence).not.toHaveBeenCalled();
  });
});

describe('anonymity of the responses (D-03)', () => {
  it('carries no author, answer, label, comment or evidence item', async () => {
    const dependencies = setup(mine);

    const list = await getMyResults({ actorAccountId: ME }, dependencies);
    const result = await detail(dependencies);

    for (const response of [list, result]) {
      expect(response.ok).toBe(true);
      expect(() => assertNoPeerAuthorLeak(response)).not.toThrow();
      expect(JSON.stringify(response)).not.toMatch(
        /accountId|assignmentId|answerId|acc-|asg-|ans-|label|Peer|comment|https:|Secret/,
      );
    }
  });
});

describe('sample reviews (D-07)', () => {
  const sample: Review = { ...review, isSample: true, createdBy: ME };

  it("asks only for the actor's own samples and labels the row", async () => {
    const dependencies = setup(mine, sample);
    dependencies.reviews.listReviewsByStatus.mockResolvedValue([sample]);

    const result = await getMyResults({ actorAccountId: ME }, dependencies);

    expect(dependencies.reviews.listReviewsByStatus).toHaveBeenCalledWith('CLOSED', {
      kind: 'OWNED_BY',
      accountId: ME,
    });
    expect(result.ok && result.value.results[0]?.isSample).toBe(true);
  });

  it('shows the detail of a sample to its loader only, as not found to anyone else', async () => {
    const own = await detail(setup(mine, sample));
    expect(own.ok && own.value.isSample).toBe(true);

    const other = { ...sample, createdBy: idOf(9) };
    await expect(detail(setup(mine, other))).resolves.toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });
});
