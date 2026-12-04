import assert from 'node:assert/strict';
import { coverImageLayout, hasSpotlightPin, nextAmenity, spotlightIndex, buildSpotlightAmenities } from '../src/lib/amenitiesSpotlight.js';
import { imagePoint } from '../src/lib/amenityMarkers.js';
for (const [width, height] of [[1920,1080],[1440,900],[2560,1080],[390,844],[320,568],[844,390]]) {
  const layout = coverImageLayout(width,height,6000,3375);
  assert(layout.width >= width - 1e-8 && layout.height >= height - 1e-8);
  assert(Math.abs(layout.width / layout.height - 16/9) < 1e-8);
  assert(Math.abs(layout.left + layout.width/2 - width/2) < 1e-8);
  assert(Math.abs(layout.top + layout.height/2 - height/2) < 1e-8);
  for (const [x,y] of [[0,0],[15,26],[64,54],[77,51],[100,100]]) {
    const clientX = 23 + layout.left + layout.width*x/100, clientY = 45 + layout.top + layout.height*y/100;
    const point = imagePoint(clientX, clientY, { ...layout, left: 23+layout.left, top: 45+layout.top });
    assert(Math.abs(point.left-x) < .001 && Math.abs(point.top-y) < .001, 'Pins and authored coordinates must agree after cover scaling.');
  }
}
assert.equal(coverImageLayout(0, 800, 6000, 3375), null);
assert.equal(coverImageLayout(800, 800, NaN, 3375), null);
const scenes = [{id:'entrance-lobby',name:'Entrance Lobby'}, {id:'gym',name:'Gym'}, {id:'amphitheatre',name:'Amphitheatre'}];
const original = structuredClone(scenes);
const amenities = buildSpotlightAmenities(scenes, [{sceneId:'gym',left:64,top:54}]);
assert.deepEqual(scenes, original);
assert.deepEqual(amenities.map(item=>item.id), ['amphitheatre','gym','entrance-lobby']);
assert(hasSpotlightPin(amenities[1])); assert.equal(amenities[1].where, 'Podium level');
assert(!hasSpotlightPin(amenities[2])); assert.equal(amenities[2].where, 'Ground floor');
assert(hasSpotlightPin({x:0,y:0})); assert(!hasSpotlightPin({x:101,y:50})); assert(!hasSpotlightPin({x:null,y:0}));
assert.equal(nextAmenity(amenities, 'entrance-lobby', 1).id, 'amphitheatre');
assert.equal(nextAmenity(amenities, 'amphitheatre', -1).id, 'entrance-lobby');
assert.equal(nextAmenity([], '', 1), null); assert.equal(spotlightIndex(amenities,'missing'),0);
console.log('PASS: desktop / phone cover sizing, resize and marker-coordinate alignment, supplied selection order, ground-floor dimming data, and wrapped navigation.');
