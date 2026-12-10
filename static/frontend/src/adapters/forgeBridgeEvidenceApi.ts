import { invoke } from './prefetchedInvoke';
import type {
  Result,
  SuggestEvidenceRequest,
  SuggestEvidenceResponse,
  VerifyEvidenceLinkRequest,
  VerifyEvidenceLinkResponse,
} from '@shared/types';
import type { EvidenceApi } from '../ports/EvidenceApi';
import { unwrapResponse } from './unwrapResponse';

export const forgeBridgeEvidenceApi: EvidenceApi = {
  suggestEvidence: async (
    request: SuggestEvidenceRequest,
  ): Promise<Result<SuggestEvidenceResponse>> =>
    unwrapResponse(
      await invoke<SuggestEvidenceRequest, Result<SuggestEvidenceResponse>>(
        'suggestEvidence',
        request,
      ),
    ),

  verifyEvidenceLink: async (
    request: VerifyEvidenceLinkRequest,
  ): Promise<Result<VerifyEvidenceLinkResponse>> =>
    unwrapResponse(
      await invoke<VerifyEvidenceLinkRequest, Result<VerifyEvidenceLinkResponse>>(
        'verifyEvidenceLink',
        request,
      ),
    ),
};
