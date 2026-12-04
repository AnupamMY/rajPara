export const SITE = {
  // Real surroundings: set the plot centre and facade bearing to enable map data.
  lat: 19.28187,
  lng: 72.86887,
  frontBearing: 216.97, // Front (+Z) faces the adjacent road, measured from the plot centre.
  offset: [0, 0],
  radius: 900,
  excludeRadius: 30,
  keepViewClear: true,
  trees: true,
  id: 'rajpara',
  name: 'rajPara',
  brandMark: 'R',
  logo: '/assets/logo.png',
  groupLogo: '/assets/home/group.png',
  brandTail: 'rajPara',
  tagline: 'RESIDENCES OF DISTINCTION',
  address: 'rajPara, India', // TODO: full project address
}

// The five menu items, in display order. `icon` maps to a name in
// components/site/NavIcon.jsx (the bottom pill dock).

export const NAV_MENU = [
  { label: 'Home', to: '/', path: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z' },
  { label: 'Location', to: '/location', path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z' },
  { label: 'Amenities', to: '/amenities', path: 'M9 12.26l-1.07 2.37L5.56 15l2.37 1.07L9 18.44l1.07-2.37L12.44 15l-2.37-1.07L9 12.26zm9.5-6.5l-.69 1.54-1.54.69 1.54.69.69 1.54.69-1.54 1.54-.69-1.54-.69-.69-1.54zm0 9.5l-.69 1.54-1.54.69 1.54.69.69 1.54.69-1.54 1.54-.69-1.54-.69-.69-1.54z' },
  { label: 'Plan', to: '/plan', path: 'M4 11h5V5H4v6zm0 7h5v-6H4v6zm6 0h10v-6H10v6zm0-7h10V5H10v6z' },
  { label: 'Window View', path: 'M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-8 16H5v-6h6v6zm0-8H5V5h6v6zm8 8h-6v-6h6v6zm0-8h-6V5h6v6z' },
  // { label: 'Legacy', to: '/legacy', icon: 'medal' },
]

// Neighbouring menu entries for the prev/next pager (wraps around both
// ends: Legacy → Home → Legacy). Unknown paths fall back to Home.
export function getNeighbouringMenu(pathname) {
  const index = NAV_MENU.findIndex((item) => item.to === pathname)
  const current = index === -1 ? 0 : index
  const count = NAV_MENU.length
  return {
    prev: NAV_MENU[(current - 1 + count) % count],
    next: NAV_MENU[(current + 1) % count],
  }
}

export function getNeighbouringMenu1(pathname){
  const index = NAV_MENU.findIndex((item) => item.to === pathname)
  const current = index === -1 ? 0 :index
  const count = NAV_MENU.length
  return {
    prev: NAV_MENU[(current - 1 + count) % count],
    next:NAV_MENU[(current + 1) % count],
  }
}


export const FOOTER = {
  caption: 'Designed around the view',
  year: 'EST. 2026',
}
