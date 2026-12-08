import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import sharp from 'sharp';
import {WIKI_PAUSE,download,sleep,slug,wikiImage} from './wiki-images.mjs';

// Banque du jeu « Photo floue » : portrait principal de l'article Wikipédia (français) de chaque personnalité,
// recadré en carré par le haut (la tête est presque toujours en haut d'un portrait).
// Préfixe `en:` pour prendre l'article anglais, souvent un portrait plus serré.
// Usage : node scripts/fetch-blur-photos.mjs            → télécharge les portraits manquants
//         node scripts/fetch-blur-photos.mjs "Omar Sy"  → refait ces portraits (après correction d'une source)
// Format : article Wikipédia | réponse | variantes acceptées (séparées par ;) | difficulté 1-3 | recadrage facultatif
// Recadrage « gauche,haut,taille » en fractions de l'image d'origine (gauche et taille : de sa largeur, haut : de sa hauteur)
// pour isoler un visage trop petit (photo ou tableau en pied).
// Une source peut être remplacée par une adresse d'image directe (https://…) pour corriger un portrait raté.
const PEOPLE=`
Zinédine Zidane|Zinédine Zidane|Zidane;Zizou|1
en:Kylian Mbappé|Kylian Mbappé|Mbappé|1
Antoine Griezmann|Antoine Griezmann|Griezmann|1
Karim Benzema|Karim Benzema|Benzema|1
Thierry Henry|Thierry Henry|Henry|1
Didier Deschamps|Didier Deschamps|Deschamps|1
Teddy Riner|Teddy Riner|Riner|1
en:Victor Wembanyama|Victor Wembanyama|Wembanyama;Wemby|1
Tony Parker|Tony Parker|Parker|2
en:Léon Marchand|Léon Marchand|Marchand|2
Antoine Dupont|Antoine Dupont|Dupont|2
Yannick Noah|Yannick Noah|Noah|2
Marie-José Pérec|Marie-José Pérec|Pérec|3
Sébastien Loeb|Sébastien Loeb|Loeb|3
en:Martin Fourcade|Martin Fourcade|Fourcade|3
en:Lionel Messi|Lionel Messi|Messi|1
Cristiano Ronaldo|Cristiano Ronaldo|Ronaldo;CR7|1
en:Usain Bolt|Usain Bolt|Bolt|1
en:Roger Federer|Roger Federer|Federer|1
en:Rafael Nadal|Rafael Nadal|Nadal|1
Michael Jordan|Michael Jordan|Jordan|2
en:LeBron James|LeBron James|LeBron|2
en:Serena Williams|Serena Williams|Serena|2
Tiger Woods|Tiger Woods|Woods|2
Johnny Hallyday|Johnny Hallyday|Johnny|1
Céline Dion|Céline Dion|Dion|1
Stromae|Stromae||1
Aya Nakamura|Aya Nakamura|Nakamura|2
Jul (rappeur)|Jul||2
en:Orelsan|Orelsan||2
Angèle (chanteuse)|Angèle||2
en:Gims|Gims|Maître Gims|2
Booba|Booba||2
Mylène Farmer|Mylène Farmer|Farmer|2
Édith Piaf|Édith Piaf|Piaf|2
Serge Gainsbourg|Serge Gainsbourg|Gainsbourg|2
Charles Aznavour|Charles Aznavour|Aznavour|2
en:Jean-Jacques Goldman|Jean-Jacques Goldman|Goldman|2|.3375,.16,.375
David Guetta|David Guetta|Guetta|2
Vianney (chanteur)|Vianney||3
Michael Jackson|Michael Jackson|Jackson|1
Madonna (chanteuse)|Madonna||1
Beyoncé|Beyoncé||1
Rihanna|Rihanna||1
Taylor Swift|Taylor Swift|Swift|1
Lady Gaga|Lady Gaga|Gaga|1
en:Elvis Presley|Elvis Presley|Elvis;Presley|1|.325,0,.375
en:Freddie Mercury|Freddie Mercury|Mercury|1
en:Ed Sheeran|Ed Sheeran|Sheeran|2
Eminem|Eminem||2
Omar Sy|Omar Sy||1
Jean Dujardin|Jean Dujardin|Dujardin|1
Louis de Funès|Louis de Funès|De Funès;Funès|1
en:Jamel Debbouze|Jamel Debbouze|Jamel;Debbouze|1
Dany Boon|Dany Boon||2
Kad Merad|Kad Merad|Merad|2
Christian Clavier|Christian Clavier|Clavier|2
Gad Elmaleh|Gad Elmaleh|Elmaleh|2
Marion Cotillard|Marion Cotillard|Cotillard|2
Jean-Paul Belmondo|Jean-Paul Belmondo|Belmondo;Bébel|2
Alain Delon|Alain Delon|Delon|2
Brigitte Bardot|Brigitte Bardot|Bardot|2
Catherine Deneuve|Catherine Deneuve|Deneuve|2
Coluche|Coluche||2
Bourvil|Bourvil||3
Cyril Hanouna|Cyril Hanouna|Hanouna|2
Squeezie|Squeezie||2
Leonardo DiCaprio|Leonardo DiCaprio|DiCaprio|1
Brad Pitt|Brad Pitt|Pitt|1
Tom Cruise|Tom Cruise|Cruise|1
Angelina Jolie|Angelina Jolie|Jolie|1
Will Smith|Will Smith||1
Johnny Depp|Johnny Depp|Depp|2
Scarlett Johansson|Scarlett Johansson|Johansson|2
Morgan Freeman|Morgan Freeman|Freeman|2
Keanu Reeves|Keanu Reeves|Reeves|2
Marilyn Monroe|Marilyn Monroe|Marilyn;Monroe|1
Charlie Chaplin|Charlie Chaplin|Chaplin;Charlot|1
Napoléon Ier|Napoléon Bonaparte|Napoléon;Bonaparte;Napoléon Ier|1|.3375,.06,.325
Charles de Gaulle|Charles de Gaulle|De Gaulle|1
Louis XIV|Louis XIV|Louis 14;Roi-Soleil;Roi Soleil|2|.3,.126,.325
Victor Hugo|Victor Hugo|Hugo|2
Molière|Molière||3
Voltaire|Voltaire||3
Jules Verne|Jules Verne|Verne|3
Louis Pasteur|Louis Pasteur|Pasteur|3
en:Gustave Eiffel|Gustave Eiffel|Eiffel|3
Coco Chanel|Coco Chanel|Chanel|3
Simone Veil|Simone Veil|Veil|3
Thomas Pesquet|Thomas Pesquet|Pesquet|2
Abbé Pierre|Abbé Pierre|L'abbé Pierre|3
Jacques Chirac|Jacques Chirac|Chirac|2
Nicolas Sarkozy|Nicolas Sarkozy|Sarkozy|2
François Hollande|François Hollande|Hollande|2
Emmanuel Macron|Emmanuel Macron|Macron|1
Pablo Picasso|Pablo Picasso|Picasso|2
Vincent van Gogh|Vincent van Gogh|Van Gogh|2
Isaac Newton|Isaac Newton|Newton|3
Stephen Hawking|Stephen Hawking|Hawking|2
en:Neil Armstrong|Neil Armstrong|Armstrong|3
Abraham Lincoln|Abraham Lincoln|Lincoln|2
Winston Churchill|Winston Churchill|Churchill|2
Mohandas Karamchand Gandhi|Gandhi|Mahatma Gandhi|2
Martin Luther King|Martin Luther King|MLK|2
Nelson Mandela|Nelson Mandela|Mandela|2
Che Guevara|Che Guevara|Guevara;Le Che|2
Mère Teresa|Mère Teresa|Teresa|3
François (pape)|Pape François|François|2
Élisabeth II|Élisabeth II|Elizabeth II;La reine d'Angleterre|1
Barack Obama|Barack Obama|Obama|1
Donald Trump|Donald Trump|Trump|1
Vladimir Poutine|Vladimir Poutine|Poutine|1
Angela Merkel|Angela Merkel|Merkel|2
Steve Jobs|Steve Jobs|Jobs|2
Bill Gates|Bill Gates|Gates|2
Elon Musk|Elon Musk|Musk|1
Mark Zuckerberg|Mark Zuckerberg|Zuckerberg|2
`.trim().split('\n').map(line=>{const [source,answer,aliases,difficulty,crop]=line.split('|');return {source,answer,aliases:aliases?aliases.split(';'):[],difficulty:Number(difficulty),crop:crop?.split(',').map(Number)}});

