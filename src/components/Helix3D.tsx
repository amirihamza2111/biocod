import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { BASE_COLORS } from '../lib/bio'

export interface HelixHandle {
  rotate: (radians: number) => void
  zoom: (factor: number) => void
  reset: () => void
}

interface Props {
  sequence: string
  complementSeq: string
  selected: number | null
  onSelect: (i: number | null) => void
  autoRotate: boolean
  label: string
}

const RISE = 0.34 // nm per base pair (B-DNA)
const TWIST = (2 * Math.PI) / 10.5 // 10.5 bp per turn
const RADIUS = 1

/** B-DNA double helix: backbone spheres, base-pair rungs colored by base, click to select a pair. */
const Helix3D = forwardRef<HelixHandle, Props>(function Helix3D({ sequence, complementSeq, selected, onSelect, autoRotate, label }, ref) {
  const mount = useRef<HTMLDivElement>(null)
  const api = useRef<{
    controls: OrbitControls
    camera: THREE.PerspectiveCamera
    group: THREE.Group
    pairs: THREE.Group[]
    home: THREE.Vector3
    target: THREE.Vector3
  } | null>(null)
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect

  useImperativeHandle(ref, () => ({
    rotate: (r) => api.current && (api.current.group.rotation.y += r),
    zoom: (f) => {
      const a = api.current
      if (!a) return
      a.camera.position.sub(a.controls.target).multiplyScalar(f).add(a.controls.target)
      a.controls.update()
    },
    reset: () => {
      const a = api.current
      if (!a) return
      a.group.rotation.set(0, 0, 0)
      a.camera.position.copy(a.home)
      a.controls.target.copy(a.target)
      a.controls.update()
    },
  }))

  // Build the scene once per sequence.
  useEffect(() => {
    const el = mount.current!
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(45, el.clientWidth / el.clientHeight, 0.1, 500)
    const height = sequence.length * RISE
    // The helix lies horizontally, 5' on the left. The default view frames the first
    // ~40 pairs so bases stay readable on small screens; zoom out to see the rest.
    const visible = Math.min(height, 40 * RISE)
    const target = new THREE.Vector3(-height / 2 + visible / 2, 0, 0)
    const fit = () => Math.max(6, (visible * 1.15) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect))
    const home = new THREE.Vector3(target.x, 0, fit())
    camera.position.copy(home)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(el.clientWidth, el.clientHeight)
    el.appendChild(renderer.domElement)

    scene.add(new THREE.AmbientLight(0xffffff, 0.9))
    const light = new THREE.DirectionalLight(0xffffff, 1.4)
    light.position.set(5, 10, 8)
    scene.add(light)

    const axis = new THREE.Group()
    axis.rotation.z = -Math.PI / 2
    scene.add(axis)
    const group = new THREE.Group()
    axis.add(group)
    const sphere = new THREE.SphereGeometry(0.16, 16, 12)
    const rod = new THREE.CylinderGeometry(0.07, 0.07, 1, 10)
    const backbone1 = new THREE.MeshStandardMaterial({ color: 0x17633c })
    const backbone2 = new THREE.MeshStandardMaterial({ color: 0x64748b })
    const mats: Record<string, THREE.MeshStandardMaterial> = {}
    const matFor = (b: string) => (mats[b] ??= new THREE.MeshStandardMaterial({ color: BASE_COLORS[b] ?? '#999' }))

    const pairs: THREE.Group[] = []
    for (let i = 0; i < sequence.length; i++) {
      const y = i * RISE - height / 2
      const a = i * TWIST
      const p1 = new THREE.Vector3(Math.cos(a) * RADIUS, y, Math.sin(a) * RADIUS)
      const p2 = new THREE.Vector3(Math.cos(a + Math.PI * 0.8) * RADIUS, y, Math.sin(a + Math.PI * 0.8) * RADIUS)
      const mid = p1.clone().add(p2).multiplyScalar(0.5)
      const pair = new THREE.Group()
      pair.userData.index = i

      const s1 = new THREE.Mesh(sphere, backbone1)
      s1.position.copy(p1)
      const s2 = new THREE.Mesh(sphere, backbone2)
      s2.position.copy(p2)
      pair.add(s1, s2)

      // Each half of the rung takes the color of its base.
      for (const [from, base] of [
        [p1, sequence[i]],
        [p2, complementSeq[i]],
      ] as const) {
        const half = new THREE.Mesh(rod, matFor(base).clone())
        const dir = mid.clone().sub(from)
        half.scale.y = dir.length()
        half.position.copy(from.clone().add(mid).multiplyScalar(0.5))
        half.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
        half.userData.rung = true
        pair.add(half)
      }
      group.add(pair)
      pairs.push(pair)
    }

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.minDistance = 3
    controls.maxDistance = 200
    controls.target.copy(target)

    // Click selects a pair; dragging (pointer moved) does not.
    const ray = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    let down = { x: 0, y: 0 }
    const onDown = (e: PointerEvent) => (down = { x: e.clientX, y: e.clientY })
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return
      const r = renderer.domElement.getBoundingClientRect()
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ndc, camera)
      const hit = ray.intersectObjects(group.children, true)[0]
      onSelectRef.current(hit ? (hit.object.parent?.userData.index ?? null) : null)
    }
    renderer.domElement.addEventListener('pointerdown', onDown)
    renderer.domElement.addEventListener('pointerup', onUp)

    const ro = new ResizeObserver(() => {
      camera.aspect = el.clientWidth / el.clientHeight
      camera.updateProjectionMatrix()
      home.z = fit()
      renderer.setSize(el.clientWidth, el.clientHeight)
    })
    ro.observe(el)

    let frame = 0
    const loop = () => {
      if (group.userData.autoRotate) group.rotation.y += 0.004
      controls.update()
      renderer.render(scene, camera)
      frame = requestAnimationFrame(loop)
    }
    loop()

    api.current = { controls, camera, group, pairs, home, target }
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      controls.dispose()
      renderer.domElement.removeEventListener('pointerdown', onDown)
      renderer.domElement.removeEventListener('pointerup', onUp)
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) (o.material as THREE.Material).dispose()
      })
      sphere.dispose()
      rod.dispose()
      renderer.dispose()
      el.removeChild(renderer.domElement)
      api.current = null
    }
  }, [sequence, complementSeq])

  useEffect(() => {
    if (api.current) api.current.group.userData.autoRotate = autoRotate
  }, [autoRotate, sequence])

  // Highlight the selected pair: glow + scale, others dimmed slightly.
  useEffect(() => {
    const a = api.current
    if (!a) return
    a.pairs.forEach((pair, i) => {
      const on = selected === i
      pair.scale.setScalar(on ? 1.5 : 1)
      pair.children.forEach((m) => {
        if (!(m instanceof THREE.Mesh) || !m.userData.rung) return
        const mat = m.material as THREE.MeshStandardMaterial
        mat.emissive.set(on ? 0xffffff : 0x000000)
        mat.emissiveIntensity = on ? 0.35 : 0
        mat.opacity = selected === null || on ? 1 : 0.45
        mat.transparent = selected !== null && !on
      })
    })
  }, [selected, sequence])

  return <div ref={mount} role="img" aria-label={label} className="size-full cursor-grab touch-none active:cursor-grabbing" />
})

export default Helix3D
