import * as THREE from 'three';
import type { ReaperStreamView } from '@/simulation/reaperStreams';
import { KM } from './geometry';
import { STREAM_FADE_RANGE, STREAM_PEAK, STREAM_PERIOD } from '@/core/streamProfile';

/** Sample the advancing front on the same timeline as the rendered hull.
 * A contact in the current 50 ms tick can still be in the future on screen.
 * Use simulation distances to time it, even with an offset model muzzle.
 * Returns true only when a real contact can be shown. */
export function placeStreamTip(pulse: ReaperStreamView, alpha: number, frontDistance: number, offset: number,
    start: THREE.Vector3, end: THREE.Vector3): boolean {
  const last = pulse.prevEnd, tip = pulse.end;
  if (!pulse.hit || pulse.continuous) {
    end.set(last.x + (tip.x - last.x) * alpha, last.y + (tip.y - last.y) * alpha,
      last.z + (tip.z - last.z) * alpha).multiplyScalar(KM);
    return pulse.hit;
  }
  // Do not interpolate across two different victims or from a previous miss.
  end.set(tip.x, tip.y, tip.z).multiplyScalar(KM);
  if (alpha >= 1) return true;
  const { x, y, z } = pulse.start;
  const dx = tip.x - x, dy = tip.y - y, dz = tip.z - z;
  const span = (Math.sqrt(dx*dx + dy*dy + dz*dz) + pulse.offset) * KM - offset;
  const flown = Math.max(0, frontDistance - offset);
  if (flown + 1e-6 >= span) return true;
  end.lerp(start, 1 - flown / span);
  return false;
}

// One instanced strip and two end caps. Only the simulation can declare a
// contact. A free leading edge gets a rounded nose, never an impact flare.
const vertex = /* glsl */`
#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec4 originRadius;
attribute vec4 tipFlags;
attribute vec3 timing;
attribute vec2 travel;
varying vec3 local;
varying vec4 packet;
varying vec4 flow;
void main() {
  vec3 a = (viewMatrix * vec4(originRadius.xyz, 1.)).xyz;
  vec3 b = (viewMatrix * vec4(tipFlags.xyz, 1.)).xyz;
  float style = position.z;
  float radius = originRadius.w;
  local = position;
  packet = vec4(length(b-a), tipFlags.w, radius, timing.z);
  // Interpolation gives every slice its own time of emission. The offset
  // keeps both pressure and range fade continuous as the tail leaves.
  float x = style < .5 ? position.x : step(1.5, style);
  float d = travel.x + x * packet.x;
  flow = vec4(d, timing.x, timing.x - d * timing.y, d * travel.y);

  // Project the axis once, including when a lies behind the camera. End
  // caps use the same basis as the ribbon so the spray can trail backwards.
  vec2 axis = b.xy * -a.z - a.xy * -b.z;
  float span = length(axis);
  vec2 along = span > .00001 ? axis / span : vec2(1.,0.);
  vec2 transverse = vec2(-along.y,along.x);
  vec3 eye = mix(a,b,x);
  float size = max(radius, -eye.z * .0046 / projectionMatrix[1][1]);
  if (style < .5) {
    eye.xy += transverse * position.y * size;
  } else {
    if (style < 1.5 && tipFlags.w < 1.5) size = 0.;
    eye.xy += (along * position.x + transverse * position.y) * size * 1.86;
  }
  gl_Position = projectionMatrix * vec4(eye,1.);
  #include <logdepthbuf_vertex>
}`;

