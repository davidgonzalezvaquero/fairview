import AiSparkleModule from '@atlaskit/icon/core/ai-sparkle';
import type { NewCoreIconProps } from '@atlaskit/icon/types';
import { token } from '@atlaskit/tokens';
import type { ReactElement } from 'react';
import { atlaskitIcon } from '../features/reviewWizard/components/atlaskitIcon';

const AiSparkleIcon = atlaskitIcon(AiSparkleModule);

/**
 * ADS AI sparkle in the discovery color. Decorative: the text next to it says "Rovo". It takes
 * the icon props so it also works as a Button `iconBefore`.
 */
export const RovoSparkle = (props: Partial<NewCoreIconProps>): ReactElement => (
  <AiSparkleIcon {...props} label="" color={token('color.icon.discovery')} />
);
