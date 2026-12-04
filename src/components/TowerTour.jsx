import FlatTourUI from './FlatTourUI'
import { useEffect, useRef, useState } from 'react'
import { TowerTour as Engine } from '../lib/tower-tour.js'
import { EYE_LEVEL_FRONT_CAMERA, TOUR_PANORAMAS, tourFloorId } from '../data/towerFloors'
import { WINDOW_BUILDING } from '../data/windowFloorShapes'

export default function TowerTour({ time, floor, activeFloor, onReady, onEnterFloor, onExitFloor, onError, onApartmentChange, onToursReady, onFlightChange, selectedApartmentId, showApartmentPicker = true, progressRef }) {
  const [flatTours, setFlatTours] = useState([])
  const host = useRef(null)
  const engine = useRef(null)
  const latest = useRef({ time, floor, onReady, onEnterFloor, onExitFloor, onError, onApartmentChange, onToursReady, onFlightChange })
  useEffect(() => { latest.current = { time, floor, onReady, onEnterFloor, onExitFloor, onError, onApartmentChange, onToursReady, onFlightChange } })
  useEffect(() => {
    let tour
    try {
      tour = new Engine(host.current, {
        modelUrl: import.meta.env.BASE_URL + 'assets/360View/rajParaTower/rajpara_tower_color.glb',
        time: latest.current.time, panoramas: TOUR_PANORAMAS,
        allowedFloors: Object.keys(TOUR_PANORAMAS),
        projection: { image: WINDOW_BUILDING.image, camera: EYE_LEVEL_FRONT_CAMERA },
        onReady: () => {
          setFlatTours(tour.flatTours)
          latest.current.onToursReady?.(tour.flatTours)
          latest.current.onReady?.()
          if (latest.current.floor) tour.goToFloor(tourFloorId(latest.current.floor))
        },
        onApartmentChange: value => latest.current.onApartmentChange?.(value),
        onFlightStart: () => latest.current.onFlightChange?.(true),
        onFlightEnd: () => latest.current.onFlightChange?.(false),
        onEnterFloor: value => { latest.current.onFlightChange?.(false); latest.current.onEnterFloor?.(value) },
        onExitFloor: () => { latest.current.onFlightChange?.(true); latest.current.onExitFloor?.() },
        onError: () => { latest.current.onFlightChange?.(false); latest.current.onError?.() },
        onProgressChange: value => {
          if (progressRef?.current) progressRef.current.style.setProperty('--flight-progress', value)
        },
      })
      engine.current = tour
    } catch { latest.current.onError?.() }
    return () => { tour?.dispose(); engine.current = null; latest.current.onToursReady?.([]) }
  }, [progressRef])
  useEffect(() => { engine.current?.setTime(time) }, [time])
  useEffect(() => { engine.current?.highlight(activeFloor ? tourFloorId(activeFloor) : null) }, [activeFloor])
  useEffect(() => {
    const tour = engine.current
    if (!tour?.ready || tour.mode === 'flat') return
    if (floor) {
      const id = tourFloorId(floor)
      if (tour.panoFloor?.id !== id && tour.flightFloor?.id !== id) tour.goToFloor(id)
    } else if (tour.mode === 'pano') tour.exitPanorama()
    else if (tour.mode === 'flying') { tour._auto = false; tour.targetProgress = 0 }
  }, [floor])
  return <><div ref={host} className="wv-tour-canvas" aria-label="Interactive 3D tower: drag to orbit, scroll to enter a floor" /><FlatTourUI tours={flatTours} selectedId={selectedApartmentId} showPicker={showApartmentPicker} /></>
}