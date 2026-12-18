import * as T from 'three'

/**
 * A fixed view need not re-evaluate the atmosphere for every frame of a
 * flypast. Keep the last stable bearing in GPU memory at presentation size.
 * This scene is independent of the ships, particles and cockpit drawn later.
 */
export function cacheSky(scene: T.Scene, sky: T.Group) {
  const size = new T.Vector2()
  const view = new T.Matrix4(),
    projection = new T.Matrix4()
  const image: { value: T.FramebufferTexture | null } = { value: null }
  const cached = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { image },
      depthTest: false,
      depthWrite: false,
      vertexShader: `void main(){gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
      uniform sampler2D image;
      void main(){gl_FragColor=texelFetch(image,ivec2(gl_FragCoord.xy),0);}
    `,
    }),
  )
  cached.frustumCulled = false
  scene.add(cached)

  let cameraStable = false,
    capture = false,
    valid = false,
    attached = false
  let previous = -1,
    capturedAt = 0,
    seconds = 0,
    id = 0
  scene.onBeforeRender = (renderer, _, camera) => {
    if (!attached) {
      renderer.domElement.addEventListener('webglcontextrestored', () => {
        valid = false
      })
      attached = true
    }
    renderer.getDrawingBufferSize(size)
    cameraStable =
      view.equals(camera.matrixWorld) &&
      projection.equals(camera.projectionMatrix) &&
      previous === id &&
      renderer.getRenderTarget() === null &&
      size.x * size.y <= 1.1e7
    if (!cameraStable) {
      view.copy(camera.matrixWorld)
      projection.copy(camera.projectionMatrix)
      previous = id
      valid = false
    }
    const tex = image.value
    const expired = Math.abs(seconds - capturedAt) > (id % 3 === 2 ? 0.15 : 1.3)
    cached.visible = !!(
      valid &&
      cameraStable &&
      !expired &&
      tex &&
      tex.image.width === size.x &&
      tex.image.height === size.y
    )
    sky.visible = !cached.visible
    capture = cameraStable && !cached.visible
  }
  scene.onAfterRender = (renderer) => {
    if (!capture) return
    const tex = image.value
    if (!tex || tex.image.width !== size.x || tex.image.height !== size.y) {
      tex?.dispose()
      image.value = new T.FramebufferTexture(size.x, size.y)
    }
    renderer.copyFramebufferToTexture(image.value!)
    valid = true
    capturedAt = seconds
  }
  return (time: number, region: number) => {
    seconds = time
    id = region
  }
}
