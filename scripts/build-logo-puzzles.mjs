import {mkdirSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import * as icons from 'simple-icons';
import {svgPathBbox} from 'svg-path-bbox';

// Banque du jeu « Logo incomplet ».
// Les formes viennent de Simple Icons (CC0, ~3 500 logos) : chaque énigme masque une bande du tracé
// d'origine, sans redessiner le logo. Pour ajouter une marque : une ligne ici, puis `npm run logos:build`.
// Format : slug Simple Icons | réponse | variantes acceptées (séparées par ;) | difficulté 1-3
const BRANDS=`
nike|Nike||1
adidas|Adidas||1
puma|Puma||1
mcdonalds|McDonald's|McDonalds;Mcdo;MacDo|1
burgerking|Burger King||1
kfc|KFC||1
starbucks|Starbucks||1
cocacola|Coca-Cola|Coca;Coca Cola|1
redbull|Red Bull||1
apple|Apple||1
samsung|Samsung||1
google|Google||1
android|Android||1
playstation|PlayStation|Play Station;PS|1
youtube|YouTube||1
netflix|Netflix||1
spotify|Spotify||1
facebook|Facebook||1
instagram|Instagram|Insta|1
whatsapp|WhatsApp||1
snapchat|Snapchat|Snap|1
tiktok|TikTok||1
x|X|Twitter|1
paypal|PayPal||1
visa|Visa||1
mastercard|Mastercard||1
ikea|IKEA||1
carrefour|Carrefour||1
renault|Renault||1
peugeot|Peugeot||1
citroen|Citroën||1
volkswagen|Volkswagen|VW|1
bmw|BMW||1
audi|Audi||1
toyota|Toyota||1
ferrari|Ferrari||1
tesla|Tesla||1
airfrance|Air France||1
sncf|SNCF||1
orange|Orange||1
uber|Uber||1
airbnb|Airbnb||1
gmail|Gmail||1
googlemaps|Google Maps||1
googlechrome|Google Chrome|Chrome|1
firefox|Firefox|Mozilla Firefox;Mozilla|1
wikipedia|Wikipédia||1
nba|NBA||1
nasa|NASA||1
reebok|Reebok||2
newbalance|New Balance||2
underarmour|Under Armour||2
thenorthface|The North Face|North Face|2
fila|Fila||2
sony|Sony||2
sega|Sega||2
ubisoft|Ubisoft||2
epicgames|Epic Games||2
steam|Steam||2
twitch|Twitch||2
discord|Discord||2
deezer|Deezer||2
pinterest|Pinterest||2
reddit|Reddit||2
telegram|Telegram||2
messenger|Messenger|Facebook Messenger|2
zoom|Zoom||2
ebay|eBay||2
aliexpress|AliExpress||2
americanexpress|American Express|Amex|2
tripadvisor|Tripadvisor||2
auchan|Auchan||2
edotleclerc|E.Leclerc|Leclerc|2
intermarche|Intermarché||2
fnac|Fnac||2
darty|Darty||2
boulanger|Boulanger||2
porsche|Porsche||2
lamborghini|Lamborghini||2
ford|Ford||2
fiat|Fiat||2
honda|Honda||2
hyundai|Hyundai||2
kia|Kia||2
nissan|Nissan||2
mazda|Mazda||2
volvo|Volvo||2
suzuki|Suzuki||2
jeep|Jeep||2
mini|Mini||2
opel|Opel||2
chevrolet|Chevrolet||2
mitsubishi|Mitsubishi||2
subaru|Subaru||2
skoda|Škoda||2
seat|Seat||2
dacia|Dacia||2
bugatti|Bugatti||2
maserati|Maserati||2
mclaren|McLaren||2
astonmartin|Aston Martin||2
rollsroyce|Rolls-Royce|Rolls Royce|2
ducati|Ducati||2
vespa|Vespa||2
shell|Shell||2
easyjet|easyJet||2
ryanair|Ryanair||2
lufthansa|Lufthansa||2
emirates|Emirates||2
vodafone|Vodafone||2
hp|HP|Hewlett-Packard|2
dell|Dell||2
lenovo|Lenovo||2
asus|Asus||2
acer|Acer||2
intel|Intel||2
amd|AMD||2
nvidia|Nvidia||2
lg|LG||2
huawei|Huawei||2
xiaomi|Xiaomi||2
nokia|Nokia||2
motorola|Motorola||2
safari|Safari||2
applemusic|Apple Music||2
shazam|Shazam||2
tinder|Tinder||2
duolingo|Duolingo||2
waze|Waze||2
dropbox|Dropbox||2
ups|UPS||2
dhl|DHL||2
fedex|FedEx||2
hermes|Hermès||2
dior|Dior||2
zara|Zara||2
handm|H&M|HM;H et M|2
uniqlo|Uniqlo||2
monster|Monster Energy|Monster|2
spacex|SpaceX||2
airbus|Airbus||2
boeing|Boeing||2
leagueoflegends|League of Legends|LoL|2
fortnite|Fortnite||2
bookingdotcom|Booking.com|Booking|2
ubereats|Uber Eats||2
deliveroo|Deliveroo||2
vinted|Vinted||2
hbo|HBO||2
premierleague|Premier League||2
rockstargames|Rockstar Games|Rockstar|2
activision|Activision||3
konami|Konami||3
squareenix|Square Enix||3
valve|Valve||3
riotgames|Riot Games|Riot|3
blackberry|BlackBerry||3
oneplus|OnePlus||3
opera|Opera||3
dji|DJI||3
kaspersky|Kaspersky||3
avast|Avast||3
mcafee|McAfee||3
norton|Norton||3
nikon|Nikon||3
soundcloud|SoundCloud||3
strava|Strava||3
garmin|Garmin||3
fitbit|Fitbit||3
signal|Signal||3
viber|Viber||3
duckduckgo|DuckDuckGo||3
ktm|KTM||3
cadillac|Cadillac||3
bentley|Bentley||3
smart|Smart||3
paramountplus|Paramount+|Paramount Plus;Paramount|3
`.trim().split('\n').map(line=>{const [slug,answer,aliases,difficulty]=line.split('|');return {slug,answer,aliases:aliases?aliases.split(';'):[],difficulty:Number(difficulty)}});

// Masques réglés à la main (repère 24×24) quand le masque automatique ne convient pas.
const GAPS={nike:{x:9,y:7,width:5,height:10},mcdonalds:{x:13,y:0,width:8,height:9},cocacola:{x:8,y:7,width:5,height:11},
 ubereats:{x:9,y:0,width:7,height:24},lufthansa:{x:13,y:0,width:11,height:24},snapchat:{x:9,y:0,width:6,height:24}};

const bySlug=new Map(Object.values(icons).filter(icon=>icon&&typeof icon==='object'&&'slug' in icon).map(icon=>[icon.slug,icon]));
// Petit générateur déterministe : la même marque garde toujours le même masque.
const seeded=slug=>{let h=2166136261;for(const c of slug)h=Math.imul(h^c.charCodeAt(0),16777619);return ()=>((h=Math.imul(h^(h>>>15),2246822507)>>>0)%1000)/1000};
const r1=n=>Math.round(n*10)/10;

/** Bande cachée au milieu du logo : verticale sur un logo large (mot), sinon verticale ou horizontale. */
function autoGap(slug,path){
 const [x0,y0,x1,y1]=svgPathBbox(path),w=x1-x0,h=y1-y0,rand=seeded(slug);
 const vertical=w/h>1.6||rand()<.5;
 if(vertical){const width=w*(w/h>1.6?.22:.3),x=x0+w*(.3+rand()*.25);return {x:r1(x),y:0,width:r1(width),height:24}}
 const height=h*.3,y=y0+h*(.3+rand()*.25);return {x:0,y:r1(y),width:24,height:r1(height)};
}
/** Couleur de la marque, foncée si elle est trop claire pour le fond blanc. */
function ink(hex){
 const [r,g,b]=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255);
 return 0.2126*r+0.7152*g+0.0722*b>0.75?'#111b32':'#'+hex;
}

