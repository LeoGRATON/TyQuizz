import {readFileSync,writeFileSync} from 'node:fs';

// Recompose les SVG déjà présents sans dépendre d'un nouveau téléchargement d'icônes.
const pictograms=new Set(`nike adidas puma mcdonalds starbucks redbull apple android playstation youtube netflix spotify facebook instagram whatsapp snapchat tiktok x paypal mastercard carrefour renault peugeot citroen volkswagen bmw audi toyota ferrari tesla airbnb gmail googlemaps googlechrome firefox wikipedia reebok underarmour steam twitch discord deezer pinterest reddit telegram messenger tripadvisor porsche lamborghini ford fiat honda hyundai kia nissan mazda volvo suzuki jeep mini opel chevrolet mitsubishi subaru skoda seat dacia bugatti maserati mclaren astonmartin ducati vespa shell hp intel amd nvidia safari applemusic shazam tinder duolingo waze dropbox ups dhl fedex hermes monster spacex airbus nikon soundcloud strava garmin fitbit signal duckduckgo ktm cadillac bentley`.split(' '));
const wordmarks=new Set(`x bmw porsche bugatti astonmartin ferrari lamborghini vespa dhl ups hp intel amd airbus spacex garmin fitbit hermes nikon ford fiat kia nissan volvo jeep mini mclaren ducati fedex`.split(' '));
const original=JSON.parse(readFileSync('logo.json','utf8'));
const questions=original.filter(q=>pictograms.has(q.id.slice(5))&&!wordmarks.has(q.id.slice(5))).map(q=>({...q,question:'À quelle marque appartient ce logo ?'}));
for(const q of questions){
 const path='public'+q.imageUrl;
 const svg=readFileSync(path,'utf8').replace('Logo incomplet','Logo à identifier').replace(/\s*<clipPath[\s\S]*?<\/clipPath>/,'').replace(/ clip-path="url\(#visible\)"/g,'');
 writeFileSync(path,svg);
}
writeFileSync('logo.json','[\n'+questions.map(q=>' '+JSON.stringify(q)).join(',\n')+'\n]\n');
console.log(`${questions.length} logos sans masque.`);
