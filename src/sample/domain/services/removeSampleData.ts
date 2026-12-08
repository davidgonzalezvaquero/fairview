import { ok } from '../../../shared/result';
import type { RemoveSampleDataResponse, Result } from '../../../shared/types';
import type { SampleDataRepository } from '../ports';

/** Removes every sample review with everything that hangs from it. Real reviews stay. */
export const removeSampleData = async (dependencies: {
  readonly samples: SampleDataRepository;
}): Promise<Result<RemoveSampleDataResponse>> =>
  ok({ reviewsRemoved: await dependencies.samples.removeAll() });