const BLUR_PX=5; // même flou que les premières photos du jeu
mkdirSync('public/games/faces',{recursive:true});
const forced=new Set(process.argv.slice(2));
const manual=JSON.parse(readFileSync('blurPhoto.json','utf8')).filter(q=>!q.id.startsWith('face-'));
const questions=[],failures=[];let done=0;
for(const person of PEOPLE){
 const name=slug(person.answer),file=`/games/faces/${name}.webp`;
 const fresh=forced.has(person.answer)||(!forced.size&&!existsSync('public'+file));
 if(fresh)try{
  const input=person.source.startsWith('https://')?await download(person.source):await wikiImage(/^[a-z]{2}:/.test(person.source)?person.source:'fr:'+person.source);
  let image=sharp(input);
  if(person.crop){
   const {width,height}=await image.metadata(),[left,top,size]=person.crop,side=Math.round(size*width);
   image=sharp(await image.extract({left:Math.round(left*width),top:Math.round(top*height),width:side,height:side}).toBuffer());
  }
  await image.resize(600,600,{fit:'cover',position:'top'}).webp({quality:82}).toFile('public'+file);
  done++;console.log('✓',person.answer);
  await sleep(WIKI_PAUSE);
 }catch(error){failures.push(`${person.answer} : ${error.message}`)}
 if(existsSync('public'+file))questions.push({id:'face-'+name,game:'blurPhoto',difficulty:person.difficulty,answer:person.answer,...(person.aliases.length?{aliases:person.aliases}:{}),imageUrl:file,blurPx:BLUR_PX,imageCredit:'Photo : Wikipédia / Wikimedia Commons'});
}
writeFileSync('blurPhoto.json','[\n'+[...manual,...questions].map(q=>' '+JSON.stringify(q)).join(',\n')+'\n]\n');
console.log(`\n${done} portrait(s) téléchargé(s), ${questions.length} personnalité(s) dans la banque.`);
if(failures.length)console.log('Échecs :\n- '+failures.join('\n- '));
