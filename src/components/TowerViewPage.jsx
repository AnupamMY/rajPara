import { useState } from 'react';
import { createPortal } from 'react-dom';
import { apartmentPickerFloor, nextRadioValue } from '../lib/towerViewControls.js';
export { default as TowerRipple } from './TowerRipple.jsx';
export { makeFloors } from '../lib/towerRipple.js';

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Inter:wght@400;500;600&display=swap');

.tu-page {
  --tu-green: var(--brand-forest, #1e3a2f);
  --tu-gold: var(--accent-brass, #b08d57);
  --tu-ink: #1c1f1d;
  --tu-muted: #6d6f6a;
  --tu-glass: rgba(255, 255, 255, 0.82);
  --tu-line: rgba(28, 31, 29, 0.1);
}

.tu-topbar svg, .tu-flats svg {
  width: 16px; height: 16px; fill: none; stroke: currentColor;
  stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round;
}

/* ---------------- Day / Evening / Night (top-right, one bar with full screen) */
.tu-topbar {
  position: absolute; top: 24px; right: 24px; z-index: 20;
  display: flex; align-items: center; gap: 8px;
  font-family: Inter, system-ui, sans-serif;
}
.tu-tod {
  --w: 104px;
  position: relative; display: flex; padding: 4px; border-radius: 999px;
  background: var(--tu-glass); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}
.tu-tod-thumb {
  position: absolute; top: 4px; left: 4px; width: var(--w); height: 40px; border-radius: 999px;
  background: var(--tu-green);
  transform: translateX(calc(var(--i) * var(--w)));
  transition: transform 0.45s cubic-bezier(.65, 0, .35, 1);
}
.tu-tod-btn {
  position: relative; z-index: 1; width: var(--w); height: 40px;
  display: flex; align-items: center; justify-content: center; gap: 7px;
  border: 0; background: transparent; border-radius: 999px; cursor: pointer;
  font: 500 13px Inter, sans-serif; color: var(--tu-ink); transition: color 0.3s;
}
.tu-tod-btn.is-on { color: #fff; }
.tu-tod-btn:not(.is-on):hover { color: var(--tu-green); }

.tu-round {
  width: 48px; height: 48px; border-radius: 50%; border: 0; cursor: pointer;
  display: flex; align-items: center; justify-content: center; color: var(--tu-ink);
  background: var(--tu-glass); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}
.tu-round:hover { color: var(--tu-green); }

/* ---------------- Flat picker (bottom-right, same baseline as the navbar) */
.tu-flats {
  position: absolute; right: 24px; bottom: 24px; z-index: 20; width: 300px;
  display: flex; flex-direction: column; gap: 14px; padding: 18px;
  border-radius: 18px; background: var(--tu-glass);
  backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.14);
  font-family: Inter, system-ui, sans-serif; color: var(--tu-ink);
  animation: tu-in 0.45s cubic-bezier(.2, .8, .2, 1) both;
}
@keyframes tu-in { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }

.tu-flats-head { display: flex; justify-content: space-between; align-items: flex-start; }
.tu-eyebrow { font-size: 11px; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: var(--tu-gold); }
.tu-floor { margin-top: 4px; font-family: 'Cormorant Garamond', Georgia, serif; font-size: 26px; font-weight: 500; line-height: 1; }
.tu-floor span { font-size: 34px; font-weight: 600; }
.tu-close {
  width: 32px; height: 32px; border-radius: 50%; border: 1px solid var(--tu-line);
  background: transparent; color: var(--tu-muted); cursor: pointer;
  display: flex; align-items: center; justify-content: center;
}
.tu-close:hover { color: var(--tu-ink); }

.tu-flat-list { display: flex; flex-direction: column; gap: 8px; }
.tu-flat {
  position: relative; display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 12px;
  min-height: 52px; padding: 0 14px; border-radius: 12px; cursor: pointer; text-align: left;
  border: 1px solid var(--tu-line); background: #fff; color: var(--tu-ink);
  transition: border-color 0.2s, background 0.2s, transform 0.2s;
}
.tu-flat:hover { border-color: var(--tu-gold); transform: translateY(-1px); }
.tu-flat-type { font-size: 16px; font-weight: 600; letter-spacing: 0.01em; }
.tu-flat-meta { font-size: 13px; color: var(--tu-muted); }
.tu-flat-check {
  width: 22px; height: 22px; border-radius: 50%; border: 1.5px solid var(--tu-line);
  display: flex; align-items: center; justify-content: center; color: transparent; transition: all 0.2s;
}
.tu-flat-check svg { width: 13px; height: 13px; stroke-width: 2.4; }
.tu-flat.is-on { border-color: var(--tu-gold); background: #fbf7f0; box-shadow: inset 3px 0 0 var(--tu-gold); }
.tu-flat.is-on .tu-flat-check { background: var(--tu-gold); border-color: var(--tu-gold); color: #fff; }

.tu-view {
  display: flex; align-items: center; justify-content: space-between; height: 50px; padding: 0 6px 0 18px;
  border: 0; border-radius: 12px; background: var(--tu-green); color: #fff; cursor: pointer;
  font: 600 14px Inter, sans-serif; transition: background 0.2s;
}
.tu-view:hover { background: #24493a; }
.tu-view-icon {
  width: 38px; height: 38px; border-radius: 9px; background: rgba(255, 255, 255, 0.12);
  display: flex; align-items: center; justify-content: center; transition: transform 0.25s;
}
.tu-view:hover .tu-view-icon { transform: translateX(3px); }

@media (max-width: 760px) {
  .tu-tod { --w: 44px; }
  .tu-tod-btn span { display: none; }       /* icons only on phones */
  .tu-topbar { top: 16px; right: 16px; }
  .tu-flats { left: 16px; right: 16px; width: auto; bottom: 104px; }
}

/* ================================================================ page layout */
.tu-page {
  position: relative;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background: #e9d8cc;
  font-family: Inter, system-ui, sans-serif;
  color: var(--tu-ink);
}
.tu-scene { position: absolute; inset: 0; }
.tu-scene > .wv-tour-canvas, .tu-scene > .panorama-mount, .tu-scene > .tu-fallback { width: 100%; height: 100%; }

.tu-logo {
  position: absolute; left: 24px; top: 24px; z-index: 20;
  display: flex; padding: 6px 10px; border-radius: 10px; background: #fff;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.12);
}
.tu-logo img { height: 46px; width: auto; display: block; }

/* ---------------- floor card (bottom-left) */
.tu-floorcard {
  position: absolute; left: 24px; bottom: 24px; z-index: 20; width: 300px; box-sizing: border-box;
  display: flex; flex-direction: column; gap: 10px; padding: 20px;
  border-radius: 18px; background: var(--tu-glass);
  backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.14);
}
.tu-floorcard-title {
  margin: 0; font-family: 'Cormorant Garamond', Georgia, serif; font-weight: 500;
  font-size: 30px; line-height: 1.05; color: var(--tu-ink);
}
.tu-floorcard-text { margin: 0; font-size: 13px; line-height: 1.5; color: #5f615c; }
.tu-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
.tu-chip {
  min-width: 36px; height: 36px; padding: 0 8px; border-radius: 9px; cursor: pointer;
  border: 1px solid rgba(28, 31, 29, 0.14); background: #fff; color: var(--tu-ink);
  font: 600 13px Inter, sans-serif; transition: background 0.2s, color 0.2s, border-color 0.2s;
}
.tu-chip:hover { border-color: var(--tu-gold); }
.tu-chip.is-on { background: var(--tu-green); border-color: var(--tu-green); color: #fff; }

/* ---------------- bottom navbar (bottom-centre) */
.tu-nav {
  position: absolute; left: 50%; bottom: 24px; z-index: 20; transform: translateX(-50%);
  display: flex; gap: 4px; padding: 6px; border-radius: 16px;
  background: rgba(24, 44, 33, 0.95); box-shadow: 0 14px 40px rgba(0, 0, 0, 0.25);
}
.tu-nav-item {
  display: flex; flex-direction: column; align-items: center; gap: 5px; width: 84px; padding: 9px 0;
  border: 0; border-radius: 11px; background: transparent; cursor: pointer;
  color: rgba(255, 255, 255, 0.78); font: 500 11px Inter, sans-serif; transition: background 0.2s, color 0.2s;
}
.tu-nav-item svg {
  width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.7;
  stroke-linecap: round; stroke-linejoin: round;
}
.tu-nav-item:hover { background: rgba(255, 255, 255, 0.06); color: #fff; }
.tu-nav-item.is-on { background: #a9824c; color: #fff; font-weight: 600; }

/* ---------------- medium screens: lift the two cards above the navbar */
@media (max-width: 1340px) {
  .tu-floorcard, .tu-flats { bottom: 104px; }
}

/* ---------------- phones */
@media (max-width: 760px) {
  .tu-logo { left: 16px; top: 16px; }
  .tu-logo img { height: 34px; }
  .tu-floorcard { left: 16px; right: 16px; width: auto; bottom: 96px; padding: 16px; }
  .tu-floorcard-title { font-size: 24px; }
  .tu-floorcard-text { display: none; }
  .tu-flats { bottom: 96px; z-index: 21; }   /* flat card covers the floor card once a floor is picked */
  .tu-nav { left: 8px; right: 8px; bottom: 12px; transform: none; justify-content: space-between; }
  .tu-nav-item { width: auto; flex: 1; font-size: 10px; }
}


/* Existing site chrome supplies the project logo and bottom navigation. */
.tu-topbar{top:100px}.tu-page .tu-tod-btn{font-size:12px}.tu-page .tu-flat{font:inherit}.tu-page .tu-flat-type{font-size:15px}.tu-page .tu-flat-meta{font-size:12px}
.tu-page button:disabled{opacity:.45;cursor:wait}.tu-page :focus-visible{outline:2px solid var(--tu-gold);outline-offset:3px}
.tu-back{border:0;background:transparent;text-align:left;padding:5px 0 0;color:var(--tu-green);font:600 12px Inter,system-ui,sans-serif;cursor:pointer}
.tu-feedback{position:absolute;z-index:35;left:50%;top:40%;transform:translate(-50%,-50%);max-width:85%;padding:12px 18px;border-radius:8px;background:#fffffff0;color:var(--tu-green);font-size:12px;box-shadow:0 6px 24px #0002}
.tu-fallback{position:absolute;inset:0;object-fit:cover}.tu-page .wv-tour-progress{z-index:5;pointer-events:none}
@media(max-width:760px){.tu-topbar{top:94px;right:16px}.tu-tod-btn{gap:0}.tu-floorcard{max-height:calc(100dvh - 220px);overflow:auto}.tu-flats{max-height:calc(100dvh - 220px);overflow:auto}.tu-floor{font-size:22px}.tu-floor span{font-size:28px}}
@media(max-height:600px) and (min-width:761px){.tu-topbar{top:90px}.tu-floorcard,.tu-flats{bottom:96px;padding:13px;width:260px;gap:9px}.tu-floorcard-title{font-size:24px}.tu-floorcard-text{display:none}.tu-chip{height:30px;min-width:32px}.tu-floor{font-size:20px}.tu-floor span{font-size:26px}.tu-flat{min-height:42px}.tu-view{height:42px}}
@media(prefers-reduced-motion:reduce){.tu-page *{animation:none!important;transition:none!important}}


/* Compact outside-view cards sit in opposite corners. */
.tu-page .tu-floorcard,.tu-page .tu-flats{box-sizing:border-box;width:236px;padding:12px;gap:9px;border-radius:12px;bottom:max(20px,env(safe-area-inset-bottom));max-height:calc(100dvh - 210px);overflow-y:auto;scrollbar-width:thin}
.tu-page .tu-floorcard{left:20px;right:auto}.tu-page .tu-flats{right:20px;left:auto}
.tu-page .tu-floorcard-title{font-size:24px;line-height:1.05}.tu-page .tu-floorcard-text{font-size:11px;line-height:1.45}
.tu-page .tu-eyebrow{font-size:9px;letter-spacing:.1em}.tu-page .tu-floor{font-size:20px;margin-top:3px}.tu-page .tu-floor span{font-size:26px}
.tu-page .tu-chips{gap:4px;margin-top:1px}.tu-page .tu-chip{min-width:30px;height:30px;padding:0 7px;font-size:11px;border-radius:6px}
.tu-page .tu-flat-list{gap:6px}.tu-page .tu-flat{min-height:42px;gap:7px;padding:0 9px;border-radius:8px}.tu-page .tu-flat-type{font-size:13px}.tu-page .tu-flat-meta{font-size:11px}.tu-page .tu-flat-check{width:18px;height:18px}.tu-page .tu-flat-check svg{width:11px;height:11px}
.tu-page .tu-close{width:25px;height:25px}.tu-page .tu-view{height:40px;padding:0 5px 0 11px;border-radius:8px;font-size:12px}.tu-page .tu-view-icon{width:29px;height:29px;border-radius:6px}.tu-page .tu-view>span:first-child{min-width:0;line-height:1.3}
@media(max-width:1200px){.tu-page .tu-floorcard,.tu-page .tu-flats{bottom:max(100px,calc(env(safe-area-inset-bottom) + 88px))}}
@media(max-width:760px){.tu-page .tu-floorcard,.tu-page .tu-flats{width:calc(50% - 16px);padding:10px;gap:7px;bottom:max(96px,calc(env(safe-area-inset-bottom) + 84px));max-height:calc(100dvh - 210px)}.tu-page .tu-floorcard{left:10px;right:auto}.tu-page .tu-flats{right:10px;left:auto}.tu-page .tu-floorcard-title{font-size:20px;line-height:1.12}.tu-page .tu-floor{font-size:17px}.tu-page .tu-floor span{font-size:22px}.tu-page .tu-flat{min-height:39px;gap:5px;padding:0 6px}.tu-page .tu-flat-type{font-size:11px}.tu-page .tu-flat-meta{font-size:10px}.tu-page .tu-flat-check{width:16px;height:16px;flex-shrink:0}.tu-page .tu-view{font-size:10px;padding-left:8px}.tu-page .tu-view-icon{width:24px;height:28px;flex-shrink:0}.tu-page .tu-eyebrow{font-size:8px}.tu-page .tu-chip{min-width:27px;height:28px;padding:0 5px;font-size:10px}}


/* Dock the time switch and fullscreen button in the shared header's top-right corner. */
.tu-topbar.tu-corner-controls{position:absolute;top:50%;right:max(24px,env(safe-area-inset-right));transform:translateY(-50%);z-index:20;pointer-events:auto;--tu-green:var(--brand-forest,#1e3a2f);--tu-gold:var(--accent-brass,#b08d57);--tu-ink:#1c1f1d;--tu-glass:rgba(255,255,255,.9);--tu-line:rgba(28,31,29,.1)}
.tu-topbar.tu-corner-controls.is-page-fixed{position:fixed;top:max(20px,env(safe-area-inset-top));transform:none;z-index:100010}
.tu-corner-controls .tu-tod-btn{font-size:12px}.tu-corner-controls :focus-visible{outline:2px solid var(--tu-gold);outline-offset:3px}
@media(max-width:760px){.tu-topbar.tu-corner-controls{right:max(16px,env(safe-area-inset-right))}.tu-topbar.tu-corner-controls.is-page-fixed{top:max(14px,env(safe-area-inset-top))}}

`;

function radioKey(event, ids, value, onChange) {
  const next = nextRadioValue(ids, value, event.key);
  if (!next) return;
  event.preventDefault(); onChange?.(next);
  const buttons = [...event.currentTarget.querySelectorAll('[role="radio"]')];
  buttons[ids.indexOf(next)]?.focus();
}

const OPTIONS = [
  { id: 'day', label: 'Day', icon: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></> },
  { id: 'evening', label: 'Evening', icon: <><path d="M17 18a5 5 0 0 0-10 0" /><path d="M12 9V2M4.2 10.2l1.4 1.4M1 18h2M21 18h2M18.4 11.6l1.4-1.4M23 22H1M8 6l4-4 4 4" /></> },
  { id: 'night', label: 'Night', icon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /> },
];

export function TimeOfDayToggle({ value = 'evening', onChange, onFullscreen }) {
  const index = Math.max(0, OPTIONS.findIndex((o) => o.id === value));
  const header = typeof document !== 'undefined' ? document.querySelector('.tour-brand-bar') : null;
  const controls = (
    <div className={'tu-topbar tu-corner-controls' + (header ? '' : ' is-page-fixed')}>
      <div className="tu-tod" role="radiogroup" aria-label="Time of day" onKeyDown={event => radioKey(event, OPTIONS.map(option => option.id), value, onChange)} style={{ '--i': index }}>
        <span className="tu-tod-thumb" aria-hidden="true" />
        {OPTIONS.map((o) => (
          <button type="button"             key={o.id}
            role="radio"
            aria-checked={o.id === value} aria-label={o.label} tabIndex={o.id === value ? 0 : -1}
            className={`tu-tod-btn ${o.id === value ? 'is-on' : ''}`}
            onClick={() => onChange?.(o.id)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">{o.icon}</svg>
            <span>{o.label}</span>
          </button>
        ))}
      </div>
      {onFullscreen && (
        <button type="button" className="tu-round" onClick={onFullscreen} aria-label="Full screen">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" /></svg>
        </button>
      )}
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(controls, header ?? document.body) : controls;
}

// FloorCard.jsx — bottom-left card: intro text + floor chips.
// <FloorCard floors={['T','32','28','24','20','16','11','8','3']} value={floorId} onChange={setFloorId} />


function FloorCard({
  floors = [],
  value,
  onChange,
  disabled = false, onHover, onBack,
  eyebrow = '360 View',
  title = 'See the view before you move in',
  text = 'Pick a floor on the tower, then step into its 360° view.',
}) {
  return (
    <section className="tu-floorcard" aria-label="Choose a floor">
      <div className="tu-eyebrow">{eyebrow}</div>
      <h1 className="tu-floorcard-title">{title}</h1>
      <p className="tu-floorcard-text">{text}</p>
      <div className="tu-chips" role="group" aria-label="Floors">
        {floors.map((f) => (
          <button type="button"             key={f}
            className={`tu-chip ${f === value ? 'is-on' : ''}`}
            aria-pressed={f === value} disabled={disabled} aria-label={f === 'T' ? 'Terrace' : 'Floor ' + f}
            onPointerEnter={() => onHover?.(f)} onPointerLeave={() => onHover?.(null)} onFocus={() => onHover?.(f)} onBlur={() => onHover?.(null)}
            onClick={() => onChange?.(f === value ? null : f)}
          >
            {f}
          </button>
        ))}
      </div>
      {value && onBack && <button type="button" className="tu-back" onClick={onBack}>&larr; Back to tower</button>}
    </section>
  );
}

// FlatPicker.jsx — choose an apartment on the selected floor.
// <FlatPicker
//    floorLabel="24"
//    flats={[{ id: 'f4', type: '1BHK', flatNo: '04', area: '' }, { id: 'f5', type: '2BHK', flatNo: '05' }]}
//    selectedId={flatId}
//    onSelect={setFlatId}
//    onHover={(flat) => highlight(flat)}   // optional: light that flat up on the tower
//    onView={(flat) => startTour(flat)}
//    onClose={() => setFloor(null)}       // optional
// />
// `area` is optional: leave it out until you have the real carpet area.


export function FlatPicker({ floorLabel, flats = [], selectedId, onSelect, onHover, onView, onClose, disabled = false, busy = false }) {
  const selected = flats.find((f) => f.id === selectedId) ?? flats[0];
  if (!flats.length) return null;

  return (
    <aside className="tu-flats" aria-busy={busy} aria-label={`Apartments on floor ${floorLabel}`}>
      <header className="tu-flats-head">
        <div>
          <div className="tu-eyebrow">Apartment tours</div>
          <div className="tu-floor">
            Floor <span>{floorLabel}</span>
          </div>
        </div>
        {onClose && (
          <button type="button" className="tu-close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        )}
      </header>

      <div className="tu-flat-list" role="radiogroup" aria-label="Apartments" onKeyDown={event => { if (!disabled) radioKey(event, flats.map(flat => flat.id), selected?.id, onSelect); }}>
        {flats.map((f) => {
          const on = f.id === selected?.id;
          return (
            <button type="button"               key={f.id}
              role="radio"
              aria-checked={on} tabIndex={on ? 0 : -1} disabled={disabled}
              className={`tu-flat ${on ? 'is-on' : ''}`}
              onClick={() => onSelect?.(f.id)}
              onMouseEnter={() => onHover?.(f)}
              onMouseLeave={() => onHover?.(null)}
              onFocus={() => onHover?.(f)}
              onBlur={() => onHover?.(null)}
            >
              <span className="tu-flat-type">{f.type}</span>
              <span className="tu-flat-meta">
                Flat {f.flatNo}
                {f.area ? <> · {f.area}</> : null}
              </span>
              <span className="tu-flat-check" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10" /></svg>
              </span>
            </button>
          );
        })}
      </div>

      <button type="button" className="tu-view" disabled={disabled || !selected} onClick={() => selected && onView?.(selected)}>
        <span>
          {busy ? 'Opening floor...' : 'Tour ' + selected?.type} · Flat {selected?.flatNo}
        </span>
        <span className="tu-view-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </span>
      </button>
    </aside>
  );
}

// BottomNav.jsx — the floating bottom navbar (same items and position as your current one).
// If you already have a navbar component, keep yours and skip this file.
// <BottomNav active="360" onNavigate={(id) => navigate(routes[id])} />


const ITEMS = [
  { id: 'home', label: 'Home', icon: <path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z" /> },
  { id: 'location', label: 'Location', icon: <><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></> },
  { id: 'amenities', label: 'Amenities', icon: <path d="M12 3l2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4z" /> },
  { id: 'plans', label: 'Plans', icon: <><rect x="3" y="3" width="18" height="18" rx="1.5" /><path d="M3 12h9M12 3v18M12 16h9" /></> },
  { id: 'window', label: 'Window View', icon: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></> },
  { id: '360', label: '360 View', icon: <><ellipse cx="12" cy="12" rx="10" ry="4" /><path d="M2 12c0 5.5 4.5 9 10 9s10-3.5 10-9" /></> },
];

function BottomNav({ active = '360', onNavigate }) {
  return (
    <nav className="tu-nav" aria-label="Main">
      {ITEMS.map((it) => (
        <button type="button"           key={it.id}
          className={`tu-nav-item ${it.id === active ? 'is-on' : ''}`}
          aria-current={it.id === active ? 'page' : undefined}
          onClick={() => onNavigate?.(it.id)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">{it.icon}</svg>
          <span>{it.label}</span>
        </button>
      ))}
    </nav>
  );
}


export default function TowerViewPage({ logo, floors = [], flatsByFloor = {}, initialTime = 'evening', initialFloor = null,
  time: controlledTime, floor: controlledFloor, selectedFlatId, onTimeChange, onFloorChange, onSelectFlat,
  onHoverFloor, onHoverFlat, onViewFlat, onNavigate, renderScene, showNav = true, controlsHidden = false,
  disabled = false, flatBusy = false, canViewFlats = true, floorTitle, children }) {
  const [localTime, setLocalTime] = useState(initialTime), [localFloor, setLocalFloor] = useState(initialFloor);
  const [localFlat, setLocalFlat] = useState(null), [hoveredFlat, setHoveredFlat] = useState(null);
  const [message, setMessage] = useState('');
  const time = controlledTime ?? localTime;
  const floor = controlledFloor !== undefined ? controlledFloor : localFloor;
  const pickerFloor = apartmentPickerFloor(floor, flatsByFloor);
  const flats = pickerFloor ? flatsByFloor[pickerFloor] : [];
  const selected = flats.find(flat => flat.id === (selectedFlatId ?? localFlat)) ?? flats[0];
  const changeTime = value => { setLocalTime(value); onTimeChange?.(value); };
  const changeFloor = value => { setLocalFloor(value); setLocalFlat(null); setHoveredFlat(null); onHoverFloor?.(null); onFloorChange?.(value); };
  const selectFlat = id => { setLocalFlat(id); onSelectFlat?.(id); };
  async function fullscreen() {
    setMessage('');
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else setMessage('Full-screen mode is unavailable in this browser.');
    } catch { setMessage('Full-screen mode could not start. You can continue exploring here.'); }
  }
  return <main id="main-content" className="tu-page wv-page wv-tour-page" data-time={time} tabIndex={-1}>
    <style>{CSS}</style>
    <div className="tu-scene">{renderScene?.({ time, floor, hoveredFlat })}</div>
    {!controlsHidden && <>
      {logo && <a className="tu-logo" href="/" aria-label="Home"><img src={logo} alt="rajPara" /></a>}
      <TimeOfDayToggle value={time} onChange={changeTime} onFullscreen={fullscreen} />
      <FloorCard floors={floors} value={floor} onChange={changeFloor} onHover={onHoverFloor} disabled={disabled}
        title={floorTitle || 'See the view before you move in'} text={floor ? 'Drag to look around and scroll to zoom.' : 'Pick a floor on the tower, then step into its 360-degree view.'} onBack={() => changeFloor(null)} />
      {canViewFlats && flats.length > 0 && <FlatPicker floorLabel={pickerFloor} flats={flats} selectedId={selected?.id} onSelect={selectFlat} disabled={disabled || flatBusy} busy={flatBusy}
        onHover={flat => { setHoveredFlat(flat); onHoverFlat?.(flat); }} onView={flat => { selectFlat(flat.id); onViewFlat?.(flat, pickerFloor); }} onClose={floor ? () => changeFloor(null) : undefined} />}
    </>}
    {showNav && <BottomNav active="360" onNavigate={onNavigate} />}
    {children}
    {message && <p className="tu-feedback" role="status">{message}</p>}
  </main>;
}
