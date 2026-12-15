import type { ReactElement } from 'react';
import { PersonAnswers, type PersonAnswersProps } from '../features/insights/answers/PersonAnswers';

/** `View answers`: full page with its own URL (D-05, wireframe 05). */
export const PersonAnswersPage = (props: PersonAnswersProps): ReactElement => (
  <PersonAnswers {...props} />
);
