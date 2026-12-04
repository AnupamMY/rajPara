export const windowFloors = [
 {id:'parking',file:'3RD PARKING FLOOR',label:'3rd parking floor'},
 {id:'amenity',file:'8TH STILT AMENITY FLOOR',label:'8th stilt amenity floor'},
 ...[['11','11TH'],['16','16TH'],['20','20TH'],['24','24TH'],['28','28TH'],['32','32ND']].map(([id,file])=>({id,file:file+' FLOOR',label:id+(id==='32'?'nd':'th')+' floor'})),
 {id:'terrace',file:'TERRACE FLOOR',label:'Terrace'}
]
export const windowTimes = [{id:'Day',label:'Day'},{id:'Eve',label:'Evening'},{id:'Night',label:'Night'}]
export function windowAsset(floor,time){return import.meta.env.BASE_URL+'assets/360View/'+encodeURIComponent(floor.file+'_'+time+'.webp')}
export const planGroups = [{id:'typical',label:'Typical plans'},{id:'unit',label:'Unit plans'}]
export const plans = [
 {id:'ground',group:'typical',title:'Ground floor plan',file:'typicalPlan/groundFloorPlan.png'},
 {id:'first',group:'typical',title:'1st floor plan',file:'typicalPlan/1st Floor Plan.png'},
 {id:'second',group:'typical',title:'2nd floor plan',file:'typicalPlan/2nd Floor Plan.png'},
 {id:'typical',group:'typical',title:'Typical floor plan',file:'typicalPlan/typicalFloorPlan_01.png'},
 {id:'amenity',group:'typical',title:'Amenity floor plan',file:'typicalPlan/amenityFloorPlan.png'},
 {id:'refuge',group:'typical',title:'Refuge floor plan',file:'typicalPlan/refugeFloorPlan.png'},
 ...['03','04','05','08'].map(unit=>({id:'unit-'+unit,group:'unit',title:'Unit '+unit,file:'unitPlan/format plan_Unit '+unit+'.png'}))
].map(plan=>({...plan,image:import.meta.env.BASE_URL+'assets/plan/floor/'+plan.file.split('/').map(encodeURIComponent).join('/')}))
