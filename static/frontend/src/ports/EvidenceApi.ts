import type {
  Result,
  SuggestEvidenceRequest,
  SuggestEvidenceResponse,
  VerifyEvidenceLinkRequest,
  VerifyEvidenceLinkResponse,
} from '@shared/types';

/** Backend access for evidence suggestions and pasted links (FV-4). */
export interface EvidenceApi {
  suggestEvidence(request: SuggestEvidenceRequest): Promise<Result<SuggestEvidenceResponse>>;
  verifyEvidenceLink(
    request: VerifyEvidenceLinkRequest,
  ): Promise<Result<VerifyEvidenceLinkResponse>>;
}
