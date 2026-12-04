export const OVERVIEW_STORAGE_KEY = 'rajpara-amenity-overview-v1';
export function validateOverviewMarkers(value, scenes) {
  if (!Array.isArray(value) || value.length > scenes.length) throw new Error('Choose an amenities overview pointer file.');
  const ids = new Set(scenes.map(scene => scene.id)), seen = new Set();
  return value.map(marker => {
    if (!marker || !ids.has(marker.sceneId) || seen.has(marker.sceneId) || !Number.isFinite(marker.left) || !Number.isFinite(marker.top)
      || marker.left < 0 || marker.left > 100 || marker.top < 0 || marker.top > 100) throw new Error('The overview pointers contain invalid positions or destinations.');
    seen.add(marker.sceneId); return { sceneId: marker.sceneId, left: marker.left, top: marker.top };
  });
}
export function importOverviewMarkers(text, scenes) {
  const value = JSON.parse(text);
  if (value.version !== 1 || value.type !== 'rajpara-amenity-overview') throw new Error('Choose a Rajpara amenities overview export.');
  return validateOverviewMarkers(value.markers, scenes);
}
export function imagePoint(clientX, clientY, rect) {
  if (!rect.width || !rect.height) return null;
  return { left: +Math.max(0, Math.min(100, (clientX - rect.left) / rect.width * 100)).toFixed(3),
    top: +Math.max(0, Math.min(100, (clientY - rect.top) / rect.height * 100)).toFixed(3) };
}
