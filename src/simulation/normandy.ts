import { addScaled, cross, lengthSq, normalize, scale, sub, v3, type Vec3 } from '@/core/vec3';
import type { MovementGoal } from './ai';
import type { ShipState } from './types';

type Radio = (ship: ShipState, message: string) => void;

/** One pair of named stations per battle. Never walk the whole roster for
 * every round. Check the last wingmate again at contact time, since another
 * ship may have died earlier in the same tick. No random numbers are drawn. */
export class NormandyWatch {
  private wingmate?: ShipState;
  private previous?: boolean;
  private until = -1;
  private notice = -20;
  private breakSide = 1;
  private vector = v3();
  private track?: string;
  private lockAt = 0;
  private called = -Infinity;
  private reported = false;
  constructor(private readonly roster: readonly ShipState[], private readonly radio: Radio) {}

  protected(ship: ShipState): boolean {
    if (ship.classId !== 'normandy_sr2') return false;
    if (!this.wingmate?.alive || this.wingmate.escaped) {
      this.wingmate = this.roster.find(other => other !== ship && other.side === ship.side && other.alive && !other.escaped);
    }
    return !!this.wingmate;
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
    const covered = this.protected(ship);
    if (this.previous !== covered) {
      this.radio(ship, covered ? 'Normandy · Shepard aboard. Joker has the helm.' : 'Joker · We’re the last ship standing. No more cover.');
      this.previous = covered;
    }
    if (!covered) { this.until = -1; return; }
    // Manual flight keeps the helm. AI jinks use the normal acceleration,
    // turn limits and collision avoidance, without changing position instantly.
    if (this.until <= now || ship.command?.kind === 'helm') return;
    const lift = Math.sin(Math.PI * (this.until - now) / 1.6);
    goal.avoidanceAcceleration = addScaled(goal.avoidanceAcceleration ?? v3(), this.vector, ship.acceleration * 1.65 * lift);
  }

  trackTarget(ship: ShipState, now: number): void {
    if (this.track !== ship.targetId) {
      this.track = ship.targetId;
      this.lockAt = now;
      this.reported = false;
    }
    if (this.track && !this.reported && now - this.lockAt >= 6 && now - this.called >= 30) {
      this.called = now;
      this.reported = true;
      this.radio(ship, 'Utah · Garrus here. Calibrations complete. Hold that target.');
    }
  }

  accuracy(targetId: string, now: number): number {
    return this.track === targetId ? 1 + .12 * Math.max(0, Math.min(1, (now - this.lockAt) / 6)) : 1;
  }
}
