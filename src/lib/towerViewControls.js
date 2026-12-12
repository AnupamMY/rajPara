export const TIME_MODES = { Day: 'day', Eve: 'evening', Night: 'night' };
export const TIME_IDS = { day: 'Day', evening: 'Eve', night: 'Night' };
export function nextRadioValue(ids, current, key) {
  if (!ids.length) return null;
  const index = Math.max(0, ids.indexOf(current));
  if (key === 'Home') return ids[0];
  if (key === 'End') return ids.at(-1);
  if (key === 'ArrowRight' || key === 'ArrowDown') return ids[(index + 1) % ids.length];
  if (key === 'ArrowLeft' || key === 'ArrowUp') return ids[(index - 1 + ids.length) % ids.length];
  return null;
}
export function flatsByFloor(apartments) {
  const result = {};
  for (const apartment of apartments) {
    (result[apartment.floorId] ??= []).push({ id: apartment.id, type: apartment.title.split('/')[0].trim(), flatNo: apartment.flatNo ?? apartment.id.replace(/^flat/, '') });
  }
  return result;
}

export function apartmentPickerFloor(floor, available) {
  if (floor != null) return available[floor]?.length ? floor : null;
  return Object.keys(available).find(id => available[id]?.length) ?? null;
}
