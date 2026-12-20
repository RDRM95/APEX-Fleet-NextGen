import { describe, expect, it, vi } from 'vitest';
import { BattleAcoustics } from '@/audio/battle';
import type { AudioEngine } from '@/audio/engine';
import { v3 } from '@/core/vec3';

function rig() {
  const camera = { position: v3(), matrixWorld: { elements: [1, 0, 0] } };
  const play = vi.fn<AudioEngine['play']>();
  return { mix: new BattleAcoustics({ play }, camera), camera, play };
}
function wing(x = -0.2, vx = 1.5, z = 0.04) {
  return { id: 'wing', role: 'fighter' as const, alive: true, escaped: false, pos: v3(x, 0, z), vel: v3(vx, 0, 0) };
}

describe('battle sound perspective', () => {
  it('groups a volley into one voice per surface and selects nearby impacts over distant ones', () => {
    const { mix, play } = rig();
    for (let i = 0; i < 5000; i++) mix.impact(v3(35, 0, 0), 9000, 9000, false);
    mix.impact(v3(-2, 0, 0), 200, 150, false);
    mix.flush();
    mix.flush();
    expect(play.mock.calls).toEqual([
      ['impact_hull', 2, 0.5, -0.8],
      ['impact_barrier', 2, 0.5, -0.8],
    ]);
  });

  it('locates real beam contacts in scene units, independently from barrier loss', () => {
    const { mix, camera, play } = rig();
    camera.position = v3(100, 0, 0);
    mix.impact(v3(110, 0, 0), 800, 0, false, true);
    mix.overload(v3(8, 0, 0), 0.8, false);
    mix.flush();
    expect(play.mock.calls).toEqual([
      ['barrier_down', 2, 0.8, -0.8],
      ['impact_barrier', 1, 1, 0.8],
    ]);
  });

  it('prioritises structure-borne responses at the occupied seat without a second exterior cue', () => {
    const { mix, play } = rig();
    mix.impact(v3(), 900, 650, false);
    mix.overload(v3(), 1, false);
    mix.impact(v3(), 8, 6, true);
    mix.overload(v3(), 0.5, true);
    mix.flush();
    expect(play.mock.calls).toEqual([
      ['deck_collapse', 0, 0.5, 0],
      ['deck_strike', 0, 0.1, 0],
      ['deck_field', 0, 0.1, 0],
    ]);
  });

  it('sweeps from the incoming side of the closest fighter and limits a group to one pass', () => {
    const { mix, play } = rig();
    const ships = [wing(-0.2, 1.5, 0.6), wing(0.2, -1.5, 0.02)];
    for (let i = 0; i < 22; i++) mix.flyby(ships, i * 0.05);
    expect(play).toHaveBeenCalledTimes(1);
    const [kind, , gain, from, to] = play.mock.calls[0];
    expect(kind).toBe('fighter_pass');
    expect(gain).toBeGreaterThan(0.9);
    expect(from).toBeGreaterThan(0.7);
    expect(to).toBeLessThan(-0.7);
  });

  it('ignores a matching wingman, stationary or retreating fighter, camera cut and distant traffic', () => {
    const { mix, camera, play } = rig();
    const ships = [wing(0.1), wing(-0.3, 0.1), wing(-0.2, 1.5, 1.2), { ...wing(), alive: false }, { ...wing(), escaped: true }];
    mix.flyby(ships, 0);
    mix.flyby(ships, 0.1);
    mix.flyby([wing()], 0.2, 'wing');
    camera.position.x = 1.5;
    mix.flyby([wing()], 0.3);
    camera.position.x = 100;
    mix.flyby([wing(9.8)], 0.4);
    expect(play).not.toHaveBeenCalled();
  });
});
