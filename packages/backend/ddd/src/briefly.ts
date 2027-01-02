/** About what a person takes for an answer that is only slow. */
const MOMENT_MS = 1_500;

/**
 * Waits for `work` for a moment, and after that goes on without it. For what
 * gets done anyway once a service that is away is back, and nobody should have
 * to wait for. Its failure is the caller's while the caller waits. Later it is
 * nobody's, so `work` has to say by itself what went wrong.
 */
export async function briefly(work: Promise<unknown>, limitMs = MOMENT_MS): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const moment = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, limitMs);
  });
  try {
    // `race` listens to both: work that fails later is not an unhandled
    // rejection, which would end the process.
    await Promise.race([work, moment]);
  } finally {
    clearTimeout(timer);
  }
}
