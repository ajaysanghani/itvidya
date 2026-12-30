import "server-only";

const queues = new Map<string, Promise<unknown>>();

/**
 * Lets changes to the same row wait for each other, so that two quick clicks do not overwrite one
 * another. It covers one server. Notion has no transactions that would cover several.
 */
export function oneAtATime<T>(name: string, work: () => Promise<T>): Promise<T> {
  const before = queues.get(name) ?? Promise.resolve();
  const task = before.then(work, work);
  const settled = task.then(
    () => {},
    () => {},
  );
  queues.set(name, settled);
  void settled.then(() => {
    if (queues.get(name) === settled) queues.delete(name);
  });
  return task;
}
