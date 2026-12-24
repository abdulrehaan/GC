/**
 * Tries each model in order and returns the first that answers.
 * If all fail, throws the error with the shortest wait, so visitors aren't told to wait longer than needed.
 */
export async function firstAvailable<T>(
  models: readonly string[],
  call: (model: string) => Promise<T>,
  { canRetry, waitOf }: { canRetry: (error: unknown) => boolean; waitOf: (error: unknown) => number },
): Promise<{ model: string; result: T }> {
  let best: { error: unknown; wait: number } | null = null;
  for (const model of models) {
    try {
      return { model, result: await call(model) };
    } catch (error) {
      const wait = waitOf(error);
      if (!best || wait < best.wait) best = { error, wait };
      if (!canRetry(error)) throw error;
      console.warn(`${model} is unavailable:`, error instanceof Error ? error.message : error);
    }
  }
  throw best?.error ?? new Error("No models to try");
}
