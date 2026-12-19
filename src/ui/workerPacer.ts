/**
 * Share one monotonic clock between the frame loop and worker callbacks. If
 * rendering takes longer than a tick, the next request need not wait for a
 * frame. The simulation still receives seconds and steps at its fixed rate.
 */
export class WorkerPacer {
  private last?: number;
  private active = false;

  reset(now: number, running: boolean): void {
    this.last = now;
    this.active = running;
  }

  elapsed(now: number, running: boolean): number {
    const delta = this.active && running && this.last !== undefined
      ? Math.min(.2, Math.max(0, now - this.last) / 1000) : 0;
    this.reset(now, running);
    return delta;
  }
}
