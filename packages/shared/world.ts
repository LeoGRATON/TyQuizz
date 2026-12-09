export const WORLD_WIDTH=960;
export const WORLD_HEIGHT=500;
export function worldPoint(lat:number,lng:number){
 return {x:(lng+180)/360*WORLD_WIDTH,y:(85-lat)/145*WORLD_HEIGHT};
}
