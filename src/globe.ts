import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  SphereGeometry,
  MeshPhongMaterial,
  MeshBasicMaterial,
  LineSegments,
  LineBasicMaterial,
  Mesh,
  BufferGeometry,
  BufferAttribute,
  Points,
  PointsMaterial,
  AmbientLight,
  DirectionalLight,
  AdditiveBlending,
  CanvasTexture,
  Color,
  Vector2,
  Raycaster,
} from 'three'
import { mesh as topoMesh, feature as topoFeature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import worldTopo from 'world-atlas/countries-50m.json'

export interface GlobeRow {
  cca2: string
  lat: number      // country geographic center (fallback only)
  lng: number
  capLat: number   // capital city precise latitude
  capLng: number   // capital city precise longitude
  capital: string  // capital city name for the tooltip
  country: string  // country name for the tooltip
  region: string
}

// Equirectangular lat/lng → Cartesian XYZ on sphere of radius r
function geoToXYZ(lat: number, lng: number, r: number): [number, number, number] {
  const phi   = (90 - lat)  * (Math.PI / 180)
  const theta = (lng + 180) * (Math.PI / 180)
  return [
    -r * Math.sin(phi) * Math.cos(theta),
     r * Math.cos(phi),
     r * Math.sin(phi) * Math.sin(theta),
  ]
}

// Compute scene rotation so the lat/lng faces the camera (positive Z axis)
function targetRotationFor(lat: number, lng: number): { rotY: number; rotX: number } {
  const [x, y, z] = geoToXYZ(lat, lng, 1)
  return {
    rotY: -Math.atan2(x, z),
    rotX:  Math.atan2(y, Math.sqrt(x * x + z * z)),
  }
}

// Wrap angular difference to [-PI, PI] for shortest-path rotation
function shortestAngle(from: number, to: number): number {
  const raw = to - from
  return raw - Math.round(raw / (2 * Math.PI)) * 2 * Math.PI
}

// Build LineSegments from a TopoJSON geometry object
function buildBorderLines(
  topo: Topology,
  obj: GeometryCollection,
  radius: number,
  color: number,
  opacity: number,
): LineSegments {
  const geo  = topoMesh(topo, obj)
  const verts: number[] = []

  const pushPair = (a: number[], b: number[]): void => {
    const [x0, y0, z0] = geoToXYZ(a[1], a[0], radius)
    const [x1, y1, z1] = geoToXYZ(b[1], b[0], radius)
    verts.push(x0, y0, z0, x1, y1, z1)
  }

  if (geo.type === 'MultiLineString') {
    for (const ring of geo.coordinates) {
      for (let i = 0; i < ring.length - 1; i++)
        pushPair(ring[i] as unknown as number[], ring[i + 1] as unknown as number[])
    }
  } else if (geo.type === 'LineString') {
    for (let i = 0; i < geo.coordinates.length - 1; i++)
      pushPair(geo.coordinates[i] as unknown as number[], geo.coordinates[i + 1] as unknown as number[])
  }

  const bg = new BufferGeometry()
  bg.setAttribute('position', new BufferAttribute(new Float32Array(verts), 3))
  return new LineSegments(bg, new LineBasicMaterial({ color, transparent: true, opacity }))
}

// Rasterise country polygons onto an equirectangular canvas → Three.js texture
function buildLandTexture(topo: Topology): CanvasTexture {
  const W = 2048, H = 1024
  const cv = document.createElement('canvas')
  cv.width  = W
  cv.height = H
  const ctx = cv.getContext('2d')!

  ctx.fillStyle = '#040d1e'
  ctx.fillRect(0, 0, W, H)

  const px = (lng: number, lat: number): [number, number] => [
    ((lng + 180) / 360) * W,
    ((90 - lat)  / 180) * H,
  ]

  const drawPoly = (coords: GeoJSON.Position[][]): void => {
    ctx.beginPath()
    for (const ring of coords) {
      if (ring.length < 2) continue
      const [x0, y0] = px(ring[0][0], ring[0][1])
      ctx.moveTo(x0, y0)
      for (let i = 1; i < ring.length; i++) {
        const [xi, yi] = px(ring[i][0], ring[i][1])
        ctx.lineTo(xi, yi)
      }
      ctx.closePath()
    }
    ctx.fill()
    ctx.stroke()
  }

  ctx.fillStyle   = '#0d2244'
  ctx.strokeStyle = '#1e4a80'
  ctx.lineWidth   = 0.5

  const featureCol = topoFeature(topo, topo.objects['countries'] as GeometryCollection)
  if (featureCol.type === 'FeatureCollection') {
    for (const feat of featureCol.features) {
      const g = feat.geometry
      if (!g) continue
      if (g.type === 'Polygon')
        drawPoly(g.coordinates as GeoJSON.Position[][])
      else if (g.type === 'MultiPolygon')
        for (const poly of g.coordinates)
          drawPoly(poly as GeoJSON.Position[][])
    }
  }

  return new CanvasTexture(cv)
}

// Circular sprite texture so Points render as round dots instead of squares
function buildDotTexture(): CanvasTexture {
  const size = 64
  const cv   = document.createElement('canvas')
  cv.width   = size
  cv.height  = size
  const ctx  = cv.getContext('2d')!
  const half = size / 2
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half)
  grad.addColorStop(0.0, 'rgba(255,255,255,1.0)')
  grad.addColorStop(0.55, 'rgba(255,255,255,0.9)')
  grad.addColorStop(1.0, 'rgba(255,255,255,0.0)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(half, half, half, 0, Math.PI * 2)
  ctx.fill()
  return new CanvasTexture(cv)
}

const REGION_COLORS: Record<string, [number, number, number]> = {
  Africa:    [0.98, 0.57, 0.19],
  Americas:  [0.13, 0.83, 0.93],
  Asia:      [0.65, 0.54, 1.0],
  Europe:    [0.38, 0.65, 0.98],
  Oceania:   [0.20, 0.83, 0.60],
  Antarctic: [0.58, 0.64, 0.72],
}

const DIM_COLOR:    [number, number, number] = [0.06, 0.06, 0.10]
const ACTIVE_COLOR: [number, number, number] = [0.78, 1.0,  0.0]

const LERP_SPEED   = 0.055   // how fast the globe rotates toward target (0–1 per frame)
const AUTO_SPIN    = 0.0013  // radians/frame when idle
const PULSE_SPEED  = 2.2     // radians/second for the pulsing glow
const PULSE_BASE   = 0.038
const PULSE_AMP    = 0.022

export class Globe {
  private renderer:    WebGLRenderer
  private scene:       Scene
  private camera:      PerspectiveCamera
  private colorAttr:   BufferAttribute
  private rows:        GlobeRow[]
  private indexMap:    Map<string, number>   // cca2 → row index for fast lookup

  // Pulse layer — rebuilt each time active set changes
  private pulsePoints: Points
  private pulseMat:    PointsMaterial
  private pulseGeo:    BufferGeometry

  // Base dot Points object kept for raycasting
  private dotPoints!:  Points

  // Hover tooltip
  private raycaster = new Raycaster()
  private tooltip:   HTMLDivElement

  private rafId      = 0
  private clock      = 0           // elapsed seconds
  private lastTs     = 0

  private isDragging = false
  private prevPointer = new Vector2()
  private rotY       = 0
  private rotX       = 0

  // null = free auto-spin; non-null = animate toward target
  private targetRotY: number | null = null
  private targetRotX: number | null = null
  private autoRotate = true

  private ro: ResizeObserver
  private container: HTMLElement
  private destroyed  = false

  constructor(container: HTMLElement, rows: GlobeRow[]) {
    this.container = container
    this.rows      = rows

    this.indexMap = new Map(rows.map((r, i) => [r.cca2, i]))

    const w = container.clientWidth  || 480
    const h = container.clientHeight || 480

    // renderer
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setSize(w, h)
    this.renderer.setClearColor(0x000000, 0)
    container.appendChild(this.renderer.domElement)

    // scene + camera
    this.scene  = new Scene()
    this.camera = new PerspectiveCamera(45, w / h, 0.1, 100)
    this.camera.position.z = 2.6

    // lights
    this.scene.add(new AmbientLight(0x2233aa, 2.0))
    const sun = new DirectionalLight(0x4466cc, 2.5)
    sun.position.set(4, 2, 5)
    this.scene.add(sun)

    // ocean sphere
    this.scene.add(new Mesh(
      new SphereGeometry(1, 64, 64),
      new MeshPhongMaterial({
        color: new Color(0x040d1e), specular: new Color(0x0f2a55), shininess: 22,
      }),
    ))

    // land texture
    const topo = worldTopo as unknown as Topology
    this.scene.add(new Mesh(
      new SphereGeometry(1.001, 128, 64),
      new MeshBasicMaterial({ map: buildLandTexture(topo), transparent: true }),
    ))

    // country borders
    this.scene.add(buildBorderLines(
      topo, topo.objects['countries'] as GeometryCollection,
      1.004, 0x2e60a8, 0.70,
    ))

    // atmosphere halo
    this.scene.add(new Mesh(
      new SphereGeometry(1.08, 48, 48),
      new MeshBasicMaterial({
        color: new Color(0x1a4090), transparent: true, opacity: 0.20,
        blending: AdditiveBlending, depthWrite: false, side: 1,
      }),
    ))

    // ── base capital dots (placed on capital city, not country centroid) ──
    const positions = new Float32Array(rows.length * 3)
    const colors    = new Float32Array(rows.length * 3)
    rows.forEach((r, i) => {
      const [x, y, z] = geoToXYZ(r.capLat, r.capLng, 1.03)
      positions[i * 3]     = x
      positions[i * 3 + 1] = y
      positions[i * 3 + 2] = z
      const rc = REGION_COLORS[r.region] ?? [0.96, 0.28, 0.71]
      colors[i * 3]     = rc[0]
      colors[i * 3 + 1] = rc[1]
      colors[i * 3 + 2] = rc[2]
    })

    const dotGeo = new BufferGeometry()
    dotGeo.setAttribute('position', new BufferAttribute(positions, 3))
    const ca = new BufferAttribute(colors, 3)
    dotGeo.setAttribute('color', ca)
    this.colorAttr = ca

    const dotTex = buildDotTexture()
    this.dotPoints = new Points(dotGeo, new PointsMaterial({
      size: 0.030, map: dotTex, vertexColors: true,
      transparent: true, alphaTest: 0.05, opacity: 1.0,
      blending: AdditiveBlending, depthWrite: false, sizeAttenuation: true,
    }))
    // Disable frustum culling — Three.js may incorrectly cull the Points object
    // when the scene is rotated to extreme angles (e.g. tilting to see polar regions)
    this.dotPoints.frustumCulled = false
    this.scene.add(this.dotPoints)

    // Wider raycast threshold so hover is easy to hit on small dots
    this.raycaster.params.Points!.threshold = 0.04

    // ── pulse layer (lime, animated size, rebuilt on each highlight call) ──
    this.pulseGeo  = new BufferGeometry()
    this.pulseMat  = new PointsMaterial({
      size: PULSE_BASE, map: dotTex, color: new Color(0xc8ff00),
      transparent: true, alphaTest: 0.05, opacity: 0.0,
      blending: AdditiveBlending, depthWrite: false, sizeAttenuation: true,
    })
    this.pulsePoints = new Points(this.pulseGeo, this.pulseMat)
    this.pulsePoints.frustumCulled = false
    this.scene.add(this.pulsePoints)

    // tooltip
    this.tooltip = document.createElement('div')
    this.tooltip.className = 'globe-tooltip'
    container.appendChild(this.tooltip)

    // drag + hover
    const canvas = this.renderer.domElement
    canvas.addEventListener('pointerdown',  this.onPointerDown)
    canvas.addEventListener('pointermove',  this.onPointerMove)
    canvas.addEventListener('pointerup',    this.onPointerUp)
    canvas.addEventListener('pointerleave', this.onPointerLeave)
    canvas.style.cursor = 'grab'

    // resize
    this.ro = new ResizeObserver(() => this.onResize())
    this.ro.observe(container)

    this.animate(performance.now())
  }

  /**
   * Update dot colours and, when there's a small focused set, spin the globe
   * to that location and pulse the active dots.
   */
  highlight(activeCca2s: Set<string>): void {
    const allActive = activeCca2s.size >= this.rows.length
    const colors    = this.colorAttr.array as Float32Array

    this.rows.forEach((r, i) => {
      if (allActive) {
        const rc = REGION_COLORS[r.region] ?? [0.96, 0.28, 0.71]
        colors[i * 3] = rc[0]; colors[i * 3 + 1] = rc[1]; colors[i * 3 + 2] = rc[2]
      } else if (activeCca2s.has(r.cca2)) {
        colors[i * 3] = ACTIVE_COLOR[0]; colors[i * 3 + 1] = ACTIVE_COLOR[1]; colors[i * 3 + 2] = ACTIVE_COLOR[2]
      } else {
        colors[i * 3] = DIM_COLOR[0]; colors[i * 3 + 1] = DIM_COLOR[1]; colors[i * 3 + 2] = DIM_COLOR[2]
      }
    })
    this.colorAttr.needsUpdate = true

    if (allActive) {
      // Search cleared — resume auto-spin, hide pulse layer
      this.targetRotY  = null
      this.targetRotX  = null
      this.autoRotate  = true
      this.pulseMat.opacity = 0
      const emptyBuf = new BufferAttribute(new Float32Array(0), 3)
      this.pulseGeo.setAttribute('position', emptyBuf)
      this.pulseGeo.computeBoundingSphere()
    } else {
      // Build pulse layer from active dots (on capital city coordinates)
      const pulsePos: number[] = []
      for (const cca2 of activeCca2s) {
        const i = this.indexMap.get(cca2)
        if (i === undefined) continue
        const r = this.rows[i]
        const [x, y, z] = geoToXYZ(r.capLat, r.capLng, 1.038)
        pulsePos.push(x, y, z)
      }
      const posBuf = new BufferAttribute(new Float32Array(pulsePos), 3)
      this.pulseGeo.setAttribute('position', posBuf)
      // CRITICAL: recompute bounding sphere or Three.js frustum-culls the object
      this.pulseGeo.computeBoundingSphere()
      this.pulseMat.needsUpdate = true
      this.pulseMat.opacity = 1.0
    }
  }

  /**
   * Spin the globe so that lat/lng faces the camera and disable auto-rotate.
   * Call this from outside (e.g. with the first search result's coordinates).
   */
  focusOn(lat: number, lng: number): void {
    const { rotY, rotX } = targetRotationFor(lat, lng)
    this.targetRotY = this.rotY + shortestAngle(this.rotY, rotY)
    this.targetRotX = rotX
    this.autoRotate = false
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.isDragging = true
    // User took manual control — cancel any programmatic spin target
    this.targetRotY = null
    this.targetRotX = null
    this.prevPointer.set(e.clientX, e.clientY)
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
    ;(e.target as HTMLElement).style.cursor = 'grabbing'
  }

  private onPointerMove = (e: PointerEvent): void => {
    // ── drag rotation ──
    if (this.isDragging) {
      const dx = e.clientX - this.prevPointer.x
      const dy = e.clientY - this.prevPointer.y
      this.prevPointer.set(e.clientX, e.clientY)
      this.rotY += dx * 0.006
      this.rotX += dy * 0.006
      this.rotX = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, this.rotX))
      this.hideTooltip()
      return
    }

    // ── hover: raycast against capital dots ──
    const rect   = this.renderer.domElement.getBoundingClientRect()
    const mouseNdc = new Vector2(
      ((e.clientX - rect.left)  / rect.width)  * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    )
    this.raycaster.setFromCamera(mouseNdc, this.camera)
    const hits = this.raycaster.intersectObject(this.dotPoints)

    if (hits.length > 0) {
      const idx = hits[0].index ?? -1
      if (idx >= 0) {
        const r = this.rows[idx]
        this.showTooltip(e.clientX, e.clientY, r.capital, r.country)
        ;(e.target as HTMLElement).style.cursor = 'pointer'
        return
      }
    }
    this.hideTooltip()
    ;(e.target as HTMLElement).style.cursor = 'grab'
  }

  private onPointerUp = (e: PointerEvent): void => {
    this.isDragging = false
    ;(e.target as HTMLElement).style.cursor = 'grab'
  }

  private onPointerLeave = (e: PointerEvent): void => {
    this.isDragging = false
    ;(e.target as HTMLElement).style.cursor = 'grab'
    this.hideTooltip()
  }

  private showTooltip(clientX: number, clientY: number, capital: string, country: string): void {
    const rect = this.container.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top

    this.tooltip.replaceChildren()
    const capSpan = document.createElement('span')
    capSpan.className = 'tt-capital'
    capSpan.textContent = capital
    const ctrySpan = document.createElement('span')
    ctrySpan.className = 'tt-country'
    ctrySpan.textContent = country
    this.tooltip.append(capSpan, ctrySpan)

    // Position above the cursor, clamped within container
    const TIP_W = 140
    const TIP_H = 54
    const left = Math.min(Math.max(x - TIP_W / 2, 6), rect.width  - TIP_W - 6)
    const top  = Math.max(y - TIP_H - 12, 6)

    this.tooltip.style.left    = `${left}px`
    this.tooltip.style.top     = `${top}px`
    this.tooltip.style.opacity = '1'
  }

  private hideTooltip(): void {
    this.tooltip.style.opacity = '0'
  }

  private onResize(): void {
    const w = this.container.clientWidth
    const h = this.container.clientHeight
    if (w === 0 || h === 0) return
    this.renderer.setSize(w, h)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }

  private animate = (ts: number): void => {
    if (this.destroyed) return
    this.rafId = requestAnimationFrame(this.animate)

    const dt = Math.min((ts - this.lastTs) / 1000, 0.05)   // seconds, capped
    this.lastTs = ts
    this.clock += dt

    // ── rotation ──
    if (this.targetRotY !== null && this.targetRotX !== null) {
      // Lerp toward target
      const dy = (this.targetRotY - this.rotY) * LERP_SPEED
      const dx = (this.targetRotX - this.rotX) * LERP_SPEED
      this.rotY += dy
      this.rotX += dx
      // Snap when close enough
      if (Math.abs(this.targetRotY - this.rotY) < 0.0005 &&
          Math.abs(this.targetRotX - this.rotX) < 0.0005) {
        this.rotY = this.targetRotY
        this.rotX = this.targetRotX
        this.targetRotY = null
        this.targetRotX = null
      }
    } else if (this.autoRotate && !this.isDragging) {
      this.rotY += AUTO_SPIN
    }

    this.scene.rotation.y = this.rotY
    this.scene.rotation.x = this.rotX

    // ── pulse animation ──
    if (this.pulseMat.opacity > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(this.clock * PULSE_SPEED)
      this.pulseMat.size    = PULSE_BASE + PULSE_AMP * pulse
      this.pulseMat.opacity = 0.55 + 0.45 * pulse
    }

    this.renderer.render(this.scene, this.camera)
  }

  destroy(): void {
    this.destroyed = true
    cancelAnimationFrame(this.rafId)
    this.ro.disconnect()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
