import { defaultReviewDates } from '@shared/defaultReviewDates';
import type { ReviewQuestionInput } from '@shared/types';

export interface ReviewFormState {
  readonly id?: string;
  readonly name: string;
  readonly periodFrom: string;
  readonly periodTo: string;
  readonly windowOpens: string;
  readonly windowCloses: string;
  readonly teamIds: readonly string[];
  readonly questions: readonly ReviewQuestionInput[];
}

/** Same questions as the backend `QUESTION_TEMPLATE`; keep both in sync. */
export const newReviewTemplate = (today: Date): ReviewFormState => ({
  name: '',
  ...defaultReviewDates(today),
  teamIds: [],
  questions: [
    {
      title: 'Plans and completes their work with the expected quality.',
      helpText: 'Think about how work was broken down, estimated and finished in the period.',
      competency: 'Execution',
    },
    {
      title: 'Delivers what they commit to, on time.',
      helpText: 'Think about commitments, deadlines and how scope changes were handled.',
      competency: 'Delivery',
    },
    {
      title: 'Works with others to reach shared goals.',
      helpText: 'Think about shared work items, reviews and help given to the team.',
      competency: 'Collaboration',
    },
    {
      title: 'Shares information and context clearly and on time.',
      helpText: 'Think about comments, pages and updates others relied on.',
      competency: 'Communication',
    },
    {
      title: 'Takes responsibility for outcomes and follows problems through.',
      helpText: 'Think about issues they picked up, unblocked or saw to the end.',
      competency: 'Ownership',
    },
  ],
});
