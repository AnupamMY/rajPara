import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { coverImageLayout, hasSpotlightPin, nextAmenity, spotlightIndex } from '../lib/amenitiesSpotlight.js';
import './AmenitiesSpotlight.css';

export default function AmenitiesSpotlight({ image, amenities, selectedId, onSelect, onExplore, placing = false, onPlace, onFullscreen }) {
  const [stage, setStage] = useState(null);
  const [imageStatus, setImageStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const [fullscreenActive, setFullscreenActive] = useState(false);
  const [fullscreenError, setFullscreenError] = useState('');
  const root = useRef(null), picture = useRef(null), natural = useRef(null);
  const index = spotlightIndex(amenities, selectedId), selected = amenities[index];
  const layout = useCallback(() => {
    const element = root.current, size = natural.current;
    if (!element || !size) return;
    const next = coverImageLayout(element.clientWidth, element.clientHeight, size.width, size.height);
    if (next) setStage(previous => previous && Object.keys(next).every(key => previous[key] === next[key]) ? previous : next);
  }, []);
  const loaded = useCallback(element => {
    if (!element.naturalWidth || !element.naturalHeight) return;
    natural.current = { width: element.naturalWidth, height: element.naturalHeight };
    setImageStatus('ready'); layout();
  }, [layout]);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(layout);
    if (root.current) observer.observe(root.current);
    if (picture.current?.complete && picture.current.naturalWidth) loaded(picture.current);
    window.addEventListener('resize', layout);
    return () => { observer.disconnect(); window.removeEventListener('resize', layout); };
  }, [layout, loaded, image]);
  const go = useCallback(step => {
    const next = nextAmenity(amenities, selectedId, step); if (next) onSelect(next.id);
  }, [amenities, selectedId, onSelect]);
  useEffect(() => {
    const key = event => {
      if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey || event.isComposing
        || event.target?.closest?.('input,textarea,select,[contenteditable="true"]')) return;
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); go(event.key === 'ArrowRight' ? 1 : -1); }
    };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [go]);
  useEffect(() => {
    const changed = () => setFullscreenActive(!!document.fullscreenElement);
    changed(); document.addEventListener('fullscreenchange', changed);
    return () => document.removeEventListener('fullscreenchange', changed);
  }, []);
  async function fullscreen() {
    setFullscreenError('');
    try {
      if (onFullscreen) { await onFullscreen(); return; }
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else setFullscreenError('Full-screen mode is unavailable in this browser.');
    } catch { setFullscreenError('Full-screen mode could not start. You can continue exploring here.'); }
  }
  const number = value => String(value).padStart(2, '0');
  return <section ref={root} className="as-root" aria-label="Amenities spotlight">
    <div className={'as-stage' + (placing ? ' is-placing' : '')}
      onDoubleClick={event => { if (placing && imageStatus === 'ready' && !event.target.closest('button')) onPlace?.(event); }}
      style={stage ?? { inset: 0, visibility: 'hidden' }}>
      <img ref={picture} key={attempt} className="as-img" src={image + (attempt ? '?retry=' + attempt : '')}
        alt="Aerial view of rajPara's podium amenities" draggable={false} loading="eager" decoding="async" fetchPriority="high"
        onLoad={event => loaded(event.currentTarget)} onError={() => setImageStatus('error')} />
      {imageStatus === 'ready' && amenities.filter(hasSpotlightPin).map(amenity => <button type="button" key={amenity.id}
        className={'as-pin' + (amenity.id === selected?.id ? ' is-on' : '')} style={{ left: amenity.x+'%', top: amenity.y+'%' }}
        data-amenity-pin={amenity.id} onClick={() => onExplore(amenity, true)} onDoubleClick={event => event.stopPropagation()} aria-label={'Open ' + amenity.name + ' in 360 degrees'}>
        <span className="as-pin-dot" /><span className="as-pin-tip">{amenity.name}</span>
      </button>)}
    </div>
    <button type="button" className="as-icon-btn as-fullscreen" onClick={fullscreen} aria-label={fullscreenActive ? 'Exit full screen' : 'Full screen'}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" /></svg>
    </button>
    {selected && <div className="as-caption">
      <div className="as-count"><span>{number(index + 1)}</span><span className="as-count-line" /><span>{number(amenities.length)}</span><span className="as-where">{selected.where}</span></div>
      <h1 key={selected.id} className="as-title" aria-live="polite">{selected.name}</h1>
      <div className="as-actions">
        <button type="button" data-explore-amenity className="as-cta" onClick={() => onExplore(selected)}>Explore in 360&deg;
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </button>
        <button type="button" className="as-icon-btn" onClick={() => go(-1)} aria-label="Previous amenity"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg></button>
        <button type="button" className="as-icon-btn" onClick={() => go(1)} aria-label="Next amenity"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg></button>
      </div>
      <div className="as-segs" role="group" aria-label="Choose an amenity">{amenities.map(amenity => <button type="button" key={amenity.id}
        className={'as-seg'+(amenity.id === selected?.id ? ' is-on' : '')} onClick={() => onSelect(amenity.id)} aria-label={amenity.name} aria-pressed={amenity.id === selected?.id} title={amenity.name}><span /></button>)}</div>
    </div>}
    {imageStatus !== 'ready' && <div className="as-image-message" role={imageStatus === 'error' ? 'alert' : 'status'}>
      {imageStatus === 'error' ? 'The amenities image could not load. You can still explore a 360 view.' : 'Loading the amenities overview...'}
      {imageStatus === 'error' && <button type="button" onClick={() => { setImageStatus('loading'); setAttempt(value => value + 1); }}>Try again</button>}
    </div>}
    {fullscreenError && <p className="as-fullscreen-message" role="status">{fullscreenError}</p>}
  </section>;
}
