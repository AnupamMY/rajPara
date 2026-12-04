// Window-view floors on the front render (public/assets/360View/eyeLevelFront-display.jpg, 2576 x 1303 px).
// Each floor is a box in image pixels: [x, y, width, height]. Keys match windowFloors ids in data/views.js.
export const WINDOW_BUILDING = {
  image: import.meta.env.BASE_URL + 'assets/360View/eyeLevelFront.jpg',
  width: 2576,
  height: 1303,
  floors: {
    'parking': [1097, 1068, 430, 25],
    'amenity': [1103, 933, 370, 30],
    '11': [1103, 862.6, 370, 23.1],
    '16': [1103, 746.9, 370, 23.1],
    '20': [1103, 654.4, 370, 23.1],
    '24': [1103, 561.9, 370, 23.1],
    '28': [1103, 469.3, 370, 23.1],
    '32': [1103, 376.8, 370, 23.1],
    'terrace': [1103, 147, 370, 91],
  },
}
