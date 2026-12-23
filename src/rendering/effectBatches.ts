import * as THREE from 'three';

/**
 * Batched effect primitives. A battle keeps several hundred sparks and debris fragments alive at once; as
 * individual sprites and meshes each one was its own draw call (measured: about 700 sparks and 200 fragments in
 * 1,100 calls a frame at every fleet size). These draw each kind in one instanced call.
 */

// Never resend inactive storage. Several bursts may share a render
// frame, so replace the pending range rather than appending one per hit.
function uploadActive(attribute: THREE.InstancedBufferAttribute, count: number): void {
  if (!count) return;
  const length = count * attribute.itemSize;
  if (attribute.updateRanges.length === 1) attribute.updateRanges[0].count = length;
  else {
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(0, length);
  }
  attribute.needsUpdate = true;
}

const SPARK_VERTEX = /* glsl */`
attribute vec4 centre;
attribute vec4 tint;
#ifdef STREAKS
  // Three-dimensional displacement behind the head in the hull frame.
  attribute vec3 wake;
  varying float trail;
#endif
varying vec2 vUv;
varying vec4 vTint;
#include <common>
#include <logdepthbuf_pars_vertex>
void main() {
  vUv = uv;
  vTint = tint;
  // A camera-facing quad, as THREE.Sprite places it: offset in view space by the sprite's world size.
  vec4 mvPosition = modelViewMatrix * vec4(centre.xyz, 1.0);
  #ifdef STREAKS
    vec3 axis = mat3(modelViewMatrix) * wake;
    // Suppress foreshortened tails. A fragment seen end on stays a
    // pinprick, with a well-defined basis even when its velocity is zero.
    vec2 projected = axis.xy + axis.z * mvPosition.xy / max(.001,-mvPosition.z);
    float len = length(projected);
    vec2 along = len > .00001 ? projected / len : vec2(1.,0.);
    vec2 across = vec2(-along.y,along.x);
    trail = smoothstep(.01,.85,len / max(.001,centre.w));
    mvPosition.xyz -= axis * (1.-uv.x) * trail;
    mvPosition.xy += (along*position.x + across*position.y * (1.-.26*trail)) * centre.w;
  #elif defined(RUPTURE)
    // A different orientation and expansion for each hot pocket. The
    // red channel carries its stable seed, green its cooling curve.
    float a = tint.r*37. + tint.g*.49;
    float s = sin(a), c = cos(a);
    mvPosition.xy += mat2(c,-s,s,c) * position.xy * centre.w;
    vTint.rgb = vec3(1.1, tint.g, tint.b);
  #else
    mvPosition.xy += position.xy * centre.w;
  #endif
  gl_Position = projectionMatrix * mvPosition;
  #include <logdepthbuf_vertex>
}
`;

