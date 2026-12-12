export const AMENITY_OVERVIEW = import.meta.env.BASE_URL + 'assets/amenities/Podium-Floor-Cut.jpg';
// Overview positions are percentages of the podium image.
const definitions = [
  ['amphitheatre', 'Amphitheatre', 'Amphitheater_360.jpg', [18.8, 15.3]],
  ['multipurpose-lawn', 'Multipurpose Lawn', 'Multipurpose Lawn_360.jpg', [28.5, 16]],
  ['party-lawn', 'Party Lawn with Seating', 'Party Lawn With Seating_360.jpg', [85, 36.5]],
  ['kids-play', 'Kids Play Area', 'Kids Play Area_360.jpg', [70, 15]],
  ['pebbles-seating', 'Pebbles Seating', 'Pebbels Seating_360.jpg', [14.3, 31.5]],
  ['indoor-games', 'Indoor Games', 'Indoor game_360 Cam.jpg', [24, 33.5]],
  ['gym', 'Gym', 'Gym_360 Cam.jpg', [63, 34]],
  ['yoga-zumba', 'Yoga & Zumba', 'Yoga & Zumba_360 Cam.jpg', [76, 36]],
  ['creche', 'Creche', 'Creche area_360.jpg', [57, 17]],
  ['changing-room', 'Changing Room', 'Changing Room_360 Cam.jpg', [47.8, 24]],
  ['entrance-plaza', 'Entrance Plaza', 'Entrance Plaza_360.jpg', [44, 27.176]],
  ['prayer-hall', 'Prayer Hall', 'Prayer Hall_360.jpg', [63.5, 18.5]],
];

const panoramaLinks = {
  'amphitheatre': [
    { target: 'indoor-games', yaw: -100.565, pitch: -0.404 },
    { target: 'multipurpose-lawn', yaw: 178.76, pitch: -6.765 },
  ],
  'multipurpose-lawn': [
    { target: 'amphitheatre', yaw: -95.209, pitch: -1.361 },
    { target: 'kids-play', yaw: 95.542, pitch: -2.473 },
  ],
  'party-lawn': [
    { target: 'yoga-zumba', yaw: -167.982, pitch: 4.314 },
  ],
  'kids-play': [
    { target: 'creche', yaw: 49.981, pitch: 1.727 },
    { target: 'amphitheatre', yaw: -179.143, pitch: -0.309 },
  ],
  'pebbles-seating': [
    { target: 'indoor-games', yaw: 13.211, pitch: 1.079 },
  ],
  'indoor-games': [
    { target: 'pebbles-seating', yaw: -52.695, pitch: -3.257 },
    { target: 'amphitheatre', yaw: -5.746, pitch: -2.306 },
    { target: 'entrance-plaza', yaw: 75.079, pitch: -4.585 },
  ],
  'gym': [
    { target: 'yoga-zumba', yaw: 3.552, pitch: -3.994 },
    { target: 'pebbles-seating', yaw: -177.349, pitch: -3.561 },
    { target: 'creche', yaw: -85.851, pitch: -5.461 },
  ],
  'yoga-zumba': [
    { target: 'kids-play', yaw: -2.631, pitch: -1.456 },
    { target: 'party-lawn', yaw: 79.783, pitch: -8.94 },
    { target: 'gym', yaw: -78.315, pitch: -5.644 },
    { target: 'changing-room', yaw: -41.615, pitch: 0.385}
  ],
  'creche': [
    { target: 'kids-play', yaw: -63.446, pitch: -5.233 },
    { target: 'gym', yaw: 64.663, pitch: -4.315 },
  ],
  'entrance-plaza' :[
    { target: 'gym', yaw: -93.494, pitch: -0.577 },
    { target: 'indoor-games', yaw: 89.129, pitch: 0.904 },
  ]
};

const sceneIndexById = new Map(definitions.map(([id], index) => [id, index]));
export const AMENITY_SCENES = definitions.map(([id, name, file, overview]) => ({
  id, name, image: import.meta.env.BASE_URL + 'assets/amenities/optimized/' + file, thumbnail: import.meta.env.BASE_URL + 'assets/amenities/thumbnails/' + file, yaw: 0, overview,
  links: (panoramaLinks[id] ?? []).map(({ target, yaw, pitch }) => {
    const to = sceneIndexById.get(target);
    return { to, yaw, pitch, label: definitions[to][1] };
  }),
}));
export const AMENITY_OVERVIEW_POINTERS = AMENITY_SCENES.filter(scene => scene.overview).map(scene => ({
  sceneId: scene.id, left: scene.overview[0], top: scene.overview[1],
}));
