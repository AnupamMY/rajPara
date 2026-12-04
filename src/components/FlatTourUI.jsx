import { useEffect, useRef, useState } from 'react';
import './FlatTourUI.css';
import FlatRadar from './FlatRadar.jsx';
import { useTexture } from '@react-three/drei';

export default function FlatTourUI({ tours = [], selectedId, showPicker = true }) {
  const [localSelected, setSelected] = useState(0);
  const selected = selectedId ? Math.max(0, tours.findIndex(item => item.state.id === selectedId)) : localSelected;
  const tour = tours[selected];
  const [state, setState] = useState(null);
  const [message, setMessage] = useState('');
  const upload = useRef(null);
  useEffect(() => tour?.onChange(setState), [tour]);
  const s = state?.id === tour?.state.id ? state : tour?.state;
  if (!tour || !s) return null;
  const active = s.status === 'pano' || s.status === 'loading';
  const ready = s.status === 'pano';
  const links = s.rooms[s.roomIndex]?.links ?? [];
  function exportPointers() {
    const url = URL.createObjectURL(new Blob([tour.exportMarkers()], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = s.id + '-pointers.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage('Pointers exported. Send this JSON file with your room positions.');
  }
  async function importPointers(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 200000) throw new Error('Please choose a pointer JSON file smaller than 200 KB.');
      tour.importMarkers(await file.text()); setMessage('Pointers imported and saved.');
    } catch (error) { setMessage(error.message); }
    event.target.value = '';
  }
  return <>
    {showPicker && s.status === 'idle' && <section className="ft-picker" aria-label="Choose an apartment">
      <p className="ft-eyebrow">Apartment tours / Floor 24</p>
      <div className="ft-apartments" role="group" aria-label="Apartment">
        {tours.map((item, index) => <button type="button" key={item.state.id} aria-pressed={selected === index}
          onClick={() => { setSelected(index); setMessage(''); }}>{item.state.title}</button>)}
      </div>
      <button type="button" className="ft-primary" onClick={() => tour.open()}>View apartment <span aria-hidden="true">&rarr;</span></button>
    </section>}
    {s.error && <p className="ft-notice" role="alert">{s.error}</p>}
    {['opening', 'closing'].includes(s.status) && <p className="ft-notice" role="status">{s.status === 'opening' ? 'Opening your apartment...' : 'Returning to the tower...'}</p>}
    <div className={'ft-overlay' + (active ? ' is-active' : '')} aria-hidden={!active} inert={!active}>
      <aside className="ft-sidebar" aria-label="Apartment rooms">
        <button type="button" className="ft-back" disabled={!ready} onClick={() => { tour.close(); setMessage(''); }}>&larr; Back to tower</button>
        <div className="ft-panel ft-rooms-panel"><p className="ft-eyebrow">{s.title}</p>
          <nav aria-label="Choose a room">{s.rooms.map((room, i) => <button type="button" className="ft-room" key={room.id}
            disabled={!ready} aria-current={i === s.roomIndex ? 'location' : undefined} onClick={() => { tour.goTo(i); setMessage(''); }}>{room.name}</button>)}</nav>
        </div>
      </aside>
      
      <section className="ft-editor ft-panel" aria-label="Room radar and pointers">
        {!s.markerMode && <FlatRadar tour={tour} room={s.rooms[s.roomIndex]} rooms={s.rooms} map={s.map} disabled={!ready} />}
        {/* <button type="button" className="ft-edit-toggle" disabled={!ready} aria-pressed={s.markerMode}
          onClick={() => tour.setMarkerMode(!s.markerMode)}>{s.markerMode ? 'Done placing pointers' : 'Place room pointers'}</button> */}
        {s.markerMode && <>
          <label className="ft-target">Pointer destination<select value={s.markerTarget} disabled={!ready}
            onChange={event => tour.setMarkerMode(true, Number(event.target.value))}>
            {s.rooms.map((room, i) => i !== s.roomIndex && <option value={i} key={room.id}>{room.name}</option>)}
          </select></label>
          <p className="ft-hint">Choose a room, then double-click its doorway in the panorama. Drag to look around. Pointers save in this browser.</p>
          <ul className="ft-pointers">{links.map((link, i) => <li key={i}><span>{s.rooms[link.to].name}<small>{link.yaw}&deg; / {link.pitch}&deg;</small></span>
            <button type="button" disabled={!ready} aria-label={'Remove pointer to ' + s.rooms[link.to].name} onClick={() => tour.removeMarker(i)}>Remove</button></li>)}</ul>
          {!links.length && <p className="ft-hint">No pointers in this room yet.</p>}
          <div className="ft-file-actions"><button type="button" disabled={!ready} onClick={exportPointers}>Export pointers</button>
            <button type="button" disabled={!ready} onClick={() => upload.current?.click()}>Import pointers</button></div>
          <input ref={upload} type="file" accept=".json,application/json" hidden onChange={importPointers} />
          {message && <p className="ft-hint" role="status">{message}</p>}
        </>}
      </section>
      {s.status === 'loading' && !s.traveling && <p className="ft-loading" role="status">Loading room...</p>}
    </div>
  </>;
}
