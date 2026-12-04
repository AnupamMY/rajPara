export const LOCATION_INTRO = {
  eyebrow: 'THE NEIGHBOURHOOD',
  headline: ['Well connected.', 'Peacefully placed.'],
  intro:
    'Everyday essentials sit within minutes of the gate, while the city stays within easy reach.',
}

export const LOCATION_CATEGORIES = [
  { id: 'Connectivity', label: 'CONNECTIVITY', icon: 'train' },
  { id: 'hospitals', label: 'HOSPITALS', icon: 'cross' },
  { id: 'schools', label: 'EDUCATION', icon: 'cap' },
  // { id: 'roads', label: 'MAJOR ROADS', icon: 'road' },
  { id: 'lifestyle', label: 'LIFESTYLE', icon: 'bag' },
]

export const getLocationCategory = (id) =>
  LOCATION_CATEGORIES.find((category) => category.id === id)

/** How many landmarks each category holds, keyed by category id. */
export const countByCategory = (landmarks) =>
  landmarks.reduce((counts, landmark) => {
    counts[landmark.category] = (counts[landmark.category] ?? 0) + 1
    return counts
  }, {})