mkdirSync('public/games/logos',{recursive:true});
for(const file of readdirSync('public/games/logos'))rmSync('public/games/logos/'+file);
const questions=BRANDS.map(({slug,answer,aliases,difficulty})=>{
 const icon=bySlug.get(slug);if(!icon)throw Error(`Logo absent de Simple Icons : ${slug}`);
 const gap=GAPS[slug]??autoGap(slug,icon.path);
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 28 28" role="img" aria-label="Logo incomplet">
  <clipPath id="visible"><path clip-rule="evenodd" d="M-2-2h28v28h-28z M${gap.x} ${gap.y}h${gap.width}v${gap.height}h-${gap.width}z"/></clipPath>
  <path d="${icon.path}" fill="${ink(icon.hex)}" clip-path="url(#visible)"/>
</svg>\n`;
 writeFileSync(`public/games/logos/${slug}.svg`,svg);
 return {id:'logo-'+slug,game:'logo',theme:'marques',difficulty,question:'Quelle marque se cache derrière ce logo incomplet ?',answer,...(aliases.length?{aliases}:{}),imageUrl:`/games/logos/${slug}.svg`};
});
writeFileSync('logo.json','[\n'+questions.map(q=>' '+JSON.stringify(q)).join(',\n')+'\n]\n');
console.log(`${questions.length} logos générés.`);
