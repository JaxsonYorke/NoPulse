export type PartialQueryResult<T> = {
  data: T | undefined;
  isPending: boolean;
  isError: boolean;
};

export function collectPartialQueryResults<T>(results: readonly PartialQueryResult<T>[]) {
  const loaded: { index: number; data: T }[] = [];
  let pendingCount = 0;
  let failedCount = 0;

  results.forEach((result, index) => {
    if (result.data !== undefined) {
      loaded.push({ index, data: result.data });
    } else if (result.isPending) {
      pendingCount += 1;
    } else if (result.isError) {
      failedCount += 1;
    }
  });

  return { loaded, pendingCount, failedCount };
}
