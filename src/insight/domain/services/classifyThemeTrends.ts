import type { ThemeDraft } from '../../../rovo/domain/entities';
import type { CrossPeriodThemeView, ThemeTrend } from '../entities';
import { MIN_PEOPLE } from '../thresholds';

/** One tenth = 10 percentage points of relative weight (D-18). */
const TREND_DIVISOR = 10;

interface ThemeRefSource {
  readonly reviewId: string;
  readonly revieweeId: string;
}

interface Share {
  readonly count: number;
  readonly sent: number;
  readonly people: number;
}

const shareOf = (
  sources: readonly ThemeRefSource[],
  reviewId: string,
  sent: ReadonlyMap<string, number>,
): Share => {
  const own = sources.filter((source) => source.reviewId === reviewId);
  return {
    count: own.length,
    sent: Math.max(1, sent.get(reviewId) ?? 0),
    people: new Set(own.map((source) => source.revieweeId)).size,
  };
};

/** Compared as integers, so a change of exactly 10 points is never lost to rounding. */
const trendOf = (previous: Share, latest: Share): ThemeTrend => {
  const change = (latest.count * previous.sent - previous.count * latest.sent) * TREND_DIVISOR;
  const whole = latest.sent * previous.sent;
  if (change >= whole) return 'UP';
  return change <= -whole ? 'DOWN' : 'STABLE';
};

/**
 * Direction of the themes the LLM found; the LLM never decides it. A theme needs comments
 * about 3 people within one review, and no weight or count leaves this function (D-03).
 */
export const classifyThemeTrends = (input: {
  readonly drafts: readonly ThemeDraft[];
  readonly refs: ReadonlyMap<string, ThemeRefSource>;
  readonly previousId: string;
  readonly latestId: string;
  /** Comments sent, by reviewId. */
  readonly sent: ReadonlyMap<string, number>;
}): readonly CrossPeriodThemeView[] =>
  input.drafts
    .flatMap((draft) => {
      const sources = [...new Set(draft.refs)].flatMap((ref) => input.refs.get(ref) ?? []);
      const previous = shareOf(sources, input.previousId, input.sent);
      const latest = shareOf(sources, input.latestId, input.sent);
      if (previous.people < MIN_PEOPLE && latest.people < MIN_PEOPLE) return [];
      const theme: CrossPeriodThemeView = {
        title: draft.title,
        tone: draft.tone,
        trend: trendOf(previous, latest),
      };
      return [{ theme, weight: latest.count / latest.sent }];
    })
    .sort(
      (left, right) =>
        right.weight - left.weight || left.theme.title.localeCompare(right.theme.title),
    )
    .map(({ theme }) => theme);
