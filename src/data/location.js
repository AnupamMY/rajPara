export const LOCATION_INTRO = {
  eyebrow: 'THE NEIGHBOURHOOD',
  headline: ['Well connected.', 'Peacefully placed.'],
  intro:
    'Everyday essentials sit within minutes of the gate, while the city stays within easy reach.',
}

// Omit position until a landmark has been placed on the panorama.
export const LOCATION_CATEGORIES = [
  { id: 'shopping', label: 'Shopping & Retail', icon: 'bag', places: [
      { title: 'Thakur Mall', minutes: 11, position: [-29.92, -0.69, 39.95] },
      { title: 'Zudio', minutes: 3, position: [-28.343, -3.705, -39.799] },
      { title: 'Max' , minutes: 4, position: [-34.89,-5.58,35.31]},
      { title: 'Reliance Digital', minutes: 5, position: [26.4, -4.76, 42.1] },
      { title: 'J.P. Upcoming Mall',minutes: 10, position: [30.31,-1.88,39.6] },
      { title: 'Vijay Sales', minutes: 4, position: [40.8, -10.85, 36.41] },
    ] },
  { id: 'schools', label: 'Schools & Education', icon: 'cap', places: [
      { title: 'N.L. Dalmia', minutes: 8, position: [-35.39, -2, 42.4] },
      { title: 'RBK School', minutes: 5, position: [45.257, -1.368, -18.733] },
      { title: 'Singapore International School', minutes: 10, position: [-13.34, -1.94, 48.06] },
      { title: 'Podar International School', minutes: 11, position: [25.72, -1.21, 30.07] },
      { title: '7/11 School', minutes: 10, position: [37.62, -3.05, -32.68] },
    ] },
  { id: 'hospitals', label: 'Hospitals & Healthcare', icon: 'cross', places: [
      { title: 'Wockhardt Hospital', minutes: 3, position: [-20.833, -2.288, -44.292] },
      { title: 'Bhaktivedanta Hospital', minutes: 12, position: [-30.83, -0.75, 39.27] },
      { title: 'Thunga Hospital', minutes: 12, position: [14.64, -2.88, -38.17] },
      { title: 'Gurukrupa Hospital', minutes: 2, position: [0.71, -11.21, -48.68] },
      { title: 'Cordis Hospital', minutes: 2, position: [-5.173, -7.479, 48.149] },
    ] },
  { id: 'dining', label: 'Cafés & Restaurants', icon: 'pin', places: [
      { title: 'Starbucks', minutes: 6, position: [49.54, -4.5, -0.99] },
      { title: 'McDonald’s', minutes: 4, position: [22, -4.25, -44.63] },
      { title: 'Third Wave Coffee', minutes: 5, position: [-40.89, -2.94, 28.5] },
    ] },
  { id: 'lifestyle', label: 'Lifestyle & Recreation', icon: 'medal', places: [
      { title: 'GCC Club', minutes: 8, position: [42.92, -4.46, 40.35] },
      { title: '7/11 Club', minutes: 10, position: [45.28, -1.36, -20.94] },
      { title: 'Maks Sports Complex',minutes:10,position: [49.4,-6.28,-3.4]},
    ] },
  { id: 'hotels', label: 'Hotels & Hospitality', icon: 'briefcase', places: [
      { title: 'GCC Hotel', minutes: 8, position: [42.92, -4.46, 40.35] },
      { title: '7/11 Hotel' ,minutes: 11,position: [46.96,-1.82,-16.78]},
      { title: 'Royal Hometel Suites',minutes: 10, position: [ 46.96,-1.82,-16.78] },
    ] },
]

export const LOCATION_LANDMARKS = LOCATION_CATEGORIES.flatMap(({ id, places }) =>
  places.map(place => ({ ...place, category: id })),
)

export const getLocationCategory = (id) =>
  LOCATION_CATEGORIES.find((category) => category.id === id)

/** How many landmarks each category holds, keyed by category id. */
export const countByCategory = (landmarks) =>
  landmarks.reduce((counts, landmark) => {
    counts[landmark.category] = (counts[landmark.category] ?? 0) + 1
    return counts
  }, {})
