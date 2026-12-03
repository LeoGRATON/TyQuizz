// Projection équirectangulaire, métropole et Corse, dans un viewBox 320 × 300.
export function project(lat:number,lng:number){return {x:(lng+5.5)*20,y:(51.6-lat)*29}}
export function unproject(x:number,y:number){return {lat:51.6-y/29,lng:x/20-5.5}}