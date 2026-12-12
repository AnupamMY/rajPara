import { useEffect, useRef } from 'react'

export default function LandmarkLegend({
  markers = [],
  categories = [],
  value = 'all',
  onChange,
  onFocusMarker,
  eyebrow = 'LANDMARKS',
  title = null,
  intro = null,
  allLabel = null,
}) {
  const groupsRef = useRef(null)

  // Keep the open group in view when the filter changes.
  useEffect(() => {
    const list = groupsRef.current
    if (!list) return
    const group = list.querySelector('.is-open')
    if (!group) {
      list.scrollTop = 0
      return
    }
    list.scrollTop += group.getBoundingClientRect().top - list.getBoundingClientRect().top
  }, [value])

  return (
    <aside
      className="landmark-legend"
      aria-label="Landmarks around the project"
    >
      <nav
        id="landmark-legend-body"
        ref={groupsRef}
        className="landmark-groups"
        aria-label="Filter landmarks by category"
      >
        {categories.map((item) => {
          const open = value === item.id
          return (
            <div key={item.id} className={`landmark-group${open ? ' is-open' : ''}`}>
              <button
                type="button"
                className="landmark-filter"
                aria-pressed={open}
                onClick={() => onChange?.(item.id)}
              >
                <span className="landmark-filter__label">{item.label}</span>
              </button>
              {open && onFocusMarker && (
                <ul className="landmark-places">
                  {markers.filter(marker => marker.category === item.id).map(marker => (
                    <li key={marker.title}>
                      {marker.position ? (
                        <button type="button" onClick={() => onFocusMarker(marker)}>
                          {marker.title}
                        </button>
                      ) : <span>{marker.title}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        })}
      </nav>
      
    </aside>
  )
}