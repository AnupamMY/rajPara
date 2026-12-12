// Estimated panorama capture positions on the supplied typical-floor drawing.
// Crops and points use source-image pixels; headingTargets align each panorama
// to a known doorway from the owner's pointer data. Adjust these for fine calibration.
export const APARTMENT_MAPS = {
  flat01: {
    image: 'assets/plan/floor/typicalPlan/typicalFloorPlan_01.png',
    width: 3000,
    height: 2121,
    crop: [1820, 350, 500, 430],
    points: [
      [2228, 555],
      [2060, 590],
      [2055, 490],
      [1935, 662],
      [2077, 662],
    ],
    headingTargets: [],
  },
  "flat04": {
    "image": "assets/plan/floor/typicalPlan/typicalFloorPlan_01.png",
    "width": 3000,
    "height": 2121,
    "crop": [
      1820,
      870,
      510,
      500
    ],
    "points": [
      [
        2227.5,
        1072.5
      ],
      [
        2263.50008,
        1282.5
      ],
      [
        2112.5,
        1075
      ],
      [
        2070,
        1132.5
      ],
      [
        2003.50004,
        1082.5
      ],
      [
        1970.40002,
        1022.5
      ],
      [
        2103.70025,
        1022.5
      ]
    ],
    "headingTargets": [
      1,
      0,
      3,
      2,
      2,
      4,
      2
    ]
  },
  "flat05": {
    "image": "assets/plan/floor/typicalPlan/typicalFloorPlan_01.png",
    "width": 3000,
    "height": 2121,
    "crop": [
      1130,
      870,
      720,
      500
    ],
    "points": [
      [
        1382.69984,
        1020
      ],
      [
        1460.99984,
        1307.5
      ],
      [
        1526.20016,
        1082.5
      ],
      [
        1605,
        1117.5
      ],
      [
        1300.1,
        1132.5
      ],
      [
        1290,
        1007.5
      ],
      [
        1707.39968,
        1115
      ],
      [
        1627.7,
        1012.5
      ]
    ],
    "headingTargets": [
      1,
      0,
      3,
      2,
      5,
      4,
      2,
      2
    ]
  }
};
