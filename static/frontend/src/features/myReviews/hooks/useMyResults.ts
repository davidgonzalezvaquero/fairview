import type { GetMyResultsResponse } from '@shared/types';
import { useCallback } from 'react';
import type { MyResultsApi } from '../../../ports/MyResultsApi';
import { useRemoteResult, type RemoteResult } from '../../insights/hooks/useRemoteResult';

export const useMyResults = (api: MyResultsApi): RemoteResult<GetMyResultsResponse> => {
  const load = useCallback(() => api.getMyResults(), [api]);
  return useRemoteResult(load, 'Unable to load your results');
};
