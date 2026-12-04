export const BRAND = { name:'rajPara', logo:'/assets/logo.png', storageKey:'rajpara-tour-entered' }
export const TOUR_MENU = [
 {to:'/',label:'Home',title:'The architecture',description:'Explore the building from every angle',path:'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z'},
 {to:'/location',label:'Location',title:'The neighbourhood',description:'Discover nearby connections',path:'M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z'},
 {to:'/amenities',label:'Amenities',title:'Shared experiences',description:'Explore the amenity collection',path:'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z'},
 {to:'/plan',label:'Plans',title:'Your space',description:'Typical, amenity, refuge and unit plans',path:'M3 3h18v18H3zm2 2v6h5V5zm7 0v6h7V5zM5 13v6h5v-6zm7 0v6h7v-6z',filters:[['Typical plans','/plan?type=typical'],['Unit plans','/plan?type=unit']]},
 {to:'/window-view',label:'Window View',title:'Your window outlook',description:'Explore directions from the typical floor plan.',path:'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'},
 {to:'/360-view',label:'360 View',title:'The outlook',description:'Choose a floor. Discover it by day or night.',path:'M3 3h18v18H3zm2 2v6h6V5zm8 0v6h6V5zM5 13v6h6v-6zm8 0v6h6v-6z',filters:[['Day','/360-view?time=Day'],['Evening','/360-view?time=Eve'],['Night','/360-view?time=Night']]}
]