const fragment = /* glsl */`
#include <common>
#include <logdepthbuf_pars_fragment>
uniform float strength;
varying vec3 local;
varying vec4 packet;
varying vec4 flow;

// Smooth one-dimensional noise along the flow. No sampled textures or
// per-particle draw calls, even for the flecks shed by a cooling stream.
float grain(float n) {
  float p = fract(n * .1031);
  p *= p + 33.33;
  return fract(p * (p + p));
}
float noiseAt(float n) {
  float cell = floor(n);
  return mix(grain(cell),grain(cell+1.),smoothstep(0.,1.,fract(n)));
}
void main() {
  #include <logdepthbuf_fragment>
  float struck = mod(floor(packet.y+.5),2.);
  float range = 1. - smoothstep(1.,${STREAM_FADE_RANGE.toFixed(3)},flow.w) * (1.-struck);
  float age = clamp(flow.z,0.,packet.w);
  float u = age / packet.w;
  // Same pressure curve as streamPressure, evaluated at emission time,
  // not at the current clock of the emitter or of the struck vessel.
  float beat = .5 + .5 * cos((age - ${STREAM_PEAK}) * ${2 * Math.PI / STREAM_PERIOD});
  float fall = min(1.,(1. - u) * 5.);
  float pressure = (.36 + .64 * beat * beat * beat) * (1. - .52 * u) * fall;
  float seconds = flow.y;
  vec3 light;
  float opacity = 0.;
  if (local.z < .5) {
    // The big pressure fronts move at simulation speed. Smaller currents
    // roll along the surface more slowly to stay readable at 30 Hz.
    // Follow broad folds of slag. At 30 fps even the finest moving vein
    // advances under half a noise cell per frame. The pressure fronts
    // above still arrive at their simulated times.
    float t = flow.x / max(.08,packet.z) - seconds * 4.6;
    // Average the fine ripples once the core is down to a pixel.
    float pixel = min(1.,fwidth(local.y));
    float distant = smoothstep(.13,.59,max(pixel, fwidth(t)*.43));
    float eddy = noiseAt(.34*t);
    float grainy = mix(noiseAt(2.54*t + eddy),.54,distant);
    float ridge = noiseAt(1.06*t - .68*seconds + eddy);
    float head = (1.-struck) * (1.-smoothstep(0.,.08,age));
    // The cooler sheath retains heat between bright surges. Only the
    // narrow inner current follows every peak of the pressure curve.
    float sheath = (.44 + .42*beat) * (1. - .39*u) * fall;
    float swell = mix(sheath, pressure, .42) + .21 * head;
    float y = local.y - (.124*(eddy-.5) + .043*(grainy-.5) + .064*(ridge-.5)) * (1.12-.56*swell) * (1.-.77*distant);
    // Solid red mantle with fissures of orange, breaking up into islands
    // of dull metal in the last fifth of the discharge.
    float width = (.091 + .212*swell + .04*ridge) * (.79 + .31*eddy + .16*grainy);
    float extent = max(width, .81*pixel);
    float r = abs(y) / extent;
    float body = (1.-smoothstep(.68,1.13,r)) * (width / extent)
               * smoothstep(.53,.88,fall + .51*ridge + .28*grainy);
    float vein = abs(y/extent + .85*(ridge-.5));
    float hot = (1.-smoothstep(.12,.69,vein)) * (.18 + .82*grainy);
    float seam = abs(vein + .24*grainy - .68);
    float crust = (.4 + .6*smoothstep(.015,.19,seam)) * (1.-.28*smoothstep(.57,.95,r));
    float heat = .31 + .69*swell;
    light = body * heat * (vec3(1.04,.016,.001) * crust + vec3(1.82,.37,.018) * hot * (.65 + .55*pressure));
    opacity = body * .88;
    float aura = (1.-smoothstep(.2,.95,abs(y))) * exp2(-3.*abs(y));
    // Burgundy edges outline a darker, continuous column. The molten
    // centre shows through in long incandescent streaks at close range.
    float slip = abs(y/extent - .5*(eddy-.5) + .32);
    float filament = 1.-smoothstep(.04,.22 + .2*pixel,slip);
    light += vec3(1.19,.34,.076) * filament * body * pressure * (1. - distant);
    light += vec3(.205,.008,.001) * aura * heat;
    float scatter = grain(floor(t*1.47)+8.);
    float z = y - sign(scatter-.5) * (width + .37*abs(scatter-.5) + .13*eddy);
    float fleck = (1.-smoothstep(0.,.049,abs(z))) * smoothstep(.3,.49,abs(scatter-.5))
                * (1.-smoothstep(.16,.46,abs(fract(t*1.47)-.5)));
    light += vec3(1.55,.19,.013) * fleck * (.32 + .68*swell) * (1.-distant);
    float joint = smoothstep(0.,.65,local.x * packet.x / max(.08,packet.z));
    light *= mix(.46,1.,joint);
    opacity *= joint;
  } else {
    float r = length(local.xy);
    float glow = exp2(-9.*r) * (1. - smoothstep(.46,.95,r));
    if (local.z < 1.5) {
      light = vec3(1.6,.064,.006) * glow * (.23 + 1.3*pressure)
            + vec3(1.75,.35,.043) * exp2(-80.*r*r) * pressure;
    } else if (struck < .5) {
      // A blunt front pushed up against the authoritative leading edge.
      float fold = noiseAt(9.*local.x - seconds*3.);
      vec2 nose = vec2((local.x + .19)*.83,local.y+.029*(fold-.5));
      float edge = length(nose);
      float mass = 1.-smoothstep(.092,.132+.035*fold,edge);
      float wake = smoothstep(0.,.098,-local.x);
      light = vec3(2.36,.124,.008) * mass * (.54 + .46*pressure) * (1.-wake*.79*fold)
            + vec3(.39,.02,.0)*glow;
      opacity = mass*.85;
    } else {
      // Oblique ejecta spray back along the incoming stream on contact.
      float ray = atan(local.y, local.x + .00001) * 4.3;
      float seed = grain(floor(ray));
      float spray = abs(fract(ray) - .23 - .54*seed);
      float flight = fract((1.67 + seed * 1.05)*seconds + seed);
      float streak = (1.-smoothstep(.019,.10,spray)) * (1.-smoothstep(.12,.85,r))
                   * (1.-smoothstep(.016,.17,abs(flight*.84-r)))
                   * (1.-smoothstep(-.35,.27,local.x));
      light = vec3(1.53,.072,.004)*glow + vec3(2.27,.49,.045)*(exp2(-63.*r*r) + streak);
      light *= .41 + 1.21*pressure;
    }
  }
  float fade = range * smoothstep(0.,.34,fall);
  gl_FragColor = vec4(light * strength * fade,opacity * fade);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class MoltenStreams {
  private readonly geometry = new THREE.InstancedBufferGeometry();
  private readonly material = new THREE.ShaderMaterial({
    uniforms: { strength: { value: 1 } },
    vertexShader: vertex, fragmentShader: fragment,
    // Premultiplied emission lets the metal occlude a bright background
    // while its incandescent fringe can still add light over empty space.
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    transparent: true, depthWrite: false,
    side: THREE.DoubleSide, forceSinglePass: true,
  });
  readonly mesh = new THREE.Mesh(this.geometry, this.material);
  private origins!: THREE.InstancedBufferAttribute;
  private tips!: THREE.InstancedBufferAttribute;
  private timing!: THREE.InstancedBufferAttribute;
  private travel!: THREE.InstancedBufferAttribute;
  private count = 0;
  private time = 0;
  constructor() {
    const p: number[] = [], indices: number[] = [];
    for (let j = 0; j < 3; j++) {
      const k = p.length / 3, left = j === 0 ? 0 : -1;
      p.push(left,-1,j, 1,-1,j, 1,1,j, left,1,j);
      indices.push(k,k+1,k+2, k,k+2,k+3);
    }
    this.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p,3));
    this.geometry.setIndex(indices);
    this.mesh.name = 'molten-streams';
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 4;
    this.resize(32);
  }
  private resize(capacity: number): void {
    const buffer = (size: number) => new THREE.InstancedBufferAttribute(new Float32Array(capacity * size),size)
      .setUsage(THREE.DynamicDrawUsage);
    this.geometry.dispose();
    this.geometry.setAttribute('originRadius', this.origins = buffer(4));
    this.geometry.setAttribute('tipFlags', this.tips = buffer(4));
    this.geometry.setAttribute('timing', this.timing = buffer(3));
    this.geometry.setAttribute('travel', this.travel = buffer(2));
  }
  begin(max: number, time: number, reduced = false): void {
    if (max > this.origins.count) this.resize(THREE.MathUtils.ceilPowerOfTwo(max));
    this.count = 0;
    this.time = time;
    this.material.uniforms.strength.value = reduced ? .47 : .94;
  }
  /** Distances (including detached offset from the original emitter) are
   * render units. The shot clock advances in simulated seconds. */
  add(start: THREE.Vector3, end: THREE.Vector3, width: number, detached: boolean, hit: boolean,
      ageSeconds = this.time % 2.8, speed = 1040, duration = 2.8, range = 0, offset = 0): void {
    if (start.distanceToSquared(end) < 1e-8) return;
    this.origins.setXYZW(this.count, start.x, start.y, start.z, width);
    this.timing.setXYZ(this.count, ageSeconds, 1 / Math.max(.001,speed), Math.max(.001,duration));
    this.travel.setXY(this.count, offset, range > 0 ? 1 / range : 0);
    this.tips.setXYZW(this.count++, end.x, end.y, end.z, (detached ? 0 : 2) + Number(hit));
  }
  end(): void {
    this.geometry.instanceCount = this.count;
    this.mesh.visible = this.count > 0;
    if (!this.count) return;
    for (const attribute of [this.origins, this.tips, this.timing, this.travel]) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0,this.count * attribute.itemSize);
      attribute.needsUpdate = true;
    }
  }
  dispose(): void {
    this.mesh.removeFromParent();
    this.geometry.dispose();
    this.material.dispose();
  }
}
