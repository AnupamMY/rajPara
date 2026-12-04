// Bearings are relative to each panorama's authored image centre, not geographic north.
export const wrapDegrees = degrees => ((degrees % 360) + 360) % 360;
export function radarHeading(direction) {
  return wrapDegrees(Math.atan2(direction.z, direction.x) * 180 / Math.PI - 180);
}
export function horizontalFieldOfView(verticalDegrees, aspect) {
  return 2 * Math.atan(Math.tan(verticalDegrees * Math.PI / 360) * aspect) * 180 / Math.PI;
}
export function radarPoint(yaw, radius = 39) {
  const angle = yaw * Math.PI / 180;
  return { left: 50 + Math.sin(angle) * radius, top: 50 - Math.cos(angle) * radius };
}

export function floorMapPosition(point, crop) {
  return { left: (point[0] - crop[0]) / crop[2] * 100, top: (point[1] - crop[1]) / crop[3] * 100 };
}
export function floorMapHeading(nativeHeading, offset = 0) {
  return wrapDegrees(nativeHeading + offset);
}
export function floorMapHeadingOffset(source, destination, pointerYaw) {
  const bearing = Math.atan2(destination[0] - source[0], source[1] - destination[1]) * 180 / Math.PI;
  return wrapDegrees(bearing - pointerYaw);
}
