import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import TowerViewPage from '../components/TowerViewPage.jsx';
import TowerTour from '../components/TowerTour.jsx';
import PanoramaView from '../components/PanoramaView.jsx';
import { appFloorId, tourFloorId } from '../data/towerFloors.js';
import { windowFloors, windowTimes, windowAsset } from '../data/views.js';
import { APARTMENT_TOURS } from '../data/apartmentTour.js';
import { WINDOW_BUILDING } from '../data/windowFloorShapes.js';
import { flatsByFloor, TIME_IDS, TIME_MODES } from '../lib/towerViewControls.js';
import '../styles/viewers.css';
import '../styles/tower-tour.css';

const FLOOR_CODES = [...windowFloors].reverse().map(floor => tourFloorId(floor.id));
const APARTMENTS = flatsByFloor(APARTMENT_TOURS);

export default function WindowView() {
  const [params, setParams] = useSearchParams();
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false);
  const [activeFloor, setActiveFloor] = useState(null), [apartmentActive, setApartmentActive] = useState(false);
  const [tours, setTours] = useState([]), [selectedApartment, setSelectedApartment] = useState(APARTMENT_TOURS[0]?.id);
  const [flightBusy, setFlightBusy] = useState(false);
  const progress = useRef(null);
  const floor = windowFloors.find(item => item.id === params.get('floor'));
  const time = windowTimes.find(item => item.id === params.get('time')) || windowTimes[1];
  const mode = TIME_MODES[time.id];
  function selectFloor(id, replace = false) {
    setActiveFloor(null);
    if (id && !replace) setFlightBusy(true);
    setParams(previous => { const next = new URLSearchParams(previous); if (id) next.set('floor', id); else next.delete('floor'); return next; }, { replace });
  }
  function selectTime(value) {
    setParams(previous => { const next = new URLSearchParams(previous); next.set('time', TIME_IDS[value]); return next; }, { replace: true });
  }
  function openFlat(flat) {
    const controller = tours.find(item => item.state.id === flat.id);
    if (flightBusy || !controller || controller.state.status !== 'idle') return;
    setSelectedApartment(flat.id); setActiveFloor(null); void controller.open();
  }
  return <TowerViewPage floors={FLOOR_CODES} flatsByFloor={APARTMENTS} showNav={false}
    time={mode} floor={floor ? tourFloorId(floor.id) : null} floorTitle={floor?.label}
    onTimeChange={selectTime} onFloorChange={code => selectFloor(code ? appFloorId(code) : null)}
    onHoverFloor={code => setActiveFloor(code ? appFloorId(code) : null)}
    selectedFlatId={selectedApartment} onSelectFlat={setSelectedApartment} onViewFlat={openFlat}
    controlsHidden={apartmentActive} flatBusy={flightBusy} disabled={!ready && !failed} canViewFlats={!failed}
    renderScene={() => failed ? (floor
      ? <PanoramaView src={windowAsset(floor, time.id)} label={floor.label + ' / ' + time.label + ' panorama'} />
      : <img className="tu-fallback" src={WINDOW_BUILDING.image} alt="rajPara tower exterior" />)
      : <TowerTour time={mode} floor={floor?.id} activeFloor={activeFloor} progressRef={progress}
          selectedApartmentId={selectedApartment} showApartmentPicker={false} onToursReady={setTours} onFlightChange={setFlightBusy}
          onApartmentChange={setApartmentActive} onReady={() => setReady(true)} onError={() => setFailed(true)}
          onEnterFloor={value => selectFloor(appFloorId(value.id), true)} onExitFloor={() => selectFloor(null, true)} />}>
    {!ready && !failed && <p className="tu-feedback" role="status">Loading your tower...</p>}
    {!failed && !apartmentActive && <div ref={progress} className="wv-tour-progress" aria-hidden="true"><span /></div>}
  </TowerViewPage>;
}
