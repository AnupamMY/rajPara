import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { LOCATION_CATEGORIES ,LOCATION_INTRO} from "../../../data/location"
import { Suspense, useMemo ,useState} from "react"
import * as THREE from 'three'
import {
  LandmarkLegend,
  LandmarkMarker,
  PlacementMarker,
  PlacementPanel,
  isMapped,
  usePlacementMarkers,
} from '../../landmarks/index.js'
import "../LandMark/LandMarkPanaroma.css"
import { useTexture ,OrbitControls} from "@react-three/drei"
import { useEffect,useCallback } from "react"
import { useRef } from "react"
import { landmarkLabelLanes ,selectLandmarkLabels} from "./locationLabelLayout"
import { LocationCallouts,LocationCalloutProjection } from "./LocationCallouts"
import { attribute } from "three/src/nodes/TSL.js"

const DEFAULT_IMAGE_URL = '/assets/location/Location.webp'


const landmarks = [
  {
    "title": "MiraGaon Metro 5min",
    "category": "Connectivity",
    "description": "",
    "position": [
      -5.48,
      -1.42,
      49.62
    ]
  },
  {
    "title": "Kashimira Metro 2min",
    "category": "Connectivity",
    "description": "",
    "position": [
      48.75,
      -10.6,
      -1.59
    ]
  },
  {
    "title": "Western Express Highway 6min",
    "category": "Connectivity",
    "description": "",
    "position": [
      5.58,
      -2.1,
      49.57
    ]
  },
  {
    "title": "MiraRoad Station 7min",
    "category": "Connectivity",
    "description": "",
    "position": [
      -22.8,
      -2.78,
      -44.34
    ]
  },
  {
    "id": "575eff84-0bfd-44f9-bee6-dda72de680e5",
    "title": "SunRise Hosiptal 3min",
    "category": "hospitals",
    "description": "",
    "position": [
      27.896,
      -5.413,
      39.919
    ]
  },
  {
    "id": "fdf17e09-efa5-4ad7-be66-d6660722d4ea",
    "title": "Wockhardt Hospital 3min",
    "category": "hospitals",
    "description": "Wockhardt Hospital 3min",
    "position": [
      -20.833,
      -2.288,
      -44.292
    ]
  },
  {
    "id": "4c6d51cd-3287-431a-a256-3b23630d037c",
    "title": "Lotuss Multispecialty Hospital 7min",
    "category": "hospitals",
    "description": "Lotuss Multispecialty Hospital 7min",
    "position": [
      42.264,
      -0.048,
      -24.795
    ]
  },
  {
    "id": "d9c62db5-df95-4d45-bfec-0ece22c119b2",
    "title": "Vedant International High School And Junior College 10 min",
    "category": "schools",
    "description": "Vedant International High School And Junior College 10 min",
    "position": [
      21.939,
      0.052,
      43.814
    ]
  },
  {
    "id": "50d20c79-f192-4dba-980c-a283675a0e57",
    "title": "GMS School & Jr.College 5 min",
    "category": "schools",
    "description": "GMS School & Jr.College 5 min",
    "position": [
      45.257,
      -1.368,
      -18.733
    ]
  },
  {
    "id": "639c9d20-9ad5-4375-a34a-8b81dd49b1df",
    "title": "St Xavier's High School 5mins",
    "category": "schools",
    "description": "St Xavier's High School 5mins",
    "position": [
      -36.654,
      -2.678,
      32.408
    ]
  },
  {
    "title": "N. L. Dalmia High School 8min",
    "category": "schools",
    "description": "N. L. Dalmia High School",
    "position": [
      -26.39,
      0,
      42.4
    ]
  },
  {
    "title": "A.P. International School 10Mins",
    "category": "schools",
    "description": "A.P. International School",
    "position": [
      -13.34,
      -1.94,
      48.06
    ]
  },
  {
    "id": "83613a88-eecd-4fc2-8c34-4a68a81e945f",
    "title": "Cordis Heart Institute Best EECP center 2min",
    "category": "hospitals",
    "description": "Cordis Heart Institute Best EECP center 2min",
    "position": [
      -5.173,
      -7.479,
      48.149
    ]
  },
  {
    "id": "c82ff853-0210-4e69-8dab-bb56daf7562d",
    "title": "Zudio Store 3min",
    "category": "lifestyle",
    "description": "Zudio Store 3min",
    "position": [
      -28.343,
      -3.705,
      -39.799
    ]
  },
  {
    "title": " Bhaktivedanta Hospital 12mins",
    "category": "hospitals",
    "description": " Bhaktivedanta Hospital 12mins",
    "position": [
      -30.83,
      -0.75,
      39.27
    ]
  },
  {
    "title": "Thunga Hospital 12mins",
    "category": "hospitals",
    "description": "Thunga Hospital 12mins",
    "position": [
      26.64,
      -1.88,
      -42.17
    ]
  },
  {
    "title": " Maxus Mall 10mins",
    "category": "lifestyle",
    "description": " Maxus Mall 10mins",
    "position": [
      -11.37,
      -2.57,
      -48.53
    ]
  },
  {
    "id": "4044860e-39ed-4001-a831-f5b352b3dbd6",
    "title": "Brand Factory 7min",
    "category": "lifestyle",
    "description": "Brand Factory 7min",
    "position": [
      19.775,
      -1.297,
      44.814
    ]
  }
]

