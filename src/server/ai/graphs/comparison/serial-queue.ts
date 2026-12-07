let tail: Promise<unknown> = Promise.resolve();

export function runOneAtATime<T>(work: () => Promise<T>): Promise<T> {
  const result = tail.then(work);
  tail = result.catch(() => undefined);
  return result;
}
