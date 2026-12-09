import {readFileSync,writeFileSync} from 'node:fs';

// Natural Earth, domaine public : https://github.com/nvkelso/natural-earth-vector
// Nom dans le jeu de données | réponse française | autres réponses | difficulté.
const CAPITALS=`
Paris|Paris||1
London|Londres|London|1
Berlin|Berlin||1
Madrid|Madrid||1
Rome|Rome||1
Amsterdam|Amsterdam||1
Brussels|Bruxelles|Brussels|1
Vienna|Vienne|Vienna|2
Prague|Prague||1
Warsaw|Varsovie|Warsaw|2
Budapest|Budapest||1
Lisbon|Lisbonne|Lisbon|2
København|Copenhague|Copenhagen;København|2
Oslo|Oslo||1
Stockholm|Stockholm||1
Helsinki|Helsinki||2
Dublin|Dublin||1
Athens|Athènes|Athens|1
Bucharest|Bucarest|Bucharest|2
Belgrade|Belgrade||2
Sofia|Sofia||2
Tallinn|Tallinn||3
Riga|Riga||2
Vilnius|Vilnius||3
Kyiv|Kyiv|Kiev|2
Bern|Berne|Bern|2
Ottawa|Ottawa||1
Washington,  D.C.|Washington|Washington DC;Washington D.C.|1
Mexico City|Mexico|Mexico City;Ciudad de México|1
Havana|La Havane|Havana|2
Panama City|Panama|Panama City|2
San José|San José||2
Managua|Managua||3
Guatemala City|Guatemala|Guatemala City|2
Santo Domingo|Saint-Domingue|Santo Domingo|2
Bogota|Bogotá|Bogota|2
Quito|Quito||2
Lima|Lima||1
Santiago|Santiago||1
Buenos Aires|Buenos Aires||1
Brasília|Brasília|Brasilia|1
Montevideo|Montevideo||2
Asunción|Asunción|Asuncion|3
Caracas|Caracas||2
Tokyo|Tokyo||1
Seoul|Séoul|Seoul|1
Beijing|Pékin|Beijing;Beïjing|1
New Delhi|New Delhi|Nouvelle Delhi|1
Bangkok|Bangkok||1
Hanoi|Hanoï|Hanoi|2
Jakarta|Jakarta||1
Manila|Manille|Manila|2
Singapore|Singapour|Singapore|1
Kuala Lumpur|Kuala Lumpur||2
Kathmandu|Katmandou|Kathmandu|3
Islamabad|Islamabad||2
Baghdad|Bagdad|Baghdad|2
Tehran|Téhéran|Tehran|2
Riyadh|Riyad|Riyadh|2
Abu Dhabi|Abou Dabi|Abu Dhabi;Abou Dhabi|2
Ankara|Ankara||1
Baku|Bakou|Baku|3
Tbilisi|Tbilissi|Tbilisi|3
Ulaanbaatar|Oulan-Bator|Ulaanbaatar;Oulan-Bator|3
Pyongyang|Pyongyang||3
Cairo|Le Caire|Cairo;Caire|1
Rabat|Rabat||1
Algiers|Alger|Algiers|1
Tunis|Tunis||1
Tripoli|Tripoli||2
Dakar|Dakar||1
Bamako|Bamako||2
Abuja|Abuja||2
Accra|Accra||2
Nairobi|Nairobi||1
Addis Ababa|Addis-Abeba|Addis Ababa|2
Kinshasa|Kinshasa||2
Brazzaville|Brazzaville||3
Maputo|Maputo||3
Antananarivo|Antananarivo||3
Pretoria|Pretoria||2
Lusaka|Lusaka||3
Harare|Harare||3
Kigali|Kigali||2
Canberra|Canberra||1
Wellington|Wellington||2
`.trim().split('\n').map(line=>{const [source,answer,aliases,difficulty]=line.split('|');return {source,answer,aliases:aliases?aliases.split(';'):[],difficulty:Number(difficulty)}});

const places=JSON.parse(readFileSync('data/natural-earth/world-places.geojson','utf8')).features;
const countries=JSON.parse(readFileSync('data/natural-earth/world-countries.geojson','utf8')).features;
const byName=new Map(places.filter(place=>place.properties.adm0cap===1).map(place=>[place.properties.name,place]));
const regionNames=new Intl.DisplayNames(['fr'],{type:'region'});
const slug=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const questions=CAPITALS.map(({source,answer,aliases,difficulty})=>{
 const place=byName.get(source);if(!place)throw Error(`Capitale absente : ${source}`);
 const {latitude:lat,longitude:lng,iso_a2:countryCode}=place.properties;
 return {id:'world-capital-'+slug(source),game:'worldCapital',difficulty,answer,aliases:[...new Set([source,...aliases].filter(name=>name!==answer))],country:regionNames.of(countryCode),lat,lng};
});

const W=960,H=500,top=85,bottom=-60;
const point=([lng,lat])=>[Math.round((lng+180)/360*W*10)/10,Math.round((top-lat)/(top-bottom)*H*10)/10];
const rings=geometry=>geometry.type==='Polygon'?geometry.coordinates:geometry.coordinates.flat();
const paths=countries.flatMap(feature=>rings(feature.geometry).map(ring=>'M'+ring.map(coord=>point(coord).join(' ')).join('L')+'Z'));
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Carte du monde">
<rect width="${W}" height="${H}" fill="#194969"/>
<g fill="none" stroke="#ffffff" stroke-opacity=".11" stroke-width=".8">${[-120,-60,0,60,120].map(lng=>`<path d="M${point([lng,top])[0]} 0V${H}"/>`).join('')}${[-30,0,30,60].map(lat=>`<path d="M0 ${point([0,lat])[1]}H${W}"/>`).join('')}</g>
<path d="${paths.join('')}" fill="#d5c8a9" fill-rule="evenodd" stroke="#f5ebd5" stroke-width=".6" stroke-linejoin="round"/>
</svg>\n`;
writeFileSync('public/games/world.svg',svg);
writeFileSync('worldCapital.json','[\n'+questions.map(q=>' '+JSON.stringify(q)).join(',\n')+'\n]\n');
console.log(`${questions.length} capitales et carte du monde générées.`);
