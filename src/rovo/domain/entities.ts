import type {
  ContextSignalKind,
  PersonSummaryView,
  ReviewThemeView,
  SourcedEvidenceType,
  SuggestEvidenceResponse,
  ThemeTone,
} from '../../shared/types';

export type { Evidence, PersonSummary } from '../../shared/types';

/** The only data about an item that reaches the LLM: no names, accountIds, URLs or ratings. */
export interface EvidenceSelectionCandidate {
  /** Opaque per-request reference such as `e1`. */
  readonly ref: string;
  readonly type: SourcedEvidenceType;
  /** Participant names already redacted. */
  readonly title: string;
}

export interface EvidenceSelectionInput {
  readonly question: {
    readonly title: string;
    readonly helpText?: string;
    readonly competency: string;
  };
  readonly candidates: readonly EvidenceSelectionCandidate[];
  readonly maxItems: number;
}

/**
 * Inputs of the Rovo action `suggest-evidence`. All optional: they only narrow down the
 * current user's own pending assessments and never authorise by themselves.
 */
export interface SuggestEvidenceActionInput {
  readonly reviewId?: string;
  readonly questionId?: string;
  readonly assignmentId?: string;
}

/**
 * One assessment question of the current user, offered when the inputs match several.
 * The reviewee's name is allowed here; no accountId and nothing about other reviewers.
 */
export interface SuggestEvidenceChoice {
  readonly reviewId: string;
  readonly assignmentId: string;
  readonly questionId: string;
  readonly reviewName: string;
  readonly revieweeName: string;
  readonly competency: string;
}

export type SuggestEvidenceActionResponse =
  SuggestEvidenceResponse | { readonly choices: readonly SuggestEvidenceChoice[] };

/**
 * The only data of `Strengths` and `Where to grow` that reaches the LLM. No names, ids,
 * ratings or peer labels, and no project signals: those go in a call of their own (D-19).
 */
export interface PersonSummaryInput {
  readonly comments: readonly {
    readonly competency: string;
    /** Participant names already redacted. */
    readonly comment: string;
  }[];
}

/** Validated LLM text. `context` is empty when there are no context notes. */
export interface SummaryDraft {
  readonly strengths: string;
  readonly whereToGrow: string;
  readonly context: string;
}

export interface ThemeDetectionInput {
  readonly comments: readonly {
    readonly ref: string;
    readonly competency: string;
    readonly comment: string;
  }[];
  readonly maxThemes: number;
}

/** Validated LLM theme. The backend counts `refs`; the LLM never provides numbers. */
export interface ThemeDraft {
  readonly title: string;
  readonly tone: ThemeTone;
  readonly refs: readonly string[];
}

/**
 * Inputs of the Rovo actions `get-person-summary` and `get-review-themes`. All optional:
 * they only narrow down what the current user may see and never authorise by themselves.
 */
export interface PersonSummaryActionInput {
  readonly reviewId?: string;
  readonly personKey?: string;
}

export interface ReviewThemesActionInput {
  readonly reviewId?: string;
}

export interface ReviewChoice {
  readonly reviewId: string;
  readonly reviewName: string;
}

export interface PersonChoice extends ReviewChoice {
  readonly personKey: string;
  readonly displayName: string;
}

export type PersonSummaryActionResponse =
  { readonly summary: PersonSummaryView | null } | { readonly choices: readonly PersonChoice[] };

/** No averages, cells or counts of people below a rating: the agent never returns ratings. */
export type ReviewThemesActionResponse =
  | {
      readonly themes: readonly ReviewThemeView[];
      readonly projectSignals: readonly {
        readonly projectName: string;
        readonly kind: ContextSignalKind;
      }[];
    }
  | { readonly choices: readonly ReviewChoice[] };

/**
 * The only data of `Suggest questions` that reaches the LLM (D-21): HR's own text and the
 * competency names. No people, teams, answers or ids.
 */
export interface QuestionDraftInput {
  readonly brief: string;
  readonly changes: readonly string[];
  readonly keep: readonly string[];
  readonly existingCompetencies: readonly string[];
  readonly count: number;
}
