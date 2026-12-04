// Percentages refer to the full windowView/typicalFloorPlan.png image.
// North follows the Smoke Check Lobby; east follows flats 02 and 03.
export const planWindowDirections = [
  { id: 'north', label: 'North', location: 'Smoke Check Lobby', left: 48.7, top: 2 },
  { id: 'east', label: 'East', location: 'Flats 02 and 03', left: 97, top: 51 },
  { id: 'south', label: 'South', location: 'Opposite the Smoke Check Lobby', left: 49, top: 98 },
  { id: 'west', label: 'West', location: 'Opposite flats 02 and 03', left: 3, top: 51 },
]
export function directionWindowAsset(floor, time, direction) {
  return import.meta.env.BASE_URL + 'assets/windowView/' +
    encodeURIComponent(`${floor.file}_${time}_${direction.label}.jpg`)
}