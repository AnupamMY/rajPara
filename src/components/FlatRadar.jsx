import { useEffect, useRef, useState } from 'react';
import { floorMapHeading } from '../lib/panoramaRadar.js';

export default function FlatRadar({ tour, room, rooms = [], map, disabled = false }) {
  const cone = useRef(null);
  const heading = useRef(null);
  const [failedImage, setFailedImage] = useState(null);
  const offset = room?.radarHeadingOffset ?? 0;
  useEffect(() => tour.onView(view => {
    const direction = floorMapHeading(view.heading, offset);
    if (cone.current) {
      cone.current.style.setProperty('--radar-heading', direction + 'deg');
      cone.current.style.setProperty('--radar-fov', view.fov + 'deg');
    }
    if (heading.current) heading.current.textContent = Math.round(direction) % 360 + '\u00b0';
  }), [tour, offset]);

  if (!room || !map) return null; 
  const failed = failedImage === map.image;
  return <section className="ft-radar" aria-label={tour.state.title + ' floor map'}>
    {!failed && <div className="ft-floor-map" style={{ aspectRatio: map.crop[2] / map.crop[3] }}>
      <svg viewBox={map.crop.join(' ')} role="img" aria-label={tour.state.title + ' on the typical floor plan'}>
        <image href={map.image} width={map.width} height={map.height} onError={() => setFailedImage(map.image)} />
      </svg>
      <div className="ft-floor-position" aria-hidden="true" style={{ left: room.cameraPosition.left + '%', top: room.cameraPosition.top + '%' }}>
        <span ref={cone} className="ft-floor-cone" /><i />
      </div>
      {rooms.map((item, index) => <button type="button" key={item.id}
        className={'ft-floor-pin' + (item.id === room.id ? ' is-selected' : '')}
        style={{ left: item.cameraPosition.left + '%', top: item.cameraPosition.top + '%' }}
        disabled={disabled} aria-label={'Explore ' + item.name} aria-pressed={item.id === room.id}
        title={item.name} onClick={() => tour.goTo(index)}>
        <span className="ft-floor-ping" aria-hidden="true" /><span className="ft-floor-dot" aria-hidden="true" />
        <span className="ft-floor-tooltip">{item.name}</span>
      </button>)}
    </div>}
    {failed && <p className="ft-hint" role="alert">The floor map could not load. Choose a room from the list.</p>}
    
  </section>;
}
