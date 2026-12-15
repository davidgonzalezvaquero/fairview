// Approved texts (D-11). They describe product behaviour: review them whenever a rule they state
// changes. See docs/DECISIONS.md, D-11.
export interface RuleTopicText {
  readonly title: string;
  readonly icon: 'people' | 'lock' | 'evidence' | 'calendar';
  readonly rules: readonly string[];
}

export const REVIEW_RULES_TOPICS: readonly RuleTopicText[] = [
  {
    title: 'Who reviews whom',
    icon: 'people',
    rules: [
      'Each person writes a self-review. Fairview automatically assigns up to 3 peers, based on who they worked with most during the period.',
      'Nobody gets more than 3 peer reviews to write.',
      "While the review is a Draft, HR admins can see and remove assigned peers, but can't add them.",
      'Your manager never reviews you as a peer.',
    ],
  },
  {
    title: 'Anonymity',
    icon: 'lock',
    rules: [
      'Peer answers appear as Peer A, B and C, never with a name.',
      'Peer ratings and comments show only when 3 of 3 peers have answered. Anyone with fewer than 3 assigned peers gets no peer results.',
      'Team and space figures need at least 3 people.',
      'Managers see the results of the people who report to them, with the same rules.',
    ],
  },
  {
    title: 'Evidence and AI',
    icon: 'evidence',
    rules: [
      'A peer rating of 1 or 5 needs at least one piece of evidence. Evidence is optional in self-reviews.',
      'Rovo suggests evidence and summarizes answers. It never gives ratings or ranks people.',
      'Evidence can come from Jira, Confluence, Bitbucket, Goals and Loom videos, and reviewers can search the work of the person they review.',
      'Rovo can suggest review questions. HR admins choose and edit them.',
    ],
  },
  {
    title: 'Timeline',
    icon: 'calendar',
    rules: [
      'Reviews go from Draft to Open to Closed, with no way back. Nothing can be edited after launch.',
      'A review closes automatically after its close date, or when an HR admin selects Close review. Each person can then see their results.',
    ],
  },
];
