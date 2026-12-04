export const unitDetails = {
  'unit-03': { config: '2 BHK', rera: '643', balcony: '30', keySlot: 2 },
  'unit-04': { config: '[Config]', rera: '[RERA]', balcony: '[Balcony]', keySlot: 3 },
  'unit-05': { config: '[Config]', rera: '[RERA]', balcony: '[Balcony]', keySlot: 4 },
  'unit-08': { config: '[Config]', rera: '[RERA]', balcony: '[Balcony]', keySlot: 9 },
  // Example with a 3D / 2D toggle:
  // 'unit-03': { config: '2 BHK', rera: '643', balcony: '30', keySlot: 2,
  //   views: { '3d': '/assets/plan/unit03-3d.png', '2d': '/assets/plan/unit03-2d.png' } },
}

/* Floor plans: short description shown in the details panel */
export const floorDetails = {
  typical: { label: 'Typical floor', note: 'Homes arranged around a central lift lobby.' },
  amenity: { label: 'Amenity floor', note: 'Shared amenities for residents.' },
  refuge: { label: 'Refuge floor', note: 'Refuge area as per fire safety norms.' },
}

/* Key plan boxes: 6 homes per row, two rows (viewBox 0 0 260 120) */
export const KEY_SLOTS = [
  ...[12, 48, 84, 150, 186, 222].map(x => ({ x, y: 16 })),
  ...[12, 48, 84, 150, 186, 222].map(x => ({ x, y: 64 })),
]