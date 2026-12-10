import type { ArticleDeploymentStatus } from '../../data/admin-article';

const pollInterval = 10_000;
const waitLimit = 5 * 60_000;

export type ArticleDeploymentOutcome = 'deployed' | 'superseded' | 'timedOut';

export function watchArticleDeployment(
  check: (signal: AbortSignal) => Promise<ArticleDeploymentStatus>,
  onFinish: (outcome: ArticleDeploymentOutcome) => void,
) {
  const controller = new AbortController();
  let nextCheck: ReturnType<typeof setTimeout> | undefined;
  const deadline = setTimeout(() => finish('timedOut'), waitLimit);

  function stop() {
    controller.abort();
    clearTimeout(deadline);
    clearTimeout(nextCheck);
  }

  function finish(outcome: ArticleDeploymentOutcome) {
    if (controller.signal.aborted) return;
    stop();
    onFinish(outcome);
  }

  async function poll() {
    try {
      const { deployed, superseded } = await check(controller.signal);
      if (deployed) return finish('deployed');
      if (superseded) return finish('superseded');
    } catch {
      // A transient request failure can recover on the next check.
    }

    if (!controller.signal.aborted) nextCheck = setTimeout(poll, pollInterval);
  }

  void poll();
  return stop;
}
