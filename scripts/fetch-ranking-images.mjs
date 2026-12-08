import {readFileSync,writeFileSync} from 'node:fs';
import sharp from 'sharp';
import * as icons from 'simple-icons';
import {WIKI_PAUSE,download,sleep,slug,wikiImage} from './wiki-images.mjs';

// Complète les images du jeu Classement (public/games/ranking).
// Usage : node scripts/fetch-ranking-images.mjs            → seulement les éléments sans image
//         node scripts/fetch-ranking-images.mjs "Seine" …  → force ces éléments (après correction d'une source)
// Sources : image principale d'un article Wikipédia (`wiki`, `en:` ou `fr:`), drapeau de flag-icons (`flag`),
// logo Simple Icons (`icon`), ou adresse directe d'une image (`url`) pour corriger une image ratée.
const SOURCES={
 'Manchester United':{wiki:'en:Manchester United F.C.'},'Arsenal':{wiki:'en:Arsenal F.C.'},'Liverpool':{wiki:'en:Liverpool F.C.'},
 'Juventus':{wiki:'en:Juventus FC'},'Real Madrid':{wiki:'en:Real Madrid CF'},'Tottenham':{wiki:'en:Tottenham Hotspur F.C.'},
 'Celtic Glasgow':{wiki:'en:Celtic F.C.'},'FC Barcelone':{wiki:'en:FC Barcelona'},'Benfica Lisbonne':{wiki:'en:S.L. Benfica'},
 'Inter Milan':{wiki:'en:Inter Milan'},'Girondins de Bordeaux':{wiki:'en:FC Girondins de Bordeaux'},
 'Olympique de Marseille':{wiki:'en:Olympique de Marseille'},'Stade Rennais':{wiki:'en:Stade Rennais FC'},'RC Lens':{wiki:'en:RC Lens'},
 'AS Monaco':{wiki:'en:AS Monaco FC'},'OGC Nice':{wiki:'en:OGC Nice'},'SCO Angers':{wiki:'en:Angers SCO'},
 'Stade de Reims':{wiki:'en:Stade de Reims'},'FC Nantes':{wiki:'en:FC Nantes'},'Olympique lyonnais':{wiki:'en:Olympique Lyonnais'},
 'Bayern Munich':{wiki:'en:FC Bayern Munich'},'Atlético Madrid':{wiki:'en:Atlético Madrid'},'Chelsea':{wiki:'en:Chelsea F.C.'},
 'Borussia Dortmund':{wiki:'en:Borussia Dortmund'},'PSV Eindhoven':{wiki:'en:PSV Eindhoven'},'Manchester City':{wiki:'en:Manchester City F.C.'},
 'AC Milan':{wiki:'en:AC Milan'},'Boca Juniors':{wiki:'en:Boca Juniors'},'LOSC Lille':{wiki:'en:Lille OSC'},
 'Paris Saint-Germain':{wiki:'en:Paris Saint-Germain F.C.'},
 'Uruguay':{flag:'uy'},'Italie':{flag:'it'},'Allemagne':{flag:'de'},'Brésil':{flag:'br'},'Angleterre':{flag:'gb-eng'},
 'Los Angeles':{wiki:'en:Los Angeles'},
 'Pong':{wiki:'en:Pong'},'Pac-Man':{wiki:'en:Pac-Man'},'Super Mario Bros.':{wiki:'en:Super Mario Bros.'},
 'Sonic the Hedgehog':{wiki:'en:Sonic the Hedgehog (1991 video game)'},'Pokémon Rouge et Vert':{wiki:'en:Pokémon Red and Blue'},
 'Space Invaders':{wiki:'en:Space Invaders'},'Donkey Kong':{wiki:'en:Donkey Kong (1981 video game)'},
 'Final Fantasy':{wiki:'en:Final Fantasy (video game)'},'Tetris':{wiki:'en:Tetris'},
 "Assassin's Creed":{wiki:"en:Assassin's Creed (video game)"},'Super Mario Kart':{wiki:'en:Super Mario Kart'},
 'PlayStation':{wiki:'en:PlayStation (console)'},'PlayStation 2':{wiki:'en:PlayStation 2'},'Nintendo Switch':{wiki:'en:Nintendo Switch'},
 'Mega Drive':{wiki:'fr:Mega Drive'},
 'Imprimerie de Gutenberg':{wiki:'en:Johannes Gutenberg'},'Premier vol en montgolfière':{url:'https://commons.wikimedia.org/wiki/Special:FilePath/Experience_aerostatique_faite_Versailles_le_19_sept._1783_LCCN2002736265.tiff?width=800'},
 'Invention du téléphone':{url:'https://commons.wikimedia.org/wiki/Special:FilePath/Old_wooden_rotary_wall-mounted_phone.jpg?width=800'},'Premier vol en avion des frères Wright':{wiki:'en:Wright Flyer'},
 'Colisée':{wiki:'en:Colosseum'},'Tour Eiffel':{url:'https://commons.wikimedia.org/wiki/Special:FilePath/Tour_Eiffel_Wikimedia_Commons.jpg?width=800'},
 'Jules César':{wiki:'en:Julius Caesar'},"Jeanne d'Arc":{wiki:'en:Joan of Arc'},'Napoléon Bonaparte':{wiki:'en:Napoleon'},
 'Mai 68':{wiki:'en:May 68'},'Walkman':{wiki:'en:Walkman'},'YouTube':{icon:'youtube'},'iPhone':{wiki:'en:iPhone (1st generation)'},
 'Twitter':{icon:'x'},'TikTok':{icon:'tiktok'},
 'Thriller – Michael Jackson':{wiki:'en:Thriller (album)'},'Nevermind – Nirvana':{wiki:'en:Nevermind'},
 'Back to Black – Amy Winehouse':{wiki:'en:Back to Black'},'Racine carrée – Stromae':{wiki:'en:Racine carrée'},
 'Terre':{wiki:'en:Earth'},'Ours polaire':{wiki:'en:Polar bear'},
 'Dordogne':{wiki:'fr:Dordogne (rivière)'},'Garonne':{wiki:'fr:Garonne'},'Seine':{wiki:'fr:Seine'},'Rhône':{wiki:'fr:Rhône (fleuve)'},
 'Loire':{wiki:'fr:Loire (fleuve)'},
};

