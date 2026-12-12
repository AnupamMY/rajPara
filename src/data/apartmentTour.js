import { APARTMENT_MAPS } from './apartmentMaps.js';
import { floorMapPosition, floorMapHeadingOffset } from '../lib/panoramaRadar.js';

// Approximate exterior dive footprints; pointers are authored in panorama coordinates.

export const APARTMENT_TOURS = [
  {
    "id": "flat04",
    "title": "1BHK / Flat 04",
    "floorId": "24",
    "flatRect": {
      "x": [
        -12,
        1
      ],
      "z": [
        -3,
        11
      ]
    },
    "rooms": [
      {
        "id": "flat04-0",
        "name": "Living Room",
        "image": "assets/plan/1bhk/1BHK_Flat No 04_Living room.jpg",
        "yaw": 0,
        "links": [
          {
            "to": 1,
            "yaw": -77.981,
            "pitch": -5.796,
            "label": "Balcony"
          },
          {
            "to": 2,
            "yaw": -12.185,
            "pitch": -8.786,
            "label": "Living Passage"
          }
        ]
      },
      {
        "id": "flat04-1",
        "name": "Balcony",
        "image": "assets/plan/1bhk/1BHK_Flat No 04_Living_Balcony.jpg",
        "yaw": 0,
        "links": [
          {
            "to": 2,
            "yaw": 55.455,
            "pitch": -9.376,
            "label": "Living Passage"
          },
          {
            "to": 0,
            "yaw": 85.753,
            "pitch": -4.186,
            "label": "Living Room"
          }
        ]
      },
      {
        "id": "flat04-2",
        "name": "Living Passage",
        "image": "assets/plan/1bhk/1BHK_Flat No 04_Living room_Passage.jpg",
        "yaw": 0,
        "links": [
          {
            "to": 6,
            "yaw": 24.834,
            "pitch": -9.02,
            "label": "Common Bathroom"
          },
          {
            "to": 3,
            "yaw": -18.368,
            "pitch": -15.052,
            "label": "Kitchen"
          },
          {
            "to": 4,
            "yaw": -1.605,
            "pitch": -4.929,
            "label": "Bedroom"
          }
        ]
      },
      {
        "id": "flat04-3",
        "name": "Kitchen",
        "image": "assets/plan/1bhk/1BHK_Flat No 04_Kitchen.jpg",
        "yaw": 0,
        "links": [
          {
            "to": 6,
            "yaw": -149.102,
            "pitch": -6.36,
            "label": "Common Bathroom"
          },
          {
            "to": 4,
            "yaw": 150.008,
            "pitch": -4.358,
            "label": "Bedroom"
          },
          {
            "to": 2,
            "yaw": -136.673,
            "pitch": -21.583,
            "label": "Living Passage"
          }
        ]
      },
      {
        "id": "flat04-4",
        "name": "Bedroom",
        "image": "assets/plan/1bhk/1BHK_Flat No 04_M_Bedroom.jpg",
        "yaw": 0,
        "links": [
          {
            "to": 5,
            "yaw": -179.274,
            "pitch": 10.073,
            "label": "Bedroom Bathroom"
          },
          {
            "to": 2,
            "yaw": -91.313,
            "pitch": 2.356,
            "label": "Living Passage"
          }
        ]
      },
      {
        "id": "flat04-5",
        "name": "Bedroom Bathroom",
        "image": "assets/plan/1bhk/1BHK_Flat No 04_M_Toilet.jpg",
        "yaw": 0,
        "links": [
          {
            "to": 4,
            "yaw": 91.615,
            "pitch": 0.293,
            "label": "Bedroom"
          }
        ]
      },
      {
        "id": "flat04-6",
        "name": "Common Bathroom",
        "image": "assets/plan/1bhk/1BHK_Flat No 04_Toilet.jpg",
        "yaw": 0,
        "links": [
          {
            "to": 2,
            "yaw": 173.564,
            "pitch": 6.537,
            "label": "Living Passage"
          }
        ]
      }
    ]
  },
  {
    "id": "flat05",
    "title": "2BHK / Flat 05",
    "floorId": "24",
    "flatRect": {
      "x": [
        -27,
        -13
      ],
      "z": [
        -3,
        11
      ]
    },
    "rooms": [
      {
        "id": "flat05-0",
        "name": "Living Room",
        "image": "assets/plan/2bhk/Flat No 05_Living room passage.jpg",
        "yaw": 0,
        "links": [
          {
            "to": 1,
            "yaw": 80.409,
            "pitch": -3.228,
            "label": "Balcony"
          },
          {
            "to": 2,
            "yaw": 12.549,
            "pitch": -6.24,
            "label": "Living Passage"
          },
          {
            "to": 4,
            "yaw": 137.713,
            "pitch": -7.258,
            "label": "Master Bedroom"
          }
        ]
      },
      {
        "id": "flat05-1",
        "name": "Balcony",
        "image": "assets/plan/2bhk/Flat No 05_Living Room Balcony_360.jpg",
        "yaw": 0,
        "links": [
          {
            "to": 0,
            "yaw": 62.709,
            "pitch": -4.881,
            "label": "Living Room"
          }
        ]
      },
      {
        "id": "flat05-2",
        "name": "Living Passage",
        "image": "assets/plan/2bhk/Flat No 05_Living room.jpg",
        "yaw": 0,
        "links": [
          {
            "to": 3,
            "yaw": -157.484,
            "pitch": -14.314,
            "label": "Kitchen"
          },
          {
            "to": 7,
            "yaw": 163.625,
            "pitch": -7.233,
            "label": "Common Bathroom"
          },
          {
            "to": 6,
            "yaw": -180,
            "pitch": -5.539,
            "label": "Bedroom"
          },
          {
            "to": 4,
            "yaw": -0.039,
            "pitch": -5.719,
            "label": "Master Bedroom"
          },
          {
            "to": 1,
            "yaw": -68.11,
            "pitch": -5.846,
            "label": "Balcony"
          },
          {
            "to": 0,
            "yaw": 41.629,
            "pitch": -14.539,
            "label": "Living Room"
          }
        ]
      },
      {
        "id": "flat05-3",
        "name": "Kitchen",
        "image": "assets/plan/2bhk/Flat No 05_Kitchen.jpg",
        "yaw": 0,
        "links": [
          {
            "to": 2,
            "yaw": 154.236,
            "pitch": -26.17,
            "label": "Living Passage"
          },
          {
            "to": 7,
            "yaw": 178.379,
            "pitch": -0.823,
            "label": "Common Bathroom"
          },
          {
            "to": 6,
            "yaw": -152.669,
            "pitch": -3.24,
            "label": "Bedroom"
          }
        ]
      },
      {
        "id": "flat05-4",
        "name": "Master Bedroom",
        "image": "assets/plan/2bhk/Flat No 05_M_Bedroom_360.jpg",
        "yaw": 0,
        "links": [
          {
            "to": 5,
            "yaw": 159.978,
            "pitch": -5.582,
            "label": "Master Bathroom"
          },
          {
            "to": 2,
            "yaw": -115.285,
            "pitch": 2.158,
            "label": "Living Passage"
          }
        ]
      },
      {
        "id": "flat05-5",
        "name": "Master Bathroom",
        "image": "assets/plan/2bhk/Flat No 05_M_Toilet_360.jpg",
        "yaw": 0,
        "links": [
          {
            "to": 4,
            "yaw": 79.45,
            "pitch": 6.491,
            "label": "Master Bedroom"
          }
        ]
      },
      {
        "id": "flat05-6",
        "name": "Bedroom",
        "image": "assets/plan/2bhk/Flat No 05_Bedroom_360.jpg",
        "yaw": 0,
        "links": [
          {
            "to": 2,
            "yaw": 111.341,
            "pitch": -4.081,
            "label": "Living Passage"
          }
        ]
      },
      {
        "id": "flat05-7",
        "name": "Common Bathroom",
        "image": "assets/plan/2bhk/Flat No 05_Toilet_360.jpg",
        "yaw": 0,
        "links": [
          {
            "to": 2,
            "yaw": -178.278,
            "pitch": 10.715,
            "label": "Living Passage"
          }
        ]
      }
    ]
  },
  {
    id: 'flat01',
    title: '1BHK / Flat 01',
    floorId: '24',
    flatRect: { x: [-12, 1], z: [-4.7, 4] },
    rooms: [
      ['Living Room', 'Living room'],
      ['Living Passage', 'Living room passage'],
      ['Kitchen', 'Kitchen'],
      ['Master Bathroom', 'M_Toilet'],
      ['Common Bathroom', 'Toilet'],
    ].map(([name, file], index) => ({
      id: 'flat01-' + index,
      name,
      image: 'assets/plan/Flatno1bhk/1BHK_Flat No 01_' + file + '.jpg',
      yaw: 0,
      links: [],
    })),
  },
  {
    id: 'flat05-3bhk',
    flatNo: '05',
    title: '3BHK / Flat 05',
    floorId: '24',
    flatRect: { x: [-27, -13], z: [-3, 11] },
    // The available Flat 05 drawing is for the 2BHK only.
    rooms: [
      ['Living Room', 'Living Room_360 Cam', 78, [[1, -15, -20], [3, 141, -9]]],
      ['Living Passage', 'Living Room_passage_360 Cam_01', -69, [[0, -65, -22], [2, -161, -12], [4, 82, -10], [5, 174, -10]]],
      ['Kitchen', 'Kitchen_360 Cam', 0, [[1, 158, -16]]],
      ['Master Bedroom 1', 'M_Bedroom_01_360 Cam', -20, [[0, 157, -12]]],
      ['Master Bedroom 2', 'M_Bedroom_02_360 Cam', 15, [[1, -97, -12]]],
      ["Kid's Bedroom", 'Kids Bedroom_360 Cam', 18, [[1, 179, -12]]],
    ].map(([name, file, yaw, links], index, scenes) => ({
      id: 'flat05-3bhk-' + index,
      name,
      image: 'assets/plan/3bhk/3BHK_Flat No 05_' + file + '.jpg',
      yaw,
      links: links.map(([to, yaw, pitch]) => ({ to, yaw, pitch, label: scenes[to][0] })),
    })),
  },
].map(flat => {
  const definition = APARTMENT_MAPS[flat.id];
  return {
    ...flat,
    map: definition && { ...definition, image: import.meta.env.BASE_URL + definition.image },
    rooms: flat.rooms.map((room, index) => {
      const image = import.meta.env.BASE_URL + room.image;
      if (!definition) return { ...room, image };
      const target = definition.headingTargets[index];
      const anchor = room.links.find(link => link.to === target);
      return {
        ...room, image,
        cameraPosition: floorMapPosition(definition.points[index], definition.crop),
        radarHeadingOffset: anchor ? floorMapHeadingOffset(definition.points[index], definition.points[target], anchor.yaw) : 0,
      };
    }),
  };
});
