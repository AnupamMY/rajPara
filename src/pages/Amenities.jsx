import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AMENITY_OVERVIEW, AMENITY_SCENES, AMENITY_OVERVIEW_POINTERS } from '../data/amenityTour.js';
import { imagePoint, importOverviewMarkers, OVERVIEW_STORAGE_KEY, validateOverviewMarkers } from '../lib/amenityMarkers.js';
import MarkerPanel from '../components/amenity-tour/MarkerPanel.jsx';
import AmenitiesSpotlight from '../components/AmenitiesSpotlight.jsx';
import { buildSpotlightAmenities } from '../lib/amenitiesSpotlight.js';
import './Amenities.css';
const AmenityPanorama = lazy(() => import('../components/amenity-tour/AmenityPanorama.jsx'));

export default function Amenities() {
  const [selectedId, setSelectedId] = useState(null);
  const [tour, setTour] = useState(null);
  const [snapshot, setSnapshot] = useState(null);
  const [placing, setPlacing] = useState(false);
  const [spotlightId, setSpotlightId] = useState('gym');
  const [target, setTarget] = useState(AMENITY_SCENES[0].id);
  const [markers, setMarkers] = useState(() => {
    try { const saved = localStorage.getItem(OVERVIEW_STORAGE_KEY); return saved ? validateOverviewMarkers(JSON.parse(saved), AMENITY_SCENES) : AMENITY_OVERVIEW_POINTERS; }
    catch { return AMENITY_OVERVIEW_POINTERS; }
  });
  const [history, setHistory] = useState([]);
  const [message, setMessage] = useState('');
  const overview = useRef(null), back = useRef(null), openingPin = useRef(null);
  const initialIndex = Math.max(0, AMENITY_SCENES.findIndex(scene => scene.id === selectedId));
  const ready = snapshot?.status === 'pano';
  const activeIndex = snapshot?.roomIndex >= 0 ? snapshot.roomIndex : initialIndex;
  const current = AMENITY_SCENES[activeIndex];
  const currentLinks = snapshot?.rooms[activeIndex]?.links ?? [];
  const markerMode = selectedId ? !!snapshot?.markerMode : placing;
  const spotlightAmenities = useMemo(() => buildSpotlightAmenities(AMENITY_SCENES, markers), [markers]);

  useEffect(() => { try { localStorage.setItem(OVERVIEW_STORAGE_KEY, JSON.stringify(markers)); }
    catch { setMessage('Browser storage is unavailable. Export your pointers to keep them.'); } }, [markers]);

  const close = useCallback(() => {
    setSelectedId(null); setTour(null); setSnapshot(null); setPlacing(false);
    requestAnimationFrame(() => {
      const pin = openingPin.current && overview.current?.querySelector(`[data-amenity-pin="${openingPin.current}"]`);
      (pin || overview.current?.querySelector('[data-explore-amenity]'))?.focus();
    });
  }, []);
  useEffect(() => {
    if (!selectedId) return;
    back.current?.focus();
    const key = event => { if (event.key === 'Escape') close(); };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [selectedId, close]);

  function updateMarkers(next) { setHistory(previous => [...previous.slice(-29), markers]); setMarkers(next); }
  function place(event) {
    if (!placing || event.target.closest('button')) return;
    const point = imagePoint(event.clientX, event.clientY, event.currentTarget.getBoundingClientRect());
    if (point) updateMarkers([...markers.filter(marker => marker.sceneId !== target), { sceneId: target, ...point }]);
  }

  function open(scene, fromPin = false) { openingPin.current = fromPin ? scene.id : null; setSpotlightId(scene.id); setPlacing(false); setSnapshot(null); setSelectedId(scene.id); }
  
  function togglePlacement() {
    if (selectedId) tour?.setMarkerMode(!snapshot?.markerMode);
    else { if (!placing) setTarget(spotlightId); setPlacing(value => !value); }
  }
  
  const categories = selectedId ? AMENITY_SCENES.filter((_, index) => index !== activeIndex) : AMENITY_SCENES;
  const panoramaTarget = AMENITY_SCENES[snapshot?.markerTarget ?? 0]?.id;
  const onTarget = value => { if (selectedId) tour?.setMarkerMode(true, AMENITY_SCENES.findIndex(scene => scene.id === value)); else { setTarget(value); setSpotlightId(value); } };
  const exportMarkers = () => selectedId ? tour.exportMarkers() : JSON.stringify({ version: 1, type: 'rajpara-amenity-overview', markers }, null, 2);
  const undo = () => {
    if (selectedId) { if (currentLinks.length) tour.removeMarker(currentLinks.length - 1); }
    else if (history.length) { setMarkers(history.at(-1)); setHistory(previous => previous.slice(0, -1)); }
  };
  const clear = () => { if (selectedId) { for (let index = currentLinks.length - 1; index >= 0; index--) tour.removeMarker(index); } else updateMarkers([]); };

  return <main id="main-content" className={'am-page' + (selectedId ? ' is-inside' : '')} tabIndex={-1}>
    {!selectedId ? <>
      <div ref={overview} className="am-spotlight-host">
        <AmenitiesSpotlight image={AMENITY_OVERVIEW} amenities={spotlightAmenities} selectedId={spotlightId}
          onSelect={id => { setSpotlightId(id); if (placing) setTarget(id); }} onExplore={open} placing={placing} onPlace={place} />
      </div>
      {/* <div className="am-spotlight-tools">
        <button type="button" className="am-tool-toggle" aria-pressed={placing} onClick={togglePlacement}>{placing ? 'Done placing' : 'Place overview pointers'}</button>
      </div> */}
    </> : <>
      <Suspense fallback={<p className="am-status" role="status">Opening 360&deg; view...</p>}><AmenityPanorama initialIndex={initialIndex} onTour={setTour} onState={setSnapshot} /></Suspense>
      <aside className="am-tour-controls"><button ref={back} type="button" className="am-back" onClick={close}>&larr; Back to amenities</button>
        <div className="am-tour-menu"><p>Explore amenities</p><nav aria-label="Explore amenities panoramas">{AMENITY_SCENES.map((scene,index) => <button type="button" key={scene.id} disabled={!ready}
          aria-current={activeIndex === index ? 'location' : undefined} onClick={() => tour?.goTo(index)}><span>{String(index+1).padStart(2,'0')}</span>{scene.name}</button>)}</nav></div>
      </aside>
      <h1 className="am-view-title">{current.name}</h1>
      <button type="button" className="am-tool-toggle am-panorama-toggle" aria-pressed={markerMode} disabled={!ready} onClick={togglePlacement}>{markerMode ? 'Done placing' : 'Place panorama pointers'}</button>
      {snapshot && (snapshot.status === 'opening' || (snapshot.status === 'loading' && !snapshot.traveling)) && <p className="am-status" role="status">Opening your view...</p>}
      {snapshot?.error && <p className="am-status" role="alert">{snapshot.error}{snapshot.status === 'idle' && <button type="button" onClick={() => tour.open(initialIndex)}>Try again</button>}</p>}
    </>}
    {markerMode && <MarkerPanel disabled={!!selectedId && !ready} key={selectedId ? 'panorama' : 'overview'} title={selectedId ? 'Panorama pointers' : 'Overview pointers'} categories={categories}
      target={selectedId ? panoramaTarget : target} onTarget={onTarget} count={selectedId ? currentLinks.length : markers.length}
      canUndo={selectedId ? currentLinks.length > 0 : history.length > 0} onUndo={undo} onClear={clear} onExport={exportMarkers}
      onImport={text => selectedId ? tour.importMarkers(text) : updateMarkers(importOverviewMarkers(text, AMENITY_SCENES))} onClose={togglePlacement} />}
    {message && <p className="am-storage-message" role="status">{message}</p>}
  </main>;
}