function PanoramaRotation({ enabled }) {
  const controls = useThree(state => state.controls)
  const interaction = useRef({ dragging: false, resumeAt: 0 })
  useEffect(() => {
    if (!controls) return undefined
    const start = () => { interaction.current.dragging = true }
    const end = () => {
      interaction.current.dragging = false
      interaction.current.resumeAt = performance.now() + 3000
    }
    controls.addEventListener('start', start)
    controls.addEventListener('end', end)
    return () => {
      controls.removeEventListener('start', start)
      controls.removeEventListener('end', end)
    }
  }, [controls])
  useFrame(({ camera }, delta) => {
    if (!enabled || interaction.current.dragging || performance.now() < interaction.current.resumeAt) return
    camera.position.applyAxisAngle(ROTATION_UP, -.045 * Math.min(delta, .05))
  }, -2)
  return null
}

function PanoramaSphere({
  imageUrl,
  markerData,
  placedMarkers,
  onPlaceMarker,
  openIndex,
  onToggle,
  containerRef,
  onReady,
  categories,
  labelLanes,
  onMarkerInteraction,
  detailsPortal,
}){
    const texture = useTexture(imageUrl)
    useEffect(()=>{
        onReady?.()
    },[texture,onReady])

    const {camera} = useThree();
    const cardRefs = useRef(new Map());
    const projected = useMemo(() => new THREE.Vector3(), [])
    const labelLayout = useRef({ visible: new Set(), measurements: new Map(), size: '', reserved: [], openIndex: null })
   
    const registerCard = useCallback((index, element) => {
        if (element) cardRefs.current.set(index, element)
        else cardRefs.current.delete(index)
    }, [])

    // Keep labels attached to their pins, and hide markers behind the camera.
    useFrame(({ size }) => {
    const layout = labelLayout.current
    const sizeKey = `${size.width}:${size.height}`
    if (layout.size !== sizeKey || layout.openIndex !== openIndex) {
      layout.size = sizeKey
      layout.openIndex = openIndex
      layout.measurements.clear()
      const origin = containerRef.current.getBoundingClientRect()
      layout.reserved = [...document.querySelectorAll('.site-brand, .site-dock, .page-pager__btn, .landmark-legend, .location-view-controls, .location-landmark-detail')].map(element => {
        const rect = element.getBoundingClientRect()
        return { left: rect.left - origin.left, right: rect.right - origin.left, top: rect.top - origin.top, bottom: rect.bottom - origin.top }
      })
    }
    const cards = []
    cardRefs.current.forEach((element, index) => {
      const marker = markerData[index]
      if (!marker) return
      projected.set(...marker.position).applyMatrix4(camera.matrixWorldInverse)
      const behind = projected.z >= 0
      projected.set(...marker.position).project(camera)
      const offscreen = behind || Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1
      element.classList.toggle('is-offscreen', offscreen)
      if (offscreen) return
      const plate = element.querySelector('.landmark-callout__plate')
      if (!plate) return
      let measurement = layout.measurements.get(element)
      if (!measurement) {
        measurement = { width: plate.offsetWidth, height: plate.offsetHeight }
        layout.measurements.set(element, measurement)
      }
      const lift = 48 + (labelLanes.get(marker.title) ?? 0) * 54
      element.style.setProperty('--label-lift', `${lift}px`)
      cards.push({ element, plate, id: marker.title, priority: openIndex === index || element.contains(document.activeElement) || element.matches(':hover'), x: (projected.x + 1) * size.width / 2, y: (1 - projected.y) * size.height / 2, lift, ...measurement })
    })
    layout.visible = selectLandmarkLabels(cards, size.width, size.height, layout.reserved, layout.visible)
    cards.forEach(card => {
      const visible = layout.visible.has(card.id)
      card.element.classList.toggle('is-compact', !visible)
      card.plate.tabIndex = visible ? 0 : -1
      card.plate.setAttribute('aria-hidden', String(!visible))
    })
    })

    const handleBackgroundDoubleClick = (event) => {
      event.stopPropagation()
      const position = event.point.toArray().map((value) => Number(value.toFixed(2)))
      onPlaceMarker(position)
    }

  return (
    <>
      <mesh scale={[-1, 1, 1]} onDoubleClick={onPlaceMarker ? handleBackgroundDoubleClick : undefined}>
        <sphereGeometry args={[50, 64, 40]} />
        <meshBasicMaterial map={texture} side={THREE.DoubleSide} />
      </mesh>
      {/* <TerraceOverlay /> */}
      {markerData.map((landmark, index) => (
        <LandmarkMarker
          key={landmark.id ?? landmark.title}
          landmark={landmark}
          index={index}
          isOpen={openIndex === index}
          onToggle={onToggle}
          registerCard={registerCard}
          containerRef={containerRef}
          variant="callout"
          staticMarker
          onInteractionChange={onMarkerInteraction}
          detailsPortal={detailsPortal}
          icon={categories.find(category => category.id === landmark.category)?.icon ?? 'pin'}
        />
      ))}
      {console.log(placedMarkers)}
      {placedMarkers.map((marker) => <PlacementMarker key={marker.id} marker={marker} />)}
    </>
  )
}

