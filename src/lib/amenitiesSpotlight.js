export function coverImageLayout(width, height, imageWidth, imageHeight) {
  if (![width,height,imageWidth,imageHeight].every(value => Number.isFinite(value) && value > 0)) return null;
  const scale = Math.max(width / imageWidth, height / imageHeight);
  const drawnWidth = imageWidth * scale, drawnHeight = imageHeight * scale;
  return { width: drawnWidth, height: drawnHeight, left: (width - drawnWidth) / 2, top: (height - drawnHeight) / 2 };
}
export function spotlightIndex(amenities, selectedId) { return Math.max(0, amenities.findIndex(item => item.id === selectedId)); }
export function nextAmenity(amenities, selectedId, step) {
  if (!amenities.length) return null;
  return amenities[((spotlightIndex(amenities, selectedId) + step) % amenities.length + amenities.length) % amenities.length];
}
export function hasSpotlightPin(amenity) {
  return Number.isFinite(amenity?.x) && Number.isFinite(amenity?.y) && amenity.x >= 0 && amenity.x <= 100 && amenity.y >= 0 && amenity.y <= 100;
}

const SPOTLIGHT_ORDER = ['amphitheatre','multipurpose-lawn','party-lawn','kids-play','creche','changing-room','indoor-games','entrance-plaza','gym','yoga-zumba','entrance-lobby','pebbles-seating'];
export function buildSpotlightAmenities(scenes, markers) {
  const points = new Map(markers.map(marker => [marker.sceneId, marker]));
  return [...scenes].sort((a,b) => {
    const left = SPOTLIGHT_ORDER.indexOf(a.id), right = SPOTLIGHT_ORDER.indexOf(b.id);
    return (left < 0 ? Infinity : left) - (right < 0 ? Infinity : right);
  }).map(scene => {
    const point = points.get(scene.id);
    return { ...scene, where: ['entrance-lobby','entrance-plaza'].includes(scene.id) ? 'Ground floor' : 'Podium level', x: point?.left, y: point?.top };
  });
}
