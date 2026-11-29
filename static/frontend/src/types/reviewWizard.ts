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
export const NEW_REVIEW_TEMPLATE: ReviewFormState = {
  name: '',
  periodFrom: '2027-01-01',
  periodTo: '2027-03-31',
  windowOpens: '2027-04-01',
  windowCloses: '2027-04-15',
  teamIds: [],
  questions: [
    { title: 'Execution', competency: 'Execution' },
    { title: 'Delivery', competency: 'Delivery' },
    { title: 'Collaboration', competency: 'Collaboration' },
    { title: 'Communication', competency: 'Communication' },
    { title: 'Ownership', competency: 'Ownership' },
  ],
};