function PanoramaZoom(){
    const {camera,gl} = useThree();
    useEffect(()=>{
      const handleWheel = (e)=>{
        e.preventDefault()
        if (!camera.isPerspectiveCamera) return

        const zoomStep = event.deltaY > 0 ? 3 : -3
        camera.fov = THREE.MathUtils.clamp(camera.fov + zoomStep, 35, 100)
        camera.updateProjectionMatrix()   
      }

      const canvas = gl.domElement
      canvas.addEventListener('wheel', handleWheel, { passive: false })
      return () => canvas.removeEventListener('wheel', handleWheel)
    },[camera,gl])

    return null
}

function PanoramaFocus({target,onArrive}){
  const controls = useThree((state)=> state.controls)
  const frames = useRef(0)
  const scratch = useMemo(()=>({
    offset: new THREE.Vector3(),
    spherical : new THREE.Spherical(),
    aim : new THREE.Spherical(),
  }),[])

  useEffect(()=>{
    if(!target) return
    frames.current = 0;

    scratch.offset.set(...target.position).normalize().multiplyScalar(-1)
    scratch.aim.setFromVector3(scratch.offset)
  },[target,scratch])

  useEffect(()=>{
    if(!controls || !target) return undefined
    const cancel = () => onArrive()
    controls.addEventListener('start',cancel)
    return ()=> controls.removeEventListener('start',cancel)
  },[controls,target,onArrive]) 

  useFrame(()=>{
    if(!target || !controls) return undefined

    scratch.spherical.setFromVector3(
      scratch.offset.copy(controls.object.position).sub(controls.target),
    )
    const {radius,theta ,pi} = scratch.spherical

    const nextTheta = theta + shortestAngle(scratch.aim.theta - theta) * FOCUS_EASE
    const nextPhi = THREE.MathUtils.lerp(phi, scratch.aim.phi, FOCUS_EASE)

    scratch.offset.setFromSphericalCoords(radius, nextPhi, nextTheta)
    controls.object.position.copy(controls.target).add(scratch.offset)
    controls.update()

    frames.current += 1
    const settled = Math.abs(shortestAngle(scratch.aim.theta - nextTheta)) < FOCUS_EPSILON
      && Math.abs(scratch.aim.phi - nextPhi) < FOCUS_EPSILON
    if (settled || frames.current > FOCUS_MAX_FRAMES) onArrive()
  })
  
  return null
}

