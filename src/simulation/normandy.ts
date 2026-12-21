import { addScaled, cross, lengthSq, normalize, scale, sub, v3, type Vec3 } from '@/core/vec3';
import type { MovementGoal } from './ai';
import type { ShipState } from './types';

type Radio = (ship: ShipState, message: string) => void;
type Calibration = { target?: string; lockAt: number; reported: boolean };

/** Shepard's crew belongs to the first deployed SR-2 for the entire battle.
 * Every other SR-2 is a regular ship. Utah calibrations remain per hull. */
export class NormandyWatch {
  private escort = 0;
  private covered?: boolean;
  private until = -1;
  private notice = -20;
  private breakSide = 1;
  private vector = v3();
  private readonly called = { A: -Infinity, B: -Infinity };
  private readonly locks = new WeakMap<ShipState, Calibration>();
  constructor(private readonly roster: readonly ShipState[], private readonly radio: Radio) {}

  protected(ship: ShipState): boolean {
    if (!ship.isNormandy || !ship.alive || ship.escaped) return false;
    // The roster only grows. Dead or escaped ships never rejoin it. Resume
    // at the last escort, checking for losses even within the same tick.
    while (this.escort < this.roster.length) {
      const other = this.roster[this.escort];
      if (other.side === ship.side && other !== ship && other.alive && !other.escaped) return true;
      this.escort++;
    }
    return false;
  }

  evade(ship: ShipState, from: Vec3, now: number, graze: boolean): void {
    if (now < this.until || !this.protected(ship)) return;
    const line = normalize(sub(ship.pos, from));
    let right = cross(line, v3(0,1,0));
    if (lengthSq(right) < .001) right = v3(1,0,0);
    right = normalize(right);
    this.vector = scale(normalize(addScaled(right,cross(right,line), this.breakSide * .62)), this.breakSide);
    this.breakSide *= -1;
    this.until = now + 1.6;
    if (now - this.notice >= 10) {
      this.notice = now;
      this.radio(ship, graze ? 'Joker · Just a scrape, Commander. Bringing her around.' : 'Joker · Breaking clear. Hold on, Commander.');
    }
  }

  steer(ship: ShipState, goal: MovementGoal, now: number): void {
    if (!ship.isNormandy || !ship.alive || ship.escaped) return;
    const covered = this.protected(ship);
    if (this.covered !== covered) {
      this.radio(ship, covered ? 'Normandy · Shepard aboard. Joker has the helm.' : 'Joker · We’re the last ship standing. No more cover.');
      this.covered = covered;
    }
    if (!covered) { this.until = -1; return; }
    // Manual flight keeps the helm. AI jinks use the normal acceleration,
    // turn limits and collision avoidance, without changing position instantly.
    if (this.until <= now || ship.command?.kind === 'helm') return;
    const lift = Math.sin(Math.PI * (this.until - now) / 1.6);
    goal.avoidanceAcceleration = addScaled(goal.avoidanceAcceleration ?? v3(), this.vector, ship.acceleration * 1.65 * lift);
  }

  trackTarget(ship: ShipState, now: number): void {
    let lock = this.locks.get(ship);
    if (!lock || lock.target !== ship.targetId) {
      lock = { target: ship.targetId, lockAt: now, reported: false };
      this.locks.set(ship, lock);
    }
    if (lock.target && !lock.reported && now - lock.lockAt >= 6 && now - this.called[ship.side] >= 30) {
      this.called[ship.side] = now;
      lock.reported = true;
      this.radio(ship, 'Utah · Garrus here. Calibrations complete. Hold that target.');
    }
  }

  accuracy(ship: ShipState, targetId: string, now: number): number {
    const lock = this.locks.get(ship);
    return lock?.target === targetId ? 1 + .12 * Math.max(0, Math.min(1, (now - lock.lockAt) / 6)) : 1;
  }
}
