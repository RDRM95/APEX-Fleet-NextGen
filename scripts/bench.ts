import { readFileSync } from 'node:fs'
import { arch, availableParallelism, cpus, release, type as osType } from 'node:os'
import { performance } from 'node:perf_hooks'
import { Battle, DT } from '../src/sim'

const config = { scenario: 'sol', timeline: 'apex', seed: 2186 } as const
const warmupSteps = 50
const totalSteps = Math.round(20 / DT)
const stepBudget = 1000 * DT
const rounded = (x: number) => Number(x.toFixed(4))

function optionalFile(path: string) {
  try {
    return readFileSync(path, 'utf8').trim()
  } catch {
    return null
  }
}

function machine() {
  const processors = cpus()
  const cpuMax = optionalFile('/sys/fs/cgroup/cpu.max')
  const [quota, period] = (cpuMax ?? '').split(/\s+/).map(Number)
  const distribution = optionalFile('/etc/os-release')?.match(/^PRETTY_NAME="?([^"\n]+)"?$/m)?.[1]
  return {
    os: [distribution, osType(), release(), arch()].filter(Boolean).join(' '),
    node: process.version,
    cpu: processors[0]?.model ?? 'unknown',
    logicalCPUs: processors.length,
    availableParallelism: availableParallelism(),
    cpuMax,
    quotaCPUs: quota > 0 && period > 0 ? quota / period : null,
    cpuset: optionalFile('/sys/fs/cgroup/cpuset.cpus.effective'),
    memoryMaxBytes: optionalFile('/sys/fs/cgroup/memory.max'),
  }
}

// Measure the same simulation that the game steps. A resolved battle stops the
// run early so time spent in empty steps can never inflate throughput.
function measure(count: number) {
  const initial = performance.now()
  const battle = new Battle({ ...config, count })
  const created = performance.now()
  const alive = () => battle.alive[0] + battle.alive[1]
  while (battle.tick < warmupSteps && battle.winner === null) battle.step()
  const warmupMs = performance.now() - created
  const startTick = battle.tick
  const startShips = alive()
  const { shots, hits, intercepted } = battle.combat
  const samples = new Float64Array(totalSteps - warmupSteps)
  let n = 0,
    hullSteps = 0,
    events = 0,
    sum = 0,
    overBudget = 0

  const start = performance.now()
  while (battle.tick < totalSteps && battle.winner === null) {
    hullSteps += alive()
    const before = performance.now()
    battle.step()
    const ms = performance.now() - before
    samples[n++] = ms
    sum += ms
    if (ms > stepBudget) overBudget++
    events += battle.events.length
  }
  const wallMs = performance.now() - start
  const sorted = samples.subarray(0, n).sort()
  const elapsed = battle.time - startTick * DT
  return {
    ships: battle.ships.length,
    setupMs: rounded(created - initial),
    warmupSteps: startTick,
    warmupMs: rounded(warmupMs),
    fromSimSec: rounded(startTick * DT),
    toSimSec: rounded(battle.time),
    steps: n,
    wallMs: rounded(wallMs),
    stepsPerSec: n ? rounded((1000 * n) / wallMs) : null,
    realtimeFactor: n ? rounded((1000 * elapsed) / wallMs) : null,
    meanMs: n ? rounded(sum / n) : null,
    medianMs: n ? rounded((sorted[(n - 1) >> 1] + sorted[n >> 1]) / 2) : null,
    p95Ms: n ? rounded(sorted[Math.ceil(0.95 * n) - 1]) : null,
    overBudget,
    startShips,
    meanShips: n ? rounded(hullSteps / n) : null,
    endShips: alive(),
    shots: battle.combat.shots - shots,
    hits: battle.combat.hits - hits,
    intercepted: battle.combat.intercepted - intercepted,
    events,
    winner: battle.winner,
  }
}

const args = process.argv.slice(2)
const json = args.includes('--json')
const values = args.filter((arg) => arg !== '--json')
const counts = values.length ? values.map(Number) : [128, 1024, 4096, 8192]
if (args.includes('--help') || counts.some((n) => !Number.isSafeInteger(n) || n < 2 || n > 100000)) {
  console.log(
    'Usage: npm run bench -- [--json] [128 1024 4096 8192]\n' +
      'Use integer fleet totals from 2 to 100000. For clean JSON use npm run --silent bench -- --json.',
  )
  process.exit(args.includes('--help') ? 0 : 1)
}

const host = machine()
const method = {
  ...config,
  hz: 1 / DT,
  stepBudgetMs: stepBudget,
  totalSteps,
  warmupSteps,
  scope: 'Headless Battle.step() on one Node thread. Excludes graphics, audio, input and UI.',
  timing:
    'One continuous run per size. Exclude setup and warmup. P95 uses nearest rank. Throughput includes measurement overhead.',
  counts:
    'Hull counts include all living ships and craft. Average uses pre-step counts. Combat totals cover measured steps only.',
}
if (!json) {
  console.log(method.scope, method.timing, method.counts)
  console.log(host)
  console.log(`Sol / APEX / seed ${config.seed} / ${method.hz} Hz / ${stepBudget} ms step budget`)
  console.log(
    `Run up to ${totalSteps * DT} simulated seconds. Exclude the first ${warmupSteps} steps (${warmupSteps * DT} s).`,
  )
}
const runs = counts.map((count) => {
  const result = measure(count)
  if (!json) console.log(result)
  return result
})
if (json) console.log(JSON.stringify({ host, method, runs }, null, 2))