function PanoramaLoader({ ready, onComplete }) {
  const [shown, setShown] = useState(1)
  const progressRef = useRef(1)

  useEffect(() => {
    let frame = 0
    let previous = performance.now()
    const tick = (now) => {
      // Avoid a large jump after a stalled frame or a background tab resumes.
      const delta = Math.max(0, Math.min(now - previous, 50))
      previous = now
      const current = progressRef.current
      const next = ready
        ? Math.min(100, current + delta / 20)
        : Math.min(95, current + (95 - current) * (1 - Math.exp(-delta / 1800)))
      progressRef.current = Math.max(1, current, Math.min(100, next))
      setShown(Math.floor(progressRef.current))
      if (next < 100) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [ready])

  const isComplete = ready && shown === 100
  useEffect(() => {
    if (!isComplete) return undefined
    const timer = setTimeout(onComplete, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 500)
    return () => clearTimeout(timer)
  }, [isComplete, onComplete])

  return (
    <div
      className={`landmark-panorama__loader${isComplete ? ' is-complete' : ''}`}
      role="status"
      aria-live="polite"
      aria-hidden={isComplete || undefined}
    >
      <span className="landmark-panorama__loader-label">Loading</span>
      <span className="landmark-panorama__loader-value">{shown}%</span>
    </div>
  )
}

const ROTATION_UP = new THREE.Vector3(0, 1, 0)

export default function LandMarkPanaroma({
    imageUrl = DEFAULT_IMAGE_URL,
    landMarks : markerData = landmarks,
    categories = LOCATION_CATEGORIES,
    eyebrow = LOCATION_INTRO.eyebrow,
    placementMode = false
}){
    
    const calloutElements = useRef(new Map());
    const [focusTarget, setFocusTarget] = useState(null)
    const [rotating, setRotating] = useState(true)
    const [openIndex, setOpenIndex] = useState(null)
    const clearFocus = useCallback(() => setFocusTarget(null), [])
    const [markerInteracting, setMarkerInteracting] = useState(false)
    const [panoramaReady, setPanoramaReady] = useState(false)
    const [loadingComplete, setLoadingComplete] = useState(false)
     const handlePanoramaReady = useCallback(() => setPanoramaReady(true), [])
    const [category, setCategory] = useState('Connectivity')
    const labelLanes = useMemo(() => landmarkLabelLanes(markerData), [markerData])
    const containerRef = useRef(null)
    const [detailsPortal, setDetailsPortal] = useState(null)
    const attachContainer = useCallback(element => {
      containerRef.current = element
      setDetailsPortal(element)
    }, [])
    const finishLoading = useCallback(() => setLoadingComplete(true), [])
    const [activeIndex, setActiveIndex] = useState(null)
    
    
    const visible = useMemo(
      () => markerData.filter(marker => Array.isArray(marker.category)
        ? marker.category.includes(category)
        : marker.category === category),
      [markerData, category],
    )
    
    const mappedDots = useMemo(()=>visible.filter(isMapped),[visible])
    
    const changeCategory = useCallback((next) => {
      setCategory(next)
      setActiveIndex(null)
      setOpenIndex(null)
      setFocusTarget(null)
    }, [])
    
      const {
        placedMarkers,
        placementCategory,
        setPlacementCategory,
        placeMarker,
        undo,
        clear,
        copyMarkers,
        didCopy,
      } = usePlacementMarkers(categories[0]?.id)

    return(
        <div ref={attachContainer} className={`landmark-panorama-container${activeIndex !== null ? ' has-active-landmark' : ''}`}>
           
           <Canvas className="landmark-panorama" camera={{ position: [-0.0984, 0.0174, -0.0034], fov: 75 }} dpr={[1, 1.5]}>
                <Suspense fallback={null}>
                <PanoramaSphere
                    imageUrl={imageUrl}
                    markerData={[]}
                    placedMarkers = {placedMarkers}
                    onPlaceMarker= {placementMode && loadingComplete? placeMarker: undefined}
                    openIndex= {openIndex}
                    onToggle ={setOpenIndex}
                    containerRef ={containerRef}
                    onReady ={handlePanoramaReady}
                    categories ={categories}
                    labelLanes ={labelLanes}
                    onMarkerInteraction ={setMarkerInteracting}
                    detailsPortal={detailsPortal}
                />
                </Suspense>
                <PanoramaZoom/>
                <LocationCalloutProjection markers={mappedDots} elements={calloutElements}/>
                <PanoramaFocus target={focusTarget} onArrive={clearFocus}/>
                <PanoramaRotation enabled={rotating && panoramaReady && !markerInteracting && openIndex === null && !focusTarget && !placementMode}/>
                <OrbitControls
                  makeDefault
                  enablePan={false}
                  enableZoom={false}
                  enableDamping
                  dampingFactor={0.08}
                  rotateSpeed={-0.35}
                  minAzimuthAngle={-Infinity}
                  maxAzimuthAngle={Infinity}
                />
            </Canvas>

            <PanoramaLoader ready={panoramaReady} onComplete={finishLoading} />
            {loadingComplete && <LocationCallouts markers={mappedDots} categories={categories} elements={calloutElements} />}

            {loadingComplete && <LandmarkLegend
              markers={markerData}
              categories={categories}
              value={category}
              onChange={changeCategory}
              eyebrow={eyebrow}
            />}

            {placementMode && loadingComplete && (
              <PlacementPanel
                categories={categories}
                placementCategory={placementCategory}
                onPlacementCategory={setPlacementCategory}
                onUndo={undo}
                onClear={clear}
                onCopy={copyMarkers}
                canEdit={placedMarkers.length > 0}
                didCopy={didCopy}
              />
            )}
        </div>
    )
}