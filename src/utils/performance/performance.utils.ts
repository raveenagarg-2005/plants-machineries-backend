import { performance } from "perf_hooks";

type LogMeta = Record<string, any>;

export async function withPerfLog<T>(
  label: string,
  fn: () => Promise<T>,
  meta?: LogMeta,
): Promise<T> {
  const start = performance.now();

  console.log(`[${label}] start`, meta);

  try {
    const result = await fn();

    console.log(`[${label}] success`, {
      ...meta,
      durationMs: Math.round(performance.now() - start),
    });

    return result;
  } catch (error: any) {
    console.error(`[${label}] error`, {
      ...meta,
      durationMs: Math.round(performance.now() - start),
      message: error?.message,
    });

    throw error;
  }
}
