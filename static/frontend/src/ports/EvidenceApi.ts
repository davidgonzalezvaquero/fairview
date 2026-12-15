import type {
  Result,
  SearchEvidenceRequest,
  SearchEvidenceResponse,
  SuggestEvidenceRequest,
  SuggestEvidenceResponse,
  VerifyEvidenceLinkRequest,
  VerifyEvidenceLinkResponse,
} from '@shared/types';

/** Backend access for evidence suggestions and pasted links (FV-4). */
export interface EvidenceApi {
  suggestEvidence(request: SuggestEvidenceRequest): Promise<Result<SuggestEvidenceResponse>>;
  /** Lexical search of the reviewee's work; no LLM. */
  searchEvidence(request: SearchEvidenceRequest): Promise<Result<SearchEvidenceResponse>>;
  verifyEvidenceLink(
    request: VerifyEvidenceLinkRequest,
  ): Promise<Result<VerifyEvidenceLinkResponse>>;
}
