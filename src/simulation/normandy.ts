import { addScaled, cross, lengthSq, normalize, scale, sub, v3, type Vec3 } from '@/core/vec3';
import type { MovementGoal } from './ai';
import type { ShipState } from './types';

type Radio = (ship: ShipState, message: string) => void;
type Evasion = { until: number; breakSide: number; vector: Vec3 };
type Calibration = { target?: string; lockAt: number; reported: boolean };

const sideWatch = () => ({ escort: 0, covered: undefined as boolean | undefined, notice: -20, called: -Infinity });

/** Each copy has its own helm and target lock. Only escort availability and
 * radio callouts are shared within a side. No random numbers are drawn. */
export class NormandyWatch {
  private readonly sides = { A: sideWatch(), B: sideWatch() };
  private readonly evasions = new WeakMap<ShipState, Evasion>();
  private readonly locks = new WeakMap<ShipState, Calibration>();
  constructor(private readonly roster: readonly ShipState[], private readonly radio: Radio) {}

  protected(ship: ShipState): boolean {
    if (ship.classId !== 'normandy_sr2') return false;
    // The roster only grows. Dead or escaped ships never rejoin it. Resume
    // at the last escort, checking for losses even within the same tick.
    // SR-2s cannot cover one another and trap both sides in a stalemate.
    const side = this.sides[ship.side];
    while (side.escort < this.roster.length) {
      const other = this.roster[side.escort];
      if (other.side === ship.side && other.classId !== 'normandy_sr2' && other.alive && !other.escaped) return true;
      side.escort++;
    }
    return false;
  }

  evade(ship: ShipState, from: Vec3, now: number, graze: boolean): void {
    let turn = this.evasions.get(ship);
    if ((turn && now < turn.until) || !this.protected(ship)) return;
    if (!turn) {
      turn = { until: -1, breakSide: 1, vector: v3() };
      this.evasions.set(ship, turn);
    }
    const line = normalize(sub(ship.pos, from));
    let right = cross(line, v3(0,1,0));
    if (lengthSq(right) < .001) right = v3(1,0,0);
    right = normalize(right);
    turn.vector = scale(normalize(addScaled(right,cross(right,line), turn.breakSide * .62)), turn.breakSide);
    turn.breakSide *= -1;
    turn.until = now + 1.6;
    const side = this.sides[ship.side];
    if (now - side.notice >= 10) {
      side.notice = now;
      this.radio(ship, graze ? 'Joker · Just a scrape, Commander. Bringing her around.' : 'Joker · Breaking clear. Hold on, Commander.');
    }
  }

  steer(ship: ShipState, goal: MovementGoal, now: number): void {
    const covered = this.protected(ship);
    const side = this.sides[ship.side];
    if (side.covered !== covered) {
      const squadron = !covered && this.roster.some(other => other !== ship && other.side === ship.side && other.alive && !other.escaped);
      this.radio(ship, covered ? 'Normandy · Shepard aboard. Joker has the helm.' :
        squadron ? 'Joker · Escorts are gone. We’re on our own.' : 'Joker · We’re the last ship standing. No more cover.');
      side.covered = covered;
    }
    const turn = this.evasions.get(ship);
    if (!turn) return;
    if (!covered) { turn.until = -1; return; }
    // Manual flight keeps the helm. AI jinks use the normal acceleration,
    // turn limits and collision avoidance, without changing position instantly.
    if (turn.until <= now || ship.command?.kind === 'helm') return;
    const lift = Math.sin(Math.PI * (turn.until - now) / 1.6);
    goal.avoidanceAcceleration = addScaled(goal.avoidanceAcceleration ?? v3(), turn.vector, ship.acceleration * 1.65 * lift);
  }

  trackTarget(ship: ShipState, now: number): void {
    let lock = this.locks.get(ship);
    if (!lock || lock.target !== ship.targetId) {
      lock = { target: ship.targetId, lockAt: now, reported: false };
      this.locks.set(ship, lock);
    }
    const side = this.sides[ship.side];
    if (lock.target && !lock.reported && now - lock.lockAt >= 6 && now - side.called >= 30) {
      side.called = now;
      lock.reported = true;
      this.radio(ship, 'Utah · Garrus here. Calibrations complete. Hold that target.');
    }
  }

  accuracy(ship: ShipState, targetId: string, now: number): number {
    const lock = this.locks.get(ship);
    return lock?.target === targetId ? 1 + .12 * Math.max(0, Math.min(1, (now - lock.lockAt) / 6)) : 1;
  }
}
