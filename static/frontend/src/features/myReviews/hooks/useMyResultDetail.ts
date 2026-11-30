import type { MyResultDetailView } from '@shared/types';
import { useCallback } from 'react';
import type { MyResultsApi } from '../../../ports/MyResultsApi';
import { useRemoteResult, type RemoteResult } from '../../insights/hooks/useRemoteResult';

export const useMyResultDetail = (
  api: MyResultsApi,
  reviewId: string,
): RemoteResult<MyResultDetailView> => {
  const load = useCallback(() => api.getMyResultDetail({ reviewId }), [api, reviewId]);
  return useRemoteResult(load, 'Unable to load your results');
};
