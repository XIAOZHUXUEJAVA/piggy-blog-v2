import assert from 'node:assert/strict';
import test from 'node:test';
import { watchArticleDeployment } from '../src/app/admin/watch-article-deployment.ts';

const waiting = { deployed: false, published: false };

test('deployment checks retry a failed request and stop when the article is deployed', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let attempts = 0;
  const outcomes = [];
  watchArticleDeployment(async () => {
    if (++attempts === 1) throw new Error('Temporary network error');
    return { deployed: true, published: true };
  }, (outcome) => outcomes.push(outcome));

  await Promise.resolve();
  assert.deepEqual(outcomes, []);
  t.mock.timers.tick(10_000);
  await Promise.resolve();
  assert.deepEqual(outcomes, ['deployed']);

  t.mock.timers.tick(5 * 60_000);
  assert.equal(attempts, 2);
  assert.deepEqual(outcomes, ['deployed']);
});

test('deployment checks stop when GitHub has replaced the change', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const outcomes = [];
  watchArticleDeployment(async () => ({ ...waiting, superseded: true }), (outcome) => outcomes.push(outcome));

  await Promise.resolve();
  t.mock.timers.tick(5 * 60_000);
  assert.deepEqual(outcomes, ['superseded']);
});

test('the deadline aborts a stalled check, with no overlapping requests or late result', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const pending = Promise.withResolvers();
  const outcomes = [];
  const signals = [];
  watchArticleDeployment((signal) => {
    signals.push(signal);
    return pending.promise;
  }, (outcome) => outcomes.push(outcome));

  t.mock.timers.tick(5 * 60_000 - 1);
  assert.equal(signals.length, 1);
  assert.equal(signals[0].aborted, false);
  assert.deepEqual(outcomes, []);

  t.mock.timers.tick(1);
  assert.equal(signals[0].aborted, true);
  pending.resolve({ deployed: true, published: true });
  await Promise.resolve();
  assert.deepEqual(outcomes, ['timedOut']);
});

test('stopping a watcher discards the result of an earlier change', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const pending = Promise.withResolvers();
  const outcomes = [];
  const stop = watchArticleDeployment(() => pending.promise, (outcome) => outcomes.push(outcome));

  stop();
  pending.resolve({ deployed: true, published: true });
  await Promise.resolve();
  t.mock.timers.tick(5 * 60_000);
  assert.deepEqual(outcomes, []);
});
