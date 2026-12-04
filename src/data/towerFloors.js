import { windowFloors, windowAsset } from './views'

export const tourFloorId = id => ({ parking: '3', amenity: '8', terrace: 'T' }[id] || id)
export const appFloorId = id => ({ '3': 'parking', '8': 'amenity', T: 'terrace' }[id] || id)
export const TOUR_PANORAMAS = Object.fromEntries(windowFloors.map(floor => [tourFloorId(floor.id), {
  day: windowAsset(floor, 'Day'), evening: windowAsset(floor, 'Eve'), night: windowAsset(floor, 'Night'), yaw: 0,
}]))
// Front-facing calibration in the source render's coordinate system.
// The supplied wrapper references this calibration but did not include its file.
export const EYE_LEVEL_FRONT_CAMERA = {
  imageAspect: 2576 / 1303, focal: 1.5, principal: [.5, .874], position: [-4.7, 6, 256],
}