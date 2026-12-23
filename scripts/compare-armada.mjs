// Run in a clean checkout with a second built game in baseline/. Both trees
// must use the same worker-pace.mjs instrumentation. No rendering or HUD.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const group = process.argv[2] ?? 'all';
assert.ok(['all', 'opening', 'sustained'].includes(group));
const traces = [], report = [];
const median = values => {
  const a = [...values].sort((a, b) => a - b);
  return (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2;
};
const round = value => +value.toFixed(3);
for (const [label, ticks, four, rounds] of [
  ['12,351 opening', 120, true, 4], ['4,096 control', 360, false, 2],
  ['12,351 sustained', 600, true, 2],
]) {
  if (group !== 'all' && (ticks >= 600 ? 'sustained' : 'opening') !== group) continue;
  let expected;
  const runs = { baseline: [], candidate: [] };
  for (let i = 0; i < rounds; i++) {
    for (const key of (i % 2 ? ['candidate','baseline'] : ['baseline','candidate'])) {
      const result = JSON.parse(execFileSync(process.execPath,
        ['scripts/worker-pace.mjs','dist',String(ticks), ...(four ? ['--four-fleets'] : [])],
        { cwd: key === 'baseline' ? 'baseline' : '.', encoding: 'utf8', stdio: ['ignore','pipe','inherit'] }));
      const { host, seed, layout, rules, byFleet, startingDistanceKm, snapshots, events, fired, aliveAtEnd } = result;
      const check = { host, seed, layout, rules, byFleet, startingDistanceKm, snapshots, events, fired, aliveAtEnd };
      expected ??= check;
      assert.deepStrictEqual(check, expected, 'Mismatched runs ' + label);
      assert.equal(snapshots, ticks);
      assert.ok(result.snapshotBufferBytes >= result.snapshotArrayBytes);
      traces.push({ label, key, result });
      runs[key].push(result);
      console.log(label, i + 1, key, result.wallMs, 'ms', result.pace, 'x', events, 'events');
      writeFileSync('worker-traces.json', JSON.stringify(traces, null, 2));
    }
  }
  const stats = rows => {
    const m = fn => round(median(rows.map(fn)));
    const wallMs = m(x => x.wallMs);
    return { wallMs, pace: round(ticks * 50 / wallMs), p95Ms: m(x => x.roundTrip.p95Ms),
      mirrorMeanMs: m(x => x.mirrorAndRequest.meanMs),
      bufferKiB: m(x => x.snapshotBufferBytes / (1024 * ticks)),
      activeKiB: m(x => x.snapshotArrayBytes / (1024 * ticks)) };
  };
  const baseline = stats(runs.baseline), candidate = stats(runs.candidate);
  const row = { label, rounds, baseline, candidate, timeSavedPct: round(100 * (1 - candidate.wallMs / baseline.wallMs)) };
  console.log('Summary', JSON.stringify(row));
  report.push(row);
  writeFileSync('worker-report.json', JSON.stringify(report, null, 2));
}