function iconSvg(name){
 const icon=Object.values(icons).find(i=>typeof i==='object'&&i.slug===name);
 if(!icon)throw Error(`logo absent : ${name}`);
 return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 32 32" width="800" height="800"><path d="${icon.path}" fill="#${icon.hex}"/></svg>`);
}
async function source(spec){
 if(spec.url)return download(spec.url);
 if(spec.wiki)return wikiImage(spec.wiki);
 if(spec.flag)return readFileSync(`node_modules/flag-icons/flags/4x3/${spec.flag}.svg`);
 if(spec.icon)return iconSvg(spec.icon);
 throw Error('source inconnue');
}

const forced=new Set(process.argv.slice(2));
const questions=JSON.parse(readFileSync('ranking.json','utf8'));
let done=0;const failures=[];
for(const q of questions)for(const item of q.items){
 if(item.imageUrl&&!forced.has(item.label))continue;
 if(forced.size&&!forced.has(item.label))continue;
 const spec=SOURCES[item.label];
 if(!spec){failures.push(`${item.label} : aucune source définie`);continue}
 try{
  const file=`/games/ranking/${slug(item.label)}.webp`;
  const input=await source(spec);
  await sharp(input,{density:300}).resize(800,800,{fit:'inside',withoutEnlargement:!spec.flag&&!spec.icon}).flatten({background:'#ffffff'}).webp({quality:80}).toFile('public'+file);
  item.imageUrl=file;done++;console.log('✓',item.label);
  if(spec.wiki)await sleep(WIKI_PAUSE);
 }catch(error){failures.push(`${item.label} : ${error.message}`)}
}
writeFileSync('ranking.json',JSON.stringify(questions,null,2)+'\n');
console.log(`\n${done} image(s) ajoutée(s).`);
if(failures.length)console.log('Échecs :\n- '+failures.join('\n- '));
