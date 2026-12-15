/** @forge/bridge may wrap the resolver result in `{ body, metadata }`. */
export const unwrapResponse = <T>(response: T | { body: T }): T => {
  if (response && typeof response === 'object' && 'body' in response) {
    return (response as { body: T }).body;
  }
  return response;
};
