import { useEffect, useRef } from 'react';
import { TowerTour as Engine } from '../lib/tower-tour.js';
import { EYE_LEVEL_FRONT_CAMERA } from '../data/towerFloors.js';

/**
 * Full-screen 3D tour of the tower.
 *  - opens on your render (photo), then lifts off into the 3D scene
 *  - hover a floor to light it, scroll down to fly into it, land inside its 360° panorama
 *  - scroll out (or call exit) to fly back out
 *
 *   <TowerTour
 *     time={time}                                     // 'day' | 'evening' | 'night'
 *     render={eyeLevelFront}                          // the render the tour opens on
 *     panoramas={{ '24': pano24, '32': { day: p32d, night: p32n, yaw: 0 } }}
 *     activeFloor={hoveredButton}                     // highlight from your floor buttons
 *     onEnterFloor={(f) => setInside(f.id)} onExitFloor={() => setInside(null)}
 *   />
 */
export default function TowerTour({
  time = 'evening',
  modelUrl = '/models/rajpara_tower_color.glb',
  render,                    // url of eyeLevelFront-display.jpg
  camera = EYE_LEVEL_FRONT_CAMERA,
  panoramas = {},
  viewFallback,              // optional photo used in the placeholder room's window
  activeFloor = null,
  onReady, onHoverFloor, onFlightStart, onFlightEnd, onEnterFloor, onExitFloor,
  tourRef,                   // optional ref to call tourRef.current.goToFloor('24') / exitPanorama()
  style,
}) {
  const host = useRef(null);
  const engine = useRef(null);
  const cb = useRef({});
  cb.current = { onReady, onHoverFloor, onFlightStart, onFlightEnd, onEnterFloor, onExitFloor };

  useEffect(() => {
    const t = new Engine(host.current, {
      modelUrl, time, panoramas, viewFallback,
      projection: render ? { image: render, camera } : null,
      onReady: () => cb.current.onReady?.(),
      onHoverFloor: (f) => cb.current.onHoverFloor?.(f),
      onFlightStart: (f) => cb.current.onFlightStart?.(f),
      onFlightEnd: () => cb.current.onFlightEnd?.(),
      onEnterFloor: (f) => cb.current.onEnterFloor?.(f),
      onExitFloor: (f) => cb.current.onExitFloor?.(f),
    });
    engine.current = t;
    if (tourRef) tourRef.current = t;
    return () => { t.dispose(); engine.current = null; if (tourRef) tourRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelUrl, render]);

  useEffect(() => { engine.current?.setTime(time); }, [time]);
  useEffect(() => { if (engine.current) engine.current.o.panoramas = panoramas; }, [panoramas]);
  useEffect(() => { engine.current?.highlight(activeFloor); }, [activeFloor]);

  return <div ref={host} style={{ position: 'absolute', inset: 0, overflow: 'hidden', ...style }} />;
}