const SPARK_FRAGMENT = /* glsl */`
uniform sampler2D map;
#ifdef STREAKS
  varying float trail;
#endif
varying vec2 vUv;
varying vec4 vTint;
#include <common>
#include <logdepthbuf_pars_fragment>
void main() {
  #include <logdepthbuf_fragment>
  #ifdef STREAKS
    float u = vUv.x;
    // A hard hot point and a fine, cooling pennant in the very same
    // quad. The radial map remains unchanged on unstretched particles.
    vec4 tint = texture2D(map,vUv);
    if (trail > 0.) {
      float d = abs(vUv.y-.5);
      float edge = 1.-smoothstep(.82,1.,u);
      float point = exp2(-145.*(u-.79)*(u-.79)-150.*d*d);
      float thread = exp2(-d*d*362.) * smoothstep(.0,.69,u);
      float vapour = exp2(-d*d*31.)*u*u;
      vec3 fire = mix(vec3(1.2,.10,.006),vec3(1.45,.61,.12),u);
      tint = mix(tint,vec4(fire + vec3(.8,1.3,1.86)*point,
                 (point*.84+thread*.78+vapour*.26)*edge),trail);
    }
    gl_FragColor = vTint * tint;
  #else
    gl_FragColor = vTint * texture2D(map, vUv);
  #endif
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/** Floats per spark in each instanced attribute. */
const STRIDE = 4;

/**
 * Additive camera-facing sprites that share one texture, drawn in one call. The shader follows three's own sprite
 * shader (view-space billboard, logarithmic depth, tone mapping and output colour space), so a batched spark is the
 * same picture as the `THREE.Sprite` it replaces. Fill it each frame: `begin`, `push` per spark, `commit`.
 */
export class SparkBatch {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  private readonly centres: Float32Array;
  private readonly tints: Float32Array;
  private readonly centreAttribute: THREE.InstancedBufferAttribute;
  private readonly tintAttribute: THREE.InstancedBufferAttribute;
  private used = 0;

  private readonly wakes?: THREE.InstancedBufferAttribute;

  constructor(map: THREE.Texture, depthTest = true, readonly capacity = 1024, rupture = false, streaks = false) {
    this.centres = new Float32Array(capacity * STRIDE);
    this.tints = new Float32Array(capacity * STRIDE);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    this.centreAttribute = new THREE.InstancedBufferAttribute(this.centres, STRIDE).setUsage(THREE.DynamicDrawUsage);
    this.tintAttribute = new THREE.InstancedBufferAttribute(this.tints, STRIDE).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('centre', this.centreAttribute);
    geometry.setAttribute('tint', this.tintAttribute);
    if (streaks) {
      this.wakes = new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute('wake',this.wakes);
    }
    geometry.instanceCount = 0;
    const material = new THREE.ShaderMaterial({
      defines: streaks ? { STREAKS: 1 } : rupture ? { RUPTURE: 1 } : {},
      uniforms: { map: { value: map } }, vertexShader: SPARK_VERTEX, fragmentShader: SPARK_FRAGMENT,
      transparent: true, depthWrite: false, depthTest, blending: THREE.AdditiveBlending,
    });
    this.mesh = new THREE.Mesh(geometry, material);
    // Sparks are spread across the whole battle: one bounding volume would be meaningless.
    this.mesh.frustumCulled = false;
    // Additive layers commute with each other; drawing after the other transparent layers keeps the result
    // independent of where the batch's origin happens to sort.
    this.mesh.renderOrder = 5;
  }

  get count(): number { return this.used; }

  begin(): void { this.used = 0; }

  /** Add one spark: world position, world size, linear colour and opacity. Returns false when the batch is full. */
  push(x: number, y: number, z: number, scale: number, r: number, g: number, b: number, opacity: number,
       velocity?: THREE.Vector3, period = 0): boolean {
    if (this.used >= this.capacity) return false;
    const o = this.used * STRIDE;
    this.centres[o] = x; this.centres[o + 1] = y; this.centres[o + 2] = z; this.centres[o + 3] = scale;
    this.tints[o] = r; this.tints[o + 1] = g; this.tints[o + 2] = b; this.tints[o + 3] = opacity;
    if (this.wakes) {
      if (velocity) this.wakes.setXYZ(this.used, velocity.x*period,velocity.y*period,velocity.z*period);
      else this.wakes.setXYZ(this.used,0,0,0);
    }
    this.used++;
    return true;
  }

  commit(): void {
    this.mesh.geometry.instanceCount = this.used;
    uploadActive(this.centreAttribute, this.used);
    uploadActive(this.tintAttribute, this.used);
    if (this.wakes) uploadActive(this.wakes, this.used);
  }

  /** Geometry and material only: the texture belongs to whoever made it. */
  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/**
 * Debris fragments of one shape, drawn in one instanced call. Capacity doubles when it runs out, so a large battle
 * loses no fragments. Fill it each frame: `begin`, `push` per fragment, `commit`.
 */
export class FragmentBatch {
  mesh: THREE.InstancedMesh;
  private used = 0;

  constructor(private readonly geometry: THREE.BufferGeometry, private readonly material: THREE.Material, private readonly parent: THREE.Object3D, capacity = 128) {
    this.mesh = this.build(capacity);
  }

  private build(capacity: number): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(this.geometry, this.material, capacity);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = 0;
    this.parent.add(mesh);
    return mesh;
  }

  get count(): number { return this.used; }
  get capacity(): number { return this.mesh.instanceMatrix.count; }

  begin(): void { this.used = 0; }

  push(matrix: THREE.Matrix4, tint?: THREE.Color): void {
    if (this.used >= this.capacity) {
      const old = this.mesh;
      const next = this.build(this.capacity * 2);
      (next.instanceMatrix.array as Float32Array).set(old.instanceMatrix.array as Float32Array);
      if (old.instanceColor) {
        next.setColorAt(0, new THREE.Color());
        (next.instanceColor!.array as Float32Array).set(old.instanceColor.array as Float32Array);
      }
      this.parent.remove(old);
      old.dispose();
      this.mesh = next;
    }
    if (tint) this.mesh.setColorAt(this.used, tint);
    this.mesh.setMatrixAt(this.used++, matrix);
  }

  commit(): void {
    this.mesh.count = this.used;
    uploadActive(this.mesh.instanceMatrix, this.used);
    if (this.mesh.instanceColor) uploadActive(this.mesh.instanceColor, this.used);
  }

  /** The instance buffers only: geometry and material are shared and belong to the owner. */
  dispose(): void {
    this.parent.remove(this.mesh);
    this.mesh.dispose();
  }
}
